import { identityOf } from "../runtime-accounts/runtime-account-identity.js";
import type { CodexAppServerClient } from "./client/codex-app-server-client.js";
import type { Billing } from "../../token-usage/domain/runtime-model.js";
import type { SignInReading } from "../agent-runtimes/agent-runtime-sign-in-reader.js";

type AccountRead = { account?: unknown; requiresOpenaiAuth?: unknown };
type CodexClient = Pick<CodexAppServerClient, "request">;

const readAccount = (client: CodexClient): Promise<AccountRead> =>
  client.request<AccountRead>("account/read", { refreshToken: false });

const BILLING_OF_ACCOUNT_TYPE: Readonly<Record<string, Billing>> = { chatgpt: "subscription", apiKey: "per_token" };

/** How calls on the signed-in account are paid; `unknown` for no account and for a type Codex adds later. */
export const readCodexAccountBilling = async (client: CodexClient): Promise<Billing> => {
  const { account } = await readAccount(client);
  return BILLING_OF_ACCOUNT_TYPE[String((account as { type?: unknown } | null | undefined)?.type)] ?? "unknown";
};

/**
 * Codex's own `account/read`, interpreted: the one reading of "is Codex signed in" on an app-server, used by the
 * Agent Runtimes strategy and by a run's thread when a turn meets a 401. A failed request rejects; each caller decides
 * what a failed read means for it.
 */
export const readCodexAccountSignIn = async (client: CodexClient): Promise<SignInReading> => {
  const response = await readAccount(client);
  if (response.account != null) {
    const { email, workspaceName } = response.account as Record<string, unknown>;
    return { state: "signedIn", identity: identityOf("codex_app_server", { email, workspace: workspaceName }) };
  }
  if (response.requiresOpenaiAuth !== true) return { state: "notRequired" };
  return { state: "signedOut", detail: "no logged-in account." };
};
