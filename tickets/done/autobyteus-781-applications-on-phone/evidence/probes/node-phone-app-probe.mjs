// autobyteus-781 PROBE-02 (throwaway, investigation only). On an isolated test node (the installed release's server
// package, its own data root, HOME, port and launch owner credential, started under an explicit environment):
//   1. install the applications of the public signed list (Lead Radar, Proofline) as the owner;
//   2. pair a test phone through the node's own pairing exchange;
//   3. measure what a phone credential reaches on an application page path today (REST and WebSocket), and what a
//      request with no credential gets (what a phone WebView's iframe sends: nothing can attach the header);
//   4. open each application's page at phone sizes in WebKit and Chromium through a minimal stand-in host page that
//      speaks the iframe contract "4" (ready → bootstrap), with the owner credential attached by the browser context
//      (as Electron does on the desktop), and record horizontal overflow plus a screenshot.
// Never prints or stores a credential. Usage: node node-phone-app-probe.mjs <evidence dir>
import { spawn } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { webkit, chromium, devices } = require('/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/node_modules/.pnpm/playwright-core@1.58.2/node_modules/playwright-core')

const evidenceDir = path.resolve(process.argv[2] || '.')
const APP = '/Applications/AutoByteus.app'
const ELECTRON = `${APP}/Contents/MacOS/AutoByteus`
const SERVER_ENTRY = `${APP}/Contents/Resources/server/dist/app.js`
const results = { startedAt: new Date().toISOString(), node: {}, phoneAccess: {}, pages: [] }
const log = (...a) => console.log(new Date().toISOString(), ...a)
const save = () => fs.writeFileSync(path.join(evidenceDir, 'probe02-results.json'), JSON.stringify(results, null, 2))

const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)) }) })

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'abt781-node-'))
const home = path.join(root, 'home'); const data = path.join(root, 'data')
fs.mkdirSync(home); fs.mkdirSync(data)
const port = await freePort()
const node = `http://127.0.0.1:${port}`
fs.writeFileSync(path.join(data, '.env'), `APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=${node}\nENABLE_APPLICATIONS=true\n`)
const ownerCredential = `own_${crypto.randomBytes(32).toString('base64url')}`
const ownerAuth = { authorization: `Bearer ${ownerCredential}` }

let serverOutput = ''
const child = spawn(ELECTRON, [SERVER_ENTRY, '--host', '127.0.0.1', '--port', String(port), '--data-dir', data], {
  cwd: path.dirname(SERVER_ENTRY),
  env: { PATH: '/usr/bin:/bin:/usr/sbin:/sbin', HOME: home, TMPDIR: os.tmpdir(), ELECTRON_RUN_AS_NODE: '1', NODE_ENV: 'test',
    OLLAMA_HOSTS: 'http://127.0.0.1:9', LMSTUDIO_HOSTS: 'http://127.0.0.1:9', AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: ownerCredential },
  stdio: 'pipe',
})
child.stdout.on('data', (c) => { serverOutput += c }); child.stderr.on('data', (c) => { serverOutput += c })

let hostServer; let browser
const cleanup = async () => {
  try { await browser?.close() } catch {}
  try { hostServer?.close() } catch {}
  if (child.exitCode === null) { child.kill('SIGTERM'); await new Promise((r) => { const t = setTimeout(() => { child.kill('SIGKILL'); r() }, 15000); child.once('close', () => { clearTimeout(t); r() }) }) }
  // Keep only the server log lines that name refusals and application lifecycle (no credentials are logged by the node).
  fs.writeFileSync(path.join(evidenceDir, 'probe02-node-log-excerpt.txt'), serverOutput.split('\n').filter((l) => /refus|applicat|listening|error|warn/i.test(l)).slice(-200).join('\n'))
  fs.rmSync(root, { recursive: true, force: true })
  results.cleanup = { dataRootRemoved: !fs.existsSync(root), nodeExit: child.exitCode ?? child.signalCode }
  save()
}

try {
  const deadline = Date.now() + 240000
  while (!serverOutput.includes(`Server listening on 127.0.0.1:${port}`)) {
    if (child.exitCode !== null) throw new Error(`node exited ${child.exitCode}`)
    if (Date.now() > deadline) throw new Error('node start timeout')
    await new Promise((r) => setTimeout(r, 250))
  }
  log('node up')
  results.node = { server: 'AutoByteus 1.5.16-beta.3 server package (installed release), isolated data root', port }

  const gql = async (query, variables = {}, headers = ownerAuth) => (await fetch(`${node}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ query, variables }) })).json()
  const rest = async (method, route, body, headers = ownerAuth) => {
    const r = await fetch(`${node}/rest${route}`, { method, headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) })
    const t = await r.text(); let j = null; try { j = JSON.parse(t) } catch {}
    return { status: r.status, body: j ?? t.slice(0, 200) }
  }

  // 1. Install every application of the public signed list.
  const listing = await gql('query { applicationListing(refresh: true) { status items { listingId name version installedVersion } } }')
  results.node.listing = listing.data?.applicationListing ?? listing.errors
  for (const item of listing.data?.applicationListing?.items ?? []) {
    const r = await gql('mutation($id: String!) { installListedApplication(listingId: $id) { status items { listingId installedVersion } } }', { id: item.listingId })
    log('install', item.listingId, r.errors ? JSON.stringify(r.errors).slice(0, 200) : 'ok')
  }
  const apps = (await gql('query { listApplications { id localApplicationId packageId name } }')).data?.listApplications ?? []
  results.node.installedApplications = apps.map((a) => ({ id: a.id, name: a.name }))
  log('apps', apps.map((a) => a.name).join(', '))

  // 2. Pair a test phone the way a person does (phone access on, pairing session, exchange).
  await rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true })
  const session = await rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'tailscale', serverBaseUrl: 'https://desktop.tailnet.ts.net/mobile', serverName: 'Probe Node' })
  const exchange = await rest('POST', '/remote-access/pairing-exchanges', { pairingCode: session.body?.payload?.pairingCode, serverBaseUrl: String(session.body?.mobileUrl).split('?', 1)[0], deviceName: 'Probe Phone' }, {})
  const phoneCredential = exchange.body?.credential
  results.phoneAccess.paired = { sessionStatus: session.status, exchangeStatus: exchange.status, credentialReceived: Boolean(phoneCredential) }
  const phoneAuth = { authorization: `Bearer ${phoneCredential}` }

  // 3. What a phone reaches on each application's page path today.
  const wsOutcome = (url) => new Promise((resolve) => {
    let opened = false; const ws = new WebSocket(url)
    const t = setTimeout(() => { try { ws.close() } catch {}; resolve({ opened, outcome: 'still open after 4 s' }) }, 4000)
    ws.onopen = () => { opened = true }
    ws.onclose = (e) => { clearTimeout(t); resolve({ opened, closeCode: e.code, reason: e.reason }) }
    ws.onerror = () => {}
  })
  for (const app of apps) {
    const pageAsOwner = await rest('GET', `/applications/${encodeURIComponent(app.id)}/page`)
    const pageAsPhone = await rest('GET', `/applications/${encodeURIComponent(app.id)}/page`, undefined, phoneAuth)
    const { pagePath, entryAssetPath } = pageAsOwner.body ?? {}
    const entry = `${node}/rest/${String(entryAssetPath).replace(/^\/+/, '')}`
    const asset = async (headers) => (await fetch(entry, { headers })).status
    const wsBase = `ws://127.0.0.1:${port}/ws${pagePath}`
    const ensureAsPhone = await rest('POST', `/applications/${encodeURIComponent(app.id)}/backend/ensure-ready`, {}, phoneAuth)
    results.phoneAccess[app.name] = {
      pageDescriptor: { owner: pageAsOwner.status, phone: pageAsPhone.status },
      entryAsset: { noCredential: await asset({}), phoneBearer: await asset(phoneAuth), ownerBearer: await asset(ownerAuth), noCredentialOriginNull: await asset({ origin: 'null' }) },
      notificationsWebSocket: {
        phoneAccessToken: await wsOutcome(`${wsBase}/backend/notifications?access_token=${encodeURIComponent(phoneCredential)}`),
        noCredential: await wsOutcome(`${wsBase}/backend/notifications`),
      },
      ensureReadyAsPhone: { status: ensureAsPhone.status, code: ensureAsPhone.body?.code ?? null },
      configurationReadAsPhone: await (async () => { const r = await rest('GET', `/applications/${encodeURIComponent(app.id)}/configuration`, undefined, phoneAuth); return { status: r.status, secretValuesInBody: /tvly-|sk-|api[_-]?key"\s*:\s*"[^"]{8,}/i.test(JSON.stringify(r.body)), fieldStates: JSON.stringify(r.body).slice(0, 400) } })(),
    }
    // Start the backend as the owner, as the desktop does on Enter, so the page renders.
    results.phoneAccess[app.name].ensureReadyAsOwner = (await rest('POST', `/applications/${encodeURIComponent(app.id)}/backend/ensure-ready`, {})).status
    app.page = { pagePath, entry }
  }
  save()

  // 4. Each application at phone sizes, in a stand-in host speaking the iframe contract.
  const hostPort = await freePort()
  const hostOrigin = `http://127.0.0.1:${hostPort}`
  const hostHtml = (app, launchId) => `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style></head><body>
<iframe id="f" sandbox="allow-scripts allow-forms allow-modals" src="${app.page.entry}?autobyteusContractVersion=4&autobyteusApplicationId=${encodeURIComponent(app.id)}&autobyteusIframeLaunchId=${encodeURIComponent(launchId)}&autobyteusHostOrigin=${encodeURIComponent(hostOrigin)}"></iframe>
<script>
const f = document.getElementById('f'); window.__probe = { ready: false, bootstrapped: false }
window.addEventListener('message', (e) => {
  if (e.source !== f.contentWindow || e.origin !== 'null') return
  const m = e.data || {}
  if (m.eventName === 'autobyteus.application.ui.ready') {
    window.__probe.ready = true
    f.contentWindow.postMessage({ channel: 'autobyteus.application.host', contractVersion: '4', eventName: 'autobyteus.application.host.bootstrap', payload: {
      host: { origin: ${JSON.stringify(hostOrigin)} },
      application: ${JSON.stringify({ applicationId: app.id, localApplicationId: app.localApplicationId, packageId: app.packageId, name: app.name })},
      iframeLaunchId: ${JSON.stringify(launchId)}, requestContext: { applicationId: ${JSON.stringify(app.id)} },
      transport: { backendBaseUrl: ${JSON.stringify(`${node}/rest${app.page.pagePath}/backend`)}, backendNotificationsUrl: ${JSON.stringify(`ws://127.0.0.1:${port}/ws${app.page.pagePath}/backend/notifications`)},
        backendWebSocketBaseUrl: ${JSON.stringify(`ws://127.0.0.1:${port}/ws${app.page.pagePath}/backend/routes`)}, agentCommunicationWebSocketBaseUrl: ${JSON.stringify(`ws://127.0.0.1:${port}/ws${app.page.pagePath}/agent-communication`)} } } }, '*')
    window.__probe.bootstrapped = true
  }
})
</script></body></html>`
  const hosts = new Map()
  hostServer = http.createServer((req, res) => { const h = hosts.get(req.url); res.writeHead(h ? 200 : 404, { 'content-type': 'text/html' }); res.end(h ?? '') })
  await new Promise((r) => hostServer.listen(hostPort, '127.0.0.1', r))

  const targets = [
    { engine: 'webkit', label: 'iPhone 15 (393x852)', device: devices['iPhone 15'] },
    { engine: 'webkit', label: 'iPhone SE (375x667)', device: devices['iPhone SE'] },
    { engine: 'chromium', label: 'Pixel 7 (412x915)', device: devices['Pixel 7'] },
    { engine: 'chromium', label: 'narrow Android (360x780)', device: { ...devices['Galaxy S9+'], viewport: { width: 360, height: 780 } } },
  ]
  for (const engine of ['webkit', 'chromium']) {
    browser = await (engine === 'webkit' ? webkit : chromium).launch({ headless: true })
    for (const target of targets.filter((t) => t.engine === engine)) {
      for (const app of apps) {
        const launchId = `${app.id}::iframe-launch-probe-${crypto.randomBytes(3).toString('hex')}`
        const route = `/host-${crypto.randomBytes(4).toString('hex')}`
        hosts.set(route, hostHtml(app, launchId))
        const { defaultBrowserType, ...device } = target.device
        const context = await browser.newContext({ ...device, extraHTTPHeaders: ownerAuth })
        const page = await context.newPage()
        const consoleErrors = []
        page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().replace(/own_[A-Za-z0-9_-]+|mra_[A-Za-z0-9_-]+/g, '<credential>').slice(0, 200)) })
        await page.goto(`${hostOrigin}${route}`)
        await page.waitForTimeout(9000)
        const probeState = await page.evaluate(() => window.__probe)
        const frame = page.frames().find((fr) => fr.url().includes('/application-pages/'))
        const layout = frame ? await frame.evaluate(() => {
          const vw = document.documentElement.clientWidth
          const over = [...document.querySelectorAll('body *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > vw + 1 }).slice(0, 8)
            .map((el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''} right=${Math.round(el.getBoundingClientRect().right)}`)
          return { viewportWidth: vw, scrollWidth: document.documentElement.scrollWidth, horizontalOverflow: document.documentElement.scrollWidth > vw + 1, elementsPastRightEdge: over, textSample: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) }
        }) : null
        const shot = `probe02-${app.name.replace(/\W+/g, '-').toLowerCase()}-${engine}-${target.label.split(' (')[0].replace(/\W+/g, '-').toLowerCase()}.png`
        await page.screenshot({ path: path.join(evidenceDir, shot) })
        results.pages.push({ app: app.name, engine, target: target.label, handshake: probeState, layout, consoleErrors: consoleErrors.slice(0, 5), screenshot: shot })
        log(app.name, engine, target.label, JSON.stringify({ ready: probeState?.ready, overflow: layout?.horizontalOverflow }))
        await context.close()
      }
    }
    await browser.close(); browser = null
  }
  results.finishedAt = new Date().toISOString()
} catch (error) {
  results.error = String(error?.stack || error).replace(/own_[A-Za-z0-9_-]+|mra_[A-Za-z0-9_-]+/g, '<credential>')
  log('ERROR', results.error)
} finally {
  await cleanup()
  log('done; results in', path.join(evidenceDir, 'probe02-results.json'))
}
