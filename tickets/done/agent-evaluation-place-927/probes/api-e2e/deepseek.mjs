// autobyteus-927 API-08 (DEC-037.2): a run on the AutoByteus runtime and one on DeepSeek Harness, both in an evaluation
// instance, reach a stand-in for DeepSeek with exactly the key that was copied. Invented key, private HOME, loopback.
//   node deepseek.mjs
import http from "node:http";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { startFakeModel } from "../implementation/fake-model.mjs";
import { alive, BUILDER_TOOLS, check, instanceFolders, instanceOf, makeRoot, say, startNode, TICKET_REPO, tally, until, writeAgent } from "./harness.mjs";

const { startScriptedTeamModel } = await import(pathToFileURL(path.join(TICKET_REPO, "autobyteus-server-ts/tests/e2e/helpers/scripted-team-model.ts")));
const root = makeRoot("deepseek");
const DEEPSEEK = "invented-deepseek-" + Math.random().toString(36).slice(2);
const BUILDER_KEY = "invented-builder-" + Math.random().toString(36).slice(2);
const scripted = await startScriptedTeamModel({ echoTool: "none", findQuery: "none", geminiModels: [],
  openAiModels: [{ id: "deepseek-v4-flash", object: "model" }, { id: "deepseek-v4-pro", object: "model" }] });
/** What reaches "DeepSeek": the path and whether the key is the copied one; the request then gets the scripted answer. */
const arrived = [];
const recorder = http.createServer((request, response) => {
  const key = (request.headers["x-api-key"] ?? String(request.headers.authorization ?? "").replace("Bearer ", "")).toString();
  arrived.push({ path: request.url, key: key === DEEPSEEK ? "the copied key" : key ? "another value" : "none" });
  const onward = http.request(new URL(request.url, scripted.origin), { method: request.method, headers: request.headers }, (answer) => {
    response.writeHead(answer.statusCode, answer.headers);
    answer.pipe(response);
  });
  request.pipe(onward);
});
await new Promise((r) => recorder.listen(0, "127.0.0.1", r));
const builderModel = await startFakeModel(new Set([BUILDER_KEY]));
const dsh = spawnSync("sh", ["-c", "command -v dsh"], { encoding: "utf8" }).stdout.trim();
let node, instance;
try {
  node = await startNode(root, { env: { DEEPSEEK_HARNESS_COMMAND: dsh, PROBE_DEEPSEEK_STAND_IN: `http://127.0.0.1:${recorder.address().port}`,
    NODE_OPTIONS: `--import ${pathToFileURL(path.join(import.meta.dirname, "redirect-deepseek.mjs")).href}` } });
  await node.gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Builder stand-in", baseUrl: `http://127.0.0.1:${builderModel.port}/v1`, apiKey: BUILDER_KEY } });
  const added = await node.vault("/keyrings/provider.deepseek.api-key/keys", "POST", { label: "invented", value: DEEPSEEK });
  check("an invented DeepSeek key is added to the node", added.status === 201, added.status);
  const tested = path.join(root.T, "tested");
  writeAgent(tested, "echo", "Echo", []);
  const builderId = (await node.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "Builder", role: "assistant", description: "Probe", instructions: "Do what is asked.", toolNames: BUILDER_TOOLS } })).createAgentDefinition.id;
  const builder = await node.createRun(builderId, (await node.modelsOf("autobyteus", "Builder stand-in"))[0]);
  const order = async (text) => { const before = builderModel.seen.toolResults.length; await node.send(builder, text); return until(() => builderModel.seen.toolResults[before], 90_000); };
  const result = await order(`START ${tested}`);
  instance = instanceOf(JSON.parse(result), root.T);
  check("the instance starts with no key refused", instance.answer.keysNotCopied === undefined, instance.answer.keysNotCopied);

  for (const [runtimeKind, provider] of [["autobyteus", "DeepSeek"], ["deepseek_harness", undefined]]) {
    const availability = (await instance.gql("query($k:String!){runtimeAvailability(runtimeKind:$k){enabled reason}}", { k: runtimeKind })).runtimeAvailability;
    check(`${runtimeKind} is ready in the instance`, availability.enabled, availability.reason);
    const models = await instance.modelsOf(runtimeKind, provider);
    const chosen = models.find((m) => /flash/i.test(m)) ?? models[0];
    say(runtimeKind, "models in the instance:", models.join(" "), "| chosen", chosen);
    const before = arrived.length;
    const run = await instance.createRun("echo", chosen, runtimeKind);
    const turn = await instance.send(run, "Say a word.", { whole: true, ms: 120_000 });
    const mine = arrived.slice(before);
    check(`${runtimeKind}: a run in the instance reaches the stand-in with exactly the copied key`,
      mine.length > 0 && mine.every((one) => one.key === "the copied key"), mine.slice(0, 4));
    check(`${runtimeKind}: the turn completes with the stand-in's answer`, turn.end === "TURN_COMPLETED" && turn.text.length > 0, { end: turn.end, text: turn.text.slice(0, 60), error: turn.error });
  }
  check("nothing reached the stand-in that the script does not cover", scripted.unhandled.length === 0, [...new Set(scripted.unhandled)]);
  check("the instance stops", (await order(`STOP ${instance.answer.instanceId}`)) === '{"stopped":true}' && !alive(instance.pid) && instanceFolders(root.tmp).length === 0);
} catch (error) {
  tally.failures++;
  say("PROBE FAILED", error.stack ?? String(error));
} finally {
  await node?.stop();
  if (instance && alive(instance.pid)) process.kill(instance.pid, "SIGKILL");
  builderModel.close(); recorder.close(); await scripted.close?.();
  say(tally.failures ? `${tally.failures} check(s) failed, ${tally.passes} passed` : `all ${tally.passes} checks passed`, "| test folder", root.T);
  process.exit(tally.failures ? 1 : 0);
}
