import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import {
  findAvailableAgentRuntimesService,
  type AvailableAgentRuntimesService,
} from "../../available-agent-runtimes/available-agent-runtimes-service.js";
import type { AvailableAgentRuntimesReport } from "../../available-agent-runtimes/available-agent-runtimes-report.js";

export const LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME = "list_available_agent_runtimes";

/** The same wording on every runtime (local tool and Agent Tools MCP). */
export const LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_DESCRIPTION =
  "List the agent runtimes available on this node now (Codex, Claude, Antigravity, Grok, and AutoByteus with each API provider that has a key), each with its models and its live usage limits: name, remaining percent and reset time (each when known). A model that cannot run now has blocked: {by, until}, until only when the reset time is known. \"unknown: <reason>\" means a value could not be read; \"not reported\" means the runtime or provider does not report it. Reading spends no tokens. Omit runtime for the full list. Pass one runtime ID for its usage, model IDs and settings (allowed values and defaults) before choosing runtime_model in delegate_task.";

export const LIST_AVAILABLE_AGENT_RUNTIMES_UNAVAILABLE = `${LIST_AVAILABLE_AGENT_RUNTIMES_TOOL_NAME} is not available on this server.`;

export const buildListAvailableAgentRuntimesParameterSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "runtime", type: ParameterType.STRING, required: false, description: "One runtime ID from this list, e.g. codex_app_server." }),
]);

/** The node's report through its bound service; null where the server does not compose it. */
export const listAvailableAgentRuntimes = async (
  service: AvailableAgentRuntimesService | null = findAvailableAgentRuntimesService(),
  runtime?: unknown,
): Promise<AvailableAgentRuntimesReport | string | null> => {
  if (!service) return null;
  if (runtime === undefined) return service.read();
  const kind = typeof runtime === "string" ? runtime.trim() : "";
  const reading = await service.readOne(kind);
  if (!reading) return `Unknown runtime. Known runtimes: ${service.knownRuntimes().join(", ")}.`;
  if (reading.signedOutRuntimes.has(kind)) return `${kind} is signed out. Sign in and try again.`;
  if (!reading.report.agentRuntimes.length) return `${kind} is not available on this node.`;
  return reading.report;
};
