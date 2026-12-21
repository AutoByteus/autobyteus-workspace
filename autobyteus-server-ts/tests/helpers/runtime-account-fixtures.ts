import { getRuntimeAccounts } from "../../src/runtime-management/runtime-accounts/runtime-accounts.js";
import type { AccountMove } from "../../src/agent-execution/services/runtime-account-run-mover.js";

/** Only for tests whose runtime kind has no effect on the unmodified Default environment. */
export const defaultAccount = getRuntimeAccounts().environmentOf("codex_app_server", "default");
export const keepAccount: AccountMove = { endIfOnInactiveAccount: async () => "kept" };
export const accountStatusFixture = () => ({
  accounts: getRuntimeAccounts(), countWorkingRunsOn: async () => 0, endIdleRunsOn: async () => true,
});
