import { isDeepStrictEqual } from "node:util";
import type { AppDataMigrationDefinition, AppDataMigrationExecutionResult, AppDataMigrationItemStatus } from "../../domain/app-data-migration-types.js";
import type { VaultRecords } from "../../domain/vault-records.js";
import { LABELLED_KEYS, readLabelledKeys, type ReleasedKey, type ReleasedLabelledKeys } from "../../frozen/released-labelled-keys.js";
import { PROVIDER_ORGANIZATIONS_PREREQUISITES } from "./provider-organizations-predecessors.js";

const TARGET = "vault.provider-organizations";
const CONNECTION = "vault.connection";
const invalid = (): never => { throw new Error("INVALID_VAULT_RECORD"); };
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && !!value && !Array.isArray(value);

const organization = ({ id, label, entryId, addedAt, baseUrl, servingConfig }: ReleasedKey) => ({
  id, label, entryId,
  key: { addedAt, ...(baseUrl === undefined ? {} : { baseUrl }), ...(servingConfig === undefined ? {} : { servingConfig }) },
});

const convert = ({ keyrings }: ReleasedLabelledKeys) => ({
  keyrings: Object.fromEntries(Object.entries(keyrings).map(([name, ring]) =>
    [name, { inUse: ring.inUse, organizations: ring.keys.map(organization) }])),
});

/** Validate the converted form even after an interruption between committing the vault and updating the ledger. */
const readTarget = async (records: VaultRecords) => {
  const target: unknown = JSON.parse(await records.read(TARGET));
  if (!record(target) || !record(target.keyrings)) return invalid();
  const rings: Record<string, unknown> = {};
  for (const [name, ring] of Object.entries(target.keyrings)) {
    if (!record(ring) || !Array.isArray(ring.organizations)) return invalid();
    const keys = ring.organizations.map(item => {
      if (!record(item) || !(item.key === null || record(item.key))) return invalid();
      const { id, label, entryId, key } = item;
      return { id, label, entryId, addedAt: key === null ? null : key.addedAt,
        baseUrl: key?.baseUrl, servingConfig: key?.servingConfig };
    });
    rings[name] = { inUse: ring.inUse, keys };
  }
  // The identities, facts and selection have precisely the same constraints as before.
  readLabelledKeys(JSON.stringify({ keyrings: rings }));
  return target;
};

const connection = (text: string) => {
  const source: unknown = JSON.parse(text);
  if (!record(source)) return invalid();
  const { address, nodeName, accessKey, keyChoices } = source;
  if (typeof nodeName !== "string" || typeof address !== "string" || !/^https:\/\//i.test(address)
    || typeof accessKey !== "string" || !/^vak_[\w-]{43}\.[\w-]{43}$/.test(accessKey.trim())
    || !record(keyChoices) || Object.values(keyChoices).some(choice => typeof choice !== "string" || !choice)) return invalid();
  const url = new URL(address);
  if (url.protocol !== "https:" || !url.hostname || url.username || url.password || url.search || url.hash) return invalid();
  // Keep the original map until the next ordinary save. Never make a separate copy of the access credential.
  return { ...source, organizationChoices: keyChoices };
};

export class ProviderOrganizationsMigration implements AppDataMigrationDefinition {
  readonly id = "20270102_provider_organizations";
  readonly displayName = "Provider organizations";
  readonly description = "Give each labelled provider or search key an organization and keep the choices on connected nodes.";
  readonly requiredOnStartup = true;
  readonly executionPolicy = "STARTUP_ONLY" as const;
  readonly prerequisiteMigrationIds = PROVIDER_ORGANIZATIONS_PREREQUISITES;

  constructor(private readonly records: () => VaultRecords) {}

  async execute(): Promise<AppDataMigrationExecutionResult> {
    let status: AppDataMigrationItemStatus;
    try {
      status = await this.migrate(this.records());
    } catch {
      // Health is VaultEntries' decision. Never copy a parse exception or database diagnostic into the log.
      status = "FAILED";
    }
    const failed = status === "FAILED";
    const message = failed ? "Could not convert the Key Vault records. The next start will try again."
      : status === "SKIPPED" ? "Already converted" : "Converted";
    return {
      status: failed ? "FAILED" : "SUCCEEDED",
      summary: {
        scannedCount: 1, migratedCount: Number(status === "MIGRATED"), skippedCount: Number(status === "SKIPPED"),
        failedCount: Number(failed), details: [{ itemId: "provider-organizations", status, message }],
      },
      errorMessage: failed ? message : null,
    };
  }

  private async migrate(records: VaultRecords): Promise<"MIGRATED" | "SKIPPED"> {
    if (await records.has(TARGET)) {
      await readTarget(records);
      return "SKIPPED";
    }
    const source = readLabelledKeys(await records.read(LABELLED_KEYS));
    for (const ring of Object.values(source.keyrings)) {
      for (const key of ring.keys) if (!await records.has(key.entryId)) return invalid();
    }
    const target = convert(source);
    const writes = [{ id: TARGET, text: JSON.stringify(target) }];
    if (await records.has(CONNECTION)) {
      writes.push({ id: CONNECTION, text: JSON.stringify(connection(await records.read(CONNECTION))) });
    }
    await records.write(writes);
    if (!isDeepStrictEqual(await readTarget(records), target)) return invalid();
    return "MIGRATED";
  }
}
