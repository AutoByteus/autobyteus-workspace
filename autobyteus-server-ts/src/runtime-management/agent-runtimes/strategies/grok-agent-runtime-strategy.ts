import { identityOf } from "../../runtime-accounts/runtime-account-identity.js";
import { RuntimeKind } from "../../runtime-kind-enum.js";
import { grokBuildCommand, grokBuildLaunchProfile } from "../../grok/grok-build-launch-profile.js";
import { runAcpExtensionRequest } from "../../acp/acp-discovery-handshake.js";
import { grokNodeRelay } from "../../grok/grok-build-capability.js";
import { createReadDeadline, timeLeft, type ReadDeadline } from "../../read-deadline.js";
import type { RuntimeAccountEnvironment } from "../../runtime-accounts/runtime-accounts.js";
import type { AgentRuntimeStrategy } from "../agent-runtime-strategy.js";
import { grokChannelOf, readNewerGrokChannel } from "../../grok/grok-release-channels.js";
import type { SignInReading } from "../agent-runtime-sign-in-reader.js";
import { runRuntimeCommand } from "../runtime-command-runner.js";
import { fetchRuntimeSource } from "../runtime-source-fetch.js";
import { extractRuntimeVersion, readRuntimeVersion } from "../runtime-version.js";
import { parseGrokAccountUsage, parseGrokUsageLimits } from "../usage-limits/grok-usage-limits.js";

/** `grok models` and `grok update --check` ask xAI's servers, so they get longer than a local `--version`. */
const NETWORK_COMMAND_TIMEOUT_MS = 15_000;
const SIGNED_OUT_ANSWER = "You are not authenticated.";

/** Grok 1.x treats an unknown subcommand as a prompt. Only a confirmed unified build has `whoami`. */
const readIdentity = async (executable: string, account: RuntimeAccountEnvironment, deadline: ReadDeadline) => {
  const env = account.build(process.env);
  const version = await runRuntimeCommand(executable, ["--version"], timeLeft(deadline), env);
  const text = version.stdout + "\n" + version.stderr;
  if (version.exitCode === 0 && extractRuntimeVersion(text) && grokChannelOf(text) === "unified") {
    const who = await runRuntimeCommand(executable, ["whoami"], timeLeft(deadline), env);
    if (who.exitCode !== 0) return;
    return identityOf(RuntimeKind.GROK_BUILD, { email: /Logged in as (\S+)/.exec(who.stdout)?.[1] });
  }
  const { answer } = await runAcpExtensionRequest(grokBuildLaunchProfile, ["_x.ai/auth/info"], { deadline, account });
  return identityOf(RuntimeKind.GROK_BUILD, answer);
};

export const createGrokAgentRuntimeStrategy = (): AgentRuntimeStrategy => ({
  runtimeKind: RuntimeKind.GROK_BUILD,
  signInRoute: "browser",
  installInstructionsUrl: "https://docs.x.ai/build/overview",
  resolveExecutable: grokBuildCommand,
  readVersion: readRuntimeVersion,
  /** Grok's own check-only answer: `grok update --check --json`. */
  async readLatestVersion(executable) {
    const result = await runRuntimeCommand(executable, ["update", "--check", "--json"], NETWORK_COMMAND_TIMEOUT_MS);
    if (result.exitCode !== 0) throw new Error("grok update --check failed.");
    const answer = JSON.parse(result.stdout) as { latestVersion?: unknown; channel?: unknown; error?: unknown };
    const version = answer.error == null && typeof answer.latestVersion === "string"
      ? extractRuntimeVersion(answer.latestVersion)
      : null;
    if (!version) throw new Error("grok update --check gave no latest version.");
    const channel = typeof answer.channel === "string" ? answer.channel.trim() || null : null;
    const offer = await readNewerGrokChannel(channel, version, fetchRuntimeSource);
    const newerChannel = offer && { ...offer, switchArgv: [executable, "update", "--channel", offer.channel] };
    return { version, channel, newerChannel };
  },
  /** `grok models` prints "You are not authenticated." (exit 0) when signed out. */
  async readSignIn(executable, _cwd, options): Promise<SignInReading> {
    const limit = createReadDeadline(NETWORK_COMMAND_TIMEOUT_MS);
    const deadline = options.deadline && options.deadline.endsAt < limit.endsAt ? options.deadline : limit;
    const [result, identity] = await Promise.all([
      runRuntimeCommand(executable, ["models"], timeLeft(deadline), options.account.build(process.env)),
      readIdentity(executable, options.account, deadline).catch(() => undefined),
    ]);
    if (`${result.stdout}\n${result.stderr}`.includes(SIGNED_OUT_ANSWER)) {
      return { state: "signedOut", detail: SIGNED_OUT_ANSWER };
    }
    if (result.exitCode === 0) return { state: "signedIn", identity };
    return { state: "unknown", detail: result.error?.message ?? `grok models exited with ${String(result.exitCode)}.` };
  },
  readUsageLimits: async (_executable, _cwd, { deadline, account }) => {
    const { method, answer } = await runAcpExtensionRequest(
      grokBuildLaunchProfile, ["_x.ai/billing", "_x.ai/account/usage"], { deadline, account }, grokNodeRelay());
    return method === "_x.ai/billing" ? parseGrokUsageLimits(answer) : parseGrokAccountUsage(answer);
  },
  signOutArgv: executable => [executable, "logout"],
  updateArgv: (executable) => [executable, "update"],
  signInArgv: (executable) => [executable, "login", "--oauth"],
});
