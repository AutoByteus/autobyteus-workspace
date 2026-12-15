import { formatBlockTime } from "../../launch-preferences/launch-usability-check.js";
import type { RuntimeRequest, RuntimeRequestAgent } from "../domain/runtime-request.js";

const SOURCE_LABEL = { agent_default: "agent default", team_default: "team default" } as const;
const whyText = (agent: RuntimeRequestAgent): string => {
  if (agent.why.kind === "no_usable_default") {
    const skipped = agent.why.skipped.map((layer) =>
      `its ${SOURCE_LABEL[layer.layer]} ${layer.runtimeKind ?? "(no runtime)"} / ${layer.llmModelIdentifier ?? "(no model)"} cannot run now: ${layer.detail.replace(/\.$/, "")}`);
    return skipped.length ? `no usable default (${skipped.join("; ")})` : "no default";
  }
  const why = agent.why.data;
  const resets = why.resetAt ? `; it resets ${formatBlockTime(why.resetAt)}` : "; its reset time is not known";
  return `its usage limit was reached on ${why.runtimeKind} / ${why.llmModelIdentifier}${resets}`;
};

const agentLines = (agent: RuntimeRequestAgent): string[] => {
  const profile = [agent.role, agent.description].filter(Boolean).join(": ");
  return [
    `- ${agent.address} — ${agent.name}${profile ? `: ${profile}` : ""}`,
    `  Why it needs a launch: ${whyText(agent)}.${agent.mustStayOn ? ` It must stay on ${agent.mustStayOn}.` : ""}`,
  ];
};

/** Only the need (DEC-032). Availability and settings come from the router's own tool calls. */
export const buildRuntimeRequestText = (input: Readonly<{
  requestId: string;
  request: Pick<RuntimeRequest, "agents" | "covered" | "delegation">;
  remainingMs: number;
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
    [
      `Runtime request ${requestId}. ${request.agents.length === 1 ? "An agent needs" : "These agents need"} a launch: a runtime, a model and its settings.`,
      "Use your answer-runtime-request skill.",
      "First read your saved routing knowledge as instructed.",
      "If the file is missing, empty or has no lesson for a listed agent or this kind of work, you must call search_memory next and read the matching journal lines.",
      "Then you must write what you learned (or that nothing was found) to your saved knowledge with your file tool before calling list_available_agent_runtimes.",
      "Then call list_available_agent_runtimes for this node without arguments. The full list omits settings.",
      "For each runtime you choose, you must call list_available_agent_runtimes with runtime set to its ID before giving settings.",
      "Use {} only if the focused report shows no settings for the model. Otherwise choose from the allowed values.",
      `Answer with propose_runtime_and_model (requestId "${requestId}"), one choice per agent listed, each with its settings, a short task kind and a one-sentence reason.`,
      `Do not study after answering. Answer within ${duration}.`,
    ].join(" "),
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
  ];
  return lines.join("\n");
};
