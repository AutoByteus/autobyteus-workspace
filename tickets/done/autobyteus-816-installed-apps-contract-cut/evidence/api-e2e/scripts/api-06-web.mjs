// Dev proxy with owner credential as in the repository's existing browser journeys. Never a real user node.
import assert from 'node:assert/strict';
import { cards } from './api-06-cards.mjs';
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
    const paired = mode==='paired';
    web=await startStudioWeb(webDir,port,node.baseUrl,paired?'':node.credential);
    browser=await chromium.launch({executablePath,headless:true,args:file?['--window-size=1420,910']:[]});
    page=await browser.newPage({viewport:file?null:{width:1420,height:910},locale:'en-US'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(()=>{try{localStorage.setItem('autobyteus.localization.preference-mode','en')}catch{}});
    if(paired){
      await node.rest('PUT','/remote-access/settings',{phoneAccessEnabled:true});
      const p=await node.rest('POST','/remote-access/pairing-sessions',{connectionWay:'tailscale',serverBaseUrl:'https://desktop.tailnet.ts.net/mobile',serverName:'Test Node'});
      const exchange=await node.rest('POST','/remote-access/pairing-exchanges',{pairingCode:p.body.payload.pairingCode,serverBaseUrl:p.body.mobileUrl.split('?')[0],deviceName:'Test browser'});
      assert(exchange.body.credential);
      await page.setExtraHTTPHeaders({authorization:'Bearer '+exchange.body.credential});
    }
    const remote=async()=>{
      // Emulate just the window binding at the renderer's preload boundary; no simulated route, stores or GraphQL.
      await page.addInitScript(()=>{
        if(window!==window.top)return;
        window.electronAPI={
          getWindowContext:async()=>({windowId:2,entryId:'remote-test'}),
          getNodeRegistrySnapshot:async()=>({version:1,nodes:['embedded-local','remote-test'].map((id,i)=>({
            id,name:'Test '+i,nodeType:i?'remote':'embedded',baseUrl:location.origin,
            createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),
          }))}),
          checkServerHealth:async()=>(await fetch('/rest/health')).ok,
        };
      });
    };
    const to=async (id='')=>{
      await page.goto(web.url+'/applications'+(id?'/'+encodeURIComponent(id):''),{waitUntil:'domcontentloaded',timeout:120000});
      await page.getByTestId(id?'application-configuration-section':'applications-installed').waitFor({timeout:100000});
    };
    const screen=async name=>page.screenshot({path:R+'/'+name+'.png',fullPage:false,animations:'disabled'});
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
    return {page,stop,to,screen,...cards(page,screen),remote,enter,debug,records};
  }catch(e){await stop();throw e;}
};
