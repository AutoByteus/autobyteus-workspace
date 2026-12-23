# Product Design Request, Third Round (autobyteus-927)

Purpose: Revision. The user saw the second round (`1a87a6e5`) and gave a new direction. It replaces the forms, the list with
verdicts and the result pages. The first brief is in this file's Git history.

## The user's words (Ryan, 2026-12-23, voice)

> "It's a special place to run the evaluation agent or agent team … a special place where we basically talk to this evaluator …
> It's not like a list of tons of stuff, you know. It will simply ask the user, for example, which agent or agent team do you
> want to improve … the user just answer or the user just click, for example, select one agent or agent team. The evaluator will
> start working."

> "How does the UI look like? Maybe I can run multiple evaluations at the same time … I want people to be able to use this page
> to create agents and agent teams and do evaluation at the same time. Because a lot of people don't know currently how to create
> a new agent or agent team … agent creation and evaluation should be together, should be on the same place … it's not like you
> finish creation, that's it."

## What is wanted

One page in the main menu where a person **talks to one ready-made agent** (the builder) that creates agents and teams, tests them
in real runs and improves them. The conversation is the page. The requirements are in `requirements-doc.md` (SR-004,
UC-001 to UC-013).

1. **Opening it.** Ready to talk, like New chat. The two starts are obvious to someone who never made an agent: a new agent or
   team, or one he already has (choose it with a click). A sentence alone is enough too.
2. **The conversation.** The app's existing conversation. The builder's questions, its progress (computers, test runs), a created
   agent and the result all appear in it. Show the few moments that need more than text, and only those:
   - a created agent, with the way to open it and to try it;
   - test runs working, old and new;
   - a result: the verdict word first, why, the outputs to open, old next to new, what was not tested;
   - a new version, and the question whether to keep it;
   - something missing for a test: Computer Engine, key, tools.
3. **Several at the same time.** A slim way to see the pieces of work and move between them: working, needs your answer, done.
   Light, as with chats, not a page of its own. Earlier work stays reachable there.
4. **Names.** "Evaluations" no longer fits the page. Propose the menu name and the builder's name, with one alternative each.

## Rules for the design

- Reuse the app's conversation, composer, target menu and side panel. Take over from the second round what still fits: verdict
  words, two outputs next to each other, the menu dot, runs outside Workspaces, the key and engine messages.
- What a chat message already says needs no card. Few words, the key fact first.
- An existing agent changes only after the user says yes. Creating works without the Computer Engine; only tests need it.
- Tests run in two kept computers, old and new, each signed in once by the user (see the addition below).
- An evaluation can take an hour or more.
- The Agent Builder is one fixed agent; only its model can be changed.
- No score. Desktop, English and Simplified Chinese.

## Proven or not

- Proven today, in chats: one agent creates, evaluates and improves (the Agent Package Creator, in a Git repository).
- Not proven: the same for a person without Git; an own agent or team in its place. Design them and mark them.
- Open: how an improved version of an agent from an installed package is kept. Show the case of the user's own agent.

## What to return

The clickable reference, the revised specification and pictures of the states above, to me first. Start with the opening page, one
conversation that goes from a new agent to a tested one, one that improves an existing agent, and three pieces of work at once.
Send me these before you finish the smaller states and the Chinese texts, so the direction is checked early.

## Addition of 2026-12-23: the two computers

> "They will run this in two computers with our own product inside … one is the agents were run, the old one … another one is the
> agent was run in the new one … the user has to sign in the account so that the evaluation can happen … that's where we need to
> improve the UI." (Dictated; shortened)

1. **First test.** Two computers are needed, and the user signs in to his account in each, once. Show it as few, clear steps at
   the moment it is needed, in the conversation: which account (for example Claude), the two computers, each one's state (sign in,
   signed in). The sign-in happens on the computer's own screen; today that is the Computers tab with View only and Control
   (`ComputersPanel.vue`, `DesktopTile.vue`). He must not have to find that by himself. After both, the test starts by itself.
2. **Every later test.** No sign-in. If one expired: only that one, said plainly.
3. **During a test.** Old and new side by side: what the agent does in each, now. The computer's screen opens large with one click.
   It is not certain that the screen shows the agent's work (it runs in the background), so do not build the view on the screen alone.
4. **Waiting.** The two computers serve one test at a time. Another test waits and starts by itself; creating goes on meanwhile.
5. **API key.** Who has one can use it instead of signing in; then there is nothing to sign in to.

Not proven: a computer uses its own sign-in only after autobyteus-924. Mark it.

## Change of 2026-12-23: the builder prepares the computers itself

This replaces points 1 and 2 of the addition above where they differ.

> "If we create the computer for the user … it becomes intransparent for the agent. Maybe it's better the agent created the
> computer by itself, because it knows that it created the computer, so it can ask the user to sign in." (Dictated; shortened)

1. The builder creates both computers with its own tools. No button Create, no numbered setup; its work shows like any other work.
2. What only the user can do, the builder asks for: sign in on a computer, install the Computer Engine. This is one kind of request:
   what to do, one button that leads there, done when the builder has checked it. autobyteus-54 (`request_user_action`) makes this a
   feature for all agents, so design it as that, not as something of the Agent Builder.
3. The place at the top right only shows: the two computers once they exist, their state, Screen. No steps in it. Preparing early
   means asking the builder.

