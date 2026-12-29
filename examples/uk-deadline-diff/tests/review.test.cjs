'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const D=require('../src/core.cjs'),{getOne,render}=require('../cli.cjs');
const sample=require('../examples/december-2026.json');
const asOf=Date.parse('2026-12-29T10:00:00Z');
const run=(...docs)=>D.inspect(docs,asOf);
const single=(...rows)=>run({releases:rows}).entries[0];
const [initial,move]=sample.releases;
function change(r,tender,extra={}) {return {...r,tender:{...r.tender,...tender},...extra}}
function due(r,d){return change(r,{tenderPeriod:d?{endDate:d}:undefined})}
function flat(r){
  const t=r.tender;
  return {notice:r.id,ocid:r.ocid,updated:r.date,title:t.title,buyer:r.buyer?.name||null,status:t.status||null,
    deadline:t.tenderPeriod?.endDate||null,cpv:single(r).r.cpv,sourceUrl:D.noticeUrl(r.id)};
}
test('Dated examples, raw times and complete history',()=>{
  const x=run(sample);
  a.equal(x.raw,18);
  a.deepEqual(x.entries.map(g=>g.code),['cancelled','extended','extended','extended','date','same','same']);
  a.equal(D.filter(x.entries,'','ready').length,5);
  a.equal(D.filter(x.entries,'','check').length,2);
  a.equal(D.filter(x.entries,'durham 72000000 114453-2026','changed').length,1);
  a.equal(D.filter(x.entries,'SWANAGE')[0].history.length,6);
  a.equal(D.filter(x.entries,'merton')[0].r.due.ts,null);
  a.equal(D.filter(x.entries,'travel')[0].code,'cancelled');
  a.equal(x.planning,1);
  const history=D.csv(x.entries,true).trimEnd().split('\r\n');
  a.equal(history.length-1,x.raw-x.planning);
  a(!history.join(' ').includes('086439-2026'));
  a.equal(render('changes',x).split('\r\n').length,5);
  a.equal(JSON.parse(render('review',x)).processes.length,7);
  a.equal(D.calendar(D.inspect([sample],Date.UTC(2028,0)).entries,Date.UTC(2028,0)),'');
});
test('Merging overlap and tracker examples in either order',()=>{
  const more={product:'tenders',returned:1,scanned:50,results:[flat(initial)],capped:true};
  const full=run(more,sample);
  a.equal(full.repeats,1);a.equal(full.capped,1);
  a.deepEqual(full,run(sample,more));
  a.deepEqual(run(sample,sample).entries.map(g=>g.history),run(sample).entries.map(g=>g.history));
  a.equal(run(more).entries[0].available,false);
  a.equal(run(more,{product:'tenders',results:[],scanned:0,capped:false}).entries[0].code,'single');
  a.equal(run(more.results).unreported,1);
  a.equal(run({result:more}).entries[0].oid,initial.ocid);
  a.equal(run({releases:[initial],links:{next:'ignored'}}).entries[0].available,false);
  a.equal(run({releases:[{...initial,tag:['planning']}]}).planning,1);
});
test('Conflict, missing rows, ties and lifecycle signals',()=>{
  const sameID=single(initial,due(initial,'2027-01-12'));
  a.equal(sameID.code,'conflict');a.equal(sameID.available,false);
  a.equal(single(move,{...initial,date:move.date}).code,'simultaneous');
  a.equal(single(initial,change(move,{id:'another'})).code,'multipleIds');
  a.equal(single(initial,due(move,null)).code,'missing');
  a.equal(single(initial,due(move,'2027-01-12')).code,'date');
  a.equal(single(initial,change(move,{status:'cancelled'})).code,'cancelled');
  a.equal(single({...initial,tag:['tenderCancellation']},move).available,false);
  a.equal(single(initial,{...move,tag:['award']}).code,'laterStage');
  a.equal(single(initial,change(move,{status:null})).code,'review');
  a.equal(single(initial,change(move,{status:'complete'})).available,false);
  a.equal(single(initial,due(move,'2026-12-29T10:00:00Z')).available,false);
  a.equal(single(initial,due(move,'2027-01-02T00:00:00.123Z')).available,false);
  a.equal(single(initial,due(move,'2027-01-02T00:00:00.123Z')).code,'earlier');
  a.equal(single(initial,{...move,date:'2027-01-01T00:00:00Z'}).available,false);
  a.equal(single(initial,due(move,'2027-01-14T00:59:59+01:00')).code,'same');
});
test('Refuse malformed or unrelated data without external calls',()=>{
  for(const s of ['2027-02-29','2027-02-30T08:00:00Z','2027-01-25T10:00:00','2027-01-01T24:00:00Z','2027-01-01T12:00:00-00:00','2027-01-01T12:00:00+25:00'])a.equal(D.when(s).kind,'unclear');
  a.equal(D.when('2028-02-29').kind,'date');
  a.equal(D.when('2027-11-01T12:00:00+02:00').ts,Date.parse('2027-11-01T10:00:00Z'));
  for(const bad of [null,{},42,{product:'ted',results:[]},{returned:1,results:[]},{scanned:0,results:[flat(initial)]},
      {releases:[{...move,tag:[]}]},{releases:[{...move,date:'2026-12-01'}]},{releases:[{...move,id:'../../anything'}]},
      {results:[{...flat(initial),sourceUrl:'https://example.org/'}]}, {releases:[{...move,ocid:'ocds-h6vhtk-55555?bad'}]},
      {releases:Array(5001).fill(initial)}])a.throws(()=>run(bad));
  a.throws(()=>D.parse('not json'));
  a.deepEqual(D.parse('\uFEFF[]'),[]);
  a.throws(()=>D.source('ocds-h6vhtk-07c9bd/../a'));
  a.throws(()=>run(...Array(101).fill([])));
});
test('CSV quoting and iCalendar escaping, duplicate UIDs, no invitations',()=>{
  const weird=change(initial,{title:' \u200b =1+1,"Hello"\nBEGIN:VEVENT ☀;'+('安,海\\岸'.repeat(34))});
  const x=single(weird),s=D.csv([x]),z=D.calendar([x,x],asOf);
  a.match(s,/"'=1\+1,""Hello""/);a.equal(s.split('\r\n').length,3);
  for(const prefix of ['-','+','@','＝','\t@','\u2066＝'])a(D.csv([single(change(initial,{title:prefix+'2'}))]).includes(',"\''));
  a(z.endsWith('END:VCALENDAR\r\n'));
  a.equal(z.split('\r\nBEGIN:VEVENT\r\n').length,2);
  a(!/\r\n(?:METHOD|ATTENDEE|VALARM|ORGANIZER):/.test(z));
  a.match(z,/DTSTART:20270113T235959Z/);
  a(z.split('\r\n').every(s=>Buffer.byteLength(s)<=75));
  a(z.replaceAll('\r\n ','').includes('安\\,海\\\\岸'));
  a.equal(z.match(/UID:.+/)[0],D.calendar([single(move)],asOf).match(/UID:.+/)[0]);
  a.equal(D.calendar([x],Date.parse(initial.tender.tenderPeriod.endDate)),'');
});
test('One fixed public endpoint only, bad IDs, redirects and unrelated rows rejected',async()=>{
  const oid=initial.ocid;
  let count=0;
  const ok=async (url,opts)=>{
    count++;a.equal(url,'https://www.find-tender.service.gov.uk/api/1.0/ocdsReleasePackages/'+oid);
    a.deepEqual(opts.headers,{Accept:'application/json'});a.equal(opts.redirect,'error');
    return Response.json({releases:[initial,move]});
  };
  await a.rejects(()=>getOne(oid+'/evil',ok));a.equal(count,0);
  a.equal((await getOne(oid,ok)).releases.length,2);a.equal(count,1);
  for(const bad of [new Response('<html>'),Response.json({releases:[]}),Response.json(sample),
    Response.json({releases:[move],links:{next:'https://example.org/'}}),Response.json({},{status:429})])
    await a.rejects(()=>getOne(oid,async()=>bad));
});
test('Bundled HTML only authorizes its own inline script and style',()=>{
  const s=fs.readFileSync(path.join(__dirname,'../UK-Deadline-Diff-1.0.html'),'utf8');
  a(s.includes("connect-src 'none'"));a(!s.includes('@@JS'));
  for(const part of ['script','style']){
    const block=s.split('<'+part+'>')[1].split('</'+part+'>')[0];
    const h=crypto.createHash('sha256').update(block).digest('base64');
    a(s.includes(part+"-src 'sha256-"+h+"'"));
    if(part==='script'){a.doesNotThrow(()=>new Function(block));a(!/\b(?:fetch|localStorage|XMLHttpRequest|WebSocket)\b/.test(block))}
  }
});
