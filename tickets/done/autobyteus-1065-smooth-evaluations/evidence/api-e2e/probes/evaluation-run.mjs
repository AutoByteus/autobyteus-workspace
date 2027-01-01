// E2E-03 (AC-010): gives a real evaluator, the Agent Package Creator with the new skill, a user's request in an isolated
// instance of the worktree's desktop app, and waits for it. Real models through the signed-in Claude runtime.
// usage: node evaluation-run.mjs <controlPort> <serverPort> start <evaluator package> <workspace> <request file>
//          the evaluator runs on Claude Opus 5.6 with high reasoning effort (the founder's rule for this team)
//        node evaluation-run.mjs <controlPort> <serverPort> wait <runId>
//        node evaluation-run.mjs <controlPort> <serverPort> say <runId> <text>
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { openWindow } from "./app-window.mjs";

const [controlPort, serverPort, step, ...rest] = process.argv.slice(2);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const window = await openWindow(Number(controlPort));
const server = `http://127.0.0.1:${serverPort}`;
const gql = async (query, variables = {}) => {
  const answer = await window.evaluate(`(async () => (await fetch(${JSON.stringify(`${server}/graphql`)}, { method: "POST", headers: { "content-type": "application/json" }, body: ${JSON.stringify(JSON.stringify({ query, variables }))} })).json())()`);
  if (answer.errors) throw new Error(JSON.stringify(answer.errors).slice(0, 600));
  return answer.data;
};
const socket = (route, message, until) => window.evaluate(`new Promise((resolve, reject) => {
  const ws = new WebSocket(${JSON.stringify(`${server.replace("http", "ws")}${route}`)});
  const timer = setTimeout(() => { ws.close(); reject(new Error("no answer")); }, 30000);
  const done = (value) => { clearTimeout(timer); ws.close(); resolve(value); };
  ${until}
  ws.onerror = () => { clearTimeout(timer); reject(new Error("socket error")); };
})`);
const send = (runId, content) => {
  const id = `test-${randomUUID()}`;
  const message = JSON.stringify({ type: "SEND_MESSAGE", payload: { content, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } });
  return socket(`/ws/agent/${runId}`, null, `ws.onmessage = ({ data }) => { const event = JSON.parse(data); if (event.type === "CONNECTED") ws.send(${JSON.stringify(message)}); else if (data.includes(${JSON.stringify(id)})) done(true); };`);
};
const status = (runId) => socket("/ws/run-status", null,
  `ws.onopen = () => ws.send(${JSON.stringify(JSON.stringify({ type: "SUBSCRIBE", payload: { runs: [{ kind: "agent", runId }] } }))});
   ws.onmessage = ({ data }) => { const event = JSON.parse(data); if (event.type === "RUN_STATUS_SNAPSHOT") done(event.payload.runs); };`);
/** Idle, with nothing in the background, for a full minute. */
const untilIdle = async (runId) => {
  for (let idleSince = null, last = Date.now(); ;) {
    const runs = await status(runId);
    const busy = runs.some((run) => ["running", "initializing"].includes(run.status) || run.backgroundTasksRunning > 0);
    idleSince = busy ? null : idleSince ?? Date.now();
    if (idleSince && Date.now() - idleSince >= 60_000) return runs;
    if (Date.now() - last > 60_000) { console.log(`${new Date().toLocaleTimeString("en-GB")} ${JSON.stringify(runs.map((run) => [run.status, run.backgroundTasksRunning]))}`); last = Date.now(); }
    await sleep(3_000);
  }
};

if (step === "start") {
  const [evaluatorPackage, workspace, requestFile] = rest;
  const wantedModel = "claude-opus-5-6", effort = "high";
  await gql("mutation($i:ImportAgentPackageInput!){importAgentPackage(input:$i){packageId}}", { i: { sourceKind: "LOCAL_PATH", source: evaluatorPackage } });
  const providers = (await gql('{providerModelCatalogSnapshots(runtimeKind:"claude_agent_sdk"){ownerProvider{id} llmModels{modelIdentifier canonicalName}}}')).providerModelCatalogSnapshots;
  if (!providers.some((one) => one.llmModels.length)) {
    for (const one of providers) await gql('mutation($p:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:"claude_agent_sdk"){__typename}}', { p: one.ownerProvider.id });
  }
  const models = (await gql('{providerModelCatalogSnapshots(runtimeKind:"claude_agent_sdk"){llmModels{modelIdentifier canonicalName}}}')).providerModelCatalogSnapshots.flatMap((one) => one.llmModels);
  console.log(`claude models: ${models.map((model) => `${model.modelIdentifier} (${model.canonicalName})`).join(", ")}`);
  const evaluatorModel = models.find((model) => [model.modelIdentifier, model.canonicalName].includes(wantedModel))?.modelIdentifier;
  if (!evaluatorModel) throw new Error(`${wantedModel} is not in the list`);
  const made = (await gql("mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}", { i: {
    agentDefinitionId: "agent-package-creator", runtimeKind: "claude_agent_sdk", llmModelIdentifier: evaluatorModel, llmConfig: { reasoning_effort: effort }, autoExecuteTools: true, workspaceRootPath: workspace } })).createAgentRun;
  if (!made.success) throw new Error(made.message);
  console.log(`evaluator model: ${evaluatorModel} (${wantedModel}), reasoning effort ${effort}\nrun: ${made.runId}`);
  await send(made.runId, fs.readFileSync(requestFile, "utf8"));
} else if (step === "say") {
  await send(rest[0], rest[1]);
} else {
  console.log(JSON.stringify(await untilIdle(rest[0])).slice(0, 600));
}
window.close();
process.exit(0);
