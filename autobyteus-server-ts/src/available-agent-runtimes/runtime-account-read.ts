import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import type { AgentRuntimeSignInReader } from "../runtime-management/agent-runtimes/agent-runtime-sign-in-reader.js";
import type { AgentRuntimeStrategy } from "../runtime-management/agent-runtimes/agent-runtime-strategy.js";
import type { AgentRuntimeKind } from "../runtime-management/agent-runtimes/agent-runtime-types.js";
import { usesLocalAccounts } from "../runtime-management/agent-runtimes/runtime-read-account.js";
import type { UsageLimitsReading } from "../runtime-management/agent-runtimes/usage-limits/usage-limits-reading.js";
import { getRuntimeAccounts, type RuntimeAccountEnvironment } from "../runtime-management/runtime-accounts/runtime-accounts.js";
import { failureText, runStep } from "./runtime-read-steps.js";
import type { AccountReading } from "./runtime-reading.js";

/**
 * One account's `AccountReading`, in the two steps every read of an account takes: its sign-in, with the identity it
 * reports recorded, then its limits.
 */
export type AccountReadSources = Readonly<{
  signInReader: Pick<AgentRuntimeSignInReader, "read" | "usesApiKey">;
  homeDirectory: string;
  signInMs: number;
  limitsMs: number;
}>;

type AccountSignIn = Readonly<{ accountId: string | null; identityId?: string }> & (
  | Readonly<{ signedOut: true }>
  | Readonly<{ signedOut: false; signIn?: "not checked" }>
);

type AccountLimitsReading = Pick<Extract<AccountReading, { signedOut: false }>, "limits" | "limitsNote">;

/** Null when the report is stale: the account was removed, or signed in again while it was read. */
export const readAccountSignIn = async (
  sources: AccountReadSources, kind: AgentRuntimeKind, account: RuntimeAccountEnvironment,
): Promise<AccountSignIn | null> => {
  // A runtime on an API key or on another node's sign-in has no account whose limits these are.
  const accountId = usesLocalAccounts(kind) && !sources.signInReader.usesApiKey(kind) ? account.accountId : null;
  const signIn = await runStep(sources.signInMs, (deadline) =>
    sources.signInReader.read(kind, { cwd: sources.homeDirectory, deadline, account }));
  if (signIn.ok && signIn.value.state === "signedOut") return { accountId, signedOut: true };
  let identityId: string | undefined;
  if (usesLocalAccounts(kind) && signIn.ok && signIn.value.state === "signedIn") {
    const recorded = getRuntimeAccounts().recordIdentity(account, signIn.value.identity);
    if (recorded.ignored) return null;
    identityId = recorded.identityId;
  }
  return {
    accountId,
    ...(identityId && { identityId }),
    signedOut: false,
    ...(!signIn.ok || signIn.value.state === "unknown" ? { signIn: "not checked" as const } : {}),
  };
};

export const readAccountLimits = async (
  sources: AccountReadSources, strategy: AgentRuntimeStrategy, executable: string, account: RuntimeAccountEnvironment,
): Promise<AccountLimitsReading> => {
  const kind = strategy.runtimeKind;
  const limits = await runStep(sources.limitsMs, async (deadline): Promise<UsageLimitsReading> =>
    sources.signInReader.usesApiKey(kind)
      ? { state: "not_reported" }
      : strategy.readUsageLimits(executable, sources.homeDirectory, { deadline, account }));
  if (!limits.ok) return { limits: failureText(`${agentRuntimeName(kind)} usage limits`, limits.error) };
  if (limits.value.state !== "read") return { limits: "not reported" };
  return { limits: limits.value.limits, ...(limits.value.note && { limitsNote: limits.value.note }) };
};
