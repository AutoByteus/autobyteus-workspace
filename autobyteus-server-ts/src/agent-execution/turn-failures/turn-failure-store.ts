import fs from "node:fs/promises";
import type { TurnFailedPayload } from "../domain/turn-failure-payload.js";
import {
  openTurnFailureOf,
  readTurnFailures,
  turnFailuresFilePath,
  type TurnFailureLine,
} from "./turn-failure-records.js";

/** What asking to continue a failure found (autobyteus-83 DEC-016): the claim, or why there is none. */
export type TurnFailureClaim =
  | Readonly<{ kind: "claimed"; turnId: string }>
  /** Another continue holds the failure, or already took it (the user's click, another client, Model Routing). */
  | Readonly<{ kind: "already_continued" }>
  /** No such failure, or a newer turn started since it: there is nothing to continue. */
  | Readonly<{ kind: "not_continuable" }>;

/**
 * The one writer of every run's `turn_failures.jsonl`, and the one owner of "one continue per failure" (autobyteus-83
 * REQ-007, DEC-016):
 * - a per-run write queue, so lines are appended in the order they were asked, and a reader that asks "is this
 *   written?" (`whenWritten`) waits for the lines asked so far;
 * - claims, in memory: a continue claims the failure first, and only the claim holder posts; it is dropped when the
 *   continue is accepted (`markContinued` appends the `continued` line) or released. A restart forgets a claim in
 *   flight: the failure stays open and Continue is offered again, with no continue turn started, so no duplicate.
 * A run is known to the store by its memory directory, bound when its recorder attaches. One instance serves the
 * process: the recorder, the continuation and Model Routing's listener all receive it.
 */
export class TurnFailureStore {
  private readonly directories = new Map<string, string>();
  private readonly queues = new Map<string, Promise<void>>();
  private readonly claims = new Map<string, string>();

  /** Tells the store where a run's file is (idempotent). Called by the run's recorder when it attaches. */
  bind(runId: string, memoryDir: string): void {
    this.directories.set(runId, memoryDir);
  }

  appendFailure(runId: string, failure: TurnFailedPayload, occurredAt: number): Promise<void> {
    return this.append(runId, {
      record: "failure",
      turnId: failure.turn_id,
      occurredAt: new Date(occurredAt).toISOString(),
      code: failure.code,
      message: failure.message,
      errorKind: failure.error_kind,
      runtimeKind: failure.runtime_kind,
      llmModelIdentifier: failure.llm_model_identifier,
    });
  }

  /** A newer turn started: the failure of `turnId` is no longer the run's latest turn. */
  appendClosed(runId: string, turnId: string): Promise<void> {
    return this.append(runId, { record: "closed", turnId });
  }

  /** The failure's one continue was accepted: appends `continued` and drops the claim. */
  async markContinued(runId: string, turnId: string): Promise<void> {
    try {
      await this.append(runId, { record: "continued", turnId });
    } finally {
      this.release(runId, turnId);
    }
  }

  /** Claims the failure of `turnId` for one continue. */
  async claim(runId: string, turnId: string): Promise<TurnFailureClaim> {
    // A just-emitted failure is visible to the claim once its line is written.
    await this.whenWritten(runId);
    const directory = this.directories.get(runId);
    if (!directory) return { kind: "not_continuable" };
    const record = readTurnFailures(directory).find((candidate) => candidate.turnId === turnId);
    if (!record) return { kind: "not_continuable" };
    if (record.continued || this.claims.get(runId) === turnId) return { kind: "already_continued" };
    if (record.closed) return { kind: "not_continuable" };
    this.claims.set(runId, turnId);
    return { kind: "claimed", turnId };
  }

  /** Claims the run's open failure, for a caller whose event names no turn (Model Routing's usage-limit event). */
  async claimOpen(runId: string): Promise<TurnFailureClaim> {
    await this.whenWritten(runId);
    const directory = this.directories.get(runId);
    const open = directory ? openTurnFailureOf(directory) : null;
    if (!open) return { kind: "not_continuable" };
    if (this.claims.get(runId) === open.turnId) return { kind: "already_continued" };
    this.claims.set(runId, open.turnId);
    return { kind: "claimed", turnId: open.turnId };
  }

  /** Gives the claim back (a refusal, a post that was not accepted, nothing usable to switch to). */
  release(runId: string, turnId: string): void {
    if (this.claims.get(runId) === turnId) this.claims.delete(runId);
  }

  /** Resolves once every line asked for this run so far is written. */
  whenWritten(runId: string): Promise<void> {
    return this.queues.get(runId) ?? Promise.resolve();
  }

  private append(runId: string, line: TurnFailureLine): Promise<void> {
    const directory = this.directories.get(runId);
    if (!directory) {
      console.warn(`[turn-failures] no memory directory is bound for run '${runId}': its ${line.record} line is not stored.`);
      return Promise.resolve();
    }
    const written = (this.queues.get(runId) ?? Promise.resolve())
      .then(async () => {
        await fs.mkdir(directory, { recursive: true });
        await fs.appendFile(turnFailuresFilePath(directory), `${JSON.stringify(line)}\n`, "utf8");
      })
      .catch((error: unknown) => {
        console.error(`[turn-failures] could not store the ${line.record} line of run '${runId}': ${String(error)}`);
      });
    this.queues.set(runId, written);
    return written;
  }
}
