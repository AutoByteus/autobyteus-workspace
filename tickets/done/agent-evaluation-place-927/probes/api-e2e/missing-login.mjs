// autobyteus-927 API-09 (AC-025): what an evaluation instance says about a runtime that is not ready. The test node has
// no login for any runtime and no provider key: Claude, Codex and Grok get empty homes of their own, `agy` is started
// with an empty HOME (and a stub `open`, so no browser), DeepSeek has no key. The caller's HOME stays for the rest.
//   node missing-login.mjs
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { startFakeModel } from "../implementation/fake-model.mjs";
import { alive, BUILDER_TOOLS, check, instanceOf, makeRoot, say, startNode, tally, until, writeAgent } from "./harness.mjs";

const root = makeRoot("signedout");
const empty = (name) => { const folder = path.join(root.T, name); fs.mkdirSync(folder, { recursive: true, mode: 0o700 }); return folder; };
const which = (name) => spawnSync("sh", ["-c", `command -v ${name}`], { encoding: "utf8" }).stdout.trim();
const stubs = empty("stubs");
fs.writeFileSync(path.join(stubs, "open"), "#!/bin/sh\nexit 0\n", { mode: 0o755 });
const agy = path.join(root.T, "agy-signed-out");
fs.writeFileSync(agy, `#!/bin/sh\nexport HOME=${empty("agy-home")}\nexport PATH=${stubs}:$PATH\nexec ${which("agy")} "$@"\n`, { mode: 0o755 });

const KEY = "invented-" + Math.random().toString(36).slice(2);
const model = await startFakeModel(new Set([KEY]));
let node, instance;
try {
  node = await startNode(root, { env: { HOME: process.env.HOME, USER: process.env.USER, LOGNAME: process.env.USER,
    CLAUDE_CONFIG_DIR: empty("claude"), CODEX_HOME: empty("codex"), GROK_HOME: empty("grok"), ANTIGRAVITY_CLI_COMMAND: agy,
    DEEPSEEK_HARNESS_COMMAND: which("dsh"), PATH: `${stubs}:${process.env.PATH}` } });
  await node.gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Builder stand-in", baseUrl: `http://127.0.0.1:${model.port}/v1`, apiKey: KEY } });
  const tested = path.join(root.T, "tested");
  writeAgent(tested, "echo", "Echo", []);
  const builderId = (await node.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "Builder", role: "assistant", description: "Probe", instructions: "Do what is asked.", toolNames: BUILDER_TOOLS } })).createAgentDefinition.id;
  const builder = await node.createRun(builderId, (await node.modelsOf("autobyteus", "Builder stand-in"))[0]);
  const order = async (text) => { const before = model.seen.toolResults.length; await node.send(builder, text); return until(() => model.seen.toolResults[before], 90_000); };
  instance = instanceOf(JSON.parse(await order(`START ${tested}`)), root.T);
  say("keysNotCopied:", JSON.stringify(instance.answer.keysNotCopied ?? "none"));

  const cases = [
    ["claude_agent_sdk", "haiku", /sign(ed)? ?in|log ?in/i], ["codex_app_server", "gpt-6.1-terra", /sign(ed)? ?in|log ?in/i],
    ["antigravity_cli", "gemini-3.8-flash-low", /sign(ed)? ?in|log ?in/i], ["grok_build", "grok-4.7", /sign(ed)? ?in|log ?in/i],
    ["deepseek_harness", "deepseek-v4-flash", /key/i], ["autobyteus", "deepseek-v4-flash", /key/i],
  ];
  for (const [runtimeKind, fallback, names] of cases) {
    const said = {};
    try {
      const availability = (await instance.gql("query($k:String!){runtimeAvailability(runtimeKind:$k){enabled reason}}", { k: runtimeKind })).runtimeAvailability;
      said.availability = availability;
    } catch (error) { said.availability = String(error.message).slice(0, 300); }
    let models = [];
    try { models = await instance.modelsOf(runtimeKind, runtimeKind === "autobyteus" ? "DeepSeek" : undefined); said.models = models.length; }
    catch (error) { said.models = String(error.message).slice(0, 400); }
    try {
      const run = await instance.createRun("echo", models.find((m) => /flash|haiku|mini|luna/i.test(m)) ?? models[0] ?? fallback, runtimeKind);
      const turn = await instance.send(run, "Say a word.", { whole: true, ms: 90_000 });
      said.turn = { end: turn.end, text: turn.text.slice(0, 200), error: turn.error?.slice(0, 500) ?? null };
    } catch (error) { said.run = String(error.message).slice(0, 500); }
    say(runtimeKind, JSON.stringify(said).slice(0, 1100));
    const told = JSON.stringify([said.availability?.reason, said.availability, said.models, said.run, said.turn?.error]);
    const answered = said.turn?.end === "TURN_COMPLETED" && !said.turn.error;
    check(`${runtimeKind}: no run answers, and what is missing is named`, !answered && names.test(told), { named: told.match(names)?.[0] ?? null });
  }
  check("the instance stops", (await order(`STOP ${instance.answer.instanceId}`)) === '{"stopped":true}' && !alive(instance.pid));
} catch (error) {
  tally.failures++;
  say("PROBE FAILED", error.stack ?? String(error));
} finally {
  await node?.stop();
  if (instance && alive(instance.pid)) process.kill(instance.pid, "SIGKILL");
  model.close();
  say(tally.failures ? `${tally.failures} check(s) failed, ${tally.passes} passed` : `all ${tally.passes} checks passed`, "| test folder", root.T);
  process.exit(tally.failures ? 1 : 0);
}
