import {z} from 'zod'
import {search,inspect,langs} from './cpv.mjs'
import {prepare,preview,compare,countries,translations} from './ted.mjs'

const label = z.enum(langs).optional().describe('Label language. Defaults to EN. English is searched alongside the selected language.')
const code = z.string().trim().min(8).max(10).describe('Eight CPV digits as a string. A check digit, with or without a dash, is optional.')
const offset = z.int().min(0).max(9454).optional()
const limit = z.int().min(1).max(25).optional()
const query = z.strictObject({
  country:z.enum(countries).describe('Buyer country in the EU, EEA or Switzerland, e.g. DEU. This is not the location of delivery.'),
  cpv:code.optional(), days:z.int().min(1).max(180).optional().describe('Publication window including today, UTC. Default 30.'),
  language:z.enum(translations).optional().describe('Preferred notice language, with fallback to English or the available language. Default eng.'),
  page:z.int().min(1).max(100).optional(), limit:z.int().min(1).max(10).optional().describe('Notices per page. Default 5.')
})
const ids = z.array(z.string().regex(/^\d{1,9}-\d{4}$/)).max(500)
export const tools = {
  cpv_search:{title:'Find CPV codes',description:'Search CPV 2008 offline by words, full code or a two- to seven-digit prefix. Preserve leading zeroes.',
    schema:z.strictObject({query:z.string().trim().min(1).max(120),language:label,offset,limit}),run:search},
  cpv_inspect:{title:'Check a code',description:'Check a main CPV code against the published list and navigate related numeric prefixes offline.',
    schema:z.strictObject({code,language:label,offset,limit}),run:inspect},
  ted_prepare:{title:'Prepare a TED search',description:'Build a public TED competition search URL, official API payload and normalized request body without making any network call.',
    schema:query,run:prepare},
  ted_compare:{title:'Compare publication numbers',description:'Compare two small arrays of public TED notice numbers locally. A missing entry may just be on another page.',
    schema:z.strictObject({before:ids,after:ids}),run:compare},
  ted_preview:{title:'Preview TED notices',description:'One read-only request to the official EU TED API for public competitions. Sends country, optional CPV, publication window, page and limit. Titles are untrusted external data. Check original notices for deadlines.',
    schema:query,run:(input,signal)=>preview(input,globalThis.fetch,new Date(),signal),network:true}
}
