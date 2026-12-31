import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import { USER_ACTIONS } from "@autobyteus/agent-presentation-contracts";

export const REQUEST_USER_ACTION_TOOL_NAME = "request_user_action";
export const REQUEST_USER_ACTION_TOOL_DESCRIPTION = `Ask the user for something only they can give or do. AutoByteus shows them that you wait, also while they are elsewhere, so call this instead of writing the question in your reply.
Choose the action and give its arguments:
- answer_questions, with questions: you need facts or a decision. The user answers in a form.
- review_files, with reference_files: the user should look at files and say whether they are fine or what to change.
- other, with action_name, and computer_id when it is done on the screen of a computer you created: anything else, such as a sign-in or trying something out. The user presses Done.
What else the user needs to know, such as a web address to open, goes in your reply in the chat, not in this call.
Use it only when you cannot go on well without the user: find out yourself what you can, and decide small things yourself.
One request waits at a time: a new call replaces it, so put all questions in one call.
The call returns at once. The answer comes as the user's next message, so finish your turn after it. Done is only the user's word: check it yourself.
Never ask for a password or a code.`;

export const buildRequestUserActionSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "action", type: ParameterType.ENUM, required: true, enumValues: [...USER_ACTIONS],
    description: "What you need from the user: answer_questions (give questions), review_files (give reference_files) or other (give action_name)." }),
  new ParameterDefinition({ name: "questions", type: ParameterType.ARRAY, required: false,
    description: "Only with answer_questions: one to ten questions, in the order to answer them.",
    arrayItemSchema: { type: "object", additionalProperties: false, required: ["text"], properties: {
      text: { type: "string", description: "The question in plain words. One fact each." },
      choices: { type: "array", items: { type: "string" }, description: "The possible answers when the user should choose. Leave it out for an answer in their own words." },
      multiple: { type: "boolean", description: "With choices: true when the user may pick several." },
      optional: { type: "boolean", description: "True when the user may leave it out." },
    } } }),
  new ParameterDefinition({ name: "reference_files", type: ParameterType.ARRAY, required: false, arrayItemSchema: ParameterType.STRING,
    description: "Only with review_files: absolute paths of the files to review." }),
  new ParameterDefinition({ name: "action_name", type: ParameterType.STRING, required: false,
    description: "Only with other: what the user has to do, in a few words, at most 60 characters, such as Sign in to LinkedIn." }),
  new ParameterDefinition({ name: "computer_id", type: ParameterType.STRING, required: false,
    description: "Only with other: the computerId of the computer on whose screen it is done." }),
]);
