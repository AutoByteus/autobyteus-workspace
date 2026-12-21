export type RuntimeAccountEnvironment = Readonly<{
  runtimeKind: string;
  accountId: string;
  build(base: NodeJS.ProcessEnv): NodeJS.ProcessEnv;
}>;
export type AddedAccount = { id: string; label: string };
export type AccountList = { activeAccountId: string; accounts: AddedAccount[] };
export type AccountRefusal = "ACCOUNT_LABEL_REFUSED" | "ACCOUNT_IS_DEFAULT" | "ACCOUNT_IS_ACTIVE"
  | "ACCOUNT_HAS_WORKING_AGENTS" | "ACCOUNT_NOT_FOUND" | "ACCOUNT_NOT_SIGNED_IN" | "ACCOUNT_HISTORY_NOT_SHARED";

export class RuntimeAccountError extends Error {
  constructor(readonly code: AccountRefusal, message: string = code) { super(message); }
}
