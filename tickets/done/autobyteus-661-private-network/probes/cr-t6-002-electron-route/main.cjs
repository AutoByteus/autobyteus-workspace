// autobyteus-661 CR-T6-002 probe: the main process's node requests take the private-network route in real Electron.
// A fake relay (Basic 407 like autobyteus-network's relay) and a fake node on 127.0.0.1; the listed private address is
// 192.0.2.10 (TEST-NET-1: never a real machine). Nothing here touches a tailnet, ~/.autobyteus or the founder's app.
const http = require('http')
const os = require('os')
const path = require('path')
const fs = require('fs')
const { app, net, session } = require('electron')
const lib = process.env.PROBE_LIB
const { PrivateNetworkProxy } = require(path.join(lib, 'privateNetwork/privateNetworkProxy.js'))
const { createNodeRequestFetch, NODE_REQUEST_PARTITION } = require(path.join(lib, 'privateNetwork/nodeRequestFetch.js'))
const { NodeConnectService } = require(path.join(lib, 'nodeAccess/nodeConnectService.js'))

const RELAY_CREDENTIAL = 'probe-relay-credential-' + Math.random().toString(36).slice(2)
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'cr-t6-002-')))
const results = []
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`) }
const listen = (server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)))

const nodeSeen = []
const node = http.createServer((req, res) => {
  nodeSeen.push({ method: req.method, url: req.url, headers: req.headers })
  const send = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(body === undefined ? '' : JSON.stringify(body)) }
  if (req.method === 'POST' && req.url === '/rest/node-access/setup-exchanges') return send(201, { credentialId: 'owncred_' + nodeSeen.length, credential: 'own_probe_' + nodeSeen.length })
  if (req.method === 'GET' && req.url === '/rest/node-access/owner-credentials') return send(401, { code: 'NODE_CREDENTIAL_INVALID', message: 'This node does not accept this credential.' })
  if (req.method === 'DELETE') { res.writeHead(204); return res.end() }
  send(404, { code: 'NOT_FOUND' })
})

const relaySeen = []
let nodePort = 0
const relay = http.createServer((req, res) => {
  const header = req.headers['proxy-authorization'] || ''
  const authorized = header === 'Basic ' + Buffer.from('autobyteus:' + RELAY_CREDENTIAL).toString('base64')
  relaySeen.push({ method: req.method, url: req.url, authorized })
  if (!authorized) { res.writeHead(407, { 'proxy-authenticate': 'Basic realm="autobyteus-network"' }); return res.end('the relay credential is needed') }
  const target = new URL(req.url)
  if (target.hostname !== '192.0.2.10') { res.writeHead(403); return res.end('not a private address') }
  const headers = { ...req.headers }
  delete headers['proxy-authorization']; delete headers['proxy-connection']
  const upstream = http.request({ host: '127.0.0.1', port: nodePort, method: req.method, path: target.pathname + target.search, headers }, (answer) => {
    res.writeHead(answer.statusCode, answer.headers); answer.pipe(res)
  })
  upstream.on('error', () => { res.writeHead(502); res.end() })
  req.pipe(upstream)
})

const memoryStore = () => { const rows = new Map(); return { get: (id) => rows.get(id) ?? null, set: (id, v) => rows.set(id, v), delete: (id) => rows.delete(id) } }

app.whenReady().then(async () => {
  nodePort = await listen(node)
  const relayPort = await listen(relay)
  let snapshot = { joined: true, addresses: ['192.0.2.10'], relay: { port: relayPort, credential: RELAY_CREDENTIAL } }
  const nodeSession = session.fromPartition(NODE_REQUEST_PARTITION)
  const proxy = new PrivateNetworkProxy({ sessions: [nodeSession], read: async () => snapshot })
  await proxy.refresh()
  const fetch = createNodeRequestFetch({
    request: ({ method, url }) => net.request({ method, url, session: nodeSession, redirect: 'error', cache: 'no-store', useSessionCookies: false }),
    loginFor: (authInfo) => proxy.loginFor(authInfo),
    routeSettled: () => proxy.settled(),
  })
  const nodes = [
    { id: 'b', name: 'b', nodeType: 'remote', baseUrl: `http://192.0.2.10:${nodePort}` },
    { id: 'd', name: 'd', nodeType: 'remote', baseUrl: `http://127.0.0.1:${nodePort}` },
  ]
  const store = memoryStore()
  const service = new NodeConnectService({ store, attacher: { setCredentials() {} }, nodes: () => nodes, fetch, desktopName: 'probe',
    embedded: () => ({ baseUrl: 'http://127.0.0.1:1', credential: null }) })

  try {
    // 1. A listed private address: through the relay, its 407 answered with the relay credential, which never reaches the node.
    const connected = await service.connect('b', 'probe-setup-code')
    check('listed address: setup exchange succeeds through the relay', connected.ok === true, JSON.stringify(connected))
    check('the relay challenged with 407 first, then got the authorized request', relaySeen.length >= 2 && relaySeen[0].authorized === false && relaySeen.at(-1).authorized === true,
      JSON.stringify(relaySeen.map((r) => [r.method, r.authorized])))
    check('the relay saw the absolute URL of the private address', relaySeen.at(-1).url === `http://192.0.2.10:${nodePort}/rest/node-access/setup-exchanges`)
    const leaked = nodeSeen.some((r) => JSON.stringify(r.headers).includes(RELAY_CREDENTIAL) || r.headers['proxy-authorization'])
    check('the node never received the relay credential or a Proxy-Authorization header', !leaked)

    // 2. The owner check: a 401 NODE_CREDENTIAL_INVALID body comes back through Chromium (no login for it) → forgotten.
    const states = await service.checkCredential('b')
    check('listed address: 401 NODE_CREDENTIAL_INVALID reaches the service and the credential is forgotten', states.b === 'needs_connecting' && store.get('b') === null, JSON.stringify(states))

    // 3. The revoke (DELETE) through the relay.
    await service.connect('b', 'probe-setup-code')
    const relayBefore = relaySeen.length
    const revoked = await service.disconnect('b')
    check('listed address: revoke (DELETE) goes through the relay and succeeds', revoked.ok === true && relaySeen.slice(relayBefore).some((r) => r.method === 'DELETE' && r.authorized))

    // 4. An address not listed goes DIRECT (the relay sees nothing).
    let mark = relaySeen.length
    const direct = await service.connect('d', 'probe-setup-code')
    check('unlisted address (127.0.0.1): DIRECT, the relay sees nothing', direct.ok === true && relaySeen.length === mark)
    mark = relaySeen.length
    await fetch(`http://192.0.2.11:${nodePort}/x`, { signal: AbortSignal.timeout(1500) }).catch(() => null)
    check('unlisted address (192.0.2.11): DIRECT, the relay sees nothing', relaySeen.length === mark)

    // 5. Off / not joined: the PAC is removed; the listed address goes DIRECT too.
    snapshot = { joined: false, addresses: ['192.0.2.10'], relay: null }
    await proxy.refresh()
    mark = relaySeen.length
    const off = await fetch(`http://192.0.2.10:${nodePort}/rest/node-access/owner-credentials`, { signal: AbortSignal.timeout(1500) }).then((r) => r.status, (e) => e.name || 'error')
    check('not joined: the formerly listed address goes DIRECT, the relay sees nothing', relaySeen.length === mark, String(off))
    check('not joined: no relay credential is given to any login', proxy.loginFor({ isProxy: true, host: '127.0.0.1', port: relayPort }) === null)
  } catch (error) {
    check('probe ran without an exception', false, error && error.stack)
  } finally {
    await proxy.stop()
    node.close(); relay.close()
    const failed = results.filter((r) => !r.ok).length
    console.log(`\n${results.length - failed}/${results.length} checks pass`)
    app.exit(failed ? 1 : 0)
  }
})
