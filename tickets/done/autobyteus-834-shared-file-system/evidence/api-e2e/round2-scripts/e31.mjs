// E31: NAS-99 to NAS-101 and the un-pair part of AC-003 on the real joined nodes.
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync, chmodSync, unlinkSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { sh, must, gql, act, say, shares, nodeId, pair, until, PORT } from './vm.mjs'
const W = `${process.env.HOME}/.cache/e834-api`
const officeId = nodeId('office'), macId = nodeId('mac'), laptopId = nodeId('laptop')
const at = (node) => `http://192.168.64.1:${PORT[node]}`
const source = readFileSync(`${W}/tools/e31-peer.mjs`, 'utf8')
sh('laptop', 'cat > ~/j/e31-peer.mjs', source)
const signed = () => must('laptop', `~/n/bin/node ~/j/e31-peer.mjs ${at('office')} ${officeId}`)
const peers = (node) => gql(node, 'query{ peerNodes { nodeId name relation paired } }').peerNodes
const seen = (who) => peers('office').filter((p) => p.nodeId === who).map((p) => `${p.name} ${p.relation} paired=${p.paired}`).join() || '(not a peer)'
const folder = '/Volumes/autobyteus-files/projects'
const read = () => sh('laptop', `timeout 20 ls ${folder} | head -3; echo ls=\${PIPESTATUS[0]}`, undefined, 40_000)

say('--- NAS-99: own paired node, signed request. office holds the laptop as:', seen(laptopId))
say(signed())

say('--- NAS-101: phone, owner credential, no credential')
const header = (text) => { const file = `${W}/e31-header`; writeFileSync(file, text); chmodSync(file, 0o600); return file }
const owner = (node) => `authorization: Bearer ${readFileSync(`${W}/cred-e834-${node}`, 'utf8').trim()}\n`
const state = JSON.parse(readFileSync(`${W}/phone-state.json`, 'utf8'))
const session = JSON.parse(state.origins[0].localStorage.find((i) => i.name.endsWith('mobile_session')).value)
const phone = `authorization: Bearer ${session.credential}\n`
const curl = (args) => { const run = spawnSync('curl', ['-s', '-m', '20', '-w', ' -> %{http_code}', ...args], { encoding: 'utf8' }); return (run.stdout ?? '').slice(0, 300) }
const upgrade = ['-H', 'connection: Upgrade', '-H', 'upgrade: websocket', '-H', 'sec-websocket-version: 13', '-H', 'sec-websocket-key: AAAAAAAAAAAAAAAAAAAAAA==']
function routes(node, who, auth) {
  const to = node === 'office' ? officeId : macId
  const file = auth ? ['-H', `@${header(auth)}`] : []
  const body = JSON.stringify({ fromNodeId: laptopId, toNodeId: to, extensionId: 'shared-file-system', input: { kind: 'share' } })
  say(node, who, 'message', curl([...file, '-H', 'content-type: application/json', '--data-binary', body, `${at(node)}/rest/remote/extension-messages`]))
  const query = `fromNodeId=${laptopId}&toNodeId=${to}&extensionId=shared-file-system&certificate=${'A'.repeat(43)}`
  say(node, who, 'stream ', curl([...file, ...upgrade, `${at(node)}/rest/remote/extension-streams?${query}`]))
}
function control(node, who, auth) {
  say(node, who, 'CONTROL /graphql', curl(['-H', `@${header(auth)}`, '-H', 'content-type: application/json', '--data-binary', '{"query":"query{ fileShares { computer name path state } }"}', `${at(node)}/graphql`]))
}
control('mac', 'phone', phone)
control('office', 'owner', owner('a'))
for (const [who, auth] of [['no credential', null], ['owner credential', owner('a')]]) routes('office', who, auth)
for (const [who, auth] of [['no credential', null], ['owner credential', owner('m')], ['phone credential', phone]]) routes('mac', who, auth)
say('office, owner credential from the computer itself (loopback):',
  must('office', `curl -s -m 20 -w ' -> %{http_code}' -H @$HOME/j/auth -H 'content-type: application/json' --data-binary '{}' http://127.0.0.1:8000/rest/remote/extension-messages`))
unlinkSync(`${W}/e31-header`)

say('--- AC-003: the pair ends while the laptop has the share open')
say('laptop before:', shares('laptop'), read().out.replaceAll('\n', ' '))
sh('laptop', `nohup bash -c 'exec 3<${folder}/$(ls ${folder} | head -1) 2>/dev/null; while true; do if timeout 20 ls ${folder} >/dev/null 2>~/j/e31.err; then echo "$(date +%s.%N) ok"; else echo "$(date +%s.%N) fail $(cat ~/j/e31.err | head -1)"; fi; sleep 0.5; done' > ~/j/e31-watch.log 2>&1 < /dev/null & echo $! > ~/j/e31-watch.pid`)
await delay(2000)
const unpairedAt = Number(must('office', 'date +%s.%N'))
say('office unpairs the laptop:', gql('office', 'mutation($nodeId: String!) { unpairPeerNode(nodeId: $nodeId) }', { nodeId: laptopId }))
await delay(20_000)
must('laptop', 'kill $(cat ~/j/e31-watch.pid)')
const log = must('laptop', 'cat ~/j/e31-watch.log').split('\n')
const fail = log.find((line) => line.includes(' fail '))
say('first failing listing on the laptop', fail ? `${(Number(fail.split(' ')[0]) - unpairedAt).toFixed(1)} s after the un-pair: ${fail.split(' fail ')[1]}` : 'none in 20 s', '| last line:', log.at(-1).split(' ').slice(1).join(' '))
say('laptop now:', 'fileShares', shares('laptop'), 'others', act('laptop', 'state').others ?? [], read().out.replaceAll('\n', ' '))
say('office holds the laptop as:', seen(laptopId))
say('a node that is not paired, signed request:'); say(signed())

say('--- NAS-100: the laptop as a teammate')
const grant = gql('office', 'mutation($forNodeId: String!, $nameForAsker: String) { createPairingGrant(relation: "teammate", forNodeId: $forNodeId, nameForAsker: $nameForAsker) { grant addresses } }',
  { forNodeId: laptopId, nameForAsker: 'laptop' }).createPairingGrant
const address = at('office')
say('laptop pairs with the teammate grant:', gql('laptop', 'mutation($address: String!, $addresses: [String!], $grant: String, $nodeId: String, $name: String) { pairWithNode(address: $address, addresses: $addresses, grant: $grant, nodeId: $nodeId, name: $name) { state peer { relation } } }',
  { address, addresses: [address], grant: grant.grant, nodeId: officeId, name: 'office' }).pairWithNode)
say('office holds the laptop as:', seen(laptopId))
say(signed())
await delay(5000)
say('laptop: fileShares', shares('laptop'), 'others', act('laptop', 'state').others ?? [], read().out.replaceAll('\n', ' '))

say('--- restore: the laptop is the owner\'s own again')
say('office unpairs:', gql('office', 'mutation($nodeId: String!) { unpairPeerNode(nodeId: $nodeId) }', { nodeId: laptopId }))
await delay(3000)
say('laptop->office', pair('office', 'laptop', 'office').state)
say('office holds the laptop as:', seen(laptopId))
say(signed())
