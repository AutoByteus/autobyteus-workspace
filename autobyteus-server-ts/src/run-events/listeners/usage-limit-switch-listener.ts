import { randomUUID } from "node:crypto";
import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY } from "autobyteus-ts/agent/message/system-task-notification-metadata.js";
import { presentAsNoticeMetadata } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { CONTINUE_TEXT } from "../../agent-execution/domain/continue-notice-text.js";
import { resetTimeText } from "../../agent-execution/domain/runtime-switch.js";
import { USAGE_LIMIT_NOTICE_SENDER_ID } from "../../agent-execution/domain/system-task-notification-senders.js";
import type { AgentRunInputOptions } from "../../agent-execution/input/agent-run-input-contract.js";
import { presentAsNoticePostOptions } from "../../agent-execution/input/post-as-notice.js";
import type { TurnFailureStore } from "../../agent-execution/turn-failures/turn-failure-store.js";
import type { RunEvent, UsageLimitReachedData } from "../run-event-types.js";
import type { ExhaustedModel } from "./runtime-exhaustion-view.js";

type Launch = Readonly<{ runtimeKind: string; llmModelIdentifier: string }>;
type ChosenBy = "model_router" | "agent_history" | "node_fallback";

/** The run's agent, as the switch needs it (from the live run and its agent definition). */
export type SwitchSubject = Readonly<{ agentDefinitionId: string; agentName: string; agentDescription: string | null }>;

/** The chooser's answer (`FallbackChooser.choose`, read structurally). */
export type SwitchChoice =
  | Readonly<{ kind: "chosen"; launch: Launch; chosenBy: ChosenBy; reason: string; routerFailure: string | null }>
  | Readonly<{ kind: "no_fallback"; routerFailure: string | null }>;

/** The switch action's request and outcome (`LiveAgentRoots.switchAgentRuntime`, read structurally). */
export type SwitchAction = Readonly<{
  from: Launch;
  launch: Launch & Readonly<{ llmConfig: null }>;
  cause: Readonly<{ kind: "usage_limit"; resetAt: string | null; chosenBy: ChosenBy; reason: string | null }>;
  notice: AgentInputUserMessage;
  postOptions: AgentRunInputOptions;
}>;
export type SwitchActionOutcome = Readonly<{ kind: "switched" }> | Readonly<{ kind: "not_quiet" }> | Readonly<{ kind: "already_switched" }>
  | Readonly<{ kind: "switched_not_posted"; reason: string }> | Readonly<{ kind: "failed"; reason: string }>;

/** One C-2 line (`SwitchRecordLog.record`, read structurally). */
export type HandledSwitch = Readonly<{
  at: string; agentRunId: string; agentDefinitionId: string; from: Launch; to: Launch | null; chosenBy: ChosenBy | null;
  reason: string | null; routerFailure: string | null; outcome: "switched" | "no_fallback" | "switch_failed";
}>;

/** A notice shown in the run's conversation (published by the run, so it is recorded with its turn). */
export type ShownNotice = Readonly<{ text: string; messageId?: string; turnId?: string | null }>;

/**
 * R-18: the Error notice when nothing is usable (R-17 makes that the only no-fallback case): every exhausted runtime with
 * when it is usable again (its earliest known reset), or "for about an hour" when it gave none; then where to go.
 */
export const noFallbackText = (exhausted: readonly ExhaustedModel[]): string => {
  const earliest = new Map<string, string | null>();
  for (const model of exhausted) {
    const known = earliest.get(model.runtimeKind);
    const until = model.resetKnown ? model.until : null;
    if (known === undefined || (until && (!known || Date.parse(until) < Date.parse(known)))) earliest.set(model.runtimeKind, until ?? known ?? null);
  }
  const listed = [...earliest.entries()].map(([runtimeKind, until]) =>
    `${agentRuntimeName(runtimeKind)} ${until ? `until ${resetTimeText(until)}` : "for about an hour"}`);
  return `${listed.length ? `Usage limits reached: ${listed.join("; ")}.` : "A usage limit was reached."} `
    + "No other runtime can run now. Choose one in the run's Settings to continue.";
};

/**
 * The switch policy (autobyteus-646 DS-003, REQ-004..008): on `usage_limit_reached`, while Model Routing is on, it chooses
 * where the run's agent continues (the router, then history), has the agent's root switch it (a quiet stop, the pending
 * switch with its cause, the continue message as a system input that shows no row), and records the outcome (C-2). With
 * nothing usable it shows one Error notice. Whether the run is already switched is the root's to say, from the run's own
 * state (R-12: no longer on the failed launch, or a switch pending): then nothing is recorded. A root that finds the agent
 * still in its turn is asked once more after the run's next idle status.
 *
 * One claim per failure (autobyteus-83 DEC-016): before it chooses, the listener claims the run's open failed turn, the same
 * claim the user's Continue takes; a failure the user already continued is left alone, and a claim is kept only when the
 * switch took (then the failure is continued); it is given back on every other end, so the user's Continue still works.
 */
export class UsageLimitSwitchListener {
  constructor(private readonly dependencies: Readonly<{
    /** The one Model Routing switch (`readModelRoutingEnabled`, autobyteus-675), read at each event. */
    enabled(): boolean;
    describeRun(agentRunId: string): Promise<SwitchSubject | null>;
    chooser: Readonly<{ choose(request: Readonly<{ agentDefinitionId: string; agentName: string; agentDescription: string | null; why: UsageLimitReachedData }>): Promise<SwitchChoice> }>;
    switcher: Readonly<{ switchAgentRuntime(agentRunId: string, action: SwitchAction): Promise<SwitchActionOutcome> }>;
    /** The run's open failed turn's one claim, shared with the user's Continue (autobyteus-83 DEC-016). */
    claims: Pick<TurnFailureStore, "claimOpen" | "markContinued" | "release">;
    /** Resolves true at the run's next idle status, false when it does not come in time. */
    nextIdle(agentRunId: string): Promise<boolean>;
    exhaustion: Readonly<{ exhaustedNow(): readonly ExhaustedModel[] }>;
    showNotice(agentRunId: string, notice: ShownNotice): Promise<void>;
    records: Readonly<{ record(record: HandledSwitch): Promise<void> }>;
    now?: () => Date;
  }>) {}

  /** The hub's listener. */
  async handle(event: RunEvent<"usage_limit_reached">): Promise<void> {
    const agentRunId = event.agentRunId;
    if (!this.dependencies.enabled()) {
      console.info(`Usage limit switch: Model Routing is off; agent run '${agentRunId}' stays in Error.`);
      return;
    }
    await this.switchRun(event);
  }

  private async switchRun(event: RunEvent<"usage_limit_reached">): Promise<void> {
    const { agentRunId } = event;
    const claim = await this.dependencies.claims.claimOpen(agentRunId);
    if (claim.kind === "already_continued") {
      console.info(`Usage limit switch: the failed turn of agent run '${agentRunId}' was already continued; nothing to switch.`);
      return;
    }
    // `not_continuable`: no open failed turn is recorded for the run (nothing to claim): the switch goes on as it always did.
    const turnId = claim.kind === "claimed" ? claim.turnId : null;
    let switched = false;
    try {
      switched = await this.chooseAndSwitch(event);
    } finally {
      if (turnId !== null) {
        if (switched) await this.dependencies.claims.markContinued(agentRunId, turnId);
        else this.dependencies.claims.release(agentRunId, turnId);
      }
    }
  }

  /** Chooses where the run's agent continues and has its root switch it; true when the switch took (the continue was posted). */
  private async chooseAndSwitch(event: RunEvent<"usage_limit_reached">): Promise<boolean> {
    const { agentRunId, data: why } = event;
    const subject = await this.dependencies.describeRun(agentRunId);
    if (!subject) {
      console.info(`Usage limit switch: agent run '${agentRunId}' is no longer live; nothing to switch.`);
      return false;
    }
    const from: Launch = { runtimeKind: why.runtimeKind, llmModelIdentifier: why.llmModelIdentifier };
    const choice = await this.dependencies.chooser.choose({
      agentDefinitionId: subject.agentDefinitionId, agentName: subject.agentName, agentDescription: subject.agentDescription, why,
    });
    const base = { agentRunId, agentDefinitionId: subject.agentDefinitionId, from, routerFailure: choice.routerFailure };
    if (choice.kind === "no_fallback") {
      console.info(`Usage limit switch: no usable runtime for agent run '${agentRunId}'${choice.routerFailure ? ` (router: ${choice.routerFailure})` : ""}; it stays in Error.`);
      await this.dependencies.showNotice(agentRunId, { text: noFallbackText(this.dependencies.exhaustion.exhaustedNow()) })
        .catch((error: unknown) => console.warn(`Usage limit switch: the notice of agent run '${agentRunId}' could not be shown: ${String(error)}`));
      await this.record({ ...base, to: null, chosenBy: null, reason: null, outcome: "no_fallback" });
      return false;
    }
    const action = (): SwitchAction => {
      // R-10: an ordinary SYSTEM input (the hand-over preface combines into it on the same turn), presented as a notice:
      // memory records it as one, and the run publishes it once forwarded.
      const notice = new AgentInputUserMessage(CONTINUE_TEXT, SenderType.SYSTEM, null, {
        sender_id: USAGE_LIMIT_NOTICE_SENDER_ID,
        message_id: randomUUID(),
        [SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY]: true,
        ...presentAsNoticeMetadata({ senderId: USAGE_LIMIT_NOTICE_SENDER_ID }),
      });
      return {
        from,
        launch: { ...choice.launch, llmConfig: null },
        cause: { kind: "usage_limit", resetAt: why.resetAt, chosenBy: choice.chosenBy, reason: choice.chosenBy === "model_router" ? choice.reason : null },
        notice,
        // An input presented as a notice: the run shows its notice in the turn it enters, with the message's id (C-3).
        postOptions: presentAsNoticePostOptions(notice),
      };
    };
    let outcome = await this.attempt(agentRunId, action());
    if (outcome.kind === "not_quiet") {
      outcome = await this.dependencies.nextIdle(agentRunId)
        ? await this.attempt(agentRunId, action())
        : { kind: "failed", reason: "its turn did not end in time" };
    }
    const target = `${choice.launch.runtimeKind} · ${choice.launch.llmModelIdentifier} (${choice.chosenBy})`;
    if (outcome.kind === "already_switched") {
      console.info(`Usage limit switch: agent run '${agentRunId}' is no longer on ${from.runtimeKind} · ${from.llmModelIdentifier}, or a switch is pending; nothing to switch.`);
      return false;
    }
    if (outcome.kind === "switched") console.info(`Usage limit switch: agent run '${agentRunId}' switched to ${target}.`);
    else console.warn(`Usage limit switch: agent run '${agentRunId}' was not switched to ${target}: ${outcome.kind === "failed" || outcome.kind === "switched_not_posted" ? outcome.reason : "it was not quiet"}.`);
    await this.record({ ...base, to: choice.launch, chosenBy: choice.chosenBy, reason: choice.reason,
      outcome: outcome.kind === "switched" ? "switched" : "switch_failed" });
    return outcome.kind === "switched";
  }

  private attempt(agentRunId: string, action: SwitchAction): Promise<SwitchActionOutcome> {
    return this.dependencies.switcher.switchAgentRuntime(agentRunId, action)
      .catch((error: unknown) => ({ kind: "failed" as const, reason: error instanceof Error ? error.message : String(error) }));
  }

  private async record(record: Omit<HandledSwitch, "at">): Promise<void> {
    await this.dependencies.records.record({ at: (this.dependencies.now?.() ?? new Date()).toISOString(), ...record })
      .catch((error: unknown) => console.warn(`Usage limit switch: the switch record of agent run '${record.agentRunId}' could not be written: ${String(error)}`));
  }
}
