// autobyteus-314 SR-013 prototype P-4 (DESIGN.md rule 13): contract F after ARCH-REV-001, synthetic data only, no product code.
// A draft of SwitchProposals' rules: one state per run (AR-004), the no-state read (AR-001), the wire without ask_until (AR-007 a).
type Launch = { runtimeKind: string; llmModelIdentifier: string; llmConfig: Record<string, unknown> };
type By = "model_router" | "agent_history" | "node_fallback";
/** Held in memory; `askUntil` is the server's own (the app's wait), never on the wire. */
type State = { agentRunId: string; turnId: string; status: "asking" | "ready"; askUntil: number | null; proposal: Launch | null;
  proposedBy: By | null; reason: string | null; routerFailure: { code: string; detail: string | null } | null; revision: number };
/** The wire payload (the event and the GraphQL read): no ask_until. */
type Wire = { turn_id: string; status: "asking" | "ready"; proposal: Launch | null; proposed_by: By | null; reason: string | null;
  router_failure: State["routerFailure"]; revision: number };
type Failure = { turnId: string; failedAtMs: number; usageLimit: boolean };

const history: Launch = { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5", llmConfig: {} };
const grok: Launch = { runtimeKind: "grok_build", llmModelIdentifier: "grok-5", llmConfig: {} };
const TIME_LIMIT_MS = 120_000;

class DraftProposals {
  private readonly states = new Map<string, State>(); // keyed by agentRunId: a run has at most one open failure
  private revision = 0;
  readonly published: Wire[] = [];
  constructor(private readonly startedAtMs: number, private readonly action: "propose" | "off" = "propose") {}
  private wire(s: State): Wire {
    return { turn_id: s.turnId, status: s.status, proposal: s.proposal, proposed_by: s.proposedBy, reason: s.reason, router_failure: s.routerFailure, revision: s.revision };
  }
  private set(s: Omit<State, "revision">): void {
    const next = { ...s, revision: ++this.revision };
    this.states.set(s.agentRunId, next); // the run's next failure replaces its earlier state
    this.published.push(this.wire(next));
  }
  open(runId: string, f: Failure) {
    this.set({ agentRunId: runId, turnId: f.turnId, status: "asking", askUntil: f.failedAtMs + TIME_LIMIT_MS, proposal: history, proposedBy: "agent_history", reason: "most used", routerFailure: null });
  }
  settle(runId: string, turnId: string, proposal: Launch, by: By, stillNeeded: boolean) {
    if (!stillNeeded) { this.drop(runId, turnId); return; }
    this.set({ agentRunId: runId, turnId, status: "ready", askUntil: null, proposal, proposedBy: by, reason: "r", routerFailure: null });
  }
  /** `TurnFailureClaims.onContinued` (Continue or Switch accepted), or a read that finds the turn closed. */
  drop(runId: string, turnId: string) {
    if (this.states.get(runId)?.turnId === turnId) this.states.delete(runId);
  }
  /** AR-001: no state → "not made yet" (asking, rev 0) only for a usage-limit failure of this process, while its window lasts. */
  read(runId: string, f: Failure, nowMs: number): State {
    const held = this.states.get(runId);
    if (held && held.turnId === f.turnId) return held;
    const pick = { agentRunId: runId, turnId: f.turnId, proposal: history, proposedBy: "agent_history" as const, reason: "most used", routerFailure: null, revision: 0 };
    const askUntil = f.failedAtMs + TIME_LIMIT_MS;
    if (f.usageLimit && this.action === "propose" && f.failedAtMs >= this.startedAtMs && nowMs < askUntil) return { ...pick, status: "asking", askUntil };
    return { ...pick, status: "ready", askUntil: null };
  }
  size() { return this.states.size; }
}

describe("contract F after ARCH-REV-001", () => {
  const f1: Failure = { turnId: "t1", failedAtMs: 10_000, usageLimit: true };
  it("AR-001: an early read (before the listener) is asking with rev 0, so an application waits; then it gets the router's pick", () => {
    const server = new DraftProposals(1_000);
    expect(server.read("r1", f1, 10_500)).toMatchObject({ status: "asking", revision: 0 });
    server.open("r1", f1);
    server.settle("r1", "t1", grok, "model_router", true);
    expect(server.read("r1", f1, 40_000)).toMatchObject({ status: "ready", proposedBy: "model_router", proposal: grok });
  });
  it("AR-001: a failure from before this process started reads ready with the history pick (restart, D-24 c)", () => {
    const server = new DraftProposals(50_000);
    expect(server.read("r1", f1, 51_000)).toMatchObject({ status: "ready", proposedBy: "agent_history", routerFailure: null });
  });
  it("AR-001: routing off, or not a usage limit, or the window passed: ready with the history pick", () => {
    expect(new DraftProposals(1_000, "off").read("r1", f1, 10_500).status).toBe("ready");
    expect(new DraftProposals(1_000).read("r1", { ...f1, usageLimit: false }, 10_500).status).toBe("ready");
    expect(new DraftProposals(1_000).read("r1", f1, 10_000 + TIME_LIMIT_MS).status).toBe("ready");
  });
  it("AR-004: Continue or Switch after ready drops the state; the run's next failure replaces an undropped one", () => {
    const server = new DraftProposals(1_000);
    server.open("r1", f1); server.settle("r1", "t1", grok, "model_router", true);
    server.drop("r1", "t1");
    expect(server.size()).toBe(0);
    server.open("r1", f1); server.settle("r1", "t1", grok, "model_router", true); // closed by a new message: no drop call
    server.open("r1", { turnId: "t2", failedAtMs: 90_000, usageLimit: true });
    expect(server.size()).toBe(1);
    expect(server.read("r1", { turnId: "t2", failedAtMs: 90_000, usageLimit: true }, 90_100)).toMatchObject({ turnId: "t2", status: "asking" });
  });
  it("AR-007 (a): the wire carries no ask_until; revisions still order the card", () => {
    const server = new DraftProposals(1_000);
    server.open("r1", f1); server.settle("r1", "t1", grok, "model_router", true);
    expect(server.published.map((w) => Object.keys(w).includes("ask_until"))).toEqual([false, false]);
    expect(server.published.map((w) => w.revision)).toEqual([1, 2]);
  });
});
