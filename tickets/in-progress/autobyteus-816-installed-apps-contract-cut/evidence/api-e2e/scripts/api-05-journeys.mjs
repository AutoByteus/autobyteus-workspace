// autobyteus-816 API-05/06/07/08. Run via api-05-run.sh in an isolated HOME, one journey at a time.
import fs from 'node:fs';
import { older, damaged } from './api-06-cards.mjs';
import assert from 'node:assert/strict';
import https from 'node:https';
import { execFileSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { isDeepStrictEqual } from 'node:util';
const { A, R, E } = process.env;
assert.equal(fs.realpathSync(process.cwd()), R);
const mode = process.argv[2];
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const write = (p, obj) => fs.writeFileSync(p, JSON.stringify(obj), { mode: 0o600 });
const hash = data => createHash('sha256').update(data).digest('hex');
const digest = data => hash(JSON.stringify(data));
const { startStudioNode } = await import(R + '/code/studio-node.js');
const { startScriptedModel, scriptedModelIdentifier } = await import(R + '/code/scripted-model.js');
const { startTavilyStub, answerFromCorpus } = await import(R + '/code/tavily-stub.js');
const { ALL_POSTS, POSTS, quoteOf } = await import(R + '/code/corpus.js');
const { findFiles, PROFILE, SLOT_KEY, playSteps, callTool, closing, waitFor, appRows } = await import(R + '/code/harness.js');
const LR = 'autobyteus/lead-radar', PF = 'autobyteus/proofline';
const TEST = 'test-key-not-real';
const dataDir = R + '/node-data', snapshot = R + '/stopped-beta6';
const tls = fs.mkdtempSync(R + '/tls-');
execFileSync('openssl', ['req','-x509','-newkey','ec','-pkeyopt','ec_paramgen_curve:prime256v1','-nodes','-days','2','-keyout',tls+'/key','-out',tls+'/cert','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1'], { stdio:'ignore' });
const keys = generateKeyPairSync('ed25519'), files = new Map();
const publisher = https.createServer({key:fs.readFileSync(tls+'/key'),cert:fs.readFileSync(tls+'/cert')},(req,res)=>{
  const body = files.get(req.url);
  if (!body) return res.writeHead(404).end();
  res.writeHead(200, {'content-length':body.length}).end(body);
});
await new Promise(resolve=>publisher.listen(0,'127.0.0.1',resolve));
const origin = 'https://127.0.0.1:' + publisher.address().port;
const offer = (lr,pf,alter = entries=>entries) => {
  const applications = [[LR,'Lead Radar',lr],[PF,'Proofline',pf]].map(([id,name,version])=>{
    const file = '/' + id.split('/')[1] + '-' + version + '.tar.gz';
    const bytes = fs.readFileSync(R+'/files'+file);
    files.set(file,bytes);
    const requires = {manifestVersion:'5',frontendSdkContractVersion:['1.1.0','0.2.2'].includes(version)?'6':'7',backendDefinitionContractVersion:'7'};
    return { id,name,description:name+' test',publisher:'AutoByteus',version,requires,packageUrl:origin+file,sha256:hash(bytes),
      icon:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' };
  });
  const list=Buffer.from(JSON.stringify({applications:alter(applications)}));
  files.set('/applications-listing.json',list);
  files.set('/applications-listing.json.sig',Buffer.from(sign(null,list,keys.privateKey).toString('base64')));
  console.log('Test signed listing',lr,pf);
};
const model = await startScriptedModel(()=>({kind:'text',text:'Done.'}));
fs.writeFileSync('port',new URL(model.origin).port);
const tavily = await startTavilyStub(ALL_POSTS);
tavily.setBehavior(answerFromCorpus);
const codexHome = R + '/codex';
// The old package declares Codex by default. Synthetic readiness only; every run uses the loopback LM Studio slot.
write(codexHome+'/auth.json',{auth_mode:'apikey',OPENAI_API_KEY:TEST,tokens:null,last_refresh:null});
let node, browserKit;
const boot = async (version,extra={})=>{
  const serverDir=version==='ticket'? A+'/autobyteus-server-ts':R+'/b'+version+'/AutoByteus.app/Contents/Resources/server';
  console.log('Start',version,mode);
  node=await startStudioNode({serverDir,dataDir,codexHome,modelOrigin:model.origin,tavilyUrl:tavily.url,
    environment:{AUTOBYTEUS_APPLICATIONS_LISTING_URL:origin+'/applications-listing.json',
      AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY:keys.publicKey.export({type:'spki',format:'pem'}).toString(),
      NODE_EXTRA_CA_CERTS:tls+'/cert',...extra}});
  node.port=Number(new URL(node.baseUrl).port);
};
const gql=async(query,variables={})=>{
  const result=await node.graphql(query,variables);
  if(result.errors?.length) throw Error(result.errors.map(e=>e.message).join('; '));
  return result.data;
};
const view=async()=> (await gql('{ applicationListing(refresh:true){status items{listingId installedVersion version installedPackageId updateAvailable}}}')).applicationListing;
const apps=async()=>Object.fromEntries((await gql('{listApplications{id localApplicationId}}')).listApplications.map(a=>[a.localApplicationId,a.id]));
const call=async(method,route,body)=>{
  const result=await node.rest(method,route,body);
  if(result.status!==200)throw Error(method+' '+route+' '+result.status+' '+(result.body?.message??result.body?.code??''));
  return result.body;
};
const config=id=>'/applications/'+encodeURIComponent(id)+'/configuration';
const query=async(id,name,input={})=>{
  const r=await node.query(id,name,input);
  if(r.status!==200)throw Error(name+' '+r.status+' '+(r.body?.message??r.body?.code??''));
  return r.body.result??r.body;
};
const search=async(id,i)=>{
  const q='scheduling tool double booking';
  const leads=[POSTS.redditAsk,POSTS.redditPain,POSTS.hnAsk].map((p,j)=>({url:p.url,platform:p.url.includes('reddit')?'reddit':'hackernews',title:p.title,quote:quoteOf(p,0,10),reason:'Reason '+(9-j),score:9-j,kind:'asking'}));
  model.setScript(playSteps([
    ()=>callTool('submit_profile',PROFILE),
    ()=>callTool('search_tavily',{query:q,scope:'posts'}),
    ()=>callTool('submit_leads',{queriesRun:[q],leads}),
    ()=>callTool('submit_drafts',{drafts:leads.map((l,j)=>({leadUrl:l.url,text:`Reply ${i}.${j}. disclosure: I'm Ryan and I work on Cal.com`}))}),
    ()=>closing,
  ]));
  const reply=await node.command(id,'startSearch',{target:'cal.com'});
  assert.equal(reply.status,200,reply.body.message??reply.body.code??'startSearch');
  const {searchId}=reply.body.result??reply.body;
  const detail=await waitFor('finish search',async()=>{
    const d=await query(id,'getSearch',{searchId});return d.status==='running'?null:d;
  },180000);
  assert.equal(detail.status,'done','search status: '+detail.status);
  await waitFor('binding ended',()=>findFiles(dataDir,f=>f.endsWith('lead-radar/db/platform.sqlite')).some(file=>appRows(file,'SELECT status FROM __autobyteus_run_bindings WHERE launch_request_id = ?',searchId)[0]?.status==='TERMINATED'),60000);
  console.log('Search',i,detail.status,detail.leads.length,'leads');
};
const populate=async(lr,pf,count)=>{
  const secret=key=>({key,action:'SET_SECRET',secret:TEST});
  const value=(key,value)=>({key,action:'SET_VALUE',value});
  await call('PUT',config(lr),{changes:[secret('tavilyApiKey'),value('disclosureName','Ryan'),value('maxLeads',8)]});
  if(pf)await call('PUT',config(pf),{changes:[secret('nebiusApiKey'),secret('ncbiApiKey'),value('model','stand-in/other-model')]});
  await gql('mutation{ reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}');
  await call('PUT','/applications/'+encodeURIComponent(lr)+'/execution-resource-configurations/'+SLOT_KEY,{
    executionResourceRef:{source:'bundle',kind:'AGENT',localId:'lead-radar'},
    launchOverride:{kind:'AGENT',runtimeKind:'autobyteus',llmModelIdentifier:scriptedModelIdentifier(model.origin),workspaceRootPath:R+'/workspace'}});
  for(let i=1;i<=count;i++)await search(lr,i);
  assert(tavily.calls.length>=count&&tavily.calls.every(c=>c.authorization==='Bearer '+TEST));
};
const seed=async()=>{
  assert(!fs.existsSync(snapshot),'refuse to overwrite snapshot');
  offer('1.1.0','0.2.2');
  await boot(6);
  assert.equal((await view()).items.length,2);
  for(const id of [LR,PF]) await gql('mutation($id:String!){installListedApplication(listingId:$id){status}}',{id});
  const ids=await apps(), lr=ids['lead-radar'],pf=ids.proofline;
  console.log('Installed',ids);assert(lr&&pf);
  await populate(lr,pf,3);
  write('before.json',await capture());
  await node.stop();node=null;
  fs.cpSync(dataDir,snapshot,{recursive:true});
  console.log('Stopped snapshot saved');
};
const vault=()=>{
  const db=new DatabaseSync(dataDir+'/db/test.db',{readOnly:true});
  try {
    const rows=db.prepare("SELECT * FROM secret_entries WHERE secret_id LIKE 'app-config.%' ORDER BY secret_id").all();
    assert(rows.every(r=>r.ciphertext.length>0&&r.authentication_tag.length>0));
    return {count:rows.length,encrypted:digest(rows)};
  }finally{db.close();}
};
const settings=async id=>Object.fromEntries((await call('GET',config(id))).fields.map(f=>[f.field.key,f.state]));
const readHistory=async lr=>{
  const readSearches=await query(lr,'listSearches'),details=[];
  for(const s of readSearches){
    const d=await query(lr,'getSearch',{searchId:s.searchId});
    details.push({searchId:s.searchId,target:d.request??d.target,status:d.status,leads:d.leads});
  }
  const totals={searches:details.length,leads:details.flatMap(d=>d.leads).length,drafts:details.flatMap(d=>d.leads).filter(l=>l.draft?.text).length};
  const prefs=await query(lr,'getSettings');
  return {totals,details,prefs};
};
const capture=async()=>{
  const ids=await apps(),lr=ids['lead-radar'],pf=ids.proofline;
  const {totals,details,prefs}=await readHistory(lr);
  const records=read(dataDir+'/application-packages/registry.json').filter(r=>r.sourceKind==='LISTING').map(r=>[r.listingId,r.version]);
  const folders=fs.readdirSync(dataDir+'/applications',{withFileTypes:true}).filter(e=>e.isDirectory()&&e.name!=='_global').map(e=>e.name).sort();
  assert.deepEqual(folders,['lead-radar','proofline']); const data={ids,totals,details,prefs,config:await settings(lr),proof:pf?await settings(pf):null,vault:vault(),records,folders};
  console.log('Data',JSON.stringify({totals,records,folders,secretEntries:data.vault.count,configured:prefs.tavilyKey,model:data.proof?.model.value,detailsDigest:digest(details)}));
  assert.deepEqual(totals,{searches:3,leads:9,drafts:9});
  assert.equal(prefs.tavilyKey,'set');
  assert.equal(data.config.maxLeads.value,8);
  assert.equal(data.config.disclosureName.value,'Ryan');
  assert.equal(data.vault.count,3);
  assert.equal(records.length,2);
  assert.equal(records.filter(([id])=>id===LR).length,1);
  assert.equal(records.filter(([id])=>id===PF).length,1);
  return data;
};
const before=mode==='seed'?null:read('before.json');
const restore=()=>{
  // The registry contains absolute paths. Restore the stopped snapshot at exactly the same private path, never edit it.
  assert(fs.existsSync(snapshot+'/application-packages/registry.json'));
  assert.equal(fs.realpathSync(R),R);
  if(fs.existsSync(dataDir))fs.renameSync(dataDir,R+'/retired-'+Date.now());
  fs.cpSync(snapshot,dataDir,{recursive:true});
};
const unavailable=async()=>{
  const data=await gql('{listUnavailableApplications{applicationId packageId name installedVersion sourceKind listingId removable refusal detail}}');
  const rows=data.listUnavailableApplications;
  for(const [id,version] of before.records){
    const row=rows.find(r=>r.listingId===id);
    assert.equal(row?.applicationId,before.ids[id.split('/')[1]]);
    assert.equal(row.installedVersion,version);
    assert.equal(row.packageId,'application-listing:'+id);
    assert(row.removable&&row.detail);
    assert.equal(row.refusal,'MADE_FOR_OLDER_AUTOBYTEUS');
    console.log('Owner row',row.name,row.sourceKind,row.installedVersion,row.refusal,'detail present');
  }
};
  const equalOld=(old,updated,where)=>{
    if(Array.isArray(old))assert.equal(old.length,updated.length,where);
    if(old&&typeof old==='object'){
      for(const [key,value] of Object.entries(old))equalOld(value,updated[key],where+'.'+key);
    }else assert.equal(updated,old,where);
  };
const compare=async(proof=false)=>{
  const now=await capture();
  for(const k of ['totals','prefs','config','folders','vault'])assert(isDeepStrictEqual(now[k],before[k]),k+' changed');
  assert.equal(now.ids['lead-radar'],before.ids['lead-radar']);
  assert.equal(now.records.find(([id])=>id===LR)[1],'1.2.0');
  // 1.2.0 adds fields. Compare every preexisting field, including draft text, decision, IDs and lead order.
  equalOld(before.details,now.details,'searches');
  if(proof){
    assert.equal(now.ids.proofline,before.ids.proofline);
    assert.equal(now.records.find(([id])=>id===PF)[1],'0.3.0');
    assert.deepEqual(now.proof,before.proof);
  }
  console.log('Matched all prior search, lead and draft fields, settings, app ID, vault ciphertext and folders; Proofline compared:',proof);
};
const manual=async version=>{
  restore();offer('1.2.0','0.2.2');await boot(version);
  assert.deepEqual(await apps(),{});
  if(version==='ticket')await unavailable();
  const query='mutation RestoreLeadRadar($listingId: String!) { updateListedApplication(listingId: $listingId) { status items { listingId installedVersion updateAvailable } } }';
  const variables={listingId:LR};
  console.log('Owner POST /graphql',JSON.stringify({query,variables}));
  const updated=(await gql(query,variables)).updateListedApplication;
  console.log('Owner response',JSON.stringify(updated));
  assert.equal(updated.items.find(item=>item.listingId===LR)?.installedVersion,'1.2.0');
  await compare();
};
const desktop=async()=>{
  const {web,phone}=await import('./api-06-web.mjs');
  restore();
  offer('1.2.0','0.2.2');
  if(mode==='phone'){
    await boot('ticket');await unavailable();
    const listing=await view();
    assert.equal(listing.status,'VERIFIED');
    assert(listing.items.find(i=>i.listingId===LR).updateAvailable);
    console.log('Owner verified signed update before paired phone');
    await phone(node);return;
  }

  browserKit=await web(async extra=>{await boot('ticket',extra);return node;},mode);
  const {to,screen,check,update,enter}=browserKit;
  await unavailable();
  await to();
  if(mode==='paired'){
    await browserKit.page.getByTestId('applications-owner-note').waitFor();
    for(const name of ['Lead Radar','Proofline']){
      await check(name,null,'',[older,"Only the node's owner can fix it."],'API-06-paired');
    }
    return;
  }
  await check('Lead Radar','1.1.0','Update 1.2.0',[older],'API-06-update');
  await check('Proofline','0.2.2','',[older,'No new version yet.'],'API-06-no-new');
  if(mode==='offline'){
    offer('1.2.0','0.2.2',entries=>entries.slice(1));
    const removed=await view();
    assert.equal(removed.status,'VERIFIED');
    const delisted=removed.items.find(i=>i.listingId===LR);
    assert.equal(delisted.version,null); // Installed records survive delisting.
    assert.equal(delisted.installedVersion,'1.1.0');
    assert.equal(delisted.updateAvailable,false);
    console.log('Delisted, no offer',JSON.stringify(delisted));
    await to();
    await check('Lead Radar','1.1.0','',[older,'No longer listed.'],'API-06-delisted');
    offer('1.2.0','0.2.2');
    assert((await view()).items.find(i=>i.listingId===LR).updateAvailable);
    await new Promise(resolve=>publisher.close(resolve));
    const failed=await view();
    console.log('After publisher stopped',JSON.stringify(failed));
    assert.notEqual(failed.status,'VERIFIED');
    await to();
    await browserKit.page.getByTestId('applications-listing-offline').waitFor();
    await check('Lead Radar','1.1.0','',[older,"Can't reach the app list."],'API-06-offline');return;
  }
  await browserKit.visual('Lead Radar');
  if(mode==='visual')return;
  await screen('API-06-before');
  await update('Lead Radar','1.2.0');
  await compare();
  const lrFrame=await enter(before.ids['lead-radar']);
  await lrFrame.locator('.history-item').first().waitFor();
  assert.equal(await lrFrame.locator('.history-item').count(),3);
  console.log('Lead Radar frame opened with all three searches');
  await screen('API-06-history');
  offer('1.2.0','0.3.0');
  assert((await view()).items.find(i=>i.listingId===PF).updateAvailable);
  await to();
  await check('Proofline','0.2.2','Update 0.3.0',[older]);
  await screen('API-06-offer');
  await update('Proofline','0.3.0');
  await compare(true);
  const frame=await enter(before.ids.proofline);
  await frame.locator('#target').waitFor();
  console.log('Proofline opened without configuration changes');
};
const prooflineFile=async()=>{
  const {web}=await import('./api-06-web.mjs');
  if(fs.existsSync(dataDir))fs.renameSync(dataDir,R+'/retired-'+Date.now());
  browserKit=await web(async extra=>{await boot(9,extra);return node;},mode);
  const filename='proofline-0.3.0.tar.gz';
  const installed=await fetch(node.baseUrl+'/rest/application-package-files?fileName='+filename+'&replace=false',{
    method:'POST',headers:{authorization:'Bearer '+node.credential,'content-type':'application/octet-stream'},body:fs.readFileSync(R+'/files/'+filename)});
  assert.equal(installed.status,200);
  const id=(await apps()).proofline;assert(id);
  console.log('beta.9 file install',installed.status,'Proofline');
  const frame=await browserKit.enter(id,true);
  const saved=await settings(id);
  assert.equal(saved.nebiusApiKey.secretState,'SET');
  assert.equal(saved.model.value,'stand-in/other-model');
  assert.equal(vault().count,1);
  await frame.locator('#target').fill('TEST816');
  await frame.locator('#go').click();
  await frame.locator('#sections .claim').first().waitFor({timeout:45000});
  assert.equal(await frame.locator('#sections section.sec').count(),6);
  assert(await frame.locator('#sections .claim:not(.unverified)').count()>0);
  assert((await frame.locator('#sources').textContent()).includes('TEST816'));
  await browserKit.screen('API-08-dossier');
  console.log('Chrome without viewport override',await browserKit.page.evaluate(()=>({outerWidth,outerHeight,innerWidth,innerHeight})));
  await frame.locator('#ask-open').click();
  await frame.locator('body.chat-open').waitFor({state:'attached',timeout:6000});
  await frame.waitForFunction(()=>getComputedStyle(document.querySelector('.chat')).transform==='none');
  await frame.locator('#ask-q').fill('Which colored tiles are in the example?');
  await frame.locator('#ask-go').click();
  const answer=frame.locator('#ask-out .answer-card');
  await answer.waitFor();
  assert((await answer.innerText()).includes('[stand-in]'));
  await answer.scrollIntoViewIfNeeded();
  await frame.locator('body.chat-open').waitFor({state:'attached',timeout:6000});
  assert(await answer.evaluate(el=>{
    const rect=el.getBoundingClientRect();
    return rect.top>=0 && rect.bottom<=innerHeight && rect.left>=0 && rect.right<=innerWidth;
  }), 'Answer within frame');
  console.log('Question sent with Ask, visible answer:',await answer.innerText());
  await browserKit.screen('API-08-answer');
  const records=fs.readFileSync(browserKit.records,'utf8').trim().split('\n').map(l=>JSON.parse(l));
  const calls=records.filter(r=>r.path==='/v1/chat/completions');
  for(const kind of ['planner','writer','answer'])assert(calls.some(r=>r.kind===kind));
  assert(calls.every(r=>r.model===saved.model.value&&r.authorizationIsExpectedKey&&!r.keyInUrl&&!r.keyInBody&&!r.keyInOtherHeaderNames.length));
  console.log('Six sections, synthetic source, verified claims, chat answer; model request records',JSON.stringify(calls));
  assert(!node.output().includes(TEST));
  await node.stop();node=null;
  const leaks=findFiles(dataDir,()=>true).filter(file=>fs.statSync(file).isFile()&&fs.readFileSync(file).includes(TEST));
  assert.equal(leaks.length,0);
  console.log('Vault: 1 encrypted entry. No plaintext in data root or server output.');
};
const olderFile=async()=>{
  // Separate root. No registry editing. A valid file installed on beta.6 can be refused in two ways on the new node.
  if(fs.existsSync(dataDir))fs.renameSync(dataDir,R+'/retired-'+Date.now());
  await boot(6);
  for(const name of ['lead-radar-1.1.0.tar.gz','proofline-0.2.2.tar.gz']){
    const response=await fetch(node.baseUrl+'/rest/application-package-files?fileName='+name+'&replace=false',{
      method:'POST',headers:{authorization:'Bearer '+node.credential,'content-type':'application/octet-stream'},body:fs.readFileSync(R+'/files/'+name)});
    assert.equal(response.status,200);
  }
  await node.stop();node=null;
  const proof=read(dataDir+'/application-packages/registry.json').find(r=>r.packageId==='application-file:proofline');
  const damagedPath=fs.realpathSync(proof.rootPath+'/applications/proofline/application.json');
  assert(damagedPath.startsWith(dataDir+'/application-packages/'));
  fs.writeFileSync(damagedPath,'{');
  offer('1.2.0','0.3.0');
  const {web}=await import('./api-06-web.mjs');
  browserKit=await web(async extra=>{await boot('ticket',extra);return node;},mode);
  const rows=(await gql('{listUnavailableApplications{sourceKind name refusal detail}}')).listUnavailableApplications;
  assert.equal(rows.length,2);
  assert(rows.every(r=>r.sourceKind==='FILE'&&r.detail));
  const {page,to,screen}=browserKit;
  await to();
  for(const row of rows){
    await browserKit.check(row.name,'From a file','Reinstall',[row.refusal==='INVALID'?damaged:older],'API-06-files-'+row.refusal);
  }
  await screen('API-06-files');
  await browserKit.stop();browserKit=null;
  const {phone}=await import('./api-06-web.mjs');
  await phone(node,'FILE');
};
try{
  if(mode==='seed')await seed();
  else if(mode==='beta9'||mode==='ticket')await manual(mode==='beta9'?9:'ticket');
  else if(['offline','button','phone','visual','paired'].includes(mode))await desktop();
  else if(mode==='file')await prooflineFile();
  else if(mode==='file-remedy')await olderFile();
  else if(['repair','folder','replace'].includes(mode)){
    const {repair}=await import('./api-10-repair.mjs');
    await repair({mode,restore,offer,boot,node:()=>node,show:async web=>{browserKit=await web(async extra=>{await boot('ticket',extra);return node;},mode);return browserKit;},
      dataDir,read,gql,apps,populate,compare,readHistory,equalOld,vault,settings,before});
  }else if(['minimum','older'].includes(mode)){
    const {direction}=await import('./api-11-direction.mjs');
    await direction({mode,restore,offer,boot,node:()=>node,show:async web=>{browserKit=await web(async extra=>{await boot('ticket',extra);return node;},mode);return browserKit;},
      dataDir,read,gql,view});
  }else throw Error('unknown mode');
} catch(e) {
  if(browserKit) await browserKit.debug().catch(()=>{});
  console.error(e.stack?.split('\n').slice(0,12).join('\n').replaceAll(TEST,'[dummy]').replace(/own_[A-Za-z0-9_-]+/g,'[owner]'));
  process.exitCode=1;
} finally {
  await browserKit?.stop();
  await node?.stop();
  await model.stop();await tavily.stop();
  publisher.close();
}
