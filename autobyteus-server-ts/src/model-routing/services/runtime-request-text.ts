import type { modelSettingsView } from "../../llm-management/services/model-config-schema-validation.js";
import { formatBlockTime } from "../../launch-preferences/launch-usability-check.js";
import type { RuntimeRequest, RuntimeRequestAgent } from "../domain/runtime-request.js";

/** One model setting as the request lists it (the catalog's schema, `modelSettingsView`). */
export type ModelSettingView = ReturnType<typeof modelSettingsView>[number];

const SOURCE_LABEL = { agent_default: "agent default", team_default: "team default" } as const;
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

const agentLines = (agent: RuntimeRequestAgent): string[] => {
  const profile = [agent.role, agent.description].filter(Boolean).join(": ");
  return [
    `- ${agent.address} — ${agent.name}${profile ? `: ${profile}` : ""}`,
    `  Why it needs a launch: ${whyText(agent)}.${agent.mustStayOn ? ` It must stay on ${agent.mustStayOn}.` : ""}`,
  ];
};

/**
 * The one wording of a runtime request (contract § 6): its ID and how to answer, the Task and target of a delegation,
 * each agent with why it needs a launch, the members already set, and the
 * runtimes and models usable now with each model's settings and allowed values. No knowledge section (DEC-011).
 */
export const buildRuntimeRequestText = (input: Readonly<{
  requestId: string;
  request: RuntimeRequest;
  remainingMs: number;
  /** The settings of one usable model; an empty list for a model without settings. */
  settingsOf(runtimeKind: string, llmModelIdentifier: string): readonly ModelSettingView[];
}>): string => {
  const { requestId, request } = input;
  const delegation = request.delegation;
  const task = delegation?.work.task;
  // State the time left at dispatch, not the original limit before queueing.
  const seconds = Math.max(1, Math.floor(input.remainingMs / 1000));
  const minutes = Math.floor(seconds / 60);
  const duration = [minutes ? `${minutes} minute${minutes === 1 ? "" : "s"}` : "",
    seconds % 60 ? `${seconds % 60} second${seconds % 60 === 1 ? "" : "s"}` : ""].filter(Boolean).join(" ");
  const lines = [
    `Runtime request ${requestId}. ${request.agents.length === 1 ? "An agent needs" : "These agents need"} a launch: a runtime, a model and its settings. First read your saved routing knowledge as instructed. Then choose from "Usable now" below and answer with propose_runtime_and_model (requestId "${requestId}"), one choice per agent listed, each with its settings ({} when the model has none), a short task kind and a one-sentence reason. Answer within ${duration}.`,
    "",
    ...(delegation && task ? [
      `Task${task.taskKey ? ` ${task.taskKey}` : ""}: "${task.title}"`,
      delegation.work.text,
      "",
      `Target: ${delegation.target.name} (${delegation.target.kind === "agent_team" ? "agent team" : "agent"})${delegation.target.description ? `: ${delegation.target.description}` : ""}`,
    ] : []),
    "Agents:",
    ...request.agents.flatMap(agentLines),
    ...(request.covered.length ? [
      `Already set: ${request.covered.map((agent) => `${agent.address} → ${agent.runtimeKind} / ${agent.llmModelIdentifier} (${SOURCE_LABEL[agent.source]})`).join("; ")}`,
    ] : []),
    ...(delegation ? [request.delegatingLaunch
      ? `Delegated from a run on ${request.delegatingLaunch.runtimeKind} / ${request.delegatingLaunch.llmModelIdentifier}.`
      : "Delegated from another node: there is no delegating run's launch to fall back on here."] : []),
    "",
    "Usable now (runtime: model [settings]):",
    ...request.usable.flatMap((runtime) => [
      `- ${runtime.runtimeKind}:`,
      ...runtime.models.map((model) => {
        const settings = input.settingsOf(runtime.runtimeKind, model);
        return `  - ${model}${settings.length ? ` [${settings.map(settingText).join("; ")}]` : " [no settings: {}]"}`;
      }),
    ]),
  ];
  return lines.join("\n");
};
