import { getRuntimeAccounts, type RuntimeAccountEnvironment } from "../../src/runtime-management/runtime-accounts/runtime-accounts.js";
import type { AccountMove } from "../../src/agent-execution/services/runtime-account-run-mover.js";

/** Only for tests whose runtime kind has no effect on the unmodified Default environment. */
export const defaultAccount: RuntimeAccountEnvironment = {
  runtimeKind: "codex_app_server", accountId: "default", signInRevision: 0, build: base => base,
};
export const keepAccount: AccountMove = { endIfNotCurrent: async () => "kept" };
export const accountStatusFixture = () => ({
  accounts: getRuntimeAccounts(), countWorkingRunsOn: async () => 0, endIdleRunsOn: async () => true,
});
