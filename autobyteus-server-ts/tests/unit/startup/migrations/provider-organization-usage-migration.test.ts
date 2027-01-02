import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import {
  insertInto, insertReleasedDailyRow, one, releasedSchema, RUNTIME_MODELS_SQL_MIGRATION, sqlMigration,
} from "../../../fixtures/released-token-usage-records.js";

it("adds payer IDs to both released tables without changing any stored value, including removed and absent payers", () => {
  const db = new DatabaseSync(":memory:");
  try {
    releasedSchema(db);
    db.exec(sqlMigration(RUNTIME_MODELS_SQL_MIGRATION));
    const days = "token_usage_analytics_daily_facets";
    const runs = "token_usage_run_runtime_models";
    for (const [index, key_id] of [null, "existing", "removed"].entries()) {
      const row = String(index);
      insertReleasedDailyRow(db, row, one("estimated"));
      db.prepare(`UPDATE ${days} SET key_id = ? WHERE facet_key = ?`).run(key_id, row);
      insertInto(db, runs, { run_id: row, runtime_model_key: row, billing: "per_token", key_id, first_observed_at: 20,
        accounting_input_tokens: 123, estimated_api_total_cost: 1.25, cache_state: "unknown", pricing_summary_json: "{}" });
    }
    const rows = () => [days, runs].map(name => db.prepare(`SELECT * FROM ${name} ORDER BY id`).all());
    const before = rows();
    db.exec(sqlMigration("20270102120000_provider_organization_usage"));
    expect(rows()).toEqual(before.map(table => table.map(row => ({ ...row, provider_organization_id: row.key_id }))));
  } finally { db.close(); }
});
