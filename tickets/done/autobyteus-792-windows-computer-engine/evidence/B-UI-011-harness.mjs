// B-UI-011: the shipped renderer (file:// as the app loads it), entered through the real app, with the Electron
// preload bridge stubbed with what the main process reports for a held port.
// node ui.mjs <renderer dir> <evidence dir> <autobyteus-web dir>
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const [renderer, out, web] = process.argv.slice(2).map((p) => resolve(p))
const { chromium } = createRequire(join(web, 'package.json'))('playwright-core')

// Expected strings come from the source catalogs; the rendered text comes from the shipped bundle.
const message = async (locale, file, key) => {
  const source = await readFile(join(web, 'localization/messages', locale, file), 'utf8')
  const line = source.split('\n').find((l) => l.trim().startsWith(`'${key}':`))
  assert.ok(line, `${locale} ${key}`)
  const literal = line.slice(line.indexOf(':') + 1).trim().replace(/,$/, '')
  return literal.slice(1, -1)
}
const expected = {}
for (const locale of ['en', 'zh-CN']) {
  const server = (k) => message(locale, 'server.ts', k)
  const guidanceWindows = await server('server.conflict.guidanceWindows')
  expected[locale] = {
    base: await server('server.conflict.guidance'),
    first: guidanceWindows.replace('{button}', await message(locale, 'windowsSetup.ts', 'windowsFirstStart.tryAgain')),
    card: guidanceWindows.replace('{button}', await message(locale, 'windowsSetup.ts', 'windowsSetup.notAnswering.restart')),
  }
}

const preload = await readFile(join(web, 'electron/preload.ts'), 'utf8')
const bridge = [...preload.matchAll(/\b([a-zA-Z0-9]+):\s*(?:async\s*)?(?:\([^)]*\)|[a-zA-Z_]\w*)\s*=>/g)].map((m) => m[1])
for (const fn of ['getWindowsSetupState', 'onWindowsSetupState', 'getServerStatus', 'onServerStatus']) assert.ok(bridge.includes(fn), fn)

const owners = [{ pid: 14256, executable: 'port-holder-792.exe' }]
const serverStatus = {
  status: 'error', message: 'Backend port 42817 is already in use.', port: 42817,
  urls: {}, diagnostic: { kind: 'port-conflict', port: 42817, owners, inspection: 'available', observedAt: new Date().toISOString() },
}
const steps = { wsl: 'done', download: 'done', setUp: 'done', start: 'running' }
const states = {
  first: { step: 'start', status: 'failed', drive: 'D', freshlySetUp: false, failure: { code: 'START_FAILED', detail: serverStatus.message },
    drives: [{ letter: 'D', fits: true, freeBytes: 44e9 }], steps, progress: { doneBytes: 2e9, totalBytes: 2e9 } },
  card: { step: 'ready', status: 'running', drive: 'D', freshlySetUp: false, failure: null, drives: [],
    steps: { ...steps, start: 'done' }, progress: { doneBytes: 0, totalBytes: 0 } },
}
const scenarios = [
  ['first', 'en'], ['first', 'zh-CN'], ['card', 'en'], ['card', 'zh-CN'], ['mac', 'en'], ['mac', 'zh-CN'],
]

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--allow-file-access-from-files'],
})
let failed = 0
try {
  for (const [screen, locale] of scenarios) {
    const name = `${screen}-${locale}`
    const context = await browser.newContext({ locale, viewport: { width: 1024, height: 720 } })
    await context.addInitScript(({ bridge, serverStatus, state, windows }) => {
      const api = {}
      for (const fn of bridge) {
        api[fn] = fn.startsWith('on') ? () => () => {} : async () => undefined
      }
      // What the main process returns for its own window: the embedded node, at the port it is refused on.
      const at = '2026-12-14T00:00:00.000Z'
      api.getNodeRegistrySnapshot = async () => ({ version: 1, nodes: [{ id: 'embedded-local', name: 'Your AutoByteus',
        baseUrl: 'http://127.0.0.1:42817', nodeType: 'embedded', createdAt: at, updatedAt: at }] })
      api.getWindowContext = async () => ({ windowId: 1, entryId: 'embedded-local', nodeSharesThisComputer: !windows })
      api.getServerStatus = async () => serverStatus
      api.getWindowsSetupState = async () => state
      api.getPlatform = async () => (windows ? 'win32' : 'darwin')
      window.electronAPI = api
    }, { bridge, serverStatus, state: states[screen] ?? null, windows: screen !== 'mac' })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
    try {
      await page.goto(pathToFileURL(join(renderer, 'index.html')).href)
      await page.getByText('42817').first().waitFor({ timeout: 30000 })
      const windowsSetup = await page.locator('[data-testid="windows-setup"]').count()
      const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ')
      const want = expected[locale][screen === 'mac' ? 'base' : screen]
      assert.equal(windowsSetup, screen === 'mac' ? 0 : 1, 'Windows setup overlay')
      assert.ok(text.includes(want), `guidance missing: ${want}`)
      if (screen !== 'mac') assert.ok(!text.includes(expected[locale].base), 'base guidance on a Windows screen')
      assert.ok(text.includes('port-holder-792.exe') && text.includes('14256'), 'holder named')
      const button = screen === 'mac' ? null : await page.getByRole('button', {
        name: await message(locale, 'windowsSetup.ts',
          screen === 'first' ? 'windowsFirstStart.tryAgain' : 'windowsSetup.notAnswering.restart'), exact: true,
      }).count()
      if (screen !== 'mac') assert.equal(button, 1, 'the named button is on the screen')
      await page.screenshot({ path: join(out, `B-UI-011-${name}.png`) })
      console.log(`PASS ${name}: overlay=${windowsSetup} button=${button ?? 'n/a'} pageErrors=${errors.length} | ${want}`)
    } catch (error) {
      failed += 1
      await page.screenshot({ path: join(out, `B-UI-011-${name}-fail.png`) }).catch(() => {})
      console.log(`FAIL ${name}: ${String(error.message).slice(0, 300)}`)
      console.log('  text:', (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400))
      console.log('  pageErrors:', errors.slice(0, 5))
    }
    await context.close()
  }
} finally {
  await browser.close()
}
console.log(failed ? `${failed} of ${scenarios.length} FAILED` : `ALL ${scenarios.length} PASSED`)
process.exit(failed ? 1 : 0)
