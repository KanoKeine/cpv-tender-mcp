import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const source = new URL('../data/cpv.json.gz', import.meta.url)
const { languages, rows } = JSON.parse(gunzipSync(readFileSync(source), {maxOutputLength: 5_000_000}))
export const langs = Object.freeze(languages)
export const credit = 'CPV 2008 • © European Union. Selected columns and normalized spacing. https://ted.europa.eu/en/simap/cpv'
const codes = rows.map(r => r[0].slice(0,8))
const ids = new Map(codes.map((c,i) => [c,i]))
if (ids.size !== 9454 || rows.length !== ids.size) throw new Error('Unexpected CPV data')
const normalize = s => s.toLowerCase().normalize('NFKD').replace(/\p{Mark}/gu, '')
    .replaceAll('ß','ss').replaceAll('ł','l').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const indexed = new Map()
function index(lang) {
  const i = langs.indexOf(lang)
  if (i < 0) throw new Error('Unknown label language.')
  if (!indexed.has(lang)) indexed.set(lang, rows.map(r => normalize(r[i+1])))
  return indexed.get(lang)
}
function show(code, lang) {
  const language = langs.indexOf(lang)
  if (language < 0) throw new Error('Unknown label language.')
  const row = rows[ids.get(code)]
  const out = {code, fullCode:row[0], label:row[language+1]}
  if (lang !== 'EN') out.english = row[1]
  return out
}
export function parseCode(text) {
  if (typeof text !== 'string') throw new Error('Give the code as text to preserve leading zeroes.')
  const match = /^([0-9]{8})(?:-?([0-9]))?$/.exec(text.trim())
  if (!match) throw new Error('Use eight CPV digits, optionally followed by the check digit. Example: 72413000-8.')
  const [,code,supplied] = match
  if (!ids.has(code)) throw new Error('Unknown CPV main code. Try searching a shorter prefix.')
  const full = rows[ids.get(code)][0]
  if (supplied && full.at(-1) !== supplied) throw new Error('Incorrect check digit. The published code is '+full+'.')
  return code
}
function stem(code) { return code.slice(0,2) + code.slice(2).replace(/0+$/,'') }
const up = new Map(), down = new Map(codes.map(c=>[c,[]]))
for (const c of codes) {
  const prefix = stem(c)
  for (let n = prefix.length-1; n >= 2; n--) {
    const key = prefix.slice(0,n).padEnd(8,'0')
    if (ids.has(key)) { up.set(c,key); down.get(key).push(c); break }
  }
}
export function inspect({code,language='EN',offset=0,limit=12}) {
  const id = parseCode(code)
  const parents = []
  for (let key=up.get(id); key; key=up.get(key)) parents.unshift(show(key,language))
  const children = down.get(id)
  return {entry:show(id,language),language,broader:parents,
    narrower:children.slice(offset,offset+limit).map(c=>show(c,language)),
    narrowerCount:children.length,nextOffset:offset+limit < children.length ? offset+limit : null,
    navigation:'Related codes are inferred from populated numeric prefixes. Inspect the official scope before choosing a code.',
    source:credit}
}
const phrases = new Map(Object.entries({
  'website design':'web site design','web design':'web site design',
  'school lunches':'school meals','school lunch':'school meals','school catering':'school catering',
  'mobile apps':'application software','graphic designer':'graphic design','cyber security':'security software',
  'website':'web site','it support':'computer support','cleaning offices':'office cleaning'
}))
export function search({query,language='EN',offset=0,limit=8}) {
  const input = query.trim()
  const q = normalize(input)
  if (!q) throw new Error('Enter words from a CPV label or at least two leading digits.')
  const codesOnly = /^[\d\s-]+$/.test(input)
  let terms = q, matches
  if (codesOnly) {
    if (/^[0-9]{2,7}$/.test(input)) matches = codes.filter(c=>c.startsWith(input))
    else matches = [parseCode(input)]
  } else {
    if (q.length < 2) throw new Error('Use at least two characters for text search.')
    terms = phrases.get(q) ?? q
    const words = [...new Set(terms.split(' '))]
    const columns = language==='EN' ? [index('EN')] : [index(language),index('EN')]
    const hits = []
    for (const [i,code] of codes.entries()) {
      let best = Infinity
      for(const [j,column] of columns.entries()) {
        const text = column[i]
        if (text===q) { best=Math.min(best,j); continue }
        const parts = text.split(' ')
        if (!words.every(w=>w.length<3 ? parts.includes(w) : text.includes(w))) continue
        const missing = words.filter(w=>!parts.includes(w)).length
        const score = 10 + 4*missing + j + (text.startsWith(terms)?0:2) + parts.length/20
        best=Math.min(best,score)
      }
      if (Number.isFinite(best)) hits.push([best,code])
    }
    matches = hits.sort((a,b)=>a[0]-b[0] || (a[1]<b[1]?-1:1)).map(hit=>hit[1])
  }
  const result = {language,total:matches.length,results:matches.slice(offset,offset+limit).map(c=>show(c,language)),
    nextOffset:offset+limit<matches.length?offset+limit:null,source:credit}
  if (terms!==q) result.expandedTerms = terms
  if (!matches.length) result.tip = 'Try fewer words, an English label or the first two to seven digits of a code.'
  return result
}
export const count = codes.length
