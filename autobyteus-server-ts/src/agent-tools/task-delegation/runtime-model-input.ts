import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import { z } from "zod";
import { RuntimeChoiceError, type RuntimeChoice } from "../../agent-collaboration/runtime-choice/runtime-choice.js";

const launchFields = (required: boolean) => [
  new ParameterDefinition({ name: "runtime", type: ParameterType.STRING, description: "Runtime ID on the node the run starts on.", required }),
  new ParameterDefinition({ name: "model", type: ParameterType.STRING, description: "Exact model ID offered by that runtime.", required }),
  new ParameterDefinition({ name: "settings", type: ParameterType.OBJECT, description: "Model settings by name. Omit for model defaults.", required: false }),
];

export const runtimeModel = (required: boolean) => new ParameterDefinition({
  name: "runtime_model",
  type: ParameterType.OBJECT,
  required,
  description: required ? "Runtime and model to use next. Named members override a whole-team choice." : "Launch a new delegated run on runtime + model, optionally with settings (with node, on that node). For a team, named members take precedence over a whole-team choice; omit both to keep normal selection.",
  objectSchema: new ParameterSchema([
    ...launchFields(false),
    new ParameterDefinition({
      name: "members",
      type: ParameterType.ARRAY,
      required: false,
      description: "Individual team member choices, with or without a whole-team choice.",
      arrayItemSchema: new ParameterSchema([
        new ParameterDefinition({ name: "name", type: ParameterType.STRING, description: "Member name from list_available_agents({team}).", required: true }),
        ...launchFields(true),
      ]),
    }),
  ]),
});

const requiredText = z.string().trim().min(1);
// Keep every supplied key for the strict check. A parsed Zod record silently drops "__proto__".
const settings = z.custom<Record<string, unknown>>(value =>
  value !== null && typeof value === "object" && !Array.isArray(value),
  "Give a settings object with the model's setting names.",
).refine(value => !Object.hasOwn(value, "__proto__"), "__proto__ is not a model setting.").optional();
const RuntimeModelSchema = z.strictObject({
  runtime: requiredText.optional(), model: requiredText.optional(), settings,
  members: z.array(z.strictObject({ name: requiredText, runtime: requiredText, model: requiredText, settings })).min(1).optional(),
}).superRefine(({ runtime, model, settings, members }, ctx) => {
  if (!!runtime !== !!model) ctx.addIssue({ code: "custom", message: "runtime and model go together: give both or neither." });
  if (settings && !model) ctx.addIssue({ code: "custom", message: "settings need a runtime and a model." });
  if (!runtime && !members) ctx.addIssue({ code: "custom", message: "Give runtime and model, members, or both." });
});

/** Keep a member identifiable even when its model, settings or another field failed to parse. */
const choiceIssue = (raw: unknown, issue: z.core.$ZodIssue): string => {
  const [field, index, ...rest] = issue.path;
  if (field === "members" && typeof index === "number" && raw && typeof raw === "object"
      && "members" in raw && Array.isArray(raw.members)) {
    const name = raw.members[index]?.name;
    const label = typeof name === "string" && name.trim() ? name.trim() : index;
    return [`runtime_model.members[${label}]`, ...rest].join(".") + ": " + issue.message;
  }
  return ["runtime_model", ...issue.path].join(".") + ": " + issue.message;
};

export const parseRuntimeModel = (raw: unknown): Omit<RuntimeChoice, "chooser"> => {
  const parsed = RuntimeModelSchema.safeParse(raw);
  if (!parsed.success) throw new RuntimeChoiceError(parsed.error.issues.map(issue => choiceIssue(raw, issue)));
  const { runtime, model, settings, members } = parsed.data;
  return {
    whole: runtime && model ? { runtime, model, ...(settings ? { settings } : {}) } : null,
    members: (members ?? []).map(({ name, ...request }) => ({ name, request })),
  };
};
