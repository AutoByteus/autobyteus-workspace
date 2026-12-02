import { readPeerOwnerNode } from "autobyteus-ts/agent/message/peer-owner-metadata.js";
import type { AgentPendingInputDto, CompactionRecoveryBlockDto } from "@autobyteus/agent-presentation-contracts";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { AgentActiveTurn } from "../events/processors/lifecycle-status/agent-turn-lifecycle-state.js";
import type { AgentRunTurnStartOrigin } from "../domain/agent-run-event-turn-id.js";
import type {
  AgentRunBackendInputCapabilities,
  AgentRunBackendInputDispatch,
  AgentRunBackendInputDispatchResult,
  AgentRunInputLifecycle,
  AgentRunInputLifecycleObserver,
  AgentRunInputRejectionCode,
} from "./agent-run-input-contract.js";

type EntryState = "reserved" | "committed" | "queued" | "claimed" | "forwarded" | "held" | "terminal";
type InputTerminal =
  | { kind: "completed"; turnId: string | null }
  | { kind: "interrupted"; turnId: string | null }
  | { kind: "failed"; code: string; message: string; turnId: string | null };

type InputEntry = {
  readonly sequence: number;
  readonly message: AgentInputUserMessage;
  readonly observer: AgentRunInputLifecycleObserver | null;
  /** When the node admitted the input, ISO 8601 (autobyteus-628 D-3): the time the app shows for its message. */
  readonly acceptedAt: string;
  state: EntryState;
  dispatchKind: AgentRunBackendInputDispatch["kind"] | null;
  associatedTurnId: string | null;
  observedTurnId: string | null;
  pendingTerminal: InputTerminal | null;
  heldTurnId: string | null;
  /** A turn this entry was proven undeliverable into; it is never appended into it again. */
  notInto: string | null;
  /** autobyteus-695: a refused start waits at its FIFO place until this runtime turn has ended. */
  waitsForTerminalOf: string | null;
};

export type AgentRunInputAdmission =
  | Readonly<{ accepted: false; code: AgentRunInputRejectionCode; message: string }>
  | Readonly<{ accepted: true; entrySequence: number }>;

export type AgentRunInputDispatchClaim = Readonly<{
  entrySequence: number;
  dispatch: AgentRunBackendInputDispatch;
}>;

export type AgentRunInputDispatchApplication =
  | Readonly<{ forwarded: false }>
  | Readonly<{ forwarded: true; turnId: string | null }>;

export type AgentRunInputSelection = Readonly<{
  activeTurn: AgentActiveTurn;
  hasPendingTurnStart: boolean;
  capabilities: AgentRunBackendInputCapabilities;
}>;

const requiredString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value : null;

const safeNotify = (
  observer: AgentRunInputLifecycleObserver | null,
  fact: AgentRunInputLifecycle,
): void => {
  if (!observer) return;
  try {
    observer(fact);
  } catch {
    // Input ownership and provider dispatch must not depend on an observer.
  }
};

export class AgentRunInputAdmissionState {
  private readonly entries: InputEntry[] = [];
  private readonly quiescenceWaiters = new Set<() => void>();
  private nextSequence = 1;
  private accepting = true;
  private rootShutdownFenced = false;
  private activeClaim: InputEntry | null = null;
  /** Turns whose end was observed while the active claim was in flight (a refusal naming one of them waits for nothing). */
  private readonly claimTerminalsSeen = new Set<string>();

  /** One step: `reserve` (which holds the only admission checks), then commit and release. */
  admit(
    message: AgentInputUserMessage,
    observer: AgentRunInputLifecycleObserver | null,
    runtimeAvailable: boolean,
    onlyAsFirstInput = false,
  ): AgentRunInputAdmission {
    const reservation = this.reserve(message, observer, runtimeAvailable, onlyAsFirstInput);
    if (!reservation.accepted) return reservation;
    this.commitReservation(reservation.entrySequence);
    this.releaseReservation(reservation.entrySequence);
    return reservation;
  }

  reserve(
    message: AgentInputUserMessage,
    observer: AgentRunInputLifecycleObserver | null,
    runtimeAvailable: boolean,
    onlyAsFirstInput = false,
  ): AgentRunInputAdmission {
    if (!this.accepting || !runtimeAvailable) {
      return {
        accepted: false,
        code: "AGENT_RUN_NOT_ACCEPTING_INPUT",
        message: "AgentRun is not accepting input.",
      };
    }
    if (!message || !requiredString(message.content)) {
      return {
        accepted: false,
        code: "AGENT_RUN_INPUT_INVALID",
        message: "AgentRun input content must be a non-empty string.",
      };
    }
    // Any reserved input advanced the sequence: this instance already had input.
    if (onlyAsFirstInput && this.nextSequence > 1) {
      return { accepted: false, code: "AGENT_RUN_INPUT_NOT_FIRST", message: "AgentRun already had input." };
    }

    const entry: InputEntry = {
      sequence: this.nextSequence++,
      message,
      observer,
      acceptedAt: new Date().toISOString(),
      state: "reserved",
      dispatchKind: null,
      associatedTurnId: null,
      observedTurnId: null,
      pendingTerminal: null,
      heldTurnId: null,
      notInto: null,
      waitsForTerminalOf: null,
    };
    this.entries.push(entry);
    return { accepted: true, entrySequence: entry.sequence };
  }

  commitReservation(entrySequence: number): boolean {
    const entry = this.entries.find((candidate) => candidate.sequence === entrySequence);
    if (!entry || entry.state !== "reserved") return false;
    entry.state = "committed";
    safeNotify(entry.observer, { kind: "admitted" });
    return true;
  }

  releaseReservation(entrySequence: number): boolean {
    const entry = this.entries.find((candidate) => candidate.sequence === entrySequence);
    if (!entry || entry.state !== "committed") return false;
    entry.state = "queued";
    return true;
  }

  cancelReservation(entrySequence: number): boolean {
    const entry = this.entries.find((candidate) => candidate.sequence === entrySequence);
    if (!entry || entry.state !== "reserved") return false;
    this.removeEntry(entry);
    return true;
  }

  /**
   * Claims the next input in FIFO order. Entries already forwarded into the active
   * IDENTIFIED turn are skipped (they finish at that turn's terminal); any other
   * non-queued entry ahead stops the walk, which preserves order and reservations. So does a queued entry
   * waiting for a runtime turn's end: nothing behind it overtakes it.
   */
  claimNext(selection: AgentRunInputSelection): AgentRunInputDispatchClaim | null {
    if (this.activeClaim || selection.hasPendingTurnStart) return null;
    const activeTurnId = selection.activeTurn.kind === "IDENTIFIED" ? selection.activeTurn.turnId : null;
    let entry: InputEntry | null = null;
    for (const candidate of this.entries) {
      if (candidate.state === "terminal") continue;
      if ((candidate.state === "forwarded" || candidate.state === "held") && activeTurnId !== null && candidate.associatedTurnId === activeTurnId) {
        continue;
      }
      if (candidate.state === "queued" && candidate.waitsForTerminalOf === null) entry = candidate;
      break;
    }
    if (!entry) return null;

    let dispatch: AgentRunBackendInputDispatch;
    if (selection.activeTurn.kind === "NONE") {
      dispatch = { kind: "start_turn", message: entry.message };
    } else if (
      selection.activeTurn.kind === "IDENTIFIED" &&
      selection.capabilities.activeTurnAppend === "supported" &&
      entry.notInto !== selection.activeTurn.turnId
    ) {
      dispatch = {
        kind: "append_to_active_turn",
        turnId: selection.activeTurn.turnId,
        message: entry.message,
      };
    } else {
      return null;
    }

    entry.state = "claimed";
    entry.dispatchKind = dispatch.kind;
    entry.associatedTurnId = dispatch.kind === "append_to_active_turn" ? dispatch.turnId : null;
    this.activeClaim = entry;
    this.claimTerminalsSeen.clear();
    return { entrySequence: entry.sequence, dispatch };
  }

  isClaimForEntry(claim: AgentRunInputDispatchClaim, entrySequence: number): boolean {
    return claim.entrySequence === entrySequence &&
      this.activeClaim?.sequence === entrySequence;
  }

  observedClaimTurnId(claim: AgentRunInputDispatchClaim): string | null {
    return this.getActiveClaim(claim)?.observedTurnId ?? null;
  }

  applyDispatchResult(
    claim: AgentRunInputDispatchClaim,
    result: AgentRunBackendInputDispatchResult,
  ): AgentRunInputDispatchApplication {
    const entry = this.getActiveClaim(claim);
    if (!entry) return { forwarded: false };

    const undelivered = !result.forwarded && result.undeliveredRetryAsStart === true;
    if (undelivered && claim.dispatch.kind === "append_to_active_turn") { // nothing reached the provider: requeue
      entry.notInto = claim.dispatch.turnId;
      this.requeue(entry);
      return { forwarded: false };
    }
    // autobyteus-695: a start refused while the runtime runs its own turn waits for that turn's end. Only a claim that
    // saw no start of its own (R-1); one without the turn it waits for is a backend bug.
    if (undelivered && entry.observedTurnId === null) {
      const blockingTurnId = requiredString(result.blockingTurnId);
      if (!blockingTurnId) {
        this.failEntry(entry, { code: "AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION",
          message: "Runtime refused a turn start without naming the turn it waits for.", turnId: null });
        this.clearClaim(entry);
        return { forwarded: false };
      }
      entry.waitsForTerminalOf = this.claimTerminalsSeen.has(blockingTurnId) ? null : blockingTurnId;
      this.requeue(entry);
      return { forwarded: false };
    }
    if (!result.forwarded) {
      const protocolViolation = entry.observedTurnId !== null;
      this.failEntry(entry, {
        code: protocolViolation
          ? "AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION"
          : requiredString(result.code) ?? "RUNTIME_COMMAND_FAILED",
        message: protocolViolation
          ? "Provider rejected input after publishing a canonical turn start."
          : requiredString(result.message) ?? "Runtime rejected the input dispatch.",
        turnId: entry.observedTurnId,
      });
      this.clearClaim(entry);
      return { forwarded: false };
    }

    const resultTurnId = requiredString(result.turnId);
    const expectedTurnId = claim.dispatch.kind === "append_to_active_turn"
      ? claim.dispatch.turnId
      : entry.observedTurnId;
    if (resultTurnId && expectedTurnId && resultTurnId !== expectedTurnId) {
      this.failEntry(entry, {
        code: "AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION",
        message: "Provider input result conflicted with the canonical turn identity.",
        turnId: expectedTurnId,
      });
      this.clearClaim(entry);
      return { forwarded: false };
    }

    entry.state = "forwarded";
    entry.associatedTurnId = expectedTurnId ?? resultTurnId;
    safeNotify(entry.observer, {
      kind: "forwarded",
      dispatchKind: claim.dispatch.kind,
      turnId: entry.associatedTurnId,
      acceptedAt: entry.acceptedAt,
    });
    if (entry.associatedTurnId) {
      safeNotify(entry.observer, {
        kind: "turn_associated",
        turnId: entry.associatedTurnId,
      });
    }
    this.clearClaim(entry);
    this.applyPendingTerminal(entry);
    this.applyHeldProjection(entry);
    return { forwarded: true, turnId: entry.associatedTurnId };
  }

  applyDispatchFailure(claim: AgentRunInputDispatchClaim, error: unknown): void {
    const entry = this.getActiveClaim(claim);
    if (!entry) return;
    this.failEntry(entry, {
      code: entry.observedTurnId
        ? "AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION"
        : "RUNTIME_COMMAND_FAILED",
      message: entry.observedTurnId
        ? "Provider failed input dispatch after publishing a canonical turn start."
        : `Runtime input dispatch failed: ${error instanceof Error ? error.message : String(error)}`,
      turnId: entry.observedTurnId,
    });
    this.clearClaim(entry);
  }

  observeTurnStarted(turnId: string | null, origin: AgentRunTurnStartOrigin): void {
    // A turn the runtime started on its own is no message's turn: the backend's result decides (autobyteus-695).
    if (origin === "provider") return;
    if (this.activeClaim?.dispatchKind === "start_turn") {
      if (turnId && this.activeClaim.observedTurnId && this.activeClaim.observedTurnId !== turnId) {
        this.activeClaim.pendingTerminal = {
          kind: "failed",
          code: "AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION",
          message: "Provider published conflicting canonical turn-start identities.",
          turnId: this.activeClaim.observedTurnId,
        };
        return;
      }
      this.activeClaim.observedTurnId = turnId;
      return;
    }

    const entry = this.entries.find(
      (candidate) => candidate.state === "forwarded" && candidate.associatedTurnId === null,
    );
    if (!entry || !turnId) return;
    entry.associatedTurnId = turnId;
    safeNotify(entry.observer, { kind: "turn_associated", turnId });
  }

  observeTurnTerminal(terminal: Exclude<InputTerminal, { kind: "failed" }>): void {
    if (terminal.turnId) this.observeTurnEnd(terminal.turnId);
    const claim = this.activeClaim;
    if (claim && this.terminalMatchesEntry(claim, terminal.turnId)) {
      claim.pendingTerminal = terminal;
    }
    for (const entry of [...this.entries]) {
      if ((entry.state === "forwarded" || entry.state === "held") && this.terminalMatchesEntry(entry, terminal.turnId)) {
        this.finishEntry(entry, terminal);
      }
    }
  }

  observeTurnFailure(input: { turnId: string; code: string; message: string }): void {
    const terminal: InputTerminal = { kind: "failed", ...input };
    this.observeTurnEnd(input.turnId);
    if (this.activeClaim && this.terminalMatchesEntry(this.activeClaim, input.turnId)) {
      this.activeClaim.pendingTerminal = terminal;
    }
    for (const entry of [...this.entries]) {
      if ((entry.state === "forwarded" || entry.state === "held") && entry.associatedTurnId === input.turnId) {
        this.failEntry(entry, terminal);
      }
    }
  }

  observeRuntimeFailure(input: { code: string; message: string }): void {
    this.accepting = false;
    for (const entry of [...this.entries]) {
      if (entry.state === "terminal") continue;
      this.failEntry(entry, {
        kind: "failed",
        code: input.code,
        message: input.message,
        turnId: entry.associatedTurnId ?? entry.observedTurnId,
      });
    }
    this.activeClaim = null;
    this.resolveQuiescenceWaitersIfReady();
  }

  get highWaterMark(): number { return this.nextSequence - 1; }

  observeRecovery(block: CompactionRecoveryBlockDto | null): void {
    const held = block?.position.kind === "held_turn" && block.state !== "recovering" ? block.position.turnId : null;
    for (const entry of this.entries) {
      entry.heldTurnId = held && this.terminalMatchesEntry(entry, held) ? held : null;
      this.applyHeldProjection(entry);
    }
  }

  pendingSnapshot(): AgentPendingInputDto[] {
    return this.entries.filter(entry => entry.state !== "reserved" && entry.state !== "terminal").map(entry => ({
      sequence: entry.sequence, message_id: requiredString(entry.message.metadata.message_id),
      dedupe_key: requiredString(entry.message.metadata.dedupe_key),
      turn_id: entry.associatedTurnId ?? entry.observedTurnId,
      state: entry.heldTurnId ? "held" : entry.state === "forwarded" ? "forwarded" : "queued",
      content: entry.message.content, sender_type: entry.message.senderType as AgentPendingInputDto["sender_type"],
      // autobyteus-677 S-7: another node's owner wrote it; the window never shows it as its own person's.
      sender_peer_node: readPeerOwnerNode(entry.message.metadata),
      file_attachments: (entry.message.recordingFileAttachments ?? entry.message.contextFiles ?? []).map(file => ({
        uri: file.uri, file_type: file.fileType, file_name: file.fileName,
      })),
      accepted_at: entry.acceptedAt,
    }));
  }

  private applyHeldProjection(entry: InputEntry): void {
    if (entry.state === "forwarded" && entry.heldTurnId) {
      entry.state = "held"; safeNotify(entry.observer, { kind: "held", turnId: entry.heldTurnId });
    } else if (entry.state === "held" && !entry.heldTurnId) {
      entry.state = "forwarded";
      if (entry.associatedTurnId) safeNotify(entry.observer, { kind: "resumed", turnId: entry.associatedTurnId });
    }
  }

  quiesce(): void {
    this.accepting = false;
  }

  tryQuiesceIfAlreadyQuiescent(): boolean {
    if (!this.isQuiescent()) return false;
    this.accepting = false;
    return true;
  }

  fenceForRootShutdown(): void {
    this.rootShutdownFenced = true;
    this.accepting = false;
    for (const entry of [...this.entries]) {
      if (entry.state === "reserved") {
        this.removeEntry(entry);
        continue;
      }
      if (entry.state !== "committed" && entry.state !== "queued") continue;
      entry.state = "terminal";
      safeNotify(entry.observer, {
        kind: "cancelled",
        code: "AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD",
      });
      this.removeEntry(entry);
    }
  }

  reopen(): void {
    if (this.rootShutdownFenced) return;
    this.accepting = true;
  }

  settleUndeterminedDispatchAfterTermination(claim: AgentRunInputDispatchClaim): void {
    const entry = this.getActiveClaim(claim);
    if (!entry) return;
    this.failEntry(entry, { code: "AGENT_RUN_TERMINATED_DELIVERY_UNCONFIRMED",
      message: "Runtime stopped; input delivery was not confirmed and will not be replayed.", turnId: entry.observedTurnId });
    this.clearClaim(entry);
  }

  settleAcceptedTermination(): void {
    if (!this.isQuiescent()) {
      throw new Error("AgentRun termination cannot settle while submitted input remains unresolved.");
    }
    this.activeClaim = null;
  }

  waitForQuiescence(): Promise<void> {
    if (this.isQuiescent()) return Promise.resolve();
    return new Promise((resolve) => this.quiescenceWaiters.add(resolve));
  }

  get queuedEntryCount(): number {
    return this.entries.filter((entry) => entry.state === "queued").length;
  }

  get isQuiescentNow(): boolean { return this.isQuiescent(); }

  /** A turn ended: an entry waiting for it may be claimed again, and the claim in flight remembers it. */
  private observeTurnEnd(turnId: string): void {
    if (this.activeClaim) this.claimTerminalsSeen.add(turnId);
    for (const entry of this.entries) if (entry.waitsForTerminalOf === turnId) entry.waitsForTerminalOf = null;
  }

  /** Back to `queued` at its place, undelivered. A terminal seen meanwhile was the refusing turn's, not its own (CR-001). */
  private requeue(entry: InputEntry): void {
    entry.state = "queued";
    entry.dispatchKind = null;
    entry.associatedTurnId = null;
    entry.observedTurnId = null;
    entry.pendingTerminal = null;
    this.clearClaim(entry);
  }

  private getActiveClaim(claim: AgentRunInputDispatchClaim): InputEntry | null {
    return this.activeClaim?.sequence === claim.entrySequence ? this.activeClaim : null;
  }

  private clearClaim(entry: InputEntry): void {
    if (this.activeClaim === entry) {
      this.activeClaim = null;
      this.claimTerminalsSeen.clear();
      this.resolveQuiescenceWaitersIfReady();
    }
  }

  private terminalMatchesEntry(entry: InputEntry, turnId: string | null): boolean {
    if (turnId) {
      return entry.associatedTurnId === turnId || entry.observedTurnId === turnId;
    }
    return entry.associatedTurnId === null && entry.observedTurnId === null;
  }

  private applyPendingTerminal(entry: InputEntry): void {
    const terminal = entry.pendingTerminal;
    if (!terminal || (entry.state !== "forwarded" && entry.state !== "held")) return;
    if (terminal.kind === "failed") {
      this.failEntry(entry, terminal);
    } else {
      this.finishEntry(entry, terminal);
    }
  }

  private failEntry(
    entry: InputEntry,
    input: { code: string; message: string; turnId: string | null } | Extract<InputTerminal, { kind: "failed" }>,
  ): void {
    if (entry.state === "terminal") return;
    entry.state = "terminal";
    safeNotify(entry.observer, {
      kind: "failed",
      code: input.code,
      message: input.message,
      turnId: input.turnId,
    });
    this.removeEntry(entry);
  }

  private finishEntry(
    entry: InputEntry,
    terminal: Exclude<InputTerminal, { kind: "failed" }>,
  ): void {
    if (entry.state === "terminal") return;
    entry.state = "terminal";
    safeNotify(entry.observer, terminal);
    this.removeEntry(entry);
  }

  private removeEntry(entry: InputEntry): void {
    const index = this.entries.indexOf(entry);
    if (index >= 0) this.entries.splice(index, 1);
    this.resolveQuiescenceWaitersIfReady();
  }

  private isQuiescent(): boolean {
    return this.entries.length === 0 && this.activeClaim === null;
  }

  private resolveQuiescenceWaitersIfReady(): void {
    if (!this.isQuiescent()) return;
    const waiters = [...this.quiescenceWaiters];
    this.quiescenceWaiters.clear();
    waiters.forEach((resolve) => resolve());
  }
}
