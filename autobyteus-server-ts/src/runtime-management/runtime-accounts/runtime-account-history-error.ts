import { RuntimeAccountError } from "./runtime-account-types.js";

export class RuntimeAccountHistoryNotSharedError extends RuntimeAccountError {
  constructor(runtime: string) {
    super("ACCOUNT_HISTORY_NOT_SHARED", `Conversations on the ${runtime} account in use can't be shared with your other ${runtime} accounts, so this agent was not started. See Settings → Agent Runtimes.`);
  }
}
