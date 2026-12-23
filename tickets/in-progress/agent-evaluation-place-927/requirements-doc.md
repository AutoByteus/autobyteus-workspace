# Requirements Document

## Document Status

- Status: `Draft`; a chat page with the builder, and all agents beside it to drag into the chat (SR-023); the design follows
- Current solution revision ID: SR-023
- Package identifier: `agent-evaluation-place-927`
- Request / ticket: autobyteus-927
- Requested by: `/project_task_manager`, on the user's words of 2026-12-23; since SR-004 on his words in this conversation
- Requirements owner: Solution Designer
- Date: 2026-12-23
- Approved by and reference: not yet
- Behavior-defining supplements: the Product Team's `ui-ux-spec.md` (design ticket `evaluations-927`, commit `2278b8c7` for the main page and the panel; its specification and the 50 older pictures still show the earlier design),
  checked against SR-014; it still has the cards that DEC-019 removes. Its brief: [product-design-request.md](product-design-request.md)

## The User's Direction (2026-12-23, this conversation)

> "It's a special place where we basically talk to this evaluator agent team or evaluator agent … It's not like a list of tons
> of stuff … it will simply ask the user, for example, which agent or agent team do you want to improve … or the user just
> click, select one agent or agent team. The evaluator will start working." It creates two computers and compares old and new.

> "Maybe I can run multiple evaluations at the same time … I want people to be able to use this page to create agents and agent
> teams and do evaluation at the same time. Because a lot of people don't know currently how to create a new agent or agent
> team … agent creation and evaluation should be together … it's not like you finish creation, that's it."

> "After they propose the changes, they will run this in two computers with our own product inside … one is the agents were run,
> the old one … another one is the agent was run in the new one … the user has to sign in the account so that the evaluation can
> happen … that's where we need to improve the UI." (Dictated; shortened)

> "Do we really need to set up the computer for the user? … if we create the computer for the user … it becomes intransparent for
> the agent. … Maybe it's better the agent created the computer by itself, because it knows that it created the computer, so it can
> ask the user to sign in. There's another [ticket] about request user action." (Dictated; shortened)

> "Agent evaluation is done by the Agent Package Creator, and it is one agent like any other agents. … If we put it as an internal
> one, it's very hard to continuously update, because people who use our GitHub repository get automatic updates. … The agent builder
> itself is basically still done by the Agent Package Creator or the Agent Package Creator Team." (Dictated; shortened)

> "The user doesn't get a very clear view of how many agents or agent teams they can optimize. … on the right side … a list of all
> the agents or agent teams that the user can optimize, and the user can just drag it directly to the area, and then optimize. … The
> ideal case is that it is not a chat interface … if agent evaluation is end-to-end, why do we provide a chat interface?" (Shortened)

> "I still like the earlier chat interface … it's just like the chat page … the user can just pull [an agent] into the chat to do the
> evaluation, or the user can just say: I want to create something." (Shortened; replaces the page with two boxes)

## Problem And Desired Outcome

- Problem: many people do not know how to create an agent or a team, or that one can be evaluated. Both are possible today only
  by asking the Agent Package Creator in a chat, and a new installation does not have it (E-03, E-05).
- Desired outcome: one place where a person talks to one ready-made agent that creates agents and teams, tests them in real runs
  and improves them, several at the same time.
- Success: a person who never made an agent has a working, tested one from a conversation there; the user evaluates one of his
  agents without asking the Project Task Manager.

## Words

- **The place:** its own page in the main menu. Its name is **Agent Builder** (DEC-010).
- **The builder:** who the user talks to there: the agent or team with the category `agent-builder` (DEC-011, DEC-020), normally ours from the `autobyteus-agents` package. Today that is the
  Agent Package Creator, alone or with its team.
- **The two computers:** the user's kept computers with AutoByteus inside for tests, one runs the old version, one the new.
- **A piece of work:** one conversation there, about one agent or team: creating, evaluating, improving, in any order.

## Use Cases

"Current" for every `New` row: no current supported behavior in the app; the nearest today is a chat with the Agent Package
Creator (E-03). All are `Supported Normal Scenario`; the basis is the user's direction above unless named.

| UC ID | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status |
| --- | --- | --- | --- | --- |
| UC-001 | A person opens the place | Sees a chat field like in New chat, and beside it all his agents and teams. Starts by dragging or clicking one into the chat, or by writing what a new one should do | - | New |
| UC-002 | He wants an existing agent or team evaluated or improved | Drags it into the chat field, or clicks it; can write what should be better; sends. The builder works to the end without talk: evaluates, improves where it finds a reason, compares old and new, says the result. It asks only what only he can do or decide: the sign-in, and whether to keep the new version | UC-008 | New |
| UC-003 | He wants a new agent or team | Says in his own words what it should do. The builder asks what it must know, creates it, evaluates and improves it, and adds it when it is finished. It is then under Agents or Agent Teams like any other, and in the page's list. He can have it earlier when he says so | Its files do not load: the builder repairs them before it says it is done | New |
| UC-004 | He follows the work | In the conversation: what the builder does now, which test runs are done, its questions, which he answers there | - | New |
| UC-005 | He reads the result of an evaluation | In the conversation: the verdict in words first, a short why, what was not tested. The test runs' outputs open from there; for old against new, both next to each other | - | New |
| UC-006 | He wants the agent improved, after a result or from the start | The builder writes a new version, tests old against new, says better, no difference or worse, and asks whether to keep it. Until he says yes, his agent stays as it was | Not better: said; nothing changes. No computers yet: he can keep the new version without a comparison, or keep the old one | New |
| UC-007 | He has several pieces of work at the same time | Each is its own conversation. He sees which are working, which need his answer and which are done, and moves between them | More test runs than computers: the builder says it waits, and goes on when one is free | New |
| UC-008 | Test runs are not possible on this node (E-06, E-07) | Creating still works. When a test is wanted: what is missing, and where to set it up | - | New |
| UC-009 | He comes back later | Earlier pieces of work are there and can be continued, such as "I changed it, test it again" | The app was restarted during test runs (E-06): the work says so and can go on | New |
| UC-010 | He compares versions he names, such as a branch and main (E-02) | Names them in the conversation; the result uses these names | Not found: the builder asks | New |
| UC-011 | He stops or deletes a piece of work | Stop ends the test runs. Delete removes the conversation and its kept files, after a confirmation; the agent itself stays | Working: stop first | New |
| UC-012 | An agent is asked in a normal chat to create or evaluate | Same as current | Same as current | Passing through |
| UC-014 | The first test on this node | The builder creates the two computers itself, with its own tools, and says so. It asks the user to sign in to his account in each, on their screens, and to write back. Then it checks the sign-in and starts the test, or says which one is missing. Later it finds the same two computers again, and they need no sign-in. With an API key he can use that instead | The Computer Engine is missing: the builder asks him to install it. Sign-in cancelled or expired: it asks again; creating agents still works | New |
| UC-016 | A person opens the place on a node without the package | The page says that Agent Builder needs it and adds it with one click. Then he can start | No connection to GitHub: said, with Try again | New |
| UC-015 | He watches a test | Sees the old and the new side by side: what the agent does in each, and the computer's screen when he wants it | - | New |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case |
| --- | --- | --- |
| A form for a new evaluation, a list with verdicts, a separate result page | Rejected | The user: "It's not like a list of tons of stuff" |
| Evaluations on a schedule, or a suite over all agents in one start | Unclear | Not asked for. Several at once is UC-007 |
| A numeric score or a ranking | Unclear | No evidence that a score from one or two runs means anything; our reports use words (E-02) |

## Scope Guardrail

- **Out of scope:** Agent Orgs; the phone; importing old reports; showing here what other chats created or evaluated;
  publishing to GitHub from here; a second builder inside the app; sign-in inside computers (autobyteus-924).
- **Non-goals:** proof that a verdict is right. It is an agent's judgement, shown with the outputs.
- **Preserved:** UC-012; Agents and Agent Teams with their own New buttons and forms; the Agent Package Creator in a normal chat and as a receiver of other agents' work.
- **Project rule files:** DESIGN.md, TESTING.md and RELEASE.md are not changed.

### Prerequisites

| ID | Finding And Evidence | Blocks | Sent To / Task Key | Status |
| --- | --- | --- | --- | --- |
| PRE-001 | A sign-in made inside a computer is ignored today; an agent can create a kept computer only without AutoByteus; it cannot put a package into a kept one; nothing resets a kept one between tests (924 E-07, E-09, E-10) | Tests on a subscription (UC-002, UC-006, UC-014). Creating (UC-003) and tests with an API key are not blocked | `/project_task_manager`; autobyteus-924 (exists) | sent; saved on 924 as a comment. Its team is stopped and gets it when the user lets it restart |
| PRE-002 | An agent has no tool to ask the user for an action and wait for it; autobyteus-54 (`request_user_action`, on the Linux node) has begun, no code yet (E-19) | The sign-in request of UC-014 in its final form. Without it the builder asks in plain text, as agents do today | `/project_task_manager`; autobyteus-54 on the node ryan-ai-linux (here that key is another, cancelled Task) | sent. 54 owns the form of the request, its Product Team draws it; 927 uses it as it is and shows a placeholder until then |

## Requirements

| ID | Requirement | Use Cases | Feasibility Evidence |
| --- | --- | --- | --- |
| REQ-001 | The place has its own entry in the main menu and opens ready to talk | UC-001 | N/A |
| REQ-002 | One ready-made builder there creates, evaluates and improves agents and teams. The app has no copy of it and does not name it: the category `agent-builder` says which one it is | UC-002, UC-003, UC-006 | The Agent Package Creator does all three today (E-13); the app can talk to an agent and to a team |
| REQ-003 | Creating and evaluating are steps of the same conversation, in any order | UC-003, UC-006 | E-13 |
| REQ-004 | There is one chat field for everything. Evaluating and improving an existing agent needs no typing: put it into the field and send. The page then gives the builder one fixed order with the agent's name, or the sentence he wrote. A new agent begins with what he writes there. The conversation then opens, and he goes on writing there when he wants | UC-001 to UC-003 | E-02; the builder works a task to the end today (E-13) |
| REQ-005 | An agent or team created here is the user's own and appears under Agents or Agent Teams without a restart | UC-003 | A definition written into a watched folder appears by itself (E-14) |
| REQ-006 | An existing agent changes only after the user says yes to the new version | UC-006 | Own agents: files in his folder. Agents of a GitHub package: his own copy (DEC-018) |
| REQ-007 | Test runs never use the user's own data, memory or running agents. Old and new run in separate computers | UC-002, UC-006 | Done today (E-04, E-06) |
| REQ-023 | Creating, evaluating and improving need only the downloaded app, the Computer Engine and a sign-in or key: no source code of AutoByteus, no Git repository, no test vault, no tools the person has to install | UC-002, UC-003, UC-006 | Not so today (E-24): the evaluator starts test apps from our source code. A change in `autobyteus-agents` |
| REQ-008 | A result has a verdict in words, a short why, the outputs of the test runs, and what was not tested; no number as a grade. The builder gives it in the conversation and in files it writes; the page has no special display for it | UC-005 | E-02; the app shows Markdown and HTML files an agent wrote (E-21) |
| REQ-009 | Several pieces of work go on at the same time, each with the state every conversation has: working, needs your answer, or neither. That one waits for the computers, the builder says in the conversation | UC-007 | One pair of computers tests one comparison at a time (DEC-013) |
| REQ-014 | Each piece of work is a conversation like any other. They are listed under Agent Builder with their state, so that he finds the one that needs him from every page | UC-002, UC-004, UC-009 | The state is what the app knows of every conversation |
| REQ-022 | The page lists all agents and teams he can evaluate or improve, on two tabs, Agents and Agent Teams (the user, 2026-12-23), with search; own ones and those of packages, the builder too. Drag and click do the same | UC-001 | The Agents and Agent Teams pages list them today |
| REQ-015 | The page works with every agent or team that has the category `agent-builder`. With one, which is the normal case, nothing is to choose. With several, the user chooses; ours is chosen at first. The user chooses the runtime and model the builder works with, once for both ways to start; the last choice is kept. Outside the page a builder is an agent like any other | UC-001 | The category is read and kept by the app today (E-22) |
| REQ-016 | Tests run in two computers that are kept. The builder creates and finds them with its tools, by the way its skill describes; the page has no setup of its own. The user signs in once in each, when the builder asks him | UC-014 | Agents create computers today; one that is kept and has AutoByteus in it is refused: PRE-001. Asking: PRE-002 |
| REQ-017 | During a test the screens of the old and the new computer can be watched in the Computers tab; what the agents did, the builder says and writes | UC-015 | The app shows computers live in its Computers tab (E-17) |
| REQ-018 | The right side is one panel with tabs that can be collapsed like the app's own. On the main page: Agents, Agent Teams, and Computers once there are some. In a conversation that has computers, created there or found again for a later test, the Computers tab is in front without a click, so the screens stand beside the question for the sign-in. The user can ask the builder to prepare the computers before he needs a test | UC-014, UC-015 | Computers tab and collapse button exist (E-17); kept computers are listed there only in the app's own window |
| REQ-019 | The builder improves without an app release: a change in its GitHub package reaches the page with the package's update. The page knows nothing about how the builder creates or evaluates | UC-001 | Package updates exist (E-20) |
| REQ-021 | The package can put another agent, or a team instead of an agent, in the builder's place. New pieces of work then go to it, with the same app. Earlier conversations stay readable | UC-001, UC-009 | Architecture phase |
| REQ-020 | When the package is missing, the page adds it with one click | UC-016 | Importing a GitHub package exists (E-20) |
| REQ-010 | Pieces of work stay until the user deletes them, and survive a restart of the app. They are listed in the place, not in Workspaces | UC-009, UC-011 | Runs an application starts are left out of Workspaces today (E-12) |
| REQ-011 | What was tested is kept with the piece of work, so a later test can compare with it, also without Git | UC-009 | A definition is a folder of files (E-08) |
| REQ-012 | Before test runs, the user knows what is missing: the Computer Engine, a key, or tools that do not exist in a computer | UC-008 | The refusals name the reason (E-06); E-04 |
| REQ-013 | Test runs use the runtime and model the agent normally runs on; when none is saved for it, those of the builder. Old and new use the same, and the result names it. The user can name another in the conversation | UC-005 | Only 2 of our 29 agents and teams save one in their package (E-22) |

## Acceptance Criteria

| ID | REQ | UC | Observable Expected Outcome |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | UC-001 | The place is in the menu, and on a node with the package the first message can be sent at once |
| AC-002 | REQ-003, REQ-005 | UC-003 | From "I want an agent that …", a new agent stands under Agents and answers in a chat, without the user editing a file or form |
| AC-003 | REQ-004, REQ-022 | UC-002 | Every agent and team of the node is in the list. Dragging or clicking one and sending is enough to get, without typing, a result and the question whether to keep a new version. Nothing runs before he sends |
| AC-004 | REQ-007 | UC-002 | After an evaluation, the agent's own memory, runs and workspaces on the node are unchanged |
| AC-005 | REQ-006 | UC-006 | Until the user keeps a new version, the agent's files are unchanged; after his yes they are the new version |
| AC-006 | REQ-008, REQ-013 | UC-005 | From the builder's answer the user reaches every test run's output, old next to new, and sees the model |
| AC-007 | REQ-009 | UC-007 | With one test running, the user creates another agent, and a second test waits and then runs by itself; each shows its state |
| AC-008 | REQ-010 | UC-009 | After a restart every piece of work is there and can be continued; none is in Workspaces |
| AC-009 | REQ-011 | UC-009 | After the user changed an agent evaluated before, "test it again" compares it with what was tested then |
| AC-010 | REQ-012 | UC-008 | Without the Computer Engine or a key, creating works, and a wanted test names what is missing and where to set it up |
| AC-014 | REQ-019 | UC-001 | After a changed text of the builder is merged in its repository and the package is updated, the next piece of work uses it, with the same app version |
| AC-016 | REQ-021 | UC-001 | A package version that names a team instead of an agent: the next piece of work goes to the team, with the same app version, and the earlier conversations still open |
| AC-018 | REQ-023 | UC-002, UC-003 | On a computer that has only the downloaded app and no developer tools, a person creates an agent, gets it evaluated and keeps an improved version |
| AC-015 | REQ-020 | UC-016 | On a node without the package, one click adds it, and the first message gets an answer |
| AC-012 | REQ-016 | UC-014 | On a node with a subscription and no key, the first test asks for the sign-in in both computers, then runs; the second test asks for nothing |
| AC-017 | REQ-018 | UC-014 | From "Needs you" one click shows the question for the sign-in and both computers' screens, each with the sign-in page open in it; after signing in there and writing back, the test starts |
| AC-013 | REQ-017 | UC-015 | During a comparison both screens are visible in the Computers tab |
| AC-011 | REQ-015 | UC-001 | With one builder on the node, the opening page has no choice of a builder. With a second one it has, ours is chosen, and the first message goes to the chosen one. In Agents, New chat and @ the Agent Package Creator is found as today |

Verification intent is completed after the design, with real runs for AC-002, AC-004, AC-005, AC-007 and AC-009.

## UI, Interaction, And Experience Requirements

- Applicable: Yes. The Product Team designs it: [product-design-request.md](product-design-request.md).

## Data Continuity

- New data only: which conversations belong to the place, and their kept files, on the node. No existing data changes.

## Decisions

| ID | Question | Reasoning | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Where does it live? | Its own menu item | User proposed, Solution Designer | Decided |
| DEC-002 | Ready-made agent or the user's own? | Only the ready-made one. "If it's agent builder, then it shouldn't be like a user is allowed to select a lot of other things". Replaces the earlier choice of an own evaluator | User, 2026-12-23 | Decided |
| DEC-003 | Does the place also create agents and teams? | Yes. "Agent creation and evaluation should be together" | User, 2026-12-23 | Decided |
| DEC-004 | Forms and pages, or a conversation? | A chat page with the builder, like New chat, and all agents beside it. The user tried a page with two boxes and a work list (SR-019 to SR-022) and came back to the chat | User, 2026-12-23 | Decided |
| DEC-005 | Several at the same time? | Yes, each its own conversation (REQ-009) | User, 2026-12-23 | Decided |
| DEC-006 | Where do test runs happen? | In computers, old and new in separate ones | User, 2026-12-23 | Decided |
| DEC-007 | The Agent Package Creator alone, or its Team? | The package decides, and can change it later (DEC-020). The user talks to one either way: a team answers through its coordinator | Solution Designer | Decided |
| DEC-008 | Does the builder change an existing agent by itself? | No. It asks first (REQ-006) | Solution Designer | Decided |
| DEC-009 | How long does an evaluation take? | It can take an hour or more (E-11) | Solution Designer | Decided |
| DEC-010 | The name of the place | **Agent Builder**, for the menu item and the page. The user: "great name, agent builder" | User, 2026-12-23 | Decided |
| DEC-011 | Is the builder internal, built into the app? | No. It is the Agent Package Creator from the GitHub package, like any other agent. Built in, each improvement would need an app release; it had 57 commits in 60 days (E-20). Replaces my recommendation of an internal agent | User, 2026-12-23 | Decided |
| DEC-012 | Which computers? | Two kept ones, signed in once each, as the user described here and in autobyteus-924 (its option E). An API key stays possible instead of the sign-in | User, 2026-12-23 | Decided |
| DEC-013 | How many tests at the same moment? | Two signed-in computers serve one comparison. Recommendation: one pair first; other tests wait and start by themselves, while creating and writing new versions go on in parallel. A second pair means two more sign-ins and uses all 4 computers (E-15) | User | Needs user |
| DEC-014 | Who prepares the two computers, and when? | The builder, with its own tools and skill, when a test is first wanted or when the user asks. Then it knows what it made, can ask for the sign-in and check it. The page's own setup steps are dropped; one click less | User, 2026-12-23 | Decided |
| DEC-015 | What are the two computers called in the Computers tab and in Settings? | "Agent Builder - old version" and "Agent Builder - new version": the user sees whose they are. The product allows letters, digits, spaces, `'` and `-` in such a name, no colon | Solution Designer | Decided |
| DEC-016 | Does 927 need more from the request than 54's draft gives (a button to a place, several actions, ending by itself)? | No. The description names what to do, the computers' screens are one click away on the page, and the user writes back when he is done. My three wishes to 54 are withdrawn: one form for all agents, decided once by the user | Solution Designer | Decided |
| DEC-017 | Automatic updates of the builder's package? | Today they are off by default; the user is only told that an update exists (E-20). Recommendation: adding the package from this page also turns them on, and the page says so | Solution Designer | Recommended to the user |
| DEC-018 | Where is the new version of an agent from a GitHub package kept? | As the user's own copy; the package's agent stays as it is. A package update replaces the folder, and with automatic updates it would replace his version without asking (E-08, E-20). In a package linked from a local folder, the files there are changed, as today | Solution Designer | Decided |
| DEC-019 | Does the page have special cards for an evaluation (progress, verdict, old beside new)? | No. With them the app has to know how the builder evaluates, and a change of its method needs an app release. For the same reason no card for a created agent, no answer buttons of its own, no own place for the computers. Cost: less polish. The user's answer to the recommendation: "Exactly" | User, 2026-12-23 | Decided |
| DEC-020 | How does the page find the builder, when the agent may become a team later? | By its category, `agent-builder`, in the top block of `agent.md` or `team.md`. No new field, and the app keeps the category when it saves. Moving it from an agent to a team needs one edit on GitHub. Replaces my proposals of an entry in the package and of a field `job` | User, 2026-12-23 | Decided |
| DEC-021 | What if several have this category? | The user chooses ("as many as there are … user can select"); he expects that ours is normally the only one. Narrows DEC-002: still no choice while there is one | User, 2026-12-23 | Decided |
| DEC-022 | How does he see and choose what he can evaluate, when the page is a chat? | From the list on the right, by dragging it into the chat or by a click. The page stays thin (REQ-019): it knows an agent, an order and a state, nothing about evaluating | User, 2026-12-23 | Decided |
| DEC-023 | How does the user get to a screen large enough to sign in? | In the panel a screen is about a quarter of its size: readable only when enlarged. Today that is two clicks, and the way back is hidden at the top edge. Recommendation: a click on the picture opens it large and in control, and the bar with the way back stays. It changes the Computers tab for every conversation | User | Needs user |
| DEC-024 | Where do test runs happen, so that every user can evaluate with his subscription? | The user: "think about ways that don't involve creating another computer; the evaluation can be completely done inside the application itself". Passing the Mac's login to computers (relay) is forbidden by Anthropic for a shipped feature (924). Recommendation: two temporary copies of the app's own server on the same computer, each with its own data folder, using the runtimes and logins that are there (E-27); no download, no second sign-in. Computers stay for agents from strangers. Would replace DEC-006, DEC-012, DEC-014, REQ-016 to REQ-018 and PRE-001 | User | Needs user |

IDs were assigned anew in SR-004; earlier meanings are in the Git history of this file.

## Architecture Phase Input

- The Agent Package Creator's way of working (repositories, branches, pull requests, a private-information check) does not fit a person
  without Git. What it does for him is a change in `autobyteus-agents`, not in the app.
- `agent-builder` as a category is the only thing page and package agree on (DEC-020). Only agents and teams of the top level count, not the
  members inside a team: the Creator Team's reviewer has the same category as the Creator today. Which one is ours, also from a local folder.
- "Needs you" is right only when the builder asks with the request of PRE-002, for each question: sign-in, questions while creating, keep or
  not. A question as a plain message looks finished. This is a change in the builder's package.
- "Working" has to include what the builder waits for: while the agents work in the computers, the builder itself can be idle.
- What a conversation does when its agent is no longer in the package (REQ-021).
- How the own copy of a package agent is made and named (DEC-018), also when a team refers to that agent.
- How the place knows a piece of work's state, its test runs and outputs; the smallest stored record, contract first (rule 13).
- Between two tests the kept computers must hold nothing of the earlier one except the sign-in (924 E-09, E-10).
- A signed-in computer holds the login, and the tested agent can read it (924 R-1): what this means for agents from strangers.
- Which copy counts: a user can have the package from GitHub, as a local folder, or twice.
- Two pieces of work want the same two computers: who takes them and how the other one waits, now that agents hold them.
- Waiting for a free computer; stop; what a restart does to a piece of work; whether an app update should wait.
- The evaluator always uses computers here, never an app instance from the source code (REQ-023); its helper scripts need `node` and `python3`.
- To try before the design is final: a person without Git creates, tests and improves an agent with these skills.
