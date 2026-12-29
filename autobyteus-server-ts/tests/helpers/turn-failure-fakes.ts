import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { vi } from "vitest";
import { RawTraceItem } from "autobyteus-ts/memory/models/raw-trace-item.js";
import { RunMemoryFileStore } from "autobyteus-ts/memory/store/run-memory-file-store.js";
import { TURN_FAILURE_TRACE_TYPE } from "autobyteus-ts/memory/turn-failure-trace.js";
import { FailedTurnContinuation } from "../../src/agent-collaboration/execution/services/failed-turn-continuation.js";
import { RUNTIME_SWITCH_MARKER_TURN_ID } from "../../src/agent-execution/domain/runtime-switch.js";
import { TurnFailureClaims } from "../../src/agent-execution/turn-failures/turn-failure-claims.js";
import { AgentRunMemoryRecorder } from "../../src/agent-memory/services/agent-run-memory-recorder.js";
import { ACCOUNT_CHANGE_NOTICE_SENDER_ID, RUNTIME_CHANGE_NOTICE_SENDER_ID, FAILED_TURN_CONTINUE_SENDER_ID, USAGE_LIMIT_NOTICE_SENDER_ID } from "../../src/agent-execution/domain/system-task-notification-senders.js";

/**
 * autobyteus-83 (SR-009..SR-011): a run's failed turns are `turn_failure` records of its raw traces. A test that needs them
 * builds the run's memory directory here, record by record, in the order the memory recorder writes them (a failed turn's
 * own records, then its `turn_failure`), through the same `RunMemoryFileStore` the reader reads with. It writes the file
 * the product writes, not a copy of the reader's view of it.
 */
export type FailureFields = Readonly<{
  message?: string;
  code?: string;
  errorKind?: "usage_limit" | null;
  runtimeKind?: string;
  llmModelIdentifier?: string;
}>;

export class RunTraceFixture {
  readonly dir: string;
  readonly store: RunMemoryFileStore;
  private clock = 1_000;

  /** A new temporary run directory, or `dir` when the test already made the run's folder (a Team member's). */
  constructor(prefix = "turn-failure-traces-", dir?: string) {
    this.dir = dir ?? fs.mkdtempSync(path.join(os.tmpdir(), prefix));
    this.store = new RunMemoryFileStore(this.dir);
  }

  cleanup(): void {
    fs.rmSync(this.dir, { recursive: true, force: true });
  }

  private append(turnId: string, traceType: string, extra: Partial<ConstructorParameters<typeof RawTraceItem>[0]> = {}): this {
    this.clock += 1;
    this.store.appendRawTrace(new RawTraceItem({
      id: `rt_${this.clock}`, ts: this.clock, turnId, seq: this.clock, traceType, content: `${traceType} of ${turnId}`,
      sourceEvent: "test", ...extra,
    }));
    return this;
  }

  user(turnId: string, content = "hello"): this {
    return this.append(turnId, "user", { content, sourceEvent: "USER_MESSAGE" });
  }

  assistant(turnId: string, content = "answer"): this {
    return this.append(turnId, "assistant", { content, sourceEvent: "TURN_COMPLETED" });
  }

  reasoning(turnId: string): this {
    return this.append(turnId, "reasoning");
  }

  toolCall(turnId: string): this {
    return this.append(turnId, "tool_call", { toolName: "tool", toolCallId: `call-${this.clock}` });
  }

  /** A `turn_failure` record, as the memory recorder writes it once the turn's own records are written. */
  failure(turnId: string, fields: FailureFields = {}): this {
    return this.append(turnId, TURN_FAILURE_TRACE_TYPE, {
      content: fields.message ?? "You've hit your usage limit. Try again later.",
      sourceEvent: "TURN_FAILED",
      errorCode: fields.code ?? "RUNTIME_ERROR",
      errorKind: fields.errorKind === undefined ? "usage_limit" : fields.errorKind,
      runtimeKind: fields.runtimeKind ?? "codex_app_server",
      llmModelIdentifier: fields.llmModelIdentifier ?? "gpt-5.5",
    });
  }

  /** The record a continue leaves in the next turn: the user's Continue, Model Routing's, an account or a runtime change's. */
  continueNotice(turnId: string, sender: "user" | "model_routing" | "account_change" | "runtime_change" = "user"): this {
    const senders = { user: FAILED_TURN_CONTINUE_SENDER_ID, model_routing: USAGE_LIMIT_NOTICE_SENDER_ID,
      account_change: ACCOUNT_CHANGE_NOTICE_SENDER_ID, runtime_change: RUNTIME_CHANGE_NOTICE_SENDER_ID };
    return this.append(turnId, "system_task_notification", {
      content: "Continue the task where it was left off.",
      senderId: senders[sender],
      sourceEvent: "SYSTEM_TASK_NOTIFICATION",
    });
  }

  /** Another system notice (not a continue sender's). */
  otherNotice(turnId: string): this {
    return this.append(turnId, "system_task_notification", { senderId: "system.other", sourceEvent: "SYSTEM_TASK_NOTIFICATION" });
  }

  systemInstruction(turnId = "turn-0"): this {
    return this.append(turnId, "system_instruction");
  }

  /**
   * A runtime switch: the records written so far are archived as one complete segment and the active file starts with the
   * switch's marker (turn id `runtime_switch`), as the switch writes it.
   */
  runtimeSwitch(key: string): this {
    this.clock += 1;
    const marker = new RawTraceItem({
      id: `marker_${key}`, ts: this.clock, turnId: RUNTIME_SWITCH_MARKER_TURN_ID, seq: this.clock,
      traceType: "system_task_notification", content: "switched", sourceEvent: "runtime_switch",
      senderId: "system.runtime_handover", correlationId: key,
    }).toDict();
    this.store.rotateActiveRawTracesForRuntimeSwitch({
      boundary: { boundaryType: "runtime_switch", boundaryKey: key, runtimeKind: "claude_agent_sdk", sourceEvent: "runtime_switch" },
      marker,
      throughTraceId: this.store.readLastActiveRawTraceId(),
    });
    return this;
  }

  /** A line appended as it is (a damaged record). */
  rawLine(line: string): this {
    fs.appendFileSync(this.store.getRawTracesPath(), `${line}\n`);
    return this;
  }
}

/**
 * The real continuation over the real claims and a real memory recorder that attached nothing: a Team member or Org unit that
 * has not started has no recorder state, so the claim can only read the folder its target names (autobyteus-83 CRR-001 CR-001).
 */
export const continuationOverUnattachedRecorder = () => {
  const recorder = new AgentRunMemoryRecorder();
  const claims = new TurnFailureClaims(recorder);
  // autobyteus-771 AR-009: the person's switch records, kept for the test to read.
  return { recorder, claims, continuation: new FailedTurnContinuation({ claims }) };
};

/**
 * Root doubles at the roots' own public API, which the one per-kind translation (`agentInputTargetOf`) binds an agent to
 * (autobyteus-83 SR-014): what a handler's restore returns, recording what it was asked to post and switch. The handler, the
 * binder, the continuation and the claims in a test over them are the real ones.
 */
export const agentRootDouble = (agentRunId: string, posted: unknown = { kind: "posted", post: { accepted: true } }) => ({
  agentRunId,
  postAgentUserMessage: vi.fn(async (_input: unknown) => posted),
  switchAgentRuntime: vi.fn(async (_agentRunId: string, _request: unknown) => ({ kind: "switched" }) as never),
});
export const teamRootDouble = (memberDirs: Readonly<Record<string, string>>, result: unknown = { accepted: true }) => ({
  memberMemoryDirOf: (agentRunId: string) => memberDirs[agentRunId] ?? null,
  executeAgentCommand: vi.fn(async (_agentRunId: string, _command: unknown) => result),
  switchAgentRuntime: vi.fn(async (_agentRunId: string, _request: unknown) => ({ kind: "switched" }) as never),
});
