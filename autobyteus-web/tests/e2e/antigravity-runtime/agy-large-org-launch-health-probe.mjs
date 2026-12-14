#!/usr/bin/env node
// Opt-in, real Nuxt/GraphQL/SQLite/Chrome journey for SR-023. Owns and removes its isolated processes/data.
import fs from 'node:fs/promises';
import { createWriteStream, existsSync } from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { attachToBrowserContext, attachToProbeProcess, withNodeCredential } from '../fixtures/probe-node-access.mjs';
import { AGY_MODEL_CATALOG_QUERY, AGY_MODEL_CATALOG_VARIABLES, agyModelsOfCatalog, pickOfferedAgyModel } from '../../../../test-support/live-e2e/agy-live-model.mjs';
// The model: the shared live AGY model (test-support/live-e2e/agy-live-model.mjs: AGY_E2E_MODEL, default gemini-4-hydrogen-medium);
// the probe fails before any AGY turn when the installed agy does not offer it (autobyteus-706, 725 B3b).
// Every node needs a credential (autobyteus-437): the probe's nodes start with its launch credential, and the probe's
// own calls and its desktop browser contexts carry it (fixtures/probe-node-access.mjs).
attachToProbeProcess();

if (process.env.RUN_AGY_E2E !== '1') throw new Error('Set RUN_AGY_E2E=1 for the real AGY browser/backend probe.');
const here=path.dirname(fileURLToPath(import.meta.url)), webDir=path.resolve(here,'../../..'), rootDir=path.resolve(webDir,'..'), serverDir=path.join(rootDir,'autobyteus-server-ts');
const {chromium}=createRequire(path.join(webDir,'package.json'))('playwright-core');
const chrome=process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const realAgy=process.env.AGY_REAL_COMMAND||spawnSync('which',['agy'],{encoding:'utf8'}).stdout.trim();
const outDir=path.resolve(process.env.AGY_E2E_OUTPUT_DIR||path.join(rootDir,'tickets/in-progress/antigravity-cli-runtime-redesign-20260924/api-e2e-round7-large-org-browser'));
const evidence={startedAt:new Date().toISOString(),sourceCommit:spawnSync('git',['rev-parse','HEAD'],{cwd:rootDir,encoding:'utf8'}).stdout.trim(),environment:{},cases:{},failures:[],cleanup:{}};
const assert=(v,m)=>{if(!v)throw new Error(m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const port=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const n=s.address().port;s.close(()=>resolve(n))})});
const wait=async(label,fn,ms=90000)=>{let last;const until=Date.now()+ms;while(Date.now()<until){try{const v=await fn();if(v)return v}catch(e){last=e}await sleep(150)}throw new Error(`Timeout ${label}${last?`: ${last.message}`:''}`)};
const spawnOwned=(cmd,args,cwd,env,log)=>{const stream=createWriteStream(log,{flags:'w'});const child=spawn(cmd,args,{cwd,env,detached:true,stdio:['ignore','pipe','pipe']});child.stdout.pipe(stream);child.stderr.pipe(stream);child.once('close',()=>stream.end());return child};
const stopOwned=async c=>{if(!c)return;if(c.exitCode===null&&c.signalCode===null){process.kill(-c.pid,'SIGTERM');await Promise.race([new Promise(r=>c.once('close',r)),sleep(10000)])}if(c.exitCode===null&&c.signalCode===null){process.kill(-c.pid,'SIGKILL');await Promise.race([new Promise(r=>c.once('close',r)),sleep(5000)])}assert(c.exitCode!==null||c.signalCode!==null,`owned process ${c.pid} did not stop`);return {pid:c.pid,exitCode:c.exitCode,signalCode:c.signalCode}};
const run=(cmd,args,cwd,env,log)=>new Promise((resolve,reject)=>{const c=spawnOwned(cmd,args,cwd,env,log);c.once('close',code=>code===0?resolve():reject(new Error(`${cmd} exit ${code}; see ${log}`)))});
const gql=async(base,query,variables={})=>{const r=await fetch(`${base}/graphql`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query,variables}),signal:AbortSignal.timeout(30000)});const j=await r.json();if(!r.ok||j.errors?.length||!j.data)throw new Error(`GraphQL ${r.status}: ${JSON.stringify(j.errors||j)}`);return j.data};
const health=async base=>{const start=Date.now();const r=await fetch(`${base}/rest/health`,{signal:AbortSignal.timeout(3000)});assert(r.ok,`health ${r.status}`);return Date.now()-start};
let tmp,backend,frontend,browser,page;
try{
  assert(existsSync(chrome),`Chrome missing: ${chrome}`);assert(existsSync(realAgy),`Real AGY missing: ${realAgy}`);assert(existsSync(path.join(serverDir,'dist/app.js')),'Build current backend first');
  await fs.mkdir(outDir,{recursive:true});tmp=await fs.mkdtemp(path.join(os.tmpdir(),'agy-r7-large-org-'));
  const dataRoot=path.join(tmp,'server-data'),workspace=path.join(tmp,'selected-workspace');await fs.mkdir(workspace,{recursive:true});
  const wrapper=path.join(tmp,'agy-wrapper.mjs'),modeFile=path.join(tmp,'mode'),callsFile=path.join(tmp,'calls.jsonl');
  await fs.writeFile(modeFile,'normal');
  await fs.writeFile(wrapper,`#!/usr/bin/env node\nimport fs from 'node:fs';\nimport {spawn} from 'node:child_process';\nconst arg=process.argv[2],mode=fs.readFileSync(process.env.AGY_WRAPPER_MODE_FILE,'utf8').trim();\nfs.appendFileSync(process.env.AGY_WRAPPER_CALLS_FILE,JSON.stringify({at:Date.now(),arg,mode})+'\\n');\nif(arg==='models'&&mode==='timeout'){setInterval(()=>{},1000)}\nelse if(arg==='models'&&mode==='failed'){process.stderr.write('private-secret /private/token=do-not-leak');process.exitCode=8}\nelse if(arg==='models'&&mode==='missing'){process.stdout.write('unselected-valid-slug\\tOther Model\\n')}\nelse{const c=spawn(process.env.AGY_REAL_COMMAND,process.argv.slice(2),{stdio:['ignore','pipe','pipe']});let output='';c.stdout.on('data',b=>{if(arg==='models'&&mode==='slow')output+=b.toString();else process.stdout.write(b)});c.stderr.pipe(process.stderr);c.once('error',()=>{process.exitCode=9});c.once('close',code=>{if(arg==='models'&&mode==='slow')setTimeout(()=>{process.stdout.write(output);process.exitCode=code||0},2500);else process.exitCode=code||0})}\n`);
  await fs.chmod(wrapper,0o755);
  const bp=await port(),fp=await port(),base=`http://127.0.0.1:${bp}`,front=`http://127.0.0.1:${fp}`;
  evidence.environment={dataRoot,workspace,backendUrl:base,frontendUrl:front,wrapper,realAgy,chrome};
  const env={...process.env,APP_ENV:'development',AUTOBYTEUS_SERVER_HOST:base,AUTOBYTEUS_ALLOWED_ORIGINS:front,DISABLE_HTTP_REQUEST_LOGS:'true',ANTIGRAVITY_CLI_COMMAND:wrapper,AGY_REAL_COMMAND:realAgy,AGY_WRAPPER_MODE_FILE:modeFile,AGY_WRAPPER_CALLS_FILE:callsFile};
  // The server creates and migrates its own <data dir>/db/<APP_ENV>.db; the probe only makes the data folder and its .env
  // (as autobyteus-623 CR-003 did for the other probes; 725 B3b: these three still wrote .env into a missing folder).
  await fs.mkdir(dataRoot,{recursive:true});await fs.writeFile(path.join(dataRoot,'.env'),`APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${base}\n`);
  backend=spawnOwned(process.execPath,[path.join(serverDir,'dist/app.js'),'--host','127.0.0.1','--port',String(bp),'--data-dir',dataRoot],serverDir,withNodeCredential(env),path.join(outDir,'backend.log'));
  await wait('backend health',async()=>{assert(backend.exitCode===null&&backend.signalCode===null,'backend exited');try{return (await fetch(`${base}/rest/health`,{signal:AbortSignal.timeout(2000)})).ok}catch{return false}},90000);
  const model=pickOfferedAgyModel(agyModelsOfCatalog(await gql(base,AGY_MODEL_CATALOG_QUERY,{...AGY_MODEL_CATALOG_VARIABLES})));evidence.environment.model=model;
  const stamp=randomUUID().slice(0,8),instructions='You are a fixture; do not execute tools unless prompted.';const agents=[];
  for(let i=0;i<14;i++){const name=`agy-r7-agent-${String(i+1).padStart(2,'0')}-${stamp}`;agents.push((await gql(base,'mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}',{input:{name,role:'assistant',description:'SR-023 isolated 18-placement browser fixture',instructions,toolNames:[]}})).createAgentDefinition.id)}
  const teams=[];for(let t=0;t<3;t++){const nodes=agents.slice(2+t*4,6+t*4).map((ref,i)=>({memberName:`agent${String(3+t*4+i).padStart(2,'0')}`,ref,refScope:'SHARED'}));teams.push((await gql(base,'mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}',{input:{name:`agy-r7-team-${t+1}-${stamp}`,description:'SR-023 nested Team',instructions,coordinatorMemberName:nodes[0].memberName,nodes}})).createAgentTeamDefinition.id)}
  const members=[...agents.slice(0,2).map((ref,i)=>({memberName:`agent0${i+1}`,ref,refType:'AGENT',refScope:'SHARED'})),...teams.map((ref,i)=>({memberName:`team${i+1}`,ref,refType:'AGENT_TEAM',refScope:'SHARED'}))];
  const orgId=(await gql(base,'mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}',{input:{name:`agy-r7-large-org-${stamp}`,description:'SR-023 real 18-placement launch',instructions,members,handoffs:[],defaultLaunchConfig:{runtimeKind:'antigravity_cli',llmModelIdentifier:model,llmConfig:null}}})).createAgentOrgDefinition.id;evidence.environment.orgDefinitionId=orgId;
  frontend=spawnOwned('corepack',['pnpm','dev','--host','127.0.0.1','--port',String(fp)],webDir,{...process.env,NODE_ENV:'development',NUXT_TEST:'true',BACKEND_NODE_BASE_URL:base},path.join(outDir,'frontend.log'));
  await wait('Nuxt ready',async()=>{assert(frontend.exitCode===null&&frontend.signalCode===null,'frontend exited');try{return(await fetch(`${front}/workspace`,{signal:AbortSignal.timeout(3000)})).ok}catch{return false}},90000);
  browser=await chromium.launch({headless:true,executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage']});page=await browser.newPage({viewport:{width:1440,height:1000}});await attachToBrowserContext(page.context());page.setDefaultTimeout(20000);
  const browserErrors=[];page.on('pageerror',e=>browserErrors.push(e.message));evidence.environment.browserErrors=browserErrors;
  const route=`${front}/workspace?rootSubjectKind=agent_org&definitionId=${orgId}&mode=configuration`;
  // run-settings-ui-unification: the Org launch page (one settings card + Run); the workspace comes from the card's workspace menu.
  const consoleLines=[];page.on('console',m=>consoleLines.push(m.text()));
  const openConfig=async()=>{await page.goto(route,{waitUntil:'domcontentloaded'});await page.locator('[data-test="org-launch-page"]').waitFor({timeout:45000});const card=page.locator('[data-test="org-launch-card"]');await card.locator('[data-test="chat-workspace-trigger"]').click();await page.locator('[data-test="chat-workspace-open-folder"]').click();await page.locator('#chat-workspace-path').fill(workspace);await page.locator('[data-test="chat-workspace-folder-form"] button[type="submit"]').click();await wait('Run Org enabled',async()=>await page.locator('[data-test="org-launch-run"]').isEnabled(),180000)};
  await openConfig();
  const priorCalls=(await fs.readFile(callsFile,'utf8')).trim().split('\n').filter(Boolean).length;
  await fs.writeFile(modeFile,'slow');const started=Date.now();await page.locator('[data-test="org-launch-run"]').click();
  await wait('slow model discovery started',async()=>{const lines=(await fs.readFile(callsFile,'utf8')).trim().split('\n').filter(Boolean).slice(priorCalls).map(JSON.parse);return lines.some(x=>x.arg==='models'&&x.mode==='slow')},30000);
  const latencies=await Promise.all([health(base),health(base),health(base)]);assert(latencies.every(x=>x<1200),`health blocked during models: ${latencies}`);
  await wait('browser Org active route',()=>page.url().includes('mode=active')&&page.url().includes('orgRunId='),120000);
  const runId=new URL(page.url()).searchParams.get('orgRunId');assert(runId,'active route missing orgRunId');
  const orgRun=(await gql(base,'query($orgRunId:String!){getAgentOrgRunConfig(orgRunId:$orgRunId){isActive executionTree}}',{orgRunId:runId})).getAgentOrgRunConfig;
  assert(orgRun.isActive,'Org is not active');const root=orgRun.executionTree.rootOrg;assert(root&&root.members.length===5,'Org root missing 2 direct + 3 Teams');const direct=root.members.filter(x=>!Array.isArray(x.members)),nested=root.members.filter(x=>Array.isArray(x.members));evidence.environment.treeShapeObserved={rootMembers:root.members.map(x=>({address:x.address,kind:x.kind,memberCount:x.members?.length??null})),directCount:direct.length,nestedCount:nested.length};assert(direct.length===2&&nested.length===3&&nested.every(x=>x.members.length===4),'Org 18-placement shape incorrect');
  const addresses=[...direct.map(x=>x.address),...nested.flatMap(x=>[x.address,...x.members.map(y=>y.address)])];assert(new Set(addresses).size===17,'Non-root placement addresses not unique');assert([...direct,...nested.flatMap(x=>x.members)].every(x=>x.agentRunId),'Agent run IDs missing');
  const calls=(await fs.readFile(callsFile,'utf8')).trim().split('\n').filter(Boolean).slice(priorCalls).map(JSON.parse);const slowModels=calls.filter(x=>x.arg==='models'&&x.mode==='slow');assert(slowModels.length===1,`expected one request-local model discovery, saw ${slowModels.length}`);
  evidence.cases.largeOrg={result:'Pass',runId,elapsedMs:Date.now()-started,healthLatenciesMs:latencies,placementAddresses:['/',...addresses],slowModelsCalls:slowModels.length,active:orgRun.isActive,treeShape:{root:1,teams:nested.length,agents:direct.length+nested.reduce((n,x)=>n+x.members.length,0)}};
  await page.screenshot({path:path.join(outDir,'large-org-active.png')});
  // The page shows the spec copy; the server's validation message stays in the console (design: Org launch failure).
  const failCase=async(mode,expected,forbidden)=>{await fs.writeFile(modeFile,'normal');await openConfig();await fs.writeFile(modeFile,mode);const start=Date.now();const consoleStart=consoleLines.length;await page.locator('[data-test="org-launch-run"]').click();const alert=page.locator('[data-test="org-launch-status"][role="alert"]');await wait(`${mode} rendered alert`,async()=>await alert.count()>0,30000);const rendered=await alert.first().innerText();assert(rendered.includes("Couldn't start this Agent Org. Try again."),`${mode} wrong failure copy: ${rendered}`);assert(!forbidden.test(rendered)&&!rendered.includes('Invalid configuration'),`${mode} leaked the server diagnostic: ${rendered}`);const logged=await wait(`${mode} server diagnostic in console`,async()=>consoleLines.slice(consoleStart).find(l=>l.includes("Invalid configuration for '/':"))??null,30000);assert(logged.includes(expected),`${mode} wrong diagnostic: ${logged}`);await wait(`${mode} launching reset`,async()=>await page.locator('[data-test="org-launch-run"]').isEnabled()&&(await page.locator('[data-test="org-launch-run"]').getAttribute('aria-busy'))!=='true',30000);const result={result:'Pass',elapsedMs:Date.now()-start,rendered,loggedDiagnostic:logged};await page.screenshot({path:path.join(outDir,`${mode}-alert.png`)});return result};
  // A timed-out child must not block health, and its raw stderr/path must never reach GraphQL/UI.
  await fs.writeFile(modeFile,'normal');await openConfig();await fs.writeFile(modeFile,'timeout');const timeoutStart=Date.now();await page.locator('[data-test="org-launch-run"]').click();await wait('timeout models started',async()=>{const lines=(await fs.readFile(callsFile,'utf8')).trim().split('\n').filter(Boolean).map(JSON.parse);return lines.some(x=>x.arg==='models'&&x.mode==='timeout'&&x.at>=timeoutStart)},30000);const timeoutHealth=await Promise.all([health(base),health(base),health(base)]);assert(timeoutHealth.every(x=>x<1200),`health blocked during timeout: ${timeoutHealth}`);const timeoutConsoleStart=consoleLines.length;const timeoutAlert=page.locator('[data-test="org-launch-status"][role="alert"]');await wait('timeout alert',async()=>await timeoutAlert.count()>0,25000);const timeoutText=await timeoutAlert.first().innerText();assert(timeoutText.includes("Couldn't start this Agent Org. Try again."),timeoutText);const timeoutLogged=await wait('timeout diagnostic in console',async()=>consoleLines.slice(timeoutConsoleStart).find(l=>l.includes("Invalid configuration for '/':"))??null,25000);assert(timeoutLogged.includes("Invalid configuration for '/': Antigravity model discovery timed out"),timeoutLogged);assert(!/private|secret|token=|agy-wrapper|selected model is unavailable/i.test(timeoutText),`unsafe timeout alert: ${timeoutText}`);await wait('timeout launching reset',async()=>await page.locator('[data-test="org-launch-run"]').isEnabled()&&(await page.locator('[data-test="org-launch-run"]').getAttribute('aria-busy'))!=='true',20000);evidence.cases.timeout={result:'Pass',elapsedMs:Date.now()-timeoutStart,healthLatenciesMs:timeoutHealth,rendered:timeoutText,loggedDiagnostic:timeoutLogged};await page.screenshot({path:path.join(outDir,'timeout-alert.png')});
  evidence.cases.failed=await failCase('failed','Antigravity model discovery failed',/private|secret|token=|agy-wrapper|selected model is unavailable/i);
  evidence.cases.missing=await failCase('missing','The selected model is unavailable',/Antigravity model discovery|private|secret|token=|agy-wrapper/i);
  // A fresh backend process must read the same configured identities from the isolated store.
  const beforeRestart=JSON.stringify(root);
  evidence.cleanup.backendA=await stopOwned(backend);backend=null;
  backend=spawnOwned(process.execPath,[path.join(serverDir,'dist/app.js'),'--host','127.0.0.1','--port',String(bp),'--data-dir',dataRoot],serverDir,withNodeCredential(env),path.join(outDir,'backend-after-restart.log'));
  await wait('restarted backend health',async()=>{assert(backend.exitCode===null&&backend.signalCode===null,'restarted backend exited');try{return (await fetch(`${base}/rest/health`,{signal:AbortSignal.timeout(2000)})).ok}catch{return false}},90000);
  const persisted=(await gql(base,'query($orgRunId:String!){getAgentOrgRunConfig(orgRunId:$orgRunId){isActive executionTree}}',{orgRunId:runId})).getAgentOrgRunConfig;
  assert(JSON.stringify(persisted.executionTree.rootOrg)===beforeRestart,'18-placement Org tree/identities changed across backend restart');
  evidence.cases.persistedTree={result:'Pass',oldBackendPid:evidence.cleanup.backendA.pid,newBackendPid:backend.pid,sameRunId:runId,placementCount:18,exactTreeAndIdentityStable:true};
  evidence.result='Pass';
}catch(e){evidence.result='Fail';evidence.failures.push({message:e.message,stack:e.stack});process.exitCode=1}
finally{if(page)await page.screenshot({path:path.join(outDir,'final-state.png')}).catch(()=>{});if(browser)await browser.close().catch(e=>evidence.failures.push({cleanup:e.message}));if(frontend)evidence.cleanup.frontend=await stopOwned(frontend).catch(e=>({error:e.message}));if(backend)evidence.cleanup.backend=await stopOwned(backend).catch(e=>({error:e.message}));if(tmp)await fs.rm(tmp,{recursive:true,force:true}).catch(e=>evidence.failures.push({cleanup:e.message}));evidence.endedAt=new Date().toISOString();await fs.mkdir(outDir,{recursive:true});await fs.writeFile(path.join(outDir,'evidence.json'),JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify({result:evidence.result,cases:evidence.cases,failures:evidence.failures},null,2))}
