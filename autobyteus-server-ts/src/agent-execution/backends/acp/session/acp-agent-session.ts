import { randomUUID } from "node:crypto";
import {
  RequestError,
  type ContentBlock,
  type InitializeResponse,
  type LoadSessionRequest,
  type LoadSessionResponse,
  type NewSessionRequest,
  type NewSessionResponse,
  type RequestPermissionRequest,
  type RequestPermissionResponse,
  type ResumeSessionRequest,
  type ResumeSessionResponse,
  type SessionNotification,
} from "@agentclientprotocol/sdk";
import { AgentRunEventType, type AgentRunEvent } from "../../../domain/agent-run-event.js";
import type { AgentRunTurnStartOrigin } from "../../../domain/agent-run-event-turn-id.js";
import type { AcpClientConnection, AcpSessionFrameHandler } from "../../../../runtime-management/acp/acp-client-connection.js";
import { describeAcpError } from "../../../../runtime-management/acp/acp-error-message.js";
import type { ProviderCallObservation } from "../../../../credential-proxy/provider-relays/provider-call-observation.js";
import type {
  AcpAgentSessionProfile,
  AcpConfigSelection,
  AcpSessionOpenAnswer,
  AcpPromptNotice,
  AcpSessionEffect,
} from "../acp-agent-session-profile.js";
import { AcpSessionUpdateConverter } from "../events/acp-session-update-converter.js";
import { AcpPermissionBridge } from "./acp-permission-bridge.js";
import { AcpRunningTurnDelivery } from "./acp-running-turn-delivery.js";
import { AcpTurnPrompts, NO_CALLS_AFTER_ANSWER, type AcpPromptSignal } from "./acp-turn-prompts.js";
import { ModelCallRequestBoundary } from "../../shared/model-call-request-boundary.js";
import type { ModelCallThroughput } from "../../../domain/model-call-throughput.js";

export const ACP_TURN_IDLE_TIMEOUT_MS = 300_000;
const CANCELLED: RequestPermissionResponse = { outcome: { outcome: "cancelled" } };

export type AcpSessionState =
  | "created" | "opening_new" | "opening_load" | "opening_resume" | "ready" | "prompting" | "cancelling" | "failed" | "closed";

export type AcpSessionFailure = Readonly<{ code: string; message: string }>;

export type AcpApprovalResult =
  | Readonly<{ accepted: true }>
  | Readonly<{ accepted: false; code: string; message: string }>;

export type AcpAgentSessionOptions = Readonly<{
  runId: string;
  connection: AcpClientConnection;
  profile: AcpAgentSessionProfile;
  model: string;
  autoExecuteTools: boolean;
  /** Receives converted events in frame order. */
  emit: (events: AgentRunEvent[]) => void;
  onFailed: (failure: AcpSessionFailure) => void;
  idleTimeoutMs?: number;
  /** Frame receipt clock in milliseconds for model-call timing; defaults to `Date.now`. */
  now?: () => number;
}>;

/**
 * One ACP session: `created -> opening(new|load|resume) -> ready -> prompting -> ready`, with
 * `prompting -> cancelling -> ready`, and any state to `failed` or `closed`. Suppresses the
 * history `session/load` replays, runs the turn idle timer, applies the effects of agent
 * extension notifications and provider calls, and answers every permission request.
 *
 * AcpTurnPrompts assigns prompts to a turn. When the next one is already announced, this
 * session publishes the end and next start in one batch so the run never reads idle between them.
 */
export class AcpAgentSession implements AcpSessionFrameHandler {
  private currentState: AcpSessionState = "created";
  private id: string | null = null;
  private callOrdinal = 1;
  /** The user answered reject-once in the current turn (input to `cancelled` classification). */
  private userDeniedInTurn = false;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  /** The prompts of the active turn; null without a turn. */
  private prompts: AcpTurnPrompts | null = null;
  private turnFailure: (() => AgentRunEvent[]) | null = null;
  /** How the turn would end by what ended in it last; used when a message settles after that. */
  private lastEnd: (() => AgentRunEvent[]) | null = null;
  private readonly delivery: AcpRunningTurnDelivery;
  private readonly converter: AcpSessionUpdateConverter;
  private readonly bridge = new AcpPermissionBridge();
  private rejectToolListRead: ((error: Error) => void) | null = null;
  private hasCallUsage = false;
  private terminalError: Error | null = null;
  private readonly idleTimeoutMs: number;
  private readonly unsubscribeClose: () => void;
  /**
   * End-to-end model-call timing (DEC-002): chunks arrive in bursts, so only the request
   * boundary (prompt send, the previous call's usage, a finished tool) to the usage effect is used.
   */
  private readonly callBoundary = new ModelCallRequestBoundary();
  private readonly now: () => number;

  constructor(private readonly options: AcpAgentSessionOptions) {
    this.converter = new AcpSessionUpdateConverter(
      options.runId, options.profile, options.autoExecuteTools && options.profile.omitsToolCallStart === true);
    this.idleTimeoutMs = options.idleTimeoutMs ?? ACP_TURN_IDLE_TIMEOUT_MS;
    this.now = options.now ?? Date.now;
    this.delivery = new AcpRunningTurnDelivery({
      connection: options.connection, sessionId: () => this.id, openToolCalls: () => this.converter.openToolCalls(),
    });
    this.unsubscribeClose = options.connection.onClose((close) =>
      this.fail({ code: close.code, message: `${options.connection.agentLabel} stopped unexpectedly.` }));
  }

  get state(): AcpSessionState { return this.currentState; }
  get failure(): Error | null { return this.terminalError; }
  get sessionId(): string | null { return this.id; }
  get activeTurnId(): string | null { return this.converter.activeTurnId; }
  get activeTurnOrigin(): AgentRunTurnStartOrigin | null {
    return this.converter.activeTurnId ? this.prompts?.origin ?? null : null;
  }
  /** A message can join a turn the agent started itself, or any turn of an agent that takes messages into it. */
  get acceptsJoin(): boolean {
    return this.converter.activeTurnId !== null && (this.delivery.takesMessages || this.prompts?.origin === "provider");
  }

  /** The agent's `initialize` answer, before any turn. */
  agentInitialized(initialized: InitializeResponse): void {
    this.delivery.agentInitialized(this.options.profile.runningTurnMessages?.(initialized) ?? null);
  }

  async openNew(request: NewSessionRequest): Promise<NewSessionResponse> {
    this.transition("created", "opening_new");
    const response = await this.options.connection.newSession(request);
    this.id = response.sessionId;
    // Flushes frames the connection buffered while the id was unknown.
    this.options.connection.registerSession(response.sessionId, this);
    this.finishOpening("opening_new");
    return response;
  }

  /** Loads an existing session; the history it replays before responding is discarded. */
  async openLoad(request: LoadSessionRequest): Promise<LoadSessionResponse> {
    this.transition("created", "opening_load");
    this.id = request.sessionId;
    this.options.connection.registerSession(request.sessionId, this);
    const response = await this.options.connection.loadSession(request);
    this.finishOpening("opening_load");
    return response;
  }

  /** Resumes an existing session; the agent replays no history. */
  async openResume(request: ResumeSessionRequest): Promise<ResumeSessionResponse> {
    this.transition("created", "opening_resume");
    this.id = request.sessionId;
    this.options.connection.registerSession(request.sessionId, this);
    const response = await this.options.connection.resumeSession(request);
    this.finishOpening("opening_resume");
    return response;
  }

  /** Selects the run's model and effort among the options the open session offers, in the profile's order. */
  async applyConfigSelection(selection: AcpConfigSelection, opened: AcpSessionOpenAnswer): Promise<void> {
    const sessionId = this.requireReady();
    for (const { configId, value } of this.options.profile.configSelection(selection, opened)) {
      await this.options.connection.setSessionConfigOption({ sessionId, configId, value });
    }
  }

  /** A read during open already counts. Bound only the remaining wait, and stop on teardown. */
  async awaitToolListRead(read: Promise<void>, timeoutMs: number): Promise<void> {
    this.requireReady();
    let timer: ReturnType<typeof setTimeout>;
    const stopped = new Promise<never>((_, reject) => {
      this.rejectToolListRead = reject;
      timer = setTimeout(() => reject(new Error(
        `ACP_MCP_SERVER_NOT_READY: ${this.options.connection.agentLabel} did not load its AutoByteus tools within ${timeoutMs / 1000} seconds.`)),
      timeoutMs);
    });
    try {
      await Promise.race([read, stopped]);
    } finally {
      clearTimeout(timer!);
      this.rejectToolListRead = null;
    }
  }

  /** Starts an input turn and sends its message. */
  startTurn(turnId: string, prompt: ContentBlock[]): AgentRunEvent[] {
    const sessionId = this.requireReady();
    const prompts = new AcpTurnPrompts();
    const started = this.openTurn(turnId, prompts);
    this.send(sessionId, turnId, prompts, prompt);
    return started;
  }

  /**
   * Sends a message into the running turn. An agent that takes messages there gets it at once. Otherwise, and for a
   * compact command, it joins only a turn the agent started itself, as a prompt the agent runs after its own, in the
   * same turn. False: not sent. Throws when it is unknown whether it was.
   */
  async joinTurn(turnId: string, prompt: ContentBlock[]): Promise<boolean> {
    if (this.currentState !== "prompting" || this.activeTurnId !== turnId || !this.prompts || !this.id) return false;
    if (this.delivery.takesMessages && !this.isCompactCommand(prompt)) return this.deliverIntoTurn(turnId, this.prompts, prompt);
    if (this.prompts.origin !== "provider") return false;
    this.send(this.id, turnId, this.prompts, prompt);
    this.refreshIdleTimer();
    return true;
  }

  private async deliverIntoTurn(turnId: string, prompts: AcpTurnPrompts, prompt: ContentBlock[]): Promise<boolean> {
    const { messageId, sent } = this.delivery.send(prompt);
    const { notice } = prompts.messageJoining(messageId);
    if (notice) this.emitNotice(notice);
    this.refreshIdleTimer();
    try {
      await sent;
      return true;
    } catch (error) {
      if (this.prompts === prompts) {
        prompts.messageWithdrawn(messageId);
        if (this.lastEnd) this.settle(turnId, this.lastEnd);
      }
      if (error instanceof RequestError) return false; // The agent refused it.
      throw error;
    }
  }

  private isCompactCommand(prompt: ContentBlock[]): boolean {
    const first = prompt[0];
    return first?.type === "text" && this.options.profile.isCompactCommand?.(first.text) === true;
  }

  private send(sessionId: string, turnId: string, prompts: AcpTurnPrompts, prompt: ContentBlock[]): void {
    const { request, notice } = prompts.messageSent({ compactCommand: this.isCompactCommand(prompt) });
    if (notice) this.emitNotice(notice);
    const answered = (build: () => AgentRunEvent[], failed: boolean): void => {
      if (this.prompts !== prompts) return;
      prompts.messageAnswered(request);
      if (failed) this.turnFailure ??= build;
      this.settle(turnId, build);
    };
    void this.options.connection.prompt({ sessionId, prompt }).then(
      (response) => answered(() => this.endTurnFor(response.stopReason), false),
      (error: unknown) => answered(() => this.converter.failTurn("ACP_PROMPT_FAILED", describeAcpError(error)), true),
    );
  }

  /** Cancels the active turn of either origin: pending permissions are answered `cancelled`, then `session/cancel`. */
  async cancel(turnId: string): Promise<boolean> {
    if (this.currentState !== "prompting" || this.converter.activeTurnId !== turnId || !this.id) return false;
    this.currentState = "cancelling";
    this.delivery.clear();
    this.bridge.cancelAll();
    await this.options.connection.cancel(this.id);
    return true;
  }

  approve(toolCallId: string, approved: boolean, reason: string | null): AcpApprovalResult {
    const result = this.bridge.decide(toolCallId, approved);
    if (result.kind === "not_pending") {
      return { accepted: false, code: "TOOL_APPROVAL_NOT_PENDING", message: `No pending approval for tool call '${toolCallId}'.` };
    }
    if (result.kind === "option_unavailable") {
      return { accepted: false, code: "TOOL_APPROVAL_OPTION_UNAVAILABLE", message: "The agent offered no one-time approval for this tool call." };
    }
    if (result.outcome === "rejected") this.userDeniedInTurn = true;
    this.options.emit(approved
      ? this.converter.approved(toolCallId, reason)
      : this.converter.denied(toolCallId, reason ?? "Tool execution denied by user."));
    this.refreshIdleTimer();
    return { accepted: true };
  }

  /** Closes the session; an active turn is reported interrupted. */
  close(): AgentRunEvent[] {
    if (this.currentState === "closed") return [];
    const wasFailed = this.currentState === "failed";
    this.currentState = "closed";
    this.teardown(new Error("ACP_SESSION_CLOSED"));
    this.clearPrompts();
    return wasFailed ? [] : this.converter.interruptTurn();
  }

  onSessionUpdate(notification: SessionNotification): void {
    if (this.currentState === "opening_load") return;
    if (!this.isInTurn()) return;
    const effects = this.options.profile.interpretSessionUpdate?.(notification);
    if (effects?.length) this.applyEffects(notification.sessionId, effects);
    this.prompts?.agentSent(notification.update.sessionUpdate);
    this.observeCallBoundary(notification.update);
    this.options.emit(this.converter.convertUpdate(notification.update));
    this.refreshIdleTimer();
  }

  onExtNotification(method: string, params: Record<string, unknown>): void {
    const sessionId = this.id;
    if (!sessionId || this.currentState === "failed" || this.currentState === "closed") return;
    let effects: AcpSessionEffect[];
    try {
      effects = this.options.profile.interpretExtNotification(method, params, this.effectContext(sessionId));
    } catch {
      return; // Unknown or malformed extension traffic never fails a run.
    }
    this.applyEffects(sessionId, effects);
    if (this.isInTurn()) this.refreshIdleTimer();
  }

  /** One provider call of this session's run, reported by its provider relay. */
  onProviderCall(observation: ProviderCallObservation): void {
    const sessionId = this.id;
    const interpret = this.options.profile.interpretProviderCall;
    if (!sessionId || !interpret || this.currentState === "failed" || this.currentState === "closed") return;
    let effects: AcpSessionEffect[];
    try {
      effects = interpret(observation, this.effectContext(sessionId));
    } catch {
      return; // A malformed report never fails a run.
    }
    this.applyEffects(sessionId, effects);
  }

  async onPermissionRequest(request: RequestPermissionRequest): Promise<RequestPermissionResponse> {
    if (this.currentState !== "prompting") return CANCELLED;
    const observed = this.converter.observePermissionToolCall(request.toolCall);
    if (!observed) return CANCELLED;
    this.options.emit(observed.events);
    const toolCallId = request.toolCall.toolCallId;
    if (this.options.autoExecuteTools) {
      const response = AcpPermissionBridge.selectOnce(request.options, true);
      if (!response) return CANCELLED;
      this.options.emit(this.converter.approved(toolCallId, "auto_execute_tools_enabled"));
      return response;
    }
    const decision = this.bridge.pend(toolCallId, request.options);
    this.options.emit(this.converter.approvalRequested(toolCallId));
    this.refreshIdleTimer();
    return decision;
  }

  private effectContext(sessionId: string) {
    return { sessionId, turnId: this.converter.activeTurnId, callOrdinal: this.callOrdinal, hasCallUsage: this.hasCallUsage, model: this.options.model,
      callsAfterAnswer: this.prompts?.callsAfterAnswer ?? NO_CALLS_AFTER_ANSWER };
  }

  /**
   * The agent's prompt signals apply at any time; usage, compaction and activity only within a turn
   * (`session/load` replays are dropped).
   */
  private applyEffects(sessionId: string, effects: readonly AcpSessionEffect[]): void {
    let active = false;
    for (const effect of effects) {
      if (effect.kind === "prompt_running") {
        this.onPromptRunning({ promptId: effect.promptId, notice: effect.notice }, effect.startedByAgent);
      } else if (effect.kind === "prompt_completed") {
        this.onPromptCompleted(effect);
      } else if (!this.isInTurn()) {
        continue;
      } else if (effect.kind === "prompt_notice") {
        if (this.prompts?.takeNotice(effect.promptId, effect.notice)) this.emitNotice(effect.notice);
      } else if (effect.kind === "message_settled") {
        this.onMessageSettled(effect.messageId, effect.outcome);
      } else if (effect.kind === "activity") {
        active = true;
      } else if (effect.kind === "compaction") {
        this.options.emit(this.converter.compaction(sessionId, effect, this.prompts?.compactCommand ?? null));
      } else {
        if (effect.payload.reports_model_call === true) this.hasCallUsage = true;
        this.options.emit(this.converter.usage(this.withCallThroughput(effect.payload)));
        this.callOrdinal += 1;
      }
    }
    if (active) this.refreshIdleTimer();
  }

  /**
   * The call's first agent chunk freezes its request boundary; a finished tool opens the next
   * one. A `tool_call` itself is not call output: an agent may announce it after the call's usage.
   */
  private observeCallBoundary(update: SessionNotification["update"]): void {
    if (update.sessionUpdate === "agent_message_chunk" || update.sessionUpdate === "agent_thought_chunk") {
      this.callBoundary.markOutput();
    } else if (update.sessionUpdate === "tool_call_update" &&
      (update.status === "completed" || update.status === "failed")) {
      this.callBoundary.markBoundary(this.now());
    }
  }

  private withCallThroughput(payload: Record<string, unknown>): Record<string, unknown> {
    if (payload.reports_model_call !== true) return payload;
    const completedAtMs = this.now();
    const requestStartAtMs = this.callBoundary.completeCall(completedAtMs);
    const outputTokens = payload.reported_output_tokens;
    if (requestStartAtMs === null || typeof outputTokens !== "number") return payload;
    const outputThroughput: ModelCallThroughput = {
      method: "end_to_end", output_tokens: outputTokens, duration_ms: completedAtMs - requestStartAtMs,
    };
    return { ...payload, output_throughput: outputThroughput };
  }

  /**
   * `cancelled` is classified by state, interrupt first: a user interrupt (`cancelling`) is
   * interrupted; an agent that ends its turn after the user rejected a permission in this turn
   * completed it; any other agent-side cancel stays interrupted.
   */
  private endTurnFor(stopReason: string): AgentRunEvent[] {
    if (stopReason !== "cancelled") return this.converter.completeTurn(stopReason);
    if (this.currentState === "cancelling" || !this.userDeniedInTurn) return this.converter.interruptTurn();
    return this.converter.completeTurn(stopReason);
  }

  /**
   * The one opening step of both origins: `prompting`, a fresh call ordinal and call boundary, `TURN_STARTED`, the
   * idle timer. An input turn then sends its prompt; a provider turn can add a notice in the same batch or receive it later.
   */
  private openTurn(turnId: string, prompts: AcpTurnPrompts): AgentRunEvent[] {
    this.currentState = "prompting";
    this.prompts = prompts;
    this.turnFailure = null;
    this.lastEnd = null;
    this.callOrdinal = 1;
    this.userDeniedInTurn = false;
    const started = this.converter.startTurn(turnId, prompts.origin);
    this.callBoundary.reset();
    this.callBoundary.markBoundary(this.now());
    this.refreshIdleTimer();
    return started;
  }

  /** A provider turn: TURN_STARTED and the notice of what woke the agent. The session allocates its turn id. */
  private openProviderTurn(prompt: AcpPromptSignal): AgentRunEvent[] {
    const events = this.openTurn(randomUUID(), new AcpTurnPrompts(prompt));
    if (prompt.notice) events.push(...this.converter.notice(prompt.notice.content, prompt.notice.senderId));
    return events;
  }

  private emitNotice(notice: AcpPromptNotice): void {
    this.options.emit(this.converter.notice(notice.content, notice.senderId));
  }

  private onPromptRunning(prompt: AcpPromptSignal, startedByAgent: boolean): void {
    if (this.currentState === "ready") {
      if (startedByAgent) this.options.emit(this.openProviderTurn(prompt));
      return;
    }
    if (!this.isInTurn() || !this.prompts?.promptRuns(prompt, startedByAgent)) return;
    if (startedByAgent && prompt.notice) this.emitNotice(prompt.notice);
    // The agent cancels only the prompt it runs: a turn being stopped stops its next prompt too.
    if (this.currentState === "cancelling" && this.id) this.options.connection.cancel(this.id).catch(() => undefined);
  }

  private onPromptCompleted({ promptId, stopReason, failure, mayBeResentMessage }: Extract<AcpSessionEffect, { kind: "prompt_completed" }>): void {
    const turnId = this.activeTurnId;
    if (!this.isInTurn() || !this.prompts || !turnId) return;
    if (this.prompts.promptEnded(promptId, mayBeResentMessage) && failure) {
      this.turnFailure ??= () => this.converter.failTurn("ACP_PROMPT_FAILED", failure);
    }
    this.settle(turnId, () => this.endTurnFor(stopReason));
  }

  private onMessageSettled(messageId: string, outcome: "taken" | "runs_next"): void {
    this.delivery.settled(messageId);
    const turnId = this.activeTurnId;
    if (!turnId) return;
    this.prompts?.messageSettled(messageId, outcome);
    if (this.lastEnd) this.settle(turnId, this.lastEnd);
  }

  /** Ends the turn once it is over, and opens the agent's next prompt in the same batch, so the run never reads idle. */
  private settle(turnId: string, build: () => AgentRunEvent[]): void {
    if (!this.isInTurn() || this.activeTurnId !== turnId || !this.prompts) return;
    this.lastEnd = build;
    if (!this.prompts.isOver) return;
    const events = (this.turnFailure ?? build)();
    const next = this.prompts.next;
    this.clearPrompts();
    this.bridge.cancelAll();
    if (next) {
      events.push(...this.openProviderTurn(next));
    } else {
      this.currentState = "ready";
      this.clearIdleTimer();
    }
    this.options.emit(events);
  }

  private clearPrompts(): void {
    this.prompts = null;
    this.turnFailure = null;
    this.lastEnd = null;
    this.delivery.clear();
  }

  private fail(failure: AcpSessionFailure): void {
    if (this.currentState === "failed" || this.currentState === "closed") return;
    this.currentState = "failed";
    this.terminalError = new Error(`${failure.code}: ${failure.message}`);
    this.teardown(this.terminalError);
    this.clearPrompts();
    this.options.emit([
      ...this.converter.interruptTurn(),
      {
        eventType: AgentRunEventType.ERROR, runId: this.options.runId, statusHint: "ERROR",
        payload: { code: failure.code, message: failure.message, error_scope: "runtime", error_effect: "terminal" },
      },
    ]);
    this.options.onFailed(failure);
  }

  private teardown(reason: Error): void {
    this.clearIdleTimer();
    this.bridge.cancelAll();
    this.rejectToolListRead?.(reason);
    this.unsubscribeClose();
    if (this.id) this.options.connection.unregisterSession(this.id);
  }

  private finishOpening(from: "opening_new" | "opening_load" | "opening_resume"): void {
    if (this.currentState !== from) throw new Error(`ACP_SESSION_OPEN_ABORTED: session is ${this.currentState}.`);
    this.currentState = "ready";
  }

  private transition(from: AcpSessionState, to: AcpSessionState): void {
    if (this.currentState !== from) throw new Error(`ACP_SESSION_STATE_INVALID: expected ${from}, was ${this.currentState}.`);
    this.currentState = to;
  }

  private requireReady(): string {
    if (this.currentState !== "ready" || !this.id) throw new Error(`ACP_SESSION_NOT_READY: session is ${this.currentState}.`);
    return this.id;
  }

  private isInTurn(): boolean {
    return this.currentState === "prompting" || this.currentState === "cancelling";
  }

  /** Armed only while a turn waits on the agent with no tool call pending or in progress. */
  private refreshIdleTimer(): void {
    this.clearIdleTimer();
    if (!this.isInTurn() || this.converter.hasOpenToolCall()) return;
    this.idleTimer = setTimeout(() => this.fail({
      code: "ACP_TURN_IDLE_TIMEOUT",
      message: `${this.options.connection.agentLabel} sent no turn activity for ${Math.round(this.idleTimeoutMs / 1000)} seconds.`,
    }), this.idleTimeoutMs);
  }

  private clearIdleTimer(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = null;
  }
}
