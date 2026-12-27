import type { DatabaseSync } from "node:sqlite";
import type { ApplicationPlatformStateStore } from "../../application-storage/stores/application-platform-state-store.js";
import type { ConversationSwitch } from "../domain/conversation-switch.js";

const TABLE_NAME = "__autobyteus_conversation_switches";

// An application that has had no Save with a conversation to reach has no table: it has no waiting switch.
const hasTable = (db: DatabaseSync): boolean => Boolean(db.prepare(
  `SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ? LIMIT 1`,
).get(TABLE_NAME));

const ensureTable = (db: DatabaseSync): void => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
      binding_id TEXT NOT NULL,
      member_address TEXT NOT NULL,
      agent_definition_id TEXT NOT NULL,
      runtime_kind TEXT NOT NULL,
      llm_model_identifier TEXT NOT NULL,
      llm_config_json TEXT,
      saved_at TEXT NOT NULL,
      PRIMARY KEY (binding_id, member_address)
    );
  `);
};

/** Creates or replaces each conversation's waiting switch, inside the transaction of the Save that asks for them. */
export const writeConversationSwitches = (db: DatabaseSync, switches: readonly ConversationSwitch[]): void => {
  if (!switches.length) return;
  ensureTable(db);
  const write = db.prepare(
    `INSERT INTO ${TABLE_NAME}
       (binding_id, member_address, agent_definition_id, runtime_kind, llm_model_identifier, llm_config_json, saved_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(binding_id, member_address) DO UPDATE SET
       agent_definition_id = excluded.agent_definition_id,
       runtime_kind = excluded.runtime_kind,
       llm_model_identifier = excluded.llm_model_identifier,
       llm_config_json = excluded.llm_config_json,
       saved_at = excluded.saved_at`,
  );
  for (const item of switches) {
    write.run(item.bindingId, item.memberAddress, item.agentDefinitionId, item.runtimeKind, item.llmModelIdentifier,
      item.llmConfig ? JSON.stringify(item.llmConfig) : null, item.savedAt);
  }
};

/** A deleted binding's waiting switches go with it, inside the deletion's transaction. */
export const deleteBindingConversationSwitches = (db: DatabaseSync, bindingId: string): void => {
  if (hasTable(db)) db.prepare(`DELETE FROM ${TABLE_NAME} WHERE binding_id = ?`).run(bindingId);
};

const hydrate = (row: Record<string, unknown>): ConversationSwitch => ({
  bindingId: String(row.binding_id),
  memberAddress: String(row.member_address),
  agentDefinitionId: String(row.agent_definition_id),
  runtimeKind: String(row.runtime_kind),
  llmModelIdentifier: String(row.llm_model_identifier),
  llmConfig: row.llm_config_json === null ? null : JSON.parse(String(row.llm_config_json)) as Record<string, unknown>,
  savedAt: String(row.saved_at),
});

/** The waiting switches in an application's state (autobyteus-98). Only `ApplicationWaitingSwitches` reads and removes them. */
export class ApplicationConversationSwitchStore {
  constructor(private readonly dependencies: { platformStateStore: ApplicationPlatformStateStore }) {}

  async listForBinding(applicationId: string, bindingId: string): Promise<ConversationSwitch[]> {
    const result = await this.dependencies.platformStateStore.withExistingDatabase(applicationId, (db) => {
      if (!hasTable(db)) return [];
      return (db.prepare(
        `SELECT binding_id, member_address, agent_definition_id, runtime_kind, llm_model_identifier, llm_config_json, saved_at
           FROM ${TABLE_NAME} WHERE binding_id = ? ORDER BY member_address ASC`,
      ).all(bindingId) as Record<string, unknown>[]).map(hydrate);
    });
    return result ?? [];
  }

  /** The bindings that have a waiting switch. */
  async listBindingIds(applicationId: string): Promise<string[]> {
    const result = await this.dependencies.platformStateStore.withExistingDatabase(applicationId, (db) => {
      if (!hasTable(db)) return [];
      return (db.prepare(`SELECT DISTINCT binding_id FROM ${TABLE_NAME} ORDER BY binding_id ASC`)
        .all() as Array<{ binding_id: string }>).map((row) => row.binding_id);
    });
    return result ?? [];
  }

  /**
   * Removes one conversation's waiting switch: the one saved at `savedAt`, or whichever it has when `savedAt` is left out
   * (a pick, which counts over every earlier Save).
   */
  async remove(
    applicationId: string,
    target: Readonly<{ bindingId: string; memberAddress: string; savedAt?: string }>,
  ): Promise<void> {
    await this.dependencies.platformStateStore.withExistingTransaction(applicationId, (db) => {
      if (!hasTable(db)) return;
      const named = target.savedAt === undefined ? [] : [target.savedAt];
      db.prepare(`DELETE FROM ${TABLE_NAME} WHERE binding_id = ? AND member_address = ?${named.length ? " AND saved_at = ?" : ""}`)
        .run(target.bindingId, target.memberAddress, ...named);
    });
  }
}
