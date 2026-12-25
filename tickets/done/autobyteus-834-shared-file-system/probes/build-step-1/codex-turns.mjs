// Build step 1 proof harness (autobyteus-834, throwaway), inside a test VM: one `codex app-server` process (as AutoByteus
// keeps it) works in the shared folder for several turns of one thread; the storage is lost and comes back between and
// during turns. The sandbox modes are the two AutoByteus uses.
// usage: OPENAI_PORT=... OPENAI_TOKEN=... node codex-turns.mjs <shared folder> <share script> <sandbox mode>
import { spawn, execFileSync } from 'node:child_process'
import { createInterface } from 'node:readline'
import { mkdirSync, writeFileSync } from 'node:fs'

const [folder, share, sandbox] = process.argv.slice(2)
const home = process.env.HOME, codexHome = `${home}/proof/codex-home`
mkdirSync(codexHome, { recursive: true })
writeFileSync(`${codexHome}/config.toml`, `model = "gpt-6.1-terra"
model_provider = "proof"
model_reasoning_effort = "medium"
[model_providers.proof]
name = "proof"
base_url = "http://127.0.0.1:${process.env.OPENAI_PORT}/v1"
env_key = "PROOF_TOKEN"
wire_api = "responses"
`, { mode: 0o600 })
const t0 = Date.now(), at = () => `[${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s]`
const storage = (word) => console.log(at(), execFileSync('bash', [share, word]).toString().trim())
const env = { PATH: `${home}/n/bin:/usr/bin:/bin:/usr/sbin:/sbin`, HOME: home, CODEX_HOME: codexHome, PROOF_TOKEN: process.env.OPENAI_TOKEN }
const codex = spawn('codex', ['app-server'], { cwd: folder, env, stdio: ['pipe', 'pipe', 'pipe'] })
let exited = false, turnOver = () => {}, nextId = 1
const waiting = new Map()
codex.stderr.on('data', (d) => { const text = d.toString(); if (/error/i.test(text)) console.log(at(), 'stderr:', text.slice(0, 300).trim()) })
codex.on('exit', (code, signal) => { exited = true; console.log(at(), `codex exited: code ${code} signal ${signal}`); turnOver(); for (const ok of waiting.values()) ok({}) })
const send = (method, params) => new Promise((ok) => { const id = nextId++; waiting.set(id, ok); codex.stdin.write(JSON.stringify({ id, method, params }) + '\n') })
createInterface({ input: codex.stdout }).on('line', (line) => {
  let m; try { m = JSON.parse(line) } catch { return console.log(at(), 'line:', line.slice(0, 200)) }
  if (m.id !== undefined && !m.method) { if (m.error) console.log(at(), 'error answer:', JSON.stringify(m.error).slice(0, 300)); waiting.get(m.id)?.(m.result ?? {}); waiting.delete(m.id); return }
  if (m.id !== undefined) return console.log(at(), 'request from codex (not answered):', m.method)
  if (m.method === 'item/completed') {
    const item = m.params.item
    if (item.type === 'commandExecution') console.log(at(), 'command', JSON.stringify(item.command).slice(0, 120), `-> ${item.status} exit ${item.exitCode}`, JSON.stringify(item.aggregatedOutput ?? '').slice(0, 220))
    if (item.type === 'fileChange') console.log(at(), 'file change', JSON.stringify((item.changes ?? []).map((c) => c.path)), `-> ${item.status}`)
    if (item.type === 'agentMessage') console.log(at(), 'message:', JSON.stringify(item.text).slice(0, 500))
  }
  if (m.method === 'error') console.log(at(), 'error:', JSON.stringify(m.params).slice(0, 300))
  if (m.method === 'turn/completed') { console.log(at(), `turn completed: ${m.params.turn.status}`, m.params.turn.error ? JSON.stringify(m.params.turn.error).slice(0, 300) : ''); turnOver() }
})
await send('initialize', { clientInfo: { name: 'proof', title: 'proof', version: '1' } })
codex.stdin.write(JSON.stringify({ method: 'initialized' }) + '\n')
const started = await send('thread/start', { cwd: folder, approvalPolicy: 'never', sandbox })
const threadId = started.thread?.id
console.log(at(), `thread started, sandbox ${sandbox}: ${Boolean(threadId)}`)
const turn = async (title, text, during) => {
  if (exited) return console.log(at(), `${title}: skipped, the program has ended`)
  console.log(at(), `== ${title}`)
  const done = new Promise((ok) => { turnOver = ok })
  void send('turn/start', { threadId, input: [{ type: 'text', text }] })
  during?.()
  const limit = setTimeout(() => { console.log(at(), `${title}: NO RESULT after 180 s`); turnOver() }, 180_000)
  await done
  clearTimeout(limit)
}
await turn('turn 1, storage there', 'Create the file turn1.txt containing one in the current directory, then run: cat turn1.txt. Reply with its output only.')
storage('lose')
await turn('turn 2, storage lost', 'Do all of these and report each result or error exactly, without retrying: (1) run: pwd; ls   (2) run: cat turn1.txt   (3) create turn2.txt containing two   (4) run: echo still-here')
storage('back')
await turn('turn 3, storage back', 'Create turn3.txt containing three, then run: cat turn1.txt turn3.txt; pwd. Reply with the output only.')
await turn('turn 4, storage lost during a running command', 'Run this one command, do not split it: for i in 1 2 3 4 5 6 7 8 9 10 11 12; do echo "line $i" >> slow.txt || echo "failed $i"; sleep 1; done; echo finished. Then reply with its output only, without retrying.', () => setTimeout(() => storage('lose'), 9000))
storage('back')
await turn('turn 5, storage back', 'Run: cat turn1.txt turn3.txt; wc -l < slow.txt; ls. Reply with the output only.')
console.log(at(), exited ? 'the program had ended before the end of the test' : 'the program is still running')
codex.stdin.end()
setTimeout(() => codex.kill(), 2000)
