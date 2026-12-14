#!/usr/bin/env node
// Opt-in, isolated real AGY Org first-turn regression for the mounted Solution Designer skill.
// Browser sends the first member turn; the owned backend/data/workspace are removed afterwards.
import fs from 'node:fs/promises';
import { createWriteStream, existsSync } from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, withNodeCredential } from '../fixtures/probe-node-access.mjs';
import { AGY_MODEL_CATALOG_QUERY, AGY_MODEL_CATALOG_VARIABLES, agyModelsOfCatalog, pickOfferedAgyModel } from '../../../../test-support/live-e2e/agy-live-model.mjs';
// The model: the shared live AGY model (test-support/live-e2e/agy-live-model.mjs: AGY_E2E_MODEL, default gemini-4-hydrogen-medium);
// the probe fails before any AGY turn when the installed agy does not offer it (autobyteus-706, 725 B3b).
import { historyEntriesOfFrames } from '../helpers/history-entries.mjs';

/** A member's stored history through its Team or Org (autobyteus-688 C-4, DEC-014): the read by its run and root; its rows. */
const memberHistory = async (base, kind, rootRunId, agentRunId) => ({ agentRunId, conversation: historyEntriesOfFrames((await gql(base,
  'query($a:String!,$k:String!,$r:String!){agentRunHistoryPage(agentRunId:$a,root:{kind:$k,runId:$r}){frames}}', { a: agentRunId, k: kind, r: rootRunId })).agentRunHistoryPage.frames) });

// Every node needs a credential (autobyteus-437): the probe's nodes start with its launch credential, and the probe's
// own calls and its desktop browser contexts carry it (fixtures/probe-node-access.mjs).
attachToProbeProcess();

if (process.env.RUN_AGY_E2E !== '1') throw new Error('Set RUN_AGY_E2E=1 for a real AGY provider turn.');
const here=path.dirname(fileURLToPath(import.meta.url)), webDir=path.resolve(here,'../../..'), rootDir=path.resolve(webDir,'..'), serverDir=path.join(rootDir,'autobyteus-server-ts');
const { chromium }=createRequire(path.join(webDir,'package.json'))('playwright-core');
const chrome=process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const packageRoot=process.env.AGY_E2E_AGENT_PACKAGE_ROOT||'/Users/normy/autobyteus_org/autobyteus-agents';
const teamRoot=path.join(packageRoot,'agent-teams/software-engineering-team');
const skillRoot=path.join(teamRoot,'agents/solution-designer/skills/solution-designer');
const outDir=path.resolve(process.env.AGY_E2E_OUTPUT_DIR||path.join(rootDir,'tickets/in-progress/antigravity-cli-runtime-redesign-20260924/api-e2e-round9-actual-solution-designer-org'));
const evidence={startedAt:new Date().toISOString(),commit:spawnSync('git',['rev-parse','HEAD'],{cwd:rootDir,encoding:'utf8'}).stdout.trim(),environment:{packageRoot},cases:{},failures:[],cleanup:{}};
const assert=(v,m)=>{if(!v)throw new Error(m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const port=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const n=s.address().port;s.close(()=>resolve(n))})});
const wait=async(label,fn,ms=120000)=>{let last;const until=Date.now()+ms;while(Date.now()<until){try{const v=await fn();if(v)return v}catch(e){last=e}await sleep(250)}throw new Error(`Timeout ${label}${last?`: ${last.message}`:''}`)};
const spawnOwned=(cmd,args,cwd,env,log)=>{const stream=createWriteStream(log,{flags:'w'});const c=spawn(cmd,args,{cwd,env,detached:true,stdio:['ignore','pipe','pipe']});c.stdout.pipe(stream);c.stderr.pipe(stream);c.once('close',()=>stream.end());return c};
const stopOwned=async c=>{if(!c)return null;if(c.exitCode===null&&c.signalCode===null){process.kill(-c.pid,'SIGTERM');await Promise.race([new Promise(r=>c.once('close',r)),sleep(10000)])}if(c.exitCode===null&&c.signalCode===null){process.kill(-c.pid,'SIGKILL');await Promise.race([new Promise(r=>c.once('close',r)),sleep(5000)])}assert(c.exitCode!==null||c.signalCode!==null,`Owned process ${c.pid} did not stop`);return {pid:c.pid,exitCode:c.exitCode,signalCode:c.signalCode}};
const run=(cmd,args,cwd,env,log)=>new Promise((resolve,reject)=>{const c=spawnOwned(cmd,args,cwd,env,log);c.once('close',code=>code===0?resolve():reject(new Error(`${cmd} exit ${code}; see ${log}`)))});
const gql=async(base,query,variables={})=>{const r=await fetch(`${base}/graphql`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query,variables}),signal:AbortSignal.timeout(30000)});const j=await r.json();if(!r.ok||j.errors?.length||!j.data)throw new Error(`GraphQL ${r.status}: ${JSON.stringify(j.errors||j)}`);return j.data};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const manifests=async root=>{const found=[];const visit=async dir=>{for(const d of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,d.name);if(d.isDirectory())await visit(p);else if(d.name==='manifest.json'&&path.basename(path.dirname(p))==='agy-project')found.push(p)}};await visit(root);return found};
let tmp,backend,frontend,browser,page;
try{
  assert(existsSync(chrome),`Chrome missing: ${chrome}`);assert(existsSync(path.join(serverDir,'dist/app.js')),'Build current backend first');
  assert(existsSync(path.join(skillRoot,'SKILL.md')),'Actual mounted Solution Designer skill missing');
  // The two principle documents live in the skill's references/ folder, as links into the Team's shared/ (725 D3, REQ-C6).
  const links={};for(const name of ['references/design-examples.md','references/design-principles.md']){const p=path.join(skillRoot,name);assert((await fs.lstat(p)).isSymbolicLink(),`${name} source is not a link`);const real=await fs.realpath(p);assert(real.startsWith(`${teamRoot}${path.sep}`),`${name} escapes owning Team`);links[name]={target:real,sha256:sha(await fs.readFile(p))}}
  await fs.mkdir(outDir,{recursive:true});tmp=await fs.mkdtemp(path.join(os.tmpdir(),'agy-r9-solution-org-'));const dataRoot=path.join(tmp,'server-data'),workspace=path.join(tmp,'workspace');await fs.mkdir(workspace,{recursive:true});
  const bp=await port(),fp=await port(),base=`http://127.0.0.1:${bp}`,front=`http://127.0.0.1:${fp}`;
  evidence.environment={...evidence.environment,dataRoot,workspace,backendUrl:base,frontendUrl:front,sourceLinks:links};
  // Bind the read-only mounted package in both owned backend processes, matching normal startup; never use the user's data root.
  const env={...process.env,APP_ENV:'development',AUTOBYTEUS_SERVER_HOST:base,AUTOBYTEUS_ALLOWED_ORIGINS:front,AUTOBYTEUS_AGENT_PACKAGE_ROOTS:packageRoot,DISABLE_HTTP_REQUEST_LOGS:'true'};
  // The server creates and migrates its own <data dir>/db/<APP_ENV>.db; the probe only makes the data folder and its .env
  // (as autobyteus-623 CR-003 did for the other probes; 725 B3b: these three still wrote .env into a missing folder).
  await fs.mkdir(dataRoot,{recursive:true});await fs.writeFile(path.join(dataRoot,'.env'),`APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${base}\n`);
  backend=spawnOwned(process.execPath,[path.join(serverDir,'dist/app.js'),'--host','127.0.0.1','--port',String(bp),'--data-dir',dataRoot],serverDir,withNodeCredential(env),path.join(outDir,'backend.log'));
  await wait('backend health',async()=>{assert(backend.exitCode===null&&backend.signalCode===null,'Backend exited');try{return(await fetch(`${base}/rest/health`,{signal:AbortSignal.timeout(2000)})).ok}catch{return false}},90000);
  const pkg=(await gql(base,'query{agentPackages{packageId path teamLocalAgentCount agentTeamCount}}')).agentPackages.find(x=>x.path===packageRoot);assert(pkg,'Mounted package unavailable');evidence.environment.package={packageId:pkg.packageId,teamLocalAgentCount:pkg.teamLocalAgentCount,agentTeamCount:pkg.agentTeamCount};
  const defs=(await gql(base,'query{agentTeamDefinitions{id name ownerPackageId nodes{memberName ref}}}')).agentTeamDefinitions;
  const picked=['Software Engineering Team','Product Team','STORM Team'].map(name=>{const t=defs.find(x=>x.name===name);assert(t,`Imported Team unavailable: ${name}`);return t});
  assert(picked.map(x=>x.nodes.length).join(',')==='6,2,6',`Expected 14 actual members, got ${picked.map(x=>x.nodes.length)}`);
  const member=picked[0].nodes.find(x=>x.memberName==='solution_designer');assert(member,'Actual Solution Designer member missing');
  const model=pickOfferedAgyModel(agyModelsOfCatalog(await gql(base,AGY_MODEL_CATALOG_QUERY,{...AGY_MODEL_CATALOG_VARIABLES})));evidence.environment.model=model;
  const stamp=randomUUID().slice(0,8),members=picked.map((t,i)=>({memberName:['software_engineering_team','product_design_prototyping_team','storm_team'][i],ref:t.id,refType:'AGENT_TEAM',refScope:'SHARED'}));
  const orgId=(await gql(base,'mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}',{input:{name:`agy-r9-actual-solution-org-${stamp}`,description:'Disposable real 14-agent package-org first-turn check',instructions:'This isolated Org is a runtime validation fixture; do not initiate work unless directly addressed.',members,handoffs:[]}})).createAgentOrgDefinition.id;
  const launched=(await gql(base,'mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}',{input:{agentOrgDefinitionId:orgId,rootConfiguration:{runtimeKind:'antigravity_cli',llmModelIdentifier:model,llmConfig:null,autoExecuteTools:true,workspaceRootPath:workspace},agentOverrides:[],teamOverrides:[]}})).createAgentOrgRun;
  assert(launched.success,`Org launch failed: ${launched.message}`);const runId=launched.agentOrgRunId;assert(runId,'Org run ID missing');
  const orgQuery='query($orgRunId:String!){getAgentOrgRunConfig(orgRunId:$orgRunId){isActive executionTree}}';const current=(await gql(base,orgQuery,{orgRunId:runId})).getAgentOrgRunConfig;assert(current.isActive,'Org is not active');const root=current.executionTree.rootOrg;assert(root.members.length===3&&root.members.every(x=>x.members)&&root.members.reduce((n,x)=>n+x.members.length,0)===14,'Actual 1-root/3-Team/14-Agent tree absent');const t=root.members.find(x=>x.address==='/software_engineering_team');assert(t,'Software Team address missing');const sd=t.members.find(x=>x.address==='/software_engineering_team/solution_designer');assert(sd?.agentRunId,'Exact Solution Designer run ID missing');evidence.cases.fullOrg={result:'Pass',orgDefinitionId:orgId,orgRunId:runId,treeShape:{root:1,teams:3,agents:14},memberAddress:sd.address,memberRunId:sd.agentRunId,definitionRef:member.ref};
  frontend=spawnOwned('corepack',['pnpm','dev','--host','127.0.0.1','--port',String(fp)],webDir,{...process.env,NODE_ENV:'development',NUXT_TEST:'true',BACKEND_NODE_BASE_URL:base},path.join(outDir,'frontend.log'));
  await wait('Nuxt ready',async()=>{assert(frontend.exitCode===null&&frontend.signalCode===null,'Nuxt exited');try{return(await fetch(`${front}/workspace`,{signal:AbortSignal.timeout(3000)})).ok}catch{return false}},90000);
  browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});page=await browser.newPage({viewport:{width:1440,height:1000}});await attachToBrowserContext(page.context());page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(e.message));evidence.environment.browserErrors=errors;
  await page.goto(`${front}/workspace?rootSubjectKind=agent_org&definitionId=${orgId}&orgRunId=${runId}&mode=active`,{waitUntil:'domcontentloaded'});
  const teamRow=page.locator('[data-test^="agent-org-team-row-"]').filter({hasText:'software engineering team'}).first();await teamRow.waitFor({timeout:60000});if(await teamRow.getAttribute('aria-expanded')!=='true')await teamRow.click();
  const memberRow=page.locator(`[data-test="agent-org-agent-row-${sd.agentRunId}"]`);await memberRow.waitFor();await memberRow.click();await wait('Solution Designer focused',async()=>await memberRow.getAttribute('aria-selected')==='true');
  const surface=page.locator('[data-testid="agent-workspace-surface"], [data-testid="team-workspace-surface"]').first();await surface.waitFor();const feed=surface.locator('[data-testid="agent-conversation-feed"]');const marker=`AGY-SOLUTION-SKILL-${stamp}`;const prompt=`This is a harmless isolated runtime check. Please reply with exactly ${marker} and do not call tools or begin a task.`;
  const input=surface.locator('textarea').last();await wait('composer ready',()=>input.isEnabled());await input.fill(prompt);await surface.getByRole('button',{name:'Send message'}).click();
  await wait('visible first AGY answer',async()=>((await feed.innerText()).split(marker).length-1)>=2,180000);const visible=await feed.innerText();assert(!visible.includes('Failed to prepare agent run'),'Preparation failed visibly');await wait('first AGY turn idle',async()=>await surface.getByText('Idle',{exact:true}).count()>0,120000);
  const settled=await wait('AGY provider bound',async()=>{const c=(await gql(base,orgQuery,{orgRunId:runId})).getAgentOrgRunConfig;const n=c.executionTree.rootOrg.members.find(x=>x.address==='/software_engineering_team')?.members.find(x=>x.address===sd.address);return n?.platformAgentRunId?{node:n,config:c}:null},30000);
  const projection=(await memberHistory(base,'agent_org',runId,sd.agentRunId));
  assert(projection.agentRunId===sd.agentRunId,'Member history read for another run');assert(JSON.stringify(projection.conversation).includes(marker),'Public conversation missing first answer marker');
  const paths=await manifests(path.join(dataRoot,'memory'));const manifestPath=await wait('run capsule manifest',async()=>{for(const p of paths){const m=JSON.parse(await fs.readFile(p,'utf8'));if(m.runId===sd.agentRunId)return p}return null},10000);const manifest=JSON.parse(await fs.readFile(manifestPath,'utf8'));assert(manifest.skills.some(x=>x.name==='solution-designer'),'Configured skill missing from AGY manifest');
  // AGY links each skill folder into the run capsule (e5edfafdfd; 725 D3, DEC-C6): no copy and no snapshot. The capsule's
  // skills/solution-designer is a directory link to the source skill folder; files read through it are the source's bytes.
  const skillRealPath=await fs.realpath(skillRoot);
  const linkedSkill=async label=>{const capsuleSkill=path.join(path.dirname(manifestPath),'.agents','skills','solution-designer');assert((await fs.lstat(capsuleSkill)).isSymbolicLink(),`${label}: capsule skills/solution-designer is not a link`);assert(await fs.realpath(capsuleSkill)===skillRealPath,`${label}: capsule skill link does not resolve to the source skill folder`);const files={};for(const [name,source] of Object.entries(links)){const hash=sha(await fs.readFile(path.join(capsuleSkill,name)));assert(hash===source.sha256,`${label}: ${name} read through the capsule link differs from source`);assert((await fs.lstat(path.join(skillRoot,name))).isSymbolicLink(),`${label}: ${name} source link mutated`);files[name]={sha256:hash}}return {capsuleLink:true,realPath:skillRealPath,files}};
  const linked=await linkedSkill('first turn');
  assert((await fs.readdir(workspace)).length===0,'Selected workspace was mutated by capsule materialization');
  await page.screenshot({path:path.join(outDir,'solution-designer-first-answer.png')});evidence.cases.firstTurn={result:'Pass',orgRunId:runId,memberAddress:sd.address,memberRunId:sd.agentRunId,providerRunId:settled.node.platformAgentRunId,visibleMarkerCount:visible.split(marker).length-1,publicProjectionExact:true,manifestSkillNames:manifest.skills.map(x=>x.name),linkedSkill:linked,workspaceUnchanged:true};
  // The approved restore contract keeps the provider binding; the capsule's skill link still resolves after restore (DEC-C6).
  evidence.cleanup.backendA=await stopOwned(backend);backend=null;
  assert(!(await fetch(`${base}/rest/health`,{signal:AbortSignal.timeout(1000)}).then(()=>true).catch(()=>false)),'Backend A still reachable after stop');
  backend=spawnOwned(process.execPath,[path.join(serverDir,'dist/app.js'),'--host','127.0.0.1','--port',String(bp),'--data-dir',dataRoot],serverDir,withNodeCredential(env),path.join(outDir,'backend-after-restart.log'));
  await wait('backend B health',async()=>{assert(backend.exitCode===null&&backend.signalCode===null,'Backend B exited');try{return(await fetch(`${base}/rest/health`,{signal:AbortSignal.timeout(2000)})).ok}catch{return false}},90000);
  assert(evidence.cleanup.backendA.pid!==backend.pid,'Backend restart reused OS PID');
  const restored=(await gql(base,orgQuery,{orgRunId:runId})).getAgentOrgRunConfig;const restoredNode=restored.executionTree.rootOrg.members.find(x=>x.address==='/software_engineering_team')?.members.find(x=>x.address===sd.address);
  assert(restoredNode?.agentRunId===sd.agentRunId&&restoredNode?.platformAgentRunId===settled.node.platformAgentRunId,'Org member/provider identity changed after process restart');
  await page.reload({waitUntil:'domcontentloaded'});
  const teamRowAfter=page.locator('[data-test^="agent-org-team-row-"]').filter({hasText:'software engineering team'}).first();await teamRowAfter.waitFor({timeout:60000});if(await teamRowAfter.getAttribute('aria-expanded')!=='true')await teamRowAfter.click();
  const memberRowAfter=page.locator(`[data-test="agent-org-agent-row-${sd.agentRunId}"]`);await memberRowAfter.waitFor();await memberRowAfter.click();await wait('restored Solution Designer focused',async()=>await memberRowAfter.getAttribute('aria-selected')==='true');
  const surfaceAfter=page.locator('[data-testid="agent-workspace-surface"], [data-testid="team-workspace-surface"]').first();await surfaceAfter.waitFor();const feedAfter=surfaceAfter.locator('[data-testid="agent-conversation-feed"]');
  const count=async token=>(await feedAfter.innerText()).split(token).length-1;
  await wait('old AGY answer visible after restart',async()=>await count(marker)>=2,60000);
  const nextMarker=`AGY-SOLUTION-RESTORED-${stamp}`;const nextInput=surfaceAfter.locator('textarea').last();await wait('restored composer ready',()=>nextInput.isEnabled());await nextInput.fill(`Continue this same isolated AGY conversation. Reply with exactly ${nextMarker} and do not call tools.`);await surfaceAfter.getByRole('button',{name:'Send message'}).click();
  await wait('new AGY answer visible after restart',async()=>await count(marker)>=2&&await count(nextMarker)>=2,180000);await wait('continued AGY turn idle',async()=>await surfaceAfter.getByText('Idle',{exact:true}).count()>0,120000);
  const continued=(await gql(base,orgQuery,{orgRunId:runId})).getAgentOrgRunConfig.executionTree.rootOrg.members.find(x=>x.address==='/software_engineering_team')?.members.find(x=>x.address===sd.address);
  assert(continued?.agentRunId===sd.agentRunId&&continued?.platformAgentRunId===settled.node.platformAgentRunId,'Provider binding changed after continuation');
  const continuedProjection=(await memberHistory(base,'agent_org',runId,sd.agentRunId));
  assert(continuedProjection.agentRunId===sd.agentRunId,'Continued member history read for another run');
  assert(JSON.stringify(continuedProjection.conversation).includes(marker)&&JSON.stringify(continuedProjection.conversation).includes(nextMarker),'Continued public projection missing old or new answer');
  const relinked=await linkedSkill('after restore');
  await page.screenshot({path:path.join(outDir,'solution-designer-after-restart.png')});evidence.cases.restore={result:'Pass',oldPid:evidence.cleanup.backendA.pid,newPid:backend.pid,memberRunId:sd.agentRunId,providerRunId:settled.node.platformAgentRunId,oldVisibleCount:await count(marker),newVisibleCount:await count(nextMarker),publicProjectionExact:true,sameLink:relinked.realPath===linked.realPath,linkedSkill:relinked};evidence.result='Pass';
}catch(e){evidence.result='Fail';evidence.failures.push({message:e.message,stack:e.stack});process.exitCode=1}
finally{if(page)await page.screenshot({path:path.join(outDir,'final-state.png')}).catch(()=>{});if(browser)await browser.close().catch(e=>evidence.failures.push({cleanup:e.message}));if(frontend)evidence.cleanup.frontend=await stopOwned(frontend).catch(e=>({error:e.message}));if(backend)evidence.cleanup.backend=await stopOwned(backend).catch(e=>({error:e.message}));if(tmp)await fs.rm(tmp,{recursive:true,force:true}).catch(e=>evidence.failures.push({cleanup:e.message}));evidence.endedAt=new Date().toISOString();await fs.mkdir(outDir,{recursive:true});await fs.writeFile(path.join(outDir,'evidence.json'),JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify({result:evidence.result,cases:evidence.cases,failures:evidence.failures},null,2))}
