import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { accountFolders } from "./account-folders/runtime-account-folder.js";
import { UnsharedEntry } from "./account-folders/link-shared-entries.js";
import { RuntimeAccountHistoryNotSharedError } from "./runtime-account-history-error.js";
import { RuntimeAccountsFile } from "./runtime-accounts-file.js";
import { RuntimeAccountError, type AccountList, type AddedAccount, type RuntimeAccountEnvironment } from "./runtime-account-types.js";
export type { RuntimeAccountEnvironment } from "./runtime-account-types.js";

function added(entry: AccountList, id: string) {
  if (id === "default") throw new RuntimeAccountError("ACCOUNT_IS_DEFAULT");
  const account = entry.accounts.find(a => a.id === id);
  if (!account) throw new RuntimeAccountError("ACCOUNT_NOT_FOUND");
  return account;
}

function cleanLabel(entry: AccountList, label: string, except?: string) {
  const clean = label.trim();
  const key = clean.toLowerCase();
  if (!key || key === "default" || entry.accounts.some(a => a.id !== except && a.label.toLowerCase() === key))
    throw new RuntimeAccountError("ACCOUNT_LABEL_REFUSED");
  return clean;
}

export class RuntimeAccounts {
  private readonly file: RuntimeAccountsFile;
  constructor(dataFolder: string, private readonly home = os.homedir(), private readonly platform = process.platform) {
    this.file = new RuntimeAccountsFile(path.resolve(dataFolder, "runtime-accounts"));
  }

  supports(kind: string) {
    return Object.hasOwn(accountFolders, kind) && accountFolders[kind]!.supported(this.platform);
  }

  private folder(kind: string, id: string) { return path.join(this.file.root, kind, id); }

  private prepare(kind: string, account: AddedAccount, checkOnly = false) {
    const layout = accountFolders[kind]!;
    const folder = this.folder(kind, account.id);
    try {
      if (!this.supports(kind)) throw new Error();
      for (const directory of [this.file.root, path.dirname(folder), folder]) {
        if (!checkOnly) fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
        const current = fs.lstatSync(directory, { throwIfNoEntry: false });
        if (current && !current.isDirectory()) throw new UnsharedEntry("folder");
      }
      layout.prepare(folder, this.home, checkOnly);
    } catch (error) {
      console.warn("ACCOUNT_HISTORY_NOT_SHARED", kind, account.id, error instanceof UnsharedEntry ? error.entry : "folder");
      throw new RuntimeAccountHistoryNotSharedError(layout.name, account.label);
    }
  }

  list(kind: string) {
    const entry = this.file.entry(kind);
    return [{ id: "default", label: null }, ...entry.accounts].map(({ id, label }) =>
      ({ id, label, active: id === entry.activeAccountId }));
  }

  add(kind: string, label: string) {
    if (!this.supports(kind)) throw new RuntimeAccountError("ACCOUNT_NOT_FOUND");
    const id = randomUUID();
    this.file.entry(kind, entry => {
      const account = { id, label: cleanLabel(entry, label) };
      try { this.prepare(kind, account); }
      catch (error) {
        fs.rmSync(this.folder(kind, id), { recursive: true, force: true });
        throw error;
      }
      entry.accounts.push(account);
    });
    return id;
  }

  rename(kind: string, id: string, label: string) {
    this.file.entry(kind, entry => { added(entry, id).label = cleanLabel(entry, label, id); });
  }

  use(kind: string, id: string) {
    this.file.entry(kind, entry => {
      if (id !== "default") this.prepare(kind, added(entry, id));
      entry.activeAccountId = id;
    });
  }

  assertRemovable(kind: string, id: string) {
    const entry = this.file.entry(kind);
    added(entry, id);
    if (id === entry.activeAccountId) throw new RuntimeAccountError("ACCOUNT_IS_ACTIVE");
  }

  assertHistoryShared(kind: string, id: string) {
    this.prepare(kind, added(this.file.entry(kind), id), true);
  }

  remove(kind: string, id: string) {
    this.assertRemovable(kind, id);
    this.assertHistoryShared(kind, id);
    this.file.entry(kind, entry => {
      fs.rmSync(this.folder(kind, id), { recursive: true, force: true });
      entry.accounts = entry.accounts.filter(a => a.id !== id);
    });
  }

  isActive(kind: string, id: string) { return this.file.entry(kind).activeAccountId === id; }

  labelOf(kind: string, id: string | null) {
    if (!id) return null;
    const entry = this.file.entry(kind);
    return id === "default" ? (entry.accounts.length ? "Default" : null) : added(entry, id).label;
  }

  signInCommandOf(kind: string, id: string) {
    return accountFolders[kind]?.command?.(id === "default" ? null : this.folder(kind, id)) ?? null;
  }

  environmentOf(kind: string, id: string): RuntimeAccountEnvironment {
    if (id === "default") return { runtimeKind: kind, accountId: id, build: base => base };
    added(this.file.entry(kind), id);
    const layout = accountFolders[kind]!;
    const vars = layout.environment(this.folder(kind, id));
    return { runtimeKind: kind, accountId: id, build(base) {
      const env: NodeJS.ProcessEnv = {};
      for (const key of Object.keys(base)) {
        if (!layout.credentials.includes(key.toUpperCase())) env[key] = base[key];
      }
      return { ...env, ...vars };
    } };
  }

  activeEnvironment(kind: string) {
    return this.environmentOf(kind, this.file.entry(kind).activeAccountId);
  }

  launchFor(kind: string) {
    const account = this.activeEnvironment(kind);
    if (account.accountId !== "default")
      this.prepare(kind, added(this.file.entry(kind), account.accountId));
    return account;
  }
}

let instance: RuntimeAccounts | undefined;
export const setRuntimeAccounts = (accounts: RuntimeAccounts) => { instance = accounts; };
export function getRuntimeAccounts() {
  if (!instance) throw new Error("Runtime accounts have not been configured.");
  return instance;
}
