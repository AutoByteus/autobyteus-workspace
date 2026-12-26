import { readBusyRunRecord, removeBusyRunRecord, type BusyRunEntry } from "./busy-run-record.js";
import { buildRestartNotice } from "./restart-notice.js";
import { restartCauseOf } from "./restart-cause.js";
import type { PendingRestartReminder } from "./restart-reminder-record.js";
import type { RestartReminderService } from "./restart-reminder-service.js";
import type { RootWakeRule } from "./root-wake-rule.js";
import type { RunWaker, WakeNotices, WakeOutcome } from "./run-waker.js";

/** What the take kept for the wake after listening: the entries recorded by another release. */
export type PreviousSession = Readonly<{ recorded: number; updateEntries: readonly BusyRunEntry[] }>;

/** `reminded`: entries told with their next input (not an update); the others were woken, skipped or failed. */
export type ResumeReport = Readonly<{ recorded: number; reminded: number; skipped: number; resumed: number; failed: number }>;

/**
 * Tells the runs of the previous session that they were restarted (autobyteus-448, extending autobyteus-285 D3).
 *
 * `takePreviousSession()` runs right after the server is built, before this session records anything: it reads the
 * busy-run record, gives every entry its cause (`restartCauseOf`), hands all of them to the reminder service, which
 * persists them, and only then removes the record; the reminders of runs that must get none are pruned. Each run is
 * then told exactly once, by whichever comes first: its next input (the reminder rides it), or, for an update entry,
 * the wake after listening (`resumeAfterRestart`), which `RunWaker` carries out with the claimed reminder as the run's
 * notice. Every failure is logged; it never throws.
 */
export class RestartResumer {
  constructor(private readonly dependencies: Readonly<{
    recordPath: string;
    version: () => string | null;
    rootRule: Pick<RootWakeRule, "refusal">;
    waker: Pick<RunWaker, "wake">;
    reminders: Pick<RestartReminderService, "add" | "prune" | "claim" | "settleClaim">;
    now?: () => Date;
  }>) {}

  async takePreviousSession(): Promise<PreviousSession | null> {
    try {
      const read = await readBusyRunRecord(this.dependencies.recordPath);
      if (read.kind === "missing") return null;
      if (read.kind === "invalid") {
        console.warn(`Restart reminder: the busy-run record was invalid and is removed: ${read.reason}`);
        await removeBusyRunRecord(this.dependencies.recordPath);
        return null;
      }
      const current = this.dependencies.version();
      const restartedAt = (this.dependencies.now?.() ?? new Date()).toISOString();
      const { entries, shutdownAt } = read.record;
      const reminders: PendingRestartReminder[] = entries.map((entry) => Object.freeze({
        root: entry.root, agentRunId: entry.agentRunId, place: entry.place,
        cause: restartCauseOf(entry, shutdownAt, current), version: current, restartedAt, interruptedTurn: entry.status !== "idle",
      }));
      try { await this.dependencies.reminders.add(reminders); }
      catch (error) {
        // R-6: the record stays, but the new session's next change rewrites it; only this log line is certain.
        console.warn(`Restart reminder: the reminders could not be saved; the busy-run record is kept: ${String(error)}`);
        return null;
      }
      try { await removeBusyRunRecord(this.dependencies.recordPath); }
      catch (error) { console.warn(`Restart reminder: the busy-run record could not be removed: ${String(error)}`); }
      // REQ-005: a run whose Task is closed, or whose root is archived, terminated or gone, gets none.
      await this.dependencies.reminders.prune(async (reminder) => await this.dependencies.rootRule.refusal(reminder.root) === null);
      const updateEntries = entries.filter((entry) => restartCauseOf(entry, shutdownAt, current) === "update");
      console.info(`Restart reminder: ${entries.length} run(s) to tell, ${updateEntries.length} woken after the update`);
      return Object.freeze({ recorded: entries.length, updateEntries });
    } catch (error) {
      console.warn(`Restart reminder: the previous session could not be taken: ${String(error)}`);
      return null;
    }
  }

  async resumeAfterRestart(previous: PreviousSession | null): Promise<ResumeReport> {
    const recorded = previous?.recorded ?? 0;
    const updateEntries = previous?.updateEntries ?? [];
    const report = { recorded, reminded: recorded - updateEntries.length, skipped: 0, resumed: 0, failed: 0 };
    const current = this.dependencies.version();
    if (!updateEntries.length || current === null) return report;
    try {
      const outcomes = await this.dependencies.waker.wake(updateEntries, this.reminderNotices(), "Restart resume");
      const count = (kind: WakeOutcome["kind"]) => outcomes.filter((outcome) => outcome.kind === kind).length;
      const done = { ...report, skipped: count("skipped"), resumed: count("resumed"), failed: count("failed") };
      console.info(`Restart resume after the update to ${current}: ${done.resumed} resumed, ${done.skipped} skipped, ${done.failed} failed`);
      return done;
    } catch (error) {
      console.warn(`Restart resume failed: ${String(error)}`);
      return report;
    }
  }

  /** The pending reminders as the wake's notices: claimed before the post, delivered or returned after it. */
  private reminderNotices(): WakeNotices {
    const reminders = this.dependencies.reminders;
    return {
      claim: async ({ agentRunId }) => {
        const claim = await reminders.claim(agentRunId);
        return claim && {
          message: (resumedDelegated) => buildRestartNotice({ agentRunId, facts: claim.reminder, resumedDelegated }),
          settle: (delivered) => reminders.settleClaim(claim, delivered ? "delivered" : "returned"),
        };
      },
      skipReasons: {
        unclaimed: "its next input carried the reminder",
        notFirst: "the run already had input; its next input carries the reminder",
      },
    };
  }
}
