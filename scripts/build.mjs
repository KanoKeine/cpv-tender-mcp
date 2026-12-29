import {build} from 'esbuild'
import {mkdirSync,readFileSync,writeFileSync,copyFileSync,cpSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {tools} from '../src/tools.mjs'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const base = 'dist/cpv-tender-kit'
const mcpb = 'dist/cpv-tender-kit.mcpb'
const zip = 'dist/cpv-tender-kit-portable.zip'
const file = name=>readFileSync(name,'utf8')
const project = JSON.parse(file('package.json'))
const version=project.version
const repo=project.homepage
const run=(cmd,args)=>execFileSync(cmd,args,{stdio:'inherit'})
for (const n of [base,'dist/desktop',mcpb,zip]) rmSync(n,{recursive:true,force:true})
mkdirSync(base+'/src',{recursive:true})
mkdirSync(base+'/data',{recursive:true})
const result=await build({
  entryPoints:['src/server.mjs','src/cli.mjs'],outdir:base+'/src',outExtension:{'.js':'.mjs'},
  bundle:true,platform:'node',target:'node22',format:'esm',legalComments:'inline',metafile:true,
  banner:{js:'import {createRequire as _createRequire} from "node:module"; const require = _createRequire(import.meta.url);'}
})
const vendors=[...new Set(Object.keys(result.metafile.inputs).filter(x=>x.startsWith('node_modules/')).map(x=>{
  const dirs=x.split('/')
  return dirs.slice(1,dirs[1].startsWith('@')?3:2).join('/')
}))].sort()
const notices=vendors.map(v=>{
 const info=JSON.parse(file('node_modules/'+v+'/package.json'))
 return v+' '+info.version+'\n'+file('node_modules/'+v+'/LICENSE')
}).join('\n\n')
writeFileSync(base+'/THIRD-PARTY.txt','Included libraries bundled from published distributions with esbuild.\n\n'+notices)
for (const name of ['LICENSE','README.md','DATA.md','data/cpv.json.gz']) copyFileSync(name,base+'/'+name)
for (const name of ['examples','docs']) cpSync(name,base+'/'+name,{recursive:true})
cpSync(base,'dist/desktop',{recursive:true})
rmSync('dist/desktop/src/cli.mjs')
const manifest={manifest_version:'0.3',name:'cpv-tender-kit',display_name:'CPV Tender Kit',
  version,description:project.description,author:{name:project.author},homepage:repo,
  repository:{type:'git',url:repo+'.git'},documentation:repo+'#readme',support:repo+'/issues',
  icon:'docs/icon.png',license:'MIT',keywords:['cpv','procurement','tenders','ted'],
  server:{type:'node',entry_point:'src/server.mjs',mcp_config:{command:'node',args:['${__dirname}/src/server.mjs']}},
  compatibility:{runtimes:{node:'>=22.14.0'}},
  tools:Object.entries(tools).filter(([,t])=>!t.network).map(([name,t])=>({name,description:t.description}))}
writeFileSync('dist/desktop/manifest.json',JSON.stringify(manifest,null,2)+'\n')
const cli=resolve('node_modules/@anthropic-ai/mcpb/dist/cli/cli.js')
run(process.execPath,[cli,'validate','dist/desktop/manifest.json'])
run(process.execPath,[cli,'pack','dist/desktop',mcpb])
run('python3',['scripts/zip.py'])
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
writeFileSync('dist/SHA256SUMS.txt',[mcpb,zip].map(p=>hash(p)+'  '+p.split('/').at(-1)+'\n').join(''))
const registry={
  $schema:'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json',
  name:'io.github.kanokeine/cpv-tender-mcp',title:'CPV Tender Kit',
  description:'Look up EU procurement codes in eight languages and prepare TED competition searches offline.',
  repository:{url:repo,source:'github'},version,websiteUrl:repo,
  packages:[{registryType:'mcpb',identifier:repo+'/releases/download/v'+version+'/cpv-tender-kit.mcpb',
    fileSha256:hash(mcpb),transport:{type:'stdio'}}]}
writeFileSync('dist/server.json',JSON.stringify(registry,null,2)+'\n')
console.log('Runtime libraries:',vendors.join(', '))
console.log(file('dist/SHA256SUMS.txt'))
