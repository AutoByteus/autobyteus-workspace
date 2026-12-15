import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import { findModelRouting, type ModelRouting } from "../../model-routing/services/model-routing-binding.js";
import type { SubmittedRouterChoice } from "../../model-routing/services/model-routing-sessions.js";

export const PROPOSE_RUNTIME_AND_MODEL_TOOL_NAME = "propose_runtime_and_model";

/** The same wording on every runtime (local tool and Agent Tools MCP). */
export const PROPOSE_RUNTIME_AND_MODEL_TOOL_DESCRIPTION =
  "Answer a runtime request: for every agent the request lists, the runtime, the model and the model's settings it should run on, a short task kind (a few words, such as \"implementation\") and a one-sentence reason. Choose a model without blocked or exhausted from list_available_agent_runtimes. The full list omits settings. First call list_available_agent_runtimes with runtime set to each chosen runtime ID. Use {} only if the focused report shows no settings for the model, otherwise choose allowed values. A choice that is not accepted is answered with what to correct; answer again for the same requestId.";

export const PROPOSE_RUNTIME_AND_MODEL_UNAVAILABLE = `${PROPOSE_RUNTIME_AND_MODEL_TOOL_NAME} is not available on this server.`;
export const PROPOSE_RUNTIME_AND_MODEL_NOT_ROUTER = "Only this node's Model Router agent can answer a runtime request; nothing was changed.";

export const buildProposeRuntimeAndModelParameterSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "requestId", type: ParameterType.STRING, required: true, description: "The ID of the runtime request being answered (\"rq_…\")." }),
  new ParameterDefinition({
    name: "choices", type: ParameterType.ARRAY, required: true,
    description: "One choice per agent the request lists.",
    arrayItemSchema: new ParameterSchema([
      new ParameterDefinition({ name: "agent", type: ParameterType.STRING, required: true, description: "The agent as the request lists it (its address)." }),
      new ParameterDefinition({ name: "runtime", type: ParameterType.STRING, required: true, description: "The runtime ID (for example codex_app_server)." }),
      new ParameterDefinition({ name: "model", type: ParameterType.STRING, required: true, description: "The model ID on that runtime." }),
      new ParameterDefinition({ name: "settings", type: ParameterType.OBJECT, required: true, description: "The model's settings, such as {\"reasoning_effort\": \"high\"}; {} only if the focused runtime report shows none." }),
      new ParameterDefinition({ name: "taskKind", type: ParameterType.STRING, required: true, description: "A short label of the kind of work (1-40 characters)." }),
      new ParameterDefinition({ name: "reason", type: ParameterType.STRING, required: true, description: "One sentence: why this runtime, model and settings." }),
    ]),
  }),
]);

/** The tool's answer: accepted, or the reasons to correct (`isError`). */
export type ProposeRuntimeAndModelResult = Readonly<{ text: string; isError: boolean }>;

/**
 * `propose_runtime_and_model` (contract § 6): only the node's Model Router agent's run may answer; the sessions check
 * and settle. Runtime-neutral: the local tool and the MCP adapter call this with the calling run's ID.
 */
export const proposeRuntimeAndModel = async (
  senderRunId: string | null,
  rawArguments: unknown,
  routing: ModelRouting | null = findModelRouting(),
): Promise<ProposeRuntimeAndModelResult> => {
  if (!routing) return { text: PROPOSE_RUNTIME_AND_MODEL_UNAVAILABLE, isError: true };
  const routerRunId = await routing.agent.storedRunId();
  if (!senderRunId || senderRunId !== routerRunId) return { text: PROPOSE_RUNTIME_AND_MODEL_NOT_ROUTER, isError: true };
  const args = (rawArguments ?? {}) as { requestId?: unknown; choices?: unknown };
  const requestId = typeof args.requestId === "string" ? args.requestId.trim() : "";
  if (!requestId) return { text: "requestId is required; nothing was changed.", isError: true };
  if (!Array.isArray(args.choices)) return { text: "choices must be a list with one choice per agent; nothing was changed.", isError: true };
  const result = await routing.sessions.submit(requestId, args.choices as SubmittedRouterChoice[]);
  return { text: result.message, isError: !result.accepted };
};
