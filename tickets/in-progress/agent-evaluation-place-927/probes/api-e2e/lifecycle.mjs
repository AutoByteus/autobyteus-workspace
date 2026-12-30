// autobyteus-927 API-07 (six at once, the seventh refused) and API-13 (builder as a team member, team stopped; builder
// stopped and its conversation deleted). Built server, AutoByteus runtime, local stand-in model, invented key.
//   node lifecycle.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startFakeModel } from "../implementation/fake-model.mjs";
import { alive, BUILDER_TOOLS, check, instanceFolders, instanceOf, makeRoot, naming, programsOf, ps, say, startNode, stillRunning, tally, treeOf, until, writeAgent } from "./harness.mjs";

const root = makeRoot("lifecycle");
const KEY = "invented-" + Math.random().toString(36).slice(2);
const model = await startFakeModel(new Set([KEY]));
let node;
const started = [];
/** Every process seen under an instance, taken when it has started. */
const trees = [];
try {
  node = await startNode(root);
  await node.gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Stand-in", baseUrl: `http://127.0.0.1:${model.port}/v1`, apiKey: KEY } });
  const tested = path.join(root.T, "tested");
  writeAgent(tested, "echo", "Echo", []);
  const define = async (name, toolNames) => (await node.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name, role: "assistant", description: "Probe", instructions: "Do what is asked.", toolNames } })).createAgentDefinition.id;
  const builderId = await define("Builder", BUILDER_TOOLS);
  const helperId = await define("Helper", []);
  const [llm] = await node.modelsOf("autobyteus", "Stand-in");

  const order = async (send, text) => {
    const before = model.seen.toolResults.length;
    const began = Date.now();
    await send(text);
    const result = await until(() => model.seen.toolResults[before], 90_000);
    return { result, seconds: (Date.now() - began) / 1000 };
  };
  const builder = async () => { const run = await node.createRun(builderId, llm); return { run, say: (text) => node.send(run, text) }; };
  const start = async (b) => {
    const { result, seconds } = await order(b.say, `START ${tested}`);
    let answer; try { answer = JSON.parse(result); } catch { return { refused: result, seconds }; }
    const instance = instanceOf(answer, root.T);
    started.push(instance);
    trees.push(treeOf(instance.pid));
    return { ...instance, seconds };
  };
  const stop = async (b, instance) => (await order(b.say, `STOP ${instance.answer.instanceId}`)).result;

  // ---- API-07: three conversations, an old and a new instance each; a seventh from a fourth
  const conversations = [await builder(), await builder(), await builder()];
  const six = [];
  for (const b of conversations) for (const version of ["old", "new"]) {
    const instance = await start(b);
    say("conversation", conversations.indexOf(b) + 1, version, "start took", instance.seconds.toFixed(1), "s; load", os.loadavg()[0].toFixed(0));
    six.push({ b, instance });
  }
  check("six instances run at once, each its own process and folder",
    six.every(({ instance }) => alive(instance.pid)) && new Set(six.map(({ instance }) => instance.pid)).size === 6 && instanceFolders(root.tmp).length === 6,
    { folders: instanceFolders(root.tmp).length, rssMB: six.map(({ instance }) => Math.round(Number(ps(instance.pid, "rss")) / 1024)) });
  const fourth = await builder();
  const seventh = await start(fourth);
  check("the seventh is refused with the limit and leaves nothing", String(seventh.refused).includes("EVALUATION_INSTANCE_LIMIT_REACHED") && instanceFolders(root.tmp).length === 6, seventh.refused);
  check("another conversation cannot stop an instance it did not start", String(await stop(fourth, six[0].instance)).includes("EVALUATION_INSTANCE_NOT_FOUND") && alive(six[0].instance.pid));
  check("after one stop there is room again", (await stop(six[0].b, six[0].instance)) === '{"stopped":true}');
  const again = await start(fourth);
  check("the freed place is used", Boolean(again.answer) && instanceFolders(root.tmp).length === 6, again.refused);
  for (const { b, instance } of six.slice(1)) await stop(b, instance);
  await stop(fourth, again);
  check("all stopped: no instance process or folder is left", started.every((i) => !alive(i.pid)) && instanceFolders(root.tmp).length === 0, instanceFolders(root.tmp));

  // ---- API-13a: the builder is a member of a team, and the user stops the team
  const teamDefinitionId = (await node.gql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: {
    name: "Improvers", description: "Probe", instructions: "Work.", coordinatorMemberName: "builder",
    nodes: [{ memberName: "builder", ref: builderId, refScope: "SHARED" }, { memberName: "helper", ref: helperId, refScope: "SHARED" }] } })).createAgentTeamDefinition.id;
  const launch = () => ({ runtimeKind: "autobyteus", llmModelIdentifier: llm, autoExecuteTools: true, workspaceRootPath: node.workspace() });
  const shared = launch();
  const team = (await node.gql("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}", { input: {
    teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...shared }],
    memberConfigs: [{ memberAddress: "/builder", agentDefinitionId: builderId, ...shared }, { memberAddress: "/helper", agentDefinitionId: helperId, ...shared }] } })).createAgentTeamRun;
  if (!team.success) throw new Error(team.message);
  const tree = (await node.gql("query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}", { id: team.teamRunId })).getTeamRunResumeConfig.executionTree;
  const memberRun = tree.root_team.members.find((m) => m.address === "/builder").agent_run_id;
  const teamBuilder = { say: (text) => new Promise((resolve, reject) => {
    const ws = new WebSocket(`${node.address.replace("http", "ws")}/ws/agent-team/${team.teamRunId}`, { headers: { authorization: `Bearer ${node.credential}` } });
    const id = `m-${Date.now()}`;
    ws.onmessage = ({ data }) => { if (JSON.parse(data).type !== "CONNECTED") return;
      ws.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { agent_run_id: memberRun, content: text, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } }));
      setTimeout(() => { ws.close(); resolve(); }, 1_000); };
    ws.onerror = () => reject(new Error("socket error"));
  }) };
  const inTeam = await start(teamBuilder);
  check("a builder that is a team member starts an instance", Boolean(inTeam.answer) && alive(inTeam.pid), inTeam.refused);

  // ---- API-13b: a single builder, stopped and then deleted by the user
  const single = await builder();
  const toDelete = await start(single);
  const kept = await builder();
  const stays = await start(kept);

  const terminatedTeam = (await node.gql("mutation($r:String!){terminateAgentTeamRun(teamRunId:$r){success message}}", { r: team.teamRunId })).terminateAgentTeamRun;
  const terminatedRun = (await node.gql("mutation($r:String!){terminateAgentRun(agentRunId:$r){success message}}", { r: single.run })).terminateAgentRun;
  const deleted = (await node.gql("mutation($r:String!){deleteStoredRun(runId:$r){success message}}", { r: single.run })).deleteStoredRun;
  const at = Date.now();
  check("the user stops the team, and stops and deletes the single conversation", terminatedTeam.success && terminatedRun.success && deleted.success, { terminatedTeam, terminatedRun, deleted });
  const goneTeam = await until(() => !alive(inTeam.pid) && !fs.existsSync(inTeam.folder) && ((Date.now() - at) / 1000).toFixed(1), 200_000, 500);
  check("the stopped team's instance is removed", Boolean(goneTeam), { seconds: goneTeam });
  const goneDeleted = await until(() => !alive(toDelete.pid) && !fs.existsSync(toDelete.folder) && ((Date.now() - at) / 1000).toFixed(1), 200_000, 500);
  check("the deleted conversation's instance is removed", Boolean(goneDeleted), { seconds: goneDeleted });
  check("the instance of a conversation that goes on stays", alive(stays.pid) && fs.existsSync(stays.folder));

  await node.stop();
  const left = stillRunning(trees.flat());
  check("of all the instances started, no process runs and none names an instance folder", left.length === 0 && started.every((i) => naming(i.folder).length === 0), { instances: started.length, seen: programsOf(trees.flat()), left: programsOf(left) });
  check("the node closes and takes the remaining instance with it", !alive(stays.pid) && instanceFolders(root.tmp).length === 0, instanceFolders(root.tmp));
  say("node log lines of the area:", JSON.stringify(fs.readFileSync(node.logFile, "utf8").split("\n").filter((l) => /evaluation/i.test(l)).map((l) => l.slice(0, 200)).slice(0, 12)));
} catch (error) {
  tally.failures++;
  say("PROBE FAILED", error.stack ?? String(error));
} finally {
  await node?.stop();
  for (const i of started) if (alive(i.pid)) process.kill(i.pid, "SIGKILL");
  model.close();
  say(tally.failures ? `${tally.failures} check(s) failed, ${tally.passes} passed` : `all ${tally.passes} checks passed`, "| test folder", root.T);
  process.exit(tally.failures ? 1 : 0);
}
