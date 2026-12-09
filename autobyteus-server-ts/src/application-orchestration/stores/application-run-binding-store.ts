import type { ApplicationAgentBindingRecord } from "../domain/models.js";
import type { DatabaseSync } from "node:sqlite";
import type {
  ApplicationAgentBindingListFilter,
  ApplicationExecutionResourceRef,
} from "@autobyteus/application-sdk-contracts";
import type { ApplicationPlatformStateStore } from "../../application-storage/stores/application-platform-state-store.js";
import { ApplicationRunBindingRecordCodec } from "../domain/application-run-binding-record-codec.js";

export const APPLICATION_AGENT_TEAM_MEMBER_STORAGE_RUNTIME_KIND = "AGENT_TEAM_MEMBER" as const;

const ensureTables = (db: DatabaseSync): void => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS __autobyteus_run_bindings (
      binding_id TEXT PRIMARY KEY,
      launch_request_id TEXT NOT NULL,
      status TEXT NOT NULL,
      runtime_subject TEXT NOT NULL,
      agent_run_id TEXT,
      team_run_id TEXT,
      definition_id TEXT NOT NULL,
      resource_owner TEXT NOT NULL,
      resource_kind TEXT NOT NULL,
      resource_local_id TEXT,
      resource_definition_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      terminated_at TEXT,
      last_error_message TEXT,
      summary_json TEXT NOT NULL,
      ended_as TEXT NOT NULL DEFAULT 'DONE' CHECK (ended_as IN ('DONE','STOPPED','FAILED'))
    );
    CREATE INDEX IF NOT EXISTS __autobyteus_run_bindings_by_status
      ON __autobyteus_run_bindings (status, updated_at DESC);
    CREATE UNIQUE INDEX IF NOT EXISTS __autobyteus_run_bindings_by_launch_request_id
      ON __autobyteus_run_bindings (launch_request_id);

    CREATE TABLE IF NOT EXISTS __autobyteus_run_binding_members (
      binding_id TEXT NOT NULL,
      member_address TEXT NOT NULL,
      display_name TEXT NOT NULL,
      agent_run_id TEXT NOT NULL,
      runtime_kind TEXT NOT NULL,
      PRIMARY KEY (binding_id, member_address)
    );
  `);
  // Record D (autobyteus-732, SR-009) on a table made before it: 'DONE', what such a binding has always shown.
  if (!hasEndedAsColumn(db)) {
    db.exec(`ALTER TABLE __autobyteus_run_bindings
      ADD COLUMN ended_as TEXT NOT NULL DEFAULT 'DONE' CHECK (ended_as IN ('DONE','STOPPED','FAILED'))`);
  }
};

const hasEndedAsColumn = (db: DatabaseSync): boolean =>
  (db.prepare(`PRAGMA table_info(__autobyteus_run_bindings)`).all() as Array<{ name: string }>)
    .some((column) => column.name === "ended_as");

/** Record D: how a binding ended. Written once, at its terminal transition; read only for an ended binding. */
export type ApplicationRunBindingEndedAs = "DONE" | "STOPPED" | "FAILED";

/** A binding with record D, for the Agent activity projection. */
export type ApplicationRunBindingActivityRecord = Readonly<{
  binding: ApplicationAgentBindingRecord;
  endedAs: ApplicationRunBindingEndedAs;
}>;

const hasBindingState = (db: DatabaseSync): boolean => Boolean(db.prepare(
  `SELECT 1
     FROM sqlite_master
    WHERE type = 'table'
      AND name = '__autobyteus_run_bindings'
    LIMIT 1`,
).get());

const hasJournalTable = (db: DatabaseSync): boolean => Boolean(db.prepare(
  `SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = '__autobyteus_execution_event_journal' LIMIT 1`,
).get());

const cloneSummary = (summary: ApplicationAgentBindingRecord): ApplicationAgentBindingRecord => structuredClone(summary);

const hydrateSummary = (row: { summary_json: string }): ApplicationAgentBindingRecord =>
  ApplicationRunBindingRecordCodec.decode(JSON.parse(row.summary_json));

const normalizeResourceColumns = (executionResourceRef: ApplicationExecutionResourceRef) => ({
  source: executionResourceRef.source,
  kind: executionResourceRef.kind,
  localId: executionResourceRef.source === "bundle" ? executionResourceRef.localId : null,
  definitionId: executionResourceRef.source === "shared" ? executionResourceRef.definitionId : null,
});

export class ApplicationRunBindingStore {
  constructor(
    private readonly dependencies: {
      platformStateStore: ApplicationPlatformStateStore;
    },
  ) {}

  private get platformStateStore(): ApplicationPlatformStateStore {
    return this.dependencies.platformStateStore;
  }

  /** `endedAs`, given at a binding's terminal transition only, sets record D (autobyteus-732). */
  async persistBinding(
    summary: ApplicationAgentBindingRecord,
    options: Readonly<{ endedAs?: ApplicationRunBindingEndedAs }> = {},
  ): Promise<ApplicationAgentBindingRecord> {
    const current = ApplicationRunBindingRecordCodec.decode(summary);
    return this.platformStateStore.withTransaction(current.applicationId, (db) => {
      ensureTables(db);
      const resourceColumns = normalizeResourceColumns(current.executionResourceRef);
      db.prepare(
        `INSERT INTO __autobyteus_run_bindings (
           binding_id,
           launch_request_id,
           status,
           runtime_subject,
           agent_run_id,
           team_run_id,
           definition_id,
           resource_owner,
           resource_kind,
           resource_local_id,
           resource_definition_id,
           created_at,
           updated_at,
           terminated_at,
           last_error_message,
           summary_json
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(binding_id) DO UPDATE SET
           launch_request_id = excluded.launch_request_id,
           status = excluded.status,
           runtime_subject = excluded.runtime_subject,
           agent_run_id = excluded.agent_run_id,
           team_run_id = excluded.team_run_id,
           definition_id = excluded.definition_id,
           resource_owner = excluded.resource_owner,
           resource_kind = excluded.resource_kind,
           resource_local_id = excluded.resource_local_id,
           resource_definition_id = excluded.resource_definition_id,
           created_at = excluded.created_at,
           updated_at = excluded.updated_at,
           terminated_at = excluded.terminated_at,
           last_error_message = excluded.last_error_message,
           summary_json = excluded.summary_json`,
      ).run(
        current.bindingId,
        current.launchRequestId,
        current.status,
        current.runtime.subject,
        current.runtime.subject === "AGENT_RUN" ? current.runtime.agentRunId : null,
        current.runtime.subject === "TEAM_RUN" ? current.runtime.teamRunId : null,
        current.runtime.definitionId,
        resourceColumns.source,
        resourceColumns.kind,
        resourceColumns.localId,
        resourceColumns.definitionId,
        current.createdAt,
        current.updatedAt,
        current.terminatedAt,
        current.lastErrorMessage,
        JSON.stringify(current),
      );
      if (options.endedAs !== undefined) {
        db.prepare(`UPDATE __autobyteus_run_bindings SET ended_as = ? WHERE binding_id = ?`)
          .run(options.endedAs, current.bindingId);
      }

      db.prepare(`DELETE FROM __autobyteus_run_binding_members WHERE binding_id = ?`).run(current.bindingId);
      const insertMember = db.prepare(
        `INSERT INTO __autobyteus_run_binding_members (
           binding_id,
           member_address,
           display_name,
           agent_run_id,
           runtime_kind
         ) VALUES (?, ?, ?, ?, ?)`,
      );
      for (const member of current.runtime.members) {
        insertMember.run(
          current.bindingId,
          member.memberAddress,
          member.displayName,
          member.agentRunId,
          APPLICATION_AGENT_TEAM_MEMBER_STORAGE_RUNTIME_KIND,
        );
      }
      return cloneSummary(current);
    });
  }

  async getBinding(
    applicationId: string,
    bindingId: string,
  ): Promise<ApplicationAgentBindingRecord | null> {
    const result = await this.platformStateStore.withExistingDatabase(applicationId, (db) => {
      if (!hasBindingState(db)) return null;
      const row = db
        .prepare(`SELECT summary_json FROM __autobyteus_run_bindings WHERE binding_id = ? LIMIT 1`)
        .get(bindingId) as { summary_json: string } | undefined;
      return row ? cloneSummary(hydrateSummary(row)) : null;
    });
    return result ?? null;
  }

  async findBindingByLaunchRequestId(
    applicationId: string,
    launchRequestId: string,
  ): Promise<ApplicationAgentBindingRecord | null> {
    const result = await this.platformStateStore.withExistingDatabase(applicationId, (db) => {
      if (!hasBindingState(db)) return null;
      const row = db
        .prepare(
          `SELECT summary_json
             FROM __autobyteus_run_bindings
            WHERE launch_request_id = ?
            LIMIT 1`,
        )
        .get(launchRequestId.trim()) as { summary_json: string } | undefined;
      return row ? cloneSummary(hydrateSummary(row)) : null;
    });
    return result ?? null;
  }

  async listBindings(
    applicationId: string,
    filter?: ApplicationAgentBindingListFilter | null,
  ): Promise<ApplicationAgentBindingRecord[]> {
    const result = await this.platformStateStore.withExistingDatabase(applicationId, (db) => {
      if (!hasBindingState(db)) return [];
      const conditions = ["1 = 1"];
      const params: Array<string> = [];
      if (filter?.status?.trim()) {
        conditions.push("status = ?");
        params.push(filter.status.trim());
      }
      const rows = db
        .prepare(
          `SELECT summary_json
             FROM __autobyteus_run_bindings
            WHERE ${conditions.join(" AND ")}
            ORDER BY updated_at DESC, created_at DESC`,
        )
        .all(...params) as Array<{ summary_json: string }>;
      return rows.map((row) => cloneSummary(hydrateSummary(row)));
    });
    return result ?? [];
  }

  /** Every binding of the app with record D, newest first (the Agent activity projection, autobyteus-732). */
  async listBindingActivity(applicationId: string): Promise<ApplicationRunBindingActivityRecord[]> {
    const result = await this.platformStateStore.withExistingDatabase(applicationId, (db) => {
      if (!hasBindingState(db)) return [];
      const endedAs = hasEndedAsColumn(db) ? "ended_as" : "'DONE'";
      const rows = db
        .prepare(
          `SELECT summary_json, ${endedAs} AS ended_as
             FROM __autobyteus_run_bindings
            ORDER BY updated_at DESC, created_at DESC`,
        )
        .all() as Array<{ summary_json: string; ended_as: ApplicationRunBindingEndedAs }>;
      return rows.map((row) => Object.freeze({
        binding: cloneSummary(hydrateSummary(row)),
        endedAs: row.ended_as,
      }));
    });
    return result ?? [];
  }

  /**
   * Deletes one binding with its member rows and its event journal rows (the journal names a binding by its launch
   * request ID) in one transaction (autobyteus-80 UC-002). Nothing to delete is a no-op, so a repeated delete completes.
   */
  async deleteBinding(applicationId: string, bindingId: string): Promise<void> {
    await this.platformStateStore.withExistingTransaction(applicationId, (db) => {
      if (!hasBindingState(db)) return;
      const row = db.prepare(`SELECT launch_request_id FROM __autobyteus_run_bindings WHERE binding_id = ? LIMIT 1`)
        .get(bindingId) as { launch_request_id: string } | undefined;
      if (!row) return;
      if (hasJournalTable(db)) {
        db.prepare(`DELETE FROM __autobyteus_execution_event_journal WHERE launch_request_id = ?`).run(row.launch_request_id);
      }
      db.prepare(`DELETE FROM __autobyteus_run_binding_members WHERE binding_id = ?`).run(bindingId);
      db.prepare(`DELETE FROM __autobyteus_run_bindings WHERE binding_id = ?`).run(bindingId);
    });
  }

  async listNonterminalBindings(applicationId: string): Promise<ApplicationAgentBindingRecord[]> {
    const result = await this.platformStateStore.withExistingDatabase(applicationId, (db) => {
      if (!hasBindingState(db)) return [];
      const rows = db
        .prepare(
          `SELECT summary_json
             FROM __autobyteus_run_bindings
            WHERE status IN ('ATTACHED', 'TERMINATING', 'FAILED')
            ORDER BY updated_at DESC`,
        )
        .all() as Array<{ summary_json: string }>;
      return rows.map((row) => cloneSummary(hydrateSummary(row)));
    });
    return result ?? [];
  }
}
