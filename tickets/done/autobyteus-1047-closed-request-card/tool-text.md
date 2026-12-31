# The text of `request_user_action`

**Binding, word for word.** The user settled the description and the arguments with the Solution Designer on 2026-12-31.
The note, the results and the refusals are the Solution Designer's, written the same way, and just as binding.
Copy it into the code as it stands: don't rephrase, shorten or add. If a text can't be used as written, or the measurement
of AC-009 shows a problem, bring it to the Solution Designer; the user decides on new words (DEC-014).

| Text | Where it goes in `autobyteus-server-ts/src/agent-tools/` |
| --- | --- |
| Description, arguments | `user-action/request-user-action-tool-contract.ts` |
| The note | `mcp/agent-tools-mcp-instructions.ts` |
| Results, refusals | `user-action/request-user-action.ts`, and `autobyteus-agent-presentation-contracts/src/user-action-request.ts` for the shape |

## Why it reads like this

It is written for an agent as for a person who has never seen our app: what the tool does, when to use it, what to give
and what comes back. No product name, and no word for our screen (form, card, chat, Done, button). The user, 2026-12-31:
"the agent is just like a person. The agent doesn't know our product."

## Description

```text
Ask the user to step in. Call this when the task you are doing reaches a point where it needs the user, and only then. Otherwise go on with the task yourself.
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
{"action": "other", "action_name": "Sign in to LinkedIn", "description": "Use the company's account. I will then write the post."}
```

The opening is the user's, 2026-12-31: "Only call this tool when the business requires the user to step in, for example,
answer a question or perform some actions or review something. In any other cases, there is no need to use this tool."
He made it stricter the same day: "only when the business says that, when the agent is performing some business, for
example, doing some task and the task business requires that the users to step in." "The task you are doing" stands for
"the business", so that it fits every agent. What requires the user is the task: a step of it that names him, or a point
where it can't go on without him. That the agent could ask something is no reason.

He then took out "When the task does require the user, use this instead of asking in your reply ...". I agree: the first
line says when, the last lines say what follows. The note below keeps the idea in a few words, for Codex and Claude. If
AC-009 shows that agents ask in their reply instead, a short clause comes back, with that result as the reason.

The examples are his idea: they show what an action is for, above all `other`, whose name says nothing by itself. "Sometimes the tool
schema have example is really really good." The complete calls show the shape; a test parses them, so that they stay valid.

I held the text against the real calls so far (`evidence/real-calls.md`) and proposed one more line. He keeps the text as it
is: "what you wrote is already good enough ... it's very natural".

"Before you ask, try hard ..." is his too, 2026-12-31: "if the agent is able to find out, then it should also not ask any
question ... the agent should work hard". The tool of autobyteus-1016 said it ("find out yourself what you can"); it got
lost in the rewrite.

## The note beside the tools (`agent-tools-mcp-instructions.ts`, under 250 characters)

`When your task requires the user to answer, review or do something, call request_user_action instead of asking in your reply; only then do they see that you wait. Other tools: search memory, message agents, delegate tasks.`

Only agents that have the tool get it (REQ-012).

## Arguments

Each text starts with the action it belongs to, since an agent sees all arguments in one list.

| Argument | Text |
| --- | --- |
| `action` | What the task needs from the user: answer_questions (give questions), review (give links, reference_files or both) or other (give action_name). |
| `questions` | For answer_questions: one to ten questions, in the order to answer them. |
| `questions[].text` | The question itself, in plain words and about one thing, with what the user needs to know to answer it. |
| `questions[].choices` | Two or more answers to choose from. Leave it out when the user should answer in their own words. |
| `questions[].recommended` | The answer you recommend. Try to give one for every question, above all for a decision or a solution you have looked into. Base it on what you found out, on sound reasoning and common sense, and on best practices in the field. Leave it out only when just the user can know the answer. With choices, it is one of them in the same words; put it first. |
| `questions[].multiple` | With choices: true when the user may pick more than one. |
| `questions[].optional` | True when the user may skip this question. |
| `links` | For review: web addresses to open, starting with http:// or https://. A localhost address opens only on the computer you run on, so give one that also opens on the user's phone when you have it. |
| `reference_files` | For review: absolute paths of the files to look at. |
| `action_name` | For other: what the user has to do, in at most 60 characters, such as Sign in to LinkedIn. |
| `description` | For review or other: what to look at or how to do it, in one or two sentences, at most 300 characters. |
| `computer_id` | For other, only if you created a computer: its computerId, when the user has to act on that computer's screen. |

## Results

- Asked: `The user is asked. Their answer is their next message. End your turn now.`
- It replaced an open request (REQ-011), added: `This replaced your earlier request, which the user has not answered. If you still need it, ask it again after this answer.`

## Refusals

Each says what to give instead, in the same plain words.

| Case | Text |
| --- | --- |
| The argument of the action is missing (today a parser's words: "expected array, received undefined") | `answer_questions needs questions.` / `review needs links, reference_files or both.` / `other needs action_name.` |
| An argument of another action | `<argument> does not belong to <action>.` |
| A run that can't ask (today "Only an agent in a user chat can ask the user.") | `The user can't be asked from here. Say in your reply what you need.` |
| `links[0]` is not a web address | `links[0]: Give an address that starts with http:// or https://.` |
| There are choices, and `recommended` is none of them | `questions[0].recommended: Give one of the choices.` |
| `description` is too long | `description: Use at most 300 characters.` |
| `computer_id` names no computer of this agent | As today: `computer_id must name a computer you can use.` |
| Any other: a path, no file at a path, the name's length, the choices, an unknown `action` | As today |
