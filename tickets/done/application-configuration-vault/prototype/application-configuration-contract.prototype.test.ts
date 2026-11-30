/**
 * Contract prototype for autobyteus-37 (DESIGN.md rule 13): walks the application-configuration data contract through
 * declare, save, read, resolve, update (declaration change), remove and re-import, and the refusals, against the REAL
 * vault (SecretManagementService over a real one-database vault), a real per-app SQLite file with the proposed table,
 * and the REAL Node stdout/stderr behavior of a worker child process (redaction at the worker's output).
 *
 * Not product code. Run (copied to autobyteus-server-ts/tests/prototype-acv/ for the duration of the run only):
 *   env -i PATH="$PATH" HOME=<temp> pnpm -C autobyteus-server-ts exec vitest run tests/prototype-acv --no-watch
 * Values: dummy only.
 */
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { initializePrisma, shutdownPrisma } from "repository_prisma";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import { secretId, type SecretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import { SecretVaultError } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import { ApplicationDatabaseLocation } from "../../src/config/application-database-location.js";
import { SecretVaultBootstrap } from "../../src/secret-management/bootstrap/secret-vault-bootstrap.js";
import { SecretVaultRepository } from "../../src/secret-management/persistence/secret-vault-repository.js";
import { SecretManagementService } from "../../src/secret-management/services/secret-management-service.js";
import { ProviderCredentialCatalog } from "../../src/secret-management/catalog/provider-credential-catalog.js";

// ---------- Proposed contract (prototype copies) ----------

type FieldDeclaration =
  | { key: string; label: string; description?: string; kind: "text"; required?: boolean; default?: string; maxLength?: number; pattern?: string }
  | { key: string; label: string; description?: string; kind: "number"; required?: boolean; default?: number; min?: number; max?: number; integer?: boolean }
  | { key: string; label: string; description?: string; kind: "boolean"; required?: boolean; default?: boolean }
  | { key: string; label: string; description?: string; kind: "choice"; required?: boolean; default?: string; options: { value: string; label: string }[] }
  | { key: string; label: string; description?: string; kind: "multiChoice"; required?: boolean; default?: string[]; options: { value: string; label: string }[] }
  | { key: string; label: string; description?: string; kind: "secret"; required?: boolean };

const KEY = /^[A-Za-z][A-Za-z0-9_]{0,63}$/;

/** Value check shared by declaration defaults, saves and reads. Returns an issue code or null. */
const valueIssue = (field: FieldDeclaration, value: unknown): string | null => {
  switch (field.kind) {
    case "text":
      if (typeof value !== "string") return "INVALID_VALUE";
      if (field.maxLength !== undefined && value.length > field.maxLength) return "INVALID_VALUE";
      if (field.pattern !== undefined && !new RegExp(`^(?:${field.pattern})$`).test(value)) return "INVALID_VALUE";
      return null;
    case "number":
      if (typeof value !== "number" || !Number.isFinite(value)) return "INVALID_VALUE";
      if (field.integer && !Number.isInteger(value)) return "INVALID_VALUE";
      if ((field.min !== undefined && value < field.min) || (field.max !== undefined && value > field.max)) return "INVALID_VALUE";
      return null;
    case "boolean":
      return typeof value === "boolean" ? null : "INVALID_VALUE";
    case "choice":
      return typeof value === "string" && field.options.some((o) => o.value === value) ? null : "INVALID_VALUE";
    case "multiChoice":
      return Array.isArray(value) && new Set(value).size === value.length
        && value.every((v) => field.options.some((o) => o.value === v)) ? null : "INVALID_VALUE";
    case "secret":
      return "INVALID_VALUE"; // a secret never has a plain value
  }
};

const parseDeclarations = (raw: unknown): FieldDeclaration[] => {
  if (!Array.isArray(raw)) throw new Error("configurationFields must be an array.");
  const keys = new Set<string>();
  return raw.map((entry, index) => {
    const field = entry as FieldDeclaration & { default?: unknown };
    const at = `configurationFields[${index}]`;
    if (!KEY.test(field.key ?? "")) throw new Error(`${at}.key is invalid.`);
    if (keys.has(field.key)) throw new Error(`configurationFields contains duplicate key '${field.key}'.`);
    keys.add(field.key);
    if (!["text", "number", "boolean", "choice", "multiChoice", "secret"].includes(field.kind)) throw new Error(`${at}.kind is unsupported.`);
    if (field.kind === "secret" && "default" in field) throw new Error(`${at} (${field.key}): a secret field cannot have a default.`);
    if ((field.kind === "choice" || field.kind === "multiChoice") && (!Array.isArray(field.options) || field.options.length === 0)) {
      throw new Error(`${at} (${field.key}): options must not be empty.`);
    }
    if (field.kind === "text" && field.pattern !== undefined) new RegExp(field.pattern);
    if ("default" in field && field.default !== undefined && valueIssue(field, field.default)) {
      throw new Error(`${at} (${field.key}): default does not satisfy the field's validation.`);
    }
    return field;
  });
};

// Stored row in the app's platform.sqlite (proposed table).
const TABLE = "__autobyteus_application_configuration_values";
const ensureTable = (db: DatabaseSync): void => db.exec(`
  CREATE TABLE IF NOT EXISTS ${TABLE} (
    field_key TEXT PRIMARY KEY,
    value_json TEXT,
    vault_secret_id TEXT,
    updated_at TEXT NOT NULL,
    CHECK ((value_json IS NULL) <> (vault_secret_id IS NULL))
  );`);
type Row = { field_key: string; value_json: string | null; vault_secret_id: string | null; updated_at: string };

// Proposed vault consumer: { kind: "applicationConfiguration", vaultSecretId: "app-config.<uuid>" }.
const APP_CONFIG_ID = /^app-config\.[0-9a-f-]{36}$/;
class PrototypeCatalog extends ProviderCredentialCatalog {
  override resolve(consumer: never): SecretId {
    const c = consumer as { kind: string; vaultSecretId?: SecretId };
    if (c.kind === "applicationConfiguration") {
      if (!APP_CONFIG_ID.test(String(c.vaultSecretId))) throw new Error("SECRET_CONSUMER_NOT_AUTHORIZED");
      return c.vaultSecretId as SecretId;
    }
    return super.resolve(consumer);
  }
}
const consumer = (id: SecretId) => ({ kind: "applicationConfiguration", vaultSecretId: id }) as never;

/** The host-side configuration owner, prototype: one per server, keyed by host-derived application ID. */
class PrototypeConfiguration {
  constructor(private readonly dataDir: string, private readonly vault: () => SecretManagementService) {}

  private db(applicationId: string): DatabaseSync {
    const db = new DatabaseSync(path.join(this.dataDir, `${applicationId}.platform.sqlite`));
    ensureTable(db);
    return db;
  }

  private rows(applicationId: string): Map<string, Row> {
    const db = this.db(applicationId);
    try { return new Map((db.prepare(`SELECT * FROM ${TABLE}`).all() as Row[]).map((r) => [r.field_key, r])); } finally { db.close(); }
  }

  async secretState(id: string | null): Promise<"SET" | "NOT_SET" | "UNAVAILABLE"> {
    if (!id) return "NOT_SET";
    try {
      return (await this.vault().getStatusForConsumer(consumer(secretId(id)))) === "CONFIGURED" ? "SET" : "NOT_SET";
    } catch (error) {
      if (error instanceof SecretVaultError && error.code === "ACCESS_DENIED") return "NOT_SET";
      return "UNAVAILABLE";
    }
  }

  /** The Studio view: declarations plus value-free state and readiness. */
  async view(applicationId: string, fields: FieldDeclaration[]) {
    const rows = this.rows(applicationId);
    const issues: { fieldKey: string; code: string }[] = [];
    const states = [];
    for (const field of fields) {
      const row = rows.get(field.key);
      if (field.kind === "secret") {
        const secretState = await this.secretState(row?.vault_secret_id ?? null);
        if (field.required && secretState !== "SET") issues.push({ fieldKey: field.key, code: secretState === "UNAVAILABLE" ? "SECRET_UNAVAILABLE" : "SECRET_NOT_SET" });
        states.push({ key: field.key, kind: "secret", secretState });
        continue;
      }
      const saved = row?.value_json != null ? JSON.parse(row.value_json) : undefined;
      const hasDefault = "default" in field && field.default !== undefined;
      const source = saved !== undefined ? "SAVED" : hasDefault ? "DEFAULT" : "NONE";
      const value = saved !== undefined ? saved : hasDefault ? (field as { default: unknown }).default : null;
      const issue = source === "SAVED" ? valueIssue(field, saved) : null;
      if (issue) issues.push({ fieldKey: field.key, code: issue });
      else if (field.required && source === "NONE") issues.push({ fieldKey: field.key, code: "REQUIRED_MISSING" });
      states.push({ key: field.key, kind: "value", source, value, issue });
    }
    return { fields: states, readiness: { status: issues.length ? "INCOMPLETE" : "READY", issues } };
  }

  /** Save changes: validate all, write secrets first, then rows in one transaction, then remove replaced entries. */
  async save(applicationId: string, fields: FieldDeclaration[], changes: (
    | { key: string; action: "SET_VALUE"; value: unknown }
    | { key: string; action: "SET_SECRET"; secret: string }
    | { key: string; action: "CLEAR" })[]): Promise<void> {
    const byKey = new Map(fields.map((f) => [f.key, f]));
    for (const change of changes) {
      const field = byKey.get(change.key);
      if (!field) throw new Error(`Field '${change.key}' is not declared.`);
      if (change.action === "SET_VALUE" && (field.kind === "secret" || valueIssue(field, change.value))) throw new Error(`Field '${change.key}': invalid value.`);
      if (change.action === "SET_SECRET" && (field.kind !== "secret" || !change.secret)) throw new Error(`Field '${change.key}' is not a secret field.`);
    }
    const before = this.rows(applicationId);
    const created: SecretId[] = [];
    try {
      for (const change of changes) {
        if (change.action !== "SET_SECRET") continue;
        const id = secretId(`app-config.${randomUUID()}`);
        await this.vault().saveForConsumer({ consumer: consumer(id), value: SecretValue.fromString(change.secret) });
        created.push(id);
      }
    } catch (error) {
      await this.removeEntries(created);
      throw error;
    }
    const db = this.db(applicationId);
    const now = new Date().toISOString();
    let secretIndex = 0;
    try {
      db.exec("BEGIN");
      for (const change of changes) {
        if (change.action === "CLEAR") db.prepare(`DELETE FROM ${TABLE} WHERE field_key = ?`).run(change.key);
        else db.prepare(`INSERT INTO ${TABLE} (field_key, value_json, vault_secret_id, updated_at) VALUES (?, ?, ?, ?)
          ON CONFLICT(field_key) DO UPDATE SET value_json = excluded.value_json, vault_secret_id = excluded.vault_secret_id, updated_at = excluded.updated_at`)
          .run(change.key, change.action === "SET_VALUE" ? JSON.stringify(change.value) : null, change.action === "SET_SECRET" ? created[secretIndex++] : null, now);
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      await this.removeEntries(created);
      throw error;
    } finally { db.close(); }
    const replaced = changes.flatMap((c) => before.get(c.key)?.vault_secret_id ? [secretId(before.get(c.key)!.vault_secret_id!)] : []);
    await this.removeEntries(replaced);
  }

  /** Backend read (worker capability `configuration.read`). */
  async read(applicationId: string, fields: FieldDeclaration[]) {
    const view = await this.view(applicationId, fields);
    const values: Record<string, unknown> = {};
    const secrets: Record<string, string> = {};
    for (const state of view.fields) {
      if (state.kind === "secret") secrets[state.key] = state.secretState as string;
      else values[state.key] = state.issue ? null : state.value;
    }
    return { values, secrets };
  }

  /** Backend resolve (worker capability `configuration.resolveSecret`): host-derived applicationId, declared secret only. */
  async resolveSecret(applicationId: string, fields: FieldDeclaration[], key: string): Promise<string> {
    const field = fields.find((f) => f.key === key);
    if (!field || field.kind !== "secret") throw Object.assign(new Error("NOT_DECLARED"), { code: "NOT_DECLARED" });
    const id = this.rows(applicationId).get(key)?.vault_secret_id;
    if (!id) throw Object.assign(new Error("NOT_SET"), { code: "NOT_SET" });
    try {
      return (await this.vault().resolveForUse(consumer(secretId(id)))).revealToTrustedConsumer();
    } catch (error) {
      if (error instanceof SecretVaultError && (error.code === "NOT_FOUND" || error.code === "ACCESS_DENIED")) throw Object.assign(new Error("NOT_SET"), { code: "NOT_SET" });
      throw Object.assign(new Error("VAULT_UNAVAILABLE"), { code: "VAULT_UNAVAILABLE" });
    }
  }

  /** Package removal: every secret row (declared or not) loses its entry, then the rows go; non-secret rows stay. */
  async removeSecretsOfRemovedApplication(applicationId: string): Promise<SecretId[]> {
    const ids = [...this.rows(applicationId).values()].flatMap((r) => (r.vault_secret_id ? [secretId(r.vault_secret_id)] : []));
    const left = await this.removeEntries(ids);
    const db = this.db(applicationId);
    try { db.prepare(`DELETE FROM ${TABLE} WHERE vault_secret_id IS NOT NULL`).run(); } finally { db.close(); }
    return left;
  }

  private async removeEntries(ids: SecretId[]): Promise<SecretId[]> {
    const left: SecretId[] = [];
    for (const id of ids) {
      try { await this.vault().removeForConsumer(consumer(id)); } catch { left.push(id); }
    }
    return left;
  }
}

// ---------- The walks ----------

const VAULT_TABLES = `
  CREATE TABLE secret_entries (secret_id TEXT NOT NULL PRIMARY KEY, nonce BLOB NOT NULL CHECK (length(nonce) = 12), ciphertext BLOB NOT NULL, authentication_tag BLOB NOT NULL CHECK (length(authentication_tag) = 16));
  CREATE TABLE secret_encryption_metadata (singleton_id INTEGER NOT NULL PRIMARY KEY CHECK (singleton_id = 1), encryption_domain_id BLOB NOT NULL UNIQUE CHECK (length(encryption_domain_id) = 16), encryption_format_version INTEGER NOT NULL, verifier_nonce BLOB NOT NULL CHECK (length(verifier_nonce) = 12), verifier_ciphertext BLOB NOT NULL, verifier_authentication_tag BLOB NOT NULL CHECK (length(verifier_authentication_tag) = 16));`;

const LEAD_RADAR_FIELDS = [
  { key: "disclosureName", label: "Your name", kind: "text", required: true, maxLength: 80 },
  { key: "disclosureRole", label: "Your role", kind: "text", required: true, maxLength: 80 },
  { key: "draftTone", label: "Draft tone", kind: "choice", default: "friendly", options: [{ value: "friendly", label: "Friendly" }, { value: "direct", label: "Direct" }, { value: "formal", label: "Formal" }] },
  { key: "platforms", label: "Platforms to search", kind: "multiChoice", default: ["reddit"], options: [{ value: "reddit", label: "Reddit" }, { value: "hackernews", label: "Hacker News" }, { value: "x", label: "X" }] },
  { key: "maxLeads", label: "Maximum leads", kind: "number", integer: true, min: 1, max: 50, default: 10 },
  { key: "tavilyApiKey", label: "Tavily API key", description: "Optional. Used by the app's search tool only.", kind: "secret" },
];
const SECRET = 'tvly-dummy-"quoted"\\slash-7f3a9c';
const SECRET_2 = "tvly-dummy-rotated-0b8e44";

describe("application configuration contract prototype (autobyteus-37)", () => {
  let dir = "";
  let vault: SecretManagementService;
  let repository: SecretVaultRepository;
  let config: PrototypeConfiguration;
  const fields = parseDeclarations(LEAD_RADAR_FIELDS);

  beforeAll(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "acv-prototype-"));
    const location = ApplicationDatabaseLocation.fromConfiguredFileUrl("file:application.db", dir);
    const db = new DatabaseSync(location.databasePath);
    db.exec(VAULT_TABLES);
    db.close();
    await initializePrisma({ datasourceUrl: location.databaseUrl });
    repository = new SecretVaultRepository();
    const boot = await new SecretVaultBootstrap(location, repository).initializeOrVerify();
    vault = new SecretManagementService(repository, boot.rootKey, boot.metadata, boot.health, new PrototypeCatalog());
    config = new PrototypeConfiguration(dir, () => vault);
  });

  afterAll(async () => {
    vault.close();
    await shutdownPrisma();
    await fs.rm(dir, { recursive: true, force: true });
  });

  it("W1 declare: Lead Radar's fields parse; each invalid declaration is refused with the field named", () => {
    expect(fields.map((f) => f.kind)).toEqual(["text", "text", "choice", "multiChoice", "number", "secret"]);
    const bad: [unknown, RegExp][] = [
      [[{ key: "k", label: "K", kind: "secret", default: "sk-in-package" }], /secret field cannot have a default/],
      [[{ key: "a", label: "A", kind: "text" }, { key: "a", label: "A", kind: "text" }], /duplicate key 'a'/],
      [[{ key: "c", label: "C", kind: "choice", options: [] }], /options must not be empty/],
      [[{ key: "n", label: "N", kind: "number", min: 1, default: 0 }], /default does not satisfy/],
      [[{ key: "x", label: "X", kind: "file" }], /kind is unsupported/],
      [[{ key: "1bad", label: "B", kind: "text" }], /key is invalid/],
    ];
    for (const [raw, message] of bad) expect(() => parseDeclarations(raw)).toThrow(message);
  });

  it("W2 first visit: defaults apply, required text blocks, secret Not set does not block (optional)", async () => {
    const view = await config.view("lead-radar", fields);
    expect(view.readiness).toEqual({ status: "INCOMPLETE", issues: [
      { fieldKey: "disclosureName", code: "REQUIRED_MISSING" }, { fieldKey: "disclosureRole", code: "REQUIRED_MISSING" }] });
    expect(view.fields.find((f) => f.key === "maxLeads")).toMatchObject({ source: "DEFAULT", value: 10 });
    expect(view.fields.find((f) => f.key === "tavilyApiKey")).toEqual({ key: "tavilyApiKey", kind: "secret", secretState: "NOT_SET" });
  });

  it("W3 save: invalid values refused before anything is written; valid save makes it READY; secret only as a reference", async () => {
    await expect(config.save("lead-radar", fields, [{ key: "maxLeads", action: "SET_VALUE", value: 500 }])).rejects.toThrow(/invalid value/);
    await expect(config.save("lead-radar", fields, [{ key: "tavilyApiKey", action: "SET_VALUE", value: "plain" }])).rejects.toThrow(/invalid value/);
    await expect(config.save("lead-radar", fields, [{ key: "undeclared", action: "CLEAR" }])).rejects.toThrow(/not declared/);
    await config.save("lead-radar", fields, [
      { key: "disclosureName", action: "SET_VALUE", value: "Ryan" },
      { key: "disclosureRole", action: "SET_VALUE", value: "Founder" },
      { key: "platforms", action: "SET_VALUE", value: ["reddit", "hackernews"] },
      { key: "tavilyApiKey", action: "SET_SECRET", secret: SECRET },
    ]);
    const view = await config.view("lead-radar", fields);
    expect(view.readiness.status).toBe("READY");
    expect(JSON.stringify(view)).not.toContain("tvly-dummy");
    const platformBytes = await fs.readFile(path.join(dir, "lead-radar.platform.sqlite"));
    expect(platformBytes.includes(Buffer.from("tvly-dummy"))).toBe(false);
    const appDbBytes = await fs.readFile(path.join(dir, "application.db"));
    expect(appDbBytes.includes(Buffer.from("tvly-dummy"))).toBe(false); // the vault row is ciphertext
  });

  it("W4 backend: read gives values and secret state; resolve gives the exact value; refusals are typed and value-free", async () => {
    expect(await config.read("lead-radar", fields)).toEqual({
      values: { disclosureName: "Ryan", disclosureRole: "Founder", draftTone: "friendly", platforms: ["reddit", "hackernews"], maxLeads: 10 },
      secrets: { tavilyApiKey: "SET" },
    });
    expect(await config.resolveSecret("lead-radar", fields, "tavilyApiKey")).toBe(SECRET);
    await expect(config.resolveSecret("lead-radar", fields, "disclosureName")).rejects.toMatchObject({ code: "NOT_DECLARED" });
    await expect(config.resolveSecret("lead-radar", fields, "nope")).rejects.toMatchObject({ code: "NOT_DECLARED" });
    // Another application with the same field declared has its own rows: it cannot reach Lead Radar's entry.
    await expect(config.resolveSecret("other-app", fields, "tavilyApiKey")).rejects.toMatchObject({ code: "NOT_SET" });
  });

  it("W5 rotate and remove a secret: replace removes the old entry; CLEAR makes it Not set", async () => {
    const [oldRow] = (() => { const db = new DatabaseSync(path.join(dir, "lead-radar.platform.sqlite")); try { return db.prepare(`SELECT vault_secret_id FROM ${TABLE} WHERE field_key = 'tavilyApiKey'`).all() as { vault_secret_id: string }[]; } finally { db.close(); } })();
    await config.save("lead-radar", fields, [{ key: "tavilyApiKey", action: "SET_SECRET", secret: SECRET_2 }]);
    expect(await vault.getStatusForConsumer(consumer(secretId(oldRow!.vault_secret_id)))).toBe("MISSING");
    expect(await config.resolveSecret("lead-radar", fields, "tavilyApiKey")).toBe(SECRET_2);
    await config.save("lead-radar", fields, [{ key: "tavilyApiKey", action: "CLEAR" }]);
    expect((await config.read("lead-radar", fields)).secrets).toEqual({ tavilyApiKey: "NOT_SET" });
    await expect(config.resolveSecret("lead-radar", fields, "tavilyApiKey")).rejects.toMatchObject({ code: "NOT_SET" });
    await config.save("lead-radar", fields, [{ key: "tavilyApiKey", action: "SET_SECRET", secret: SECRET }]);
  });

  it("W6 update: an option removed makes the saved value invalid (blocks); a dropped secret field is unresolvable", async () => {
    const updated = parseDeclarations(LEAD_RADAR_FIELDS
      .filter((f) => f.key !== "tavilyApiKey")
      .map((f) => (f.key === "platforms" ? { ...f, options: [{ value: "reddit", label: "Reddit" }] } : f)));
    const view = await config.view("lead-radar", updated);
    expect(view.readiness).toEqual({ status: "INCOMPLETE", issues: [{ fieldKey: "platforms", code: "INVALID_VALUE" }] });
    expect((await config.read("lead-radar", updated)).values.platforms).toBeNull();
    await expect(config.resolveSecret("lead-radar", updated, "tavilyApiKey")).rejects.toMatchObject({ code: "NOT_DECLARED" });
  });

  it("W7 remove package and re-import: secret entries gone, rows gone, non-secret values kept, secret Not set", async () => {
    const left = await config.removeSecretsOfRemovedApplication("lead-radar");
    expect(left).toEqual([]);
    const reimported = await config.read("lead-radar", fields);
    expect(reimported.secrets).toEqual({ tavilyApiKey: "NOT_SET" });
    expect(reimported.values.disclosureName).toBe("Ryan");
  });

  it("W8 remove while the vault is closed: removal completes, entry left unreachable (no row references it)", async () => {
    await config.save("lead-radar", fields, [{ key: "tavilyApiKey", action: "SET_SECRET", secret: SECRET }]);
    const lockedVault = new SecretManagementService(repository, null, null, { state: "LOCKED", instructionCode: "SECRET_VAULT_LOCKED" } as never, new PrototypeCatalog());
    const lockedConfig = new PrototypeConfiguration(dir, () => lockedVault);
    expect((await lockedConfig.view("lead-radar", fields)).fields.find((f) => f.key === "tavilyApiKey")).toMatchObject({ secretState: "UNAVAILABLE" });
    const left = await lockedConfig.removeSecretsOfRemovedApplication("lead-radar");
    expect(left).toHaveLength(1);
    expect((await config.read("lead-radar", fields)).secrets).toEqual({ tavilyApiKey: "NOT_SET" });
  });

  // Redactor prototype (ARCH-REV-001 AR-001): frames are redacted at the value level (string values and object keys of
  // the app-data member only) and written through the raw stdout write; protocol members (jsonrpc, id, method,
  // params.capability/operation/action/sessionId, error.code) are never touched. Every other write to stdout/stderr
  // (console, direct writes, crash output) gets the text pass (exact and JSON-escaped forms).
  const REDACTOR = `
    const MARK = "<redacted-secret>";
    const revealed = new Set();
    const plain = (s) => { let o = s; for (const v of revealed) o = o.split(v).join(MARK); return o; };
    const text = (s) => { let o = s; for (const v of revealed) for (const f of [v, JSON.stringify(v).slice(1, -1)]) o = o.split(f).join(MARK); return o; };
    const redactData = (value) => revealed.size === 0 || value === undefined ? value : JSON.parse(JSON.stringify(value, function (key, v) {
      if (typeof v === "string") return plain(v);
      if (v && typeof v === "object" && !Array.isArray(v)) { const o = {}; for (const [k, x] of Object.entries(v)) o[plain(k)] = x; return o; }
      return v;
    }));
    const rawStdout = process.stdout.write.bind(process.stdout);
    const writeFrame = (frame) => rawStdout(JSON.stringify(frame) + "\\n");
    for (const stream of [process.stdout, process.stderr]) {
      const write = stream.write.bind(stream);
      stream.write = (chunk, ...rest) => write(typeof chunk === "string" ? text(chunk) : Buffer.isBuffer(chunk) ? Buffer.from(text(chunk.toString("utf8"))) : chunk, ...rest);
    }
    process.on("uncaughtException", (error) => { console.error(error); process.exit(1); });
    class AppSecret { #v; constructor(v) { this.#v = v; } reveal() { return this.#v; } toString() { return MARK; } toJSON() { return MARK; } [Symbol.for("nodejs.util.inspect.custom")]() { return MARK; } }
  `;

  const runWorker = async (secret: string, body: string) => {
    const script = path.join(dir, `worker-probe-${randomUUID()}.mjs`);
    await fs.writeFile(script, `${REDACTOR}\n const secret = process.argv[2]; revealed.add(secret); const wrapped = new AppSecret(secret);\n${body}`);
    const result = spawnSync(process.execPath, [script, secret], { encoding: "utf8" });
    const lines = result.stdout.split("\n").filter((l) => l.startsWith("{"));
    return { stdout: result.stdout, stderr: result.stderr, frames: lines.map((l) => JSON.parse(l)) };
  };

  it("W9 worker output: careless app code; frames, console, direct and Buffer writes, crash output all redacted", async () => {
    const out = await runWorker(SECRET, `
      writeFrame({ jsonrpc: "2.0", id: 1, result: redactData({ leaked: wrapped.reveal() }) });
      writeFrame({ jsonrpc: "2.0", id: 2, result: redactData({ content: [{ type: "text", text: "key=" + wrapped.reveal() }] }) });
      writeFrame({ jsonrpc: "2.0", method: "application.notification", params: { topic: redactData("t"), payload: redactData({ k: wrapped }), publishedAt: "x" } });
      console.log("console.log", wrapped.reveal());
      console.error("console.error", wrapped.reveal(), String(wrapped), wrapped);
      process.stdout.write(Buffer.from("buffer " + wrapped.reveal() + "\\n"));
      setTimeout(() => { throw new Error("crash " + wrapped.reveal()); });
    `);
    expect(out.frames).toHaveLength(3);
    expect(out.frames[0].result.leaked).toBe("<redacted-secret>");
    expect(out.frames[1].result.content[0].text).toBe("key=<redacted-secret>");
    expect(out.frames[2].params.payload.k).toBe("<redacted-secret>");
    for (const text of [out.stdout, out.stderr]) {
      expect(text.includes("tvly-dummy")).toBe(false);
      expect(text).toContain("<redacted-secret>");
    }
    expect(out.stderr).toContain("crash <redacted-secret>");
  });

  it("W10 digits-only and one-character secrets: every frame stays valid JSON and routable (AR-001)", async () => {
    const digits = await runWorker("1234", `
      writeFrame({ jsonrpc: "2.0", id: 1234, result: redactData({ count: 51234, pin: "pin 1234", byKey: { "1234": "k" }, flag: true }) });
      writeFrame({ jsonrpc: "2.0", id: 12345, method: "invokeContextCapability", params: { capability: "agentExecution", operation: "sendInput", input: redactData({ bindingId: "b-1234", text: "use 1234" }) } });
      console.log("printed", 1234, "1234");
    `);
    expect(digits.frames).toHaveLength(2); // both lines parse
    expect(digits.frames[0]).toEqual({ jsonrpc: "2.0", id: 1234, result: { count: 51234, pin: "pin <redacted-secret>", byKey: { "<redacted-secret>": "k" }, flag: true } });
    expect(digits.frames[1]).toMatchObject({ id: 12345, method: "invokeContextCapability", params: { capability: "agentExecution", operation: "sendInput", input: { bindingId: "b-<redacted-secret>", text: "use <redacted-secret>" } } });
    expect(digits.stdout).toContain("printed <redacted-secret> <redacted-secret>");

    const single = await runWorker("2", `
      writeFrame({ jsonrpc: "2.0", id: 2, result: redactData({ note: "v2", n: 2 }) });
      writeFrame({ jsonrpc: "2.0", method: "application.notification", params: { topic: redactData("t2"), payload: redactData({}), publishedAt: "2026-11-30T00:00:00.000Z" } });
    `);
    expect(single.frames).toEqual([
      { jsonrpc: "2.0", id: 2, result: { note: "v<redacted-secret>", n: 2 } },
      { jsonrpc: "2.0", method: "application.notification", params: { topic: "t<redacted-secret>", payload: {}, publishedAt: "2026-11-30T00:00:00.000Z" } },
    ]);
  });
});
