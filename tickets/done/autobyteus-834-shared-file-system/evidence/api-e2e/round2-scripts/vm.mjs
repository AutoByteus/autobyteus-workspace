// My owner calls to the three VM nodes: each runs inside that VM, on its loopback, with its own credential.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
export const VM = { office: 'e834-a', laptop: 'e834-b', study: 'e834-c', mac: 'e834-m' }
export const PORT = { office: 18800, laptop: 18801, study: 18802, mac: 18803 }
const TART = `${process.env.HOME}/.cache/mac-vm-834/t.sh`
// The connected computers over SSH: the hypervisor's vsock device (used by `tart exec`) crashed a VM twice. The storage
// computer keeps `tart exec`, which still reaches it when its network is down.
const ipOf = (vm) => { try { return readFileSync(`${process.env.HOME}/.cache/e834-api/ip-${vm}`, 'utf8').trim() } catch { return undefined } }
export const IP = Object.fromEntries(Object.entries(VM).map(([node, vm]) => [node, ipOf(vm)]))
const SSH_IP = { ...IP, office: undefined }
const KEYS = `${process.env.HOME}/.cache/e834-api/ssh`
const SSH = ['-F', '/dev/null', '-i', `${KEYS}/id`, '-o', 'StrictHostKeyChecking=no', '-o', 'UserKnownHostsFile=/dev/null', '-o', 'LogLevel=ERROR',
  '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', '-o', 'ControlMaster=auto', '-o', `ControlPath=${KEYS}/cm-%h`, '-o', 'ControlPersist=120']
const quoted = (text) => `'${text.replaceAll("'", "'\\''")}'`
export function sh(node, command, input, timeout = 180_000) {
  const [program, args] = SSH_IP[node]
    ? ['ssh', [...SSH, ...(input === undefined ? ['-n'] : []), `admin@${SSH_IP[node]}`, `bash -lc ${quoted(command)}`]]
    : [TART, ['exec', ...(input === undefined ? [] : ['-i']), VM[node], 'bash', '-lc', command]]
  const run = spawnSync(program, args, { input, encoding: 'utf8', maxBuffer: 64 << 20, timeout })
  return { code: run.status, out: (run.stdout ?? '').trimEnd(), err: (run.stderr ?? '').trimEnd() }
}
export function must(node, command, input) {
  const done = sh(node, command, input)
  if (done.code !== 0) throw new Error(`${node}: ${command}\n${done.code}\n${done.out}\n${done.err}`)
  return done.out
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
export const say = (...parts) => console.log(new Date().toISOString().slice(11, 19), ...parts.map((p) => (typeof p === 'string' ? p : JSON.stringify(p))))
export const shares = (node) => gql(node, 'query{ fileShares { computer name path state } }').fileShares
export const nodeId = (node) => JSON.parse(must(node, 'curl -sf http://127.0.0.1:8000/rest/remote-access/status')).nodeId
export function pair(accepting, asking, name) {
  const addresses = [`http://192.168.64.1:${PORT[accepting]}`]
  const granted = gql(accepting, 'mutation($forNodeId: String!, $nameForAsker: String) { createPairingGrant(relation: "own", forNodeId: $forNodeId, nameForAsker: $nameForAsker) { grant addresses } }',
    { forNodeId: nodeId(asking), nameForAsker: asking }).createPairingGrant
  return gql(asking, 'mutation($address: String!, $addresses: [String!], $grant: String, $nodeId: String, $name: String) { pairWithNode(address: $address, addresses: $addresses, grant: $grant, nodeId: $nodeId, name: $name) { state peer { nodeId name address paired relation } } }',
    { address: addresses[0], addresses, grant: granted.grant, nodeId: nodeId(accepting), name }).pairWithNode
}
