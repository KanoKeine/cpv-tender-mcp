#!/usr/bin/env node
import {tools} from './tools.mjs'

const [name,raw,...flags]=process.argv.slice(2)
if (!name||name==='--help') {
  console.log('node src/cli.mjs TOOL JSON [--online]\n')
  for(const [id,tool] of Object.entries(tools)) console.log(id+(tool.network?' (--online)':'')+'   '+tool.description)
} else {
  try {
    if(!Object.hasOwn(tools,name)) throw new Error('Unknown tool. Run with --help.')
    const tool = tools[name]
    if (tool.network&&!flags.includes('--online')) throw new Error('Pass --online to send query filters to the TED public API.')
    const args = tool.schema.parse(JSON.parse(raw||'{}'))
    console.log(JSON.stringify(await tool.run(args),null,2))
  } catch (e) {
    console.error(e.issues?.map(i=>i.path.join('.')+' '+i.message).join('\n')??e.message)
    process.exitCode=1
  }
}
