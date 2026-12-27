import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import {
  findAvailableAgentRuntimesService,
  type AvailableAgentRuntimesService,
} from "../../available-agent-runtimes/available-agent-runtimes-service.js";
import type { AccountsReport, AvailableAgentRuntimesReport } from "../../available-agent-runtimes/available-agent-runtimes-report.js";
import type { PeerDiscoveryChannel } from "../../agent-collaboration/execution/remote/peer-discovery-channel.js";
import { SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME } from "./switch-agent-runtime-account-contract.js";

export const LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME = "list_available_agent_runtimes";

/** The same wording on every runtime (local tool and Agent Tools MCP). */
export const LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_DESCRIPTION =
  "List the agent runtimes available on this node now (Codex, Claude, Antigravity, Grok, and AutoByteus with each API provider that has a key), each with its models and its live usage limits: name, remaining percent and reset time (each when known). A model with blocked: {by, until} is blocked by a reported limit (until only when known). Only blocked models are unavailable because of usage limits. \"unknown: <reason>\" means a value could not be read; \"not reported\" means the runtime or provider does not report it. Reading spends no tokens. Omit runtime for the full list. The full list omits settings. Pass one runtime ID for its usage, model IDs and settings (allowed values and defaults) before choosing runtime_model in delegate_task. Pass node (a name from list_peer_nodes) for what that node can run now, before delegate_task with node and runtime_model.";

export const LIST_AVAILABLE_AGENT_RUNTIMES_UNAVAILABLE = `${LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME} is not available on this server.`;

export const buildListAvailableAgentRuntimesParameterSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "runtime", type: ParameterType.STRING, required: false, description: "One runtime ID from this list, e.g. codex_app_server." }),
  new ParameterDefinition({ name: "node", type: ParameterType.STRING, required: false, description: "Optional: a peer node's name from list_peer_nodes; omit for this node." }),
]);

/** Who is told the runtimes' accounts (autobyteus-979 DEC-004): an agent that also has the tool that switches them. */
export const canSwitchAccounts = (toolNames: Iterable<string>): boolean =>
  [...toolNames].includes(SWITCH_AGENT_RUNTIME_ACCOUNT_TOOL_NAME);

const toRuntimeKind = (runtime: unknown): string => typeof runtime === "string" ? runtime.trim() : "";

/** The one runtime's report, or the words for why there is none. */
const focusedAnswer = <Report extends Readonly<{ agentRuntimes: readonly unknown[] }>>(
  service: AvailableAgentRuntimesService,
  kind: string,
  reading: Readonly<{ report: Report; signedOutRuntimes: ReadonlySet<string> }> | null,
): Report | string => {
  if (!reading) return `Unknown runtime. Known runtimes: ${service.knownRuntimes().join(", ")}.`;
  if (reading.signedOutRuntimes.has(kind)) return `${kind} is signed out. Sign in and try again.`;
  if (!reading.report.agentRuntimes.length) return `${kind} is not available on this node.`;
  return reading.report;
};

/** The node's report through its bound service; null where the server does not compose it. */
export const listAvailableAgentRuntimes = async (
  service: AvailableAgentRuntimesService | null = findAvailableAgentRuntimesService(),
  runtime?: unknown,
): Promise<AvailableAgentRuntimesReport | string | null> => {
  if (!service) return null;
  if (runtime === undefined) return service.read();
  const kind = toRuntimeKind(runtime);
  return focusedAnswer(service, kind, await service.readOne(kind));
};

/** The same answer by account. */
const listAgentRuntimeAccounts = async (runtime: unknown): Promise<AccountsReport | string | null> => {
  const service = findAvailableAgentRuntimesService();
  if (!service) return null;
  if (runtime === undefined) return (await service.readAccounts())?.report ?? null;
  const kind = toRuntimeKind(runtime);
  return focusedAnswer(service, kind, await service.readAccounts(kind));
};

/**
 * The tool's answer (autobyteus-771 DEC-017): with `node`, that peer's report through this host's discovery (its words
 * when it refuses; a host without remote collaboration passes `REMOTE_COLLABORATION_OFF_DISCOVERY`); without, this node's,
 * by account for an agent whose tools include the switch. A string is the text the agent reads as the error; null, not
 * composed here.
 */
export const listAvailableAgentRuntimesFor = async (
  args: Readonly<Record<string, unknown>>,
  discovery: PeerDiscoveryChannel,
  /** The calling agent's tools. */
  toolNames: Iterable<string>,
): Promise<AvailableAgentRuntimesReport | AccountsReport | string | null> => {
  if (args.node === undefined || args.node === null) {
    return canSwitchAccounts(toolNames) ? listAgentRuntimeAccounts(args.runtime) : listAvailableAgentRuntimes(undefined, args.runtime);
  }
  const node = typeof args.node === "string" ? args.node.trim() : "";
  if (!node) return "node must be a peer node's name from list_peer_nodes.";
  if (args.runtime !== undefined && typeof args.runtime !== "string") return "runtime must be one runtime ID.";
  const runtime = typeof args.runtime === "string" ? args.runtime.trim() : undefined;
  const answer = await discovery.listAvailableAgentRuntimes(node, runtime);
  return "accepted" in answer ? answer.message : answer;
};
