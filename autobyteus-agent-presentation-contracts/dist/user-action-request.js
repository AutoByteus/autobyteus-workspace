import { z } from "zod";
export const USER_ACTIONS = ["answer_questions", "review", "other"];
const text = z.string().trim().min(1, "Give non-empty text.");
// Models sometimes write a list as JSON text. Leave malformed values to the field's own error.
const list = (value) => {
    if (typeof value !== "string")
        return value;
    try {
        return JSON.parse(value);
    }
    catch {
        return value;
    }
};
const empty = (value) => (typeof value === "string" && !value.trim()) || (Array.isArray(value) && !value.length);
const optionalText = z.preprocess(value => empty(value) ? undefined : value, text.optional());
const description = z.preprocess(value => empty(value) ? undefined : value, text.refine(value => [...value].length <= 300, "Use at most 300 characters.").optional());
const addressError = "Give an address that starts with http:// or https://.";
const webAddress = z.string({ error: addressError }).trim().refine(value => /^https?:\/\/[^/\s]/i.test(value) && URL.canParse(value), addressError);
const question = z.strictObject({
    text,
    choices: z.preprocess(value => {
        const choices = list(value);
        return empty(choices) ? undefined : choices;
    }, z.array(text).min(2, "Give at least two choices, or none.")
        .refine(items => new Set(items).size === items.length, "Give different choices.").optional()),
    recommended: optionalText,
    multiple: z.boolean().optional(),
    optional: z.boolean().optional(),
}).refine(q => q.multiple === undefined || !!q.choices, { path: ["multiple"], message: "Give multiple only with choices." })
    .refine(q => !q.recommended || !q.choices || q.choices.includes(q.recommended), { path: ["recommended"], message: "Give one of the choices." })
    .transform(({ choices, recommended, ...rest }) => ({
    ...rest, ...(choices && { choices }), ...(recommended && { recommended }),
}));
const request = z.discriminatedUnion("action", [
    z.strictObject({
        action: z.literal(USER_ACTIONS[0]),
        questions: z.array(question).min(1).max(10),
    }),
    z.strictObject({
        action: z.literal(USER_ACTIONS[1]),
        description,
        links: z.array(webAddress).optional(),
        reference_files: z.array(text.regex(/^(?:\/(?!\/)|[A-Za-z]:[\\/])/, "Give an absolute local file path.")).optional(),
    }),
    z.strictObject({
        action: z.literal(USER_ACTIONS[2]),
        action_name: text.refine(name => [...name].length <= 60, "Use at most 60 characters."),
        description,
        computer_id: text.optional(),
    }),
]);
const fields = {
    questions: ["answer_questions"], links: ["review"], reference_files: ["review"],
    action_name: ["other"], computer_id: ["other"], description: ["review", "other"],
};
/** The tool, its stored open request and the chat all read the same arguments. */
export function parseUserActionRequest(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
        throw new Error("Give an object with an action.");
    const args = { ...raw };
    const action = args.action;
    if (action !== "answer_questions" && action !== "review" && action !== "other") {
        throw new Error(`action must be one of: ${USER_ACTIONS.join(", ")}.`);
    }
    for (const key of ["questions", "reference_files", "links"]) {
        if (key in args)
            args[key] = list(args[key]);
    }
    for (const [key, actions] of Object.entries(fields)) {
        if (args[key] === undefined || empty(args[key]))
            delete args[key];
        else if (key in args && !actions.includes(action))
            throw new Error(`${key} does not belong to ${action}.`);
    }
    if (action === "review" && !("links" in args || "reference_files" in args)) {
        throw new Error("review needs links, reference_files or both.");
    }
    if (action === "answer_questions" && !("questions" in args))
        throw new Error("answer_questions needs questions.");
    if (action === "other" && !("action_name" in args))
        throw new Error("other needs action_name.");
    const parsed = request.safeParse(args);
    if (parsed.success)
        return parsed.data;
    const issue = parsed.error.issues[0];
    const field = issue.path.map((part, i) => typeof part === "number" ? `[${part}]` : (i ? "." : "") + String(part)).join("");
    throw new Error(field ? `${field}: ${issue.message}` : issue.message);
}
//# sourceMappingURL=user-action-request.js.map