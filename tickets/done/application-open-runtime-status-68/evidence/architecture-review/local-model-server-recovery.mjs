// Round 2, AR-007. Is a local model server asked again at the next start, as the design's walk of UC-004 says?
// The server's own ModelAvailabilityService (what the current-model policy calls), a scripted Ollama, no account.
// Run from autobyteus-server-ts (built) with Node 22 in a clean environment:
//   env -i HOME=<empty temp folder> PATH=<node 22 bin>:/usr/bin:/bin node ../tickets/in-progress/application-open-runtime-status-68/evidence/architecture-review/local-model-server-recovery.mjs
import http from 'node:http'; import path from 'node:path'; import { pathToFileURL } from 'node:url'
const load = (file) => import(pathToFileURL(path.resolve(file)).href)
let mode = 'answers', requests = 0
const held = new Set()
const make = () => http.createServer((req, res) => {
  requests += 1
  if (mode === 'silent') { held.add(res); return }
  res.setHeader('content-type', 'application/json')
  if (req.url.endsWith('/api/tags')) return res.end(JSON.stringify({ models: [{ model: 'tiny:latest', name: 'tiny:latest' }] }))
  res.end(req.url.endsWith('/api/ps') ? '{"models":[]}' : '{"model_info":{},"parameters":""}')
})
const listen = (server, port = 0) => new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server.address().port)))
const { ModelAvailabilityService } = await load('dist/llm-management/services/model-availability-service.js')
const { ModelCatalogService } = await load('dist/llm-management/services/model-catalog-service.js')
const { createReadDeadline, raceDeadline, isDeadlineExceeded } = await load('dist/runtime-management/read-deadline.js')
console.info = console.warn = () => {}
const scenario = (name, port) => {
  process.env.OLLAMA_HOSTS = `http://127.0.0.1:${port}`
  const catalog = new ModelCatalogService(), service = new ModelAvailabilityService(catalog)
  console.log(name)
  const ask = async (label) => {
    const before = requests
    const end = await raceDeadline(service.ensureModelAvailable(`tiny:latest:ollama@127.0.0.1:${port}`, 'LLM', 'autobyteus'), createReadDeadline(3_000))
      .then(() => 'available', (error) => (isDeadlineExceeded(error) ? 'ended by its deadline' : `failed: ${error.message}`))
    console.log(`  ${label}: ${end}; requests of this ask: ${requests - before}`)
  }
  return { catalog, ask }
}
{
  const free = make(), port = await listen(free)
  await new Promise((resolve) => free.close(resolve))
  const { catalog, ask } = scenario('server not running, then started', port)
  await ask('not running, first ask')
  await listen(make(), port)
  await ask('running, second ask')
  await ask('running, third ask')
  await catalog.reloadProviderModelCatalog('OLLAMA', 'autobyteus')
  await ask('after a forced load of the provider')
}
for (const forced of [false, true]) {
  mode = 'silent'
  const { catalog, ask } = scenario(`server silent, then answering${forced ? ', with a forced load' : ''}`, await listen(make()))
  await ask('silent, first ask')
  mode = 'answers'
  if (forced) await catalog.reloadProviderModelCatalog('OLLAMA', 'autobyteus')
  await ask('answering, second ask')
  if (forced) continue
  for (const response of held) response.destroy()
  await new Promise((resolve) => setTimeout(resolve, 500))
  await ask('the lost request has ended, third ask')
}
process.exit()
