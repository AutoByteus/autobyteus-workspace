import type { DatabaseSync } from "node:sqlite";
import type { ApplicationGlobalPlatformStateStore } from "../../application-storage/stores/application-global-platform-state-store.js";
import type { ApplicationRunLookupRecord } from "../domain/models.js";

const insertRows = (db: DatabaseSync, applicationId: string, bindingId: string, runIds: string[]): void => {
  const insertRow = db.prepare(
    `INSERT OR REPLACE INTO __autobyteus_application_run_lookup (
       run_id,
       application_id,
       binding_id,
       updated_at
     ) VALUES (?, ?, ?, ?)`,
  );
  const updatedAt = new Date().toISOString();
  for (const runId of Array.from(new Set(runIds.filter((value) => value.trim().length > 0)))) {
    insertRow.run(runId, applicationId, bindingId, updatedAt);
  }
};

export class ApplicationRunLookupStore {
  constructor(
    private readonly dependencies: {
      globalPlatformStateStore: ApplicationGlobalPlatformStateStore;
    },
  ) {}

  private get globalPlatformStateStore(): ApplicationGlobalPlatformStateStore {
    return this.dependencies.globalPlatformStateStore;
  }

  getLookupByRunId(runId: string): ApplicationRunLookupRecord | null {
    return this.globalPlatformStateStore.withDatabase((db) => {
      const row = db
        .prepare(
          `SELECT run_id, application_id, binding_id
             FROM __autobyteus_application_run_lookup
            WHERE run_id = ?
            LIMIT 1`,
        )
        .get(runId) as { run_id: string; application_id: string; binding_id: string } | undefined;
      if (!row) {
        return null;
      }
      return {
        runId: row.run_id,
        applicationId: row.application_id,
        bindingId: row.binding_id,
      } satisfies ApplicationRunLookupRecord;
    });
  }

  /** The lookups of these runs (one read for a whole run list); runs no application owns are absent. */
  getLookupsByRunIds(runIds: readonly string[]): Map<string, ApplicationRunLookupRecord> {
    const wanted = new Set(runIds);
    if (wanted.size === 0) return new Map();
    return this.globalPlatformStateStore.withDatabase((db) => {
      const rows = db
        .prepare(`SELECT run_id, application_id, binding_id FROM __autobyteus_application_run_lookup`)
        .all() as Array<{ run_id: string; application_id: string; binding_id: string }>;
      return new Map(rows.filter((row) => wanted.has(row.run_id)).map((row) => [row.run_id, {
        runId: row.run_id,
        applicationId: row.application_id,
        bindingId: row.binding_id,
      } satisfies ApplicationRunLookupRecord]));
    });
  }

  replaceBindingLookups(applicationId: string, bindingId: string, runIds: string[]): void {
    this.globalPlatformStateStore.withTransaction((db) => {
      db.prepare(
        `DELETE FROM __autobyteus_application_run_lookup
          WHERE application_id = ?
            AND binding_id = ?`,
      ).run(applicationId, bindingId);
      insertRows(db, applicationId, bindingId, runIds);
    });
  }

  /** Deletes one binding's rows (autobyteus-80 UC-002); none is a no-op. */
  deleteBindingLookups(applicationId: string, bindingId: string): void {
    this.globalPlatformStateStore.withTransaction((db) => {
      db.prepare(`DELETE FROM __autobyteus_application_run_lookup WHERE application_id = ? AND binding_id = ?`)
        .run(applicationId, bindingId);
    });
  }

  /**
   * Rebuilds one application's rows from its binding records, open and ended (SR-008), in one transaction: the index
   * never lacks an ended run while recovery attaches the open bindings.
   */
  rebuildApplication(applicationId: string, bindings: ReadonlyArray<Readonly<{ bindingId: string; runIds: string[] }>>): void {
    this.globalPlatformStateStore.withTransaction((db) => {
      db.prepare(`DELETE FROM __autobyteus_application_run_lookup WHERE application_id = ?`).run(applicationId);
      for (const binding of bindings) insertRows(db, applicationId, binding.bindingId, binding.runIds);
    });
  }
}
