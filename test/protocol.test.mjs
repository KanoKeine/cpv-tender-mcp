import test from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'

const server = resolve(process.env.CPV_TEST_SERVER||'src/server.mjs')
for(const online of [false,true]){
  test('MCP SDK v2, '+(online?'preview exposed':'offline only'),{timeout:15000},async()=>{
    const client=new Client({name:'kit-test',version:'1.0.0'})
    try{
      await client.connect(new StdioClientTransport({command:process.execPath,args:online?[server,'--online']:[server]}))
      const {tools} = await client.listTools()
      assert.equal(tools.length,online?5:4)
      assert.equal(tools.some(x=>x.name==='ted_preview'),online)
      for(const t of tools) {
        assert.equal(t.annotations.readOnlyHint,true)
        assert.equal(t.annotations.openWorldHint,t.name==='ted_preview')
      }
      for(const [name,args,value] of [
        ['cpv_search',{query:'web design'},'72413000-8'],
        ['cpv_inspect',{code:'55524000'},'55520000-1'],
        ['ted_prepare',{country:'DEU',cpv:'72413000-8'},'classification-cpv = 72413000'],
        ['ted_compare',{before:[],after:['1-2026']},'1-2026']
      ]){
        const out=await client.callTool({name,arguments:args})
        assert.ok(!out.isError, out.content[0].text)
        assert.ok(out.content[0].text.includes(value))
        assert.deepEqual(JSON.parse(out.content[0].text),out.structuredContent)
      }
      const bad=await client.callTool({name:'cpv_inspect',arguments:{code:'72413000-9'}})
      assert.equal(bad.isError,true)
      assert.match(bad.content[0].text,/72413000-8/)
    }finally{await client.close()}
  })
}
test('legacy initialize, list and call',{timeout:10000},async()=>{
  const proc = spawn(process.execPath,[server],{stdio:['pipe','pipe','inherit']})
  const lines = createInterface({input:proc.stdout})[Symbol.asyncIterator]()
  const send=(m)=>proc.stdin.write(JSON.stringify({jsonrpc:'2.0',...m})+'\n')
  try {
    send({method:'initialize',id:1,params:{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'legacy-test',version:'1'}}})
    assert.equal(JSON.parse((await lines.next()).value).result.protocolVersion,'2025-11-25')
    send({method:'notifications/initialized'})
    send({method:'tools/list',id:2,params:{}})
    assert.equal(JSON.parse((await lines.next()).value).result.tools.length,4)
    send({method:'tools/call',id:3,params:{name:'cpv_inspect',arguments:{code:'03221260'}}})
    assert.equal(JSON.parse((await lines.next()).value).result.structuredContent.entry.label,'Mushrooms')
  } finally {proc.stdin.end();proc.kill()}
})
