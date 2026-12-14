// IMP-155, 2026-12-14, macOS arm64 Node 22.23.1. IMP-152 with the port refusal's owners on the Windows card (CR-17). From autobyteus-web: node <this-file> IMP-124. HOME/TMPDIR scratch.
import { mkdtemp, mkdir, writeFile, cp, symlink, rm, access } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import {readFile} from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join, dirname } from 'node:path'
import assert from 'node:assert/strict'
const web = process.cwd()
const require = createRequire(join(web,'package.json'))
const {chromium} = require('playwright-core')
const {build} = createRequire(require.resolve('vite'))('esbuild')
const compiler = require('vue/compiler-sfc')
const root = await mkdtemp(join(tmpdir(), 'wsl-setup-view-'))
const idPrefix = process.argv[2] || 'IMP-155'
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
    'components/server/PortConflictDetails.vue', 'localization/messages/en/server.ts', 'localization/messages/zh-CN/server.ts']) {
    await cp(join(web, path), join(root, path), { recursive: true, filter: path => !path.includes('__tests__') })
  }
  for (const locale of ['en','zh-CN']) await write('localization/messages/' + locale + '/index.ts',
    "import windows from './windowsSetup'; import server from './server'; export default {...windows,...server}")
  await write('utils/browserServerConfig.ts', 'export const isElectronEnvironment = () => true, getBrowserServerUrls = () => ({})')
  await write('stores/windowsSharedFoldersStore.ts', 'export const useWindowsSharedFoldersStore = () => ({load:async()=>{},changing:false})')
  await write('stores/windowNodeContextStore.ts', 'export const useWindowNodeContextStore = () => ({nodeSharesThisComputer:false})')
  await write('app.vue', `<script setup>
    import WindowsSetup from './components/windowsSetup/WindowsSetup.vue'
    import {localizationRuntime} from './localization/runtime/localizationRuntime'
    import {useServerStore} from './stores/serverStore'
    import {useWindowsSetupStore} from './stores/windowsSetupStore'
    const ready = {step:'ready',status:'running',drive:'D',freshlySetUp:false,failure:null,drives:[],
      steps:{wsl:'done',download:'done',setUp:'done',start:'done'},progress:{doneBytes:0,totalBytes:0}}
    window.electronAPI = {getWindowsSetupState:async()=>ready, onWindowsSetupState:()=>()=>{},
      restartWsl:()=>new Promise(done => { window.finishRestart = () => done({ok:true}) })}
    const server = useServerStore()
    const setup = useWindowsSetupStore()
    window.report = (status, message, extra) => server.updateServerStatus({status, message, ...extra})
    window.restartWsl = () => { void setup.restartWsl() }
    window.zh = () => localizationRuntime.setPreference('zh-CN')
  </script>
  <template><WindowsSetup /></template>`)
  // Narrow static Vue render, without a backend, Nuxt dev server or live network.
  await cp(join(web,'assets/icons/phone-icon-bundle.json'),join(root,'icons.json'))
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
  const result = await build({absWorkingDir:root,entryPoints:['main.js'],bundle:true,write:false,
    alias:{'~':root},define:{'process.env.NODE_ENV':'"production"','import.meta.client':'true'},
    plugins:[{name:'vue',setup(builder) {
      builder.onLoad({filter:/\.vue$/}, async ({path}) => {
        const source = await readFile(path,'utf8')
        content.push({raw:source,extension:'vue'})
        const id = 'data-v-792'+content.length
        const {descriptor} = compiler.parse(source,{filename:path})
        const script = compiler.compileScript(descriptor,{id,inlineTemplate:true,genDefaultAs:'rendered'})
        for(const style of descriptor.styles) css.push(compiler.compileStyle({id,source:style.content,filename:path,scoped:style.scoped}).code)
        return {contents:script.content+'\nrendered.__scopeId="'+id+'"; export default rendered',loader:'ts'}
      })
    }}]})
  const tailwind = await require('postcss')([require('tailwindcss')({content})]).process('@tailwind base;@tailwind components;@tailwind utilities;', {from:undefined})
  await write('index.html','<!doctype html><meta charset="utf-8"><style>'+tailwind.css+css.join('')+'</style><div id="app"></div><script src="./views.js"></script>')
  await write('views.js',result.outputFiles[0].text)
  const url = new URL('file://'+join(root,'index.html')).href
  browser = await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless:true, chromiumSandbox:true, args:['--disable-background-networking']})
  const context = await browser.newContext({viewport:{width:1024,height:640},locale:'en-US',reducedMotion:'reduce'})
  const page = await context.newPage()
  await context.route(/^https?:/, route => route.abort())
  page.on('console',m=>{if(m.type()==='error') evidence.errors.push(m.text())})
  page.on('pageerror', e => evidence.errors.push(e.message))
  page.setDefaultTimeout(12000)
  const id = (name) => page.getByTestId(name)
  const snap = async (name, expected) => {
    await page.evaluate(async () => {
      await document.fonts.ready
      await new Promise(resolve => requestAnimationFrame(()=> requestAnimationFrame(resolve)))
    })
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth), true, name)
    assert(!/windowsSetup\./.test(await page.locator('body').innerText()), name)
    const notes = await id('windows-starting-note').allInnerTexts()
    assert.deepEqual(notes, expected ? [expected] : [], name)
    if (expected) {
      const note = await id('windows-starting-note').boundingBox()
      const bar = await page.locator('[data-testid="windows-starting"] > div').boundingBox()
      assert(note.y > bar.y + bar.height && note.x >= 0 && note.x + note.width <= page.viewportSize().width, name)
    }
    await page.screenshot({path:join(out,idPrefix+'-'+name+'.png')})
    evidence.checks.push(name)
  }
  const delayed = 'Startup is taking longer than usual. Waiting for the backend; see logs for details.'
  const report = (status, message, extra) => page.evaluate(([a, b, c]) => window.report(a, b, c), [status, message, extra])
  await page.goto(url)
  await report('starting')
  await id('windows-starting').waitFor()
  await snap('starting-en')
  await report('starting', delayed)
  await snap('starting-delayed-en', 'Still starting. This can take a few minutes.')
  await report('restarting')
  await snap('restarting-en')
  await report('restarting', delayed)
  await snap('restarting-delayed-en', 'Still starting. This can take a few minutes.')
  await report('restarting')
  await page.evaluate(()=>window.restartWsl())
  await snap('restart-wsl-en', 'This can take about two minutes.')
  await report('restarting', delayed)
  await snap('restart-wsl-delayed-en', 'This can take about two minutes.')
  await report('updating', undefined, {targetVersion:'1.6.1'})
  await snap('updating-en')
  const conflict = {diagnostic:{kind:'port-conflict', port:42817, inspection:'available', observedAt:'now',
    owners:[{pid:912, executable:'node.exe'}, {pid:5120}]}}
  const refusal = async (name, expected) => {
    await id('windows-port-conflict').waitFor()
    const text = await id('windows-not-answering').innerText()
    for (const part of expected) assert(text.includes(part), name + ': ' + part)
    for (const target of ['windows-not-answering', 'windows-restart']) {
      const box = await id(target).boundingBox()
      assert(box && box.x >= 0 && box.x + box.width <= page.viewportSize().width && box.y >= 0, name + ': ' + target)
    }
    await snap(name)
  }
  await report('error', 'Backend port 42817 is in use', conflict)
  await refusal('conflict-en', ['Backend port 42817 is already in use.', 'node.exe (PID 912)', 'Unknown application (PID 5120)', 'then retry'])
  await page.getByRole('button', {name:'Show details'}).click()
  assert.match(await id('windows-details').innerText(), /Backend port 42817 is in use/)
  await snap('conflict-details-en')
  await page.getByRole('button', {name:'Hide details'}).click()
  await page.setViewportSize({width:440,height:640})
  await page.evaluate(()=>window.zh())
  await refusal('conflict-zh', ['后端端口 42817 已被占用。', 'node.exe（进程 ID：912）', '未知应用（进程 ID：5120）', '然后重试'])
  await report('restarting')
  await snap('restart-wsl-zh', '这可能需要大约两分钟。')
  await page.evaluate(()=>window.finishRestart())
  await page.waitForFunction(() => !document.body.innerText.includes('WSL'))
  await report('restarting', delayed)
  await snap('restarting-delayed-zh', '仍在启动，可能需要几分钟。')
  await report('running')
  await id('windows-setup').waitFor({state:'detached'})
  evidence.checks.push('overlay gone when running')
  assert.deepEqual(evidence.errors,[])
  console.log('PASS',evidence.checks)
} finally {
  await browser?.close()
  await rm(root,{force:true,recursive:true})
  evidence.cleanup={scratchRemoved:await access(root).then(()=>false,()=>true),browserClosed:!browser?.isConnected()}
  console.log(evidence)
}
