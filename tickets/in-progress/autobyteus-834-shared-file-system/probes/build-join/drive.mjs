// The joined run of autobyteus-834 on two Linux VMs: the built server, the packed extension and the built file server
// program, together. The owner's calls go through each node's own GraphQL and REST; the one step runs as the page
// shows it. `node drive.mjs <step>`; steps run in order and keep what the next one needs in state.json.
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { act, gql, sh, until, VM } from './vm.mjs'

const HERE = new URL('.', import.meta.url).pathname
const ID = 'shared-file-system'
const SHARED = '/Volumes/autobyteus-files/projects'
/** A share's state word that means it can be used: `ok` for the computer's own, `connected` for another's. */
const usable = (share) => share?.state === 'ok' || share?.state === 'connected'
const state = JSON.parse(await fs.readFile(`${HERE}state.json`, 'utf8').catch(() => '{}'))
const save = () => fs.writeFile(`${HERE}state.json`, JSON.stringify(state, null, 2))
const say = (...parts) => console.log(new Date().toISOString().slice(11, 19), ...parts.map((p) => (typeof p === 'string' ? p : JSON.stringify(p))))
const run = (node, command) => {
  const done = sh(node, command)
  if (done.code !== 0) throw new Error(`${node}: ${command}\n${done.code}\n${done.out}\n${done.err}`)
  return done.out
}
const item = (node) => gql(node, 'query{ extensions(refreshCatalog: true){ catalog extensions{ id state enabled ready message messageTranslations turnOffWarning failureMessage notAvailableReason } } }')
  .extensions.extensions.find((e) => e.id === ID)
const shares = (node) => gql(node, 'query{ fileShares { computer name path state } }').fileShares
const nodeId = (node) => JSON.parse(run(node, 'curl -sf http://127.0.0.1:8000/rest/remote-access/status')).nodeId
/** The one step, when this computer still needs it; nothing when `done` already holds. */
const oneStep = async (node, done) => {
  const seen = await until(`${node}: the step or its result`, () => { const s = act(node, 'state'); return s.step?.command ? s.step : done?.(s) ? 'done' : null }, 60_000)
  if (seen === 'done') return say(node, 'no step needed')
  const step = seen
  say(node, 'step shown:', step.command.replace(/[0-9a-f]{64}/, '<sha256>'))
  run(node, step.command)
}

const steps = {
  setup() {
    for (const node of ['office', 'laptop']) {
      say(node, run(node, `bash -s <<'EOF'\n${startScript}\nEOF`))
      say(node, 'install', gql(node, `mutation{ installExtension(id: "${ID}"){ id state failureMessage } }`).installExtension)
    }
  },
  async ready() {
    for (const node of ['office', 'laptop']) {
      const it = await until(`${node}: on and ready`, () => { const e = item(node); return e?.state === 'installed' && e.enabled && e.ready && e }, 90_000)
      say(node, it)
    }
  },
  async pair() {
    // The VMs are isolated from each other; each reaches the other through the forwarder on the bridge address.
    const officeAddress = 'http://192.168.64.1:18800'
    const laptopId = nodeId('laptop'), officeId = nodeId('office')
    const granted = gql('office', 'mutation($forNodeId: String!, $nameForAsker: String) { createPairingGrant(relation: "own", forNodeId: $forNodeId, nameForAsker: $nameForAsker) { grant addresses } }',
      { forNodeId: laptopId, nameForAsker: 'Laptop' }).createPairingGrant
    const paired = gql('laptop', 'mutation($address: String!, $addresses: [String!], $grant: String, $nodeId: String, $name: String) { pairWithNode(address: $address, addresses: $addresses, grant: $grant, nodeId: $nodeId, name: $name) { state peer { nodeId name address paired relation } } }',
      { address: officeAddress, addresses: [officeAddress], grant: granted.grant, nodeId: officeId, name: 'Office' }).pairWithNode
    say('paired', paired.state, paired.peer)
    Object.assign(state, { officeId, laptopId })
    await save()
  },
  async share() {
    run('office', 'rm -rf ~/j/real-projects && mkdir -p ~/j/real-projects && ln -sfn ~/j/real-projects ~/j/projects-link && echo from-office-before > ~/j/real-projects/before.txt')
    const refused = act('office', 'share', { name: 'Bad Name', folder: '/' })
    say('office share of / with a bad name:', refused)
    const answer = act('office', 'share', { name: 'projects', folder: '/home/admin/j/projects-link' })
    say('office share answered:', answer)
    await oneStep('office', (s) => s.share?.state === 'ok') // no step on a computer set up before
    const shared = await until('office: the folder is shared', () => { const s = act('office', 'state'); return s.share?.state === 'ok' && !s.step && !s.busy && s }, 60_000)
    say('office share:', shared.share)
    say('office card:', item('office'))
  },
  async connect() {
    const before = await until('laptop: office offers projects', () => act('laptop', 'state').others.find((row) => row.name === 'projects'), 60_000)
    say('laptop sees:', before)
    say('laptop connect answered:', act('laptop', 'connect', { nodeId: state.officeId, name: 'projects' }))
    await oneStep('laptop', (s) => usable(s.others.find((r) => r.name === 'projects')))
    const connected = await until('laptop: connected', () => { const s = act('laptop', 'state'); const row = s.others.find((r) => r.name === 'projects'); return usable(row) && !s.step && row }, 60_000)
    say('laptop row:', connected)
    say('laptop mount:', run('laptop', 'grep autobyteus /proc/self/mountinfo | cut -d" " -f5-'))
    say('laptop card:', item('laptop'))
    say('fileShares laptop:', shares('laptop'))
    say('fileShares office:', shares('office'))
  },
  async files() {
    say(run('laptop', `cat ${SHARED}/before.txt; echo from-laptop > ${SHARED}/laptop.txt; cd ${SHARED} && git init -q repo && cd repo && git config user.email p@p && git config user.name p && echo one > v && git add -A && git commit -qm one && echo "commits=$(git log --oneline | wc -l)"`))
    say('office reads:', run('office', 'cat ~/j/real-projects/laptop.txt; cd ~/j/real-projects/repo && git log --oneline | wc -l && git fsck 2>&1 | grep -ci error || true'))
    say('office writes:', run('office', `echo from-office > ${SHARED}/office.txt && readlink ${SHARED}`))
    say('laptop reads:', await until('laptop sees it', () => sh('laptop', `cat ${SHARED}/office.txt`).out, 10_000, 500))
    say('big file:', run('laptop', `cd ${SHARED} && dd if=/dev/urandom of=/tmp/big bs=1M count=200 status=none && /usr/bin/time -f "copy %es" cp /tmp/big big 2>&1 && sync && sha256sum /tmp/big big | awk '{print $1}' | uniq | wc -l`))
    say('office has the same:', run('office', 'sha256sum ~/j/real-projects/big | cut -c1-16'), 'laptop', run('laptop', 'sha256sum /tmp/big | cut -c1-16'))
    run('laptop', `rm ${SHARED}/big /tmp/big`)
  },
  /** SR-008: a save over a file this computer looked for and did not find, made meanwhile on the storage computer. */
  unseen() {
    const first = 'the first text, written on the office, longer than what is saved over it'
    run('laptop', `cat ${SHARED}/unseen.txt 2>/dev/null; true`)
    run('office', `echo '${first}' > ~/j/real-projects/unseen.txt`)
    run('laptop', `echo short > ${SHARED}/unseen.txt && sync`)
    const held = run('office', 'cat ~/j/real-projects/unseen.txt')
    say('laptop kernel:', run('laptop', 'uname -r'), 'office holds:', held)
    assert.equal(held, 'short')
  },
  /** The storage computer's node stops: the card, the menu's state and the chat's sentence on the other one. */
  async away() {
    const agent = gql('laptop', 'mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }',
      { input: { name: 'Joined run fixture', role: 'fixture', description: 'Owned fixture of the autobyteus-834 joined run.', instructions: 'Do nothing.', category: 'api-e2e' } }).createAgentDefinition
    state.agentDefinitionId = agent.id
    await save()
    say('start while there:', start())
    run('office', 'pkill -TERM -f "[d]ist/app.js --host 0.0.0.0"')
    const lost = Date.now()
    say('laptop sees:', await until('laptop: unreachable', () => { const s = shares('laptop').find((x) => x.name === 'projects'); return s && !usable(s) && s }, 60_000, 500), `after ${Date.now() - lost}ms`)
    say('laptop card:', item('laptop'))
    say('laptop row:', act('laptop', 'state').others.find((r) => r.name === 'projects'))
    const asked = Date.now()
    say('start while away:', start(), `answered after ${Date.now() - asked}ms`)
    say('file call while away:', sh('laptop', `timeout 40 bash -c 'T=$(date +%s.%N); cat ${SHARED}/before.txt; echo "exit=$?"; echo "$(echo "$(date +%s.%N) - $T" | bc)s"' 2>&1`).out)
  },
  async back() {
    say('office', run('office', `bash -s <<'EOF'\n${startScript}\nEOF`))
    const returned = Date.now()
    say('laptop sees:', await until('laptop: ok again', () => shares('laptop').find((x) => x.name === 'projects' && usable(x)), 90_000, 500), `after ${Date.now() - returned}ms of the node being up`)
    say('file after the return:', run('laptop', `cat ${SHARED}/before.txt && echo again >> ${SHARED}/laptop.txt && echo appended`))
    say('start after the return:', start())
  },
  /** The connecting computer's node is killed: the share is mounted again without a click or a password. */
  async crash() {
    run('laptop', 'pkill -KILL -f "[d]ist/app.js --host 0.0.0.0"')
    await delay(3000)
    say('after the kill, mounts:', sh('laptop', 'grep -c autobyteus /proc/self/mountinfo').out, 'processes:', sh('laptop', 'pgrep -fc "[a]utobyteus-file-server" || true').out)
    say('laptop', run('laptop', `bash -s <<'EOF'\n${startScript}\nEOF`))
    const up = Date.now()
    say('laptop sees:', await until('laptop: connected again', () => shares('laptop').find((x) => x.name === 'projects' && usable(x)), 90_000, 500), `after ${Date.now() - up}ms`)
    say('file:', run('laptop', `tail -1 ${SHARED}/laptop.txt`))
  },
  async ends() {
    say('laptop off:', gql('laptop', `mutation{ setExtensionEnabled(id: "${ID}", enabled: false){ enabled message } }`).setExtensionEnabled)
    await delay(2000)
    say('after Off:', sh('laptop', `grep -c autobyteus /proc/self/mountinfo; ls -A /Volumes/autobyteus-files; echo x > ${SHARED}/nowhere 2>&1; echo "write exit=$?"`).out, 'fileShares:', shares('laptop'))
    gql('laptop', `mutation{ setExtensionEnabled(id: "${ID}", enabled: true){ enabled } }`)
    say('on again:', await until('laptop: connected again', () => shares('laptop').find((x) => x.name === 'projects' && usable(x)), 60_000, 500))
    say('file:', run('laptop', `tail -1 ${SHARED}/laptop.txt`))
    say('office stop sharing:', act('office', 'stopSharing'))
    say('laptop row:', await until('laptop: ended', () => { const r = act('laptop', 'state').others.find((x) => x.name === 'projects'); return r && !usable(r) && r }, 60_000, 500))
    say('laptop after stop:', sh('laptop', `grep -c autobyteus /proc/self/mountinfo; ls -A /Volumes/autobyteus-files; ls ${SHARED} 2>&1`).out, 'fileShares:', shares('laptop'), shares('office'))
    say('files kept on office:', run('office', 'ls ~/j/real-projects'))
  },
  stop() {
    for (const node of ['office', 'laptop']) {
      say(node, sh(node, 'pkill -TERM -f "[d]ist/app.js --host 0.0.0.0"; sleep 8; pgrep -fc "[d]ist/app.js|[a]utobyteus-file-server|[c]arrier-process" || true; pkill -f "[h]ttp.server 8911"; grep -c autobyteus /proc/self/mountinfo; true').out)
    }
  },
}

function start() {
  const made = gql('laptop', 'mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }',
    { input: { agentDefinitionId: state.agentDefinitionId, workspaceRootPath: SHARED, llmModelIdentifier: 'sonnet', autoExecuteTools: false, runtimeKind: 'claude_agent_sdk' } }).createAgentRun
  if (made.runId) gql('laptop', 'mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }', { id: made.runId })
  return made
}

const startScript = await fs.readFile(`${HERE}start.sh`, 'utf8')
const [, , name] = process.argv
assert.ok(steps[name], `step one of: ${Object.keys(steps).join(' ')}`)
say(`== ${name}`, Object.values(VM).join(','))
await steps[name]()
