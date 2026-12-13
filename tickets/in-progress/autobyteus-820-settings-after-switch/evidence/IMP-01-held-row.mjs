// IMP-01 | 2026-12-13 | Node 22 macOS arm64 | see IMP-01.log for command and revisions.
// Local reproduction: borrow the isolated loopback node and scripts, never edit the suite.
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const base = 'autobyteus-server-ts/tests/e2e/run-events/';
const fixture = readFileSync(base+'turn-failure-continue-built-server.e2e.test.ts', 'utf8');
const anchor = '  const occurrences =';
if (!fixture.includes(anchor)) throw new Error('Check the fixture anchor');
const probe = `
  it("HELD-820 delegated Team: follow the launch through the delegator's run-status feed", async () => {
    const lead = await definition("lead");
    const helper = await definition("helper");
    const name = "review" + randomUUID().slice(0, 6);
    await session.gql("mutation($i:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$i){id}}", { i: {
      name, description:"Review", instructions:"Review.", coordinatorMemberName:"lead",
      defaultLaunchConfig:{runtimeKind:CODEX,llmModelIdentifier:CODEX_MODEL,llmConfig:null},
      nodes:[{memberName:"lead",ref:lead,refScope:"SHARED"},{memberName:"helper",ref:helper,refScope:"SHARED"}]
    }});
    const host = await nativeRun("manager", ["delegate_task"]);
    model.script("HOLD", [()=>({toolCalls:[{name:"delegate_task",args:{recipient_address:"/"+name,description:"Check the plan."}}]})]);
    await node.setCodex("limit");
    host.surface.send(host.watcher, host.runId, "CASE:HOLD Ask for a review.");
    const receipt = await until(()=>model.of("CASE:HOLD").find(r=>r.toolResults.length), "delegate");
    expect(receipt.toolResults[0]).toContain("target_team_run_id");
    const row = async () => {
      const tree = (await session.gql("query($r:String!){runTree(kind:\\"agent\\",runId:$r)}", {r:host.runId})).runTree;
      return tree.rows.find((r: Json)=>r.kind==="team_member" && r.definitionId===lead);
    };
    const before = await until(row, "delegated member");
    const {agentRunId,runId} = before.openTarget;
    const surface = teamSurface(runId);
    const failed = await until(async ()=>(await historyFramesOf(agentRunId,surface.root)).find(f=>f.type==="TURN_FAILED")?.payload,"failed coordinator");
    const view = await open(surface.rootPath);
    const feed = await openRunStatus(host.surface.root, surface.root);
    expect(before.launch.runtimeKind).toBe(CODEX);
    await node.setCodex("ok");
    const result = await ask(surface,view,agentRunId,failed.turn_id,{runtime_kind:"autobyteus",llm_model_identifier:autobyteusModel});
    expect(result.outcome).toBe("accepted");
    await until(()=>continueTurnsOnAutobyteus(agentRunId), "new runtime continuing");
    const fresh = await row();
    expect(fresh.launch.runtimeKind).toBe("autobyteus");
    const notices = feed.frames.filter(f=>f.type==="RUN_TREE_CHANGED").map(f=>f.payload.runId);
    const held = notices.includes(host.runId) ? await row() : before;
    console.log("HELD-820", JSON.stringify({ outcome:result.outcome, original:before.launch.runtimeKind, fresh:fresh.launch.runtimeKind,
      settings:held.launch.runtimeKind, source:held.launch.source?.origin, teamNotice:notices.includes(runId), parentNotice:notices.includes(host.runId) }));
    expect(held.launch).toEqual(fresh.launch);
    expect(notices).toEqual(expect.arrayContaining([host.runId,runId]));
  },180000);

  it("HELD-820 Org container follows a Team unit switch", async () => {
    const {orgRunId, reviewer, surface, reviewerFailed} = await failedOrg("HELD-ORG",false);
    await node.setCodex("ok");
    const feed = await openRunStatus(surface.root);
    const result = await ask(surface, await open(surface.rootPath), reviewer, reviewerFailed.turn_id,
      {runtime_kind:"autobyteus",llm_model_identifier:autobyteusModel});
    expect(result.outcome).toBe("accepted");
    await until(()=>continueTurnsOnAutobyteus(reviewer), "new runtime continuing");
    const told = feed.frames.some(f=>f.type==="RUN_TREE_CHANGED" && f.payload.runId===orgRunId);
    console.log("HELD-820 Org container notified:",told);
    expect(told).toBe(true);
  },180000);
`;
const file = 'held-row-820.test.ts';
writeFileSync(base+file,fixture.replace(anchor,probe+anchor),{flag:'wx'});
try {
  const result = spawnSync('pnpm',['-C','autobyteus-server-ts','exec','vitest','run','--no-watch','--maxWorkers=1','tests/e2e/run-events/'+file,'-t', process.argv[2] || 'HELD-820'],
    {stdio:'inherit',env:{...process.env,RUN_TURN_FAILURE_CONTINUE_E2E:'1'}});
  process.exitCode = result.status ?? 1;
} finally { unlinkSync(base+file); }
