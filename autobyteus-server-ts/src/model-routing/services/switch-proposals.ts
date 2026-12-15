import { USAGE_LIMIT_ERROR_KIND } from "../../agent-execution/domain/agent-run-error-kind.js";
import type { TurnFailureRecord } from "../../agent-execution/turn-failures/turn-failure-records.js";
import type { RunEvent } from "../../run-events/run-event-types.js";
import type { ProposedBy, ProposedLaunch } from "../domain/runtime-switch-types.js";
import { readModelRoutingMode, usageLimitAction } from "../model-routing-settings.js";
import type { ProposalLog } from "../stores/proposal-log.js";
import type { FallbackChooser } from "./fallback-chooser.js";

/** The router's answer is due this long after the failure; the card asks until `CARD_ASKS_FOR_MS` (contract § 5, § 6). */
export const ROUTER_DUE_AFTER_FAILURE_MS = 35_000;
export const CARD_ASKS_FOR_MS = 40_000;

/** A conversation's root, as the card holds it (an application's run passes `{kind: "agent", runId: agentRunId}`). */
export type RunRootRef = Readonly<{ kind: "agent" | "agent_team" | "agent_org"; runId: string }>;

/** A failed run's read-only facts, active or not (AR-007): its memory folder, definition, owner and workspace. */
export type RunFailureFacts = Readonly<{
  of(root: RunRootRef, agentRunId: string): Promise<Readonly<{ memoryDir: string; agentDefinitionId: string;
    applicationOwned: boolean; workspaceRootPath: string | null }> | null>;
}>;

/**
 * What the failed turn's card preselects (contract § 5): `asking` while the router is being asked (at most 40 s after the
 * failure), with the history pick meanwhile; `ready` with the stored proposal, or the history pick computed now. A `ready`
 * view with `proposal: null` means nothing is usable now.
 */
export type SwitchProposalView = Readonly<{
  proposal: ProposedLaunch | null;
  proposedBy: ProposedBy | null;
  reason: string | null;
  routerFailure: string | null;
}> & (Readonly<{ status: "ready" }> | Readonly<{ status: "asking"; askUntil: number }>);

/** The run's agent, as the listener described it (`describeRun`). */
export type ProposalSubject = Readonly<{
  agentDefinitionId: string; agentName: string; agentDescription: string | null;
  runKind: "root_held" | "application_owned"; workspaceRootPath: string;
}>;

/**
 * The switch proposals of failed turns (autobyteus-771): the one source of what a usage-limit card preselects, the same on
 * every screen and in an application's panel (UC-006). `propose` stores the chooser's proposal for the run's open failure
 * (the router while effectively on, else history), due at the failure's time + 35 s; `proposalFor` answers the card from
 * the stored proposal, or the history pick computed now. Both count from the failure record's `ts` (AR-002): after a late
 * classification that is the re-emitted record, so the window starts there. Nothing is held in memory.
 */
export class SwitchProposals {
  private readonly now: () => number;

  constructor(private readonly dependencies: Readonly<{
    chooser: Pick<FallbackChooser, "choose" | "fallbackLaunch">;
    log: Pick<ProposalLog, "append" | "latestFor">;
    /** The run's open failure, read without claiming it (`TurnFailureClaims.openFailureOf`). */
    failures: Readonly<{ openFailureOf(runId: string): Promise<TurnFailureRecord | null> }>;
    /** One turn's latest failure record in a memory folder (`turnFailureOf`). */
    failureOf(memoryDir: string, turnId: string): TurnFailureRecord | null;
    facts: RunFailureFacts;
    now?: () => number;
  }>) {
    this.now = dependencies.now ?? Date.now;
  }

  /** Stores the proposal for the run's open failure (V1, V2); none without an open failure (V21: no card exists). */
  async propose(event: RunEvent<"usage_limit_reached">, agent: ProposalSubject): Promise<void> {
    const failure = await this.dependencies.failures.openFailureOf(event.agentRunId);
    if (!failure) {
      console.info(`Usage limit: agent run '${event.agentRunId}' has no open failed turn; no proposal is stored.`);
      return;
    }
    const choice = await this.dependencies.chooser.choose({
      agentDefinitionId: agent.agentDefinitionId, agentName: agent.agentName, agentDescription: agent.agentDescription,
      why: event.data, workspaceRootPath: agent.workspaceRootPath,
    }, failure.ts * 1000 + ROUTER_DUE_AFTER_FAILURE_MS);
    await this.dependencies.log.append({
      at: new Date(this.now()).toISOString(), agentRunId: event.agentRunId, turnId: failure.turnId, agentDefinitionId: agent.agentDefinitionId,
      from: { runtimeKind: event.data.runtimeKind, llmModelIdentifier: event.data.llmModelIdentifier }, need: { kind: "usage_limit" },
      proposal: choice.kind === "chosen" ? choice.launch : null,
      proposedBy: choice.kind === "chosen" ? choice.chosenBy : null,
      reason: choice.kind === "chosen" ? choice.reason : null,
      routerFailure: choice.routerFailure,
    });
  }

  /** The card's preselection for one failed turn of `agentRunId` in `root` (DS-B). */
  async proposalFor(root: RunRootRef, agentRunId: string, turnId: string): Promise<SwitchProposalView> {
    const stored = await this.dependencies.log.latestFor(agentRunId, turnId);
    if (stored) {
      return Object.freeze({ status: "ready", proposal: stored.proposal, proposedBy: stored.proposedBy, reason: stored.reason, routerFailure: stored.routerFailure });
    }
    const facts = await this.dependencies.facts.of(root, agentRunId);
    if (!facts) return Object.freeze({ status: "ready", proposal: null, proposedBy: null, reason: null, routerFailure: null });
    const failure = this.dependencies.failureOf(facts.memoryDir, turnId);
    const failed = failure ? { runtimeKind: failure.runtimeKind, llmModelIdentifier: failure.llmModelIdentifier } : undefined;
    const pick = await this.dependencies.chooser.fallbackLaunch(facts.agentDefinitionId, true, failed);
    const choice = { proposal: pick?.launch ?? null, proposedBy: pick?.chosenBy ?? null, reason: pick?.reason ?? null, routerFailure: null };
    if (failure?.errorKind === USAGE_LIMIT_ERROR_KIND && usageLimitAction(readModelRoutingMode(), facts.applicationOwned) === "propose") {
      const askUntil = failure.ts * 1000 + CARD_ASKS_FOR_MS;
      if (this.now() < askUntil) return Object.freeze({ ...choice, status: "asking", askUntil });
    }
    return Object.freeze({ ...choice, status: "ready" });
  }

  /** The app picker cannot refresh an interim pick. Poll the same card until ready, never starting a new window (DEC-022). */
  async settledProposalFor(root: RunRootRef, agentRunId: string, turnId: string): Promise<SwitchProposalView> {
    let view = await this.proposalFor(root, agentRunId, turnId);
    while (view.status === "asking") {
      const remaining = view.askUntil - this.now();
      if (remaining > 0) await new Promise<void>((resolve) => setTimeout(resolve, Math.min(1_000, remaining)));
      view = await this.proposalFor(root, agentRunId, turnId);
    }
    return view;
  }
}
