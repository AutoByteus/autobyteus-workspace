// autobyteus-314 SR-009 prototype P-3 (DESIGN.md rule 13): contract F, synthetic data only, no product code.
// A draft of SwitchProposals' memory state and the web's merge rule, run through the races of the design walk.
type Launch = { runtimeKind: string; llmModelIdentifier: string; llmConfig: Record<string, unknown> };
type State = { turn_id: string; status: "asking" | "ready"; ask_until: number | null; proposal: Launch | null;
  proposed_by: "model_router" | "agent_history" | "node_fallback" | null; reason: string | null;
  router_failure: { code: string; detail: string | null } | null; revision: number };
const history: Launch = { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5", llmConfig: {} };
const grok: Launch = { runtimeKind: "grok_build", llmModelIdentifier: "grok-5", llmConfig: {} };

class DraftProposals {
  private states = new Map<string, State>();
  private revision = 0;
  readonly published: State[] = [];
  private set(state: Omit<State, "revision">): void {
    const next = { ...state, revision: ++this.revision };
    this.states.set(state.turn_id, next);
    this.published.push(next);
  }
  open(turnId: string, askUntil: number) {
    this.set({ turn_id: turnId, status: "asking", ask_until: askUntil, proposal: history, proposed_by: "agent_history", reason: "most used", router_failure: null });
  }
  settle(turnId: string, result: { proposal: Launch; by: "model_router" | "agent_history"; reason: string; failure: State["router_failure"] }, stillNeeded: boolean) {
    if (!stillNeeded) { this.states.delete(turnId); return; }
    this.set({ turn_id: turnId, status: "ready", ask_until: null, proposal: result.proposal, proposed_by: result.by, reason: result.reason, router_failure: result.failure });
  }
  read(turnId: string): State {
    return this.states.get(turnId) ?? { turn_id: turnId, status: "ready", ask_until: null, proposal: history, proposed_by: "agent_history", reason: "most used", router_failure: null, revision: 0 };
  }
}
/** The web's rule: keep the highest revision on the card. */
const merge = (card: State | null, incoming: State): State => (!card || incoming.revision > card.revision ? incoming : card);

describe("contract F", () => {
  it("asking then answered: two events, the card shows both in order", () => {
    const server = new DraftProposals();
    let card: State | null = null;
    server.open("t1", 1000); card = merge(card, server.published.at(-1)!);
    expect(card.status).toBe("asking");
    server.settle("t1", { proposal: grok, by: "model_router", reason: "Grok reports no limit.", failure: null }, true);
    card = merge(card, server.published.at(-1)!);
    expect(card).toMatchObject({ status: "ready", proposed_by: "model_router", proposal: grok, revision: 2 });
    expect(server.published).toHaveLength(2);
  });
  it("a slow read sent while asking, answered after the ready event, does not undo it", () => {
    const server = new DraftProposals();
    let card: State | null = null;
    server.open("t1", 1000);
    const slowRead = server.read("t1"); // sent now, arrives last
    card = merge(card, server.published.at(-1)!);
    server.settle("t1", { proposal: grok, by: "model_router", reason: "r", failure: null }, true);
    card = merge(card, server.published.at(-1)!);
    card = merge(card, slowRead);
    expect(card.status).toBe("ready");
  });
  it("the card reads before the listener made a state: revision 0, then the asking event wins", () => {
    const server = new DraftProposals();
    let card: State | null = merge(null, server.read("t1"));
    expect(card.revision).toBe(0);
    server.open("t1", 1000); card = merge(card, server.published.at(-1)!);
    expect(card.status).toBe("asking");
  });
  it("router failure: the history pick stays, with the code and detail", () => {
    const server = new DraftProposals();
    server.open("t1", 1000);
    server.settle("t1", { proposal: history, by: "agent_history", reason: "most used", failure: { code: "TURN_FAILED", detail: "The model is overloaded." } }, true);
    expect(server.read("t1")).toMatchObject({ status: "ready", proposed_by: "agent_history", router_failure: { code: "TURN_FAILED" } });
  });
  it("continued while choosing: the state is dropped, no event; a restart has no state", () => {
    const server = new DraftProposals();
    server.open("t1", 1000);
    server.settle("t1", { proposal: grok, by: "model_router", reason: "r", failure: null }, false);
    expect(server.published).toHaveLength(1);
    expect(server.read("t1").revision).toBe(0);
    expect(new DraftProposals().read("t2")).toMatchObject({ status: "ready", proposed_by: "agent_history", router_failure: null });
  });
});
