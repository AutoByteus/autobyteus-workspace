import { ParameterDefinition, ParameterSchema, ParameterType } from "autobyteus-ts/utils/parameter-schema.js";
import { USER_ACTIONS } from "@autobyteus/agent-presentation-contracts";

export const REQUEST_USER_ACTION_TOOL_NAME = "request_user_action";
export const REQUEST_USER_ACTION_TOOL_DESCRIPTION = `Ask the user to step in. Call this when the task you are doing reaches a point where it needs the user, and only then. Otherwise go on with the task yourself.
Before you ask, try hard to find and reason out the answer yourself, for example from the files, your memory or the web. Ask only for what you can't find or work out.
Choose what the task needs from the user:
- answer_questions: it needs facts or a decision from the user, such as which date to use or whether to send an email. Put all your questions in one call, and recommend an answer where you can.
- review: it needs the user to try or look at something, such as a website, a document or a picture, and say whether it is good or what to change. Give links, reference_files or both. For something that runs, such as a website, give its link, not screenshots or files of it.
- other: it needs the user to do anything else, such as sign in to an account, confirm a payment on their phone or try a program on the screen of a computer you created. Say what in action_name and how in description. The user tells you when it is done; check it yourself.
Only your latest request stays open: a new one replaces it.
The call returns at once, and the answer is the user's next message, so end your turn after calling.
Never ask for a password or a code.
Examples:
{"action": "answer_questions", "questions": [{"text": "Last year few people read the newsletter on Friday. When should it go out?", "choices": ["Sunday", "Friday"], "recommended": "Sunday"}, {"text": "Which phone number should stand in it?", "optional": true}]}
{"action": "review", "links": ["https://example.com/spring-market"], "description": "Open it on your phone too. Are the dates easy to find?"}
{"action": "other", "action_name": "Sign in to LinkedIn", "description": "Use the company's account. I will then write the post."}`;

export const buildRequestUserActionSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "action", type: ParameterType.ENUM, required: true, enumValues: [...USER_ACTIONS],
    description: "What the task needs from the user: answer_questions (give questions), review (give links, reference_files or both) or other (give action_name)." }),
  new ParameterDefinition({ name: "questions", type: ParameterType.ARRAY, required: false,
    description: "For answer_questions: one to ten questions, in the order to answer them.",
    arrayItemSchema: { type: "object", additionalProperties: false, required: ["text"], properties: {
      text: { type: "string", description: "The question itself, in plain words and about one thing, with what the user needs to know to answer it." },
      choices: { type: "array", items: { type: "string" }, description: "Two or more answers to choose from. Leave it out when the user should answer in their own words." },
      recommended: { type: "string", description: "The answer you recommend. Try to give one for every question, above all for a decision or a solution you have looked into. Base it on what you found out, on sound reasoning and common sense, and on best practices in the field. Leave it out only when just the user can know the answer. With choices, it is one of them in the same words; put it first." },
      multiple: { type: "boolean", description: "With choices: true when the user may pick more than one." },
      optional: { type: "boolean", description: "True when the user may skip this question." },
    } } }),
  new ParameterDefinition({ name: "links", type: ParameterType.ARRAY, required: false, arrayItemSchema: ParameterType.STRING,
    description: "For review: web addresses to open, starting with http:// or https://. A localhost address opens only on the computer you run on, so give one that also opens on the user's phone when you have it." }),
  new ParameterDefinition({ name: "reference_files", type: ParameterType.ARRAY, required: false, arrayItemSchema: ParameterType.STRING,
    description: "For review: absolute paths of the files to look at." }),
  new ParameterDefinition({ name: "action_name", type: ParameterType.STRING, required: false,
    description: "For other: what the user has to do, in at most 60 characters, such as Sign in to LinkedIn." }),
  new ParameterDefinition({ name: "description", type: ParameterType.STRING, required: false,
    description: "For review or other: what to look at or how to do it, in one or two sentences, at most 300 characters." }),
  new ParameterDefinition({ name: "computer_id", type: ParameterType.STRING, required: false,
    description: "For other, only if you created a computer: its computerId, when the user has to act on that computer's screen." }),
]);
