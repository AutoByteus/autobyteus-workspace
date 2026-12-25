import { identityOf } from "../runtime-accounts/runtime-account-identity.js";
import type { CodexAppServerClient } from "./client/codex-app-server-client.js";
import type { SignInReading } from "../agent-runtimes/agent-runtime-sign-in-reader.js";

type AccountRead = { account?: unknown; requiresOpenaiAuth?: unknown };
type CodexClient = Pick<CodexAppServerClient, "request">;

const readAccount = (client: CodexClient): Promise<AccountRead> =>
  client.request<AccountRead>("account/read", { refreshToken: false });

/** Codex's own word for the kind of account that is signed in (`chatgpt`, `apiKey`); null when there is none. */
export const readCodexAccountType = async (client: CodexClient): Promise<string | null> => {
  const type = ((await readAccount(client)).account as { type?: unknown } | null | undefined)?.type;
  return typeof type === "string" ? type : null;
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
