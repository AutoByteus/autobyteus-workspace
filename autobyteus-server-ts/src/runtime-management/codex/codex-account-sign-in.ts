import type { CodexAppServerClient } from "./client/codex-app-server-client.js";
import type { SignInReading } from "../agent-runtimes/agent-runtime-sign-in-reader.js";

/**
 * Codex's own `account/read`, interpreted: the one reading of "is Codex signed in" on an app-server, used by the
 * Agent Runtimes strategy and by a run's thread when a turn meets a 401. A failed request rejects; each caller decides
 * what a failed read means for it.
 */
export const readCodexAccountSignIn = async (client: Pick<CodexAppServerClient, "request">): Promise<SignInReading> => {
  const response = await client.request<{ account?: unknown; requiresOpenaiAuth?: unknown }>("account/read", { refreshToken: false });
  if (response.account != null) return { state: "signedIn" };
  if (response.requiresOpenaiAuth !== true) return { state: "notRequired" };
  return { state: "signedOut", detail: "no logged-in account." };
};
