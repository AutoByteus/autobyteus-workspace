import type { CompactionRecoveryBlockDto } from "@autobyteus/agent-presentation-contracts";
import {
  AgentRunEventType,
  type AgentRunEvent,
} from "../../../domain/agent-run-event.js";
import type { AgentRunErrorEvidence } from "../../../domain/agent-run-error-evidence.js";
import { resolveAgentRunEventTurnId } from "../../../domain/agent-run-event-turn-id.js";
import type { AgentRuntimeLifecycleSnapshot } from "../../../domain/agent-runtime-lifecycle-snapshot.js";
import type { AgentApiStatus } from "../../../domain/agent-status-payload.js";
import { AgentTurnFailures } from "./agent-turn-failures.js";
import { AgentTurnLedger } from "./agent-turn-ledger.js";

export type AgentActiveTurn =
  | { kind: "NONE" }
  | { kind: "IDENTIFIED"; turnId: string }
  | { kind: "ANONYMOUS" };

type PendingCommand = {
  token: number;
  previousStatus: AgentApiStatus;
  acceptedWithoutTurnId: boolean;
};

const ACTIVITY_EVENT_TYPES = new Set<AgentRunEventType>([
  AgentRunEventType.SEGMENT_START,
  AgentRunEventType.SEGMENT_CONTENT,
  AgentRunEventType.SEGMENT_END,
  AgentRunEventType.COMPACTION_STATUS,
  AgentRunEventType.TOKEN_USAGE_UPDATED,
  AgentRunEventType.ASSISTANT_COMPLETE,
  AgentRunEventType.TOOL_APPROVAL_REQUESTED,
  AgentRunEventType.TOOL_APPROVED,
  AgentRunEventType.TOOL_DENIED,
  AgentRunEventType.TOOL_EXECUTION_STARTED,
  AgentRunEventType.TOOL_EXECUTION_SUCCEEDED,
  AgentRunEventType.TOOL_EXECUTION_FAILED,
  AgentRunEventType.TOOL_EXECUTION_INTERRUPTED,
  AgentRunEventType.TOOL_LOG,
]);

/** As many ended turns as the failure rules remember (`agent-turn-failures.ts`). */
const REMEMBERED_ENDED_TURNS = 32;

export class AgentTurnLifecycleState {
  private readonly turns = new AgentTurnLedger();
  /** The rule "this turn failed" (autobyteus-83): decided from the events this state observes. */
  readonly failures = new AgentTurnFailures();
  /**
   * The turn whose failure is open (autobyteus-83 REQ-004): the run's latest turn failed and no newer turn has started.
   * While it is open, a run that is live reads `error`, whatever ended the failed turn after it (a native turn ends
   * with a completed event). A new turn clears it; so does nothing else.
   */
  private openFailureTurnId: string | null = null;
  /**
   * The turns the stream said completed or were interrupted, and the turn a runtime snapshot's error retired: the first
   * is not a failure when an error arrives after it, the second is the turn a failure belongs to when the snapshot was
   * ahead of the queued error events (a runtime's snapshot already reads `error` when its first error is processed).
   */
  private readonly endedTurns = new Set<string>();
  private retiredByRuntimeErrorTurnId: string | null = null;
  private anonymousTurnActive = false;
  lastStatus: AgentApiStatus = "idle";
  recoverableBlock: CompactionRecoveryBlockDto | null = null;
  /** Background tasks the run has running, set by `AgentRun` from its runtime's view (autobyteus-448 part 2). */
  backgroundTasksRunning = 0;
  private pendingCommand: PendingCommand | null = null;
  private nextCommandToken = 1;

  beginCommand(): number | null {
    if (this.activeTurn.kind !== "NONE" || this.pendingCommand) {
      return null;
    }
    const token = this.nextCommandToken++;
    this.pendingCommand = {
      token,
      previousStatus: this.lastStatus,
      acceptedWithoutTurnId: false,
    };
    this.lastStatus = "initializing";
    return token;
  }

  acceptCommand(token: number, turnId: string | null): void {
    if (this.pendingCommand?.token !== token) {
      return;
    }
    if (turnId) {
      this.pendingCommand = null;
      this.openIdentifiedTurn(turnId);
      return;
    }
    this.pendingCommand.acceptedWithoutTurnId = true;
    this.lastStatus = "initializing";
  }

  rollbackCommand(token: number): void {
    if (this.pendingCommand?.token !== token) {
      return;
    }
    const previousStatus = this.pendingCommand.previousStatus;
    this.pendingCommand = null;
    if (this.activeTurn.kind === "NONE") {
      this.lastStatus = previousStatus === "running" ? "idle" : previousStatus;
    }
  }

  failCommand(token: number): void {
    if (this.pendingCommand?.token !== token) {
      return;
    }
    this.pendingCommand = null;
    this.retireAndClearActiveTurn();
    this.lastStatus = "error";
  }

  terminate(): void {
    this.recoverableBlock = null;
    this.pendingCommand = null;
    this.retireAndClearActiveTurn();
    this.lastStatus = "offline";
  }

  observeBackgroundTasksRunning(count: number): void {
    this.backgroundTasksRunning = count;
  }

  reconcileRuntimeSnapshot(snapshot: AgentRuntimeLifecycleSnapshot): void {
    if (snapshot.availability === "offline") {
      this.terminate();
      return;
    }
    const wasRecoverable = this.recoverableBlock !== null;
    this.recoverableBlock = snapshot.recoverableBlock ?? null;
    if (wasRecoverable && !this.recoverableBlock) this.lastStatus = snapshot.phase === "error" ? "error" : "idle";
    if (this.recoverableBlock) {
      if (snapshot.currentTurn.kind === "IDENTIFIED" && !this.turns.hasEnded(snapshot.currentTurn.turnId)) {
        this.pendingCommand = null; this.openSnapshotTurn(snapshot.currentTurn.turnId);
      }
      // A real terminal event ends consumed A; an Error projection never ends held A.
      this.lastStatus = this.recoverableBlock.state === "recovering" ? "running" : "error";
      return;
    }
    if (snapshot.phase === "error") {
      this.pendingCommand = null;
      this.retiredByRuntimeErrorTurnId = this.turns.activeTurnId ?? this.retiredByRuntimeErrorTurnId;
      this.retireAndClearActiveTurn();
      this.lastStatus = "error";
      return;
    }

    if (snapshot.currentTurn.kind === "IDENTIFIED") {
      if (!this.turns.hasEnded(snapshot.currentTurn.turnId)) {
        this.pendingCommand = null;
        this.openSnapshotTurn(snapshot.currentTurn.turnId);
      }
      return;
    }

    if (this.activeTurn.kind === "IDENTIFIED") {
      this.lastStatus = "running";
      return;
    }

    if (snapshot.currentTurn.kind === "ANONYMOUS") {
      this.pendingCommand = null;
      this.startAnonymousTurn();
      return;
    }

    if (this.activeTurn.kind === "ANONYMOUS") {
      if (snapshot.phase !== "idle") {
        this.lastStatus = "running";
        return;
      }
      this.anonymousTurnActive = false;
    }

    if (this.pendingCommand) {
      this.lastStatus = "initializing";
      return;
    }

    // A terminal error is a canonical lifecycle fact. A runtime that has
    // already fallen back to an otherwise-empty idle snapshot must not erase
    // it during a status read or reconnect bind. A later command/start event
    // can still advance the lifecycle normally.
    if (this.lastStatus === "error") {
      return;
    }

    this.lastStatus = snapshot.phase === "running"
      ? "initializing"
      : snapshot.phase;
  }

  observeEvent(event: AgentRunEvent): void {
    if (event.eventType === AgentRunEventType.TURN_STARTED) {
      const turnId = resolveAgentRunEventTurnId(event);
      this.pendingCommand = null;
      if (turnId) {
        this.openIdentifiedTurn(turnId);
      } else if (this.activeTurn.kind === "NONE") {
        this.startAnonymousTurn();
      }
      return;
    }

    if (
      event.eventType === AgentRunEventType.TURN_COMPLETED ||
      event.eventType === AgentRunEventType.TURN_INTERRUPTED
    ) {
      this.observeTurnTerminal(resolveAgentRunEventTurnId(event));
      return;
    }

    if (!ACTIVITY_EVENT_TYPES.has(event.eventType)) {
      return;
    }

    const turnId = resolveAgentRunEventTurnId(event);
    if (this.activeTurn.kind === "IDENTIFIED") {
      if (!turnId || turnId === this.activeTurn.turnId) {
        this.lastStatus = "running";
      }
      return;
    }
    if (this.activeTurn.kind === "ANONYMOUS") {
      this.lastStatus = "running";
      return;
    }
    if (!this.pendingCommand?.acceptedWithoutTurnId) {
      return;
    }
    this.pendingCommand = null;
    if (turnId && !this.turns.hasEnded(turnId)) {
      this.openIdentifiedTurn(turnId);
    } else if (!turnId) {
      this.startAnonymousTurn();
    }
  }

  observeError(evidence: AgentRunErrorEvidence | null): void {
    if (!evidence || evidence.kind === "TURN_DIAGNOSTIC") {
      return;
    }
    if (evidence.kind === "RUNTIME_GLOBAL") {
      this.recoverableBlock = null;
      this.pendingCommand = null;
      this.retireAndClearActiveTurn();
      this.lastStatus = "error";
      return;
    }

    const turnId = evidence.turnId;
    if (this.turns.hasEnded(turnId)) {
      return;
    }
    const wasActive = this.turns.activeTurnId === turnId;
    this.turns.end(turnId);
    if (wasActive) {
      this.pendingCommand = null;
      this.lastStatus = "error";
    }
  }

  observeExplicitStatus(status: AgentApiStatus): void {
    if (status === "offline") {
      this.terminate();
      return;
    }
    if (status === "error") {
      if (this.activeTurn.kind === "NONE") {
        this.pendingCommand = null;
        this.lastStatus = "error";
      }
      return;
    }
    if (status === "running") {
      if (this.activeTurn.kind !== "NONE") {
        this.lastStatus = "running";
      } else if (this.pendingCommand?.acceptedWithoutTurnId) {
        this.pendingCommand = null;
        this.startAnonymousTurn();
      }
      return;
    }
    if (this.activeTurn.kind !== "NONE") {
      this.lastStatus = "running";
      return;
    }
    if (this.pendingCommand) {
      this.lastStatus = "initializing";
      return;
    }
    this.lastStatus = status;
  }

  get status(): AgentApiStatus {
    if (this.recoverableBlock && this.recoverableBlock.state !== "recovering") return "error";
    if (this.activeTurn.kind !== "NONE") {
      return "running";
    }
    if (this.pendingCommand) {
      return "initializing";
    }
    // An open failure shows Error on a run that is live; a run that is not live stays `offline` (liveness is `status`).
    if (this.openFailureTurnId !== null && this.lastStatus !== "offline") return "error";
    return this.lastStatus;
  }

  /** The failed turn whose failure is open, or null (autobyteus-83). */
  get openTurnFailureId(): string | null {
    return this.openFailureTurnId;
  }

  /** A turn failed (the lifecycle's own decision, `AgentTurnFailures`): its failure is open until a newer turn starts. */
  declareTurnFailure(turnId: string): void {
    this.openFailureTurnId = turnId;
  }

  /**
   * A run restored with its latest failure still open (autobyteus-83, DS-005): it reads `error`, as before the restart,
   * until its next turn starts. Set at attach, before the run takes input.
   */
  restoreOpenTurnFailure(turnId: string): void {
    this.openFailureTurnId = turnId;
  }

  /** Whether the stream said the turn completed or was interrupted: an error after that is not its failure. */
  hasTurnCompleted(turnId: string): boolean {
    return this.endedTurns.has(turnId);
  }

  /**
   * The turn a failure that carries no turn id belongs to (a runtime-global error, the native error answer): the active
   * identified turn, else the turn a runtime snapshot's error just retired.
   */
  get failableTurnId(): string | null {
    const active = this.activeTurn;
    return active.kind === "IDENTIFIED" ? active.turnId : this.retiredByRuntimeErrorTurnId;
  }

  /** The identified turn (stream- or snapshot-named), an anonymous turn, or none. */
  get activeTurn(): AgentActiveTurn {
    const turnId = this.turns.activeTurnId;
    if (turnId) return { kind: "IDENTIFIED", turnId };
    return this.anonymousTurnActive ? { kind: "ANONYMOUS" } : { kind: "NONE" };
  }

  get hasPendingCommand(): boolean {
    return this.pendingCommand !== null;
  }

  /** Stream evidence: a turn start event or an accepted command's turn id. */
  private openIdentifiedTurn(turnId: string): void {
    if (this.turns.hasEnded(turnId)) {
      return;
    }
    this.turns.observeStreamStart(turnId);
    this.anonymousTurnActive = false;
    this.lastStatus = "running";
    this.turnStartedAfterFailure();
  }

  /** A turn started: the run's latest failure is no longer open, and no earlier turn is the one a failure belongs to. */
  private turnStartedAfterFailure(): void {
    this.openFailureTurnId = null;
    this.retiredByRuntimeErrorTurnId = null;
  }

  private startAnonymousTurn(): void {
    this.anonymousTurnActive = true;
    this.lastStatus = "running";
    this.turnStartedAfterFailure();
  }

  /** Runtime-snapshot evidence: names the turn only while the stream holds none. */
  private openSnapshotTurn(turnId: string): void {
    if (this.turns.observeRuntimeSnapshotTurn(turnId)) {
      this.anonymousTurnActive = false;
      this.lastStatus = "running";
      this.turnStartedAfterFailure();
    }
  }

  private observeTurnTerminal(turnId: string | null): void {
    if (!turnId) {
      if (this.activeTurn.kind === "ANONYMOUS") {
        this.anonymousTurnActive = false;
        this.pendingCommand = null;
        this.lastStatus = "idle";
      }
      return;
    }
    const wasActive = this.turns.activeTurnId === turnId;
    this.turns.end(turnId);
    this.rememberEnded(turnId);
    if (wasActive) {
      this.pendingCommand = null;
      this.lastStatus = "idle";
    }
  }

  private rememberEnded(turnId: string): void {
    this.endedTurns.add(turnId);
    if (this.endedTurns.size > REMEMBERED_ENDED_TURNS) this.endedTurns.delete(this.endedTurns.values().next().value as string);
  }

  private retireAndClearActiveTurn(): void {
    this.turns.endActive();
    this.anonymousTurnActive = false;
  }
}
