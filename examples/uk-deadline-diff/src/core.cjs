/* UK Deadline Diff, MIT. No I/O, storage, credentials or network here. */
'use strict';
const UKDiff = (() => {
  const root = 'https://www.find-tender.service.gov.uk';
  const endpoint = root + '/api/1.0/ocdsReleasePackages/';
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const list = x => Array.isArray(x) ? x : [];
  const unique = x => [...new Set(x)];
  const fail = msg => { throw new Error(msg); };
  const clean = (x,n=500) => {
    if (x == null) return '';
    if (!['string','number'].includes(typeof x)) fail('Expected a simple text field.');
    const s = String(x).normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/gu,' ').trim();
    if (s.length>n) fail('One text field is too long. Check the input.');
    return s;
  };
  function validId(s) {return typeof s==='string' && /^ocds-h6vhtk-[a-z0-9]{4,32}$/.test(s)}
  function noticeUrl(n) {
    if(typeof n!=='string'||!/^\d{6}-20\d\d$/.test(n)) fail('Expected a UK release ID such as 121663-2026.');
    return root+'/Notice/'+n;
  }
  function source(oid) {
    if(!validId(oid)) fail('Expected a Find a Tender OCID with prefix ocds-h6vhtk-.');
    return endpoint+oid;
  }
  function when(value) {
    const s=clean(value,80);
    if(!s)return {s,kind:'missing',ts:null};
    const bad={s,kind:'unclear',ts:null};
    const match=/^((?:19|20|21)\d\d-\d\d-\d\d)(?:T([01]\d|2[0-3]):([0-5]\d):([0-5]\d)(\.\d{1,3})?(Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00)))?$/.exec(s);
    if(!match)return bad;
    const d=new Date(match[1]+'T00:00:00Z');
    if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==match[1])return bad;
    if(!match[2])return {s,kind:'date',ts:null};
    const ts=Date.parse(s);
    if(!Number.isFinite(ts)||s.endsWith('-00:00'))return bad;
    return {s,kind:'time',ts};
  }
  const utc=ts=>new Date(ts).toISOString().replace('.000Z','Z');
  const stamp=d=>d.ts===null?d.s:utc(d.ts);
  function parse(input) {
    if(typeof input!=='string')fail('Expected JSON text.');
    const text=input.replace(/^\uFEFF/,'');
    try{return JSON.parse(text)}catch{fail('Could not read JSON. Save just the response body, without headers.')}
  }
  function fields(t) {
    return [t.classification,...list(t.additionalClassifications),...list(t.items).flatMap(i=>[i?.classification,...list(i?.additionalClassifications)])]
      .filter(c=>c?.scheme==='CPV').map(c=>c.id);
  }
  function normalize(r,ocds) {
    if(!object(r))fail('Expected an object for each notice.');
    const oid=r.ocid,url=source(oid);
    const id=ocds?r.id:r.notice;
    const link=noticeUrl(id);
    if(!ocds && r.sourceUrl!=null && r.sourceUrl!==link)fail('The source link and UK notice ID disagree.');
    const at=when(ocds?r.date:r.updated);
    if(at.ts===null)fail('Missing or ambiguous release time on '+id+'.');
    const t=ocds?(r.tender??{}):r;
    if(!object(t))fail('Invalid tender on '+id+'.');
    const tags=ocds?list(r.tag).map(x=>clean(x,50)).sort():[];
    if(ocds&&!tags.length)fail('Missing release tag on '+id+'.');
    const tenderTag=tags.some(k=>['tender','tenderUpdate','tenderAmendment','tenderCancellation'].includes(k));
    const later=tags.some(k=>/^(award|contract|implementation)/.test(k));
    if(ocds&&!tenderTag&&!later){
      if(tags.every(k=>/^planning/.test(k)))return null;
      fail('Unsupported release type on '+id+'. Check the original notice.');
    }
    const status=clean(t.status,32).toLowerCase();
    const cancellation=tags.includes('tenderCancellation')||status==='cancelled'||status==='withdrawn';
    const due=when(ocds?t.tenderPeriod?.endDate:t.deadline);
    const cpv=unique((ocds?fields(t):list(t.cpv)).map(x=>clean(x,20)).filter(x=>/^\d{8}$/.test(x))).sort();
    const title=clean(t.title,3000);
    const buyer=clean(ocds?r.buyer?.name:t.buyer,600);
    return {oid,id,at:at.ts,url,link,title,buyer,cpv,tid:ocds?clean(t.id):'',due,status,ocds,tags,cancellation,later};
  }
  function decode(doc) {
    if(doc?.result?.product==='tenders')doc=doc.result;
    if(doc?.product!=null&&doc.product!=='tenders')fail('Use UK Find a Tender data only.');
    const ocds=Array.isArray(doc?.releases);
    if(ocds&&Array.isArray(doc?.results))fail('The file mixes two input formats.');
    const records=ocds?doc.releases:Array.isArray(doc)?doc:doc?.results;
    if(!Array.isArray(records))fail('Expected releases, results, or a JSON array of UK rows.');
    if(records.length>5000)fail('Use up to 5,000 releases in total.');
    if(!ocds&&doc.returned!=null&&doc.returned!==records.length)fail('The returned count does not match the rows.');
    if(!ocds&&doc.capped!=null&&typeof doc.capped!=='boolean')fail('Expected a boolean capped flag.');
    if(!ocds&&doc.scanned!=null&&(!Number.isSafeInteger(doc.scanned)||doc.scanned<records.length))fail('Invalid scanned count.');
    const rows=records.map(r=>normalize(r,ocds)).filter(Boolean);
    return {rows,raw:records.length,planning:records.length-rows.length,ocds,
      capped:ocds?Boolean(doc.links?.next):Boolean(doc.capped||doc.scanned>=50||records.length>=50),
      unreported:!ocds&&(doc.capped==null||doc.scanned==null)};
  }
  function key(r){
    return JSON.stringify([r.at,r.status,stamp(r.due),r.title,r.buyer,r.cpv]);
  }
  // Within an OCID a release ID is immutable. Keep inconsistent copies visible and out of calendars.
  function distinct(rows) {
    const ids=new Map();
    let conflicts=false,repeats=0;
    for(const r of rows) {
      const versions=ids.get(r.id)||[];
      const same=versions.find(x=>key(x)===key(r)&&(!x.ocds||!r.ocds||
        (x.tid===r.tid&&x.tags.join('|')===r.tags.join('|'))));
      if(!same) {
        if(versions.length)conflicts=true;
        versions.push(r);
      }else{
        repeats++;
        if(r.ocds&&!same.ocds)versions[versions.indexOf(same)]=r;
      }
      ids.set(r.id,versions);
    }
    const history=[...ids.values()].flat().sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id)||key(a).localeCompare(key(b)));
    const tied=history.some((x,i)=>i&&history[i-1].at===x.at);
    const mixed=unique(history.map(x=>x.tid).filter(Boolean)).length>1;
    return {history,repeats,conflicts,tied,mixed};
  }
  function state(r) {
    if(r.cancellation)return 'cancelled';
    if(r.later)return 'laterStage';
    if(r.status!=='active')return 'review';
    if(r.due.kind!=='time')return r.due.kind;
    return 'timed';
  }
  function compare(history,i) {
    const r=history[i],p=history[i-1];
    const next=state(r);
    if(next!=='timed')return next;
    if(!p)return 'single';
    if(state(p)!=='timed')return 'review';
    return p.due.ts<r.due.ts?'extended':p.due.ts>r.due.ts?'earlier':'same';
  }
  function processGroup(rows,now,incomplete) {
    const {history,repeats,conflicts,tied,mixed}=distinct(rows);
    const r=history.at(-1),prev=history.at(-2)||null;
    const reason=conflicts?'conflict':tied?'simultaneous':mixed?'multipleIds':'';
    const code=reason||compare(history,history.length-1);
    const stale=r.due.ts!==null&&r.due.ts<=now;
    const stopBefore=history.slice(0,-1).some(x=>x.cancellation||x.later);
    const available=['extended','earlier','same','single'].includes(code)&&!stale&&
      r.ocds&&!stopBefore&&!incomplete&&r.at<=now&&r.due.ts%1000===0;
    return {oid:r.oid,history,repeats,r,prev,reason,code,stale,stopBefore,available,
      buyer:history.map(x=>x.buyer).filter(Boolean).at(-1)||'',
      title:history.map(x=>x.title).filter(Boolean).at(-1)||r.oid,
      cpv:unique(history.flatMap(x=>x.cpv)).sort()};
  }
  const priority=['conflict','simultaneous','multipleIds','cancelled','earlier','extended','date','missing','unclear','review','laterStage','same','single'];
  function inspect(docs,now=Date.now()) {
    if(!Array.isArray(docs)||docs.length>100||!Number.isFinite(now))fail('Use at most 100 input files and a valid time.');
    const packs=docs.map(decode),groups=new Map();
    const raw=packs.reduce((n,p)=>n+p.raw,0);
    if(raw>5000)fail('Use up to 5,000 releases in total.');
    for(const p of packs)for(const r of p.rows){
      if(!groups.has(r.oid))groups.set(r.oid,[]);
      groups.get(r.oid).push(r);
    }
    const incomplete=packs.some(p=>p.ocds&&p.capped);
    const entries=[...groups.values()].map(rows=>processGroup(rows,now,incomplete));
    entries.sort((a,b)=>priority.indexOf(a.code)-priority.indexOf(b.code)||
      (a.r.due.ts??Infinity)-(b.r.due.ts??Infinity)||a.oid.localeCompare(b.oid));
    return {entries,raw,incomplete,now,planning:packs.reduce((n,p)=>n+p.planning,0),
      capped:packs.filter(p=>p.capped).length,unreported:packs.filter(p=>p.unreported).length,
      feeds:packs.filter(p=>!p.ocds).length,repeats:entries.reduce((n,p)=>n+p.repeats,0)};
  }
  // Guard spreadsheet imports even with whitespace, full-width operators or direction controls.
  function cell(v) {
    let s=String(v??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/gu,' ');
    if(/^\s*[=+\-@]/u.test(s.normalize('NFKC')))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  }
  function toCsv(grid){return '\uFEFF'+grid.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n'}
  function csv(entries,all=false) {
    const grid=[['uk_ocid','uk_release','published_utc','buyer','title','cpv_codes','signal','status','tags',
      'previous_release','previous_end','observed_end','end_kind','observed_end_utc','input_shape','uk_notice_url','uk_process_json']];
    for(const g of entries)for(let i=all?0:g.history.length-1;i<g.history.length;i++) {
      const r=g.history[i],p=g.reason?null:g.history[i-1];
      grid.push([g.oid,r.id,utc(r.at),r.buyer,r.title,r.cpv.join(' '),g.reason||compare(g.history,i),r.status,
        r.tags.join(' '),p?.id,p?.due.s,r.due.s,r.due.kind,r.due.ts===null?'':utc(r.due.ts),
        r.ocds?'ocds':'tracker',r.link,r.url]);
    }
    return toCsv(grid);
  }
  function icalText(s){return String(s).replaceAll('\\','\\\\').replaceAll(';','\\;').replaceAll(',','\\,').replace(/\r\n|\r|\n/g,'\\n')}
  function fold(s) {
    const enc=new TextEncoder();
    let size=0,res='';
    for(const cp of s) {
      const n=enc.encode(cp).length;
      if(size+n>75){res+='\r\n ';size=1}
      res+=cp;size+=n;
    }
    return res;
  }
  function calendar(groups,now=Date.now()) {
    const out=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Kanokeine Tools//UK Deadline Diff 1.0//EN','CALSCALE:GREGORIAN'];
    const date=t=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
    const seen=new Set();
    if(!Number.isFinite(now))fail('Invalid export time.');
    for(const g of groups){
      if(!g.available||g.r.due.ts<=now||g.r.at>now||seen.has(g.oid))continue;
      seen.add(g.oid);
      const r=g.r;
      out.push('BEGIN:VEVENT','UID:ukdd-'+g.oid+'@kanokeine.github.io',
        'DTSTAMP:'+date(now),'LAST-MODIFIED:'+date(r.at),
        'DTSTART:'+date(r.due.ts),'TRANSP:TRANSPARENT','STATUS:TENTATIVE',
        'SUMMARY:'+icalText('Review UK deadline | '+g.title),
        'DESCRIPTION:'+icalText('Check current buyer documents before bidding.\n'+
          (g.buyer?g.buyer+'\n':'')+r.id+' | '+g.oid+'\n'+r.link+
          '\nCabinet Office, Find a Tender. Contains public sector information licensed under the Open Government Licence v3.0.'),
        'URL:'+r.link,'END:VEVENT');
    }
    out.push('END:VCALENDAR');
    return seen.size?out.map(fold).join('\r\n')+'\r\n':'';
  }
  function filter(entries,q='',kind='all') {
    const terms=q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return entries.filter(e=>{
      const text=[e.oid,e.title,e.buyer,...e.cpv,...e.history.flatMap(x=>[x.id,x.title,x.buyer])].join(' ').toLowerCase();
      if(!terms.every(s=>text.includes(s)))return false;
      if(kind==='changed')return ['extended','earlier'].includes(e.code);
      if(kind==='check')return !e.available;
      if(kind==='ready')return e.available;
      return kind==='all'||kind===e.code;
    });
  }
  return {inspect,parse,when,stamp,utc,validId,source,noticeUrl,calendar,csv,compare,filter};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=UKDiff;
