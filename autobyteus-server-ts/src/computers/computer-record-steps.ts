import type { ComputerRecord, ComputerRecordsStore } from "./computer-records-store.js";

/** A step's outcome: the records to write (omitted: nothing written), what the step answers, and what follows the write in the step. */
export type StepOutcome<T> = Readonly<{ write?: readonly ComputerRecord[]; value: T; afterWrite?: () => void }>;

/** A computer that runs or is about to: counted against `maxRunning`, and it keeps the engine running. */
export const isActive = (record: Pick<ComputerRecord, "state">): boolean =>
  record.state === "starting" || record.state === "ready" || record.state === "stopping";

/** The kept computers whose containers and volumes an engine start keeps (DS-002 `keep`). */
export const keptIds = (records: readonly ComputerRecord[]): string[] =>
  records.filter((record) => record.owner.kind === "user").map((record) => record.computerId);

/**
 * `ComputerManager`'s serialized record steps (752 AR-001; autobyteus-808 DS-L1): every read-modify-write of the records
 * runs in one tail, so each state change is a compare-and-set against the records as the previous step left them. Only
 * `ComputerManager` and its kept-computer lifecycle (`KeptComputers`) use it.
 */
export class ComputerRecordSteps {
  private tail: Promise<unknown> = Promise.resolve();

  constructor(private readonly store: Pick<ComputerRecordsStore, "read" | "write">) {}

  /** The records now, outside the tail (a read that may run beside a step). */
  read(): Promise<readonly ComputerRecord[]> {
    return this.store.read();
  }

  /** One step: reads the records, runs `body`, writes what it returns to write, then runs its `afterWrite`; all in the tail. */
  step<T>(body: (records: readonly ComputerRecord[]) => StepOutcome<T> | Promise<StepOutcome<T>>): Promise<T> {
    return this.serialized(async () => {
      const outcome = await body(await this.store.read());
      if (outcome.write) await this.store.write(outcome.write);
      outcome.afterWrite?.();
      return outcome.value;
    });
  }

  /**
   * A compare-and-set on one record: `change` gets it (or `undefined` when it is gone) and all records, and returns its
   * new form, `null` to leave everything as it is, or `"delete"` to drop it (it may throw to refuse). `afterWrite` gets
   * the records as written, in the same step. Returns the record as it was before the change, or `null`.
   */
  update(
    computerId: string,
    change: (record: ComputerRecord | undefined, records: readonly ComputerRecord[]) => ComputerRecord | null | "delete",
    afterWrite?: (records: readonly ComputerRecord[]) => void,
  ): Promise<ComputerRecord | null> {
    return this.step((records) => {
      const current = records.find((record) => record.computerId === computerId);
      const next = change(current, records);
      if (next === null || !current) return { value: null };
      const written = next === "delete"
        ? records.filter((record) => record !== current)
        : records.map((record) => (record === current ? Object.freeze(next) : record));
      return { write: written, value: current, afterWrite: afterWrite && (() => afterWrite(written)) };
    });
  }

  private serialized<T>(operation: () => Promise<T>): Promise<T> {
    const next = this.tail.then(operation, operation);
    this.tail = next.catch(() => undefined);
    return next;
  }
}
