import type { RuntimeUsageLimit } from "../runtime-management/agent-runtimes/usage-limits/usage-limits-reading.js";
import type {
  AccountName, AccountRuntimeEntry, AccountUsage, AutoByteusEntry, ExternalAgentRuntimeEntry, ExternalAgentRuntimeKindName,
  NodeRuntimesReading, UnknownText,
} from "./available-agent-runtimes-report.js";
import { toLimitViews } from "./runtime-read-steps.js";

/**
 * What a read finds, in the server's own model: a limit belongs to the account it was read for, what can run now to the
 * runtime (autobyteus-979). The answers are views of this model; no view is made from another.
 */

/** One account's limits as the vendor's reader gave them, or why there are none. */
export type AccountLimits = readonly RuntimeUsageLimit[] | "not reported" | UnknownText;

/** What was read for one account, or for a runtime that has none (`accountId` null). */
export type AccountReading = Readonly<{ accountId: string | null; identityId?: string }> & (
  | Readonly<{ signedOut: true }>
  | Readonly<{ signedOut: false; signIn?: "not checked"; limits: AccountLimits; limitsNote?: string }>
);

export type RuntimeReading = Readonly<{
  runtime: ExternalAgentRuntimeKindName;
  name: string;
  /** What the runtime can run now, on the account in use; a model blocked by that account's limits says so. */
  models: ExternalAgentRuntimeEntry["models"];
  /** The account in use. A runtime whose account in use is signed out can run nothing and is left out. */
  inUse: Extract<AccountReading, { signedOut: false }>;
}>;

export type NodeReading = Readonly<{
  checkedAt: string;
  entries: readonly (RuntimeReading | AutoByteusEntry)[];
  signedOutRuntimes: ReadonlySet<string>;
}>;

const toShownLimits = (limits: AccountLimits): ExternalAgentRuntimeEntry["limits"] =>
  typeof limits === "string" ? limits : toLimitViews(limits);

/** By runtime, what this node can run now: the limits of the account in use stand on the runtime's entry. */
export const toRuntimeEntry = ({ runtime, name, models, inUse }: RuntimeReading): ExternalAgentRuntimeEntry => ({
  runtime,
  name,
  ...(inUse.identityId && { accountIdentityId: inUse.identityId }),
  ...(inUse.signIn && { signIn: inUse.signIn }),
  limits: toShownLimits(inUse.limits),
  ...(inUse.limitsNote && { limitsNote: inUse.limitsNote }),
  models,
});

/** An account as `RuntimeAccounts` lists it. */
type ListedAccount = Readonly<{ id: string; email: string | null; organization: string | null }>;

export const toAccountName = ({ id, email, organization }: ListedAccount): AccountName => ({
  accountId: id, ...(email && { email }), ...(organization && { organization }),
});

const toAccountUsage = (account: ListedAccount, reading: AccountReading): AccountUsage => ({
  ...toAccountName(account),
  ...(reading.signedOut ? { signIn: "signed out" as const } : {
    ...(reading.signIn && { signIn: reading.signIn }),
    limits: toShownLimits(reading.limits),
    ...(reading.limitsNote && { limitsNote: reading.limitsNote }),
  }),
});

/**
 * By account, for a runtime that runs on one: the account in use and every other one in the page's order, each with its
 * own limits. `accounts` names them; each reading finds its name by the account it was read for.
 */
export const toAccountsEntry = (
  { runtime, name, models, inUse }: RuntimeReading & { inUse: { accountId: string } },
  others: readonly AccountReading[],
  accounts: readonly ListedAccount[],
): AccountRuntimeEntry => {
  const inUseName = accounts.find(({ id }) => id === inUse.accountId) ?? { id: inUse.accountId, email: null, organization: null };
  const otherAccounts = accounts.flatMap((account) => {
    const reading = others.find(({ accountId }) => accountId === account.id);
    return reading ? [toAccountUsage(account, reading)] : [];
  });
  return {
    runtime, name, models,
    accountInUse: toAccountUsage(inUseName, inUse),
    ...(otherAccounts.length ? { otherAccounts } : {}),
  };
};

export const toRuntimesReading = ({ checkedAt, entries, signedOutRuntimes }: NodeReading): NodeRuntimesReading => ({
  report: { checkedAt, agentRuntimes: entries.map((entry) => "inUse" in entry ? toRuntimeEntry(entry) : entry) },
  signedOutRuntimes,
});
