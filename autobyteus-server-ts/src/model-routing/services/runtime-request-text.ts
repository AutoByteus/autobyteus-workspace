import type { modelSettingsView } from "../../llm-management/services/model-config-schema-validation.js";
import { formatBlockTime } from "../../launch-preferences/launch-usability-check.js";
import type { RuntimeRequest, RuntimeRequestAgent } from "../domain/runtime-request.js";
import type { AgentLaunchHistoryEntry, ProposedBy, SwitchRecord } from "../domain/runtime-switch-types.js";
import type { TaskKindUse } from "./routing-statistics.js";

/** One model setting as the request lists it (the catalog's schema, `modelSettingsView`). */
export type ModelSettingView = ReturnType<typeof modelSettingsView>[number];

/** At most this many usable models are listed per runtime (a keyed AutoByteus provider can offer hundreds). */
const LISTED_MODELS_PER_RUNTIME = 40;

const SOURCE_LABEL = { agent_default: "agent default", team_default: "team default" } as const;
const PROPOSER: Readonly<Record<ProposedBy, string>> = { model_router: "you", agent_history: "history", node_fallback: "the node" };

const launchText = (launch: Readonly<{ runtimeKind: string; llmModelIdentifier: string; llmConfig?: Readonly<Record<string, unknown>> }>): string => {
  const settings = launch.llmConfig && Object.keys(launch.llmConfig).length ? ` ${JSON.stringify(launch.llmConfig)}` : "";
  return `${launch.runtimeKind} / ${launch.llmModelIdentifier}${settings}`;
};

/** An earlier switch: where it went, who chose, and for a person's switch what was proposed and whether it was taken. */
const switchLine = (record: SwitchRecord): string => {
  const to = record.to ? launchText(record.to) : "nothing usable";
  const chosen = record.chosenBy === null ? ""
    : record.chosenBy === "person"
      ? `, chosen by the person${record.proposedBy ? ` (${PROPOSER[record.proposedBy]} proposed it; ${record.accepted ? "the person took it" : "the person chose another"})` : ""}`
      : `, chosen by ${PROPOSER[record.chosenBy]}`;
  const reason = record.reason ? `: ${record.reason}` : "";
  return `  - ${record.at.slice(0, 16).replace("T", " ")} UTC: ${record.from.runtimeKind} / ${record.from.llmModelIdentifier} → ${to}${chosen}${reason} (${record.outcome})`;
};

const settingText = (setting: ModelSettingView): string => {
  const allowed = "values" in setting && setting.values ? setting.values.map((value) => JSON.stringify(value)).join(" | ")
    : [("minimum" in setting && setting.minimum !== undefined) ? `≥ ${setting.minimum}` : null,
      ("maximum" in setting && setting.maximum !== undefined) ? `≤ ${setting.maximum}` : null].filter(Boolean).join(", ") || setting.type;
  const fallback = "default" in setting && setting.default !== undefined ? `, default ${JSON.stringify(setting.default)}` : "";
  return `${setting.name}: ${allowed}${fallback}`;
};

const whyText = (agent: RuntimeRequestAgent): string => {
  if (agent.why.kind === "no_usable_default") {
    const skipped = agent.why.skipped.map((layer) =>
      `its ${SOURCE_LABEL[layer.layer]} ${layer.runtimeKind ?? "(no runtime)"} / ${layer.llmModelIdentifier ?? "(no model)"} cannot run now: ${layer.detail.replace(/\.$/, "")}`);
    return skipped.length ? `no usable default (${skipped.join("; ")})` : "no default";
  }
  const why = agent.why.data;
  const resets = why.resetAt ? `; it resets ${formatBlockTime(why.resetAt)}` : "; its reset time is not known";
  const blocked = why.blockedModels.filter((model) => model !== why.llmModelIdentifier);
  return `its usage limit was reached on ${why.runtimeKind} / ${why.llmModelIdentifier}${resets}${blocked.length ? ` (also blocked: ${blocked.join(", ")})` : ""}`;
};

/** What the router is told about one agent's past: its launches of the last 30 days and its earlier switches. */
export type AgentPast = Readonly<{ history: readonly AgentLaunchHistoryEntry[]; earlierSwitches: readonly SwitchRecord[] }>;

const agentLines = (agent: RuntimeRequestAgent, past: AgentPast): string[] => {
  const profile = [agent.role, agent.description].filter(Boolean).join(": ");
  return [
    `- ${agent.address} — ${agent.name}${profile ? `: ${profile}` : ""}`,
    `  Why it needs a launch: ${whyText(agent)}.${agent.mustStayOn ? ` It must stay on ${agent.mustStayOn}.` : ""}`,
    past.history.length
      ? `  Its launches in the last 30 days: ${past.history.map((entry) => `${entry.runtimeKind} / ${entry.llmModelIdentifier} (${entry.runs} run${entry.runs === 1 ? "" : "s"}, last ${entry.lastUsedAt.slice(0, 10)})`).join("; ")}.`
      : "  It has no launches in the last 30 days.",
    ...(past.earlierSwitches.length ? ["  Its earlier switches (most recent first):", ...past.earlierSwitches.map(switchLine)] : []),
  ];
};

/**
 * The one wording of a runtime request (contract § 6): its ID and how to answer, the Task and target of a delegation,
 * each agent with why it needs a launch, its recent launches and earlier switches, the members already set, and the
 * runtimes and models usable now with each model's settings and allowed values. No knowledge section (DEC-011).
 */
export const buildRuntimeRequestText = (input: Readonly<{
  requestId: string;
  request: RuntimeRequest;
  taskKinds: readonly TaskKindUse[];
  pastOf(agentDefinitionId: string): AgentPast;
  /** The settings of one usable model; an empty list for a model without settings. */
  settingsOf(runtimeKind: string, llmModelIdentifier: string): readonly ModelSettingView[];
}>): string => {
  const { requestId, request } = input;
  const delegation = request.delegation;
  const task = delegation?.work.task;
  const lines = [
    `Runtime request ${requestId}. ${request.agents.length === 1 ? "An agent needs" : "These agents need"} a launch: a runtime, a model and its settings. Choose from "Usable now" below and answer with propose_runtime_and_model (requestId "${requestId}"), one choice per agent listed, each with its settings ({} when the model has none), a short task kind and a one-sentence reason.`,
    "",
    ...(delegation && task ? [
      `Task${task.taskKey ? ` ${task.taskKey}` : ""}: "${task.title}"`,
      delegation.work.text,
      "",
      `Target: ${delegation.target.name} (${delegation.target.kind === "agent_team" ? "agent team" : "agent"})${delegation.target.description ? `: ${delegation.target.description}` : ""}`,
    ] : []),
    "Agents:",
    ...request.agents.flatMap((agent) => agentLines(agent, input.pastOf(agent.agentDefinitionId))),
    ...(request.covered.length ? [
      `Already set: ${request.covered.map((agent) => `${agent.address} → ${agent.runtimeKind} / ${agent.llmModelIdentifier} (${SOURCE_LABEL[agent.source]})`).join("; ")}`,
    ] : []),
    ...(delegation ? [request.delegatingLaunch
      ? `Delegated from a run on ${request.delegatingLaunch.runtimeKind} / ${request.delegatingLaunch.llmModelIdentifier}.`
      : "Delegated from another node: there is no delegating run's launch to fall back on here."] : []),
    input.taskKinds.length
      ? `Task kinds used here so far (reuse one when it fits): ${input.taskKinds.map((kind) => `${kind.taskKind} (${kind.count})`).join(", ")}.`
      : "No task kinds are used here yet: choose short ones (a few words).",
    "",
    "Usable now (runtime: model [settings]):",
    ...request.usable.flatMap((runtime) => [
      `- ${runtime.runtimeKind}:`,
      ...runtime.models.slice(0, LISTED_MODELS_PER_RUNTIME).map((model) => {
        const settings = input.settingsOf(runtime.runtimeKind, model);
        return `  - ${model}${settings.length ? ` [${settings.map(settingText).join("; ")}]` : " [no settings: {}]"}`;
      }),
      ...(runtime.models.length > LISTED_MODELS_PER_RUNTIME ? [`  - and ${runtime.models.length - LISTED_MODELS_PER_RUNTIME} more`] : []),
    ]),
  ];
  return lines.join("\n");
};
