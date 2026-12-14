// API-06 / API-07 built-output probe (temporary). Run from a server directory that holds `dist/` and resolves `autobyteus-ts`
// (the workspace's autobyteus-server-ts, or the deployed `pnpm deploy --prod` package), with this file copied into that directory.
//   node built-probe.mjs                      checks 1-6 against the built writer and core's built module
//   SENTINEL=1 node --import ./sentinel-register.mjs built-probe.mjs   check 7: the writer takes its id from the owner's export
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { createRawTraceId, RawTraceItem } from 'autobyteus-ts/memory/models/raw-trace-item.js'
import { RunMemoryFileStore } from 'autobyteus-ts/memory/store/run-memory-file-store.js'

const root = process.cwd()
const writerPath = path.join(root, process.env.WRITER_FILE ?? 'dist/agent-memory/store/external-runtime-memory-writer.js')
const { ExternalRuntimeMemoryWriter } = await import(pathToFileURL(writerPath).href)
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const NOW = 1720000000123
const mode = process.env.SENTINEL === '1' ? 'sentinel' : 'normal'
console.log(`probe mode=${mode} root=${root} node=${process.version}`)

// The built owner module the server resolves, as a path
const ownerUrl = import.meta.resolve('autobyteus-ts/memory/models/raw-trace-item.js')
const ownerPath = fs.realpathSync(fileURLToPath(ownerUrl))
console.log('owner module resolved to', ownerPath)
assert.match(ownerPath, /\/autobyteus-ts(@[^/]*)?\/dist\/memory\/models\/raw-trace-item\.js$|\/autobyteus-ts\/dist\/memory\/models\/raw-trace-item\.js$/)
assert.equal(typeof createRawTraceId, 'function')

if (mode === 'normal') {
  // 1. the compiled writer imports the owner's export and holds no copy of the template
  if (process.env.SKIP_TEXT !== '1') {
    const compiled = fs.readFileSync(writerPath, 'utf8')
    assert.match(compiled, /import \{ createRawTraceId, RawTraceItem \} from "autobyteus-ts\/memory\/models\/raw-trace-item\.js"/)
    assert.match(compiled, /id: input\.id \?\? createRawTraceId\(\)/)
    assert.doesNotMatch(compiled, /node:crypto|randomUUID|rt_\$\{|`rt_/)
    console.log('PASS 1 compiled writer: imports createRawTraceId from "autobyteus-ts/memory/models/raw-trace-item.js", id: input.id ?? createRawTraceId(); no node:crypto, randomUUID or template')
  } else console.log('SKIP 1 compiled-text check (control run)')

  // 2. the owner's built output is the same shape (the function the writer calls)
  assert.match(createRawTraceId(NOW), new RegExp(`^rt_${NOW}_${UUID}$`))
  console.log('PASS 2 owner createRawTraceId(' + NOW + ') =', createRawTraceId(NOW))

  const realNow = Date.now
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'api98r4-built-'))
  try {
    Date.now = () => NOW
    const memoryDir = path.join(tmp, 'run')
    fs.mkdirSync(memoryDir)
    const writer = new ExternalRuntimeMemoryWriter({ memoryDir })
    const providerSeconds = 1600000000.5 // the caller's own time: never part of the id
    const user = writer.appendRawTrace({ traceType: 'user', turnId: 'turn-1', content: 'hello', sourceEvent: 'test-user', ts: providerSeconds })
    const assistant = writer.appendRawTrace({ traceType: 'assistant', turnId: 'turn-1', content: 'hi', sourceEvent: 'test-assistant', ts: providerSeconds })
    const failure = writer.appendTurnFailure({ turn_id: 'turn-1', code: 'RUNTIME_ERROR', message: 'limit', error_kind: null, runtime_kind: 'codex_app_server', llm_model_identifier: 'gpt-5.5' }, null)
    // 3. three records in one millisecond: three distinct ids of the one shape, with the clock's time
    const ids = [user, assistant, failure].map((t) => t.id)
    for (const id of ids) assert.match(id, new RegExp(`^rt_${NOW}_${UUID}$`))
    assert.equal(new Set(ids).size, 3)
    const stored = new RunMemoryFileStore(memoryDir).listRawTraceDicts()
    assert.deepEqual(stored.map((r) => r.id), ids)
    console.log('PASS 3 built writer, user + assistant + turn failure in one millisecond:', ids.join(' '))

    // 4. the stored line is, byte for byte apart from the uuid, the line the base writer's own template would have produced
    const oldStyle = new RawTraceItem({ id: `rt_${Date.now()}_${randomUUID()}`, ts: providerSeconds, turnId: 'turn-1', seq: 1, traceType: 'user', content: 'hello', sourceEvent: 'test-user' }).toDict()
    const maskId = (s) => s.replace(new RegExp(`"id":"rt_${NOW}_${UUID}"`), '"id":"rt_<ms>_<uuid>"')
    const rawLines = fs.readFileSync(path.join(memoryDir, 'raw_traces_active.jsonl'), 'utf8').split('\n').filter(Boolean)
    assert.equal(rawLines.length, 3)
    assert.equal(maskId(rawLines[0]), maskId(JSON.stringify(oldStyle)))
    assert.deepEqual(Object.keys(stored[0]), Object.keys(oldStyle))
    console.log('PASS 4 stored line 1 equals the old-template record byte for byte with the uuid masked:', maskId(rawLines[0]))

    // 5. a supplied id is kept as given; building alone writes nothing
    const marker = writer.buildRawTrace({ id: 'rt_runtime_switch_abc123', traceType: 'user', turnId: 'turn-2', content: 'switch', sourceEvent: 'test' })
    assert.equal(marker.id, 'rt_runtime_switch_abc123')
    assert.equal(new RunMemoryFileStore(memoryDir).listRawTraceDicts().length, 3)
    console.log('PASS 5 supplied id kept: rt_runtime_switch_abc123; a build alone writes nothing (3 records)')

    // 6. a writer recreated on the same folder (a server restart) continues the file with a new distinct id
    const again = new ExternalRuntimeMemoryWriter({ memoryDir })
    const next = again.appendRawTrace({ traceType: 'user', turnId: 'turn-2', content: 'later', sourceEvent: 'test' })
    assert.match(next.id, new RegExp(`^rt_${NOW}_${UUID}$`))
    assert.equal(new Set([...ids, next.id]).size, 4)
    console.log('PASS 6 a writer recreated on the same folder adds a fourth distinct id:', next.id)
  } finally {
    Date.now = realNow
    fs.rmSync(tmp, { recursive: true, force: true })
  }
} else {
  // 7. the loader replaced ONLY the owner's export for the writer's import. If the writer's id comes out as the sentinel,
  //    the built writer takes it from the owner's export: no copy of the template, no other id source.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'api98r4-sentinel-'))
  try {
    const memoryDir = path.join(tmp, 'run')
    fs.mkdirSync(memoryDir)
    const writer = new ExternalRuntimeMemoryWriter({ memoryDir })
    const made = writer.appendRawTrace({ traceType: 'user', turnId: 'turn-1', content: 'x', sourceEvent: 'test' })
    assert.equal(made.id, 'rt_SENTINEL_FROM_OWNER')
    const failure = writer.appendTurnFailure({ turn_id: 'turn-1', code: 'RUNTIME_ERROR', message: 'limit', error_kind: null, runtime_kind: 'codex_app_server', llm_model_identifier: 'gpt-5.5' }, null)
    assert.equal(failure.id, 'rt_SENTINEL_FROM_OWNER')
    const supplied = writer.buildRawTrace({ id: 'rt_runtime_switch_keepme', traceType: 'user', turnId: 'turn-1', content: 'm', sourceEvent: 'test' })
    assert.equal(supplied.id, 'rt_runtime_switch_keepme')
    const stored = new RunMemoryFileStore(memoryDir).listRawTraceDicts()
    assert.deepEqual(stored.map((r) => r.id), ['rt_SENTINEL_FROM_OWNER', 'rt_SENTINEL_FROM_OWNER'])
    // the probe's own import of the owner is the unmodified one
    assert.match(createRawTraceId(NOW), new RegExp(`^rt_${NOW}_${UUID}$`))
    console.log('PASS 7 with only the owner export replaced for the writer: appendRawTrace and appendTurnFailure store id "rt_SENTINEL_FROM_OWNER"; a supplied id is still kept (rt_runtime_switch_keepme)')
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}
