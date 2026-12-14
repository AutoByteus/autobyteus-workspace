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
const idPrefix = process.argv[2] || 'IMP-96'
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
for (const path of ['components/settings/ExtensionsManager.vue','components/settings/extensions/ExtensionCard.vue',
    ...['YourAutoByteusRow','RowMenu','ComputerConfirmDialog','ComputerEnginePanels','SharedFolderRow','SharedFolderAccessSelect','SharedFoldersPanel','ComputersManager'].map(file => 'components/settings/sharedFolders/' + file + '.vue'),
    'types/extensions.ts', 'composables/useLocalization.ts','localization/runtime',
    ...['en','zh-CN'].flatMap(locale => ['windowsSetup','sharedFolders','extensions','settings.generated'].map(name => 'localization/messages/' + locale + '/' + name + '.ts'))]) {
    await cp(join(web, path), join(root, path), { recursive: true, filter: path => !path.includes('__tests__') })
  }
  for (const locale of ['en','zh-CN']) await write('localization/messages/' + locale + '/index.ts',
    "import windows from './windowsSetup'; import shares from './sharedFolders'; import extensions from './extensions'; import settings from './settings.generated'; export default {...windows,...shares,...extensions,...settings}")
  for (const name of ['extensions/ExtensionDialogs','extensions/ExtensionPageFrame','extensions/VoiceMicrophonePanel','extensions/PrivateNetworkBlockedNotice',
    'sharedFolders/EngineUpdateSteps','sharedFolders/ComputerDialogs','sharedFolders/ComputerRow','sharedFolders/SharedFolderDraftRow','nodes/ProviderSwitchDialog']) {
    await write('components/settings/'+name+'.vue', '<script setup>const unused = true</script><template><span v-if="false"/></template>')
  }
  for (const name of ['openNodeDesktop','firstStartEngineInstall','computerFocus','rightSideTabs','serverStore','agentSelectionStore','activeContextStore','ownVpnStore']) {
    await write((name.endsWith('Store')?'stores/':'composables/')+(name.endsWith('Store')?name:'use'+name[0].toUpperCase()+name.slice(1))+'.ts',
      'export const use'+name[0].toUpperCase()+name.slice(1)+' = () => () => {}')
  }
  await write('services/workspace/workspaceNavigationService.ts','export const buildAgentRunChatRoute = null, resolveSelectionRoute = null')
  await write('utils/computerTitle.ts','export const computerTitleOf = () => ""')
  await write('stores/managedComputersStore.ts', `export const shownStateOf = () => 'stopped'
    export const useManagedComputersStore = () => ({status:'loaded',phase:'idle',computers:[],kept:[],observe:()=>()=>{}})`)
  await write('stores/windowsSharedFoldersStore.ts', 'export const useWindowsSharedFoldersStore = () => ({changing:false,stillSeen:[]})')
  await write('stores/windowNodeContextStore.ts','export const useWindowNodeContextStore = () => ({isWindowsOwnWindow:true,isEmbeddedWindow:true})')
  await write('stores/nodeAccessStore.ts','export const useNodeAccessStore = () => ({initialize:()=>{}})')
  await write('stores/nodeStore.ts','export const useNodeStore = () => ({getEntryById:()=>({name:"Studio"})})')
  await write('stores/extensionsStore.ts', `import {reactive} from 'vue'
    const store = reactive({list:{catalog:'verified',platform:'linux-x64'}, pending:{},openPages:{},justInstalled:{},items:[],
      itemOf(id){return this.items.find(i=>i.id===id)},open(){},close(){},setEnabled(id,on){ this.items[0].enabled=on }})
    export const useExtensionsStore = () => store`)
  await write('stores/sharedFoldersStore.ts', `import {reactive} from 'vue'
    export const SHARED_ROOT_NAME = 'AutoByteus-Shared', inComputerName = name=>name.toLowerCase()
    const store = reactive({ownWindows:true,list:{sharedRoot:{path:'AutoByteus-Shared',writable:true}},added:[],maxAdded:10,
      displayPath:name=>'D:'+String.fromCharCode(92)+name,canOpen:()=>true, refresh(){},
      startPick(){this.added.push({name:'Reports',path:'Projects'+String.fromCharCode(92)+'Reports',writable:false,canBeWritable:true})}})
    export const useSharedFoldersStore = () => store`)
  await write('app.vue', `<script setup>
    import ExtensionsManager from './components/settings/ExtensionsManager.vue'
    import {localizationRuntime} from './localization/runtime/localizationRuntime'
    import {useExtensionsStore} from './stores/extensionsStore'
    window.electronAPI = {getYourAutoByteusInfo:async()=>({version:'1.5.16',drive:'D',diskBytes:6012000000})}
    window.install = () => useExtensionsStore().items.push({id:'computer-engine',name:'Computer Engine',description:'Runs computers for you and your agents.',installedVersion:'1.0.0', enabled:false,ready:true,state:'installed'})
    window.zh = () => localizationRuntime.setPreference('zh-CN')
  </script>
  <template><ExtensionsManager /></template>`)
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
    assert(!/windowsNetwork\.|windowsSetup\.|windowsFirstStart\.|wslNetwork\.|computers\.|extensions\.|sharedFolders\.|settings\./.test(text))
    await page.screenshot({fullPage:true,path:join(out,idPrefix+'-'+name+'.png')})
    evidence.checks.push(name)
  }
  await page.goto(url)
  await id('shared-folders-list').waitFor()
  await snap('missing-en')
  await id('shared-folders-add').click()
  assert.match(await id('shared-folders-list').innerText(),/Reports/)
  await snap('add-en')
  await page.evaluate(()=>window.install())
  assert.equal(await id('computers-new').count(),0)
  await snap('off-en')
  await id('extension-switch-computer-engine').click()
  await id('computers-new').waitFor()
  assert.equal(await id('computer-own').count(),1)
  await snap('on-en')
  await page.reload()
  await id('shared-folders-list').waitFor()
  await page.setViewportSize({width:440,height:820})
  await page.evaluate(()=>window.zh())
  await page.getByText('这台电脑暂时还不能使用计算机引擎。').waitFor()
  assert.equal(await page.locator('#extension-title-computer-engine').getAttribute('lang'),'zh-CN')
  await id('shared-folders-add').click()
  await snap('missing-zh')
  await id('computer-own-more').click()
  const menu = await id('computer-own-menu').boundingBox()
  assert(menu && menu.x >= 0 && menu.x + menu.width <= 440)
  await snap('menu-zh')
  await id('computer-own-restart').click()
  await id('own-restart-cancel').click()
  assert.equal(await id('own-restart-overlay').count(),0)
  evidence.checks.push('restart cancelled')
  assert.deepEqual(evidence.errors,[])
  console.log('PASS',evidence.checks)
} finally {
  await browser?.close()
  await rm(root,{force:true,recursive:true})
  evidence.cleanup={scratchRemoved:await access(root).then(()=>false,()=>true),browserClosed:!browser?.isConnected()}
  console.log(evidence)
}
