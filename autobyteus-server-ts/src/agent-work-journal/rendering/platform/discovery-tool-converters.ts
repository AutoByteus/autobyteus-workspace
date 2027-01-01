import { parseUserActionRequest } from "@autobyteus/agent-presentation-contracts";
import { REQUEST_USER_ACTION_TOOL_NAME } from "../../../agent-tools/user-action/request-user-action-tool-contract.js";
import { asText } from "../command-text.js";
import { actionLine, messageParts, parseObject, quoted, readLine, textItems, type PlatformToolConverter } from "./platform-line-parts.js";

/**
 * Small read and answer tools (contract §3): agent, node and runtime discovery, a runtime's account switch, memory
 * search, published artifacts and the Model Router's routing and switch answers.
 */

const listAvailableAgents: PlatformToolConverter = (_call, result) => readLine("List available agents", result);
const listPeerNodes: PlatformToolConverter = (_call, result) => readLine("List peer nodes", result);
const listRunningAgents: PlatformToolConverter = (_call, result) => readLine("List running agents", result);
const listAvailableAgentRuntimes: PlatformToolConverter = (_call, result) => readLine("List available agent runtimes", result);

/** `Switch agent runtime account: <runtime> to <email, or the account ID>` (autobyteus-979). */
const switchAgentRuntimeAccount: PlatformToolConverter = (call, result) => {
  const accountInUse = parseObject(result?.output ?? null)?.accountInUse as Record<string, unknown> | undefined;
  const account = asText(accountInUse?.email) ?? asText(call.args.account_id) ?? "(account not recorded)";
  return actionLine(`Switch agent runtime account: ${asText(call.args.runtime) ?? "(runtime not recorded)"} to ${account}`, result);
};

const searchMemory: PlatformToolConverter = (call, result) =>
  readLine(`Search memory ${quoted(asText(call.args.query) ?? "")}`, result);

const publishArtifacts: PlatformToolConverter = (call, result) => {
  const paths = Array.isArray(call.args.artifacts)
    ? call.args.artifacts.flatMap((item) => item && typeof item === "object" ? textItems([(item as Record<string, unknown>).path]) : [])
    : [];
  return actionLine(`Publish artifacts: ${paths.length ? paths.join(", ") : "(paths not recorded)"}`, result);
};

/** `Submit launch choices (<n> agents)`, one `<address>: <runtime> / <model>` line per choice. */
const submitLaunchChoices: PlatformToolConverter = (call, result) => {
  const choices = Array.isArray(call.args.choices)
    ? call.args.choices.filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
    : [];
  const lines = choices.map((choice) =>
    `${asText(choice.address) ?? "(address not recorded)"}: ${asText(choice.runtime) ?? "?"} / ${asText(choice.model) ?? "?"}`);
  return actionLine(`Submit launch choices (${choices.length} agent${choices.length === 1 ? "" : "s"})`, result,
    messageParts(lines.length ? lines.join("\n") : null));
};

/**
 * `Propose runtime and model (<n> agents)` (autobyteus-771): one `<agent>: <runtime> / <model>` line per
 * choice, its settings when not empty, and its reason.
 */
const proposeRuntimeAndModel: PlatformToolConverter = (call, result) => {
  const choices = Array.isArray(call.args.choices)
    ? call.args.choices.filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
    : [];
  const lines = choices.map((choice) => {
    const settings = choice.settings && typeof choice.settings === "object" && Object.keys(choice.settings).length
      ? ` ${JSON.stringify(choice.settings)}` : "";
    return `${asText(choice.agent) ?? "(agent not recorded)"}: ${asText(choice.runtime) ?? "?"} / ${asText(choice.model) ?? "?"}${settings}` + (asText(choice.reason) ? ` — ${asText(choice.reason)}` : "");
  });
  return actionLine(`Propose runtime and model (${choices.length} agent${choices.length === 1 ? "" : "s"})`, result,
    messageParts(lines.length ? lines.join("\n") : null));
};

/**
 * `Submit runtime switch: <runtime> / <model>`, with the reason (autobyteus-646 C-7). Like `submit_launch_choices`, kept
 * only to render calls a router run made before autobyteus-771 (AR-015); nothing makes these calls any more.
 */
const submitRuntimeSwitch: PlatformToolConverter = (call, result) =>
  actionLine(`Submit runtime switch: ${asText(call.args.runtime) ?? "?"} / ${asText(call.args.model) ?? "?"}`, result,
    messageParts(asText(call.args.reason) ?? null));

const targetName = (args: Record<string, unknown>, output?: string | null) => {
  if (output) {
    try { const name = asText(JSON.parse(output)?.name); if (name) return name; } catch { /* a plain refusal */ }
  }
  return asText(args.target_team_run_id) ?? asText(args.target_agent_run_id) ?? "(unknown)";
};

const askUser: PlatformToolConverter = (call, result) => {
  let request;
  try { request = parseUserActionRequest(call.args); }
  catch { return actionLine("Ask the user", result); }
  const summary = request.action === "other" ? request.action_name : request.action === "review"
    ? "review " + [...request.links ?? [], ...request.reference_files ?? []].join(", ") : request.questions.map(q => q.text).join(" ");
  return actionLine("Ask the user: " + summary, result);
};

const agentStatus: PlatformToolConverter = (call, result) => readLine("Get status of " + targetName(call.args, result?.output), result);
const agentRuntime: PlatformToolConverter = (call, result) => readLine("Get runtime and model of " + targetName(call.args, result?.output), result);
const changeRuntime: PlatformToolConverter = (call, result) => {
  const model = call.args.runtime_model as Record<string, unknown> | undefined;
  const show = (choice: Record<string, unknown>) => asText(choice.runtime) + " / " + asText(choice.model);
  const changes = model?.runtime ? [targetName(call.args, result?.output) + " to " + show(model)] : [];
  if (Array.isArray(model?.members)) {
    for (const member of model.members) if (member?.name) changes.push(member.name + " to " + show(member));
  }
  return actionLine("Change " + (changes.join(", ") || targetName(call.args)), result);
};

export const discoveryToolConverters: ReadonlyMap<string, PlatformToolConverter> = new Map([
  [REQUEST_USER_ACTION_TOOL_NAME, askUser],
  ["get_agent_status", agentStatus],
  ["get_agent_runtime_model", agentRuntime],
  ["update_agent_runtime_model", changeRuntime],
  ["list_available_agents", listAvailableAgents],
  ["list_peer_nodes", listPeerNodes],
  ["list_running_agents", listRunningAgents],
  ["list_available_agent_runtimes", listAvailableAgentRuntimes],
  ["switch_agent_runtime_account", switchAgentRuntimeAccount],
  ["search_memory", searchMemory],
  ["publish_artifacts", publishArtifacts],
  ["submit_launch_choices", submitLaunchChoices],
  ["submit_runtime_switch", submitRuntimeSwitch],
  ["propose_runtime_and_model", proposeRuntimeAndModel],
]);
