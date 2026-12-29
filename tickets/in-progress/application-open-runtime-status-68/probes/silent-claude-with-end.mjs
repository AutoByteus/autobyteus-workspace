// Does the end the reader gives (design DS-005) stop a Claude that never answers, and its program? The server's own
// `withClaudeControlQuery` with a `ReadDeadline`, the real Agent SDK, a scripted `claude` that only sleeps, no account.
// Run from autobyteus-server-ts (built) with Node 22 in a clean environment:
//   env -i HOME=<empty temp folder> PATH=<node 22 bin>:/usr/bin:/bin node ../tickets/in-progress/application-open-runtime-status-68/probes/silent-claude-with-end.mjs
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'
const load = (file) => import(pathToFileURL(path.resolve(file)).href)
const { query } = await load('node_modules/@anthropic-ai/claude-agent-sdk/sdk.mjs')
const { withClaudeControlQuery } = await load('dist/runtime-management/claude/client/claude-sdk-control-query.js')
const { createReadDeadline, isDeadlineExceeded } = await load('dist/runtime-management/read-deadline.js')
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'silent-claude-'))
const cli = path.join(temp, 'claude')
fs.writeFileSync(cli, `#!/bin/sh\necho $$ >> ${temp}/pids\nexec sleep 600\n`, { mode: 0o755 })
const alive = () => fs.readFileSync(`${temp}/pids`, 'utf8').trim().split('\n').filter((pid) => {
  try { return !/^Z/.test(execFileSync('ps', ['-o', 'stat=', '-p', pid], { encoding: 'utf8' }).trim()) } catch { return false }
}).length
const queryFn = (input) => query({ ...input, options: { ...input.options, cwd: temp, pathToClaudeCodeExecutable: cli, settingSources: [], env: { HOME: temp, PATH: '/usr/bin:/bin' } } })
for (const ask of [1, 2]) {
  const started = Date.now()
  const end = await withClaudeControlQuery({ queryFn, deadline: createReadDeadline(3_000) }, (control) => control.supportedModels())
    .then(() => 'answered', (error) => (isDeadlineExceeded(error) ? 'ended by its deadline' : `failed: ${error.message}`))
  const after = ((Date.now() - started) / 1000).toFixed(1)
  await new Promise((resolve) => setTimeout(resolve, 6_000))
  console.log(`ask ${ask}: ${end} after ${after} s; programs still running 6 s later: ${alive()}`)
}
fs.rmSync(temp, { recursive: true, force: true })
process.exit()
