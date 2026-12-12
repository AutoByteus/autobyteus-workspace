// API-08D, 2026-12-12 macOS arm64 Node 22.23.1. From fresh 2a4122c90c after API-06: node /path/to/this-probe.mjs (copy outside checkout).
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
const root = process.cwd();
const web = root + '/autobyteus-web';
const { chromium } = createRequire(web+'/package.json')('playwright-core');
const {storedWindowEntries} = await import(web+'/tests/e2e/history-entries.mjs');
const work = await fs.mkdtemp(path.join(path.dirname(fileURLToPath(import.meta.url)),'desktop-'));
console.log('owned outputs:',work);
const env = { HOME:work, TMPDIR:process.env.TMPDIR, PATH:work+':'+process.env.PATH, SHELL:'/bin/zsh', LANG:'en_US.UTF-8' };
for(const file of ['.zshrc','.bashrc']) await fs.writeFile(path.join(work,file),'export PATH="$HOME:$PATH"\n');
await fs.writeFile(path.join(work,'agy'),`#!/bin/sh
echo hit >> "${work}/fixture-check"
export AGY_FAKE_CASE=linked_skills
exec "${process.execPath}" "${root}/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs" "$@"
`, {mode:0o755});
const cli=async(...args)=>{
  const {stdout}=await promisify(execFile)('pnpm',['--silent','isolated-app',...args],{env,cwd:root,timeout:240000}).catch(error=>{
    if(error.stdout) console.error('isolated-app',JSON.parse(error.stdout)?.error?.code);
    throw error;
  });
  const data=JSON.parse(stdout);assert(data.ok);return data.result;
};
let app,browser,page;
try {
  app=await cli('start','--from-worktree');
  console.log('instance:',app.instanceId,app.controlPort,app.serverPort);
  assert(app.ownsDataRoot);
  assert(app.executablePath.startsWith(web+'/electron-dist/'));
  assert.equal(app.controlEndpoint,'http://127.0.0.1:'+app.controlPort);
  assert.equal(app.graphqlUrl,'http://127.0.0.1:'+app.serverPort+'/graphql');
  console.log('executable',app.executablePath);
  browser=await chromium.connectOverCDP(app.controlEndpoint);
  page=browser.contexts()[0].pages().find(p=>p.url().includes('/renderer/index.html'));
  assert(page?.url().startsWith('file:'));
  console.log('packaged renderer',browser.version());
  page.on('console',message=>{if(message.text().startsWith('[icons]')) console.log(message.text());});
  page.setDefaultTimeout(45000);
  const gql=async(query,variables={})=>{
    const response=await page.evaluate(async({url,query,variables})=>{
      const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query,variables})});
      if(!r.ok) return {errors:[{message:'status '+r.status}]};return r.json();
    },{url:app.graphqlUrl,query,variables});
    assert(!response.errors,JSON.stringify(response.errors));return response.data;
  };
  const runtime='antigravity_cli',model='gemini-3.8-flash-low';
  const policy={team:'/editors',member:'writer',runtime,model};
  await gql('mutation($i:CreateSkillInput!){createSkill(input:$i){name}}',{i:{name:'choose-editor',description:'Editor',content:'Editor policy: '+JSON.stringify(policy)}});
  const agent=async(name,extra={})=>(await gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',{i:{name,role:'assistant',description:name,instructions:'Follow the policy.',toolNames:[],...extra}})).createAgentDefinition.id;
  const planner=await agent('Copy Planner',{skillScope:'CONFIGURED',skillNames:['choose-editor'],toolNames:['list_available_agents','list_available_agent_runtimes']});
  const nodes=[];
  for(const name of ['lead','writer','review']) nodes.push({memberName:name,ref:await agent('Proof '+name),refScope:'SHARED'});
  await gql('mutation($i:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$i){id}}',{i:{name:'Editors',description:'Edit',instructions:'Review',coordinatorMemberName:'lead',nodes}});
  const workspaceRootPath=path.join(work,'workspace');await fs.mkdir(workspaceRootPath);
  const created=(await gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
    {i:{agentDefinitionId:planner,workspaceRootPath,autoExecuteTools:true,runtimeKind:runtime,llmModelIdentifier:model}})).createAgentRun;
  assert(created.success,created.message);
  const id=created.runId;
  const open=async()=>{
    await page.evaluate(id=>{ location.hash='/chat?id='+id; },id);
    await page.locator('[data-testid="agent-workspace-surface"]').waitFor();await page.waitForTimeout(1500);
  };
  await open();
  const box=page.locator('main textarea:visible').last();
  await box.click();await box.fill('Please assign the copy edit. [proof-778]');
  await fs.access(path.join(work,'fixture-check'));
  await page.waitForTimeout(300);await box.press('Enter');
  const list=page.locator('[data-test="delegated-launches"]');
  const icon=async name=>{
    const icons=JSON.parse(await fs.readFile(web+'/assets/icons/phone-icon-bundle.json','utf8'));
    const pathData=icons.find(x=>x.prefix==='heroicons').icons[name].body.match(/ d="([^"]+)"/)[1];
    await list.locator('button svg path[d="'+pathData+'"]').waitFor({state:'visible'});
    console.log('visible',name);
  };
  const check=async stage=>{
    await list.waitFor({timeout:75000});
    const rows=(await list.locator('li').allTextContents()).map(s=>s.replace(/\s+/g,' ').trim());
    console.log(stage,rows);
    assert.equal(rows.length,3);
    for(const name of ['lead','writer','review']) assert(rows.includes([name,'Antigravity CLI',model,name==='writer'?'Chosen by copy_planner':'Inherited from the run'].join(' · ')));
    await list.scrollIntoViewIfNeeded();await icon('chevron-up');
    await page.screenshot({path:path.join(work,stage+'.png')});
  };
  await check('live');
  let calls=[];
  for(let n=0;n<100;n++){
    calls=(await storedWindowEntries(gql,id)).filter(r=>r.kind==='tool_call');
    if(calls.at(-1)?.toolResult?.output?.delegated)break;
    await page.waitForTimeout(300);
  }
  assert.deepEqual(calls.map(r=>r.toolName),['list_available_agent_runtimes','list_available_agents','delegate_task']);
  console.log('stored',JSON.stringify(calls.at(-1).toolResult.output.launches));
  await list.getByRole('button').press('Space');
  await list.locator('li').first().waitFor({state:'hidden'});
  await icon('chevron-down');
  await page.reload();await open();await check('reopened');
} catch(e){
  if(page) {await page.screenshot({path:path.join(work,'error.png')}).catch(()=>{});await fs.writeFile(path.join(work,'body'),await page.locator('body').innerText().catch(()=>''));}
  console.error(e.message.slice(0,800));process.exitCode=1;
} finally {
  if(browser) await browser.close().catch(()=>{});
  if(app){
    const stop=await cli('stop',app.instanceId);
    console.log('stopped',stop.dataRootRemoved,stop.wasRunning);
    assert(!(await cli('list')).instances.some(e=>e.instanceId===app.instanceId));
  }
}
