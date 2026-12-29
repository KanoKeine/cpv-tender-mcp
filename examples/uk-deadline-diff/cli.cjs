#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const D=require('./src/core.cjs');
const limit=12*1024*1024;
const help=`Usage with Node.js 22 or later
  node cli.cjs review FILE.json [MORE.json ...]
  node cli.cjs changes FILE.json [MORE.json ...] > changed.csv
  node cli.cjs history FILE.json [MORE.json ...] > history.csv
  node cli.cjs list FILE.json [MORE.json ...] > latest.csv
  node cli.cjs calendar FILE.json [MORE.json ...] > review.ics
  node cli.cjs fetch ocds-h6vhtk-07c9bd > durham.json

Only fetch uses the network. It sends one specified public OCID directly
to Find a Tender. All results go to standard output. Review dates and
open the source notices before importing anything. Empty calendars
return exit code 2. Choose a fresh output filename to avoid overwrites.
`;
function requireOk(ok,msg){if(!ok)throw Error(msg)}
async function getOne(oid,request=fetch) {
  const url=D.source(oid);
  const res=await request(url,{redirect:'error',signal:AbortSignal.timeout(18000),headers:{Accept:'application/json'}});
  requireOk(res.ok,'Find a Tender returned HTTP '+res.status+'.');
  requireOk(/application\/(?:[a-z0-9.-]+\+)?json\b/i.test(res.headers.get('content-type')||''),'The service did not return JSON.');
  let size=0;
  const data=[];
  for await(const part of res.body){
    size+=part.byteLength;
    requireOk(size<=limit,'The JSON response exceeds 12 MiB.');
    data.push(part);
  }
  const doc=D.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(data)));
  requireOk(Array.isArray(doc.releases)&&doc.releases.length&&doc.releases.every(x=>x?.ocid===oid),'Unrelated or empty Find a Tender response.');
  requireOk(!doc.links?.next,'Partial official response. Follow the official page links manually.');
  D.inspect([doc]);
  return doc;
}
function local(files) {
  requireOk(files.length&&files.length<=100,'Provide 1 to 100 local JSON files.');
  let total=0;
  const docs=files.map(file=>{
    const meta=fs.statSync(file);
    total+=meta.size;
    requireOk(meta.isFile()&&total<=limit,'Use regular files totalling at most 12 MiB.');
    return D.parse(new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(file)));
  });
  return D.inspect(docs);
}
function render(op,r) {
  if(op==='review')return JSON.stringify({
    checkedAt:D.utc(r.now),inputRows:r.raw,planningSkipped:r.planning,duplicates:r.repeats,
    cappedInputs:r.capped,coverageUnknown:r.unreported,
    advice:'Verify the original UK notices. Missing rows never mean a cancellation.',
    processes:r.entries.map(g=>({
      ocid:g.oid,buyer:g.buyer,title:g.title,signal:g.code,records:g.history.length,
      previous:g.reason?null:g.prev?.due.s||null,observed:g.reason?null:g.r.due.s||null,
      selectedForCalendar:g.available,notice:g.reason?null:g.r.link,history:g.r.url
    }))
  },null,2)+'\n';
  if(op==='calendar')return D.calendar(r.entries,r.now);
  return D.csv(op==='changes'?D.filter(r.entries,'','changed'):r.entries,op==='history');
}
async function main([op,...args]) {
  if(!op||['help','-h','--help'].includes(op))return process.stdout.write(help);
  if(op==='fetch'){
    requireOk(args.length===1,'Supply exactly one public UK OCID.');
    const d=await getOne(args[0]);
    return process.stdout.write(JSON.stringify(d,null,2)+'\n');
  }
  requireOk(['review','calendar','list','changes','history'].includes(op),'Unknown command. Run node cli.cjs --help.');
  const r=local(args);
  if(r.capped||r.unreported||r.feeds)console.error('Coverage warning. A tracker page may omit changes. Check each official process.');
  if(r.incomplete)console.error('Official input has another page. Calendar withheld.');
  if(r.entries.some(x=>x.reason))console.error('Ambiguous process. Inspect its history before using the data.');
  if(!r.entries.length)console.error('No comparable notice rows. This is not proof of zero opportunities.');
  const data=render(op,r);
  if(op==='calendar'&&!data){console.error('No eligible future OCDS timestamps. No calendar written.');process.exitCode=2;return}
  process.stdout.write(data);
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e.message||'Could not read the data.');process.exitCode=1});
module.exports={getOne,render,local};
