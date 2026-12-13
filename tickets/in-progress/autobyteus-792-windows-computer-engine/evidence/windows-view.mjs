// Implementation-only component render. Run from autobyteus-web with HOME/TMPDIR scratch.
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
const root = await mkdtemp(join(tmpdir(), 'wsl-views-'))
const out = join(dirname(fileURLToPath(import.meta.url)), process.argv[2] || 'windows-render')
const write = async (path, text) => {
  const full = join(root, path)
  await mkdir(dirname(full), { recursive: true })
  await writeFile(full, text)
}
let browser
const evidence = { checks: [], errors: [] }
try {
  await mkdir(out)
  await symlink(join(web, 'node_modules'), join(root, 'node_modules'))
  for (const path of ['components/windowsSetup', 'components/folderPicker', 'components/settings/phone/WslNetworkSetupCard.vue',
    ...['YourAutoByteusRow','RowMenu','ComputerConfirmDialog'].map(file => 'components/settings/sharedFolders/' + file + '.vue'),
    'utils/phoneAccess/wslFirewallCommand.ts','utils/windowsOperation.ts','stores/windowsSetupStore.ts','types/serverStatus.ts', 'composables/useLocalization.ts','localization/runtime',
    ...['en','zh-CN'].flatMap(locale => ['windowsSetup','sharedFolders'].map(name => 'localization/messages/' + locale + '/' + name + '.ts'))]) {
    await cp(join(web, path), join(root, path), { recursive: true, filter: path => !path.includes('__tests__') })
  }
  for (const locale of ['en','zh-CN']) await write('localization/messages/' + locale + '/index.ts',
    "import windows from './windowsSetup'; import shares from './sharedFolders'; export default {...windows,...shares}")
  await write('composables/useOpenNodeDesktop.ts', 'export const useOpenNodeDesktop = () => () => {}')
  await write('stores/serverStore.ts', `import {reactive} from 'vue'
    const server = reactive({status:'starting', restartServer(){ server.status='restarting' }})
    export const useServerStore = () => server`)
  await write('stores/windowsSharedFoldersStore.ts', 'export const useWindowsSharedFoldersStore = () => ({changing:false,load(){}})')
  await write('app.vue', `<script setup>
    import {ref} from 'vue'
    import WindowsSetup from './components/windowsSetup/WindowsSetup.vue'
    import WindowsFolderRefusal from './components/folderPicker/WindowsFolderRefusal.vue'
    import WslNetworkSetupCard from './components/settings/phone/WslNetworkSetupCard.vue'
    import YourAutoByteusRow from './components/settings/sharedFolders/YourAutoByteusRow.vue'
    import {localizationRuntime} from './localization/runtime/localizationRuntime'
    import {useServerStore} from './stores/serverStore'
    const mode = ref('setup')
    const server = useServerStore()
    const state = {drive:'D',drives:[{letter:'D',freeBytes:118e9,fits:true},{letter:'C',freeBytes:17e9,fits:false,reason:'C_WOULD_KEEP_LESS_THAN_10_GB'}],
       step:'download',steps:{wsl:'done',download:'running',setUp:'waiting',start:'waiting'},failure:null,
       status:'running',progress:{doneBytes:812000000,totalBytes:2481000000}}
    window.calls = []
    const again = () => window.calls.push("pick-again")
    let update
    window.electronAPI = {
      getWindowsSetupState:async()=>state, onWindowsSetupState:fn=>{update=fn; return ()=>{}},
      actWindowsSetup:async action=>window.calls.push(action),
      chooseWindowsDrive:async drive=>window.calls.push(drive),
      getYourAutoByteusInfo:async()=>({version:'1.5.17',drive:'D',diskBytes:6012000000,wslNetworkingRequested:'mirrored',wslConfigNewerThanVm:!window.calls.includes('restart-wsl')}),
      restartWsl:async()=>{ window.calls.push('restart-wsl'); return {ok:true} },
    }
    window.show = (name, patch, status) => {
      if (patch) update({...state,...patch})
      if (status) Object.assign(server,status)
      mode.value = name
    }
    window.zh = () => localizationRuntime.setPreference('zh-CN')
  </script>
  <template>
    <WindowsSetup v-if="mode==='setup'"/>
    <main v-else class="mx-auto max-w-3xl p-6">
      <WslNetworkSetupCard v-if="mode==='phone'||mode==='docker'" :port="29695" :docker-name="mode==='docker'?'Studio':undefined"/>
      <template v-else>
        <YourAutoByteusRow class="rounded-xl border border-slate-200"/>
        <WindowsFolderRefusal path="D:\\Contracts\\Regional accounts\\2026\\Signed agreements and renewal schedules" @again="again"/>
      </template>
    </main>
  </template>`)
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
  const context = await browser.newContext({viewport:{width:1024,height:740},locale:'en-US',reducedMotion:'reduce'})
  const page = await context.newPage()
  await context.route(/^https?:/, route => route.abort())
  page.on('console',m=>{if(m.type()==='error') evidence.errors.push(m.text())})
  page.on('pageerror', e => evidence.errors.push(e.message))
  page.setDefaultTimeout(12000)
  const id = (name) => page.getByTestId(name)
  const show = (...args) => page.evaluate(args => window.show(...args), args)
  const snap = async name => {
    await page.evaluate(async () => {
      await document.fonts.ready
      await new Promise(resolve => requestAnimationFrame(()=> requestAnimationFrame(resolve)))
    })
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth), true, name)
    const text = await page.locator('body').innerText()
    assert(!/windowsNetwork\.|windowsSetup\.|windowsFirstStart\.|wslNetwork\.|computers\./.test(text))
    await page.screenshot({path:join(out,name+'.png')})
    evidence.checks.push(name)
  }
  await page.goto(url)
  await id('windows-first-start').waitFor()
  await page.reload()
  await id('windows-first-start').waitFor()
  assert.equal(await page.getByRole('progressbar').getAttribute('aria-valuenow'),'32')
  await snap('download')
  await show('setup',{step:'wsl',status:'needsUser',steps:{wsl:'running',download:'waiting',setUp:'waiting',start:'waiting'}})
  await id('windows-drive-change').click()
  assert(await id('windows-drive-C').locator('input').isDisabled())
  await snap('choice')
  await id('windows-drive-done').click()
  await show('setup',{step:'check',status:'failed',failure:{code:'VIRTUALIZATION_OFF',detail:''},drive:null,drives:[]})
  await id('windows-blocked').waitFor()
  assert.equal(await page.locator('ol').count(),0)
  await snap('blocked')
  await page.getByRole('button',{name:'Check again'}).click()
  await show('setup',{step:'setUp',steps:{wsl:'done',download:'done',setUp:'running',start:'waiting'},status:'failed',failure:{code:'IMPORT_FAILED',detail:'0x80370102'}})
  await id('windows-try-again').waitFor()
  assert((await page.locator('body').innerText()).includes('BIOS'))
  await page.setViewportSize({width:440,height:740})
  await snap('import')
  await id('windows-try-again').click()
  await show('setup',{step:'ready'},{status:'running',updateFailure:{version:'1.5.16',targetVersion:'1.5.17',message:'The update could not be verified.'}})
  await id('windows-continue').waitFor()
  await snap('rollback')
  await id('windows-continue').click()
  await id('windows-setup').waitFor({state:'hidden'})
  await show('phone')
  await id('wsl-setup-restart').waitFor()
  await snap('phone')
  await show('docker')
  await page.getByText("can't list the ways to reach Studio",{exact:false}).waitFor()
  await page.setViewportSize({width:930,height:665})
  await snap('docker')
  await id('wsl-setup-restart').click()
  assert((await page.getByRole('alertdialog').innerText()).includes('Docker Desktop'))
  await id('wsl-restart-confirm').click()
  await page.getByText('Windows did not turn on mirrored networking',{exact:false}).waitFor()
  assert.deepEqual(await page.evaluate(()=>window.calls), ['checkAgain','tryAgain','restart-wsl'])
  await page.setViewportSize({width:364,height:720})
  await show('row')
  const refusal = id('windows-folder-refusal')
  await refusal.getByText('Share this folder first').waitFor()
  assert.match(await refusal.getByRole('link').getAttribute('href'), /section=extensions&extension=computer-engine#shared-folders$/)
  const retry = refusal.getByRole('button',{name:'Choose another folder'})
  await retry.focus()
  await snap('picker')
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(()=>window.calls.at(-1)), 'pick-again')
  await page.evaluate(()=>window.zh())
  await refusal.getByText('请先共享这个文件夹').waitFor()
  await snap('picker-zh')
  await refusal.getByRole('button',{name:'选择其他文件夹'}).click()
  assert.equal(await page.evaluate(()=>window.calls.filter(x=>x==='pick-again').length), 2)
  await page.setViewportSize({width:930,height:665})
  await show('docker')
  await snap('phone-zh')
  await show('row')
  await id('computer-own-more').click()
  assert.equal(await page.getByRole('menuitem').count(),1)
  await snap('menu-zh')
  await id('computer-own-restart').click()
  await page.getByRole('alertdialog').waitFor()
  await snap('confirm-zh')
  await page.keyboard.press('Escape')
  await page.getByRole('alertdialog').waitFor({state:'hidden'})
  const other = await page.context().newPage()
  other.on('pageerror', e => evidence.errors.push(e.message))
  await other.goto(url)
  await other.evaluate(() => new Promise(resolve => {
    void navigator.locks.request('autobyteus-wsl', () => new Promise(unlock => { window.unlock=unlock; resolve() }))
  }))
  assert.equal(await page.evaluate(()=>navigator.locks.request('autobyteus-wsl',{ifAvailable:true},lock=>!!lock)),false)
  await other.close()
  evidence.checks.push('file renderer lock across windows')
  assert.deepEqual(evidence.errors,[])
  console.log('PASS',evidence.checks)
} finally {
  await browser?.close()
  await rm(root,{force:true,recursive:true})
  evidence.cleanup={scratchRemoved:await access(root).then(()=>false,()=>true),browserClosed:!browser?.isConnected()}
  console.log(evidence)
  await writeFile(join(out,'checks.json'),JSON.stringify(evidence,null,2))
}
