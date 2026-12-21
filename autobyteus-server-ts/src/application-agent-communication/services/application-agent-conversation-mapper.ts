import { applicationErrorText } from "autobyteus-ts/secrets/key-problem.js";
import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import type {
  ApplicationAgentConversationEntry,
  ApplicationAgentConversationEntryV2,
  ApplicationAgentToolOutcome,
} from "@autobyteus/application-sdk-contracts";
import { USAGE_LIMIT_ERROR_KIND } from "../../agent-execution/domain/agent-run-error-kind.js";
import { CONTINUE_TEXT } from "../../agent-execution/domain/continue-notice-text.js";
import {
  FAILED_TURN_CONTINUE_SENDER_ID, RUNTIME_HANDOVER_NOTICE_SENDER_ID, USAGE_LIMIT_NOTICE_SENDER_ID,
} from "../../agent-execution/domain/system-task-notification-senders.js";
import { toApplicationToolArguments, toApplicationToolError } from "../../application-agent-streaming/domain/application-agent-tool-call-fields.js";
import type {
  HistoricalReplayEvent, HistoricalReplaySystemTaskNotificationEvent, HistoricalReplayToolEvent,
} from "../../run-history/projection/historical-replay-event-types.js";
import { HistoryCursorExpiredError, type HistoryPageAt, type HistoryRead } from "../../run-history/projection/history-window.js";
import { turnIdOfReplayTurnGroup } from "../../run-history/projection/historical-replay-event-identity.js";

const FINISHED_TOOL_OUTCOMES: Readonly<Partial<Record<HistoricalReplayToolEvent["status"], ApplicationAgentToolOutcome>>> = {
  success: "SUCCEEDED",
  error: "FAILED",
  denied: "DENIED",
  interrupted: "INTERRUPTED",
};

const atOf = (ts: number | null): string | null => (typeof ts === "number" && Number.isFinite(ts) ? new Date(ts * 1000).toISOString() : null);

/** The page's run's open failure: its turn (`null`: none) and, for a usage limit, when it resets. */
export type ApplicationAgentOpenFailure = Readonly<{ turnId: string | null; resetsAt: string | null }>;

/**
 * The conversation read's mapping (autobyteus-789 DS-F3, contract B): stored replay events → chat entries, and the page
 * cursor, which wraps the history's cursor with the page's first turn (the history window pages before that turn).
 */
export class ApplicationAgentConversationMapper {
  /**
   * Entries, oldest first. A person's messages (agent-to-agent deliveries are left out), the agent's reply text, tool
   * calls (arguments by the event size rule; a call not finished is `RUNNING` only in the current turn of a working run,
   * otherwise `INTERRUPTED`: its turn ended without finishing it) and turn failures. Reasoning, compaction and system
   * notices are not exposed.
   */
  toEntries(read: HistoryRead, current: Readonly<{ working: boolean; newest: boolean }>): ApplicationAgentConversationEntry[] {
    const runningTurnId = this.runningTurnOf(read, current);
    return read.replay.flatMap((event) => this.toEntry(event, runningTurnId) ?? []);
  }

  /**
   * Version 2's entries (autobyteus-844 contract A): as version 1, and each failure with the launch it failed on and whether
   * it is the open one, and the platform's two notices (the runtime-switch marker and a continue).
   */
  toEntriesWithSwitching(
    read: HistoryRead,
    current: Readonly<{ working: boolean; newest: boolean }>,
    open: ApplicationAgentOpenFailure,
  ): ApplicationAgentConversationEntryV2[] {
    const runningTurnId = this.runningTurnOf(read, current);
    return read.replay.flatMap((event): ApplicationAgentConversationEntryV2 | ApplicationAgentConversationEntryV2[] => {
      if (event.kind === "system_task_notification") return this.toNotice(event) ?? [];
      if (event.kind !== "turn_failure") return this.toEntry(event, runningTurnId) as ApplicationAgentConversationEntryV2 | null ?? [];
      const usageLimit = event.errorKind === USAGE_LIMIT_ERROR_KIND;
      const continuable = event.turnId === open.turnId;
      return {
        entryId: event.eventId, turnId: event.turnGroupId, at: atOf(event.ts), kind: "TURN_FAILURE", message: applicationErrorText(event.message, event.keyProblem),
        failure: {
          runtimeKind: event.runtimeKind, llmModelIdentifier: event.llmModelIdentifier, runtimeName: agentRuntimeName(event.runtimeKind),
          usageLimit, resetsAt: continuable && usageLimit ? open.resetsAt : null, continuable,
        },
      };
    });
  }

  /**
   * The page's `earlier`: `null` at the start of the history. It names the page's first turn by its turn ID (the history
   * window's `beforeTurnId`), not by its replay group; a page whose first rows have no turn has no earlier page.
   */
  toCursor(read: HistoryRead): string | null {
    const firstGroup = read.replay.find((event) => "turnGroupId" in event)?.turnGroupId ?? null;
    const firstTurnId = firstGroup === null ? null : turnIdOfReplayTurnGroup(firstGroup);
    if (!read.earlier || !firstTurnId) return null;
    const page: HistoryPageAt = { before: read.earlier, beforeTurnId: firstTurnId };
    return Buffer.from(JSON.stringify(page), "utf8").toString("base64url");
  }

  /** A page's request from its cursor. One that is not this mapper's is read as expired: the page reads the newest again. */
  fromCursor(cursor: string): HistoryPageAt {
    let value: unknown = null;
    try { value = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")); } catch { /* not a cursor */ }
    const page = value as Partial<HistoryPageAt> | null;
    if (!page || typeof page.before !== "string" || typeof page.beforeTurnId !== "string") throw new HistoryCursorExpiredError();
    return { before: page.before, beforeTurnId: page.beforeTurnId };
  }

  private runningTurnOf(read: HistoryRead, current: Readonly<{ working: boolean; newest: boolean }>): string | null {
    const lastTurnId = [...read.replay].reverse().find((event) => "turnGroupId" in event)?.turnGroupId ?? null;
    return current.working && current.newest ? lastTurnId : null;
  }

  /**
   * A platform notice the chat shows; every other system notice stays out. Model Routing's continue shares its sender with
   * the "no runtime can run" notice, so it is told by its text.
   */
  private toNotice(event: HistoricalReplaySystemTaskNotificationEvent): ApplicationAgentConversationEntryV2 | null {
    const base = { entryId: event.eventId, turnId: event.turnGroupId, at: atOf(event.ts), kind: "NOTICE" as const };
    if (event.senderId === RUNTIME_HANDOVER_NOTICE_SENDER_ID) return { ...base, notice: "MODEL_CHANGED", text: event.content };
    const continued = event.senderId === FAILED_TURN_CONTINUE_SENDER_ID
      || (event.senderId === USAGE_LIMIT_NOTICE_SENDER_ID && event.content === CONTINUE_TEXT);
    // The sentence is the agent's instruction, not the person's: the row shows its label only.
    return continued ? { ...base, notice: "CONTINUED", text: "" } : null;
  }

  private toEntry(event: HistoricalReplayEvent, runningTurnId: string | null): ApplicationAgentConversationEntry | null {
    if (event.kind === "system_instruction") return null;
    const base = { entryId: event.eventId, turnId: event.turnGroupId, at: atOf(event.ts) };
    switch (event.kind) {
      case "message":
        if (!event.content) return null;
        if (event.role === "user") return event.senderId ? null : { ...base, kind: "USER_MESSAGE", text: event.content };
        return event.role === "assistant" ? { ...base, kind: "AGENT_TEXT", text: event.content } : null;
      case "tool": {
        const outcome = FINISHED_TOOL_OUTCOMES[event.status]
          ?? (event.turnGroupId === runningTurnId ? "RUNNING" : "INTERRUPTED");
        return {
          ...base, kind: "TOOL_CALL", invocationId: event.invocationId, toolName: event.toolName,
          arguments: toApplicationToolArguments(event.toolArgs), outcome,
          error: outcome === "FAILED" || outcome === "DENIED" ? toApplicationToolError(event.toolError) : null,
        };
      }
      case "turn_failure":
        return { ...base, kind: "TURN_FAILURE", message: applicationErrorText(event.message, event.keyProblem) };
      default:
        return null;
    }
  }
}
