# DC-17 / D4 · 2026-12-21 · temporary paired-node diagnostic

G6r3 / cf293d42f0. In the clean clone only, insert this case immediately before DLP-001 in autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs, run as D4.log. No authentication data in the script. Existing component coverage is durable; the second node isolates CR-005 on this branch. See also DC-17-peer.png (same UI in D3 before correcting the expected translation).

```js
defineCase('DC-17', 'SC-05: remote Team on a paired node shows Running (status active), not local idle or Stop', async page => {
 const {pairNodes}=await import('../fixtures/probe-node-access.mjs')
 const port=await freePort(), address='http://127.0.0.1:'+port, dir=path.join(ownedRoot,'peer')
 await fs.mkdir(path.join(dir,'db'),{recursive:true})
 await fs.mkdir(path.join(dir,'home'))
 await fs.writeFile(path.join(dir,'.env'),'APP_ENV=development\nAUTOBYTEUS_SERVER_HOST='+address+'\n')
 const peer=spawnOwned('peer',process.execPath,[path.join(serverDir,'dist/app.js'),'--host','127.0.0.1','--port',String(port),'--data-dir',dir],serverDir,withNodeCredential({...backendEnv,AUTOBYTEUS_SERVER_HOST:address,HOME:path.join(dir,'home')}))
 await waitFor('peer health', async()=> {assert(peer.exitCode===null,'peer exited');return (await fetch(address+'/rest/health')).ok},90000,500)
 const beta={gql:async(query,variables={})=>{
   const body=await(await fetch(address+'/graphql',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query,variables})})).json()
   if(body.errors?.length) throw Error(body.errors[0].message)
   return body.data
 }}
 await pairNodes({granter:{gql:beta.gql,address},asker:{gql,address:backendUrl},granterName:'beta-node',askerName:'alpha-node'})
  const agy = { runtimeKind: 'antigravity_cli', llmModelIdentifier: MODEL, llmConfig: null };
  const def = async (node, name, defaultLaunchConfig) => (await node.gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
    { i: { name, role: 'assistant', description: `${name} (tree probe)`, instructions: 'Help.', toolNames: [], ...(defaultLaunchConfig ? { defaultLaunchConfig } : {}) } })).createAgentDefinition.id;
  const publisherDef = await def(beta, 'Publisher', agy);
  const checkerDef = await def(beta, 'Checker');
  await beta.gql('mutation($i:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$i){id}}', { i: { name: 'Studio Team', description: 'Studio Team (tree probe)',
    instructions: 'Work together.', coordinatorMemberName: 'lead', defaultLaunchConfig: agy,
    nodes: [{ memberName: 'lead', ref: publisherDef, refScope: 'SHARED' }, { memberName: 'checker', ref: checkerDef, refScope: 'SHARED' }] } });
 await newChatFor(page,'/agent-teams',names.home)
 await chooseModel(page,page.locator(sel('chat-composer')),AGY,MODEL)
 const prior=new Set(await teamRunIds(ids.home))
 await typeAndSend(page,callTool('delegate_task',{node:'beta-node',recipient_address:'/studio_team',description:'HOLD_TURN remote lead'}))
 await page.waitForURL(/\/workspace/,{timeout:180000})
 const root=await waitFor('new team run',async()=>(await teamRunIds(ids.home)).find(id=>!prior.has(id)),60000)
 const r=await waitFor('remote delegation',async()=>{const t=await conversationText(page);return t.includes('target_team_run_id')&&t},90000)
 const id=/"target_team_run_id":"([^"]+)"/.exec(r)?.[1]
 assert(id,'remote team not delegated')
 const tree=(await beta.gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree isActive}}',{id})).getTeamRunResumeConfig
 const member=pick(tree.executionTree,'rootTeam').members.find(m=>m.address==='/lead')
 const lead=pick(member,'agentRunId')
 await waitFor('peer worker launched',async()=>(await agyLaunchesOf(lead)).length)
 await openTeamRun(page,root,ids.home)
 await openSettings(page)
 await focusedCard(page,lead,{group:true})
 await shot(page,'DC-17-peer')
 const badge=await page.locator(sel('run-subject-status')).innerText()
 const stops=await page.locator(sel('existing-run-settings')).locator(sel('existing-run-stop')+','+sel('run-member-stop')).count()
 const activeStatus=await page.locator(sel('run-subject-status')).getAttribute('data-status')
 const result={root,id,lead,peerActive:tree.isActive,badge,activeStatus,stops}
 assert(tree.isActive&&badge.trim()==='Running'&&activeStatus==='active'&&!stops,'peer badge or stop',result)
 return result
})
```
