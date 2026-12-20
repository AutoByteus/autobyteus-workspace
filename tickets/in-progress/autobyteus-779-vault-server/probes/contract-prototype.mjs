// Prototype validating data-contract.md (C1-C8) with the real vault code (autobyteus-ts build output), real
// SQLite, real HTTP. Fake marker values only; prints no value. Disposable, not the implementation.
//   node contract-prototype.mjs all            V-1 .. V-5 in one process
//   node contract-prototype.mjs serve <dir>    a sharing node on 0.0.0.0 for V-6 (writes <dir>/access-key, <dir>/port)
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { SharedVaultClient, transportRefusal, LIST_MAX_AGE_MS, VALUE_MAX_OUTAGE_MS } from "./shared-vault-client.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, "../../../../autobyteus-ts/dist/secrets/vault");
const crypto = await import(path.join(dist, "secret-vault-crypto.js"));
const { secretId } = await import(path.join(dist, "secret-id.js"));
const { ReadOnlySecretVaultStore } = await import(path.join(dist, "read-only-secret-vault-store.js"));
const { readSecretEntry } = await import(path.join(dist, "read-secret-entry.js"));

// Today's entry names on this Mac (F-17): test vault and desktop vault, values replaced by markers.
const TODAY = [
  "provider.anthropic.api-key", "provider.deepseek.api-key", "provider.glm.api-key", "provider.google.ai-studio.api-key",
  "provider.google.vertex-express.api-key", "provider.grok.api-key", "provider.kimi.api-key", "provider.openai.api-key",
  "search.serpapi.api-key", "test.github.token", "test.tavily.api-key",
  "integration.github.token", "mcp.0b9f0a52-7d0e-4f53-9a51-1f3a2c4d5e6f", "app-config.6a1d2c3b-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
  "provider.openai-compatible.provider_nebius.api-key",
];
const KEYRINGS = new Set(TODAY.filter((id) => /^(provider\.(?!openai-compatible\.)[a-z.-]+\.api-key|search\.[a-z-]+\.api-key|test\.(github\.token|tavily\.api-key))$/.test(id)));
const marker = (id) => `marker-${createHash("sha256").update(id).digest("hex").slice(0, 16)}`;

// ---------- own vault: the real tables, real encryption ----------
class OwnVault {
  static create(dir) {
    fs.mkdirSync(dir, { recursive: true });
    const dbPath = path.join(dir, "vault.db");
    const db = new DatabaseSync(dbPath);
    db.exec(`CREATE TABLE secret_entries (secret_id TEXT NOT NULL PRIMARY KEY, nonce BLOB NOT NULL, ciphertext BLOB NOT NULL, authentication_tag BLOB NOT NULL);
      CREATE TABLE secret_encryption_metadata (singleton_id INTEGER NOT NULL PRIMARY KEY, encryption_domain_id BLOB NOT NULL, encryption_format_version INTEGER NOT NULL, verifier_nonce BLOB NOT NULL, verifier_ciphertext BLOB NOT NULL, verifier_authentication_tag BLOB NOT NULL);`);
    const rootKey = randomBytes(crypto.SECRET_VAULT_ROOT_KEY_BYTES);
    const domain = randomBytes(crypto.SECRET_VAULT_DOMAIN_ID_BYTES);
    const v = crypto.createVaultVerifier(rootKey, domain);
    db.prepare("INSERT INTO secret_encryption_metadata VALUES (1, ?, ?, ?, ?, ?)").run(domain, crypto.SECRET_VAULT_ENCRYPTION_FORMAT_VERSION, v.nonce, v.ciphertext, v.authenticationTag);
    return new OwnVault(db, dbPath, rootKey, domain);
  }
  constructor(db, dbPath, rootKey, domain) { Object.assign(this, { db, dbPath, rootKey, domain }); }
  write(id, text) {
    const p = crypto.encryptSecretEntry(this.rootKey, this.domain, secretId(id), Buffer.from(text, "utf8"));
    this.db.prepare("INSERT OR REPLACE INTO secret_entries VALUES (?, ?, ?, ?)").run(id, p.nonce, p.ciphertext, p.authenticationTag);
  }
  read(id) {
    const row = this.db.prepare("SELECT nonce, ciphertext, authentication_tag FROM secret_entries WHERE secret_id = ?").get(id);
    if (!row) return null;
    return crypto.decryptSecretEntry(this.rootKey, this.domain, secretId(id), { nonce: row.nonce, ciphertext: row.ciphertext, authenticationTag: row.authentication_tag }).toString("utf8");
  }
  has(id) { return Boolean(this.db.prepare("SELECT 1 FROM secret_entries WHERE secret_id = ?").get(id)); }
  remove(id) { this.db.prepare("DELETE FROM secret_entries WHERE secret_id = ?").run(id); }
  ids() { return this.db.prepare("SELECT secret_id FROM secret_entries ORDER BY secret_id").all().map((r) => r.secret_id); }
}

// ---------- C1 keyring index, owned by one service ----------
const INDEX = "vault.keyrings";
const newKeyId = () => randomBytes(6).toString("hex");
const sameLabel = (a, b) => a.trim().toLowerCase().replace(/\s+/g, " ") === b.trim().toLowerCase().replace(/\s+/g, " ");
const fail = (status, code, message) => Object.assign(new Error(message), { status, code });

class KeyringService {
  constructor(vault, now = () => new Date()) { this.vault = vault; this.now = now; }
  index() { return JSON.parse(this.vault.read(INDEX)); }
  save(index) { this.vault.write(INDEX, JSON.stringify(index)); }
  /** C7: the one-time migration. Additive: rewrites no entry. */
  migrate() {
    if (this.vault.has(INDEX)) return "already";
    const keyrings = {};
    for (const id of this.vault.ids().filter((i) => KEYRINGS.has(i))) {
      const keyId = newKeyId();
      keyrings[id] = { inUse: keyId, keys: [{ id: keyId, label: "Default", entryId: id, changedAt: this.now().toISOString() }] };
    }
    this.save({ keyrings });
    return Object.keys(keyrings).length;
  }
  add(keyring, label, value) {
    if (!KEYRINGS.has(keyring)) throw fail(400, "VAULT_NOT_A_KEYRING", keyring);
    const index = this.index();
    const ring = index.keyrings[keyring] ?? { inUse: null, keys: [] };
    if (ring.keys.some((k) => sameLabel(k.label, label))) throw fail(409, "VAULT_LABEL_TAKEN", `${label} already exists for ${keyring}`);
    const id = newKeyId();
    const entryId = `${keyring}.${id}`;
    secretId(entryId); // the entry-name rule accepts it
    this.vault.write(entryId, value);
    ring.keys.push({ id, label: label.trim(), entryId, changedAt: this.now().toISOString() });
    index.keyrings[keyring] = ring;
    this.save(index);
    return id;
  }
  find(index, keyring, keyId) {
    const key = index.keyrings[keyring]?.keys.find((k) => k.id === keyId);
    if (!key) throw fail(404, "VAULT_KEY_NOT_FOUND", `key ${keyId} of ${keyring} is gone`);
    return key;
  }
  change(keyring, keyId, { label, value }) {
    const index = this.index();
    const key = this.find(index, keyring, keyId);
    if (label !== undefined) {
      if (index.keyrings[keyring].keys.some((k) => k.id !== keyId && sameLabel(k.label, label))) throw fail(409, "VAULT_LABEL_TAKEN", label);
      key.label = label.trim();
    }
    if (value !== undefined) this.vault.write(key.entryId, value);
    key.changedAt = this.now().toISOString();
    this.save(index);
    return key.changedAt;
  }
  remove(keyring, keyId) {
    const index = this.index();
    const ring = index.keyrings[keyring];
    const key = this.find(index, keyring, keyId);
    this.vault.remove(key.entryId);
    ring.keys = ring.keys.filter((k) => k.id !== keyId);
    if (ring.inUse === keyId) ring.inUse = null;
    if (ring.keys.length === 0) delete index.keyrings[keyring];
    this.save(index);
    return ring.inUse;
  }
  use(keyring, keyId) {
    const index = this.index();
    if (keyId !== null) this.find(index, keyring, keyId);
    index.keyrings[keyring].inUse = keyId;
    this.save(index);
  }
  /** The run's key: own choice (C2 keyChoices) or the key in use; the label travels for REQ-017 texts. */
  resolve(keyring, choice = null) {
    const index = this.index();
    const keyId = choice ?? index.keyrings[keyring]?.inUse;
    if (!keyId) throw fail(404, "VAULT_NO_KEY_IN_USE", keyring);
    const key = this.find(index, keyring, keyId);
    return { keyId, label: key.label, value: this.vault.read(key.entryId) };
  }
  read(keyring, keyId) { const k = this.find(this.index(), keyring, keyId); return { keyId, label: k.label, changedAt: k.changedAt, value: this.vault.read(k.entryId) }; }
  list(range) {
    const index = this.index();
    return Object.entries(index.keyrings)
      .filter(([id]) => range === "all" || range.includes(id))
      .map(([id, r]) => ({ id, inUse: r.inUse, keys: r.keys.map(({ id: kid, label, changedAt }) => ({ id: kid, label, changedAt })) }));
  }
}

// ---------- C3 access keys, C4 routes, C5 use log ----------
const hash = (s) => createHash("sha256").update(s, "utf8").digest("hex");
class SharingNode {
  constructor(keyrings, dir) {
    this.keyrings = keyrings;
    this.file = path.join(dir, "vault-sharing", "access-keys.json");
    this.log = path.join(dir, "vault-sharing", "use-log.jsonl");
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    this.write({ sharing: false, accessKeys: [] });
  }
  read() { return JSON.parse(fs.readFileSync(this.file, "utf8")); }
  write(state) { fs.writeFileSync(this.file, JSON.stringify(state, null, 2), { mode: 0o600 }); }
  setSharing(on) { const s = this.read(); s.sharing = on; this.write(s); }
  createAccessKey(name, right, keyrings = "all") {
    const key = `vak_${randomBytes(32).toString("base64url")}`;
    const s = this.read();
    s.accessKeys.push({ id: `vak-rec-${randomBytes(8).toString("hex")}`, name, right, keyrings, hash: hash(key), createdAt: new Date().toISOString() });
    this.write(s);
    return key;
  }
  revoke(name) { const s = this.read(); s.accessKeys = s.accessKeys.filter((k) => k.name !== name); this.write(s); }

  handle = async (req, res) => {
    const send = (status, body) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {};
    const route = `${req.method} ${req.url}`;
    const action = { "GET /rest/vault/shared/keyrings": "list", "POST /rest/vault/shared/read": "read", "POST /rest/vault/shared/keys": "add",
      "PATCH /rest/vault/shared/keys": "change", "DELETE /rest/vault/shared/keys": "remove", "POST /rest/vault/shared/in-use": "use" }[route];
    // The node's request gate (stands in for the node access model's credential resolver).
    const bearer = /^Bearer (vak_\S+)$/.exec(req.headers.authorization ?? "")?.[1];
    const state = this.read();
    const record = bearer ? state.accessKeys.find((k) => k.hash === hash(bearer)) : null;
    if (!record) return send(401, bearer ? { code: "NODE_CREDENTIAL_INVALID", message: "This node does not accept this credential." } : { code: "NODE_CREDENTIAL_REQUIRED", message: "This node needs a credential." });
    if (!action) return send(404, { code: "NOT_FOUND", message: route });
    const logLine = (extra, outcome) => fs.appendFileSync(this.log, `${JSON.stringify({ at: new Date().toISOString(), accessKeyId: record.id, accessKeyName: record.name, action, ...extra, outcome })}\n`);
    const keyring = body.keyring;
    try {
      if (!state.sharing) throw fail(403, "VAULT_SHARING_OFF", "Sharing is off on this node");
      if (action !== "list" && record.keyrings !== "all" && !record.keyrings.includes(keyring)) throw fail(403, "VAULT_KEYRING_NOT_ALLOWED", `This access key does not include ${keyring}`);
      if (!["list", "read"].includes(action) && record.right !== "manage") throw fail(403, "VAULT_MANAGE_NOT_ALLOWED", "This access key can only use keys");
      let answer; let extra = {};
      if (action === "list") answer = { right: record.right, keyrings: this.keyrings.list(record.keyrings) };
      if (action === "read") { answer = this.keyrings.read(keyring, body.keyId); extra = { keyring, keyId: body.keyId, label: answer.label }; }
      if (action === "add") { answer = { keyId: this.keyrings.add(keyring, body.label, body.value) }; extra = { keyring, keyId: answer.keyId, label: body.label }; }
      if (action === "change") { answer = { changedAt: this.keyrings.change(keyring, body.keyId, body) }; extra = { keyring, keyId: body.keyId }; }
      if (action === "remove") { answer = { inUse: this.keyrings.remove(keyring, body.keyId) }; extra = { keyring, keyId: body.keyId }; }
      if (action === "use") { this.keyrings.use(keyring, body.keyId); answer = {}; extra = { keyring, keyId: body.keyId }; }
      logLine(extra, "ok");
      return send(action === "add" ? 201 : 200, answer);
    } catch (error) {
      logLine(keyring ? { keyring, keyId: body.keyId } : {}, error.code ?? "ERROR");
      return send(error.status ?? 500, { code: error.code ?? "ERROR", message: error.message });
    }
  };
}

// ---------- the walks ----------
const results = [];
const check = (id, what, ok, detail = "") => { results.push({ id, what, ok }); console.log(`${ok ? "PASS" : "FAIL"} ${id} ${what}${detail ? ` — ${detail}` : ""}`); };
const rejects = async (fn, code) => { try { await fn(); return `no error (wanted ${code})`; } catch (e) { return e.code === code ? true : `${e.code}: ${e.message}`; } };

const setup = (root) => {
  const vault = OwnVault.create(path.join(root, "node-a"));
  for (const id of TODAY) vault.write(id, marker(id));
  return vault;
};

const all = async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ab779-contract-"));
  const vault = setup(root);
  const service = new KeyringService(vault);

  // V-1 migration
  const migrated = service.migrate();
  const idx = service.index();
  check("V-1", "migration indexes the keyring entries only, each 'Default' and in use",
    migrated === KEYRINGS.size && Object.values(idx.keyrings).every((r) => r.keys.length === 1 && r.keys[0].label === "Default" && r.inUse === r.keys[0].id)
    && !idx.keyrings["mcp.0b9f0a52-7d0e-4f53-9a51-1f3a2c4d5e6f"] && !idx.keyrings["provider.openai-compatible.provider_nebius.api-key"] && !idx.keyrings["integration.github.token"],
    `${migrated} keyrings from ${TODAY.length} entries`);
  check("V-1", "values unchanged; migration runs once", [...KEYRINGS].every((id) => service.resolve(id).value === marker(id)) && service.migrate() === "already");

  // V-3 key operations
  const work = service.add("provider.anthropic.api-key", "Work", "marker-work");
  check("V-3", "a second key is kept; the first stays in use", service.resolve("provider.anthropic.api-key").label === "Default" && vault.has(`provider.anthropic.api-key.${work}`));
  check("V-3", "duplicate label refused (case and spaces ignored)", await rejects(() => service.add("provider.anthropic.api-key", "  work ", "x"), "VAULT_LABEL_TAKEN") === true);
  check("V-3", "a label that is an email address works", typeof service.add("provider.anthropic.api-key", "ryan@example.com", "marker-mail") === "string");
  service.use("provider.anthropic.api-key", work);
  check("V-3", "'Use' switches what resolve returns", service.resolve("provider.anthropic.api-key").value === "marker-work");
  const before = service.read("provider.anthropic.api-key", work).changedAt;
  await new Promise((r) => setTimeout(r, 5));
  service.change("provider.anthropic.api-key", work, { label: "Company", value: "marker-work-2" });
  const after = service.read("provider.anthropic.api-key", work);
  check("V-3", "rename + replace keep the key id, change changedAt", after.label === "Company" && after.value === "marker-work-2" && after.changedAt !== before);
  check("V-3", "not a keyring (MCP) refused", await rejects(() => service.add("mcp.0b9f0a52-7d0e-4f53-9a51-1f3a2c4d5e6f", "x", "y"), "VAULT_NOT_A_KEYRING") === true);

  // V-2 rollback: today's reader on the same file
  vault.db.exec("PRAGMA wal_checkpoint(FULL)");
  const store = ReadOnlySecretVaultStore.open(vault.dbPath);
  const metadata = await store.readMetadata();
  const old = await Promise.all([...KEYRINGS].map(async (id) => (await readSecretEntry(store, vault.rootKey, metadata, secretId(id))).revealToTrustedConsumer() === marker(id)));
  check("V-2", "today's ReadOnlySecretVaultStore + readSecretEntry read every 'Default' key after the change", old.every(Boolean), `${old.length} keys`);
  check("V-2", "today's reader reads the new entries too (it ignores them unless asked)", (await readSecretEntry(store, vault.rootKey, metadata, secretId(INDEX))).revealToTrustedConsumer().startsWith('{"keyrings"'));

  // V-4 sharing over real HTTP
  const node = new SharingNode(service, path.join(root, "node-a"));
  const server = http.createServer(node.handle);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const address = `http://127.0.0.1:${server.address().port}`;
  const docker = node.createAccessKey("Docker node 0", "use");
  const tests = node.createAccessKey("Tests", "use", ["provider.anthropic.api-key", "test.github.token"]);
  const manager = node.createAccessKey("Laptop", "manage");
  const raw = async (key, method, p, body) => { const r = await fetch(`${address}/rest/vault/shared${p}`, { method, headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, json: await r.json() }; };

  check("V-4", "sharing off by default: refused", (await raw(docker, "GET", "/keyrings")).json.code === "VAULT_SHARING_OFF");
  node.setSharing(true);
  const listed = await raw(docker, "GET", "/keyrings");
  check("V-4", "list: every keyring, labels, in use; no value, no entryId", listed.status === 200 && listed.json.keyrings.length === KEYRINGS.size && !JSON.stringify(listed.json).includes("marker") && !JSON.stringify(listed.json).includes("entryId"));
  const limited = await raw(tests, "GET", "/keyrings");
  check("V-4", "range: a limited access key lists only its keyrings", limited.json.keyrings.map((r) => r.id).sort().join() === "provider.anthropic.api-key,test.github.token");
  check("V-4", "range: reading outside it refused", (await raw(tests, "POST", "/read", { keyring: "provider.openai.api-key", keyId: idx.keyrings["provider.openai.api-key"].inUse })).json.code === "VAULT_KEYRING_NOT_ALLOWED");
  check("V-4", "right: 'use' cannot add", (await raw(docker, "POST", "/keys", { keyring: "provider.openai.api-key", label: "x", value: "y" })).json.code === "VAULT_MANAGE_NOT_ALLOWED");
  const copied = await raw(manager, "POST", "/keys", { keyring: "provider.openai.api-key", label: "From laptop", value: "marker-copied" });
  check("V-4", "right: 'manage' copies a key in (UC-011)", copied.status === 201 && service.read("provider.openai.api-key", copied.json.keyId).value === "marker-copied");
  check("V-4", "no access key / wrong access key: 401 with the gate's codes", (await fetch(`${address}/rest/vault/shared/keyrings`)).status === 401 && (await raw("vak_wrong", "GET", "/keyrings")).json.code === "NODE_CREDENTIAL_INVALID");

  // V-5 the client
  let clock = Date.now();
  const clientA = new SharedVaultClient({ address, accessKey: docker, now: () => clock });
  const clientB = new SharedVaultClient({ address, accessKey: docker, now: () => clock, keyChoices: { "provider.anthropic.api-key": idx.keyrings["provider.anthropic.api-key"].inUse } });
  check("V-5", "connected node A follows the vault's key in use", (await clientA.resolve("provider.anthropic.api-key")).value === "marker-work-2");
  check("V-5", "connected node B keeps its own choice (AC-003)", (await clientB.resolve("provider.anthropic.api-key")).label === "Default");
  const n = clientA.requests;
  await clientA.resolve("provider.anthropic.api-key");
  check("V-5", "within 60 s a second run asks nothing (QR-003)", clientA.requests === n);
  service.use("provider.anthropic.api-key", idx.keyrings["provider.anthropic.api-key"].inUse); // owner clicks "Use" on Default
  check("V-5", "within 60 s the old choice still serves", (await clientA.resolve("provider.anthropic.api-key")).label === "Company");
  clock += LIST_MAX_AGE_MS + 1;
  check("V-5", "after 60 s the next run gets the new key in use (REQ-009)", (await clientA.resolve("provider.anthropic.api-key")).label === "Default");
  service.change("provider.anthropic.api-key", idx.keyrings["provider.anthropic.api-key"].inUse, { value: "marker-default-2" });
  clock += LIST_MAX_AGE_MS + 1;
  check("V-5", "a replaced value is fetched again (changedAt)", (await clientA.resolve("provider.anthropic.api-key")).value === "marker-default-2");
  const reads = fs.readFileSync(node.log, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  check("V-5", "use log: one line per request, names and labels, never a value or hash",
    reads.length >= 10 && !fs.readFileSync(node.log, "utf8").includes("marker") && !fs.readFileSync(node.log, "utf8").includes("vak_") && reads.some((r) => r.action === "read" && r.label === "Company"), `${reads.length} lines`);

  // outage
  await new Promise((r) => server.close(r));
  clock += LIST_MAX_AGE_MS + 1;
  check("V-5", "outage: a value already read keeps working", (await clientA.resolve("provider.anthropic.api-key")).value === "marker-default-2");
  check("V-5", "outage: a key never read fails 'vault server not reachable'", await rejects(() => clientA.resolve("provider.openai.api-key"), "VAULT_UNREACHABLE") === true);
  clock += VALUE_MAX_OUTAGE_MS;
  check("V-5", "outage: after 24 h the held value is gone", await rejects(() => clientA.resolve("provider.anthropic.api-key"), "VAULT_UNREACHABLE") === true);
  const fresh = new SharedVaultClient({ address, accessKey: docker });
  check("V-5", "outage: a restarted node fails 'not reachable', never another vault", await rejects(() => fresh.resolve("provider.anthropic.api-key"), "VAULT_UNREACHABLE") === true);

  // revoke and sharing off
  await new Promise((r) => server.listen(Number(new URL(address).port), "127.0.0.1", r));
  clock = Date.now();
  const clientC = new SharedVaultClient({ address, accessKey: docker, now: () => clock });
  await clientC.resolve("provider.anthropic.api-key");
  node.revoke("Docker node 0");
  clock += LIST_MAX_AGE_MS + 1;
  check("V-5", "revoked: next request refused, held values dropped (UC-010)", await rejects(() => clientC.resolve("provider.anthropic.api-key"), "NODE_CREDENTIAL_INVALID") === true && clientC.values.size === 0);
  const clientD = new SharedVaultClient({ address, accessKey: manager, now: () => clock });
  await clientD.resolve("provider.anthropic.api-key");
  node.setSharing(false);
  clock += LIST_MAX_AGE_MS + 1;
  check("V-5", "sharing off: refused at once, held values dropped", await rejects(() => clientD.resolve("provider.anthropic.api-key"), "VAULT_SHARING_OFF") === true && clientD.values.size === 0);
  node.setSharing(true);
  const removedKey = service.add("provider.grok.api-key", "Spare", "marker-spare");
  const clientE = new SharedVaultClient({ address, accessKey: manager, keyChoices: { "provider.grok.api-key": removedKey } });
  await clientE.keyrings();
  service.remove("provider.grok.api-key", removedKey);
  check("V-5", "own choice removed meanwhile: 'key not found', list refreshed", await rejects(() => clientE.resolve("provider.grok.api-key"), "VAULT_KEY_NOT_FOUND") === true);
  service.remove("provider.anthropic.api-key", idx.keyrings["provider.anthropic.api-key"].inUse);
  check("V-5", "removing the key in use leaves 'no key in use' (UC-004)", service.index().keyrings["provider.anthropic.api-key"].inUse === null
    && await rejects(() => new SharedVaultClient({ address, accessKey: manager }).resolve("provider.anthropic.api-key"), "VAULT_NO_KEY_IN_USE") === true);
  await new Promise((r) => server.close(r));

  // transport rule
  const allowed = ["http://127.0.0.1:29695", "http://localhost:29695", "http://host.docker.internal:29695", "http://100.127.30.107:29695", "http://mac.tail1234.ts.net:29695", "https://192.168.2.158:29695", "http://10.8.0.5:29695"];
  const verdicts = allowed.map((a) => [a, transportRefusal(a, [["10.8.0.0", 24]])]);
  check("V-5", "transport: same computer, Tailscale, the in-use VPN, https accepted", verdicts.every(([, r]) => r === null));
  check("V-5", "transport: plain http to the Wi-Fi address refused before sending", Boolean(transportRefusal("http://192.168.2.158:29695")) && await rejects(async () => new SharedVaultClient({ address: "http://192.168.2.158:29695", accessKey: "vak_x" }), "VAULT_TRANSPORT_REFUSED") === true);

  // nothing on disk on the connected side: the client wrote no file (it has no file access at all) — values only in memory
  fs.writeFileSync(path.join(root, "results.json"), JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed; work folder ${root}`);
  vault.db.close();
  process.exitCode = failed.length ? 1 : 0;
};

const serve = async (dir) => {
  fs.mkdirSync(dir, { recursive: true });
  const vault = setup(dir);
  const service = new KeyringService(vault);
  service.migrate();
  const node = new SharingNode(service, dir);
  node.setSharing(true);
  fs.writeFileSync(path.join(dir, "access-key"), node.createAccessKey("Docker node 0", "use"), { mode: 0o600 });
  const server = http.createServer(node.handle);
  await new Promise((r) => server.listen(0, "0.0.0.0", r));
  fs.writeFileSync(path.join(dir, "port"), String(server.address().port));
  fs.writeFileSync(path.join(dir, "expected-marker"), marker("provider.anthropic.api-key"));
  console.log(`sharing node on 0.0.0.0:${server.address().port}`);
};

const [mode, arg] = process.argv.slice(2);
if (mode === "all") await all();
else if (mode === "serve") await serve(arg);
else console.log("usage: all | serve <dir>");
