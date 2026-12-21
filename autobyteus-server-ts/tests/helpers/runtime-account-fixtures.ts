import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { RuntimeAccounts, getRuntimeAccounts, setRuntimeAccounts, type RuntimeAccountEnvironment } from "../../src/runtime-management/runtime-accounts/runtime-accounts.js";

/** Only for tests whose runtime kind has no effect on the unmodified Default environment. */
export const defaultAccount: RuntimeAccountEnvironment = {
  runtimeKind: "codex_app_server", accountId: "default", signInRevision: 0, build: base => base,
};
/** What a run's folder says about the account of its provider conversation. */
export const conversationAccountIn = (runFolder: string) =>
  JSON.parse(fs.readFileSync(path.join(runFolder, "conversation_account.json"), "utf8")) as Record<string, string>;

/** The node's accounts for one test, in a folder of its own with an empty home; `restore` puts the shared ones back. */
export const ownRuntimeAccounts = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "runtime-accounts-"));
  const home = path.join(root, "home");
  fs.mkdirSync(home);
  const shared = getRuntimeAccounts();
  const accounts = new RuntimeAccounts(path.join(root, "data"), home, "darwin");
  setRuntimeAccounts(accounts);
  return {
    accounts, home, root,
    /** Lists one more account, signed in as this email, and answers its id. */
    add: (kind: string, email = "second@example.invalid") => {
      const add = accounts.beginAdd(kind);
      accounts.finishAdd(add, { email });
      return add.accountId;
    },
    signedInAs: (kind: string, email: string) => accounts.recordIdentity(accounts.environmentOf(kind), { email }),
    restore: () => { setRuntimeAccounts(shared); fs.rmSync(root, { recursive: true, force: true }); },
  };
};
export const accountStatusFixture = () => ({
  accounts: getRuntimeAccounts(), stopOutdatedRuns: async () => ({ workingStopped: 0, notStopped: 0 }),
});
