// Renders the AutoByteus VPN extension's page in a sandboxed frame with the node's own CSP, answering its actions from a
// scripted state. Usage: node harness.mjs <extensions repo> <workspace autobyteus-web> <out dir>
import fs from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { createRequire } from 'node:module'
const [repo, web, out] = process.argv.slice(2)
const { chromium } = createRequire(path.join(web, 'package.json'))('playwright-core')
const ui = path.join(repo, 'private-network-autobyteus', 'ui')

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x')
  if (url.pathname === '/') {
    response.setHeader('content-type', 'text/html; charset=utf-8')
    response.end(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:12px;background:#fff}iframe{border:0;display:block;width:100%;height:1600px}</style>
<div id="box"><iframe id="f" sandbox="allow-scripts" src="/ui/index.html"></iframe></div>
<script>
const f = document.getElementById('f'); window.sent = []; window.calls = [];
addEventListener('message', async (event) => {
  if (event.source !== f.contentWindow) return;
  const m = event.data;
  if (m.resize) { window.reported = m.resize.height; return; }
  if (m.call) { window.calls.push([m.call, m.input]); const a = await window.answer(m.call, m.input); f.contentWindow.postMessage({ id: m.id, ...a }, '*'); return; }
  window.sent.push(m);
});
f.addEventListener('load', () => f.contentWindow.postMessage({ locale: new URLSearchParams(location.search).get('locale') || 'en', ownComputer: true, nodeName: 'Home Mac' }, '*'));
</script>`)
    return
  }
  if (url.pathname.startsWith('/ui/')) {
    const file = path.join(ui, path.basename(url.pathname))
    const uiUrl = `http://127.0.0.1:${server.address().port}/ui/`
    response.setHeader('content-security-policy', ['sandbox allow-scripts', "default-src 'none'", `script-src 'unsafe-inline' ${uiUrl}`,
      `style-src 'unsafe-inline' ${uiUrl}`, `img-src ${uiUrl} data:`, 'font-src data:', "connect-src 'none'", "form-action 'none'"].join('; '))
    response.setHeader('content-type', file.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8')
    response.end(await fs.readFile(file))
    return
  }
  response.statusCode = 404
  response.end()
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = `http://127.0.0.1:${server.address().port}`

const minutes = (n) => new Date(Date.now() - n * 60000).toISOString()
const devices = [
  { id: 'dev_1', kind: 'computer', name: 'Laptop', state: 'connected', lastSeenAt: minutes(0) },
  { id: 'dev_2', kind: 'phone', name: 'Pixel 9', state: 'away', lastSeenAt: minutes(190) },
  { id: 'dev_3', kind: 'computer', name: 'Studio computer with a long name that wraps', state: 'new', lastSeenAt: null },
  { id: 'dev_4', kind: 'file', name: 'Tablet', state: 'old', lastSeenAt: minutes(3000) },
  { id: 'dev_5', kind: 'computer', name: 'Office PC', state: 'moving', lastSeenAt: minutes(1) },
]
const srv = (more = {}) => ({ state: 'server', address: '203.0.113.24', addressKind: 'ip', port: 51820, domainUpdate: null, localAddress: '192.168.1.20',
  placement: 'home', portProven: true, problem: null, devices: [], lastCode: null, ...more })
const VIEWS = {
  new: { state: 'new' }, starting: { state: 'starting' },
  'server-first': srv({ portProven: false }),
  'server-devices': srv({ devices }),
  'server-container': srv({ portProven: false, placement: 'container', localAddress: null }),
  'server-cloud': srv({ portProven: false, placement: 'cloud' }),
  'server-home-nolan': srv({ portProven: false, localAddress: null }),
  'server-portInUse': srv({ portProven: false, problem: 'portInUse', devices: devices.slice(0, 2) }),
  'server-portInUse-noaddress': srv({ portProven: false, problem: 'portInUse', address: null }),
  'server-noAddress': srv({ portProven: false, problem: 'noAddress', address: null }),
  'server-addressChanged': srv({ problem: 'addressChanged', devices: devices.slice(0, 4) }),
  'server-anotherNetwork': srv({ problem: 'anotherNetwork', devices: devices.slice(0, 2) }),
  'server-domainRefused': srv({ problem: 'domainRefused', address: 'vpn.example.com', addressKind: 'name', domainUpdate: { provider: 'noip', updateAddress: '', user: 'alex' }, devices: devices.slice(0, 2) }),
  'server-domainUnreachable': srv({ problem: 'domainUnreachable', address: 'vpn.example.com', addressKind: 'name', domainUpdate: { provider: 'other', updateAddress: 'https://update.example.com', user: 'alex' } }),
  'member-answers': { state: 'member', server: 'Home Mac', port: 51820, ip: '10.94.0.2', answers: true },
  'member-silent': { state: 'member', server: 'Home Mac', port: 51820, ip: '10.94.0.2', answers: false },
}
// In one process: headless Chrome loses clicks on a separate-process frame right after it is resized.
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-features=IsolateSandboxedIframes,IsolateOrigins,site-per-process'] })
const problems = []

/** One page in a state; `answers` overrides an action's answer. */
async function open(name, { locale = 'en', width = 1440, view = VIEWS[name], answers = {}, off = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 1000 } })
  const page = await context.newPage()
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.location().url.endsWith('/favicon.ico')) problems.push(`${name}: ${m.text()}`) })
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`))
  const state = { view }
  await page.exposeFunction('answer', async (call, input) => {
    if (off) return { ok: false, error: 'off', code: 'EXTENSION_OFF' }
    if (answers[call]) return { ok: true, output: await answers[call](input, state) }
    if (call === 'page') return { ok: true, output: state.view }
    return { ok: false, error: `unscripted ${call}`, code: 'ACTION_FAILED' }
  })
  await page.goto(`${base}/?locale=${locale}`)
  // The card's column in Settings, about as wide as the app draws it.
  await page.evaluate((w) => { document.getElementById('box').style.maxWidth = w + 'px' }, width >= 1000 ? 640 : width - 24)
  const frame = page.frameLocator('#f')
  await frame.locator('.foot').waitFor()
  await page.waitForTimeout(250)
  const api = {
    page, frame, state,
    async shot(label = name) {
      await page.waitForTimeout(200)
      const inner = page.frames()[1]
      const overflow = await inner.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      if (overflow > 0) problems.push(`${label}: scrolls sideways by ${overflow}px`)
      // The height the page asked for is the height of what it shows.
      const content = await inner.evaluate(() => Math.ceil(document.documentElement.getBoundingClientRect().height))
      const reported = await page.evaluate(() => window.reported)
      if (reported !== content) problems.push(`${label}: asked for ${reported}px, shows ${content}px`)
      await page.evaluate(() => { document.getElementById('f').style.height = window.reported + 'px' })
      await page.screenshot({ path: path.join(out, `${label}-${locale}-${width}.png`), fullPage: true })
      await page.evaluate(() => { document.getElementById('f').style.height = '1600px' })
    },
    calls: () => page.evaluate(() => window.calls.filter(([c]) => c !== 'page')),
    sent: async () => { await page.waitForTimeout(150); return page.evaluate(() => window.sent) },
    text: () => inner().evaluate(() => document.getElementById('root').innerText),
    focused: () => inner().evaluate(() => document.activeElement?.id || document.activeElement?.tagName),
    close: () => context.close(),
  }
  const inner = () => page.frames()[1]
  return api
}

for (const locale of ['en', 'zh-CN']) {
  for (const width of [1440, 390]) {
    for (const name of Object.keys(VIEWS)) { const s = await open(name, { locale, width }); await s.shot(); await s.close() }
  }
}
{ const s = await open('off', { view: VIEWS.new, off: true }); await s.shot('off'); await s.close() }

const results = []
const check = (label, ok, detail = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${label}${detail ? ` — ${detail}` : ''}`); if (!ok) problems.push(label) }

// Not set up: the cloud fold, Start, join errors.
for (const width of [1440, 390]) {
  const s = await open('new', { width, answers: {
    start: (_, state) => { state.view = VIEWS['server-first']; return state.view },
    join: (input) => ({ CODE_X: { refused: 'CODE_WRONG' }, CODE_N: { refused: 'NO_ANSWER', server: 'Home Mac', port: 51820 }, CODE_O: { refused: 'CODE_OTHER', name: 'Laptop' } }[input.code] ?? { refused: 'CODE_EXPIRED' }),
  } })
  await s.frame.locator('#cloud').click()
  await s.shot('new-cloud')
  check(`${width} command is shown`, (await s.frame.locator('#command').inputValue()).endsWith('bash -s -- vpn'))
  check(`${width} the whole command is visible`, await s.frame.locator('#command').evaluate((field) => field.scrollHeight <= field.clientHeight + 1 && field.scrollWidth <= field.clientWidth + 1))
  await s.frame.locator('#join').click()
  check(`${width} empty code`, (await s.text()).includes('Paste the code first.'))
  check(`${width} empty code keeps focus in the field`, await s.focused() === 'code', await s.focused())
  await s.frame.locator('#code').fill('CODE_X'); await s.frame.locator('#code').press('Enter')
  await s.page.waitForTimeout(300)
  check(`${width} wrong code, typed code stays`, (await s.text()).includes('That is not a code for this VPN') && await s.frame.locator('#code').inputValue() === 'CODE_X')
  await s.shot('new-code-wrong')
  await s.frame.locator('#code').fill('CODE_N'); await s.frame.locator('#join').click(); await s.page.waitForTimeout(300)
  check(`${width} no answer names server and port`, (await s.text()).includes('Home Mac did not answer. Check that it is on and that UDP port 51820 is open there'))
  await s.frame.locator('#code').fill('CODE_O'); await s.frame.locator('#join').click(); await s.page.waitForTimeout(300)
  check(`${width} code for another device`, (await s.text()).includes('This code is for Laptop. Paste it on that computer.'))
  await s.frame.locator('#start').click(); await s.page.waitForTimeout(500)
  check(`${width} Start leads to the server`, (await s.text()).includes('Open UDP port 51820'))
  await s.close()
}

// Server: add a computer, file, joined, expired, remove, renew, addresses, port.
for (const width of [1440, 390]) {
  let made = 0
  const code = { code: 'abvpn_EXAMPLECODEABCDEFGHIJKLMNOPQRSTUVWXYZ234567ABCDEFGHIJKLMNOP', expiresAt: new Date(Date.now() + 30 * 60000).toISOString() }
  const s = await open('server-devices', { width, answers: {
    addComputer: () => ({ ...code, id: `c_${++made}` }),
    makeFile: (input) => ({ fileName: input.device ? 'tablet.conf' : 'laptop.conf', content: '# made up' }),
    remove: (input, state) => { state.view = { ...state.view, devices: state.view.devices.filter((d) => d.id !== input.device) }; return state.view },
    setAddress: (input) => (input.address === '203.0.113.99' ? { refused: 'ADDRESS_INVALID' } : srv()),
  } })
  await s.frame.locator('#addComputer').click(); await s.page.waitForTimeout(500)
  check(`${width} code panel`, (await s.text()).includes('On the other computer, install AutoByteus VPN and paste this code under Join.'))
  check(`${width} copy has focus`, await s.focused() === 'copy', await s.focused())
  await s.shot('add-computer')
  s.state.view = { ...s.state.view, lastCode: { id: `c_${made}`, expiresAt: code.expiresAt, joined: 'Laptop' } }
  await s.page.waitForTimeout(2600)
  check(`${width} joined`, (await s.text()).includes('Laptop joined.'))
  await s.shot('add-computer-joined')
  await s.frame.locator('#closePanel').click()
  await s.frame.locator('#addComputer').click(); await s.page.waitForTimeout(300)
  await s.frame.locator('#fileLink').click()
  await s.frame.locator('#saveFile').click()
  check(`${width} name first`, (await s.text()).includes('Enter a name first.'))
  await s.frame.locator('#fileName').fill('Tablet'); await s.frame.locator('#fileName').press('Enter'); await s.page.waitForTimeout(400)
  check(`${width} file saved`, (await s.text()).includes('Saved. Import it in the WireGuard app') && (await s.sent()).some((m) => m.saveFile?.fileName === 'laptop.conf'))
  await s.shot('add-file-saved')
  await s.frame.locator('#closePanel').click()
  await s.frame.locator('#remove-dev_2').click()
  check(`${width} removing a phone says access ends`, (await s.text()).includes('can no longer open this node'))
  await s.shot('remove-ask')
  await s.frame.locator('#cancelAsk').press('Escape')
  check(`${width} Escape closes the question`, !(await s.text()).includes('can no longer open this node'))
  await s.frame.locator('#renew-dev_4').click(); await s.page.waitForTimeout(400)
  check(`${width} a file device gets a new file`, (await s.sent()).some((m) => m.saveFile?.fileName === 'tablet.conf') && (await s.text()).includes('replace the old file'))
  await s.shot('renew-file')
  await s.frame.locator('#closeRenew').click()
  await s.frame.locator('#changeAddress').click()
  check(`${width} address form takes focus`, await s.focused() === 'address', await s.focused())
  check(`${width} bare address note`, (await s.text()).includes('AutoByteus asks an outside service for this address.'))
  await s.frame.locator('#address').fill('vpn.example.com')
  await s.frame.locator('#keep').click()
  await s.shot('address-domain')
  await s.frame.locator('#provider').selectOption('other')
  await s.frame.locator('#updateAddress').fill('https://update.example.com'); await s.frame.locator('#user').fill('alex'); await s.frame.locator('#password').fill('made-up')
  await s.shot('address-domain-other')
  await s.frame.locator('#saveAddress').click(); await s.page.waitForTimeout(400)
  const sent = (await s.calls()).filter(([c]) => c === 'setAddress').at(-1)?.[1]
  check(`${width} save sends address, port number and the domain update`, JSON.stringify(sent) === JSON.stringify({ address: 'vpn.example.com', port: 51820, domainUpdate: { provider: 'other', updateAddress: 'https://update.example.com', user: 'alex', password: 'made-up' } }), JSON.stringify(sent))
  await s.frame.locator('#changeAddress').click()
  await s.frame.locator('#address').press('Escape')
  check(`${width} Escape closes the form, focus returns`, !(await s.text()).includes('Internet address or domain name') && await s.focused() === 'changeAddress', await s.focused())
  await s.frame.locator('#changeAddress').click()
  await s.frame.locator('#port').fill('80'); await s.frame.locator('#saveAddress').click(); await s.page.waitForTimeout(300)
  check(`${width} port out of range`, (await s.text()).includes('Enter a port from 1024 to 65535.'))
  await s.shot('address-port-invalid')
  await s.frame.locator('#addPhone').click()
  check(`${width} Add a phone opens Phone Setup`, (await s.sent()).some((m) => m.openPage === 'phoneSetup' && !m.device))
  check(`${width} nothing told while nothing changed`, !(await s.sent()).some((m) => m.statusChanged === true))
  await s.frame.locator('#remove-dev_1').click()
  await s.frame.locator('#removeYes').click(); await s.page.waitForTimeout(500)
  check(`${width} removed, and the app is told to read the list`, !(await s.text()).includes('Laptop') && (await s.sent()).some((m) => m.statusChanged === true))
  await s.close()
}
// An expired code, a phone's new code, the port note's own port form, Leave.
{
  const s = await open('server-devices', { view: { ...VIEWS['server-devices'], devices: [{ id: 'dev_9', kind: 'phone', name: 'Pixel 9', state: 'old', lastSeenAt: null }] },
    answers: { addComputer: () => ({ id: 'c_2', code: 'abvpn_OLD', expiresAt: new Date(Date.now() - 1000).toISOString() }) } })
  await s.frame.locator('#addComputer').click(); await s.page.waitForTimeout(400)
  check('an expired code offers a new one', (await s.text()).includes('The code expired.'))
  await s.frame.locator('#closePanel').click()
  await s.frame.locator('#renew-dev_9').click()
  check('a phone’s new code opens Phone Setup for it', (await s.sent()).some((m) => m.openPage === 'phoneSetup' && m.device === 'dev_9'))
  await s.shot('phone-old')
  await s.close()
}
{
  const s = await open('server-first', { answers: { setAddress: (input, state) => { state.view = srv({ portProven: false, port: input.port }); return state.view } } })
  await s.frame.locator('#help').click(); await s.shot('port-note-help')
  await s.frame.locator('#changePort').click()
  check('the port form takes focus', await s.focused() === 'port', await s.focused())
  await s.shot('port-note-form')
  await s.frame.locator('#port').fill('51000'); await s.frame.locator('#port').press('Enter'); await s.page.waitForTimeout(500)
  const sent = (await s.calls()).filter(([c]) => c === 'setAddress').at(-1)?.[1]
  check('the port alone is saved with the address', JSON.stringify(sent) === JSON.stringify({ address: '203.0.113.24', port: 51000, domainUpdate: null }), JSON.stringify(sent))
  check('the note names the new port', (await s.text()).includes('Open UDP port 51000'))
  await s.close()
}
{
  const s = await open('server-portInUse-noaddress', {})
  await s.frame.locator('#changePort').click()
  check('without an address, Change the port opens the address form', await s.focused() === 'address', await s.focused())
  await s.shot('portInUse-noaddress-form')
  await s.close()
}
{
  const s = await open('member-silent', { answers: { leave: (_, state) => { state.view = VIEWS.new; return state.view } } })
  await s.frame.locator('#leave').click(); await s.shot('member-leave-ask')
  await s.frame.locator('#leaveYes').click(); await s.page.waitForTimeout(400)
  check('leaving shows the not set up page', (await s.text()).includes('Start the VPN on this computer'))
  await s.close()
}
{
  const s = await open('member-answers', {})
  await s.frame.locator('#openNodes').click()
  check('Show the nodes opens Nodes', (await s.sent()).some((m) => m.openPage === 'manageNodes'))
  await s.close()
}

await browser.close()
server.close()
console.log(results.join('\n'))
console.log(problems.length ? `PROBLEMS:\n${problems.join('\n')}` : 'No console errors, no sideways scroll.')
process.exit(problems.length ? 1 : 0)
