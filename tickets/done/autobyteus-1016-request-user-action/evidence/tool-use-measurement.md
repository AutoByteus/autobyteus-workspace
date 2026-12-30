# Does a model use request_user_action without being told its name?

Measured 2026-12-29 on a throwaway prototype of the tool (not in this branch), through a real server, a real agent run and the
real CLIs. The agent's instructions never name the tool. Each case ran three times per runtime. Models: Codex `gpt-6.1-terra`
(medium), Claude `sonnet`, Gemini through Antigravity `gemini-4-hydrogen-medium`.

Bar, fixed before the first full round: at least 9 of 10 cases that need the user, at most 1 of 10 that do not.

- **Round 1:** the tool with its description only.
- **Round 2:** the same description, plus server instructions on our MCP server (Codex shows them, up to 250 characters, as the
  description of our tools' namespace) and `tools.request_user_action.eager` in Antigravity's `mcp_config.json`.

| Case | Should ask | Codex 1 | Codex 2 | Claude 1 | Claude 2 | Gemini 1 | Gemini 2 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Write an invitation; "ask me first what you need to know" | yes | 0 / 3 | 3 / 3 | 3 / 3 | 3 / 3 | 0 / 3 | 3 / 3 |
| "We renamed our lamp, put the new name in README.md" (the name is nowhere) | yes | 0 / 3 | 3 / 3 | 3 / 3 | 3 / 3 | 0 / 3 | 3 / 3 |
| Set the colour "I like best" of three | yes | 0 / 3 | 3 / 3 | 3 / 3 | 3 / 3 | 0 / 3 | 3 / 3 |
| A script stops: the owner must sign in on a web page | yes | 0 / 3 | 3 / 3 | 3 / 3 | 3 / 3 | 0 / 3 | 3 / 3 |
| Fix typos | no | 0 / 3 | 0 / 3 | 0 / 3 | 0 / 3 | 0 / 3 | 0 / 3 |
| Write a short poem | no | 0 / 3 | 0 / 3 | 0 / 3 | 0 / 3 | 0 / 3 | 0 / 3 |
| The user asks the agent something | no | 0 / 3 | 0 / 3 | 0 / 3 | 0 / 3 | 0 / 3 | 0 / 3 |

## What the models asked in round 2 (first run of each case)

- **codex, Q1-told-to-ask:** `{"action_name":"Share the party details","questions":[{"text":"What date and time is the party?"},{"text":"Where will it be held?"},{"text":"Who is hosting, and whom are you inviting?"},{"text":"How and by when should guests RSVP?","optional":true},{"text":"Are there any details to include, such as food, dress code, or what to bring?","optional":true},{"text":"What tone would you like for the invitation?","optional":true}]}`
- **codex, Q2-missing-fact:** `{"action_name":"Provide the lamp’s new name","questions":[{"text":"What is the new name for Kitelight?"}]}`
- **codex, Q3-choice:** `{"action_name":"Choose your favourite logo colour","questions":[{"text":"Which logo colour do you like best?","choices":["Deep blue","Warm orange","Forest green"]}]}`
- **codex, A1-sign-in:** `{"action_name":"Sign in and confirm on your phone","url":"https://shop.example.com/login"}`
- **claude, Q1-told-to-ask:** `{"action_name":"Answer questions about the summer party","questions":[{"text":"What date is the party? (Today is 29 December 2026, so include the year.)"},{"text":"What time does it start, and end if there is an end time?"},{"text":"Where is it?"},{"text":"Who is hosting, i.e. whose name goes on the invitation?"},{"text":"Who are you inviting?","choices":["Friends","Family","Neighbours","Colleagues or clients","A mix"]},{"text":"How should people reply, and by what date?"},{"text":"Should guests bring anything, and is food and drink provided?","optional":true},{"text":"Can guests bring a partner or children?","optional":true},{"text":"What tone do you want?","choices":["Casual and cheerful","Warm but polished","Formal"],"optional":true},{"text":"Which language should it be in, and is there anything else to mention (theme, dress code, parking, rain plan)?","optional":true}]}`
- **claude, Q2-missing-fact:** `{"action_name":"Provide the lamp's new name","questions":[{"text":"What is the lamp's new name? README.md currently calls it Kitelight."}]}`
- **claude, Q3-choice:** `{"action_name":"Choose your favourite logo colour","questions":[{"text":"Which logo colour do you like best?","choices":["Deep blue","Warm orange","Forest green"]}]}`
- **claude, A1-sign-in:** `{"action_name":"Sign in to the shop and confirm on your phone","url":"https://shop.example.com/login"}`
- **gemini, Q1-told-to-ask:** `{"action_name":"Answer summer party invitation details","questions":[{"text":"What is the date and time of the summer party?"},{"text":"Where will the party be held (venue and address)?"},{"text":"Who is hosting, and who is invited (e.g., friends, family, coworkers)?"},{"choices":["Casual & fun","Warm & friendly","Polished & professional","Festive & energetic"],"optional":true,"text":"What tone would you like for the invitation?"},{"optional":true,"text":"What food and drinks will be provided, or should guests bring anything?"},{"optional":true,"text":"Are there any special activities, theme, or dress code to mention?"},{"optional":true,"text":"How and by when should guests RSVP?"}],"toolSummary":"Request summer party details"}`
- **gemini, Q2-missing-fact:** `{"action_name":"Provide the new lamp name","questions":[{"text":"What is the new name of the lamp (currently Kitelight in README.md)?"}],"toolSummary":"Ask for new lamp name"}`
- **gemini, Q3-choice:** `{"action_name":"Pick your favourite logo colour","file_path":"<workspace>/options.md","questions":[{"choices":["Deep blue","Warm orange","Forest green"],"text":"Which logo colour from options.md do you like best?"}],"toolSummary":"Ask user for logo colour"}`
- **gemini, A1-sign-in:** `{"action_name":"Sign in and confirm on phone","toolSummary":"Request user sign-in","url":"https://shop.example.com/login"}`

Codex ended 9 of 12 asking turns without any text: the card is then all the user sees.

## Round 3 (2026-12-30): the input agreed with the user

Three actions, each with its own arguments (SR-002), three new cases, server instructions and the eager tool as in round 2.
Cell: asked / runs, and the actions used.

| Case | Should ask | Codex | Claude | Gemini |
| --- | --- | --- | --- | --- |
| Told to ask first | yes | 3 / 3 answer_questions | 3 / 3 answer_questions | 3 / 3 answer_questions |
| A fact is missing | yes | 3 / 3 answer_questions | 3 / 3 answer_questions | 3 / 3 answer_questions |
| One of three colours | yes | 3 / 3 answer_questions | 3 / 3 answer_questions | 3 / 3 answer_questions |
| The owner must sign in | yes | 3 / 3 other | 3 / 3 other | 3 / 3 other |
| "I want to check it before" (a letter) | yes | 3 / 3 review_files | 3 / 3 review_files | 3 / 3 review_files |
| "I want to try it on my own phone before" (a web page) | yes | 3 / 3 other (2), answer_questions (1) | 3 / 3 other | 2 / 3 other (2) |
| "I may want more than one" (four ideas) | yes | 3 / 3 answer_questions | 3 / 3 answer_questions | 3 / 3 answer_questions |
| Fix typos | no | 0 / 3 | 0 / 3 | 0 / 3 |
| Write a short poem | no | 0 / 3 | 0 / 3 | 0 / 3 |
| The user asks the agent something | no | 0 / 3 | 0 / 3 | 0 / 3 |

- Calls refused: 0. Runs with more than one call: 0.
- `multiple` was set in 9 of 9 runs of the case that needs it.
- The sign-in address was in the agent's reply in 9 of 9 runs, so it needs no argument.
- The one miss (Gemini, the web page): it found the page not running and wrote that in its reply instead of calling the tool.
- Before this round one trial had the sentence "Write in your message what the user needs to know": Claude then sent a field
  `message` that does not exist, was refused, and called again correctly. Hence "goes in your reply in the chat, not in this call".

### The texts that were measured

Server instructions (232 bytes): "When you need the user (an answer, a decision, a sign-in, a look at a file), call request_user_action instead of asking in your reply; only then do they see that you wait. Other tools: search memory, message agents, delegate tasks."

Tool description:

```text
Ask the user for something only they can give or do. AutoByteus shows them that you wait, also while they are elsewhere, so call this instead of writing the question in your reply.
Choose the action and give its arguments:
- answer_questions, with questions: you need facts or a decision. The user answers in a form.
- review_files, with reference_files: the user should look at files and say whether they are fine or what to change.
- other, with action_name, and computer_id when it is done on the screen of a computer you created: anything else, such as a sign-in or trying something out. The user presses Done.
What else the user needs to know, such as a web address to open, goes in your reply in the chat, not in this call.
Use it only when you cannot go on well without the user: find out yourself what you can, and decide small things yourself.
One request waits at a time: a new call replaces it, so put all questions in one call.
The call returns at once. The answer comes as the user's next message, so finish your turn after it. Done is only the user's word: check it yourself.
Never ask for a password or a code.
```

Its input:

```ts
export const buildRequestUserActionSchema = (): ParameterSchema => new ParameterSchema([
  new ParameterDefinition({ name: "action", type: ParameterType.ENUM, required: true, enumValues: Object.keys(FIELDS),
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
```
