import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { count, search, inspect, parseCode, langs } from '../src/cpv.mjs'
import { compare, prepare, preview, countries } from '../src/ted.mjs'
import { tools } from '../src/tools.mjs'

const {rows} = JSON.parse(gunzipSync(readFileSync(new URL('../data/cpv.json.gz',import.meta.url))))
const now = new Date('2026-01-01T00:00:00Z')
const list = (notices, total=notices.length) => async()=>Response.json({notices,totalNoticeCount:total})
const sample = {'publication-number':'120-2026','publication-date':'2026-01-01+01:00',
  'notice-title':{eng:'Practice entry',deu:'Übungsbeispiel'},'buyer-name':{eng:['A','A']},
  'buyer-country':['DEU'],'classification-cpv':['72200000','72200000','72263000']}

test('entire vocabulary is aligned, unique and retains published digits',()=>{
  assert.equal(count,9454)
  assert.equal(langs.length,8)
  let roots=0
  for (const row of rows) {
    const base=row[0].slice(0,8)
    assert.equal(parseCode(row[0]),base)
    assert.equal(parseCode(row[0].replace('-','')),base)
    assert.throws(()=>parseCode(base+'-'+((Number(row[0].at(-1))+1)%10)),/check digit/)
    for (const [i,language] of langs.entries()) {
      assert.ok(row[i+1].length)
      assert.equal(inspect({code:base,language}).entry.label,row[i+1])
    }
    const path=inspect({code:base}).broader
    if (!path.length) roots++
    else {
      const parent=path.at(-1).code
      const children=inspect({code:parent,limit:100}).narrower
      assert.ok(children.some(x=>x.code===base))
    }
  }
  assert.equal(roots,45)
})
test('word search, alias, accents, punctuation, bilingual and prefix paging',()=>{
  assert.equal(search({query:'web design'}).results[0].fullCode,'72413000-8')
  assert.equal(search({query:'IT support'}).results[0].code,'72610000')
  assert.equal(search({query:'conception sites',language:'FR'}).results[0].code,'72413000')
  assert.equal(search({query:'diseño sitios',language:'ES'}).results[0].code,'72413000')
  assert.equal(search({query:'diseno sitios',language:'ES'}).results[0].code,'72413000')
  assert.equal(search({query:'website-gestaltung',language:'DE'}).results[0].code,'72413000')
  assert.equal(search({query:'school catering',language:'NL'}).results[0].code,'55524000')
  assert.equal(search({query:'03221260'}).results[0].label,'Mushrooms')
  const pg=search({query:'5552',limit:1})
  assert.equal(pg.nextOffset,1)
  assert.notEqual(pg.results[0].code,search({query:'5552',offset:1}).results[0].code)
  assert.equal(search({query:'XyzzyAbcd'}).total,0)
  assert.equal(inspect({code:'55524000'}).broader.at(-1).fullCode,'55520000-1')
  assert.throws(()=>parseCode('00000000'))
  assert.throws(()=>parseCode(55524000))
  assert.throws(()=>search({query:'##'}))
})
test('query shape, UTC rollover, leap day, CPV omission and validation',()=>{
  const a = prepare({country:'DEU',cpv:'72413000-8',days:2},now)
  assert.equal(a.since,'2025-12-31')
  assert.equal(a.query,'publication-date >= 20251231 AND buyer-country = DEU AND classification-cpv = 72413000 AND form-type = competition SORT BY publication-date DESC')
  assert.equal(new URL(a.officialSearch).searchParams.get('query'),a.query)
  assert.deepEqual(a.normalizedRequest.body,{country:'DEU',cpv:'72413000',days:2,language:'eng',page:1,limit:5})
  const b=prepare({country:'FRA',days:2},new Date('2024-03-01T14:30:00Z'))
  assert.equal(b.since,'2024-02-29')
  assert.ok(!b.query.includes('classification-cpv'))
  assert.ok(!('cpv' in b.normalizedRequest.body))
  assert.equal(new Set(countries).size,31)
  for (const country of countries) assert.ok(prepare({country,days:1},now).query.includes(country))
  for (const d of [{country:'USA'},{country:'DEU',days:0},{country:'DEU',page:101},{country:'DEU',limit:11},{country:'DEU',url:'untrusted'},{country:'DEU',language:'EN'}]) {
    assert.throws(()=>tools.ted_prepare.schema.parse(d))
  }
  assert.throws(()=>prepare({country:'DEU',cpv:'55524000-0'}))
  assert.throws(()=>prepare({country:'DEU AND TRUE'}))
})
test('read-only preview sends a single, narrowly scoped request',async()=>{
  let calls = 0
  const fake=async(url,init)=>{
    calls++
    assert.equal(url,'https://api.ted.europa.eu/v3/notices/search')
    assert.equal(init.redirect,'error')
    assert.equal(init.credentials,'omit')
    assert.deepEqual(Object.keys(init.headers),['content-type','accept'])
    assert.equal(JSON.parse(init.body).limit,1)
    return list([sample],3)()
  }
  const d=await preview({country:'DEU',language:'deu',cpv:'72000000',limit:1},fake,now)
  assert.equal(calls,1)
  assert.equal(d.nextPage,2)
  const item=d.results[0]
  assert.equal(item.cpvMatch,'prefix only')
  assert.equal(item.title,'Übungsbeispiel')
  assert.deepEqual(item.buyers,['A'])
  assert.equal(item.date,'2026-01-01')
  assert.equal(item.estimatedValue,null)
  assert.equal(item.sourceUrl,'https://ted.europa.eu/en/notice/-/detail/120-2026')
})
test('coexistence, fallback, missing amounts, empty pages and capped lists',async()=>{
  const direct={...sample,'classification-cpv':['72000000','72263000'],'estimated-value-proc':0,'estimated-value-cur-proc':'EUR'}
  const partial={...sample,'classification-cpv':['45234000'],'estimated-value-proc':'-1'}
  const d=await preview({country:'DEU',cpv:'72000000',language:'ita'},list([direct,partial]),now)
  assert.equal(d.results[0].cpvMatch,'listed')
  assert.equal(d.results[0].titleLanguage,'eng')
  assert.equal(d.results[0].estimatedValue,0)
  assert.equal(d.results[1].cpvMatch,'verify in notice')
  assert.equal(d.results[1].estimatedValue,null)
  assert.equal(d.nextPage,null)
  const empty=await preview({country:'DEU',cpv:'72000000'},list([]),now)
  assert.equal(empty.returned,0)
  assert.match(empty.notes.at(-1),/omit/)
  const large={...sample,'classification-cpv':[...Array.from({length:50},(_,i)=>String(30000000+i)),'72000000']}
  const x=(await preview({country:'DEU',cpv:'72000000'},list([large]),now)).results[0]
  assert.equal(x.cpv.length,35)
  assert.equal(x.cpv[0],'72000000')
  assert.equal(x.cpvCount,51)
})
test('no fallback on server errors, unsafe shapes or oversized results',async()=>{
  const args={country:'DEU'}
  await assert.rejects(preview(args,async()=>new Response(null,{status:429})),/429/)
  await assert.rejects(preview(args,async()=>{throw new Error('mock')}),/reach/)
  await assert.rejects(preview(args,async()=>new Response('bad')),/JSON/)
  await assert.rejects(preview(args,async()=>new Response('{}',{headers:{'content-length':'5000000'}})),/smaller/)
  await assert.rejects(preview(args,list([{...sample,'publication-number':'../bad'}])),/publication/)
  await assert.rejects(preview(args,list([], -1)),/shape/)
  await assert.rejects(preview({...args,limit:1},list([sample,sample])),/shape/)
})
test('notice number comparisons de-duplicate per sample',()=>{
  assert.deepEqual(compare({before:['1-2026','1-2026','2-2026'],after:['2-2026','3-2026','3-2026']}).duplicates,{before:1,after:1})
  const out=compare({before:['1-2026','2-2026'],after:['2-2026','3-2026']})
  assert.deepEqual(out.added,['3-2026'])
  assert.deepEqual(out.notSeenAgain,['1-2026'])
  assert.deepEqual(out.inBoth,['2-2026'])
  assert.throws(()=>compare({before:['text'],after:[]}))
})
