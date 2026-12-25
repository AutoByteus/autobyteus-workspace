// Runs inside one of my VMs: sends the two extension routes of another node a request signed with THIS node's own key,
// exactly as PeerExtensionClient signs it (the built classes of this node). Prints status and answer, never a key.
import http from 'node:http'
import { randomBytes } from 'node:crypto'
const dist = `${process.env.HOME}/j/ab/autobyteus-server-ts/dist/remote-collaboration`
const { NodeKey } = await import(`${dist}/pairing/node-key.js`)
const { PeerRequestSigner } = await import(`${dist}/channel/peer-request-signer.js`)
const [base, toNodeId] = process.argv.slice(2)
const key = new NodeKey({ getAppDataDir: () => `${process.env.HOME}/j/data` })
const signer = new PeerRequestSigner({ key })
const fromNodeId = (await (await fetch('http://127.0.0.1:8000/rest/remote-access/status')).json()).nodeId

const messagePath = '/rest/remote/extension-messages'
const body = JSON.stringify({ fromNodeId, toNodeId, extensionId: 'shared-file-system', input: { kind: 'share' } })
const headers = await signer.headers({ method: 'POST', pathWithQuery: messagePath, fromNodeId, toNodeId, body })
const response = await fetch(base + messagePath, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body })
console.log('message', response.status, (await response.text()).slice(0, 300))

const query = new URLSearchParams({ fromNodeId, toNodeId, extensionId: 'shared-file-system', certificate: 'A'.repeat(43) })
const streamPath = `/rest/remote/extension-streams?${query}`
const signed = await signer.headers({ method: 'GET', pathWithQuery: streamPath, fromNodeId, toNodeId, body: null })
await new Promise((done) => {
  const request = http.request(base + streamPath, { headers: { ...signed, connection: 'Upgrade', upgrade: 'websocket',
    'sec-websocket-version': '13', 'sec-websocket-key': randomBytes(16).toString('base64') } })
  const end = (...parts) => { console.log('stream', ...parts); request.destroy(); done() }
  request.on('upgrade', (answer, socket) => { socket.destroy(); end(answer.statusCode, 'upgraded (admitted)') })
  request.on('response', (answer) => { let text = ''; answer.on('data', (d) => { text += d }); answer.on('end', () => end(answer.statusCode, text.slice(0, 300))) })
  request.on('error', (error) => end('error', error.message))
  request.setTimeout(15000, () => end('no answer in 15 s'))
  request.end()
})
process.exit(0)
