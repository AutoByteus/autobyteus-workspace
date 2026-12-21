import { type RuntimeAccountEnvironment } from "../../runtime-accounts/runtime-accounts.js";
import { RuntimeKind } from "../../runtime-kind-enum.js";
import type { CodexAppServerClientManager } from "../../codex/client/codex-app-server-client-manager.js";
import type { CodexAppServerClient } from "../../codex/client/codex-app-server-client.js";
import { raceDeadline, type ReadDeadline } from "../../read-deadline.js";
import { resolveLaunchCommand } from "../../codex/client/codex-app-server-launch-config.js";
import type { AgentRuntimeStrategy } from "../agent-runtime-strategy.js";
import type { SignInReading } from "../agent-runtime-sign-in-reader.js";
import { extractRuntimeVersion, readRuntimeVersion } from "../runtime-version.js";
import { GitHubRepositoryClient } from "../../../integrations/github/github-repository-client.js";
import { readNodeGitHubToken } from "../../../integrations/github/node-github-token.js";
import { parseCodexUsageLimits } from "../usage-limits/codex-usage-limits.js";
import { readCodexAccountSignIn } from "../../codex/codex-account-sign-in.js";

type CodexClientLeases = Pick<CodexAppServerClientManager, "beginAcquire">;

/**
 * One request on the app-server for `cwd`, under a lease released as soon as the request settles or the deadline
 * passes (an abandoned request's late answer is ignored).
 */
const withCodexClient = async <T>(
  leases: CodexClientLeases,
  cwd: string,
  account: RuntimeAccountEnvironment, deadline: ReadDeadline | undefined,
  use: (client: CodexAppServerClient) => Promise<T>,
): Promise<T> => {
  const lease = leases.beginAcquire(cwd, account);
  try {
    const client = await raceDeadline(lease.acquire(), deadline);
    return await raceDeadline(use(client), deadline);
  } finally {
    await lease.release();
  }
};

export const createCodexAgentRuntimeStrategy = (dependencies: Readonly<{
  codexClientManager: Pick<CodexAppServerClientManager, "beginAcquire">;
  /** Codex's releases on GitHub, read through the GitHub transport and its gate (no REST quota). */
  githubClient?: Pick<GitHubRepositoryClient, "fetchLatestReleaseTag">;
}>): AgentRuntimeStrategy => ({
  runtimeKind: RuntimeKind.CODEX_APP_SERVER,
  signInRoute: "browser",
  installInstructionsUrl: "https://learn.chatgpt.com/docs/codex/cli",
  resolveExecutable: resolveLaunchCommand,
  readVersion: readRuntimeVersion,
  async readLatestVersion() {
    const tag = await (dependencies.githubClient ?? new GitHubRepositoryClient({ readToken: readNodeGitHubToken })).fetchLatestReleaseTag("openai", "codex");
    // Tags look like "rust-v0.163.0".
    const version = extractRuntimeVersion(tag);
    if (!version) throw new Error("Codex release has no version.");
    return { version, channel: null, newerChannel: null };
  },
  /** Codex's own `account/read` through the app-server; the rule application launch readiness has always used. */
  async readSignIn(_executable, cwd, options): Promise<SignInReading> {
    try {
      return await withCodexClient(dependencies.codexClientManager, cwd, options.account, options.deadline, readCodexAccountSignIn);
    } catch (error) {
      return { state: "unknown", detail: error instanceof Error ? error.message : String(error) };
    }
  },
  /** Codex's own `account/rateLimits/read` through the app-server (0 tokens). */
  readUsageLimits: async (_executable, cwd, { deadline, account }) =>
    parseCodexUsageLimits(await withCodexClient(dependencies.codexClientManager, cwd, account, deadline, (client) =>
      client.request<unknown>("account/rateLimits/read", {}))),
  /**
   * A lease taken without `acquire()`: the app-server generation for `cwd` stays open while the steps' own leases come
   * and go, and closes when the hold is released.
   */
  holdClient(cwd, account) {
    const lease = dependencies.codexClientManager.beginAcquire(cwd, account);
    return { release: () => lease.release() };
  },
  signOutArgv: executable => [executable, "logout"],
  updateArgv: (executable) => [executable, "update"],
  signInArgv: (executable) => [executable, "login"],
});
