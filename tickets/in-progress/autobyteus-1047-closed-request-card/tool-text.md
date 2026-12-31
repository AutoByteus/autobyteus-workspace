# The text of `request_user_action` (draft for the design)

It is written for an agent as for a person who has never seen our app: what the tool does, when to use it, what to give
and what comes back. No product name, and no word for our screen (form, card, chat, Done, button). The user, 2026-12-31:
"the agent is just like a person. The agent doesn't know our product." Final after the measurement of AC-009.

## Description

```text
Ask the user to step in. Call this only when the work requires it: the user has to answer a question, review something or do something that you can't do yourself. In any other case, don't use this tool: find out what you can and decide small things yourself.
When you do need the user, use this instead of asking in your reply: the user is notified and sees that you are waiting.
Choose one action:
- answer_questions: ask for facts or a decision. Put everything you need to know in one call.
- review: ask the user to try or look at something and say whether it is good or what to change. Give links, reference_files or both. For something that runs, such as a website, give its link, not screenshots or files of it.
- other: ask for anything else, such as a sign-in. The user tells you when it is done; check it yourself.
Only your latest request stays open: a new one replaces it.
The call returns at once, and the answer is the user's next message, so end your turn after calling.
Never ask for a password or a code.
```

The opening is the user's, 2026-12-31: "Only call this tool when the business requires the user to step in, for example,
answer a question or perform some actions or review something. In any other cases, there is no need to use this tool."
"The work" stands for "the business", so that it fits every agent.

## Arguments

| Argument | Text |
| --- | --- |
| `action` | What you need: answer_questions (give questions), review (give links, reference_files or both) or other (give action_name). |
| `questions` | Only with answer_questions: one to ten questions, in the order to answer them. |
| `questions[].text` | The question in plain words. One fact each. |
| `questions[].choices` | The possible answers, when the user should choose. Leave it out for an answer in their own words. |
| `questions[].multiple` | With choices: true when the user may pick several. |
| `questions[].optional` | True when the user may leave it out. |
| `links` | Only with review: web addresses to open, starting with http:// or https://. Give one that also opens on the user's phone when there is one; localhost opens only on the computer you run on. |
| `reference_files` | Only with review: absolute paths of the files to look at. |
| `action_name` | Only with other: what the user has to do, in a few words, at most 60 characters, such as Sign in to LinkedIn. |
| `description` | Only with review or other: what to look at or how to do it, in one or two sentences, at most 300 characters. |
| `computer_id` | Only with other: the ID of the computer you created, when it has to be done on its screen. |

## Results

- Asked: `The user is asked. Their answer is their next message. End your turn now.`
- It replaced an open request (REQ-011), added: `This replaced your earlier request, which the user has not answered. If you still need it, ask it again after this answer.`
