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
import type { TurnFailureClaims } from "../../agent-execution/turn-failures/turn-failure-claims.js";
import type { RunEvent, UsageLimitReachedData } from "../run-event-types.js";


type Launch = Readonly<{ runtimeKind: string; llmModelIdentifier: string }>;
type LaunchWithSettings = Launch & Readonly<{ llmConfig: Readonly<Record<string, unknown>> }>;
type ChosenBy = "model_router" | "agent_history" | "node_fallback";

/**
 * The run's agent, as the listener needs it (from the live run and its agent definition): who it is, which kind of run
 * holds it (AR-004, AR-014: a collaboration root's, or an application's), and its workspace.
 */
export type UsageLimitSubject = Readonly<{
  agentDefinitionId: string; agentName: string; agentDescription: string | null;
  runKind: "root_held" | "application_owned";
  workspaceRootPath: string;
}>;

/** The chooser's answer (`FallbackChooser.choose`, read structurally). */
export type SwitchChoice =
  | Readonly<{ kind: "chosen"; launch: LaunchWithSettings; chosenBy: ChosenBy; reason: string; routerFailure: { code: string; detail: string | null } | null }>
  | Readonly<{ kind: "no_fallback"; blockedNow: readonly BlockedModel[]; routerFailure: { code: string; detail: string | null } | null }>;

/** The switch action's request and outcome (`LiveAgentRoots.switchAgentRuntime`, read structurally). */
export type SwitchAction = Readonly<{
  from: Launch;
  /** The chosen launch; `llmConfig` null when it has no settings (the model's defaults, as a run stores them). */
  launch: Launch & Readonly<{ llmConfig: Readonly<Record<string, unknown>> | null }>;
  cause: Readonly<{ kind: "usage_limit"; resetAt: string | null; chosenBy: ChosenBy; reason: string | null }>;
  notice: AgentInputUserMessage;
  postOptions: AgentRunInputOptions;
}>;
export type SwitchActionOutcome = Readonly<{ kind: "switched" }> | Readonly<{ kind: "not_quiet" }> | Readonly<{ kind: "already_switched" }>
  | Readonly<{ kind: "switched_not_posted"; reason: string }> | Readonly<{ kind: "failed"; reason: string }>;

/** A notice shown in the run's conversation (published by the run, so it is recorded with its turn). */
export type ShownNotice = Readonly<{ text: string; messageId?: string; turnId?: string | null }>;

type BlockedModel = Launch & { until: string | null };

export const noFallbackText = (blocked: readonly BlockedModel[]): string => {
  const listed = blocked.map(({ runtimeKind, llmModelIdentifier, until }) =>
    `${agentRuntimeName(runtimeKind)} · ${llmModelIdentifier} ${until ? `until ${resetTimeText(until)}` : "(reset not reported)"}`);
  return `${listed.length ? `Usage limits reached: ${listed.join("; ")}.` : "A usage limit was reached."} `
    + "No other runtime can run now. Choose one in the run's Settings to continue.";
};

/**
 * What happens at a usage limit (contract § 5, DS-A), while Model Routing is effectively on (the detector publishes only
 * then; the mode is read again here, at each event):
 * - a root-held run with auto-approve on switches by itself: the listener asks the chooser (the router, then history),
 *   has the agent's root switch it (a quiet stop, the pending switch with its cause, the continue message as a system
 *   input that shows a notice); with nothing usable it shows one Error notice. Whether the
 *   run is already switched is the root's to say (R-12); a root that finds the agent still in its turn is asked once more
 *   after the run's next idle status;
 * - otherwise (auto-approve off, or an application's run, which is never switched behind the app) it publishes a proposal for
 *   the failed turn's card (`proposals.propose`); only the person's tap switches.
 *
 * One claim per failure (autobyteus-83 DEC-016): before it switches, the listener claims the run's open failed turn, the
 * same claim the person's Continue takes; a failure the person already continued is left alone, and a claim is kept only
 * when the switch took (then the failure is continued); it is given back on every other end.
 */
export class UsageLimitListener {
  constructor(private readonly dependencies: Readonly<{
    /** Model Routing decides the action, shared with the failed-turn card. */
    actionFor(runKind: UsageLimitSubject["runKind"]): "off" | "switch" | "propose";
    describeRun(agentRunId: string): Promise<UsageLimitSubject | null>;
    /** The chooser, asked for the failure at `failedAt` (its time decides when the router's answer is due). */
    chooser: Readonly<{ choose(request: Readonly<{ agentDefinitionId: string; agentName: string; agentDescription: string | null;
      why: UsageLimitReachedData; workspaceRootPath: string }>, failedAt: string): Promise<SwitchChoice> }>;
    /** Stores the failed turn's proposal for its card (`SwitchProposals.propose`). */
    proposals: Readonly<{ propose(event: RunEvent<"usage_limit_reached">, agent: UsageLimitSubject): Promise<void> }>;
    switcher: Readonly<{ switchAgentRuntime(agentRunId: string, action: SwitchAction): Promise<SwitchActionOutcome> }>;
    /** The run's open failed turn's one claim, shared with the person's Continue (autobyteus-83 DEC-016). */
    claims: Pick<TurnFailureClaims, "claimOpen" | "markContinued" | "release">;
    /** Resolves true at the run's next idle status, false when it does not come in time. */
    nextIdle(agentRunId: string): Promise<boolean>;
    showNotice(agentRunId: string, notice: ShownNotice): Promise<void>;
  }>) {}

  /** The hub's listener. */
  async handle(event: RunEvent<"usage_limit_reached">): Promise<void> {
    const agentRunId = event.agentRunId;
    const subject = await this.dependencies.describeRun(agentRunId);
    if (!subject) {
      console.info(`Usage limit: agent run '${agentRunId}' is no longer live; nothing to propose or switch.`);
      return;
    }
    const action = this.dependencies.actionFor(subject.runKind);
    if (action === "off") {
      console.info(`Usage limit: Model Routing is off; agent run '${agentRunId}' stays in Error.`);
      return;
    }
    if (action === "switch") {
      await this.switchRun(event, subject);
      return;
    }
    await this.dependencies.proposals.propose(event, subject)
      .catch((error: unknown) => console.warn(`Usage limit: the proposal for agent run '${agentRunId}' could not be made: ${String(error)}`));
  }

  private async switchRun(event: RunEvent<"usage_limit_reached">, subject: UsageLimitSubject): Promise<void> {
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
      switched = await this.chooseAndSwitch(event, subject);
    } finally {
      if (turnId !== null) {
        if (switched) this.dependencies.claims.markContinued(agentRunId, turnId);
        else this.dependencies.claims.release(agentRunId, turnId);
      }
    }
  }

  /** Chooses where the run's agent continues and has its root switch it; true when the switch took (the continue was posted). */
  private async chooseAndSwitch(event: RunEvent<"usage_limit_reached">, subject: UsageLimitSubject): Promise<boolean> {
    const { agentRunId, data: why } = event;
    const from: Launch = { runtimeKind: why.runtimeKind, llmModelIdentifier: why.llmModelIdentifier };
    const choice = await this.dependencies.chooser.choose({
      agentDefinitionId: subject.agentDefinitionId, agentName: subject.agentName, agentDescription: subject.agentDescription, why,
      workspaceRootPath: subject.workspaceRootPath,
    }, event.at);
    if (choice.routerFailure) console.warn("Usage limit switch: router failed", choice.routerFailure.code, choice.routerFailure.detail);
    if (choice.kind === "no_fallback") {
      console.info(`Usage limit switch: no usable runtime for agent run '${agentRunId}'; it stays in Error.`);
      await this.dependencies.showNotice(agentRunId, { text: noFallbackText(choice.blockedNow) })
        .catch((error: unknown) => console.warn(`Usage limit switch: the notice of agent run '${agentRunId}' could not be shown: ${String(error)}`));
      return false;
    }
    const cause: SwitchAction["cause"] = {
      kind: "usage_limit", resetAt: why.resetAt, chosenBy: choice.chosenBy,
      reason: choice.chosenBy === "model_router" ? choice.reason : null,
    };
    const action = (): SwitchAction => {
      // R-10: an ordinary SYSTEM input (the hand-over preface combines into it on the same turn), presented as a notice:
      // memory records it as one, and the run publishes it once forwarded.
      const notice = new AgentInputUserMessage(CONTINUE_TEXT, SenderType.SYSTEM, null, {
        sender_id: USAGE_LIMIT_NOTICE_SENDER_ID,
        message_id: randomUUID(),
        [SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY]: true,
        ...presentAsNoticeMetadata({
          senderId: USAGE_LIMIT_NOTICE_SENDER_ID,
          details: { ...cause, kind: "runtime_switch", from, to: choice.launch },
        }),
      });
      return {
        from,
        launch: { ...choice.launch, llmConfig: Object.keys(choice.launch.llmConfig).length ? choice.launch.llmConfig : null },
        cause,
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
    return outcome.kind === "switched";
  }

  private attempt(agentRunId: string, action: SwitchAction): Promise<SwitchActionOutcome> {
    return this.dependencies.switcher.switchAgentRuntime(agentRunId, action)
      .catch((error: unknown) => ({ kind: "failed" as const, reason: error instanceof Error ? error.message : String(error) }));
  }
}
