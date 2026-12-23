# Requirements Document

## Document Status

- Status: `Draft`, ready for the user's approval together with the design; DEC-003 is his to decide
- Current solution revision ID: SR-003
- Package identifier: `agent-evaluation-place-927`
- Request / ticket: autobyteus-927
- Requested by: `/project_task_manager`, on the user's words of 2026-12-23
- Requirements owner: Solution Designer
- Date: 2026-12-23
- Approved by and reference: not yet
- Behavior-defining supplements: the Product Team's `ui-ux-spec.md` (design ticket `evaluations-927`, commit `1a87a6e5`), checked and consistent with this document; waiting for the user

## Problem And Desired Outcome

- Problem: an evaluation can only be started by asking an agent for it. Users do not know it exists, a new installation
  has no agent that can do it (E-05), and the results lie as files in ticket folders (E-01, E-02).
- Desired outcome: one place in the app where the user starts an evaluation of an agent or agent team himself, follows
  it, reads the result with its evidence, and finds every earlier one.
- Success: the user evaluates one of his agents without asking the Project Task Manager, and later compares a changed
  agent with what he tested before.

## Use Cases

"Current" for every `New` row: no current supported behavior in the app; the nearest today is a chat request to an agent
(E-03). All are `Supported Normal Scenario`; the basis is the user's words in the Task unless named.

| UC ID | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status |
| --- | --- | --- | --- | --- |
| UC-001 | The user opens **Evaluations** in the main menu | Sees his evaluations, newest first: what was tested, the question, the state or verdict, when | None yet: the page says in one line what an evaluation is and offers New evaluation | New |
| UC-002 | The user starts an evaluation | Chooses one agent or agent team, writes in his own words what he wants to know, starts. The ready-made evaluator is already chosen | UC-008 | New |
| UC-003 | The user chooses who evaluates | Replaces the ready-made evaluator with one of his own agents or agent teams, and may choose its runtime and model as elsewhere | The chosen one cannot run: said before the start | New |
| UC-004 | The user follows a running evaluation | Sees that it works, what is being tested and which test runs are done; opens the evaluator's conversation | UC-007 | New |
| UC-005 | The evaluator needs an answer (basis: evaluators ask today, E-04) | The evaluation shows it waits for the user; he answers in the evaluator's conversation and it goes on | - | New |
| UC-006 | The user reads a result | Verdict in words first (Good, Mixed, Poor; compared: Better, No difference, Worse; either: Unclear), then why, the test runs with their outputs and the model they ran on, what was checked with its evidence, and what was not tested | - | New |
| UC-007 | An evaluation does not finish: the user stops it, or it could not run (basis: E-04) | It stays in the list as Stopped or Could not run, with the reason and what was done so far. A restart of the app during the test runs is one reason (E-06: it removes the temporary computers) | - | New |
| UC-008 | The user wants to start but test runs are not possible on this node (basis: E-06, E-07) | Says what is missing and leads to where it is set up; nothing starts | - | New |
| UC-009 | The user changed an agent and evaluates it again | Starts from an earlier evaluation: same subject and question, compared with what was tested then. The result says better, no difference or worse, and shows both outputs | The earlier copy is unreadable: said; evaluating without comparison stays possible | New |
| UC-013 | The user compares two versions that no evaluation has tested yet, such as a Git branch and main (basis: E-02) | Names them in his question. The result names both versions the way he did, and shows both outputs | A version cannot be found: the evaluator asks (UC-005) | New |
| UC-010 | The user looks up one agent's evaluations | Narrows the list to that agent or team | No match: said | New |
| UC-011 | The user deletes an evaluation | It and its kept files are gone after a confirmation | Running: stop first | New |
| UC-012 | An agent is asked in a chat for an evaluation | Same as current | Same as current | Passing through |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case |
| --- | --- | --- |
| Evaluations on a schedule, or many at once as a suite | Unclear | Not asked for. "Many over the long term" is met by starting, repeating and finding them easily |
| A numeric score or a ranking of agents | Unclear | No evidence that a score from one or two runs means anything; the 33 reports use words (E-02) |

## Scope Guardrail

- **Out of scope:** changing the evaluated agent (the result names findings; the Agent Package Creator changes packages);
  creating agents and teams inside this place (DEC-003); Agent Orgs as subject; the phone; importing the 33 old reports;
  listing evaluations that other agents make in chats (DEC-007); sign-in inside computers (autobyteus-924).
- **Non-goals:** proof that a verdict is right. It is an agent's judgement, shown with its evidence.
- **Preserved:** UC-012; the `agent-package-evaluation` skill and the Agent Package Creator's use of it.
- **Project rule files:** DESIGN.md, TESTING.md and RELEASE.md are not changed.

### Prerequisites

| ID | Finding And Evidence | Blocks | Sent To / Task Key | Status |
| --- | --- | --- | --- | --- |
| PRE-001 | Agents inside a computer reach a model only through this node's API keys; a subscription does not work there (E-07) | UC-002 for a user who has only subscriptions, the user himself included. It does not block the UI design | `/project_task_manager`; autobyteus-924 (exists) | sent |

## Requirements

| ID | Requirement | Use Cases | Feasibility Evidence |
| --- | --- | --- | --- |
| REQ-001 | Evaluations has its own entry in the main menu and its own list, detail and start pages | UC-001, UC-002 | N/A |
| REQ-002 | Starting needs two things from the user: the agent or team, and what he wants to know in his own words. The evaluator works out the test requests and the criteria | UC-002 | The evaluator wrote its own criteria in the reports read (E-02) |
| REQ-003 | A ready-made evaluator is there on a new installation, with nothing to import. The user can choose one of his own agents or teams instead | UC-002, UC-003 | The Agent Package Creator's run records mention all 33 evaluated tickets (E-02), so one agent can do it. Any agent as evaluator: unproven, to be tried before the design is final |
| REQ-004 | Test runs never use the user's own data, memory or running agents | UC-002 | Done today in computers (E-04, E-06) |
| REQ-005 | A result has a verdict in words, a short why, the test runs with their outputs, each criterion with its evidence, and what was not tested. No number as a grade | UC-006 | E-02 |
| REQ-006 | The user sees the state at any time: running, waiting for your answer, done, stopped, could not run | UC-004, UC-005, UC-007 | N/A |
| REQ-007 | The evaluation keeps an exact copy of what it tested, so a later one can compare with it, also for agents that are in no Git repository | UC-009 | A definition is a folder of text files (E-08); attached skills must be copied too (E-04) |
| REQ-008 | Before the start, the app says what is missing for test runs and where to set it up | UC-008 | The computers' refusals name the reason (E-06) |
| REQ-010 | When the chosen agent has tools that do not exist in a computer, the form names them before the start; starting stays possible, and the result lists what could not be tested because of them | UC-002, UC-006 | Known kinds in E-04 |
| REQ-011 | Test runs use the model the agent normally runs on, the same for both versions, and the result names it | UC-006, UC-009 | N/A |
| REQ-012 | An evaluation's conversation opens from the evaluation and leads back to it. Its runs are not listed in Workspaces, and the ready-made evaluator is not offered under Agents or in New chat | UC-004, UC-005 | Applications and internal agents already work this way (E-12) |
| REQ-009 | Evaluations stay until the user deletes them, and survive a restart of the app | UC-001, UC-011 | N/A |

## Acceptance Criteria

| ID | REQ | UC | Observable Expected Outcome |
| --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | On a new installation, Evaluations is in the menu and its empty page leads to New evaluation |
| AC-002 | REQ-002, REQ-003 | UC-002 | With only an agent chosen and one sentence typed, Start works and the evaluation appears in the list as running |
| AC-003 | REQ-003 | UC-003 | An own agent or team chosen as evaluator does the evaluation and its result appears in the same form |
| AC-004 | REQ-004 | UC-002 | After an evaluation, the evaluated agent's own memory, runs and workspaces on the node are unchanged |
| AC-005 | REQ-005 | UC-006 | From the result the user reaches every test run's request and output |
| AC-006 | REQ-006 | UC-005, UC-007 | A question, a stop and a failed run each show their own state, with the reason |
| AC-007 | REQ-007 | UC-009 | After the agent's text is changed, a new evaluation from the earlier one runs both texts and says better, no difference or worse |
| AC-010 | REQ-007, REQ-011 | UC-013 | A question that names a branch and main gives a result with these two names, the model, and both outputs |
| AC-011 | REQ-010 | UC-002 | Choosing an agent with browser tools names them as not available in test runs, and Start works |
| AC-012 | REQ-012 | UC-004 | After several evaluations, Workspaces shows none of their runs; from the conversation one step leads back to the evaluation |
| AC-008 | REQ-008 | UC-008 | Without the Computer Engine, or without model access in computers, Start is refused before anything runs, with the place to fix it |
| AC-009 | REQ-009 | UC-001, UC-011 | Evaluations are there after a restart; a deleted one is gone with its files |

Verification intent is completed after the design, for AC-003, AC-004 and AC-007 with real runs.

## UI, Interaction, And Experience Requirements

- Applicable: Yes. The Product Team designs it (brief: [product-design-request.md](product-design-request.md)).

## Data Continuity

- New data only: the evaluations and their kept files, on the node. No existing data changes.

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Where does it live? | Its own menu item, **Evaluations**, beside Projects. An evaluation is about an agent *or* a team, so it fits neither of their pages alone, and users do not find what is hidden in one. The user proposed a menu item | Solution Designer | Decided |
| DEC-002 | Ready-made evaluator or the user's own? | Both: a ready-made one is preselected, and the user can choose his own. A beginner cannot build one; the Agent Package Creator, one agent, works on ours today (E-02) | Solution Designer | Decided |
| DEC-003 | Does this place also create agents and teams? | The user's words can mean it ("for the user to create their agent team and evaluate"). Recommendation: no. Agents, Agent Teams and the Agent Package Creator already create them; an own evaluator team is made there and chosen here | User | Needs user |
| DEC-004 | A form with test cases and criteria, or one text box? | One text box. The evaluator is capable of the rest, and a form asks a beginner for what he does not know | Solution Designer | Decided |
| DEC-005 | How to compare without Git? | Keep the tested copy with each evaluation (REQ-007). All but a few of our evaluations compare old with new (E-02), so this is the main long-term use | Solution Designer | Decided |
| DEC-006 | Where do test runs happen? | In computers, as today. Never silently on the user's own node when a computer is not possible: the runs would write into the agent's real memory | Solution Designer | Decided |
| DEC-007 | Which evaluations are listed? | Those started here. Evaluations that agents make on their own in chats can follow later | Solution Designer | Decided |
| DEC-008 | Rows or Projects' cards; the verdict words; the menu's amber dot while an answer is needed; the states the designer added (unchanged or deleted agent, deleted earlier evaluation, engine being installed) | Accepted as designed: rows scan better for verdict and date, an evaluator can end without a verdict, and the dot goes as soon as the answer is given | Solution Designer | Decided |
| DEC-009 | How long does the form say it takes? | "Can take an hour or more." The brief's 10 to 40 minutes came from two measurements and was wrong (E-11) | Solution Designer | Decided |
| DEC-010 | Evaluate again on a result with two named versions | No Compare with: the question names both already. Accepted as designed | Solution Designer | Decided |
| DEC-011 | Does the form warn that a restart ends an evaluation? | No. The result says it when it happened (UC-007). Whether an app update should wait or ask while an evaluation runs is settled in the architecture phase, after reading what an update does with running agents today | Solution Designer | Decided |

## Architecture Phase Input

- The record of an evaluation is new stored data: contract first (DESIGN.md rule 13).
- To verify: how an evaluator reports its result in a form the page can show; one source for the skill that a built-in
  evaluator and the Agent Package Creator both use; stops, restarts and questions of a run that lasts an hour or more; what a restart
  of the app does to it, and whether an app update should wait or ask (DEC-011).
