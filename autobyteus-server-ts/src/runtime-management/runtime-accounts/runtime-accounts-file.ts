import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { AccountList } from "./runtime-account-types.js";

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

function valid(value: unknown): value is AccountList {
  if (!record(value) || !Array.isArray(value.accounts)) return false;
  const ids = new Set(["default"]);
  const labels = new Set(["default"]);
  for (const a of value.accounts) {
    if (!record(a) || typeof a.id !== "string" || !uuid.test(a.id) || ids.has(a.id)
      || typeof a.label !== "string" || !a.label.trim() || labels.has(a.label.trim().toLowerCase())) return false;
    ids.add(a.id);
    labels.add(a.label.trim().toLowerCase());
  }
  return typeof value.activeAccountId === "string" && ids.has(value.activeAccountId);
}

export class RuntimeAccountsFile {
  private readonly file: string;
  constructor(readonly root: string) { this.file = path.join(root, "accounts.json"); }

  private read(): Record<string, unknown> {
    try {
      const root = fs.lstatSync(this.root, { throwIfNoEntry: false });
      if (!root) return {};
      if (!root.isDirectory()) throw new Error();
      const entry = fs.lstatSync(this.file, { throwIfNoEntry: false });
      if (!entry) return {};
      if (!entry.isFile() || entry.nlink !== 1) throw new Error();
      const content: unknown = JSON.parse(fs.readFileSync(this.file, "utf8"));
      if (record(content) && record(content.runtimes)) return content.runtimes;
    } catch { /* Never log the contents or paths from a parser or filesystem error. */ }
    console.warn("RUNTIME_ACCOUNTS_UNREADABLE");
    throw new Error("Cannot read runtime accounts. Repair accounts.json before starting a sign-in runtime.");
  }

  /** No asynchronous boundary between reading a snapshot, applying the change and committing it. */
  entry(kind: string, change?: (entry: AccountList) => void): AccountList {
    const runtimes = this.read();
    const entry = Object.hasOwn(runtimes, kind) ? runtimes[kind] : { activeAccountId: "default", accounts: [] };
    if (!valid(entry)) {
      console.warn("RUNTIME_ACCOUNTS_INVALID", kind);
      throw new Error(`Invalid accounts for ${kind}. Repair accounts.json before starting this runtime.`);
    }
    if (change) {
      change(entry);
      if (entry.accounts.length) runtimes[kind] = entry;
      else delete runtimes[kind];
      const temp = this.file + "." + randomUUID();
      try {
        fs.writeFileSync(temp, JSON.stringify({ runtimes }), { flag: "wx", mode: 0o600 });
        fs.renameSync(temp, this.file);
      } catch {
        fs.rmSync(temp, { force: true });
        throw new Error("Could not save runtime accounts.");
      }
    }
    return entry;
  }
}
