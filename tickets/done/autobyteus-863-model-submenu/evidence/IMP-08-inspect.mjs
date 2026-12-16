// IMP-08 | 04ad2a2354ec | 2026-12-16 | Darwin arm64 Node 22.23.1 | From autobyteus-web: node <path>/IMP-08-inspect.mjs http://127.0.0.1:<preview-port> <fresh-dir>; see IMP-08-preview.txt
import fs from 'node:fs/promises'
import path from 'node:path'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(path.join(process.cwd(),'package.json'))('playwright-core')
const [url,dir]=process.argv.slice(2)
await fs.mkdir(dir)
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--disable-dev-shm-usage']})
console.log('Chrome',browser.version())
const errors=[]
try {
  const page=await browser.newPage({locale:'en-US',timezoneId:'Etc/UTC'})
  page.on('pageerror',err=>{errors.push(err.message);console.log('pageerror',err.message)})
  page.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.log('console',msg.text().slice(0,200))}})
  await page.route('**/rest/voice-input',r=>r.fulfill({json:{available:false}}))
  await page.route('**/rest/health',r=>r.fulfill({json:{status:'ok'}}))
  await page.routeWebSocket(/\/ws\/agent-package-definitions/,ws=>ws.send(JSON.stringify({type:'connected'})))
  await page.routeWebSocket(/\/ws\/update-notifications/,()=>undefined)
  page.on('requestfailed',r=>console.log('failed',r.url().split('?')[0],r.failure().errorText))
  await page.route('**/graphql',r=>{
    const op=r.request().postDataJSON().operationName
    console.log('op',op)
    return r.fulfill({json:{data:{workspaces:[]}}})
  })
  const item=id=>page.locator('[data-test="'+id+'"]')
  const trigger=item('chat-model-trigger'), runtime=item('chat-runtime-codex_app_server'), menu=item('chat-model-menu')
  const back=item('chat-model-drill-back'), list=item('chat-model-list-codex_app_server'), rows=list.getByRole('menuitemradio')
  const box=async locator=> {
    const {x,y,width,height}=await locator.boundingBox()
    return [x,y,x+width,y+height]
  }
  const inside=([l,t,r,b],[x,y,z,w])=>l>=x-0.5&&r<=z+0.5&&t>=y-0.5&&b<=w+0.5
  const visit=async app=>{
    await page.goto(url+'/preview-863'+(app?'?app=1':''),{waitUntil:'domcontentloaded'})
    await trigger.waitFor({timeout:60000})
    await page.evaluate(()=>document.fonts.ready)
  }
  await visit(false)
  for(const [width,height,app] of [[1440,900,false],[1024,768,false],[1440,900,true]]){
    const tag=app?'application':width
    const shot=state=>page.screenshot({path:dir+'/IMP-08-'+tag+'-'+state+'.png',animations:'disabled'})
    await page.setViewportSize({width,height})
    await visit(app)
    const panel=await box(page.locator('main'))
    const runs=await box(page.locator('[data-side=runs]'))
    const activity=await box(page.locator('[data-side=activity]'))
    assert.equal(runs[2],panel[0]);assert.equal(activity[0],panel[2])
    if(!app) {
      assert.equal(await item('existing-run-settings').getAttribute('data-state'),'stopped')
      assert.equal(await item('existing-run-subject-card').count(),1)
      assert.equal(await item('existing-run-save-bar').count(),0)
    }
    await trigger.click()
    await runtime.hover()
    assert.equal(await item('chat-model-submenu').count(),0)
    console.log(tag,'panels',runs,panel,activity,'runtime menu',await box(menu))
    assert(inside(await box(menu),panel))
    for (const runtime of await menu.getByRole('menuitem').all()) assert(inside(await box(runtime),panel))
    if(!app) await shot('runtimes')
    await runtime.click()
    await back.waitFor()
    assert.match(await back.innerText(),/Codex App Server/)
    assert.equal(await rows.count(),9)
    const bounds=await box(menu)
    const viewport=await box(list.locator('..'))
    console.log(tag,'model menu',bounds,'scroll viewport',viewport)
    assert(inside(bounds,panel));assert(inside(viewport,bounds))
    await shot('models')
    if(app) continue
    for(const row of await rows.all()) {
      await row.evaluate(el=>el.scrollIntoView({block:'nearest'}))
      const label=row.locator('[data-test="chat-model-option-label"]')
      const rowBox=await box(row)
      console.log(await label.innerText(),rowBox)
      assert(inside(rowBox,viewport))
      assert(inside(await box(label),rowBox))
      assert(await label.evaluate(el=>el.scrollWidth<=el.clientWidth))
      assert(await row.evaluate(el=>{ const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) }))
    }
    const offset=await list.evaluate(el=>el.parentElement.scrollTop)
    assert(offset>0)
    await shot('last')
    await rows.last().click()
    assert.equal(await menu.count(),0)
    await item('save-existing-model-config').waitFor()
    const title=await trigger.getAttribute('title')
    assert.equal(title,'GPT-5.1 Codex · Codex App Server')
    console.log(tag,'scrolled',offset,'selected',title,'Save visible')
    await shot('choice')
    await trigger.click()
    await runtime.click()
    await back.click()
    await runtime.waitFor()
    await page.keyboard.press('Escape')
    assert.equal(await menu.count(),0)
    assert.equal(await trigger.getAttribute('title'),title)
    await trigger.click()
    await runtime.click()
    await page.locator('main header').click()
    assert.equal(await menu.count(),0)
    assert.equal(await trigger.getAttribute('title'),title)
    await trigger.click()
    await runtime.focus()
    await page.keyboard.press('ArrowRight')
    await back.waitFor()
    await page.keyboard.press('ArrowLeft')
    assert(await runtime.evaluate(el=>el===document.activeElement))
    await page.keyboard.press('Escape')
    assert.equal(await trigger.getAttribute('title'),title)
    console.log(tag,'Back/Escape, outside click, ArrowRight/Left focus return: unchanged')
  }
  assert.deepEqual(errors,[])
  console.log('No browser errors')
} finally { await browser.close(); console.log('Browser closed') }
