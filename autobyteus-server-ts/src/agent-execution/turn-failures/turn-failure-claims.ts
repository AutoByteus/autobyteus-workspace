import { openTurnFailureOf, turnFailureStateOf, type TurnFailureRecord } from "./turn-failure-records.js";

/** What asking to continue a failure found (autobyteus-83 DEC-016): the claim, or why there is none. */
export type TurnFailureClaim =
  | Readonly<{ kind: "claimed"; turnId: string }>
  /** Another continue holds the failure, or already took it (the user's click, another client, Model Routing). */
  | Readonly<{ kind: "already_continued" }>
  /** No such failure, or a newer turn started since it: there is nothing to continue. */
  | Readonly<{ kind: "not_continuable" }>;

/**
 * The run's memory recorder, as the claims need it (`AgentRunMemoryRecorder`): when everything it was asked to write so far
 * is written, and where an attached run's traces are (a run that is not attached has no directory there).
 */
export type TurnFailureRecords = Readonly<{
  whenPersisted(runId: string): Promise<void>;
  memoryDirOf(runId: string): string | null;
}>;

/**
 * The one owner of "one continue per failure" (autobyteus-83 REQ-007, DEC-016), in memory only: the failure itself and
 * whether it was continued are facts of the run's raw traces (`turn-failure-records.ts`). A continue claims the failure
 * first, and only the claim holder posts. The claim is kept while the continue is in flight and dropped when it is accepted
 * (`markContinued` moves the failure to a small per-run set of continued turns, so a second click in this process answers
 * "already continued" before the notice's record is written) or released. After a restart nothing is in memory: the claim is
 * answered from the traces (the next turn begins with a continue notice, or does not). A claim in flight at a restart is
 * forgotten: the failure stays open and Continue is offered again, with no continue turn started, so no duplicate.
 * One instance serves the process: the continuation and Model Routing's listener receive it.
 */
export class TurnFailureClaims {
  private readonly claims = new Map<string, string>();
  private readonly continued = new Map<string, Set<string>>();

  constructor(private readonly records: TurnFailureRecords) {}

  /**
   * Claims the failure of `turnId` for one continue. The caller names the run's memory directory (the continuation's one
   * source of it): a Team member or Org unit that has not started has no recorder attached, but the user's Continue still
   * restores its root and reads its traces from the folder the handler resolved.
   */
  async claim(runId: string, turnId: string, memoryDir: string): Promise<TurnFailureClaim> {
    // A just-emitted failure is visible to the claim once its record is written. Everything after this wait is one
    // synchronous step, so two clicks never both pass the check below.
    await this.records.whenPersisted(runId);
    if (this.hasContinued(runId, turnId) || this.claims.get(runId) === turnId) return { kind: "already_continued" };
    const state = turnFailureStateOf(memoryDir, turnId);
    if (state.kind === "continued") return { kind: "already_continued" };
    if (state.kind !== "open") return { kind: "not_continuable" };
    this.claims.set(runId, turnId);
    return { kind: "claimed", turnId };
  }

  /**
   * The run's open failure, read without claiming it (autobyteus-771 AR-001): the turn a usage-limit event's proposal is
   * for. Null when the run has no open failure (no card exists) or its recorder is not attached.
   */
  async openFailureOf(runId: string): Promise<TurnFailureRecord | null> {
    await this.records.whenPersisted(runId);
    const memoryDir = this.records.memoryDirOf(runId);
    return memoryDir ? openTurnFailureOf(memoryDir) : null;
  }

  /**
   * Claims the run's open failure, for a caller whose event names no turn (Model Routing's usage-limit event). The event
   * comes from a live agent, so its recorder is attached and names the run's traces.
   */
  async claimOpen(runId: string): Promise<TurnFailureClaim> {
    await this.records.whenPersisted(runId);
    const memoryDir = this.records.memoryDirOf(runId);
    const open = memoryDir ? openTurnFailureOf(memoryDir) : null;
    if (!open) return { kind: "not_continuable" };
    if (this.hasContinued(runId, open.turnId) || this.claims.get(runId) === open.turnId) return { kind: "already_continued" };
    this.claims.set(runId, open.turnId);
    return { kind: "claimed", turnId: open.turnId };
  }

  /** The failure's one continue was accepted: it is continued from now on, and the claim is dropped. */
  markContinued(runId: string, turnId: string): void {
    const turns = this.continued.get(runId) ?? new Set<string>();
    turns.add(turnId);
    this.continued.set(runId, turns);
    this.release(runId, turnId);
  }

  /** Gives the claim back (a refusal, a post that was not accepted, nothing usable to switch to). */
  release(runId: string, turnId: string): void {
    if (this.claims.get(runId) === turnId) this.claims.delete(runId);
  }

  private hasContinued(runId: string, turnId: string): boolean {
    return this.continued.get(runId)?.has(turnId) ?? false;
  }
}
