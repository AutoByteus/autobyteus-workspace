// Architecture review round 8 (SR-012): the design's program states of the Antigravity backend, modelled over the real
// AgyAgentRunBackend, converter and AgentRun; only the agy program is a fake. "literal" is the design as written,
// "proving" keeps the program in every state and answers terminate only when none can be left.
// Run: copy to autobyteus-server-ts/tests/unit/agent-execution/backends/antigravity/review-agy-stop-reopen.test.ts, then
// `npx vitest run <that file>`; delete the copy. It writes /tmp/review-agy-stop-reopen.log.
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
  state: any; opener!: () => Promise<FakeProgram>; proving = false; opening: Promise<unknown> | null = null; last: any;
  isActive() { return this.state ? this.state.kind !== "ended" : true; }
  async interrupt(turnId: string) {
    if (this.state.kind !== "running" || this.turnId !== turnId) return { accepted: false, code: "NO_ACTIVE_TURN" };
    this.cancelled = true; const program = this.state.program; const end = program.stop(); end.catch(() => undefined);
    this.state = { kind: "stopped", end };
    this.enqueue(async () => { this.turnId = null; this.phase = "idle"; await this.deliver(this.converter.interrupt()); });
    this.backgroundTasks.stopAll();
    try { await Promise.all([end, this.eventQueue]); } catch (error) { this.state = { kind: "ended" }; throw error; }
    return { accepted: true, turnId };
  }
  async dispatchUserInput(dispatch: any) {
    if (this.state.kind === "stopped") {
      const opening = this.reopen(this.state.end); this.opening = opening;
      try { await opening; } catch (error) {
        this.state = { kind: "ended" }; return { forwarded: false, code: "RUNTIME_COMMAND_FAILED", message: String(error), turnId: null };
      } finally { this.opening = null; }
    }
    if (this.state.kind !== "running" || this.turnId) return { forwarded: false, code: "AGENT_RUN_NOT_ACCEPTING_INPUT", message: "no", turnId: null };
    const turnId = randomUUID(); this.turnId = turnId; this.phase = "running"; this.cancelled = false;
    const started = this.converter.startTurn(turnId); this.enqueue(() => this.deliver(started)); await this.eventQueue;
    await this.state.program.sendUserMessage(dispatch.message.content);
    return { forwarded: true, turnId, platformAgentRunId: conversationId };
  }
  async reopen(end: Promise<void>) {
    await end; if (this.state.kind === "ended") throw new Error("terminated");
    this.state = { kind: "opening" };
    const program = await this.opener(); this.last = program;
    if (this.state.kind === "ended") { await program.stop(); throw new Error("terminated"); }
    program.subscribe((m: any) => this.enqueue(() => this.handleMessage(m)));
    this.state = { kind: "running", program };
  }
  async terminate() {
    const before = this.state; this.state = { kind: "ended" };
    if (this.proving) { await this.opening?.then(() => undefined, () => undefined); await this.last.stop(); }
    else if (before.kind === "running") await before.program.stop();
    await this.eventQueue; return { accepted: true };
  }
}
const setup = (kind: "today" | "literal" | "proving", stopMs = 100, stopFails = false, openMs = 200) => {
  t0 = Date.now(); log = [];
  const first = new FakeProgram("program 1", stopMs, stopFails);
  const context = new AgentRunContext({ runId: "run-one", config: new AgentRunConfig({ runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, agentDefinitionId: "def",
    llmModelIdentifier: "m", autoExecuteTools: true, workspaceId: null, llmConfig: null, memoryDir: null } as any), runtimeContext: { conversationId } as any });
  const backend: any = new (kind === "today" ? Base : Model)(context, first, { compactionDetection: false }, stubAgyAgentTools("run-one"),
    stubAgyCapsuleSkills("run-one"), null, "/nowhere");
  const programs = [first];
  if (kind !== "today") { backend.state = { kind: "running", program: first }; backend.last = first; backend.proving = kind === "proving";
    backend.opener = async () => { note("opening starts"); await wait(openMs); const p = new FakeProgram(`program ${programs.length + 1}`, 100); programs.push(p); return p; }; }
  const run = new AgentRun({ executionProfileKind: "general", context, backend, providerInputNormalizer: { normalizeForProvider: (d: any) => d } } as any);
  let status = "";
  run.subscribeToEvents((e: any) => {
    if (/^TURN_|^ERROR/.test(e.eventType)) note(e.eventType);
    if (e.eventType === "AGENT_STATUS" && e.payload.status !== status) { status = e.payload.status; note(`status ${status}`); }
  });
  const say = (text: string) => run.postUserMessage(new AgentInputUserMessage(text, SenderType.USER, null, {}), { lifecycleObserver: (f: any) => { if (f.kind === "failed" || f.kind === "cancelled") note(`"${text}" ${f.kind}: ${f.message ?? ""}`); } } as any);
  return { run, say, programs };
};
const show = (title: string) => appendFileSync("/tmp/review-agy-stop-reopen.log", `## ${title}\n${log.join("\n")}\n\n`);
const alive = (programs: FakeProgram[]) => programs.filter((p) => p.alive).map((p) => p.name).join(", ") || "none";

it("two messages wait, Stop, a slow end", async () => {
  const { run, say, programs } = setup("literal", 400);
  await say("long job"); await wait(50); await say("first"); await say("second"); note("Stop"); void run.interrupt();
  await wait(900); programs.at(-1)!.answer(); await wait(100); programs.at(-1)!.answer(); await wait(100);
  show("two messages wait, Stop, a slow end");
});
for (const kind of ["today", "literal", "proving"] as const) it(`Stop fails, then the exact release (${kind})`, async () => {
  const { run, say, programs } = setup(kind, 100, true);
  await say("long job"); await wait(50); note("Stop"); await run.interrupt().catch((e) => note(`Stop failed: ${e.message}`));
  await run.forceReleaseRuntime().then((r) => note(`release accepted=${r.accepted}; still alive: ${alive(programs)}`), (e) => note(`release refused: ${e.message}; still alive: ${alive(programs)}`));
  show(`Stop fails, then the exact release (${kind})`);
});
for (const kind of ["today", "literal", "proving"] as const) it(`release while the Stop still runs (${kind})`, async () => {
  const { run, say, programs } = setup(kind, 400);
  await say("long job"); await wait(50); note("Stop"); void run.interrupt(); await wait(50);
  await run.forceReleaseRuntime().then((r) => note(`release accepted=${r.accepted}; still alive: ${alive(programs)}`), (e) => note(`release refused: ${e.message}; still alive: ${alive(programs)}`));
  await wait(500); show(`release while the Stop still runs (${kind})`);
});
for (const kind of ["literal", "proving"] as const) it(`stop the agent with a waiting message: interrupt, then the exact release (${kind})`, async () => {
  const { run, say, programs } = setup(kind, 100, false, 300);
  await say("long job"); await wait(50); await say("first"); note("Stop"); await run.interrupt(); await wait(50);
  await run.forceReleaseRuntime().then((r) => note(`release accepted=${r.accepted}; still alive: ${alive(programs)}`), (e) => note(`release refused: ${e.message}; still alive: ${alive(programs)}`));
  await wait(600); show(`stop the agent with a waiting message: interrupt, then the exact release (${kind})`);
});
it("user ends the run while it reopens: the shutdown fence", async () => {
  const { run, say, programs } = setup("proving", 100, false, 600);
  await say("long job"); await wait(50); await say("first"); await say("second"); note("Stop"); await run.interrupt(); await wait(50);
  note("terminate asked"); const r = await run.fenceInputAndInterruptForRootShutdown(); note(`fence accepted=${r.accepted}`);
  await run.terminate(); note(`ended; still alive: ${alive(programs)}`); show("user ends the run while it reopens: the shutdown fence");
});
