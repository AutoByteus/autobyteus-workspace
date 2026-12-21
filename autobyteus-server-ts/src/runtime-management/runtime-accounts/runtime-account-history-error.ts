import { RuntimeAccountError } from "./runtime-account-types.js";

export class RuntimeAccountHistoryNotSharedError extends RuntimeAccountError {
  constructor(runtime: string, label: string) {
    super("ACCOUNT_HISTORY_NOT_SHARED", `Conversations on ${runtime} account “${label}” can't be shared with your other ${runtime} accounts, so this agent was not started. See Settings → Agent Runtimes.`);
  }
}
