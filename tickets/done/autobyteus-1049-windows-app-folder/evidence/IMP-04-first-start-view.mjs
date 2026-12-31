// IMP-04, 2026-12-31. The real first-start screen with the data folder in its size line and drive list (AC-013).
// Adapted from autobyteus-840's IMP-07 harness: the real components and messages, a stubbed desktop bridge, headless
// Chrome, no backend and no network. Run from autobyteus-web with a scratch HOME and TMPDIR: node <this-file>
import { mkdtemp, mkdir, writeFile, cp, symlink, rm, access, readFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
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
const out = dirname(fileURLToPath(import.meta.url))
const git = (...args) => execFileSync('git', ['-C', web, ...args], { encoding: 'utf8' }).trim()
const write = async (path, text) => {
  const full = join(root, path)
  await mkdir(dirname(full), { recursive: true })
  await writeFile(full, text)
}
// Install folders: on D: long and without spaces, so it has to break inside a word; a Chinese one on E:; on F: one
// with spaces, which should break at them.
const long = 'D:\\Users\\alexandra-longname\\Software\\PortableApplications\\AutomationTools\\AutoByteus'
const folders = { C: 'C:\\AutoByteus', D: long, E: 'E:\\软件\\我的应用\\AutoByteus',
  F: 'F:\\My Portable Programs\\Automation Tools For Everyday Work\\AutoByteus' }
let browser
const evidence = { commit: git('rev-parse', 'HEAD'), uncommitted: git('status', '--short', '--', '.'), checks: [], errors: [] }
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
    const folders = ${JSON.stringify(folders)}
    const drives = [
      {letter:'C',folder:folders.C,fits:false,reason:'C_WOULD_KEEP_LESS_THAN_10_GB',freeBytes:14e9},
      {letter:'D',folder:folders.D,fits:true,freeBytes:44e9},
      {letter:'E',folder:folders.E,fits:true,freeBytes:212e9},
      {letter:'F',folder:folders.F,fits:true,freeBytes:97e9},
    ]
    const waiting = {step:'wsl',status:'needsUser',drive:'D',freshlySetUp:false,failure:null,drives,
      steps:{wsl:'running',download:'waiting',setUp:'waiting',start:'waiting'},progress:{doneBytes:0,totalBytes:2e9}}
    let current = waiting
    let publish
    window.actions = []
    window.electronAPI = {
      getWindowsSetupState: async () => current,
      onWindowsSetupState: listener => { publish = listener; return () => {} },
      chooseWindowsDrive: async letter => { window.actions.push('choose ' + letter); current = {...current, drive: letter}; publish(current); return current },
      actWindowsSetup: async action => { window.actions.push(action); return current },
    }
    window.zh = () => localizationRuntime.setPreference('zh-CN')
    window.downloading = () => { current = {...current, step:'download', status:'running',
      steps:{wsl:'done',download:'running',setUp:'waiting',start:'waiting'}, progress:{doneBytes:6e8,totalBytes:2e9}}; publish(current) }
  </script>
  <template><WindowsSetup /></template>`)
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
        const id = 'data-v-1049' + content.length
        const { descriptor } = compiler.parse(source, { filename: path })
        const script = compiler.compileScript(descriptor, { id, inlineTemplate: true, genDefaultAs: 'rendered' })
        for (const style of descriptor.styles) css.push(compiler.compileStyle({ id, source: style.content, filename: path, scoped: style.scoped }).code)
        return { contents: script.content + '\nrendered.__scopeId="' + id + '"; export default rendered', loader: 'ts' }
      })
    } }] })
  const tailwind = await require('postcss')([require('tailwindcss')({ content })]).process('@tailwind base;@tailwind components;@tailwind utilities;', { from: undefined })
  await write('index.html', '<!doctype html><meta charset="utf-8"><style>' + tailwind.css + css.join('') + '</style><div id="app"></div><script src="./views.js"></script>')
  await write('views.js', result.outputFiles[0].text)
  browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true, chromiumSandbox: true, args: ['--disable-background-networking'] })
  evidence.environment = 'Chrome ' + browser.version() + ', ' + process.platform + ' ' + process.arch + ', Node ' + process.version
  const context = await browser.newContext({ viewport: { width: 1024, height: 640 }, locale: 'en-US', reducedMotion: 'reduce' })
  await context.route(/^https?:/, route => route.abort())
  const page = await context.newPage()
  page.on('console', m => { if (m.type() === 'error') evidence.errors.push(m.text()) })
  page.on('pageerror', e => evidence.errors.push(e.message))
  page.setDefaultTimeout(12000)
  const id = name => page.getByTestId(name)
  // The folder of a drive, in its row: its right edge stays inside the row, and nothing scrolls sideways.
  const insideRow = async letter => {
    const row = await id('windows-drive-' + letter).boundingBox()
    const text = await id('windows-drive-' + letter).getByText(folders[letter], { exact: true }).boundingBox()
    assert(text.x >= row.x && text.x + text.width <= row.x + row.width + 0.5, 'folder of ' + letter + ' stays in its row')
    return text.height
  }
  const snap = async name => {
    await page.evaluate(async () => {
      await document.fonts.ready
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    const sizes = await page.evaluate(() => {
      const screen = document.querySelector('[data-testid="windows-setup"]')
      return [document.documentElement.scrollWidth, innerWidth, screen.scrollWidth, screen.clientWidth]
    })
    assert(sizes[0] <= sizes[1] && sizes[2] <= sizes[3], name + ' scrolls sideways: ' + sizes)
    assert(!/windowsSetup\.|windowsFirstStart\.|\{\{/.test(await page.locator('body').innerText()), name)
    await page.screenshot({ path: join(out, 'IMP-04-' + name + '.png') })
    evidence.checks.push(name)
  }
  const line = async () => (await id('windows-drive-line').locator('span').first().innerText()).trim()
  await page.goto(new URL('file://' + join(root, 'index.html')).href)
  await id('windows-drive-line').waitFor()
  assert.equal(await line(), 'Needs about 10 GB of free space. Goes to ' + long + '.')
  await snap('line-en')

  // Keyboard: the Change button opens the list; the radios move with the arrow keys and Done closes it.
  await id('windows-drive-change').focus()
  await page.keyboard.press('Enter')
  await id('windows-drive-choice').waitFor()
  for (const letter of ['C', 'D', 'E', 'F']) await insideRow(letter)
  assert.equal(await id('windows-drive-C').locator('input').isDisabled(), true)
  await snap('choice-en')
  await id('windows-drive-D').locator('input').focus()
  await page.keyboard.press('ArrowDown')
  await page.waitForFunction(() => window.actions.includes('choose E'))
  await id('windows-drive-done').click()
  assert.equal(await line(), 'Needs about 10 GB of free space. Goes to ' + folders.E + '.')
  await snap('line-chosen-en')

  await page.setViewportSize({ width: 440, height: 720 })
  await page.evaluate(() => window.zh())
  assert.equal(await line(), '需要约 10 GB 可用空间，将放在 ' + folders.E + '。')
  await id('windows-drive-change').click()
  for (const letter of ['C', 'D', 'E', 'F']) await insideRow(letter)
  assert(await insideRow('D') > 20, 'the long folder wraps onto more lines when narrow')
  await snap('choice-zh-narrow')
  await id('windows-drive-D').click()
  await id('windows-drive-done').click()
  assert.equal(await line(), '需要约 10 GB 可用空间，将放在 ' + long + '。')
  await snap('line-zh-narrow')

  await page.evaluate(() => window.downloading())
  assert.equal(await line(), '正在设置到 ' + long + '（约 10 GB）。')
  assert.equal(await id('windows-drive-change').count(), 0, 'the drive is fixed once step 2 runs')
  await snap('locked-zh-narrow')
  evidence.actions = await page.evaluate(() => window.actions)
  await context.close()
  assert.deepEqual(evidence.errors, [])
  console.log('PASS', evidence.checks)
} finally {
  await browser?.close()
  await rm(root, { force: true, recursive: true })
  evidence.cleanup = { scratchRemoved: await access(root).then(() => false, () => true), browserClosed: !browser?.isConnected() }
  console.log(evidence)
}
