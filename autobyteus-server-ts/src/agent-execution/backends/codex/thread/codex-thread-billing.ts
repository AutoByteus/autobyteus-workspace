import { readCodexAccountType } from "../../../../runtime-management/codex/codex-account-sign-in.js";
import type { CodexAppServerClient } from "../../../../runtime-management/codex/client/codex-app-server-client.js";
import type { Billing } from "../../../../token-usage/domain/runtime-model.js";
import { createServerLogger } from "../../../../logging/server-app-logger.js";

const logger = createServerLogger("agent-execution.backends.codex.billing");

/** `unknown` for no account and for a type Codex adds later. */
const billingOf = (accountType: string | null): Billing =>
  accountType === "chatgpt" ? "subscription" : accountType === "apiKey" ? "per_token" : "unknown";

/**
 * How this thread's model calls are paid, asked once: a thread keeps its app-server and so its account. The run's
 * backend asks before the first turn, so the answer is there when a call reports its usage.
 */
export class CodexThreadBilling {
  /** The answer, once it is there. */
  known: Billing | null = null;
  private reading: Promise<Billing> | null = null;

  constructor(private readonly runId: string, private readonly client: Pick<CodexAppServerClient, "request">) {}

  read(): Promise<Billing> {
    return this.reading ??= this.ask();
  }

  private async ask(): Promise<Billing> {
    try {
      this.known = billingOf(await readCodexAccountType(this.client));
    } catch (error) {
      logger.warn(`Run '${this.runId}': Codex did not say how its calls are paid: ${error instanceof Error ? error.message : String(error)}`);
      this.known = "unknown";
    }
    return this.known;
  }
}
