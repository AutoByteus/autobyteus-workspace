import { USAGE_LIMIT_ERROR_KIND } from "../../agent-execution/domain/agent-run-error-kind.js";
import type { TurnFailureRecord } from "../../agent-execution/turn-failures/turn-failure-records.js";
import type { RunEvent } from "../../run-events/run-event-types.js";
import type { ProposedBy, ProposedLaunch } from "../domain/runtime-switch-types.js";
import { readModelRoutingMode, usageLimitAction } from "../model-routing-settings.js";
import type { RouterFailure } from "../domain/router-request.js";
import type { FallbackChooser } from "./fallback-chooser.js";

/** Leave five seconds for the history pick and publication, on the same clock as the card. */
export const usageLimitWindow = (failedAtMs: number, timeLimitMs: number) => {
  const askUntil = failedAtMs + timeLimitMs;
  return { askUntil, deadlineAt: askUntil - 5_000 };
};

/** A conversation's root, as the card holds it (an application's run passes `{kind: "agent", runId: agentRunId}`). */
export type RunRootRef = Readonly<{ kind: "agent" | "agent_team" | "agent_org"; runId: string }>;

/** A failed run's read-only facts, active or not (AR-007): its memory folder, definition, owner and workspace. */
export type RunFailureFacts = Readonly<{
  of(root: RunRootRef, agentRunId: string): Promise<Readonly<{ memoryDir: string; agentDefinitionId: string;
    applicationOwned: boolean; workspaceRootPath: string | null }> | null>;
}>;

export type SwitchProposalView = Readonly<{
  turnId: string;
  revision: number;
  proposal: ProposedLaunch | null;
  proposedBy: ProposedBy | null;
  reason: string | null;
  routerFailure: RouterFailure | null;
}> & (Readonly<{ status: "ready"; askUntil: null }> | Readonly<{ status: "asking"; askUntil: number }>);

/** The run's agent, as the listener described it (`describeRun`). */
export type ProposalSubject = Readonly<{
  agentDefinitionId: string; agentName: string; agentDescription: string | null;
  runKind: "root_held" | "application_owned"; workspaceRootPath: string;
}>;

/** One transient suggestion per run. A read never creates state or starts a request. */
export class SwitchProposals {
  private readonly now: () => number;
  private readonly startedAt: number;
  private readonly current = new Map<string, SwitchProposalView>();

  constructor(private readonly dependencies: Readonly<{
    chooser: Pick<FallbackChooser, "choose" | "fallbackLaunch">;
    publish(runId: string, view: SwitchProposalView): Promise<void> | void;
    failures: Readonly<{ openFailureOf(runId: string): Promise<TurnFailureRecord | null> }>;
    failureOf(memoryDir: string, turnId: string): TurnFailureRecord | null;
    facts: RunFailureFacts;
    now?: () => number;
  }>) {
    this.now = dependencies.now ?? Date.now;
    this.startedAt = this.now();
  }

  dropFor(runId: string, turnId: string): void {
    if (this.current.get(runId)?.turnId === turnId) this.current.delete(runId);
  }

  private update(runId: string, state: SwitchProposalView): void {
    this.current.set(runId, state);
    // A disconnected stream must not prevent routing or delay it past its deadline.
    void this.publish(runId, state);
  }

  private async publish(runId: string, state: SwitchProposalView): Promise<void> {
    try { await this.dependencies.publish(runId, state); }
    catch (error) { console.warn("Switch proposal: could not publish update", error); }
  }

  private async interim(agentDefinitionId: string, failure: TurnFailureRecord | null) {
    const pick = await this.dependencies.chooser.fallbackLaunch(agentDefinitionId, true,
      failure ? { runtimeKind: failure.runtimeKind, llmModelIdentifier: failure.llmModelIdentifier } : undefined);
    return { proposal: pick?.launch ?? null, proposedBy: pick?.chosenBy ?? null, reason: pick?.reason ?? null, routerFailure: null };
  }

  async propose(event: RunEvent<"usage_limit_reached">, agent: ProposalSubject): Promise<void> {
    const { agentRunId: id } = event;
    const { timeLimitMs } = readModelRoutingMode();
    const open = () => this.dependencies.failures.openFailureOf(id);
    const failure = await open();
    if (!failure) return;
    const { turnId } = failure;
    const { askUntil, deadlineAt } = usageLimitWindow(failure.ts * 1000, timeLimitMs);
    const pick = await this.interim(agent.agentDefinitionId, failure);
    if ((await open())?.turnId !== turnId) return;
    const previous = this.current.get(id);
    const revision = previous?.turnId === turnId ? previous.revision + 1 : 1;
    const asking = { ...pick, turnId, status: "asking" as const, askUntil, revision };
    this.update(id, asking);
    const stillNeeded = async () => (await open())?.turnId === turnId && this.current.get(id) === asking;
    const choice = await this.dependencies.chooser.choose({
      stillNeeded, agentDefinitionId: agent.agentDefinitionId, agentName: agent.agentName,
      agentDescription: agent.agentDescription, why: event.data, workspaceRootPath: agent.workspaceRootPath,
    }, deadlineAt);
    const needed = await stillNeeded();
    if (this.current.get(id) !== asking) return;
    if (!needed) return this.dropFor(id, turnId);
    this.update(id, {
      status: "ready", askUntil: null, turnId, revision: revision + 1,
      proposal: choice.kind === "chosen" ? choice.launch : null,
      proposedBy: choice.kind === "chosen" ? choice.chosenBy : null,
      reason: choice.kind === "chosen" ? choice.reason : null,
      routerFailure: choice.routerFailure,
    });
  }

  async proposalFor(root: RunRootRef, agentRunId: string, turnId: string): Promise<SwitchProposalView> {
    const facts = await this.dependencies.facts.of(root, agentRunId);
    const ready = { turnId, revision: 0, status: "ready" as const, askUntil: null };
    if (!facts) return { ...ready, proposal: null, proposedBy: null, reason: null, routerFailure: null };
    const failure = this.dependencies.failureOf(facts.memoryDir, turnId);
    const state = this.current.get(agentRunId);
    if (!failure) this.dropFor(agentRunId, turnId);
    else if (state?.turnId === turnId) return state;

    const pick = await this.interim(facts.agentDefinitionId, failure);
    if (failure?.errorKind === USAGE_LIMIT_ERROR_KIND && failure.ts * 1000 >= this.startedAt) {
      const mode = readModelRoutingMode();
      const { askUntil } = usageLimitWindow(failure.ts * 1000, mode.timeLimitMs);
      if (this.now() < askUntil && usageLimitAction(mode, facts.applicationOwned) === "propose") {
        return { ...pick, turnId, revision: 0, status: "asking", askUntil };
      }
    }
    return { ...ready, ...pick };
  }

  /** The app picker cannot refresh. Give it the current pick after at most one minute from the read (DEC-031). */
  async settledProposalFor(root: RunRootRef, agentRunId: string, turnId: string): Promise<SwitchProposalView> {
    const waitUntil = this.now() + 60_000;
    let view = await this.proposalFor(root, agentRunId, turnId);
    while (view.status === "asking") {
      const remaining = Math.min(view.askUntil, waitUntil) - this.now();
      if (remaining <= 0) break;
      await new Promise<void>((resolve) => setTimeout(resolve, Math.min(1_000, remaining)));
      view = await this.proposalFor(root, agentRunId, turnId);
    }
    return view;
  }
}
