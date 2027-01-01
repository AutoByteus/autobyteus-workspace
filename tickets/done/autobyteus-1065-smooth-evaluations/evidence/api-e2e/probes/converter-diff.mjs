// GK-01 (AC-013): every recorded ACP stream goes through the converter as it was before IR-002 and as it is now, once for
// each profile and mode. Without the Grok field (DeepSeek), or with approval, the events must be identical. For Grok
// without approval only the start of a call may move earlier: same events, same payloads.
// usage: node converter-diff.mjs <superrepo worktree> <commit before IR-002>   (needs the built server)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const [worktree, before] = process.argv.slice(2);
const server = path.join(worktree, "autobyteus-server-ts");
const ts = createRequire(path.join(server, "package.json"))("typescript");
const events = "agent-execution/backends/acp/events";
const source = execFileSync("git", ["-C", worktree, "show", `${before}:autobyteus-server-ts/src/${events}/acp-session-update-converter.ts`], { encoding: "utf8" });
const baseFile = path.join(server, "dist", events, "acp-session-update-converter.gk-before.js");
fs.writeFileSync(baseFile, ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText);
let failed = 0;
const check = (name, ok, seen) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"} ${name}${seen === undefined ? "" : `  [${seen}]`}`); };
try {
  const load = (file) => import(path.join(server, "dist", file));
  const Before = (await import(baseFile)).AcpSessionUpdateConverter;
  const Now = (await load(`${events}/acp-session-update-converter.js`)).AcpSessionUpdateConverter;
  const grok = (await load("agent-execution/backends/grok/grok-build-session-profile.js")).grokBuildSessionProfile;
  const deepseek = (await load("agent-execution/backends/deepseek-harness/deepseek-harness-session-profile.js")).deepSeekHarnessSessionProfile;
  check("only the Grok profile sets the new field", grok.omitsToolCallStart === true && !("omitsToolCallStart" in deepseek));

  const fixtures = path.join(server, "tests/fixtures/grok-acp");
  const streams = fs.readdirSync(fixtures).filter((name) => name.endsWith(".jsonl")).map((name) => [name,
    fs.readFileSync(path.join(fixtures, name), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line))
      .filter((entry) => entry.dir === "in" && entry.msg?.method === "session/update").map((entry) => entry.msg.params.update)]);
  // DeepSeek says `in_progress` when it announces a call (SD-01); no recording of it is in the repository.
  const call = (id, fields) => ({ sessionUpdate: "tool_call_update", toolCallId: id, ...fields });
  streams.push(["deepseek-shaped", [
    { sessionUpdate: "tool_call", toolCallId: "d1", title: "run", kind: "execute", status: "in_progress", rawInput: { command: "sleep 30" } },
    call("d1", {}), call("d1", { status: "completed", rawOutput: "ok" }),
    { sessionUpdate: "tool_call", toolCallId: "d2", title: "run", kind: "execute", rawInput: { command: "false" } },
    call("d2", {}), call("d2", { status: "failed" }),
  ]]);

  const convert = (Converter, profile, startsCallsUnreported, updates) => {
    const converter = new Converter("run-1", profile, startsCallsUnreported);
    converter.startTurn("t", "input");
    const out = [];
    updates.forEach((update, step) => { for (const event of converter.convertUpdate(update)) out.push({ step, event }); });
    for (const event of converter.interruptTurn()) out.push({ step: updates.length, event });
    return out;
  };
  const uuid = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
  const key = ({ event }) => JSON.stringify([event.eventType, event.payload]).replace(uuid, "uuid");
  const started = (list) => list.filter(({ event }) => event.eventType === "TOOL_EXECUTION_STARTED");

  let calls = 0, earlier = 0, updatesSeen = 0;
  for (const [name, updates] of streams) {
    updatesSeen += updates.length;
    for (const [mode, profile, flag] of [["DeepSeek profile", deepseek, false], ["Grok with approval", grok, false]]) {
      const a = convert(Before, profile, false, updates), b = convert(Now, profile, flag, updates);
      if (JSON.stringify(a.map((x) => [x.step, key(x)])) !== JSON.stringify(b.map((x) => [x.step, key(x)]))) check(`${name}, ${mode}: identical events at the same messages`, false);
    }
    const a = convert(Before, grok, false, updates), b = convert(Now, grok, true, updates);
    const same = JSON.stringify(a.map(key).sort()) === JSON.stringify(b.map(key).sort());
    if (!same) check(`${name}, Grok without approval: the same events with the same payloads`, false,
      `before ${a.length}, now ${b.length}; only before ${a.map(key).filter((k) => !b.map(key).includes(k)).join(" ").slice(0, 300)}; only now ${b.map(key).filter((k) => !a.map(key).includes(k)).join(" ").slice(0, 300)}`);
    for (const { step, event } of started(b)) {
      calls += 1;
      const was = started(a).find((x) => x.event.payload.invocation_id === event.payload.invocation_id);
      if (was && step < was.step) earlier += 1;
      if (was && step > was.step) check(`${name}: a start never comes later than before`, false, `${step} > ${was.step}`);
    }
    console.log(`${name}: ${updates.length} messages, ${started(b).length} started calls${started(b).length ? `; started at message ${started(b).map((x) => x.step).join(",")} (before: ${started(a).map((x) => x.step).join(",")})` : ""}`);
  }
  check("DeepSeek profile and Grok with approval: identical on every stream", failed === 0, `${streams.length} streams, ${updatesSeen} messages`);
  check("Grok without approval: starts only move earlier", earlier > 0, `${earlier} of ${calls} started calls earlier`);
} finally {
  fs.rmSync(baseFile, { force: true });
  console.log(failed ? `\n${failed} FAILED` : "\nall checks passed");
  process.exitCode = failed ? 1 : 0;
}
