// Build step 1 proof harness (autobyteus-834, throwaway), inside a test VM: one Claude Code process (as the Claude Agent SDK
// keeps it) works in the shared folder for several turns; the storage is lost and comes back between and during turns.
// usage: CLAUDE_PORT=... CLAUDE_TOKEN=... node claude-turns.mjs <shared folder> <share script>
import { spawn, execFileSync } from 'node:child_process'
import { createInterface } from 'node:readline'
import { mkdirSync } from 'node:fs'

const [folder, share] = process.argv.slice(2)
const home = process.env.HOME, config = `${home}/proof/claude-config`
mkdirSync(config, { recursive: true })
const t0 = Date.now(), at = () => `[${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s]`
const storage = (word) => console.log(at(), execFileSync('bash', [share, word]).toString().trim())
const env = { PATH: `${home}/n/bin:/usr/bin:/bin:/usr/sbin:/sbin`, HOME: home, CLAUDE_CONFIG_DIR: config, ANTHROPIC_BASE_URL: `http://127.0.0.1:${process.env.CLAUDE_PORT}`, ANTHROPIC_AUTH_TOKEN: process.env.CLAUDE_TOKEN, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1' }
const claude = spawn('claude', ['-p', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'bypassPermissions', '--model', 'deepseek-v4-flash'], { cwd: folder, env, stdio: ['pipe', 'pipe', 'pipe'] })
claude.stderr.on('data', (d) => console.log(at(), 'stderr:', d.toString().slice(0, 400).trim()))
let exited = false, turnOver = () => {}
claude.on('exit', (code, signal) => { exited = true; console.log(at(), `claude exited: code ${code} signal ${signal}`); turnOver() })
createInterface({ input: claude.stdout }).on('line', (line) => {
  let m; try { m = JSON.parse(line) } catch { return console.log(at(), 'line:', line.slice(0, 200)) }
  const blocks = Array.isArray(m.message?.content) ? m.message.content : []
  for (const b of blocks) {
    if (b.type === 'tool_use') console.log(at(), 'tool', b.name, JSON.stringify(b.input).slice(0, 160))
    if (b.type === 'tool_result') console.log(at(), '  ->', b.is_error ? 'ERROR' : 'ok', JSON.stringify(b.content).slice(0, 220))
  }
  if (m.type === 'result') { console.log(at(), `turn result: ${m.subtype} is_error=${m.is_error}`, JSON.stringify(m.result ?? '').slice(0, 400)); turnOver() }
})
const turn = async (title, text, during) => {
  if (exited) return console.log(at(), `${title}: skipped, the program has ended`)
  console.log(at(), `== ${title}`)
  const done = new Promise((ok) => { turnOver = ok })
  claude.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }] } }) + '\n')
  during?.()
  const limit = setTimeout(() => { console.log(at(), `${title}: NO RESULT after 180 s`); turnOver() }, 180_000)
  await done
  clearTimeout(limit)
}
await turn('turn 1, storage there', 'Use the Write tool to write the text one into turn1.txt in the current directory, then the Read tool to read it. Reply with its content only.')
storage('lose')
await turn('turn 2, storage lost', 'Do all of these and report each result or error exactly, without retrying: (1) Bash: pwd; ls   (2) Read turn1.txt   (3) Write the text two into turn2.txt   (4) Bash: echo still-here')
storage('back')
await turn('turn 3, storage back', 'Use the Write tool to write the text three into turn3.txt, then Bash: cat turn1.txt turn3.txt; pwd. Reply with the output only.')
await turn('turn 4, storage lost during a running command', 'Bash (one command, do not split it): for i in 1 2 3 4 5 6 7 8 9 10 11 12; do echo "line $i" >> slow.txt || echo "failed $i"; sleep 1; done; echo finished. Then reply with its output only, without retrying.', () => setTimeout(() => storage('lose'), 9000))
storage('back')
await turn('turn 5, storage back', 'Bash: cat turn1.txt turn3.txt; wc -l < slow.txt; ls. Reply with the output only.')
console.log(at(), exited ? 'the program had ended before the end of the test' : 'the program is still running')
claude.stdin.end()
