# IMP-17 — render PhonesPanel at 0ffa2532f8, 2026-12-15

macOS 26.5.2 arm64, Node 22.23.1, headless Chrome with Windows user agent. Synthetic data only. This is the isolated component check, **not** a Windows run or a real pairing. From a prepared checkout with shared types built:

```bash
web="$PWD/autobyteus-web"
plugin=$(echo "$PWD"/node_modules/.pnpm/@vitejs+plugin-vue@*/node_modules/@vitejs/plugin-vue/dist/index.mjs)
D=$(mktemp -d)
mkdir "$D"/{home,tmp,fixture}
cd "$D/fixture"
ln -s "$web/node_modules" node_modules
# Save the five files below here, then:
env -i PATH="$PATH" HOME="$D/home" TMPDIR="$D/tmp" LANG=C.UTF-8 NO_COLOR=1 nice -n 10 node render.mjs "$web" "$plugin"
# Images in $D. No real network calls from the panel; no Serve operations.
```

## index.html

```
<!doctype html><html lang="en"><head><meta charset="UTF-8"><title>Phone Setup — isolated fixture</title><link rel="icon" href="data:,"></head><body style="padding:24px;background:#f8fafc"><main id="app"></main><script type="module" src="/main.js"></script></body></html>
```

## style.css

```
@tailwind base;
@tailwind components;
@tailwind utilities;
```

## boundary.js

```
const node={id:'embedded-local',name:'Embedded Node',baseUrl:'http://127.0.0.1:29695',nodeType:'embedded'}
export const useWindowNodeContextStore=()=>({entryId:node.id,nodeBaseUrl:node.baseUrl,isEmbeddedWindow:true})
export const useNodeStore=()=>({nodes:[node],getEntryById:id=>id===node.id?node:null})
const status={phoneAccessEnabled:true,pairingAvailable:true,nodeId:'srv_desktop_00000000000000000000000000000000'}
const network={computerName:'Test Computer',wslNetworking:'mirrored',runsInContainer:false,configuredBaseUrl:null,vpnAddresses:[],
  localNetwork:{networkId:'gw_0123456789abcdef',addresses:['192.168.1.20'],allowed:true},
  tailscale:location.search==='?off'?null:{address:'100.101.102.103',dnsName:'desktop.example-tailnet.ts.net'}}
window.probes=[]
window.fetch=async url=>{
  window.probes.push(url)
  if(!window.serve) throw new DOMException('timeout','TimeoutError')
  return Response.json(status)
}
export default {
  async get(url){
    const data={'/remote-access/settings':{settings:{phoneAccessEnabled:true}},'/remote-access/status':status,
      '/remote-access/network':{network},'/remote-access/devices':{devices:[]},'/remote-access/devices/revoked':{devices:[]},
      '/remote-access/network/tailscale-serve':{tailscaleServe:{status:'unreadable'}}}[url]
    if(!data)throw Error('unexpected GET '+url)
    return {data}
  },
  async post(url,body){
    if(url!=='/remote-access/pairing-sessions')throw Error('unexpected POST '+url)
    window.requested=body
    return {data:{sessionId:'fixture',qrText:body.serverBaseUrl+'/mobile?pairing=sample',payload:{expiresAt:new Date(Date.now()+300000).toISOString()}}}
  },
  async delete(){return {data:null}}
}
```

## main.js

```
import {createApp} from 'vue'
import {createPinia} from 'pinia'
import {addCollection} from '@iconify/vue'
import bundle from '~/assets/icons/phone-icon-bundle.json'
import Panel from '~/components/settings/phone/PhonesPanel.vue'
import './style.css'
for (const icons of bundle) addCollection(icons)
createApp(Panel).use(createPinia()).mount('#app')
```

## render.mjs

```
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {build,preview} from 'vite'
import {chromium} from 'playwright-core'
import tailwind from 'tailwindcss'
import {createRequire} from 'node:module'
const req=createRequire(import.meta.url)
const web=process.argv[2]
const {default:vue}=await import(process.argv[3])
const config={configFile:false,envFile:false,logLevel:'error',plugins:[vue()],
  resolve:{alias:[...['~/stores/windowNodeContextStore','~/stores/nodeStore','~/services/api','./WslNetworkSetupCard.vue'].map(find=>({find,replacement:resolve('boundary.js')})),{find:'~',replacement:web}]},
  css:{postcss:{plugins:[tailwind({...req(web+'/tailwind.config.js'),content:[web+'/components/settings/phone/*.vue']})]}},
  preview:{host:'127.0.0.1',port:0,open:false}}
await build(config)
const server=await preview(config)
let browser
try {
  const origin='http://127.0.0.1:'+server.httpServer.address().port
  browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-mock-keychain','--password-store=basic','--disable-background-networking']})
  const page=await browser.newPage({viewport:{width:980,height:860},userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/145.0.0.0 Safari/537.36'})
  const errors=[]
  page.setDefaultTimeout(7500)
  page.on('pageerror',e=>{errors.push(e.message); console.error(e.message)})
  page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text())}})
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
  const el=id=>page.getByTestId('phone-'+id)
  const click=id=>el(id).click()
  const shot=async name=>{await page.getByTestId('phones-panel').screenshot({path:'../'+name+'.png',animations:'disabled'})}
  await page.goto(origin)
  await el('way-status').waitFor()
  assert.equal(await el('tab-tailscale').getAttribute('aria-selected'),'true')
  assert.match(await el('tab-tailscale').innerText(),/Recommended/)
  const color=await el('way-status').locator('span').evaluate(s=>getComputedStyle(s).backgroundColor)
  assert.equal(color,'rgb(16, 185, 129)')
  assert(await el('show-qr').isEnabled())
  assert.equal(await el('check-again').count(),0)
  console.log('Selected, recommended and QR enabled:',await el('way-status').innerText(),color)
  await click('advanced-toggle')
  assert.equal(await el('serve-command').innerText(),'tailscale serve --bg 29695')
  assert.match(await el('serve-port-caution').innerText(),/Check that this port is free/)
  console.log('Advanced:',await el('serve-command').innerText(),await el('serve-port-caution').innerText())
  await shot('ready')
  await click('show-qr')
  await el('qr-image').waitFor()
  assert(await el('qr-image').evaluate(i=>i.naturalWidth>0))
  const request=await page.evaluate(()=>window.requested)
  assert.equal(request.connectionWay,'tailscale')
  assert.equal(request.serverBaseUrl,'http://100.101.102.103:29695')
  assert.equal(request.trustedPrivateHttpAcknowledged,true)
  console.log('QR rendered; synthetic POST',JSON.stringify(request))
  await click('code-close')
  await page.evaluate(()=>{window.serve=true})
  await click('serve-check')
  await el('serve-ready').waitFor()
  await click('show-qr')
  await el('qr-image').waitFor()
  const second=await page.evaluate(()=>window.requested.serverBaseUrl)
  assert.equal(second,'https://desktop.example-tailnet.ts.net')
  assert.deepEqual(await page.evaluate(()=>window.probes),Array(2).fill(second+'/rest/remote-access/status'))
  console.log('Rechecked; only Serve probed; now selects',second)
  await page.setViewportSize({width:700,height:820})
  await page.goto(origin+'/?off')
  await el('way-status').waitFor()
  assert.equal(await el('tab-local_network').getAttribute('aria-selected'),'true')
  await click('tab-tailscale')
  await el('check-again').waitFor()
  assert(await el('show-qr').isDisabled())
  assert.equal(await el('advanced').count(),0)
  assert.deepEqual(await page.evaluate(()=>window.probes),[])
  console.log('No Tailscale facts: Wi-Fi selected, Tailscale disabled, Check again visible, no Advanced')
  await shot('off')
  assert.deepEqual(errors,[])
  console.log('Browser errors: 0')
} finally {
  await browser?.close()
  await server.close()
  console.log('Closed isolated browser and fixture server')
}
```
