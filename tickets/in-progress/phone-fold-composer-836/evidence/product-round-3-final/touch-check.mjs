import pw from '/tmp/sd836f/ref/node_modules/playwright-core/index.js';
const { chromium } = pw;
const b = await chromium.launch({ channel: 'chrome' });
const errs=[]; let bad=0; const ok=(l,c,x='')=>{ if(!c) bad++; console.log(c?'PASS':'FAIL', l, x); };
for (const [w,h,size] of [[412,915,'standard'],[412,915,'largest'],[360,780,'largest']]) {
  const ctx = await b.newContext({ viewport:{width:w,height:h}, screen:{width:w,height:h}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
  await ctx.addInitScript(s=>localStorage.setItem('autobyteus.phone.textSize',s), size);
  const p = await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto('http://127.0.0.1:3836/mobile',{waitUntil:'load'}); await p.waitForTimeout(6000);
  const row = p.getByText('Dispatch the approved desktop app Tasks').first();
  await row.waitFor({timeout:60000}); await row.tap(); await p.waitForTimeout(5000);
  const box=p.locator('[data-testid="agent-event-monitor-composer"]'), field=box.locator('textarea'), icon=p.locator('[data-testid="phone-folded-composer-open"]');
  const tag=`${w}-${size}`;
  const geo=()=>p.evaluate(()=>{const f=document.querySelector('.conv-feed');const rows=[...f.querySelectorAll('.conv-row')];const last=rows.at(-1).firstElementChild.getBoundingClientRect();const i=document.querySelector('[data-testid="phone-folded-composer-open"]')?.getBoundingClientRect();const r=f.getBoundingClientRect();return{gap:Math.round(f.scrollHeight-f.scrollTop-f.clientHeight),lastBottom:Math.round(last.bottom),feedBottom:Math.round(r.bottom),iconTop:i&&Math.round(i.top),iconW:i&&Math.round(i.width)}});
  const plain=()=>p.evaluate(()=>{const f=document.querySelector('.conv-feed').getBoundingClientRect();for(let y=f.top+30;y<f.bottom-120;y+=14){const e=document.elementFromPoint(f.left+f.width*.6,y);if(e&&!e.closest('a,button,input,textarea,label,img,video,[role],.cursor-pointer,[tabindex],[data-user-action-request]'))return[f.left+f.width*.6,y]}return null});
  const tap=async()=>{const q=await plain();await p.touchscreen.tap(...q);await p.waitForTimeout(600)};
  ok(tag+' opens with the box', await box.isVisible() && !(await icon.isVisible()));
  ok(tag+' form text unchanged', /Context Files \(0\)/.test(await box.innerText()));
  await tap(); ok(tag+' one tap folds', await icon.isVisible() && !(await box.isVisible()));
  await p.evaluate(()=>{const f=document.querySelector('.conv-feed');f.scrollTop=f.scrollHeight}); await p.waitForTimeout(300);
  let g=await geo(); ok(tag+' last message clear of icon', g.lastBottom<=g.iconTop, JSON.stringify(g)); await p.screenshot({path:`/tmp/sd836f/${tag}-folded.png`});
  await icon.tap(); await p.waitForTimeout(700); g=await geo();
  ok(tag+' icon brings the box back, focused, at the latest', await box.isVisible() && await p.evaluate(()=>document.activeElement.tagName)==='TEXTAREA' && g.gap<=2, JSON.stringify(g));
  for(let n=1;n<=4;n++){ await field.fill(Array(n).fill('line').join('\n')); await p.waitForTimeout(150); } g=await geo(); ok(tag+' box grown by typing: latest in view', g.gap<=2, JSON.stringify(g));
  await field.fill(''); await p.waitForTimeout(300);
  for(let k=0;k<1;k++){ const mic=box.locator('.composer-voice-action').first(); if(!(await mic.isVisible())){ console.log('no mic');break;} await mic.tap(); let worst=0; for(let i=0;i<8;i++){await p.waitForTimeout(150); g=await geo(); worst=Math.max(worst,g.gap);} g=await geo(); ok(`${tag} dictation ${k+1}: last message whole`, g.gap<=2, `gap ${g.gap}, worst on the way ${worst}`);
    if(k===0){ await tap(); ok(tag+' tap while recording folds nothing', await box.isVisible()); await p.screenshot({path:`/tmp/sd836f/${tag}-rec.png`}); }
    await mic.tap(); await p.waitForTimeout(4200); ok(`${tag} text arrived ${k+1}`, (await field.inputValue()).length>0); await field.fill(''); await p.waitForTimeout(300); }
  await field.fill('half a sentence'); await p.evaluate(()=>document.activeElement.blur()); await tap();
  ok(tag+' draft: dot', await p.locator('[data-testid="phone-folded-composer-waiting"]').isVisible());
  const r=await icon.boundingBox(); const x=r.x+r.width/2,y=r.y+r.height/2; await p.touchscreen.tap(x,y); await p.waitForTimeout(110); await p.touchscreen.tap(x,y); await p.waitForTimeout(800);
  ok(tag+' double tap sends nothing', await field.inputValue()==='half a sentence' && await box.isVisible());
  // reader further up keeps the place
  await p.evaluate(()=>{document.activeElement.blur();document.querySelector('.conv-feed').scrollTop=150}); await p.waitForTimeout(300); { const q=await plain(); console.log('  tap at', JSON.stringify(await p.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);const ch=[];for(let n=e;n&&!n.classList.contains('conv-feed');n=n.parentElement)ch.push(n.tagName+'.'+String(n.className.baseVal??n.className).slice(0,50)+(n.tagName==='SUMMARY'?'!':''));return {x,y,ch,sel:String(getSelection()),focus:document.activeElement.tagName}},q))); await p.screenshot({path:`/tmp/sd836f/${tag}-up.png`}); } await tap(); await p.screenshot({path:`/tmp/sd836f/${tag}-up2.png`}); console.log('  icon', await icon.isVisible()); const a=await p.evaluate(()=>document.querySelector('.conv-feed').scrollTop); if(await icon.isVisible()) await icon.tap(); await p.waitForTimeout(600); const c=await p.evaluate(()=>document.querySelector('.conv-feed').scrollTop);
  ok(tag+' reader further up keeps the place', Math.abs(a-150)<2 && Math.abs(c-150)<2, `${a} ${c}`);
  await ctx.close();
}
console.log('page errors',errs,'failed',bad); await b.close();
