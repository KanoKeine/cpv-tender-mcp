import { McpServer } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { tools } from './tools.mjs'

const enabled = process.argv.includes('--online')
serveStdio(()=>{
  const server = new McpServer({name:'cpv-tender-mcp',version:'1.0.0'}, {capabilities:{tools:{}}})
  for (const [name,spec] of Object.entries(tools)) {
    if (spec.network&&!enabled) continue
    const annotations = { readOnlyHint:true, destructiveHint:false, idempotentHint:true, openWorldHint:!!spec.network }
    server.registerTool(name,{title:spec.title,description:spec.description,inputSchema:spec.schema,annotations},
      async(input,ctx)=>{
        try {
          const value = await spec.run(input, spec.network ? ctx?.signal : undefined)
          return {content:[{type:'text',text:JSON.stringify(value)}],structuredContent:value}
        } catch(err) {
          return {isError:true,content:[{type:'text',text:err instanceof Error?err.message:'Invalid input.'}]}
        }
      })
  }
  return server
})
