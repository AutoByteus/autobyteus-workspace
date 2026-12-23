// The app's side of the two nodes: each owner call runs inside that VM, on its loopback, with its own credential.
import { spawnSync } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
export const VM = { office: 'linux-c', laptop: 'linux-d' }
const TART = `${process.env.HOME}/.cache/mac-vm-834/t.sh`
export function sh(node, command, input) {
  const run = spawnSync(TART, ['exec', ...(input === undefined ? [] : ['-i']), VM[node], 'bash', '-lc', command], { input, encoding: 'utf8', maxBuffer: 64 << 20, timeout: 180_000 })
  return { code: run.status, out: (run.stdout ?? '').trimEnd(), err: (run.stderr ?? '').trimEnd() }
}
const call = (node, url, body) => {
  const run = sh(node, `curl -s -m 150 -w '\\n%{http_code}' -H @$HOME/j/auth -H 'content-type: application/json' --data-binary @- http://127.0.0.1:8000${url}`, JSON.stringify(body))
  if (run.code !== 0) throw new Error(`${node} ${url}: curl ${run.code} ${run.err}`)
  const at = run.out.lastIndexOf('\n')
  return { status: Number(run.out.slice(at + 1)), body: JSON.parse(run.out.slice(0, at) || 'null') }
}
export function gql(node, query, variables) {
  const { body } = call(node, '/graphql', { query, variables })
  if (body.errors?.length) throw new Error(`${node}: ${JSON.stringify(body.errors).slice(0, 600)}`)
  return body.data
}
export function act(node, action, input = {}) {
  const { status, body } = call(node, `/rest/extensions/shared-file-system/actions/${action}`, input)
  if (status !== 200) throw new Error(`${node} ${action}: ${status} ${JSON.stringify(body)}`)
  return body.output
}
export async function until(what, probe, ms = 60_000, every = 1000) {
  const end = Date.now() + ms
  let last
  for (;;) {
    try { last = probe(); if (last) return last } catch (error) { last = error.message }
    if (Date.now() > end) throw new Error(`timed out: ${what}; last: ${JSON.stringify(last)}`)
    await delay(every)
  }
}
