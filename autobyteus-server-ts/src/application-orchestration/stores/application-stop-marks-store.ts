import type { ApplicationGlobalPlatformStateStore } from "../../application-storage/stores/application-global-platform-state-store.js";

/**
 * Record C (autobyteus-732): the applications the user stopped. Only `ApplicationRunControlService` writes it (Stop marks,
 * Enter clears); the launcher, event dispatch, return-to-service and the running feed read it. It survives a restart.
 */
export class ApplicationStopMarks {
  constructor(private readonly dependencies: { globalPlatformStateStore: ApplicationGlobalPlatformStateStore }) {}

  mark(applicationId: string): void {
    this.dependencies.globalPlatformStateStore.withDatabase((db) => {
      db.prepare(
        `INSERT OR IGNORE INTO __autobyteus_user_stopped_applications (application_id) VALUES (?)`,
      ).run(applicationId);
    });
  }

  clear(applicationId: string): void {
    this.dependencies.globalPlatformStateStore.withDatabase((db) => {
      db.prepare(`DELETE FROM __autobyteus_user_stopped_applications WHERE application_id = ?`).run(applicationId);
    });
  }

  isStopped(applicationId: string): boolean {
    return this.dependencies.globalPlatformStateStore.withDatabase((db) =>
      db.prepare(`SELECT 1 FROM __autobyteus_user_stopped_applications WHERE application_id = ? LIMIT 1`)
        .get(applicationId) !== undefined);
  }

  list(): string[] {
    return this.dependencies.globalPlatformStateStore.withDatabase((db) =>
      (db.prepare(`SELECT application_id FROM __autobyteus_user_stopped_applications ORDER BY application_id`)
        .all() as Array<{ application_id: string }>).map((row) => row.application_id));
  }
}
