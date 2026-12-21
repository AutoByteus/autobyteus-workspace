import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { unreadable, type AccountList } from "./runtime-account-types.js";
import { identityOf } from "./runtime-account-identity.js";

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const uuid = (value: unknown): value is string =>
  typeof value === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
const own = (): AccountList => ({ activeAccountId: "default", accounts: [{ id: "default" }] });
const stat = (p: string) => fs.lstatSync(p, { throwIfNoEntry: false });

function decode(kind: string, raw: unknown): AccountList | null {
  if (!record(raw) || !Array.isArray(raw.accounts)) return null;
  const accounts: AccountList["accounts"] = [];
  const ids = new Set<string>();
  for (const a of raw.accounts) {
    if (!record(a) || typeof a.id !== "string" || ids.has(a.id)
      || (ids.size === 0 ? a.id !== "default" : !uuid(a.id))) return null;
    ids.add(a.id);
    const identity = identityOf(kind, a.identity);
    accounts.push(identity && uuid(a.identityId) ? { id: a.id, identity, identityId: a.identityId } : { id: a.id });
  }
  return typeof raw.activeAccountId === "string" && ids.has(raw.activeAccountId)
    ? { activeAccountId: raw.activeAccountId, accounts } : null;
}

/** All reads and read/modify/rename transactions are synchronous. No parser or filesystem error escapes. */
export class RuntimeAccountsFile {
  private readonly file: string;
  constructor(readonly root: string, private readonly kinds: string[]) { this.file = path.join(root, "accounts.json"); }

  private read(): Record<string, unknown> | null {
    try {
      const root = stat(this.root);
      if (!root) return {};
      if (!root.isDirectory()) return null;
      const entry = stat(this.file);
      if (!entry) return {};
      if (!entry.isFile() || entry.nlink !== 1) return null;
      const content: unknown = JSON.parse(fs.readFileSync(this.file, "utf8"));
      if (record(content) && record(content.runtimes)) return content.runtimes;
    } catch { /* Handled by the affected runtime, not a global failure. */ }
    return null;
  }

  private names(kind: string) {
    const directory = path.join(this.root, kind);
    for (const dir of [this.root, directory]) {
      const entry = stat(dir);
      if (!entry) return [];
      if (!entry.isDirectory()) throw unreadable();
    }
    return fs.readdirSync(directory);
  }

  private hasAdded(kind: string) {
    try {
      return this.names(kind).some(id => uuid(id) && !stat(path.join(this.root, kind, id + ".pending"))?.isFile());
    } catch { return true; } // Cannot rule out another sign-in.
  }

  private snapshot(kind: string) {
    const all = this.read();
    const entry = all && (Object.hasOwn(all, kind) ? decode(kind, all[kind]) : own());
    if (entry) return { entry, all };
    console.warn("RUNTIME_ACCOUNTS_UNREADABLE", "accounts.json", kind);
    if (this.hasAdded(kind)) throw unreadable();
    // Never replace a broken file if it could contain the selection for another runtime.
    return { entry: own(), all: all ?? (this.kinds.some(k => this.hasAdded(k)) ? null : {}) };
  }

  canSave(kind: string) {
    if (!this.snapshot(kind).all) return false;
    try {
      let dir = this.root;
      while (!stat(dir) && dir !== path.dirname(dir)) dir = path.dirname(dir);
      if (!stat(dir)?.isDirectory()) return false;
      fs.accessSync(dir, fs.constants.W_OK | fs.constants.X_OK);
      const file = stat(this.file);
      return !file || (file.isFile() && file.nlink === 1);
    } catch { return false; }
  }

  entry(kind: string): AccountList { return this.snapshot(kind).entry; }

  change(kind: string, apply: (entry: AccountList) => void) {
    const { entry, all } = this.snapshot(kind);
    if (!all) throw unreadable();
    apply(entry);
    all[kind] = entry;
    const temp = this.file + "." + randomUUID();
    try {
      fs.mkdirSync(this.root, { recursive: true, mode: 0o700 });
      const file = stat(this.file);
      if (!stat(this.root)?.isDirectory() || (file && (!file.isFile() || file.nlink !== 1))) throw unreadable();
      fs.writeFileSync(temp, JSON.stringify({ runtimes: all }), { flag: "wx", mode: 0o600 });
      fs.renameSync(temp, this.file);
    } catch {
      try { fs.rmSync(temp, { force: true }); } catch { /* best effort */ }
      throw unreadable();
    }
  }

  pending(kind: string) {
    const all = this.read();
    if (!all) return [];
    const entry = Object.hasOwn(all, kind) ? decode(kind, all[kind]) : own();
    if (!entry) return [];
    const result: string[] = [];
    for (const name of this.names(kind)) {
      if (!name.endsWith(".pending")) continue;
      const id = name.slice(0, -8);
      const marker = path.join(this.root, kind, name);
      if (!uuid(id) || !stat(marker)?.isFile()) continue;
      const dir = stat(path.join(this.root, kind, id));
      if (!dir || entry.accounts.some(a => a.id === id)) fs.unlinkSync(marker);
      else if (dir.isDirectory()) result.push(id);
    }
    return result;
  }
}
