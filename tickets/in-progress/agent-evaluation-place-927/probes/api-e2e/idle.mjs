// autobyteus-927 API-16: the 60-minute rule on the real clock. One conversation starts an "old" and a "new" instance. The
// old one is never used. The new one gets one message after 30 minutes. The old one must be there at 59 minutes and be
// gone shortly after 60; the new one must still be there then, and go 60 minutes after its last use. No limit is shortened.
//   node idle.mjs            (about 93 minutes)
import fs from "node:fs";
import path from "node:path";
import { startFakeModel } from "../implementation/fake-model.mjs";
import { alive, BUILDER_TOOLS, check, instanceOf, makeRoot, say, sleep, startNode, tally, until, writeAgent } from "./harness.mjs";

const root = makeRoot("idle");
const KEY = "invented-" + Math.random().toString(36).slice(2);
const model = await startFakeModel(new Set([KEY]));
const MINUTE = 60_000;
let node;
const started = [];
try {
  node = await startNode(root);
  await node.gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Stand-in", baseUrl: `http://127.0.0.1:${model.port}/v1`, apiKey: KEY } });
  const tested = path.join(root.T, "tested");
  writeAgent(tested, "echo", "Echo", []);
  const builderId = (await node.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "Builder", role: "assistant", description: "Probe", instructions: "Do what is asked.", toolNames: BUILDER_TOOLS } })).createAgentDefinition.id;
  const [llm] = await node.modelsOf("autobyteus", "Stand-in");
  const builder = await node.createRun(builderId, llm);
  const order = async (text) => {
    const before = model.seen.toolResults.length;
    await node.send(builder, text);
    return until(() => model.seen.toolResults[before], 90_000);
  };
  const start = async () => {
    const answer = JSON.parse(await order(`START ${tested}`));
    const instance = { ...instanceOf(answer, root.T), readyAt: Date.now() };
    started.push(instance);
    return instance;
  };
  const old = await start();
  const newer = await start();
  check("one conversation has an old and a new instance", alive(old.pid) && alive(newer.pid) && old.pid !== newer.pid);
  const there = (i) => alive(i.pid) && fs.existsSync(i.folder);
  const gone = (i) => !alive(i.pid) && !fs.existsSync(i.folder);

  /** Waits to a moment on the clock, saying every five minutes what is there. */
  const waitTo = async (moment) => {
    while (Date.now() < moment) {
      await sleep(Math.min(5 * MINUTE, moment - Date.now()));
      say("there now: old", there(old), "| new", there(newer));
    }
  };

  await waitTo(newer.readyAt + 30 * MINUTE);
  const usedRun = await newer.createRun("echo", llm);
  const turn = await newer.send(usedRun, "say something", { whole: true });
  const usedAt = Date.now();
  check("after 30 minutes the tested agent in the new instance answers", turn.end === "TURN_COMPLETED" && turn.text.includes("fake model answers"), { end: turn.end, error: turn.error });

  await waitTo(old.readyAt + 59 * MINUTE);
  check("at 59 minutes both instances are still there", there(old) && there(newer));
  const oldGoneAt = await until(() => gone(old) && Date.now(), 4 * MINUTE, 1_000);
  check("the instance nothing happened in is removed shortly after 60 minutes", Boolean(oldGoneAt), { minutesAfterReady: oldGoneAt && ((oldGoneAt - old.readyAt) / MINUTE).toFixed(2) });
  check("the one that was used is still there", there(newer));

  await waitTo(usedAt + 59 * MINUTE);
  check("59 minutes after its last use the used instance is still there", there(newer), { minutesAfterReady: ((Date.now() - newer.readyAt) / MINUTE).toFixed(1) });
  const newGoneAt = await until(() => gone(newer) && Date.now(), 4 * MINUTE, 1_000);
  check("it is removed shortly after 60 minutes without use", Boolean(newGoneAt), { minutesAfterUse: newGoneAt && ((newGoneAt - usedAt) / MINUTE).toFixed(2) });

  const stopAnswer = String(await order(`STOP ${old.answer.instanceId}`));
  check("the conversation goes on, and is told the removed instance is not there", stopAnswer.includes("EVALUATION_INSTANCE_NOT_FOUND"), stopAnswer);
  const after = await start();
  check("it can start a new one", alive(after.pid));
  check("and stop it", (await order(`STOP ${after.answer.instanceId}`)) === '{"stopped":true}');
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
