// What the app shell asks a node on a page with nothing on it. argv: web dir
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import net from 'node:net'
const web = process.argv[2]; const { chromium } = createRequire(`${web}/package.json`)('playwright-core')
const port = await new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)) }) })
const nuxt = spawn(process.execPath, ['node_modules/nuxt/bin/nuxt.mjs', 'dev', '--host', '127.0.0.1', '--port', String(port)], { cwd: web, detached: true, stdio: 'ignore', env: { ...process.env, BACKEND_NODE_BASE_URL: 'http://127.0.0.1:65534' } })
const base = `http://127.0.0.1:${port}`
const EMPTY = { GetAgentDefinitions: { agentDefinitions: [] }, GetAgentTeamDefinitions: { agentTeamDefinitions: [] }, GetAgentOrgDefinitions: { agentOrgDefinitions: [] }, GetAllWorkspaces: { workspaces: [] }, ListWorkspaceRunHistory: { listWorkspaceRunHistory: [] }, ListCollaborationRootHistory: { listCollaborationRootHistory: [] }, GetExtensions: { extensions: { __typename: 'ExtensionsResult', catalog: 'verified', platform: 'darwin-arm64', userDesktop: null, extensions: [] } } }
try {
  for (let i = 0; i < 480; i += 1) { if (await fetch(`${base}/sd784-shell`).then(r => r.ok).catch(() => false)) break; await new Promise(r => setTimeout(r, 500)) }
  const b = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-mock-keychain', '--password-store=basic'] })
  for (const path of ['sd784-shell', 'sd784-shell', 'sd784-shell-nolayout']) {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await c.newPage(); const seen = new Map(); const add = k => seen.set(k, (seen.get(k) ?? 0) + 1); const errors = new Set()
    await c.route(u => u.port === '65534', async r => { const q = r.request(); const u = new URL(q.url())
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } })
      if (u.pathname === '/graphql') { const d = q.postDataJSON(); add(`query ${d.operationName}`); if (EMPTY[d.operationName]) return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { data: EMPTY[d.operationName] } }); return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { data: null, errors: [{ message: `unanswered ${d.operationName}` }] } }) }
      add(`${q.method()} ${u.pathname}`); if (u.pathname === '/rest/health') return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { status: 'ok' } }); if (u.pathname === '/rest/voice-input') return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { available: false } }); return r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' }) })
    await c.routeWebSocket(/\/ws\//, ws => { add(`socket ${new URL(ws.url()).pathname}`); ws.send(JSON.stringify(ws.url().includes('applications/running') ? { type: 'RUNNING_APPLICATIONS', payload: { applications: [], stoppedApplicationIds: [], nodeInstanceId: 'probe-node' } } : { type: 'connected' })); ws.onMessage(m => add(`   sent on ${new URL(ws.url()).pathname}: ${String(m).slice(0, 80)}`)) })
    p.on('console', m => { if (m.type() === 'error' || /Missing field/.test(m.text())) errors.add(m.text().slice(0, 200)) }); p.on('pageerror', e => errors.add(e.message.slice(0, 160)))
    await p.goto(`${base}/${path}`); await p.locator('[data-test="shell-ready"]').waitFor({ timeout: 120000 }).catch(e => console.log('not ready')); await p.waitForTimeout(8000)
    console.log(`## ${path}`); for (const [k, n] of [...seen].sort()) console.log(`${n} ${k}`); console.log([...errors]); await c.close()
  }
  await b.close()
} finally { try { process.kill(-nuxt.pid) } catch {} }
