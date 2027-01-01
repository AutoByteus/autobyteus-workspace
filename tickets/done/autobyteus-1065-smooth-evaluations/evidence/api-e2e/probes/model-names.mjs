// API-01: how instance.mjs maps a model name, when two entries of the list have the same full name, as the Claude
// program lists them ("default" and "opus[1m]"). A stub instance answers the API; the real script is run unchanged.
// usage: node model-names.mjs <skill scripts folder>
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";

const [scripts] = process.argv.slice(2);
const OPUS = "claude-opus-5-5[1m]";
const LIST = [
  { modelIdentifier: "default", name: "Default", canonicalName: OPUS },
  { modelIdentifier: "opus[1m]", name: "Opus", canonicalName: OPUS },
  { modelIdentifier: "haiku", name: "Haiku", canonicalName: "claude-haiku-5-5" },
  { modelIdentifier: "solo", name: "Only default-like", canonicalName: "solo" },
];
let made = [], list = LIST;
const server = createServer((request, response) => {
  let body = "";
  request.on("data", (chunk) => { body += chunk; });
  request.on("end", () => {
    const { query, variables } = JSON.parse(body);
    let data;
    if (query.includes("providerModelCatalogSnapshots")) data = { providerModelCatalogSnapshots: [{ ownerProvider: { id: "ANTHROPIC" }, llmModels: list }] };
    else if (query.includes("ensureProviderModelCatalog")) data = { ensureProviderModelCatalog: { __typename: "x" } };
    else if (query.includes("agentTeamDefinitions")) data = { teams: [{ id: "pair", nodes: [
      { memberName: "lead", ref: "lead", refScope: "TEAM_LOCAL" }, { memberName: "helper", ref: "helper", refScope: "TEAM_LOCAL" }] }] };
    else { made.push(variables.i); data = { made: { success: false, message: "stub: no run is made", id: null } }; }
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ data }));
  });
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "api01-")));
fs.writeFileSync(path.join(root, "credential"), "stub-credential");
const answer = path.join(root, "answer.json");
fs.writeFileSync(answer, JSON.stringify({ address: `http://127.0.0.1:${server.address().port}`,
  credentialFile: path.join(root, "credential"), memoryFolder: root, workFolder: root }));

const run = (...args) => new Promise((resolve) => {
  const child = spawn(process.execPath, [path.join(scripts, "instance.mjs"), ...args, "--instance", answer]);
  let out = "";
  child.stdout.on("data", (chunk) => { out += chunk; });
  child.stderr.on("data", (chunk) => { out += chunk; });
  child.on("close", (exit) => resolve({ out, exit }));
});
let failed = 0;
const check = (name, ok, seen) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"} ${name}${seen === undefined ? "" : `  [${seen}]`}`); };

const base = ["run", "--runtime", "claude_agent_sdk"];
for (const [given, sent] of [["default", "default"], ["opus[1m]", "opus[1m]"], [OPUS, "opus[1m]"], ["claude-haiku-5-5", "haiku"], ["haiku", "haiku"]]) {
  made = [];
  await run(...base, "--agent", "writer", "--model", given);
  check(`--model ${given} is sent as ${sent}`, made.length === 1 && made[0].llmModelIdentifier === sent, made[0]?.llmModelIdentifier);
}
list = LIST.filter(({ modelIdentifier }) => modelIdentifier !== "opus[1m]");
made = [];
await run(...base, "--agent", "writer", "--model", OPUS);
check("a full name that only \"default\" has is sent as default", made[0]?.llmModelIdentifier === "default", made[0]?.llmModelIdentifier);
list = LIST;

made = [];
await run(...base, "--team", "pair", "--model", "claude-haiku-5-5", "--members", JSON.stringify({ helper: { llmModelIdentifier: OPUS } }));
const members = Object.fromEntries((made[0]?.memberConfigs ?? []).map((one) => [one.memberAddress, one.llmModelIdentifier]));
check("a Team: each member's own name is mapped too", members["/lead"] === "haiku" && members["/helper"] === "opus[1m]" && made[0].teamConfigs[0].llmModelIdentifier === "haiku",
  JSON.stringify(members));

made = [];
const refused = await run(...base, "--team", "pair", "--model", "haiku", "--members", JSON.stringify({ helper: { llmModelIdentifier: "opus-nine" } }));
check("an unknown name of a member: exit 1 before a run, every name listed", refused.exit === 1 && made.length === 0
  && refused.out.includes("offers no model opus-nine") && LIST.every(({ modelIdentifier, canonicalName }) => refused.out.includes(modelIdentifier) && refused.out.includes(canonicalName)));
console.log(refused.out.trimEnd());

list = [];
made = [];
await run(...base, "--agent", "writer", "--model", "anything-at-all");
check("an empty list: the name goes to the app as it is", made[0]?.llmModelIdentifier === "anything-at-all", made[0]?.llmModelIdentifier);

server.close();
fs.rmSync(root, { recursive: true, force: true });
console.log(failed ? `${failed} FAILED` : "all checks passed");
process.exit(failed ? 1 : 0);
