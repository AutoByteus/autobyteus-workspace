import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import type { AccountName } from "../../available-agent-runtimes/available-agent-runtimes-report.js";
import { toAccountName } from "../../available-agent-runtimes/runtime-reading.js";
import {
  AgentRuntimeError, findAgentRuntimeStatusService,
  type AgentRuntimeErrorCode, type AgentRuntimeStatusService,
} from "../../runtime-management/agent-runtimes/agent-runtime-status-service.js";
import type { AgentRuntimeKind } from "../../runtime-management/agent-runtimes/agent-runtime-types.js";
import { RuntimeAccountError, type AccountRefusal } from "../../runtime-management/runtime-accounts/runtime-account-types.js";

export const SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME = "switch_agent_runtime_account";

/** The same wording on every runtime (local tool and Agent Tools MCP); only agents that list the tool read it. */
export const SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_DESCRIPTION =
  "Change which account an agent runtime on this node uses. Use it only when the user asked for this switch or agreed to it. With this tool, list_available_agent_runtimes shows each runtime's accounts on this node: accountInUse, the one it uses now, and otherAccounts, each with its own limits. Take account_id from otherAccounts. The runtime's agents are stopped; those that were working, or had stopped at the usage limit, continue by themselves on the new account. agentsFailedToStop counts agents that could not be stopped and still use the previous account. If you run on this runtime yourself, you stay on the previous account until your turn ends. Do everything you still have to do in this turn: when it ends you are stopped, and only the next message starts you again, on the new account. If your turn takes longer than one minute, you are stopped and then continue by yourself on the new account.";

export const SWITCH_AGENT_RUNTIME_ACCOUNT_UNAVAILABLE = `${SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME} is not available on this server.`;

/** An error that is no refusal: the account may or may not have been changed. */
export const SWITCH_AGENT_RUNTIME_ACCOUNT_FAILED =
  "The switch failed. Call list_available_agent_runtimes to see which account is in use.";

export const buildSwitchAgentRuntimeAccountParameterSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "runtime", type: ParameterType.STRING, required: true, description: "A runtime ID from list_available_agent_runtimes, e.g. claude_agent_sdk." }),
  new ParameterDefinition({ name: "account_id", type: ParameterType.STRING, required: true, description: "The accountId of the account to use, from that runtime's otherAccounts." }),
]);

export type SwitchedAgentRuntimeAccount = Readonly<{
  runtime: string;
  accountInUse: AccountName;
  /** Agents that could not be stopped; the asking agent, stopped later, is not counted. */
  agentsFailedToStop: number;
}>;

const ACCOUNT_REFUSALS: Readonly<Record<AccountRefusal, string>> = {
  ACCOUNTS_UNREADABLE: "This node can't read the accounts of this runtime. The user can check them in Settings → Agent Runtimes.",
  ACCOUNT_NOT_FOUND: "This runtime has no such account. Take account_id from otherAccounts in list_available_agent_runtimes.",
  ACCOUNT_NOT_SIGNED_IN: "This account is signed out. The user can sign in again in Settings → Agent Runtimes.",
  ACCOUNT_SIGN_IN_UNREADABLE: "This account's sign-in could not be checked. Try again.",
  // A removal's refusals: a switch raises none of them.
  ACCOUNT_IS_DEFAULT: "The Default account can't be removed.",
  ACCOUNT_IS_ACTIVE: "This account is in use.",
  ACCOUNT_AGENTS_NOT_STOPPED: "Some agents on this account could not be stopped.",
};

const RUNTIME_REFUSALS: Readonly<Partial<Record<AgentRuntimeErrorCode, string>>> = {
  AGENT_RUNTIME_UNKNOWN: "Unknown runtime. Take runtime from list_available_agent_runtimes.",
  AGENT_RUNTIME_NOT_INSTALLED: "This runtime is not installed on this node.",
  AGENT_RUNTIME_BUSY: "Another change of this runtime is in progress: an update, a sign-in or another switch. Try again when it has ended.",
};

/** A refusal in words the agent can pass on; `null` for any other error. */
const refusalOf = (error: unknown): string | null => {
  if (error instanceof RuntimeAccountError) return ACCOUNT_REFUSALS[error.code];
  return error instanceof AgentRuntimeError ? RUNTIME_REFUSALS[error.code] ?? null : null;
};

const textOf = (value: unknown): string => typeof value === "string" ? value.trim() : "";

/** The page's switch, on an agent's call. A string is the text the agent reads as the error. */
export const switchAgentRuntimeAccount = async (
  args: Readonly<Record<string, unknown>>,
  /** The run whose agent asks, which is stopped last; absent for an agent whose runtime has no accounts. */
  askedBy?: string,
  service: Pick<AgentRuntimeStatusService, "useAccount"> | null = findAgentRuntimeStatusService(),
): Promise<SwitchedAgentRuntimeAccount | string> => {
  if (!service) return SWITCH_AGENT_RUNTIME_ACCOUNT_UNAVAILABLE;
  const runtime = textOf(args.runtime);
  const accountId = textOf(args.account_id);
  if (!runtime || !accountId) return "runtime and account_id are both required. Nothing was changed.";
  try {
    const { accountInUse, agentsNotStopped } = await service.useAccount(runtime as AgentRuntimeKind, accountId, askedBy);
    return { runtime, accountInUse: toAccountName(accountInUse), agentsFailedToStop: agentsNotStopped };
  } catch (error) {
    const refusal = refusalOf(error);
    if (refusal) return `${refusal} Nothing was changed.`;
    console.warn("RUNTIME_ACCOUNT_SWITCH_FAILED", { runtime, reason: error instanceof Error ? error.message : String(error) });
    return SWITCH_AGENT_RUNTIME_ACCOUNT_FAILED;
  }
};
