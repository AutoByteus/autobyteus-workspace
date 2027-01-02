import { randomBytes, randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import { secretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import type { EncryptedSecretEntryRecord, SecretVaultChange, SecretVaultMetadataRecord } from "autobyteus-ts/secrets/vault/secret-vault-records.js";
import type { SecretVaultStore } from "autobyteus-ts/secrets/vault/secret-vault-store.js";
import { AppDataMigrationRegistry } from "../../../src/app-data-migrations/app-data-migration-registry.js";
import { PROVIDER_ORGANIZATIONS_PREDECESSORS } from "../../../src/app-data-migrations/migrations/provider-organizations/provider-organizations-predecessors.js";
import { getSecretVaultRuntime } from "../../../src/secret-management/secret-vault-runtime.js";
import { createVaultOwners } from "../../../src/secret-management/vault-owners.js";
import { KEYRING_IDS } from "../../../src/secret-management/catalog/provider-credential-catalog.js";

const migration = "20270102_provider_organizations";
const labels = "20261220_label_saved_keys";
const source = secretId("vault.keyrings");
const connection = secretId("vault.connection");
const target = secretId("vault.provider-organizations");
const ring = "provider.qwen.api-key";
const id = "0123456789ab";
const second = "ba9876543210";
const addedAt = "2026-12-29T12:00:00.000Z";
const baseUrl = "https://regional.example/v1";
const released = (inUse: string | null) => ({ keyrings: {
  [ring]: { inUse, keys: [
    { id, label: "Company", entryId: ring, addedAt: null, baseUrl },
    { id: second, label: "Private", entryId: ring + "." + second, addedAt },
  ] },
  "search.vertex-ai.api-key": { inUse: "123456789abc", keys: [
    { id: "123456789abc", label: "Default", entryId: "search.vertex-ai.api-key", addedAt: null, servingConfig: "path" },
  ] },
} });

const copy = (record: EncryptedSecretEntryRecord): EncryptedSecretEntryRecord => ({
  secretId: record.secretId, nonce: Buffer.from(record.nonce), ciphertext: Buffer.from(record.ciphertext),
  authenticationTag: Buffer.from(record.authenticationTag),
});

const fixture = async () => {
  const rows = new Map<string, EncryptedSecretEntryRecord>();
  const write = vi.fn(async (change: SecretVaultChange) => {
    for (const row of change.save) rows.set(row.secretId, copy(row));
    for (const id of change.remove) rows.delete(id);
  });
  const store = {
    hasEntry: async (id: string) => rows.has(id),
    readEntry: async (id: string) => rows.has(id) ? copy(rows.get(id)!) : null,
    write,
  } as unknown as SecretVaultStore;
  const owners = createVaultOwners(store, {
    rootKey: randomBytes(32), metadata: { encryptionDomainId: randomBytes(16), encryptionFormatVersion: 1 } as SecretVaultMetadataRecord,
    health: { state: "READY" },
  });
  vi.spyOn(getSecretVaultRuntime(), "requireOwners").mockReturnValue(owners);
  const registry = new AppDataMigrationRegistry();
  const run = () => registry.getDefinition(migration)!.execute();
  const save = (id: string, text: string) => owners.entries.write({ save: [{ id: secretId(id), value: SecretValue.fromString(text) }] });
  const mcp = { kind: "mcpServer", vaultSecretId: secretId("mcp." + randomUUID()) } as const;
  const app = { kind: "applicationConfiguration", vaultSecretId: secretId("app-config." + randomUUID()) } as const;
  const others = () => Promise.all([mcp, app].map(async consumer => !!await owners.service.resolveForUse(consumer)));
  for (const entry of [mcp.vaultSecretId, app.vaultSecretId, ...KEYRING_IDS, ring + "." + second]) await save(entry, randomUUID());
  await save(source, JSON.stringify(released(second)));
  const connect = (keyChoices: Record<string, string>) => save(connection, JSON.stringify({
    address: "https://node.invalid", nodeName: "Other", keyChoices,
    accessKey: "vak_" + randomBytes(32).toString("base64url") + "." + randomBytes(32).toString("base64url"),
  }));
  const read = vi.spyOn(owners.entries, "read");
  write.mockClear();
  return { owners, registry, rows, write, read, save, run, connect, others };
};

afterEach(() => { vi.restoreAllMocks(); });

describe("provider organization conversion", () => {
  it("classifies all predecessors and waits only for the startup-only writer", () => {
    const all = new AppDataMigrationRegistry().listDefinitions();
    const at = all.findIndex(each => each.id === migration);
    expect(Object.keys(PROVIDER_ORGANIZATIONS_PREDECESSORS)).toEqual(all.slice(0, at).map(each => each.id));
    expect(all[at]).toMatchObject({ requiredOnStartup: true, executionPolicy: "STARTUP_ONLY", prerequisiteMigrationIds: [labels] });
    expect(all.find(each => each.id === labels)?.executionPolicy).toBe("STARTUP_ONLY");
  });

  it.each<Record<string, string> | undefined>([undefined, {}, { [ring]: id }, { [ring]: "gone" }])("preserves order, labels, versions and choices (C1–4) %#", async choices => {
    const { run, connect, read, rows, owners, write } = await fixture();
    if (choices) await connect(choices);
    write.mockClear();
    const before = new Map(rows);
    expect((await run()).summary.migratedCount).toBe(1);
    expect(write).toHaveBeenCalledTimes(1);
    expect(write.mock.calls[0]![0].save.map(each => each.secretId)).toEqual(choices ? [target, connection] : [target]);
    expect(read.mock.calls.map(([id]) => id)).toEqual(choices ? [source, connection, target] : [source, target]);
    for (const [name, record] of before) if (name !== connection) expect(rows.get(name) === record).toBe(true);
    expect((await owners.ownKeyrings.list())[ring]).toEqual({ inUse: second, organizations: [
      { id, label: "Company", entryId: ring, key: { addedAt: null, baseUrl } },
      { id: second, label: "Private", entryId: ring + "." + second, key: { addedAt } },
    ] });
    expect((await owners.ownKeyrings.list())["search.vertex-ai.api-key"]?.organizations[0]?.key?.servingConfig).toBe("path");
    if (choices) {
      const current = JSON.parse((await owners.entries.read(connection)).revealToTrustedConsumer());
      expect(current.keyChoices).toEqual(choices);
      expect(current.organizationChoices).toEqual(choices);
    }
    expect((await run()).summary.skippedCount).toBe(1);
    expect(write).toHaveBeenCalledTimes(1);
  });

  it.each([{ keyrings: {} }, released(null)])("handles an empty index or no selection %#", async value => {
    const { run, save, owners } = await fixture();
    await save(source, JSON.stringify(value));
    expect((await run()).status).toBe("SUCCEEDED");
    const rings = await owners.ownKeyrings.list();
    expect(Object.keys(rings)).toEqual(Object.keys(value.keyrings));
    expect(rings[ring]?.inUse ?? null).toBeNull();
  });

  it("labels before converting a pre-label vault, including test entries, without reading any value", async () => {
    const { registry, run, read, rows, owners } = await fixture();
    rows.delete(source);
    const before = new Map(rows);
    expect((await registry.getDefinition(labels)!.execute()).status).toBe("SUCCEEDED");
    expect((await run()).status).toBe("SUCCEEDED");
    expect(read.mock.calls.every(([id]) => id === source || id === target)).toBe(true);
    const rings = await owners.keyrings.list();
    expect(rings).toHaveLength(KEYRING_IDS.length);
    for (const item of rings) {
      expect(item.organizations).toEqual([{ id: item.inUse, label: "Default", key: { addedAt: null } }]);
      expect(rows.get(item.id) === before.get(item.id)).toBe(true);
      expect(!!(await owners.keyrings.resolve(item.id)).value).toBe(true);
    }
  });

  it("rejects foreign entries, duplicate identities, missing entries and dangling selections before writing", async () => {
    const { run, save, owners, write } = await fixture();
    const keys = released(id).keyrings[ring].keys;
    for (const bad of [
      { inUse: id, keys: [{ ...keys[0], entryId: "vault.connection" }] },
      { inUse: id, keys: [keys[0], { ...keys[1], id }] },
      { inUse: id, keys: [{ ...keys[0], entryId: ring + "." + id }] },
      { inUse: second, keys: [keys[0]] },
    ]) {
      await save(source, JSON.stringify({ keyrings: { [ring]: bad } }));
      write.mockClear();
      expect((await run()).status).toBe("FAILED");
      expect(write).not.toHaveBeenCalled();
      expect(owners.entries.getHealth().state).toBe("READY");
    }
  });

  it("does not read an unconverted connection after a failed transaction; the next start converts both", async () => {
    const { run, owners, connect, write, rows } = await fixture();
    await connect({ [ring]: id });
    const old = rows.get(connection);
    write.mockRejectedValueOnce(new Error("private diagnostic"));
    const failed = await run();
    expect(failed.status).toBe("FAILED");
    expect(JSON.stringify(failed)).not.toContain("private diagnostic");
    expect(rows.has(target)).toBe(false);
    expect(rows.get(connection) === old).toBe(true);
    await expect(owners.keyrings.resolve(ring)).rejects.toMatchObject({ code: "KEY_INDEX_MISSING" });
    expect(owners.entries.getHealth().state).toBe("READY");
    expect((await run()).status).toBe("SUCCEEDED");
  });

  it.each([source, connection])("invalid decrypted content of %s is contained; damaged storage closes the vault", async record => {
    for (const content of ["{", "{}", null]) {
      const { run, save, connect, owners, rows, others, write } = await fixture();
      await connect({});
      if (content !== null) await save(record, content);
      else rows.get(record)!.ciphertext[0] ^= 1;
      const before = new Map(rows);
      write.mockClear();
      expect((await run()).status).toBe("FAILED");
      expect(write).not.toHaveBeenCalled();
      expect(rows.has(target)).toBe(false);
      for (const [name, row] of before) expect(rows.get(name) === row).toBe(true);
      if (content === null) {
        expect(owners.entries.getHealth().state).toBe("CORRUPT");
        await expect(others()).rejects.toMatchObject({ code: "VAULT_UNAVAILABLE" });
      } else {
        expect(owners.entries.getHealth().state).toBe("READY");
        await expect(owners.keyrings.resolve(ring)).rejects.toMatchObject({ code: "KEY_INDEX_MISSING" });
        expect(await others()).toEqual([true, true]);
      }
    }
  });
});
