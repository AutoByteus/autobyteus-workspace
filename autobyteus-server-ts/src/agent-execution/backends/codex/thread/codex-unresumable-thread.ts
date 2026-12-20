import { CodexAppServerRpcError } from "../../../../runtime-management/codex/client/codex-app-server-client.js";
import { CodexConversationProviderMismatchError } from "./codex-relay-provider.js";

const PROVIDER_CHANGE_REFUSED = "Cannot change this thread's model provider";
const PROVIDER_NOT_CONFIGURED = "modelProviderNotConfigured";

/**
 * Whether a failed `thread/resume` says that this conversation cannot be continued, so the run goes on in a fresh
 * session. Anything else, an auth or network failure included, is not that:
 *
 * - Codex has no rollout for it (autobyteus-599, PRB-003, app-server 0.171.0): `no rollout found for thread id <id>`,
 *   for exactly the requested thread;
 * - it belongs to another account than the run's now, another key or the sign-in (DEC-039, app-server 0.179.0): Codex
 *   refuses the provider's name, or its answer names another provider.
 */
export const isUnresumableCodexThread = (error: unknown, threadId: string): boolean =>
  error instanceof CodexConversationProviderMismatchError
  || (error instanceof CodexAppServerRpcError && (
    error.rpcMessage === `no rollout found for thread id ${threadId}`
    || error.rpcMessage?.startsWith(PROVIDER_CHANGE_REFUSED) === true
    || error.dataType === PROVIDER_NOT_CONFIGURED));
