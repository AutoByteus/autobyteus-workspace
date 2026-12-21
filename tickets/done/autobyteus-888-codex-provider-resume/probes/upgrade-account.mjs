// API-02b. Adapted from the 779 API-03e synthetic database fixture; run at repository root after build.
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
const w=process.cwd();
const {testRuntimeRoot,testRuntimeDatabase,startBuiltTestServer,removeOwnedTestRuntime}=await import(w+'/test-support/live-e2e/test-runtime-bootstrap.mjs');
const {KEYRING_IDS:ids}=await import(w+'/autobyteus-server-ts/dist/secret-management/catalog/provider-credential-catalog.js');
const {encryptSecretEntry,decryptSecretEntry}=await import(w+'/autobyteus-ts/dist/secrets/vault/secret-vault-crypto.js');
const runtimeRoot=testRuntimeRoot+'/upgrade-'+randomUUID();
const {rootKeyPath,databasePath}=testRuntimeDatabase(runtimeRoot);
const testValue=id=>Buffer.from('upgrade-test-synthetic-only-'+id);
const fixture='QWEN_BASE_URL=https://regional.example/v1\nVERTEX_AI_SEARCH_SERVING_CONFIG=serving/path\nCLAUDE_AGENT_SDK_AUTH_MODE=api-key\n';
let node;
function rows(action){
 const key=fs.readFileSync(rootKeyPath), db=new DatabaseSync(databasePath);
 try{
 const {encryption_domain_id:domain,encryption_format_version:version}=db.prepare('SELECT * FROM secret_encryption_metadata WHERE singleton_id=1').get();
 const index="secret_id='vault.keyrings'", record="migration_id='20261220_label_saved_keys'";
 if(action==='prepare'){
  db.exec('DELETE FROM secret_entries WHERE '+index);
  db.exec('DELETE FROM app_data_migration_records WHERE '+record);
  for(const id of ids){
    const p=encryptSecretEntry(key,domain,id,testValue(id),version);
    db.prepare('INSERT INTO secret_entries(secret_id,nonce,ciphertext,authentication_tag)VALUES(?,?,?,?)').run(id,p.nonce,p.ciphertext,p.authenticationTag);
  }
  db.exec("CREATE TRIGGER stop_index BEFORE INSERT ON secret_entries WHEN NEW.secret_id='vault.keyrings' BEGIN SELECT RAISE(ABORT,'test write denied'); END");
 }
 const status=db.prepare('SELECT status,attempts FROM app_data_migration_records WHERE '+record).get();
 const hasIndex=!!db.prepare('SELECT 1 FROM secret_entries WHERE '+index).get();
 console.log(action,'ledger',status,'index',hasIndex);
 if(action==='recover'){
  assert(status?.status==='FAILED'&&!hasIndex);
  db.exec('DROP TRIGGER stop_index');
 }
 if(action==='upgraded')assert(status.status==='SUCCEEDED'&&hasIndex);
 const values=[];
 for(const id of ids){
   const p=db.prepare('SELECT nonce,ciphertext,authentication_tag as authenticationTag FROM secret_entries WHERE secret_id=?').get(id);
   assert(testValue(id).equals(decryptSecretEntry(key,domain,id,p,version)));
   values.push(p);
 }
 console.log('decrypted original rows',values.length);
 return JSON.stringify(values);
 } finally{key.fill(0);db.close()}
}
try{
 node=await startBuiltTestServer({runtimeRoot});
 await node.stop();node=null;
 const before=rows('prepare');
 fs.appendFileSync(runtimeRoot+'/.env','\n'+fixture);
 try{node=await startBuiltTestServer({runtimeRoot,timeoutMs:28000})}catch(e){console.log(e.message);assert(e.message.includes('TEST_SERVER_START_FAILED'))}
 if(node){console.log('server answered with failed migration');await node.stop();node=null}
 assert(rows('recover')===before);
 const old=fs.readFileSync(runtimeRoot+'/.env','utf8');
 assert(fixture.trim().split('\n').every(v=>old.includes(v)));
 for(let i=0;i<2;i++){
  node=await startBuiltTestServer({runtimeRoot});
  const response=await fetch(node.serverUrl+'/rest/vault');
  assert(response.ok);
  const data=await response.json();
  assert(!JSON.stringify(data).includes('upgrade-test-synthetic-only-'));
  for(const id of ids){
   const ring=data.keyrings.find(k=>k.id===id);
   assert(ring.keys.length===1&&ring.keys[0].label==='Default'&&ring.inUse===ring.keys[0].id);
   if(id==='provider.qwen.api-key')assert(ring.keys[0].baseUrl==='https://regional.example/v1');
   if(id==='search.vertex-ai.api-key')assert(ring.keys[0].servingConfig==='serving/path');
  }
  console.log('Default in use, no values returned, Qwen + Vertex retained; rows',ids.length);
  await node.stop();node=null;
  assert(rows('upgraded')===before);
  const txt=fs.readFileSync(runtimeRoot+'/.env','utf8');
  assert(!/^(QWEN_BASE_URL|VERTEX_AI_SEARCH_SERVING_CONFIG|CLAUDE_AGENT_SDK_AUTH_MODE)=/m.test(txt)&&!/^AUTOBYTEUS_CLAUDE_AUTH=/m.test(txt));
  console.log('Legacy Claude API-key mode removed; no replacement setting written.');
 }
}finally{try{await node?.stop()}finally{await removeOwnedTestRuntime(runtimeRoot)}}
