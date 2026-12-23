# Product Design Request: Evaluations (autobyteus-927)

Purpose: New Request. From the Solution Designer of autobyteus-927, on the user's direction.

## The user's words (Ryan, 2026-12-23, voice)

> "I think we need a place specifically, on the UI, maybe a separate menu item … when our platform is getting better and
> better, a systematic evaluation is needed for all the agents and agent team … currently it's not so convenient … a lot of
> user don't know … if we provide that specific user interface for the user to create their agent team and evaluate, and also
> a place where that will be very transparent and convenient, even for me, because then in the long run, we can run a lot
> of evaluations."

> "when I want to evaluate a certain thing, I don't have to come to you anymore, right? I just go there."

He asked for you by name for this design. He follows in my conversation and may talk with you directly.

## What an evaluation is

An evaluator agent runs the user's agent or team on test requests in a separate computer, reads what it produced, and says
how good it is, or whether a changed version is better than the old one. It takes about 10 to 40 minutes.

## What is wanted

A main menu item **Evaluations** with these pages. It is a sibling of **Projects** (`ProjectsList.vue`, `docs/projects.md`):
same page frame, header, New button, search and row style.

1. **The list.** Newest first: what was tested, the question, state or verdict, when. Narrow it to one agent or team. The
   empty page must make a person who never heard of evaluation want to try one.
2. **New evaluation.** Two inputs: which agent or team (with the app's existing picker), and one text box, "what do you want
   to know?", in the user's own words. "Evaluated by" is already filled with the ready-made evaluator; it can be changed to
   one of the user's own agents or teams, with the app's existing runtime and model control. No form for test cases or criteria.
3. **One evaluation.**
   - Running: what is being tested, which test runs are done, a way into the evaluator's conversation, Stop.
   - Waiting for the user's answer.
   - Done: the verdict in words first, a short why, the test runs with their request and output, what was checked with its
     evidence, what was not tested. Compared with an earlier version: both outputs next to each other.
   - Stopped, and Could not run, with the reason.
4. **Evaluate again.** From an earlier evaluation: same subject and question, compared with the copy tested then.
5. **Not possible yet.** The Computer Engine is not installed, or agents in computers have no model access. Say it before the
   start, with the way to fix it.
6. **Delete,** with a confirmation.

The use cases, requirements and decisions are in `requirements-doc.md` (UC-001 to UC-011).

## Rules for the design

- He reads a screen by scanning. A few words, the key fact first, detail only on open. No sentence repeats what the page
  already shows. Settings and choices stay few.
- No score, stars or percentage: a number would promise more than one or two runs can show.
- Desktop, English and Simplified Chinese texts, the app's own components and wording.
- Use real content: the reports in `autobyteus-agents/tickets/done/*/evaluation/evaluation-report.md` show true questions,
  verdicts and criteria (for example `article-team-audit`, `event-networking`).

## Proven or not

- Proven today, in chats: the evaluator's method, the verdict and the evidence.
- Not proven: one of the user's own agents or teams as evaluator (UC-003). Design it, and mark it.
- Open with the user: whether agents and teams can also be created inside this place (DEC-003). Design without it.
- Not in this design: the phone, schedules, Agent Orgs, changing the evaluated agent.

## What to return

A clickable reference, the UI/UX specification and screenshots of every page and state above, sent to me first. I check them
against the requirements and show them to the user.
