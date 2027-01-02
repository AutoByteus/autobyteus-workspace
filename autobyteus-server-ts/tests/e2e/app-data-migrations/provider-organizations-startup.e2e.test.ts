import path from "node:path";
import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { secretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import type { KeyringSummary } from "autobyteus-ts/secrets/shared-vault-messages.js";
import { removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot } from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { insertInto, insertReleasedDailyRow, one } from "../../fixtures/released-token-usage-records.js";
import { vaultRequest } from "../helpers/key-vault.js";
import { migrationsOfStartUnderTest } from "./helpers/faithful-upgrade-ledger.js";
import { conversion, entry, labelledInstall, migrations, withDatabase, withVault } from "./helpers/labelled-vault-install.js";

// AC-110/114 (DEC-114): pnpm -C autobyteus-server-ts build, then Vitest under env -i. No account or provider.
type Page = { vault: { state: string }; keyrings: KeyringSummary[] };
const ring = "provider.anthropic.api-key";
const qwen = "provider.qwen.api-key";
const first = "0123456789ab", second = "ba9876543210", third = "abababababab";
const addedAt = "2026-12-29T12:00:00.000Z";
const baseUrl = "https://regional.example/v1";
const labelled = JSON.stringify({ keyrings: {
  [ring]: { inUse: second, keys: [
    { id: first, label: "Private", entryId: ring, addedAt: null },
    { id: second, label: "Company", entryId: ring + "." + second, addedAt },
  ] },
  [qwen]: { inUse: third, keys: [{ id: third, label: "Company", entryId: qwen, addedAt, baseUrl }] },
} });
const tables = ["token_usage_analytics_daily_facets", "token_usage_run_runtime_models"];
const usage = (root: string) => withDatabase(root, db => tables.map(table => db.prepare("SELECT * FROM " + table).all()));
const encrypted = (root: string) => withDatabase(root, db => db.prepare(
  "SELECT * FROM secret_entries WHERE secret_id <> 'vault.provider-organizations' ORDER BY secret_id").all());

it("keeps every labelled key, its facts, both usage columns and the original encrypted rows through a second start", async () => {
  const runtimeRoot = path.join(testRuntimeRoot, "upgrade-" + randomUUID());
  const values = [randomUUID(), randomUUID(), randomUUID()];
  try {
    const ledger = await labelledInstall(runtimeRoot, [entry("vault.keyrings", labelled), entry(ring, values[0]!),
      entry(ring + "." + second, values[1]!), entry(qwen, values[2]!)]);
    withDatabase(runtimeRoot, db => {
      insertReleasedDailyRow(db, "day", one("estimated"));
      db.prepare("UPDATE token_usage_analytics_daily_facets SET key_id = ?, billing = 'per_token'").run(second);
      insertInto(db, tables[1]!, { run_id: "work", runtime_model_key: "model", billing: "per_token", key_id: second,
        first_observed_at: Date.parse(addedAt), accounting_input_tokens: 123, estimated_api_total_cost: 1.25,
        cache_state: "unknown", pricing_summary_json: "{}" });
    });
    const before = encrypted(runtimeRoot);
    const expected = usage(runtimeRoot).map(table => table.map(row => ({ ...row, provider_organization_id: second })));
    for (const phase of ["upgrade", "restart"]) {
      const node = await startBuiltTestServer({ runtimeRoot });
      try {
        const rows = await migrations(node.serverUrl);
        expect(migrationsOfStartUnderTest(ledger, rows)).toContain(conversion + " SUCCEEDED");
        expect(rows.find(row => row.migrationId === conversion)?.attempts).toBe(1);
        const page = await vaultRequest<Page>(node.serverUrl, "");
        expect(page.vault.state).toBe("READY");
        expect(page.keyrings.find(item => item.id === ring)).toMatchObject({ inUse: second, organizations: [
          { id: first, label: "Private", key: { addedAt: null } }, { id: second, label: "Company", key: { addedAt } },
        ] });
        expect(page.keyrings.find(item => item.id === qwen)).toMatchObject({ inUse: third, organizations: [
          { id: third, label: "Company", key: { addedAt, baseUrl } },
        ] });
        expect(values.some(value => (JSON.stringify(page) + node.output()).includes(value))).toBe(false);
        expect(usage(runtimeRoot)).toEqual(expected);
        expect(JSON.stringify(encrypted(runtimeRoot)) === JSON.stringify(before), phase + " preserves ciphertext").toBe(true);
      } finally { await node.stop(); }
    }
    await withVault(runtimeRoot, async vault => {
      for (const [i, id] of [first, second, third].entries()) {
        const key = await vault.requireOwners().keyrings.readKey(i === 2 ? qwen : ring, id);
        expect(key?.value.revealToTrustedConsumer() === values[i]).toBe(true);
      }
    });
  } finally { await removeOwnedTestRuntime(runtimeRoot); }
}, 240_000);

it("opens with a failed conversion and working other secrets, then retries on the next start", async () => {
  const runtimeRoot = path.join(testRuntimeRoot, "retry-" + randomUUID());
  const marker = randomUUID();
  try {
    await labelledInstall(runtimeRoot, [entry("vault.keyrings", marker)]);
    const before = encrypted(runtimeRoot);
    const failed = await startBuiltTestServer({ runtimeRoot });
    try {
      const rows = await migrations(failed.serverUrl);
      expect(rows.find(row => row.migrationId === conversion)).toMatchObject({ status: "FAILED", attempts: 1 });
      expect((await vaultRequest<Page>(failed.serverUrl, "")).vault.state).toBe("KEY_INDEX_MISSING");
      await vaultRequest(failed.serverUrl, "/others");
      expect((failed.output() + JSON.stringify(rows)).includes(marker)).toBe(false);
      expect(JSON.stringify(encrypted(runtimeRoot)) === JSON.stringify(before)).toBe(true);
    } finally { await failed.stop(); }
    await withVault(runtimeRoot, async vault => {
      const { entries } = vault.requireOwners();
      expect(await entries.has(secretId("vault.provider-organizations"))).toBe(false);
      await entries.write({ save: [entry("vault.keyrings", '{"keyrings":{}}')] });
    });
    const recovered = await startBuiltTestServer({ runtimeRoot });
    try {
      expect((await migrations(recovered.serverUrl)).find(row => row.migrationId === conversion))
        .toMatchObject({ status: "SUCCEEDED", attempts: 2 });
      expect((await vaultRequest<Page>(recovered.serverUrl, "")).vault.state).toBe("READY");
    } finally { await recovered.stop(); }
  } finally { await removeOwnedTestRuntime(runtimeRoot); }
}, 240_000);

it("opens when a stored vault entry cannot be decrypted: the vault refuses and nothing is changed", async () => {
  const runtimeRoot = path.join(testRuntimeRoot, "damaged-" + randomUUID());
  try {
    await labelledInstall(runtimeRoot, [entry("vault.keyrings", labelled), entry(ring, randomUUID()),
      entry(ring + "." + second, randomUUID()), entry(qwen, randomUUID())]);
    withDatabase(runtimeRoot, db => {
      const row = db.prepare("SELECT ciphertext FROM secret_entries WHERE secret_id = 'vault.keyrings'").get()!;
      const damaged = Uint8Array.from(row.ciphertext as Uint8Array);
      damaged[0]! ^= 1;
      db.prepare("UPDATE secret_entries SET ciphertext = ? WHERE secret_id = 'vault.keyrings'").run(damaged);
    });
    const before = encrypted(runtimeRoot);
    const node = await startBuiltTestServer({ runtimeRoot });
    try {
      expect((await migrations(node.serverUrl)).find(row => row.migrationId === conversion))
        .toMatchObject({ status: "FAILED", attempts: 1 });
      // The page says so: its view names the state and lists no key. Other secrets are closed with the vault.
      expect(await vaultRequest<Page>(node.serverUrl, "")).toMatchObject({ vault: { state: "CORRUPT" }, keyrings: [] });
      const others = await fetch(node.serverUrl + "/rest/vault/others");
      expect(others.status).toBe(503);
      expect(await others.json()).toMatchObject({ code: "UNAVAILABLE" });
      expect(JSON.stringify(encrypted(runtimeRoot)) === JSON.stringify(before)).toBe(true);
      expect(withDatabase(runtimeRoot, db => db.prepare(
        "SELECT count(*) AS count FROM secret_entries WHERE secret_id = 'vault.provider-organizations'").get()!.count)).toBe(0);
    } finally { await node.stop(); }
  } finally { await removeOwnedTestRuntime(runtimeRoot); }
}, 240_000);
