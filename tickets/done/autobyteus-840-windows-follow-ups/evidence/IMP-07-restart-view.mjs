// IMP-07, 2026-12-14. The real first-start screen with a pending Windows restart; the desktop side refuses Restart now.
// Adapted from autobyteus-792's IMP-176 harness. From autobyteus-web: node <this-file> IMP-07. HOME/TMPDIR scratch.
import { mkdtemp, mkdir, writeFile, cp, symlink, rm, access, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { join, dirname } from 'node:path'
import assert from 'node:assert/strict'
const web = process.cwd()
const require = createRequire(join(web, 'package.json'))
const { chromium } = require('playwright-core')
const { build } = createRequire(require.resolve('vite'))('esbuild')
const compiler = require('vue/compiler-sfc')
const root = await mkdtemp(join(tmpdir(), 'wsl-setup-view-'))
const idPrefix = process.argv[2] || 'IMP-07'
const out = dirname(fileURLToPath(import.meta.url))
const write = async (path, text) => {
  const full = join(root, path)
  await mkdir(dirname(full), { recursive: true })
  await writeFile(full, text)
}
let browser
const evidence = { checks: [], errors: [] }
try {
  await symlink(join(web, 'node_modules'), join(root, 'node_modules'))
  for (const path of ['components/windowsSetup/WindowsSetup.vue', 'components/windowsSetup/WindowsFirstStartView.vue',
    'stores/serverStore.ts', 'stores/windowsSetupStore.ts', 'utils/windowsOperation.ts',
    'types/serverStatus.ts', 'composables/useLocalization.ts', 'localization/runtime',
    'localization/messages/en/windowsSetup.ts', 'localization/messages/zh-CN/windowsSetup.ts',
    'components/common/PortConflictDetails.vue', 'localization/messages/en/server.ts', 'localization/messages/zh-CN/server.ts']) {
    await cp(join(web, path), join(root, path), { recursive: true, filter: path => !path.includes('__tests__') })
  }
  for (const locale of ['en', 'zh-CN']) await write('localization/messages/' + locale + '/index.ts',
    "import windows from './windowsSetup'; import server from './server'; export default {...windows,...server}")
  await write('utils/browserServerConfig.ts', 'export const isElectronEnvironment = () => true, getBrowserServerUrls = () => ({})')
  await write('stores/windowsSharedFoldersStore.ts', 'export const useWindowsSharedFoldersStore = () => ({load:async()=>{},changing:false})')
  await write('stores/windowNodeContextStore.ts', 'export const useWindowNodeContextStore = () => ({nodeSharesThisComputer:false})')
  await write('app.vue', `<script setup>
    import WindowsSetup from './components/windowsSetup/WindowsSetup.vue'
    import {localizationRuntime} from './localization/runtime/localizationRuntime'
    const pending = {step:'wsl',status:'needsUser',drive:'D',freshlySetUp:false,failure:{code:'RESTART_PENDING',detail:''},
      drives:[{letter:'D',fits:true,freeBytes:44e9}],steps:{wsl:'running',download:'waiting',setUp:'waiting',start:'waiting'},
      progress:{doneBytes:0,totalBytes:2e9}}
    let publish
    window.actions = []
    window.electronAPI = {
      getWindowsSetupState: async () => pending,
      onWindowsSetupState: listener => { publish = listener; return () => {} },
      // The desktop side of a refused restart: the same pending state, now with the command's text.
      actWindowsSetup: async action => {
        window.actions.push(action)
        if (action === 'restartNow') publish({...pending, failure:{code:'RESTART_PENDING',
          detail:'The system could not find the environment option that was entered.(203)'}})
      },
    }
    window.zh = () => localizationRuntime.setPreference('zh-CN')
  </script>
  <template><WindowsSetup /></template>`)
  // Narrow static Vue render, without a backend, Nuxt dev server or live network.
  await cp(join(web, 'assets/icons/phone-icon-bundle.json'), join(root, 'icons.json'))
  await write('main.js', `
    import {createApp} from 'vue'
    import {createPinia} from 'pinia'
    import {createRouter,createMemoryHistory,RouterLink} from 'vue-router'
    import {addCollection} from '@iconify/vue'
    import icons from './icons.json'
    import App from './app.vue'
    icons.forEach(set=>addCollection(set))
    const router = createRouter({history:createMemoryHistory(),routes:[{path:'/',component:App}]})
    createApp(App).use(createPinia()).use(router).component('NuxtLink',RouterLink).mount('#app')
  `)
  const css = []
  const content = []
  const result = await build({ absWorkingDir: root, entryPoints: ['main.js'], bundle: true, write: false,
    alias: { '~': root }, define: { 'process.env.NODE_ENV': '"production"', 'import.meta.client': 'true' },
    plugins: [{ name: 'vue', setup(builder) {
      builder.onLoad({ filter: /\.vue$/ }, async ({ path }) => {
        const source = await readFile(path, 'utf8')
        content.push({ raw: source, extension: 'vue' })
        const id = 'data-v-840' + content.length
        const { descriptor } = compiler.parse(source, { filename: path })
        const script = compiler.compileScript(descriptor, { id, inlineTemplate: true, genDefaultAs: 'rendered' })
        for (const style of descriptor.styles) css.push(compiler.compileStyle({ id, source: style.content, filename: path, scoped: style.scoped }).code)
        return { contents: script.content + '\nrendered.__scopeId="' + id + '"; export default rendered', loader: 'ts' }
      })
    } }] })
  const tailwind = await require('postcss')([require('tailwindcss')({ content })]).process('@tailwind base;@tailwind components;@tailwind utilities;', { from: undefined })
  await write('index.html', '<!doctype html><meta charset="utf-8"><style>' + tailwind.css + css.join('') + '</style><div id="app"></div><script src="./views.js"></script>')
  await write('views.js', result.outputFiles[0].text)
  const url = new URL('file://' + join(root, 'index.html')).href
  browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true, chromiumSandbox: true, args: ['--disable-background-networking'] })
  const context = await browser.newContext({ viewport: { width: 1024, height: 640 }, locale: 'en-US', reducedMotion: 'reduce' })
  await context.route(/^https?:/, route => route.abort())
  await context.addInitScript(() => {
    window.copied = []
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copied.push(text) } } })
  })
  const page = await context.newPage()
  page.on('console', m => { if (m.type() === 'error') evidence.errors.push(m.text()) })
  page.on('pageerror', e => evidence.errors.push(e.message))
  page.setDefaultTimeout(12000)
  const id = name => page.getByTestId(name)
  const button = name => id('windows-step-wsl').getByRole('button', { name, exact: true })
  const snap = async name => {
    await page.evaluate(async () => {
      await document.fonts.ready
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, name)
    assert(!/windowsSetup\.|windowsFirstStart\./.test(await page.locator('body').innerText()), name)
    await page.screenshot({ path: join(out, idPrefix + '-' + name + '.png') })
    evidence.checks.push(name)
  }
  const inView = async (locator, name) => {
    await locator.scrollIntoViewIfNeeded()
    const box = await locator.boundingBox()
    const size = page.viewportSize()
    assert(box && box.x >= 0 && box.x + box.width <= size.width && box.y >= 0 && box.y + box.height <= size.height, name)
  }
  await page.goto(url)
  await id('windows-restart-now').waitFor()
  assert.equal(await id('windows-restart-failed').count(), 0, 'no line before a refusal')
  assert.equal(await button('Copy details').count(), 0, 'no copy before a refusal')
  await snap('pending-en')
  await id('windows-restart-now').click()
  await id('windows-restart-failed').waitFor()
  assert.equal(await id('windows-restart-failed').innerText(), 'Windows did not restart. Restart your PC from the Start menu; AutoByteus continues after you sign in.')
  assert(!(await page.locator('body').innerText()).includes('(203)'), 'raw detail is not shown')
  for (const name of ['Restart now', 'Later', 'Copy details']) await inView(button(name), name)
  await snap('refused-en')
  await button('Copy details').focus()
  await page.keyboard.press('Enter')
  assert.deepEqual(await page.evaluate(() => window.copied), ['The system could not find the environment option that was entered.(203)'])
  await page.setViewportSize({ width: 440, height: 640 })
  await page.evaluate(() => window.zh())
  assert.equal(await id('windows-restart-failed').innerText(), 'Windows 未能重新启动。请从“开始”菜单重新启动电脑；登录后 AutoByteus 会继续。')
  for (const name of ['立即重新启动', '稍后', '复制详情']) await inView(button(name), name)
  await snap('refused-zh')
  await button('稍后').click()
  await id('windows-restart-failed').waitFor()
  await inView(id('windows-restart-now'), 'restart after later')
  await snap('later-zh')
  assert.deepEqual(await page.evaluate(() => window.actions), ['restartNow', 'later'])
  await context.close()
  assert.deepEqual(evidence.errors, [])
  console.log('PASS', evidence.checks)
} finally {
  await browser?.close()
  await rm(root, { force: true, recursive: true })
  evidence.cleanup = { scratchRemoved: await access(root).then(() => false, () => true), browserClosed: !browser?.isConnected() }
  console.log(evidence)
}
