import { z } from "zod";

export const USER_ACTIONS = ["answer_questions", "review_files", "other"] as const;
const text = z.string().trim().min(1, "Give non-empty text.");

// Models sometimes write a list as JSON text. Leave malformed values to the field's own error.
const list = (value: unknown) => {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value) as unknown; } catch { return value; }
};
const empty = (value: unknown) =>
  (typeof value === "string" && !value.trim()) || (Array.isArray(value) && !value.length);

const question = z.strictObject({
  text,
  choices: z.preprocess(value => {
    const choices = list(value);
    return empty(choices) ? undefined : choices;
  }, z.array(text).min(2, "Give at least two choices, or none.")
    .refine(items => new Set(items).size === items.length, "Give different choices.").optional()),
  multiple: z.boolean().optional(),
  optional: z.boolean().optional(),
}).refine(q => q.multiple === undefined || !!q.choices,
  { path: ["multiple"], message: "Give multiple only with choices." })
  .transform(({ choices, ...rest }) => choices ? { ...rest, choices } : rest as typeof rest & { choices?: string[] });

const request = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal(USER_ACTIONS[0]),
    questions: z.array(question).min(1).max(10),
  }),
  z.strictObject({
    action: z.literal(USER_ACTIONS[1]),
    reference_files: z.array(text.regex(/^(?:\/(?!\/)|[A-Za-z]:[\\/])/, "Give an absolute local file path.")).min(1),
  }),
  z.strictObject({
    action: z.literal(USER_ACTIONS[2]),
    action_name: text.refine(name => [...name].length <= 60, "Use at most 60 characters."),
    computer_id: text.optional(),
  }),
]);

export type UserActionRequest = z.infer<typeof request>;
export type UserActionQuestion = z.infer<typeof question>;

/** The tool, its stored open request and the chat all read the same arguments. */
export function parseUserActionRequest(raw: unknown): UserActionRequest {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Give an object with an action.");
  const args = { ...raw } as Record<string, unknown>;
  for (const key of ["questions", "reference_files"]) {
    if (key in args) args[key] = list(args[key]);
  }
  for (const key of ["questions", "reference_files", "action_name", "computer_id"]) {
    if (empty(args[key])) delete args[key];
  }
  const parsed = request.safeParse(args);
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0]!;
  const field = issue.path.map((part, i) => typeof part === "number" ? `[${part}]` : (i ? "." : "") + String(part)).join("");
  if (field === "action") throw new Error(`action must be one of: ${USER_ACTIONS.join(", ")}.`);
  throw new Error(field ? `${field}: ${issue.message}` : issue.message);
}
