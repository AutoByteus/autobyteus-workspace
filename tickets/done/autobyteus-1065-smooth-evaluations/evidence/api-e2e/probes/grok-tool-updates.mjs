// RT-03 cause: what the real Grok CLI sends while a shell command runs, and when the node's record of the call appears.
// A test node (no instance) runs one Grok agent; a pass-through recorder stands in front of the CLI.
// usage: node grok-tool-updates.mjs <superrepo worktree>   (env: REAL_GROK, ACP_RECORD, GROK_AUTH_PATH)
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [worktree] = process.argv.slice(2);
const here = path.dirname(new URL(import.meta.url).pathname);
const { startBuiltTestServer, removeOwnedTestRuntime, testRuntimeRoot } = await import(path.join(worktree, "test-support/live-e2e/test-runtime-bootstrap.mjs"));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "grokacp-")));
const runtimeRoot = path.join(testRuntimeRoot, `grok-1065-${randomUUID().slice(0, 8)}`);
const server = await startBuiltTestServer({ runtimeRoot, environment: {
  GROK_AUTH_PATH: process.env.GROK_AUTH_PATH, GROK_BUILD_COMMAND: path.join(here, "grok-acp-recorder.cjs"),
  REAL_GROK: process.env.REAL_GROK, ACP_RECORD: process.env.ACP_RECORD } });
const headers = { authorization: `Bearer ${server.ownerCredential}`, "content-type": "application/json" };
const gql = async (query, variables = {}) => {
  const answer = await (await fetch(`${server.serverUrl}/graphql`, { method: "POST", headers, body: JSON.stringify({ query, variables }) })).json();
  if (answer.errors) throw new Error(JSON.stringify(answer.errors).slice(0, 600));
  return answer.data;
};
try {
  const agent = (await gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", { input: {
    name: "Writer", role: "assistant", description: "Probe", instructions: "Do what is asked.", toolNames: [] } })).createAgentDefinition.id;
  const run = (await gql("mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}", { i: {
    agentDefinitionId: agent, runtimeKind: "grok_build", llmModelIdentifier: "grok-4.5", autoExecuteTools: true, workspaceRootPath: root } })).createAgentRun;
  if (!run.success) throw new Error(run.message);
  const socket = new WebSocket(`${server.serverUrl.replace("http", "ws")}/ws/agent/${run.runId}`, { headers });
  const id = `probe-${randomUUID()}`;
  const sent = Date.now();
  socket.onmessage = ({ data }) => {
    if (JSON.parse(data).type === "CONNECTED") socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: {
      content: "Run the shell command `sleep 60 && echo ACPDONE` in the foreground and wait for it. Then reply with exactly its output.",
      context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id } }));
  };
  const records = () => fs.readdirSync(path.join(runtimeRoot, "memory"), { recursive: true })
    .filter((file) => String(file).includes(run.runId) && /raw_traces_active\.jsonl$/.test(file))
    .flatMap((file) => fs.readFileSync(path.join(runtimeRoot, "memory", file), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)));
  const seen = new Map();
  for (;;) {
    await sleep(500);
    const now = records();
    for (const trace of now) {
      const key = `${trace.trace_type}:${trace.tool_call_id ?? trace.ts}`;
      if (!seen.has(key)) seen.set(key, { first: (Date.now() - sent) / 1000, trace });
    }
    if (now.some((trace) => trace.trace_type === "assistant" && String(trace.content).includes("ACPDONE\n") || trace.trace_type === "assistant" && String(trace.content).trim() === "ACPDONE")) break;
    if (Date.now() - sent > 200_000) { console.log("no final answer in 200 s"); break; }
  }
  socket.close();
  console.log("# what the Grok CLI sent (seconds after the message)");
  for (const line of fs.readFileSync(process.env.ACP_RECORD, "utf8").split("\n").filter(Boolean)) {
    const one = JSON.parse(line);
    console.log(`${((one.at - sent) / 1000).toFixed(2).padStart(7)} s  ${one.update}  status=${one.status}  tool=${one.tool ?? "-"}  call=${one.id}`);
  }
  console.log("\n# when each record first appeared in the node's raw records (polled every 0.5 s)");
  for (const { first, trace } of [...seen.values()].sort((a, b) => a.first - b.first)) {
    console.log(`${first.toFixed(1).padStart(7)} s  ${trace.trace_type}${trace.tool_name ? ` ${trace.tool_name}` : ""}`);
  }
} finally {
  await server.stop().catch((error) => console.log(String(error)));
  await removeOwnedTestRuntime(runtimeRoot);
  fs.rmSync(root, { recursive: true, force: true });
}
