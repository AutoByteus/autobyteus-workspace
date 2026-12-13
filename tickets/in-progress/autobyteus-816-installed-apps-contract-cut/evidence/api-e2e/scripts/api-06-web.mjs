// Dev proxy with owner credential as in the repository's existing browser journeys. Never a real user node.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
const { A, R, P }=process.env;
const { startStudioWeb, reserveLoopbackPort, loadBrowser }=await import(R+'/code/studio-web.js');
const webDir=A+'/autobyteus-web';
const { chromium }=loadBrowser(webDir);
const executablePath='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const { waitFor }=await import(R+'/code/harness.js');
export const phone=async (node,sourceKind='LISTING')=>{
  const {checkRefusedApplicationsOnPhone}=await import(webDir+'/tests/e2e/mobile-applications-816-cases.mjs');
  const facts=await checkRefusedApplicationsOnPhone({node,chromium,executablePath,outputDir:R,sourceKind});
  console.log('Production phone real packages',JSON.stringify(facts));
};
export const web=async (boot,mode)=>{
  const port=await reserveLoopbackPort();
  let web,browser,service,page,node;
  const file=mode==='file';
  const records=R+'/provider-'+Date.now()+'.jsonl';
  const stop=async()=>{await browser?.close();await web?.stop();service?.kill('SIGTERM');};
  try{
    const env={AUTOBYTEUS_ALLOWED_ORIGINS:'http://127.0.0.1:'+port};
    if(file){
      service=spawn(process.execPath,[P+'/tickets/done/autobyteus-application/probes/token-factory-stand-in.mjs','--records='+records],{stdio:['ignore','pipe','inherit']});
      const [msg]=await once(service.stdout,'data');
      env.PROOFLINE_STAND_IN_URL='http://127.0.0.1:'+JSON.parse(msg).listening+'/v1';
      env.NODE_OPTIONS='--import '+P+'/tickets/done/autobyteus-application/probes/redirect-preload.mjs --import '+process.env.E+'/scripts/api-08-sources.mjs';
    }
    node=await boot(env);
    web=await startStudioWeb(webDir,port,node.baseUrl,node.credential);
    browser=await chromium.launch({executablePath,headless:true});
    page=await browser.newPage({viewport:{width:1420,height:910},locale:'en-US'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(()=>{try{localStorage.setItem('autobyteus.localization.preference-mode','en')}catch{}});
    const to=async (id='')=>{
      await page.goto(web.url+'/applications'+(id?'/'+encodeURIComponent(id):''),{waitUntil:'domcontentloaded',timeout:120000});
      await page.getByTestId(id?'application-configuration-section':'applications-installed').waitFor({timeout:100000});
    };
    const screen=async name=>page.screenshot({path:R+'/'+name+'.png',fullPage:true});
    const refused=name=>page.getByTestId('application-unavailable-card').filter({has:page.getByRole('heading',{name,exact:true})});
    const check=async (name,version,expected)=>{
      const card=refused(name);
      await card.getByText(expected,{exact:true}).waitFor();
      const text=(await card.innerText()).replace(/\s+/g,' ');
      assert(text.includes('Needs an update.')&&text.includes(version));
      assert.equal(await card.getByRole('button',{name:'Open',exact:true}).count(),0);
      if(!expected.startsWith('Update to'))assert.equal(await card.getByTestId('application-unavailable-update').count(),0);
      console.log('Refused:',text);
    };
    const visual=async name=>{
      const style=await refused(name).evaluate(card=>{
        const tile=getComputedStyle(card.querySelector('.grayscale'));
        const root=getComputedStyle(card);
        const child=id=>getComputedStyle(card.querySelector('[data-testid="application-unavailable-'+id+'"]'));
        return {surface:root.backgroundColor,opacity:root.opacity,filter:root.filter,shadow:root.boxShadow,
          name:getComputedStyle(card.querySelector('h3')).color,version:child('version').color,reason:child('reason').color,
          tileOpacity:tile.opacity,tileFilter:tile.filter,button:child('update').backgroundColor,buttonOpacity:child('update').opacity};
      });
      console.log('DEC-008 computed styles',JSON.stringify(style));
      assert.equal(style.opacity,'1');assert.equal(style.filter,'none');assert.equal(style.buttonOpacity,'1');
      assert.equal(style.tileOpacity,'0.6');assert.equal(style.tileFilter,'grayscale(1)');
      assert.equal(style.name,style.version);assert.notEqual(style.name,style.reason);
      assert.notEqual(style.surface,'rgb(255, 255, 255)');assert.notEqual(style.button,style.surface);
    };
    const update=async (name,version)=>{
      const button=refused(name).getByTestId('application-unavailable-update');
      assert.equal((await button.innerText()).trim(),'Update to '+version);
      await button.click();
      const normal=page.getByTestId('application-card').filter({hasText:name});
      await normal.waitFor();
      await refused(name).waitFor({state:'detached'});
      console.log('One click restored',name,version);
      await screen('API-06-after-'+version);
    };
    const enter=async (id,setup=false)=>{
      await to(id);
      const button=page.getByTestId('application-page-enter');
      if(setup){
        await page.getByTestId('application-configuration-field-nebiusApiKey').waitFor();
        assert(await button.isDisabled());
        await screen('API-08-setup');
        const field=page.getByTestId('application-configuration-field-nebiusApiKey').locator('input[type="password"]');
        await field.fill('test-key-not-real');
        await page.getByTestId('application-configuration-field-model').locator('input').first().fill('stand-in/other-model');
        await page.getByTestId('application-configuration-save').click();
        await waitFor("saved key",async()=>await field.getAttribute("placeholder")==="Saved. Type to change it.",30000);assert.equal(await field.inputValue(),"");
        await waitFor('saved',async()=>await button.isEnabled(),30000);
        console.log('Setup disabled until configured; key Set; model changed');
      }
      await button.click();
      await page.getByTestId('application-full-mode').waitFor();
      return await waitFor('application frame',()=>page.frames().find(f=>f.url().includes('/application-pages/'+encodeURIComponent(id)+'/')),60000);
    };
    const debug=async()=>console.log('Visible words:',(await page.locator('body').innerText()).slice(-900).replaceAll('test-key-not-real','[dummy]'));
    return {page,stop,to,screen,check,visual,update,enter,debug,records};
  }catch(e){await stop();throw e;}
};
