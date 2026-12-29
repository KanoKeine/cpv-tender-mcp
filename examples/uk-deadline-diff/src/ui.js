(() => {
  const $=id=>document.getElementById(id);
  const D=UKDiff;
  let zh=false,docs=[example],own=false,size=0,append=false,visible=24,readVersion=0;
  let result=D.inspect(docs);
  const tr=k=>words[k==='reviewSignal'?'reviewStatus':k][Number(zh)];
  const signal=k=>tr(k==='review'?'reviewSignal':k);
  const el=(tag,cls,text)=>{
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!==undefined)e.textContent=text;
    return e;
  };
  const link=(url,title)=>{
    const a=el('a','out',title);
    a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
  };
  function local(d,fmt) {
    if(d.ts===null)return d.s||tr('notKnown');
    const parts=Object.fromEntries(fmt.formatToParts(d.ts).map(o=>[o.type,o.value]));
    const ms=d.ts%1000?'.'+String(new Date(d.ts).getUTCMilliseconds()).padStart(3,'0'):'';
    return parts.year+'-'+parts.month+'-'+parts.day+' '+parts.hour+':'+parts.minute+':'+parts.second+ms;
  }
  function whenBox(x,name,fmt){
    const col=el('div');
    col.append(el('span','stamp',tr(name)));
    const t=el('time','',x?local(x.due,fmt):'—');
    if(x&&x.due.ts!==null)t.dateTime=D.utc(x.due.ts);
    if(x)t.title=x.due.s;
    col.append(t);
    return col;
  }
  function card(g,fmt){
    const r=g.r,article=el('article'),meta=el('div','meta');
    let tone=g.code==='extended'?'extended':['earlier','cancelled'].includes(g.code)?'urgent':g.available?'':'review';
    meta.append(el('b','chip '+tone,signal(g.code)),el('span','mono',g.oid),el('span','',g.history.length+tr('records')));
    if(!g.reason&&g.stale)meta.append(el('span','chip',tr('expired')));
    const row=el('div','cardrow'),what=el('div');
    what.append(el('h3','',g.title),el('p','note',g.buyer||'—'));
    if(g.cpv.length)what.append(el('p','mono','CPV  '+g.cpv.slice(0,4).join(' · ')+(g.cpv.length>4?' +'+(g.cpv.length-4):'')));
    const dates=el('div','dates');
    if(!g.reason)dates.append(whenBox(g.prev,'previous',fmt),el('span','','→'),whenBox(r,'latest',fmt));
    row.append(what,g.reason?el('p','warn',tr('blocked')):dates);
    article.append(meta,row);
    if(!g.available&&!g.stale&&!g.reason)article.append(el('p','warn',tr('noAuto')));
    const links=el('div','links');
    if(!g.reason){
      links.append(link(r.link,tr('notice')+' '+r.id));
      if(g.prev)links.append(link(g.prev.link,tr('old')+' '+g.prev.id));
    }
    links.append(link(r.url,tr('source')));
    const history=el('details','history');
    history.append(el('summary','',tr('see')));
    if(g.reason)history.open=true;
    const head=el('div','trace');
    for(const title of [tr('stampLabel'),'ID',tr('sourceLabel'),tr('focus')])head.append(el('b','stamp',title));
    history.append(head);
    for(let i=g.history.length-1;i>=0;i--){
      const x=g.history[i],line=el('div','trace');
      const tag=[x.status,x.tags.join(', ')].filter(Boolean).join(' · ');
      line.append(el('span','mono',D.utc(x.at)),link(x.link,x.id),el('span','mono',x.due.s||'—'),el('span','',signal(g.reason||D.compare(g.history,i))+(tag?' · '+tag:'')));
      history.append(line);
      if(g.reason||x.title!==g.title||x.buyer!==g.buyer){
        history.append(el('p','note',[x.buyer,x.title,x.tid,x.cpv.join(' ')].filter(Boolean).join(' · ')));
      }
    }
    article.append(links,history);
    return article;
  }
  const current=()=>D.filter(result.entries,$('q').value,$('kind').value);
  function render() {
    const r=result,entries=current(),ready=entries.filter(g=>g.available).length;
    const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:$('zone').value,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
    $('mode').textContent=tr(own?'own':'sampleInfo');
    $('volume').textContent=zh?'原始记录 '+r.raw+' · 跳过规划 '+r.planning+' · 合并重复 '+r.repeats:
      r.raw+' records · '+r.planning+' planning skipped · '+r.repeats+' duplicates merged';
    const notes=[];
    if(!own)notes.push(tr('saved'));
    if(r.feeds)notes.push(tr('feedWarning'));
    if(r.capped)notes.push(r.capped+tr('capped'));
    if(r.unreported)notes.push(r.unreported+tr('reports'));
    if(r.incomplete)notes.push(tr('next'));
    $('status').textContent=notes.join(' ');
    $('total').textContent=r.entries.length;
    $('moves').textContent=D.filter(r.entries,'','changed').length;
    $('cancels').textContent=D.filter(r.entries,'','cancelled').length;
    $('ready').textContent=D.filter(r.entries,'','ready').length;
    $('found').textContent=entries.length+tr('out')+r.entries.length+tr('matched');
    $('ics').textContent=tr('ics')+' · '+ready;
    $('ics').disabled=!ready;
    $('summary').disabled=$('history').disabled=!entries.length;
    $('add').disabled=!own;$('add').title=own?'':tr('sampleWarning');
    $('rows').replaceChildren();
    if(!entries.length)$('rows').append(el('p','empty',tr('noRows')));
    for(const g of entries.slice(0,visible))$('rows').append(card(g,fmt));
    $('more').hidden=entries.length<=visible;
  }
  function language(){
    document.documentElement.lang=zh?'zh-CN':'en';
    for(const e of document.querySelectorAll('[data-msg]'))e.textContent=tr(e.dataset.msg);
    $('lang').textContent=zh?'English':'简体中文';
    $('q').placeholder=tr('placeholder');
    render();
  }
  function refresh(){result=D.inspect(docs);visible=24;render()}
  function reset(){ $('q').value='';$('kind').value='all';$('alert').hidden=true;visible=24;render() }
  function showError(t){$('alert').textContent=t;$('alert').hidden=false}
  async function importFiles(files,add) {
    const token=++readVersion;
    try{
      const bytes=(add?size:0)+files.reduce((n,f)=>n+f.size,0);
      if(bytes>12*1024*1024||files.length+(add?docs.length:0)>100)throw Error(tr('tooLarge'));
      const decoded=add?docs.slice():[];
      for(const f of files){
        const data=await f.arrayBuffer();
        if(token!==readVersion)return;
        decoded.push(D.parse(new TextDecoder('utf-8',{fatal:true}).decode(data)));
      }
      const inspected=D.inspect(decoded);
      if(token!==readVersion)return;
      size=bytes;docs=decoded;own=true;result=inspected;reset();
    }catch(e){if(token===readVersion)showError(tr('inputFail')+' '+e.message)}
  }
  function save(type) {
    const now=Date.now();
    result=D.inspect(docs,now);
    const selected=current(),ics=type==='calendar';
    const data=ics?D.calendar(selected,now):D.csv(selected,type==='history');
    if(!selected.length||!data){render();return}
    if(ics&&!window.confirm(tr('timeCheck')))return;
    const mime=ics?'text/calendar':'text/csv';
    const blob=new Blob([data],{type:mime+';charset=utf-8'});
    const a=document.createElement('a');
    a.download='UK-'+(own?'':'sample-')+type+(ics?'.ics':'.csv');
    const url=URL.createObjectURL(blob);
    a.href=url;
    document.body.append(a);
    a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),12000);
  }
  $('lang').onclick=()=>{zh=!zh;language()};
  $('load').onclick=()=>{append=false;$('file').click()};
  $('add').onclick=()=>{append=true;$('file').click()};
  $('file').onchange=()=>{
    const files=Array.from($('file').files);$('file').value='';
    if(files.length)return importFiles(files,append&&own);
  };
  $('sample').onclick=()=>{readVersion++;own=false;size=0;docs=[example];result=D.inspect(docs);reset()};
  $('more').onclick=()=>{visible+=24;render()};
  $('q').oninput=()=>{visible=24;render()};
  $('kind').onchange=refresh;
  $('zone').onchange=refresh;
  for(const [id,type] of [['summary','list'],['history','history'],['ics','calendar']])$(id).onclick=()=>save(type);
  language();
})();
