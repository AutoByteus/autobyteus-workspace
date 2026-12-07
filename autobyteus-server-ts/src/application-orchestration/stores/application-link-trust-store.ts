import type { ApplicationGlobalPlatformStateStore } from "../../application-storage/stores/application-global-platform-state-store.js";

/**
 * Record T (autobyteus-749): the applications whose links open without AutoByteus's box ("Don't ask again"). A row
 * means trusted; no row means "ask", the default. It lives in the global database, so it never needs an application's
 * storage (732 AR-013).
 */
export class ApplicationLinkTrustStore {
  constructor(private readonly dependencies: { globalPlatformStateStore: ApplicationGlobalPlatformStateStore }) {}

  isTrusted(applicationId: string): boolean {
    return this.dependencies.globalPlatformStateStore.withDatabase((db) =>
      db.prepare(`SELECT 1 FROM __autobyteus_application_link_trust WHERE application_id = ? LIMIT 1`)
        .get(applicationId) !== undefined);
  }

  add(applicationId: string): void {
    this.dependencies.globalPlatformStateStore.withDatabase((db) => {
      db.prepare(`INSERT OR IGNORE INTO __autobyteus_application_link_trust (application_id) VALUES (?)`).run(applicationId);
    });
  }

  remove(applicationIds: readonly string[]): void {
    if (applicationIds.length === 0) return;
    this.dependencies.globalPlatformStateStore.withTransaction((db) => {
      const statement = db.prepare(`DELETE FROM __autobyteus_application_link_trust WHERE application_id = ?`);
      for (const applicationId of applicationIds) statement.run(applicationId);
    });
  }
}
