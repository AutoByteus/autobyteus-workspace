// Temporary probe: copy into LR tests/e2e, run with lead-radar-suites.sh. No change to a user's Codex home.
import { it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { startEnvironment, runSearch, waitRunFreed, makeSyntheticKey } from "./support/harness.js";
import { scriptedModelIdentifier } from "./support/scripted-model.js";
import { answerFromCorpus } from "./support/tavily-stub.js";
import { loadBrowser } from "./support/studio-web.js";

it("API-10s: signed out of the runtime of the old search", async () => {
  const env = await startEnvironment();
  let browser;
  try {
    env.tavily.setBehavior(answerFromCorpus);
    const set = await env.configure([{key:"tavilyApiKey",action:"SET_SECRET",secret:makeSyntheticKey()}]);
    expect(set.status).toBe(200);
    const useSlot = async (runtimeKind: string, llmModelIdentifier: string) => {
      const result = await env.node.rest("PUT","/applications/"+encodeURIComponent(env.applicationId)+"/execution-resource-configurations/leadFinder",{
        executionResourceRef:{source:"bundle",kind:"AGENT",localId:"lead-radar"},
        launchOverride:{kind:"AGENT",runtimeKind,llmModelIdentifier,workspaceRootPath:env.workspace}
      });
      console.log("New searches use",runtimeKind,result.status);
      expect(result.status).toBe(200);
    };
    await useSlot("codex_app_server","gpt-6.1-terra");
    const {searchId,final}=await runSearch(env,"cal.com: small agencies that lose calls to double booking",600000);
    console.log("Search",final.status,final.leads?.length,"leads",final.failureMessage);
    expect(final.status).toBe("done");
    await waitRunFreed(env,searchId);
    await useSlot("autobyteus",scriptedModelIdentifier(env.model.origin));
    // Remove the link ONLY, not its target. The test owns this unique temp directory.
    const link=path.join(env.roots()[0],"codex-home","auth.json");
    expect(link.startsWith("/private/tmp/api789/lr/tmp/lead-radar-e2e-")).toBe(true);
    expect(fs.lstatSync(link).isSymbolicLink()).toBe(true);
    fs.unlinkSync(link);
    await env.restartNode("graceful");
    console.log("Test login removed, server restarted");
    const host="192.168.77.31";
    const origin="http://"+host+":"+new URL(env.node.baseUrl).port;
    expect((await env.node.rest("PUT","/remote-access/settings",{phoneAccessEnabled:true})).status).toBe(200);
    const pairing=await env.node.rest("POST","/remote-access/pairing-sessions",{connectionWay:"local_network",serverBaseUrl:origin,serverName:"API-10s",trustedPrivateHttpAcknowledged:true});
    expect(pairing.status).toBe(201);
    const {chromium,executablePath}=loadBrowser(process.env.AUTOBYTEUS_WEB_DIR!);
    browser=await chromium.launch({headless:true,executablePath,args:["--host-resolver-rules=MAP "+host+" 127.0.0.1"]});
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(60000);
    await page.goto(pairing.body.mobileUrl,{waitUntil:"domcontentloaded"});
    await page.getByTestId("mobile-pair-button").click();
    await page.getByTestId("mobile-run-list").waitFor();
    await page.getByTestId("mobile-applications-button").click();
    await page.getByTestId("mobile-application-row-"+env.applicationId).click();
    const app=page.frameLocator('iframe[src*="/application-pages/"]').first();
    await app.getByTestId("agent-chat-launcher").click();
    const message="Why did you pick the first lead?";
    await app.getByTestId("agent-chat-input").fill(message);
    await app.getByTestId("agent-chat-send").click();
    const alert=app.locator('[role="alert"]').last();
    await alert.waitFor();
    const line=await alert.innerText();
    console.log("Chat refusal:",line);
    await page.waitForTimeout(1000);
    await page.screenshot({path:path.join(process.env.LEAD_RADAR_E2E_SHOTS!,"API-10s-refusal.png")});
    expect(line).toMatch(/sign.?in|signed in|login|account/i);
    expect((await env.detail(searchId)).leads).toEqual(final.leads);
    console.log("No changes to leads");
  } finally { await browser?.close(); await env.cleanup(); }
},900000);
