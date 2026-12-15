import {it,expect} from 'vitest';
import WebSocket,{WebSocketServer} from 'ws';
import http from 'node:http';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {capturedTestVaultSetting} from '../../../../test-support/test-vault/test-vault-selection.js';
import {startBuiltTestServer,removeOwnedTestRuntime} from '../../../../test-support/live-e2e/test-runtime-bootstrap.mjs';
import {EngineTestNode,enginePackage,engineOf,until,wait} from './helpers/engine-test-node.js';
import {checkMachinePaths} from './helpers/engine-test-paths.js';
import {TestExtensionCatalog,extensionList,extensionMutation,settledExtension,COMPUTER_ENGINE_ID as id} from './helpers/test-engine.js';
import {disposeHarness} from '../applications/helpers/listing-harness.js';
import {openRfb,typeAddress} from './helpers/rfb-viewer.js';
const root='/private/tmp/a801';
const log=(event:string,x={})=>fs.appendFileSync(root+'/ev/agent.jsonl',JSON.stringify({at:new Date(),event,...x})+'\n');
it.runIf(process.env.RUN_COMPUTER_ENGINE_LIVE_E2E==='1')('AG-01 real MCP and AG-02 control',async()=>{
const catalog=new TestExtensionCatalog(); await catalog.start();
const n=new EngineTestNode('ag',catalog); const eng=engineOf(n);
let ui:any,relay:any,back:any,ws:any;
try {
const vault=capturedTestVaultSetting(); if(!vault)throw Error('missing test vault');
log('paths',checkMachinePaths(n.runtimeRoot,n.shortDir));
n.node=await startBuiltTestServer({runtimeRoot:n.runtimeRoot,testVaultSetting:vault,environment:{
HOME:n.home,PATH:n.shim+':'+process.env.PATH,...catalog.nodeEnvironment(),CLAUDE_AGENT_SDK_AUTH_MODE:'api-key',
CLAUDE_CONFIG_DIR:n.home+'/claude-config',AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS:root+'/pins'}});
n.url='http://127.0.0.1:'+n.node.port;
const rt='claude_agent_sdk';
const catalogs=(await n.gql('query($r:String){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier}}}',{r:rt})).providerModelCatalogSnapshots;
const model=catalogs.flatMap((s:any)=>s.llmModels.map((m:any)=>m.modelIdentifier)).find((m:string)=>/haiku/i.test(m));
log('runtime',{rt,model}); expect(model).toBeTruthy();
const {description,built}=await enginePackage(root+'/pkg','1.0.0');
catalog.publish([catalog.entry(description,built.bytes)]);
expect((await extensionList(n.url,true)).catalog).toBe('verified');
const start=Date.now();
expect((await extensionMutation(n.url,'installExtension',id)).errors??[]).toEqual([]);
const card=await settledExtension(n.url,id,600000);
log('installed',{ms:Date.now()-start,version:card.installedVersion,ready:card.ready,state:card.state,records:n.recordStates()});
expect(card.ready).toBe(true);
const def=(await n.gql('mutation($i: CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',{i:{name:'Check801',role:'assistant',description:'Temporary computer test',instructions:'Use only the requested computer tools. No local commands or file access. If a tool fails do not retry. Answer concisely.',category:'test',toolNames:['create_computer','run_in_computer','destroy_computer'],skillNames:[]}})).createAgentDefinition.id;
const work=fs.mkdtempSync(n.home+'/work-');
const run=(await n.gql('mutation($i: CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',{i:{agentDefinitionId:def,workspaceRootPath:work,llmModelIdentifier:model,autoExecuteTools:true,runtimeKind:rt,llmConfig:null}})).createAgentRun;
expect(run.success,run.message).toBe(true);
const events:any[]=[];
async function turn(content:string){
let done=false,err=false,answer='',last=''; const begin=Date.now();
ws=new WebSocket(n.url.replace('http','ws')+'/ws/agent/'+run.runId+'?access_token='+encodeURIComponent(n.node!.ownerCredential));
ws.on('message',(data:any)=>{const {type,payload:p}=JSON.parse(String(data));
if(/^TOOL_EXECUTION_|^TURN_COMPLETED$|^ERROR$/.test(type)){
const e={type,ms:Date.now()-begin,tool:p?.tool_name??p?.toolName,code:p?.code,timeout:/timed? ?out|timeout/i.test(JSON.stringify(p)),computer:JSON.stringify(p).match(/cmp_[a-z0-9]+/)?.[0]};
if(type==='TOOL_EXECUTION_FAILED'||type==='ERROR'||type==='TOOL_EXECUTION_STARTED'){
const raw=JSON.stringify(p).split(n.node!.ownerCredential).join('[redacted]');
if(!/credential|api.?key|password|token|secret|sk-[a-z]/i.test(raw))log('diagnostic',{detail:raw.slice(0,600)})}
events.push(e);log('agent',e);
}
if(/^SEGMENT_CONTENT/.test(type)) answer+=p?.delta??p?.content??p?.text??'';
if(type==='TURN_COMPLETED')done=true;
if(type==='ERROR'&&p?.error_effect!=='diagnostic')err=true;
});
await new Promise((ok,no)=>{ws.once('open',ok);ws.once('error',no)});
const mid=randomUUID();ws.send(JSON.stringify({type:'SEND_MESSAGE',payload:{message_id:mid,dedupe_key:'agent_run_input:ag:'+mid,content,context_file_paths:[],image_urls:[]}}));
await until(()=>{const states=n.recordStates().join();if(states!==last){last=states; log('records',{states,ms:Date.now()-begin})}return done||err},'agent answer',650000,200);ws.close();
log('turn',{done,err,ms:Date.now()-begin,timeout:/timed? ?out|timeout/i.test(answer),guestId:answer.match(/cmp_[a-z0-9]+/)?.[0],hostname:answer.match(/\b[a-f0-9]{12}\b/)?.[0],records:n.recordStates()});
const reply=answer.split(n.node!.ownerCredential).join('[redacted]');
if(!/credential|api.?key|password|token|secret|sk-[a-z]/i.test(reply))log('reply',{text:reply.slice(0,350)});
return answer;
}
let a=await turn('Call create_computer once with {} for one plain temporary computer. Use its returned computerId to call run_in_computer with argv ["hostname"]. Return computerId and exact hostname only. Leave it open so I can test the screen. If a tool fails, report the error and stop.');
if(!n.records().length && events.some(e=>e.type==='TOOL_EXECUTION_FAILED'&&e.ms<15000)) a=await turn('Please retry once. Use create_computer with no arguments, omitting all optional fields. Then run_in_computer with argv ["hostname"] on it and reply with computerId and hostname. Leave it running.');
if (n.records().some(r=>r.state==='starting')) await until(()=>!n.records().some(r=>r.state==='starting'),'finish pending start',500000);
const c=n.records().find(r=>r.owner.runId===run.runId && r.state==='ready');
if(!c){log('no ready guest',{tailTypes:events.slice(-4)});throw Error('no ready guest after first turn')}
const cid=c.computerId, container='autobyteus-'+cid;
const actual=(await eng.docker('exec',container,'hostname')).stdout.trim();
log('guest',{cid,actual,modelKnewId:a.includes(cid),modelKnewHostname:!!actual&&a.includes(actual)});
const url=n.url.replace('http','ws')+'/ws/computer-desktop?computerId='+cid+'&mode=control&access_token='+encodeURIComponent(n.node.ownerCredential);
const route='/guest-'+randomUUID();
ui=http.createServer((req,res)=>{
if(req.headers.host!==addr||req.url!==route){res.writeHead(404).end();return}
res.writeHead(200,{'content-type':'text/html','cache-control':'no-store','referrer-policy':'no-referrer','x-frame-options':'DENY'}).end('<title>801 guest</title><style>body{margin:0}main{width:100vw;height:100vh}</style><main></main><script>'+fs.readFileSync(root+'/view.js','utf8')+'</script>')});
relay=new WebSocketServer({noServer:true});
ui.on('upgrade',(req,socket,head)=>{
if(req.headers.host!==addr||req.headers.origin!=='http://'+addr||req.url!==route+'/control'||back){socket.destroy();return}
relay.handleUpgrade(req,socket,head,front=>{
back=new WebSocket(url);back.on('message',d=>front.send(d));front.on('message',d=>back.send(d));front.on('close',()=>back.close());back.on('close',()=>front.close());back.on('error',()=>front.close());log('viewer connected')})});
await new Promise(ok=>ui.listen(0,'127.0.0.1',ok));const addr='127.0.0.1:'+ui.address().port;
fs.writeFileSync(root+'/viewer','http://'+addr+route,{mode:0o600});log('viewer ready');
const tabs=async()=>JSON.parse((await eng.docker('exec',container,'curl','-s','-m','5','http://127.0.0.1:9222/json/list')).stdout).map((t:any)=>t.url);
const changed=async()=> (await tabs()).some((s:string)=>s.includes('801control'));
let mode='interactive';
try{await until(changed,'interactive',210000,2000)}catch{
mode='test RFB';const r=await openRfb(url);try{await until(()=>r.framebufferBytes()>10000,'screen');await typeAddress(r,'about:blank#801control')}finally{r.close()}}
log('screen',{mode,typed:await changed()});
await turn('I finished the screen test. Use destroy_computer now for the exact computerId from your previous response. Confirm removal.');
log('after destroy',{records:n.recordStates(),hostDockerCalls:n.hostDockerCalls()});
expect(n.records()).toEqual([]);expect(a.includes(actual)&&!!actual).toBe(true);
}finally{
ws?.close();back?.close();relay?.close();ui?.close();fs.rmSync(root+'/viewer',{force:true});
if(n.node){try{const result=await extensionMutation(n.url,'removeExtension',id);log('remove',{state:result.data?.removeExtension?.state,records:n.recordStates()})}finally{log('stop',await n.halt())}}
await catalog.stop();await disposeHarness();const processes=eng.machineProcesses().length;log('cleanup',{processes,hostDockerCalls:n.hostDockerCalls()});
if(!processes){await removeOwnedTestRuntime(n.runtimeRoot);n.dispose()}expect(processes).toBe(0);
}
},1600000)
