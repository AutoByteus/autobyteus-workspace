import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { accountFolders } from "./account-folders/runtime-account-folder.js";
import { RuntimeAccountsFile } from "./runtime-accounts-file.js";
import { displayIdentity, identityOf, sameIdentity, type RuntimeIdentity } from "./runtime-account-identity.js";
import {
  RuntimeAccountError, unreadable, type AccountList, type AccountsMode, type ProcessAccount, type RuntimeAccountEnvironment,
} from "./runtime-account-types.js";
export type { RuntimeAccountEnvironment, ProcessAccount } from "./runtime-account-types.js";

/** Where the added accounts lie in a node's data folder. */
export const RUNTIME_ACCOUNTS_FOLDER = "agent-runtime-accounts";

function find(entry: AccountList, id: string) {
  const account = entry.accounts.find(a => a.id === id);
  if (!account) throw new RuntimeAccountError("ACCOUNT_NOT_FOUND");
  return account;
}

export class RuntimeAccounts {
  private readonly file: RuntimeAccountsFile;
  /** Per account: its sign-in revision, the one since which its present sign-in counts, and whether nobody has read yet who signed in. */
  private readonly revisions = new Map<string, { number: number; since: number; unread: boolean }>();
  private outdatedListener: ((kind: string) => void) | null = null;

  constructor(dataFolder: string, private readonly home = os.homedir(), private readonly platform = process.platform) {
    this.file = new RuntimeAccountsFile(path.resolve(dataFolder, RUNTIME_ACCOUNTS_FOLDER), Object.keys(accountFolders));
  }

  supports(kind: string) {
    return Object.hasOwn(accountFolders, kind) && accountFolders[kind]!.supported(this.platform);
  }

  accountsMode(kind: string): AccountsMode {
    try {
      return this.file.canSave(kind) && this.supports(kind) ? "SEVERAL" : "OWN_ONLY";
    } catch { return "UNREADABLE"; }
  }

  private folder(kind: string, id: string) { return path.join(this.file.root, kind, id); }

  private prepare(kind: string, id: string) {
    const layout = accountFolders[kind]!;
    const folder = this.folder(kind, id);
    try {
      if (!this.supports(kind)) throw new Error();
      for (const directory of [this.file.root, path.dirname(folder), folder]) {
        fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
        if (!fs.lstatSync(directory).isDirectory()) throw new Error();
      }
      layout.prepare(folder, this.home);
    } catch { // The cause can name a path: it is neither logged nor shown.
      console.warn("RUNTIME_ACCOUNT_FOLDER_NOT_PREPARED", kind, id);
      throw new Error(`The folder of this ${layout.name} account can't be prepared.`);
    }
  }

  list(kind: string) {
    const entry = this.file.entry(kind);
    return entry.accounts.map(({ id, identity, identityId }) =>
      ({ id, identityId: identityId ?? null, active: id === entry.activeAccountId, ...displayIdentity(identity) }));
  }

  private revision(kind: string, id: string) {
    const key = kind + "/" + id;
    if (!this.revisions.has(key)) this.revisions.set(key, { number: 0, since: 0, unread: false });
    return this.revisions.get(key)!;
  }

  signInEnded(kind: string, id: string) {
    const revision = this.revision(kind, id);
    revision.since = ++revision.number;
    revision.unread = true;
  }

  /** A live run must not go on with this process account: another account is in use, or its sign-in was replaced since. */
  isOutdated(kind: string, process: ProcessAccount) {
    try {
      return this.file.entry(kind).activeAccountId !== process.accountId
        || process.signInRevision < this.revision(kind, process.accountId).since;
    } catch { return false; } // Which account is in use can't be read, so nothing is known to be wrong.
  }

  /** The one listener told the runtime when a reading made live runs outdated. The reading doesn't wait for it. */
  onOutdated(listener: (kind: string) => void) {
    if (this.outdatedListener) throw new Error("Outdated runs already have a listener.");
    this.outdatedListener = listener;
  }

  isLatest(account: ProcessAccount, kind: string) {
    return this.revision(kind, account.accountId).number === account.signInRevision;
  }

  /** Called only for a signed-in reading. A stale report may corroborate, never replace, an identity. */
  recordIdentity(account: RuntimeAccountEnvironment, report?: RuntimeIdentity) {
    const { runtimeKind: kind, accountId: id } = account;
    const revision = this.revision(kind, id);
    const identity = identityOf(kind, report);
    const entry = this.file.entry(kind);
    const before = entry.accounts.find(a => a.id === id);
    const same = sameIdentity(identity, before?.identity);
    const duplicate = entry.accounts.find(a => a.id !== id && sameIdentity(a.identity, identity))?.id;
    const ignored = !before || (!this.isLatest(account, kind) && !same);
    const changed = !!before?.identity && !!identity && !same;
    if (ignored) return { ignored, identityId: undefined, changed: false, duplicate: undefined };
    if (same || (!identity && !revision.unread)) {
      if (this.isLatest(account, kind)) revision.unread = false;
      return { ignored, identityId: before.identityId, changed, duplicate };
    }
    const identityId = identity ? randomUUID() : undefined;
    // The first reading after a sign-in: runs started since then began as somebody else than the one known until now.
    const signedInAsOther = revision.unread && !!before.identity;
    try {
      if (identity || before.identity) this.file.change(kind, list => {
        const line = find(list, id);
        if (identity && identityId) Object.assign(line, { identity, identityId });
        else { delete line.identity; delete line.identityId; }
      });
      // AR-019: only a committed change is a new revision.
      if (identityId || signedInAsOther) revision.number++;
      if (signedInAsOther) revision.since = revision.number;
      revision.unread = false;
    } catch {
      console.warn("RUNTIME_IDENTITY_NOT_SAVED", kind);
      return { ignored, identityId: undefined, changed: false, duplicate: undefined };
    }
    if (signedInAsOther) this.outdatedListener?.(kind);
    return { ignored, identityId, changed, duplicate };
  }

  beginAdd(kind: string) {
    if (!this.supports(kind)) throw new RuntimeAccountError("ACCOUNT_NOT_FOUND");
    if (!this.file.canSave(kind)) throw unreadable();
    const id = randomUUID();
    const folder = this.folder(kind, id);
    try {
      for (const dir of [this.file.root, path.dirname(folder)]) {
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
        if (!fs.lstatSync(dir).isDirectory()) throw unreadable();
      }
      fs.writeFileSync(folder + ".pending", "", { flag: "wx", mode: 0o600 });
    } catch { throw unreadable(); }
    const add = this.environment(kind, id);
    try { this.prepare(kind, id); }
    catch (error) { this.discardAdd(add); throw error; }
    return add;
  }

  /** The marker is retired only after the rename. A crash between them leaves a listed, protected folder. */
  finishAdd(add: RuntimeAccountEnvironment, report?: RuntimeIdentity) {
    const { runtimeKind: kind, accountId: id } = add;
    const marker = this.folder(kind, id) + ".pending";
    if (!fs.lstatSync(marker, { throwIfNoEntry: false })?.isFile()) throw new RuntimeAccountError("ACCOUNT_NOT_FOUND");
    const identity = identityOf(kind, report);
    const duplicate = this.file.entry(kind).accounts.find(a => sameIdentity(identity, a.identity));
    if (duplicate) return { duplicate: duplicate.id };
    this.file.change(kind, entry => {
      if (entry.accounts.some(a => a.id === id)) throw new RuntimeAccountError("ACCOUNT_NOT_FOUND");
      entry.accounts.push(identity ? { id, identity, identityId: randomUUID() } : { id });
    });
    try { fs.unlinkSync(marker); } catch { console.warn("RUNTIME_ADD_MARKER_RETAINED", kind); }
    return { duplicate: undefined };
  }

  discardAdd(add: RuntimeAccountEnvironment) {
    const { runtimeKind: kind, accountId: id } = add;
    const folder = this.folder(kind, id);
    if (id === "default" || !fs.lstatSync(folder + ".pending", { throwIfNoEntry: false })?.isFile()) return;
    if (this.file.entry(kind).accounts.some(a => a.id === id)) return;
    fs.rmSync(folder, { recursive: true, force: true });
    fs.unlinkSync(folder + ".pending");
  }

  leftoverAdds() {
    return Object.keys(accountFolders).flatMap(kind => {
      try { return this.file.pending(kind).map(id => this.environment(kind, id)); }
      catch { console.warn("RUNTIME_ADD_CHECK_FAILED", kind); return []; }
    });
  }

  use(kind: string, id: string) {
    this.file.change(kind, entry => {
      find(entry, id);
      if (id !== "default") this.prepare(kind, id);
      entry.activeAccountId = id;
    });
  }

  assertRemovable(kind: string, id: string) {
    const entry = this.file.entry(kind);
    if (id === "default") throw new RuntimeAccountError("ACCOUNT_IS_DEFAULT");
    find(entry, id);
    if (id === entry.activeAccountId) throw new RuntimeAccountError("ACCOUNT_IS_ACTIVE");
  }

  remove(kind: string, id: string) {
    this.assertRemovable(kind, id);
    this.file.change(kind, entry => { entry.accounts = entry.accounts.filter(a => a.id !== id); });
    fs.rmSync(this.folder(kind, id), { recursive: true, force: true });
    this.revisions.delete(kind + "/" + id);
  }

  private environment(kind: string, id: string, identityId?: string): RuntimeAccountEnvironment {
    const signInRevision = this.revision(kind, id).number;
    const process = { runtimeKind: kind, accountId: id, signInRevision, ...(identityId && { identityId }) };
    if (id === "default") return { ...process, build: base => base };
    const layout = accountFolders[kind]!;
    const vars = layout.environment(this.folder(kind, id));
    return { ...process, build(base) {
      const env: NodeJS.ProcessEnv = {};
      for (const key of Object.keys(base)) {
        if (!layout.credentials.includes(key.toUpperCase())) env[key] = base[key];
      }
      return { ...env, ...vars };
    } };
  }

  /** Relay and key-only reads never consult the node's account file. */
  unscopedEnvironment(kind: string) {
    return this.environment(kind, "default");
  }

  /** A reading can start a shared app-server before an agent joins it. Capture the same identity. */
  environmentOf(kind: string, id?: string) {
    const entry = this.file.entry(kind);
    const line = find(entry, id ?? entry.activeAccountId);
    return this.environment(kind, line.id, line.identityId);
  }

  activeEnvironment(kind: string) {
    return this.environmentOf(kind);
  }

  launchFor(kind: string, requestedId?: string) {
    const entry = this.file.entry(kind);
    const line = find(entry, requestedId ?? entry.activeAccountId);
    if (line.id !== "default") this.prepare(kind, line.id);
    return this.environment(kind, line.id, line.identityId);
  }
}

let instance: RuntimeAccounts | undefined;
export const setRuntimeAccounts = (accounts: RuntimeAccounts) => { instance = accounts; };
export function getRuntimeAccounts() {
  if (!instance) throw new Error("Runtime accounts have not been configured.");
  return instance;
}
