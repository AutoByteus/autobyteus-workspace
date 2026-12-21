import type { RuntimeIdentity } from "./runtime-account-identity.js";

export type ProcessAccount = Readonly<{ accountId: string; signInRevision: number; identityId?: string }>;
export type RuntimeAccountEnvironment = ProcessAccount & Readonly<{
  runtimeKind: string;
  build(base: NodeJS.ProcessEnv): NodeJS.ProcessEnv;
}>;
export type StoredAccount = { id: string; identityId?: string; identity?: RuntimeIdentity };
export type AccountList = { activeAccountId: string; accounts: StoredAccount[] };
export type AccountsMode = "SEVERAL" | "OWN_ONLY" | "STATE_ONLY" | "UNREADABLE";
export type AccountRefusal = "ACCOUNTS_UNREADABLE" | "ACCOUNT_IS_DEFAULT" | "ACCOUNT_IS_ACTIVE"
  | "ACCOUNT_HAS_WORKING_AGENTS" | "ACCOUNT_NOT_FOUND" | "ACCOUNT_NOT_SIGNED_IN" | "ACCOUNT_SIGN_IN_UNREADABLE"
  | "ACCOUNT_HISTORY_NOT_SHARED";

export class RuntimeAccountError extends Error {
  constructor(readonly code: AccountRefusal, message: string = code) { super(message); }
}

export function unreadable() {
  return new RuntimeAccountError("ACCOUNTS_UNREADABLE", "Cannot read runtime accounts. Repair accounts.json before starting this runtime.");
}
