// AR-003: a contract-8 catalog entry whose tool has one more optional field, read by the built server.
// The dist of this worktree is the trial's build (E-01), whose reader parses `agentTools` with the applications' parser, as the design does.
import path from 'node:path'; import { pathToFileURL } from 'node:url'
const { readExtensionCatalogEntry: read } = await import(pathToFileURL(path.join(process.argv[2], 'dist/extensions/domain/extension-description.js')).href)
const entry = (contractVersion, tool = {}, top = {}) => ({ id: 'greeter', name: 'Greeter', description: 'd', version: '1.0.0', contractVersion, offeredOn: 'every-node', platforms: ['linux-x64'], packageUrl: 'https://example.org/a.tar.gz', sha256: '0'.repeat(64), ...top,
  agentTools: [{ name: 'greet', description: 'Greets.', inputSchema: { type: 'object' }, ...tool }] })
for (const [what, value] of [['contract 8', entry(8)], ['contract 8, unknown field on the extension', entry(8, {}, { colour: 'red' })], ['contract 8, unknown field on a tool', entry(8, { title: 'Greet' })], ['contract 9, unknown field on a tool', entry(9, { title: 'Greet' })]])
  try { const d = read(value); console.log(`${what}: read, ${d.agentTools.length} tool(s)`) } catch (e) { console.log(`${what}: REFUSED (${e.message}) -> the catalog reader skips the entry`) }
