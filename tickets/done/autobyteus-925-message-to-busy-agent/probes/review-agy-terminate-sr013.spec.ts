// Architecture review round 9 (SR-013): the Antigravity backend as the Ownership Map describes it (what the run can do, the
// program kept until its end is proven, terminate waiting for the start's answer) over the real AgentRun and converter.
// Only the agy program is a fake. The exact release comes at many moments, also in the same tick as the Stop's end.
// Run: copy to autobyteus-server-ts/tests/unit/agent-execution/backends/antigravity/review-agy-terminate-sr013.test.ts, then
// `npx vitest run <that file>`; delete the copy. It writes /tmp/review-agy-terminate-sr013.log.
import { randomUUID } from "node:crypto";
import { appendFileSync } from "node:fs";
import { it } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { AgentRun } from "../../../../../src/agent-execution/domain/agent-run.js";
import { AgentRunConfig } from "../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../src/agent-execution/domain/agent-run-context.js";
import { AgyAgentRunBackend } from "../../../../../src/agent-execution/backends/antigravity/backend/agy-agent-run-backend.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";
import { stubAgyAgentTools } from "../../../../helpers/agent-tool-mcp-run-sessions-stub.js";
import { stubAgyCapsuleSkills } from "../../../../fixtures/run-workspace-skills-fixtures.js";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const conversationId = "3d5ce362-1127-4d6b-8259-4a2c04d7d876";
let t0 = 0; let log: string[] = [];
const note = (text: string) => log.push(`${String(Math.round((Date.now() - t0) / 50) * 50).padStart(4)} ms ${text}`);

class FakeProgram {
  alive = true; private listeners: any[] = []; private stopping: Promise<void> | null = null;
  constructor(readonly name: string, private readonly stopMs: number, private readonly stopFails = false) { note(`${name} runs`); }
  subscribe(l: any) { this.listeners.push(l); return () => undefined; }
  onClose() { return () => undefined; }
  async sendUserMessage(text: string) { if (!this.alive || this.stopping) throw new Error("NOT_READY"); note(`${this.name} gets "${text}"`); }
  stop() { return this.stopping ??= wait(this.stopMs).then(() => {
    if (this.stopFails) { this.stopping = null; throw new Error("AGY_EXACT_STOP_UNCONFIRMED"); }
    if (this.alive) { this.alive = false; note(`${this.name} is gone`); } }); }
  answer() { this.listeners.forEach((l) => l({ event: "result", result: { conversation_id: conversationId, status: "SUCCESS", response: "ok" } })); }
}
const Base = AgyAgentRunBackend as any;
class Model extends Base {
  can = "running"; program: any = null; end: Promise<void> | null = null; start: Promise<any> | null = null;
  opener!: (accepting: () => void, own: (p: FakeProgram) => void) => Promise<FakeProgram>; asyncWrapper = false;
  isActive() { return this.can !== "ended"; }
  /** Asks the kept program to end; it is forgotten only once its end is proven. */
  endProgram() { const p = this.program; if (!p) return Promise.resolve(); return p.stop().then(() => { if (this.program === p) this.program = null; }); }
  closeTurn() { this.cancelled = true; this.enqueue(async () => { if (!this.turnId) return; this.turnId = null; this.phase = "idle"; await this.deliver(this.converter.interrupt()); }); }
  async interrupt(turnId: string) {
    if (this.can !== "running" || this.turnId !== turnId) return { accepted: false, code: "NO_ACTIVE_TURN" };
    this.end = this.endProgram(); this.end.catch(() => undefined); this.can = "stopped"; this.closeTurn();
    try { await Promise.all([this.end, this.eventQueue]); } catch (error) { this.can = "ended"; throw error; }
    return { accepted: true, turnId };
  }
  dispatchUserInput(dispatch: any) {
    const start = this.startTurn(dispatch); this.start = start; const clear = () => { if (this.start === start) this.start = null; }; start.then(clear, clear);
    return this.asyncWrapper ? (async () => { const r = await start; return r; })() : start;
  }
  async startTurn(dispatch: any) {
    const failed = (message: string) => ({ forwarded: false, code: "RUNTIME_COMMAND_FAILED", message, turnId: null });
    if (this.can === "ended" || this.turnId) return failed("not accepting");
    const accepting = () => { if (this.can === "ended") throw new Error("terminated"); };
    if (this.can === "stopped") try {
      await this.end; accepting(); this.can = "opening";
      const p = await this.opener(accepting, (own) => { this.program = own; }); accepting();
      p.subscribe((m: any) => this.enqueue(() => this.handleMessage(m))); this.can = "running";
    } catch (error) { this.can = "ended"; await this.endProgram().catch(() => undefined); return failed(String(error)); }
    const turnId = randomUUID(); this.turnId = turnId; this.phase = "running"; this.cancelled = false;
    try {
      const started = this.converter.startTurn(turnId); this.enqueue(() => this.deliver(started)); await this.eventQueue;
      if (this.cancelled) throw new Error("cancelled");
      await this.program.sendUserMessage(dispatch.message.content); return { forwarded: true, turnId, platformAgentRunId: conversationId };
    } catch (error) { await this.eventQueue; if (this.can === "running") this.can = "ended"; return failed(String(error)); }
  }
  async terminate() {
    this.can = "ended"; this.closeTurn(); let failure: unknown = null;
    try { await this.endProgram(); } catch (error) { failure = error; }
    if (this.start) { await this.start; await this.endProgram(); failure = null; }
    if (failure) throw failure; await this.eventQueue; return { accepted: true };
  }
}
const setup = (stopMs = 100, stopFails = false, beforeSpawnMs = 20, openMs = 20, asyncWrapper = false) => {
  t0 = Date.now(); log = []; const first = new FakeProgram("program 1", stopMs, stopFails); const programs = [first]; let most = 1;
  const context = new AgentRunContext({ runId: "run-one", config: new AgentRunConfig({ runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, agentDefinitionId: "def",
    llmModelIdentifier: "m", autoExecuteTools: true, workspaceId: null, llmConfig: null, memoryDir: null } as any), runtimeContext: { conversationId } as any });
  const backend: any = new Model(context, first, { compactionDetection: false }, stubAgyAgentTools("run-one"), stubAgyCapsuleSkills("run-one"), null, "/nowhere");
  backend.program = first; backend.asyncWrapper = asyncWrapper;
  backend.opener = async (accepting: () => void, own: (p: FakeProgram) => void) => {
    if (beforeSpawnMs) await wait(beforeSpawnMs); else await null; accepting();
    const p = new FakeProgram(`program ${programs.length + 1}`, 10); programs.push(p); own(p); most = Math.max(most, programs.filter((x) => x.alive).length);
    if (openMs) await wait(openMs); if (!p.alive) throw new Error("program ended while opening"); return p; };
  const run = new AgentRun({ executionProfileKind: "general", context, backend, providerInputNormalizer: { normalizeForProvider: (d: any) => d } } as any);
  let status = ""; const events: string[] = [];
  run.subscribeToEvents((e: any) => { events.push(e.eventType); if (/^TURN_|^ERROR/.test(e.eventType)) note(e.eventType);
    if (e.eventType === "AGENT_STATUS" && e.payload.status !== status) { status = e.payload.status; note(`status ${status}`); } });
  const say = (text: string) => run.postUserMessage(new AgentInputUserMessage(text, SenderType.USER, null, {}), { lifecycleObserver: (f: any) => { if (/failed|cancelled|interrupted/.test(f.kind)) note(`"${text}" ${f.kind}: ${f.message ?? ""}`); } } as any);
  return { run, say, programs, backend, events, most: () => most };
};
const show = (title: string) => appendFileSync("/tmp/review-agy-terminate-sr013.log", `## ${title}\n${log.join("\n")}\n\n`);
const alive = (programs: FakeProgram[]) => programs.filter((p) => p.alive).map((p) => p.name).join(", ") || "none";

const release = (run: AgentRun, programs: FakeProgram[]) => run.forceReleaseRuntime().then((r) => `accepted=${r.accepted}; alive: ${alive(programs)}`, (e) => `refused: ${e.message}; alive: ${alive(programs)}`);

it("two messages wait, Stop, a slow end", async () => {
  const { run, say, programs } = setup(400);
  await say("long job"); await wait(50); await say("first"); await say("second"); note("Stop"); void run.interrupt();
  await wait(700); programs.at(-1)!.answer(); await wait(100); programs.at(-1)!.answer(); await wait(100); show("two messages wait, Stop, a slow end");
});
it("Stop fails, then the release, twice; then the program ends after all", async () => {
  const { run, say, programs } = setup(50, true);
  await say("long job"); await wait(20); await say("first"); note("Stop"); await run.interrupt().catch((e) => note(`Stop failed: ${e.message}`));
  note(`release ${await release(run, programs)}`); note(`release ${await release(run, programs)}`);
  (programs[0] as any).stopFails = false; note(`release ${await release(run, programs)}`); show("Stop fails, then the release, twice; then the program ends after all");
});
it("Stop before the text is written: the message behind follows", async () => {
  const { run, say, programs } = setup(50); let once = true;
  run.subscribeToEvents((e: any) => { if (e.eventType === "TURN_STARTED" && once) { once = false; note("Stop"); void run.interrupt(); } }); await wait(5);
  await say("cancelled early"); await say("behind"); await wait(200); programs.at(-1)!.answer(); await wait(50); show("Stop before the text is written: the message behind follows");
});
it("the release at every moment after a Stop with two waiting messages", async () => {
  const counts = new Map<string, number>(); let turnsAfter = 0, most = 0, cases = 0;
  for (const asyncWrapper of [false, true]) for (const [spawn, open] of [[0, 0], [0, 15], [15, 0], [15, 15]]) for (const when of ["with the Stop", "at its end", ...Array.from({ length: 24 }, (_, i) => i * 3)]) {
    const s = setup(20, false, spawn, open, asyncWrapper); await s.say("long job"); await wait(5); await s.say("first"); await s.say("second");
    const stop = s.run.interrupt(); if (when === "at its end") await stop; else if (typeof when === "number") await wait(when);
    const r = await release(s.run, s.programs); const n = s.events.length; await wait(45); cases++;
    if (s.events.slice(n).some((e) => /^TURN_/.test(e)) || s.programs.some((p) => p.alive)) turnsAfter++;
    most = Math.max(most, s.most()); counts.set(r, (counts.get(r) ?? 0) + 1); await stop.catch(() => undefined);
  }
  log = [`${cases} releases: ${[...counts].map(([k, v]) => `${v} x ${k}`).join(" | ")}`, `a turn or a program after the answer: ${turnsAfter}`, `most programs alive at once: ${most}`];
  show("the release at every moment after a Stop with two waiting messages");
}, 120_000);
