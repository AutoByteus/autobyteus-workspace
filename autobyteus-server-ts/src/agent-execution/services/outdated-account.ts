import { getRuntimeAccounts } from "../../runtime-management/runtime-accounts/runtime-accounts.js";
import type { ProcessAccount } from "../../runtime-management/runtime-accounts/runtime-account-types.js";

/** Whether this live run works on an account, or on a sign-in, that is no longer the one in use. Never for a run without one. */
export const isOnOutdatedAccount = (run: { readonly runtimeKind: string; readonly processAccount: ProcessAccount | null }): boolean =>
  run.processAccount !== null && getRuntimeAccounts().isOutdated(run.runtimeKind, run.processAccount);
