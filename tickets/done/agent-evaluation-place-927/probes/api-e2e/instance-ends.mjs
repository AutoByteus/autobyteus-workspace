// autobyteus-927 API-21: an instance whose server ends by itself (a crash, or the system ending it) is removed, and the
// builder can test again. Built server, AutoByteus runtime, local stand-in model, invented key.
//   node instance-ends.mjs
import path from "node:path";
import { startFakeModel } from "../implementation/fake-model.mjs";
import { alive, BUILDER_TOOLS, check, instanceFolders, instanceOf, makeRoot, naming, programsOf, say, startNode, stillRunning, tally, treeOf, until, writeAgent } from "./harness.mjs";

const root = makeRoot("ends");
const KEY = "invented-" + Math.random().toString(36).slice(2);
const model = await startFakeModel(new Set([KEY]));
let node;
const started = [];
const trees = [];
try {
  node = await startNode(root);
  await node.gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Stand-in", baseUrl: `http://127.0.0.1:${model.port}/v1`, apiKey: KEY } });
  const tested = path.join(root.T, "tested");
  writeAgent(tested, "echo", "Echo", []);
  const builderId = (await node.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "Builder", role: "assistant", description: "Probe", instructions: "Do what is asked.", toolNames: BUILDER_TOOLS } })).createAgentDefinition.id;
  const [llm] = await node.modelsOf("autobyteus", "Stand-in");
  const run = await node.createRun(builderId, llm);
  const order = async (text) => {
    const before = model.seen.toolResults.length;
    await node.send(run, text);
    return until(() => model.seen.toolResults[before], 90_000);
  };
  const start = async () => {
    const instance = instanceOf(JSON.parse(await order(`START ${tested}`)), root.T);
    started.push(instance);
    trees.push(treeOf(instance.pid));
    return instance;
  };

  const first = await start();
  check("an instance runs", alive(first.pid) && instanceFolders(root.tmp).length === 1);
  process.kill(first.pid, "SIGKILL");
  const gone = await until(() => instanceFolders(root.tmp).length === 0, 30_000).catch(() => false);
  check("its folder is removed once its server has ended by itself", Boolean(gone) && !alive(first.pid), instanceFolders(root.tmp));
  const stopped = String(await order(`STOP ${first.answer.instanceId}`));
  say("stop of the ended instance answers:", stopped.slice(0, 300));
  check("a stop of it says there is no such instance", stopped.includes("EVALUATION_INSTANCE_NOT_FOUND"), stopped.slice(0, 200));
  const second = await start();
  check("the same conversation starts another one", alive(second.pid) && second.pid !== first.pid && instanceFolders(root.tmp).length === 1);
  check("and stops it", (await order(`STOP ${second.answer.instanceId}`)) === '{"stopped":true}');
  const left = stillRunning(trees.flat());
  check("nothing is left: no folder, no process of either instance, none naming a folder", left.length === 0 && instanceFolders(root.tmp).length === 0 && started.every((i) => !alive(i.pid) && naming(i.folder).length === 0), { folders: instanceFolders(root.tmp), seen: programsOf(trees.flat()), left: programsOf(left) });
} catch (error) {
  check("probe ran to its end", false, String(error?.stack ?? error));
} finally {
  if (node) await node.stop();
  model.close?.();
  say(tally.failures ? `${tally.failures} check(s) failed, ${tally.passes} passed` : `all ${tally.passes} checks passed`, "| test folder", root.T);
  process.exit(tally.failures ? 1 : 0);
}
