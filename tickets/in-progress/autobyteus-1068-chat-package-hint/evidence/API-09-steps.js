// API-09 / 67c9123755 / 2027-01-01 Darwin arm64, Node 22 + Chrome / isolated probe steps
  const size=async(width,height)=>{await page.setViewportSize({width,height});await page.evaluate(()=>document.fonts.ready);await sleep(450)}
  const focused=target=>target.evaluate(el=>document.activeElement===el)
  const snap=async(name,px,lh,top)=>{
    const state=await by('chat-new').evaluate(root=>{
      const get=id=>document.querySelector('[data-test="'+id+'"]')
      const box=el=>{const {x,y,width,height,bottom}=el.getBoundingClientRect();return {x,y,width,height,bottom}}
      const hint=get('chat-package-hint'), [one,two]=hint.querySelectorAll('p')
      const link=get('chat-package-import')
      const style=getComputedStyle(one)
      const tools=get('start-surface-tools-toggle')?.getBoundingClientRect()
      const range=document.createRange()
      range.selectNodeContents(one)
      const fragments=Array.from(range.getClientRects()).map(r=>[r.left,r.right,r.top,r.bottom])
      const collision=!!tools&&fragments.some(([x,r,y,b])=>x<tools.right&&r>tools.left&&y<tools.bottom&&b>tools.top)
      return {collision,fragments,first:box(one),last:box(two),title:box(get('chat-new-target')),field:box(get('chat-message-input')),
        tools:get('start-surface-tools-toggle')?box(get('start-surface-tools-toggle')):null,
        colors:[style.color,...Array.from(hint.querySelectorAll('a'),e=>getComputedStyle(e).color)],
        weights:[style.fontWeight,...Array.from(hint.querySelectorAll('a'),e=>getComputedStyle(e).fontWeight)],
        px:parseFloat(style.fontSize),lh:parseFloat(style.lineHeight),align:style.textAlign,
        importRows:link.getClientRects().length,wrap:style.wordBreak,width:root.clientWidth,
        scroll:root.scrollHeight-root.clientHeight,overflow:root.scrollWidth-root.clientWidth}
    })
    record(name,state)
    assert(state.title.y-state.last.bottom>=32&&!state.collision,'overlap')
    assert(state.px===px&&state.lh===lh&&state.first.y===top,'font or position')
    assert(state.align==='center'&&state.wrap==='keep-all'&&state.importRows===1&&!state.overflow,'wrap')
    assert(state.colors.join(';')==='rgb(77, 77, 77);rgb(37, 99, 235);rgb(37, 99, 235)'&&state.weights.join()==='400,500,500','colors/weights')
    await shot(name)
    return state
  }
  for(const locale of ['zh-CN','en']){
    await page.evaluate(locale=>localStorage.setItem('autobyteus.localization.preference-mode',locale),locale)
    await route();await hint.waitFor();await field.waitFor()
    await waitFor('field focus',()=>focused(field))
    const text=await hint.locator('p').allTextContents()
    assert(text.join(' ')=== (locale==='en'?"You haven't imported the AutoByteus agent package yet. Import it in Settings to get ready‑made agents and agent teams.":"你还没有导入 AutoByteus 智能体包。 在设置中导入，即可获得现成的智能体和智能体团队。"),'copy: '+text)
    record(locale+' copy',text)
    await size(1440,900);await snap(locale,20,33,64)
    await size(390,780);await snap(locale+'-narrow',18,28,48)
    await size(1440,900)
    if(locale==='zh-CN'){
      await by('chat-package-import').click()
      await page.locator('[data-testid="agent-package-source-input"]:focus').waitFor()
      assert(await fill.inputValue()===PACKAGE_URL,'Chinese prefill')
      await shot('zh-settings')
    }
  }
  const repo=by('chat-package-github'),settings=by('chat-package-import')
  await repo.hover()
  assert(await repo.evaluate(e=>getComputedStyle(e).textDecorationLine==='underline'&&e.title===e.href&&e.querySelector('svg')?.getAttribute('aria-hidden')==='true'),'repo hover, tooltip, icon')
  await page.mouse.move(0,0)
  const upload=page.locator('[data-file-drop-target] button').first()
  assert(await focused(field),'field focus before keyboard check')
  for(const el of [upload,by('run-target-switcher-trigger'),settings,repo]){
    await page.keyboard.press('Shift+Tab')
    const active=await page.evaluate(()=>document.activeElement.getAttribute('data-test')||document.activeElement.getAttribute('aria-label'))
    record('reverse '+active, true)
    assert(await focused(el),'reverse order '+el+' observed '+active)
  }
  await page.keyboard.press('Tab')
  assert(await focused(settings)&&await settings.evaluate(e=>getComputedStyle(e).boxShadow!=='none'),'focus ring')
  await shot('focus')
  await page.keyboard.press('Tab'); assert(await focused(by('run-target-switcher-trigger')),'forward target')
  await page.keyboard.press('Tab'); assert(await focused(upload),'forward upload')
  await page.keyboard.press('Tab'); assert(await focused(field),'forward input')
  record('keyboard','textarea ↔ upload ↔ title ↔ Settings ↔ GitHub, visible ring on Settings')
  await context.route(PACKAGE_URL,r=>r.fulfill({contentType:'text/html',body:'Public package destination'}))
  const popup=page.waitForEvent('popup')
  await repo.click()
  const target=await popup
  await target.waitForURL(PACKAGE_URL);record('new tab',target.url());await target.close()
  assert((await graphql('{agentPackages{sourceKind}}')).agentPackages.length===1,'unexpected import')
  await size(1280,800)
  await by('start-surface-tools-toggle').click()
  await by('workspace-right-panel').waitFor();await sleep(600)
  await snap('tools',18,28,48)
  await by('right-side-panel-toggle').click()
  await by('start-surface-tools-toggle').waitFor()
  await size(1440,900)
  await by('run-target-switcher-trigger').click()
  await by('run-target-switcher-menu').getByText('Mail Desk',{exact:true}).first().click()
  await by('run-members-line').waitFor()
  await snap('team',20,33,64)
  await size(1100,560)
  await field.fill('Please sort the following messages.\n'.repeat(20))
  await waitFor('page scroll available',()=>by('chat-new').evaluate(e=>e.scrollHeight>e.clientHeight))
  await by('chat-new').evaluate(e=>e.scrollTop=0)
  await snap('long',18,30,28)
  await by('chat-new').evaluate(e=>e.scrollTop=e.scrollHeight)
  const row=await by('run-members-line').boundingBox()
  assert(row.y+row.height<=560,'members clipped')
  record('members reached',await by('run-members-line').innerText())
  await shot('scrolled')
  await size(1440,900)
  await route(); await hint.waitFor()
  await by('chat-model-trigger').click()
  await by('chat-runtime-autobyteus').last().click()
  await page.locator('[data-test^="chat-model-option-abp-native"]').first().click()
  await page.route('**/graphql',async r=>{
    if(r.request().postDataJSON()?.operationName==='PrepareAgentRun')await sleep(2500)
    await r.continue()
  })
  await field.fill('Say hello')
  await by('chat-primary-action').click()
  await by('chat-new-hint').waitFor()
  record('starting',await by('chat-new-hint').innerText())
  await snap('send',20,33,64)
  await page.waitForURL(u=>u.pathname==='/chat'&&u.searchParams.has('id'))
  await page.unroute('**/graphql')
  let failed=0
  await page.route('**/graphql',async r=>{
    if(r.request().postDataJSON()?.operationName==='GetAgentPackages'){
      failed++
      return r.fulfill({json:{errors:[{message:'Test package listing unavailable'}]}})
    }
    await r.continue()
  })
  await route()
  await waitFor('logged read failure',()=>evidence.browserErrors.some(x=>x.includes('Failed to read agent packages')))
  await field.fill('Draft without a list')
  assert(failed&&await hint.count()===0&&await field.inputValue()==='Draft without a list','read failure')
  record('unreadable',{failed,hints:await hint.count(),typed:await field.inputValue()})
  await shot('unreadable')
  evidence.browserErrors=evidence.browserErrors.filter(x=>!x.startsWith('console:')||!x.includes('Test package listing unavailable'))
