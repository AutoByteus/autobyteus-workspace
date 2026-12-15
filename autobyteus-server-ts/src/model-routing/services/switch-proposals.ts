import { USAGE_LIMIT_ERROR_KIND } from "../../agent-execution/domain/agent-run-error-kind.js";
import type { TurnFailureRecord } from "../../agent-execution/turn-failures/turn-failure-records.js";
import type { RunEvent } from "../../run-events/run-event-types.js";
import type { ProposedBy, ProposedLaunch } from "../domain/runtime-switch-types.js";
import { readModelRoutingMode, usageLimitAction } from "../model-routing-settings.js";
import type { ProposalLog } from "../stores/proposal-log.js";
import type { FallbackChooser } from "./fallback-chooser.js";

/** Leave five seconds for the history pick and storage, on the same clock as the card. */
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

/**
 * What the failed turn's card preselects (contract § 5): `asking` while the router is being asked (within the window
 * opened at failure), with the history pick meanwhile; `ready` with the stored proposal, or the history pick computed now. A `ready`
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
 * (the router while effectively on, else history), due before the card stops asking; `proposalFor` answers the card from
 * the stored proposal, or the history pick computed now. Both count from the failure record's `ts` (AR-002): after a late
 * classification that is the re-emitted record, so the window starts there. Nothing is held in memory.
 */
export class SwitchProposals {
  private readonly now: () => number;

  constructor(private readonly dependencies: Readonly<{
    chooser: Pick<FallbackChooser, "choose" | "fallbackLaunch">;
    log: Pick<ProposalLog, "append" | "latestFor" | "unanswered">;
    /** The run's open failure, read without claiming it (`TurnFailureClaims.openFailureOf`). */
    failures: Readonly<{ openFailureOf(runId: string): Promise<TurnFailureRecord | null> }>;
    /** One turn's latest failure record in a memory folder (`turnFailureOf`). */
    failureOf(memoryDir: string, turnId: string): TurnFailureRecord | null;
    facts: RunFailureFacts;
    now?: () => number;
  }>) {
    this.now = dependencies.now ?? Date.now;
  }

  /** Close interrupted requests before the listener starts. Runtimes may not be readable until the card opens. */
  async repairAfterRestart(): Promise<void> {
    const { log } = this.dependencies;
    for (const { agentRunId, turnId, agentDefinitionId, from, need } of await log.unanswered()) {
      await log.append({
        agentRunId, turnId, agentDefinitionId, from, need, at: new Date(this.now()).toISOString(), status: "ready",
        proposedBy: null, reason: null, routerFailure: "the server restarted before the Model Router answered",
      });
    }
  }

  /** Stores the proposal for the run's open failure (V1, V2); none without an open failure (V21: no card exists). */
  async propose(event: RunEvent<"usage_limit_reached">, agent: ProposalSubject): Promise<void> {
    const { timeLimitMs } = readModelRoutingMode();
    const failure = await this.dependencies.failures.openFailureOf(event.agentRunId);
    if (!failure) {
      console.info(`Usage limit: agent run '${event.agentRunId}' has no open failed turn; no proposal is stored.`);
      return;
    }
    const { askUntil, deadlineAt } = usageLimitWindow(failure.ts * 1000, timeLimitMs);
    const key = {
      agentRunId: event.agentRunId, turnId: failure.turnId, agentDefinitionId: agent.agentDefinitionId,
      from: { runtimeKind: event.data.runtimeKind, llmModelIdentifier: event.data.llmModelIdentifier }, need: { kind: "usage_limit" as const },
    };
    await this.dependencies.log.append({
      ...key, at: new Date(this.now()).toISOString(), status: "asking", askUntil,
      proposal: null, proposedBy: null, reason: null, routerFailure: null,
    });
    const stillNeeded = async () => (await this.dependencies.failures.openFailureOf(event.agentRunId))?.turnId === failure.turnId;
    const choice = await this.dependencies.chooser.choose({
      stillNeeded,
      agentDefinitionId: agent.agentDefinitionId, agentName: agent.agentName, agentDescription: agent.agentDescription,
      why: event.data, workspaceRootPath: agent.workspaceRootPath,
    }, deadlineAt);
    if (!await stillNeeded()) return;
    await this.dependencies.log.append({
      ...key, at: new Date(this.now()).toISOString(), status: "ready",
      proposal: choice.kind === "chosen" ? choice.launch : null,
      proposedBy: choice.kind === "chosen" ? choice.chosenBy : null,
      reason: choice.kind === "chosen" ? choice.reason : null,
      routerFailure: choice.routerFailure,
    });
  }

  /** The card's preselection for one failed turn of `agentRunId` in `root` (DS-B). */
  async proposalFor(root: RunRootRef, agentRunId: string, turnId: string): Promise<SwitchProposalView> {
    const stored = await this.dependencies.log.latestFor(agentRunId, turnId);
    if (stored && stored.status !== "asking" && stored.proposal !== undefined) {
      return Object.freeze({ status: "ready", proposal: stored.proposal, proposedBy: stored.proposedBy, reason: stored.reason, routerFailure: stored.routerFailure });
    }
    const routerFailure = stored?.routerFailure ?? null;
    const facts = await this.dependencies.facts.of(root, agentRunId);
    if (!facts) return Object.freeze({ status: "ready", proposal: null, proposedBy: null, reason: null, routerFailure });
    const failure = this.dependencies.failureOf(facts.memoryDir, turnId);
    const failed = failure ? { runtimeKind: failure.runtimeKind, llmModelIdentifier: failure.llmModelIdentifier } : undefined;
    const pick = await this.dependencies.chooser.fallbackLaunch(facts.agentDefinitionId, true, failed);
    const choice = { proposal: pick?.launch ?? null, proposedBy: pick?.chosenBy ?? null, reason: pick?.reason ?? null, routerFailure };
    let askUntil = stored?.askUntil;
    if (!stored && failure?.errorKind === USAGE_LIMIT_ERROR_KIND) {
      // The first card read may beat the listener to the log.
      const mode = readModelRoutingMode();
      if (usageLimitAction(mode, facts.applicationOwned) === "propose") {
        askUntil = usageLimitWindow(failure.ts * 1000, mode.timeLimitMs).askUntil;
      }
    }
    if (askUntil !== undefined) {
      if (this.now() < askUntil) return Object.freeze({ ...choice, status: "asking", askUntil });
      return Object.freeze({ ...choice, status: "ready", routerFailure: "the Model Router did not answer in time" });
    }
    return Object.freeze({ ...choice, status: "ready" });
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
