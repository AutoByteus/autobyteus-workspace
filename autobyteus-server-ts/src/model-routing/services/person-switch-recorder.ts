import { USAGE_LIMIT_ERROR_KIND } from "../../agent-execution/domain/agent-run-error-kind.js";
import type { TurnFailureRecord } from "../../agent-execution/turn-failures/turn-failure-records.js";
import type { ProposedLaunch, SwitchRecord } from "../domain/runtime-switch-types.js";
import { readModelRoutingMode } from "../model-routing-settings.js";
import type { ProposalLog } from "../stores/proposal-log.js";
import type { RunFailureFacts, RunRootRef } from "./switch-proposals.js";

/** Equal settings, `null` and `{}` alike (both mean the model's defaults). */
const sameSettings = (left: Readonly<Record<string, unknown>> | null, right: Readonly<Record<string, unknown>> | null): boolean => {
  const canonical = (value: unknown): string => JSON.stringify(value, (_key, inner: unknown) =>
    inner && typeof inner === "object" && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
      : inner);
  return canonical(left ?? {}) === canonical(right ?? {});
};

/**
 * The one writer of a person's switch record (autobyteus-771 AR-009; contract § 7): after a committed switch from a failed
 * turn's card (the product's card through `FailedTurnContinuation`, an application's through its binding), while Model
 * Routing is effectively on and the turn failed on a usage limit. It records who proposed what the card preselected and
 * whether the person took it (runtime, model and settings equal); both null when no proposal was stored (V7). A switch
 * with no failure behind it (the header, Settings) has no `turnId` and is never recorded (V20).
 */
export class PersonSwitchRecorder {
  private readonly now: () => Date;

  constructor(private readonly dependencies: Readonly<{
    log: Pick<ProposalLog, "latestFor">;
    switchRecords: Readonly<{ record(record: SwitchRecord): Promise<void> }>;
    failureOf(memoryDir: string, turnId: string): TurnFailureRecord | null;
    facts: RunFailureFacts;
    now?: () => Date;
  }>) {
    this.now = dependencies.now ?? (() => new Date());
  }

  async record(input: Readonly<{ root: RunRootRef; agentRunId: string; turnId: string; to: ProposedLaunch }>): Promise<void> {
    if (!readModelRoutingMode().enabled) return;
    const facts = await this.dependencies.facts.of(input.root, input.agentRunId);
    const failure = facts ? this.dependencies.failureOf(facts.memoryDir, input.turnId) : null;
    if (!facts || failure?.errorKind !== USAGE_LIMIT_ERROR_KIND) return;
    const stored = await this.dependencies.log.latestFor(input.agentRunId, input.turnId);
    const proposal = stored?.proposal ?? null;
    const accepted = proposal ? proposal.runtimeKind === input.to.runtimeKind && proposal.llmModelIdentifier === input.to.llmModelIdentifier
      && sameSettings(proposal.llmConfig, input.to.llmConfig) : null;
    await this.dependencies.switchRecords.record({
      at: this.now().toISOString(), agentRunId: input.agentRunId, agentDefinitionId: facts.agentDefinitionId,
      from: { runtimeKind: failure.runtimeKind, llmModelIdentifier: failure.llmModelIdentifier },
      to: { runtimeKind: input.to.runtimeKind, llmModelIdentifier: input.to.llmModelIdentifier, llmConfig: input.to.llmConfig },
      chosenBy: "person", reason: null, routerFailure: stored?.routerFailure ?? null, outcome: "switched",
      proposedBy: proposal ? stored!.proposedBy : null, accepted,
    });
  }
}
