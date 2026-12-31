# Requirements Document

## Document Status

- Status: **parts 1 and 2 delivered; part 3, the page Agent Builder (DEC-050), is `Approved`** (DEC-064). Part 1, the test tools: `Approved` and delivered, [design-spec.md](design-spec.md)
- Current solution revision ID: SR-088 (part 3 approved in SR-084, designed in SR-085, design corrected in SR-086; the design of part 1 is that of SR-054)
- **Release of part 3: required**, a new beta after it is built and tested (the user, 2026-12-31, DEC-064). Not a stable release
- Release of part 1: done, `v1.5.22-beta.9`, 2026-12-30. It was required: one new beta of AutoByteus with part 1, as soon as part 1 is in `personal` (the user, 2026-12-30, DEC-041). Not a stable release
- Package identifier: `agent-evaluation-place-927`
- Request / ticket: autobyteus-927
- Requested by: `/project_task_manager`, on the user's words of 2026-12-23; since SR-004 on his words in this conversation
- Requirements owner: Solution Designer
- Date: 2026-12-23
- Approved by and reference: **part 1** by the user, 2026-12-29, in this conversation, after reading and questioning the design: "since you validated send for review". He had been told that sending it
  means yes to the account in use (DEC-032) and to the order of the parts. Part 2 by the user, 2026-12-30 (DEC-043, DEC-044). Part 3 by the user, 2026-12-31 (DEC-064)
- Behavior-defining supplements: the Product Team's `ui-ux-spec.md` (design ticket `evaluations-927`, approved as `92af6daf`, finalized in `autobyteus-web-design`, `personal` at `623d5625`, `tickets/done/evaluations-927/`),
  checked against this document in SR-084. The first brief, now old: [product-design-request.md](product-design-request.md)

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

> "The evaluation can be completely done … inside the application itself." On two temporary copies of the app's server: "That's really,
> really good idea. … We don't have to use a second account … always use the default account. … If this approach works, I guess we can
> use this approach, as long as the data folder can be customized." (Shortened; replaces the two computers of the earlier words above)

> With a picture of New chat: "I would personally still use this kind of UI, but … it's Agent Builder. … If there's no agent or agent team
> with the agent builder category, they just show that there's currently no agent … you have to install the agent package." (Shortened)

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
  Agent Package Creator Team (the user, 2026-12-23).
- **Evaluation instance:** a second, temporary start of the app's own server on the user's computer, without a window, with its own empty data
  folder. One runs the old version, one the new. It uses the runtimes and the login that are already there, and is removed after the test.
- **A piece of work:** one conversation there, about one agent or team: creating, evaluating, improving, in any order.

## Parts

Agreed with the user on 2026-12-29, after his question whether the tools can come first. Each part is useful without the next one.

| Part | What | Requirements |
| --- | --- | --- |
| 1. Test tools (app) | Two tools: start and stop an evaluation instance | REQ-007, REQ-012, REQ-013, REQ-016, and of REQ-009 and REQ-023 what concerns the instances; AC-012, AC-013, AC-023, AC-025 |
| 2. The builder's skill (`autobyteus-agents`), **done** | Evaluates with these tools, without our source code | REQ-002, REQ-003, REQ-006, REQ-008, REQ-011 as the builder does them today; REQ-023 as far as evaluating goes. Windows checked (SR-064). Not in this ticket: REQ-025 and the rest of REQ-023 (DEC-048) |
| 3. The page (app), **open** (DEC-050) | Agent Builder | the others |

**In scope for part 1 as well: a new beta** (DEC-041), so that the user can give the two tools to an agent in his installed app and try them. The Task and this ticket stay open for parts 2 and 3.

## Use Cases

"Current" for every `New` row: no current supported behavior in the app; the nearest today is a chat with the Agent Package
Creator (E-03). All are `Supported Normal Scenario`; the basis is the user's direction above unless named.

| UC ID | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status |
| --- | --- | --- | --- | --- |
| UC-001 | A person opens the place | Sees a chat field like in New chat, and beside it all his agents and teams. Starts by dragging or clicking one into the chat, or by writing what a new one should do | - | New |
| UC-002 | He wants an existing agent or team evaluated or improved | Drags it into the chat field, or clicks it; can write what should be better; sends. The builder works to the end without talk: evaluates, improves where it finds a reason, compares old and new, says the result. It asks only what only he can decide, such as whether to keep the new version | UC-008 | New |
| UC-003 | He wants a new agent or team | Says in his own words what it should do. The builder asks what it must know, creates it, evaluates and improves it, and adds it when it is finished. It is then under Agents or Agent Teams like any other, and in the page's list. He can have it earlier when he says so | Its files do not load: the builder repairs them before it says it is done | New |
| UC-004 | He follows the work | In the conversation: what the builder does now, which test runs are done, its questions, which he answers there | - | New |
| UC-005 | He reads the result of an evaluation | In the conversation: the verdict in words first, a short why, what was not tested. The test runs' outputs open from there; for old against new, both next to each other | - | New |
| UC-006 | He wants the agent improved, after a result or from the start | The builder writes a new version, tests old against new, says better, no difference or worse, and asks whether to keep it. Until he says yes, his agent stays as it was | Not better: said; nothing changes. No test possible: he can keep the new version without a comparison, or keep the old one | New |
| UC-007 | He has several pieces of work at the same time | Each is its own conversation. He sees which are working and which have answered, and moves between them | An evaluation instance cannot start, for example too little memory: the builder says so and tries later | New |
| UC-008 | Test runs are not possible on this node (E-06, E-07) | Creating still works. When a test is wanted: what is missing, and where to set it up | - | New |
| UC-009 | He comes back later | Earlier pieces of work are there and can be continued, such as "I changed it, test it again" | The app was restarted during test runs (E-06): the work says so and can go on | New |
| UC-010 | He compares versions he names, such as a branch and main (E-02) | Names them in the conversation; the result uses these names | Not found: the builder asks | New |
| UC-011 | He stops or deletes a piece of work | Stop ends the test runs. Delete removes the conversation, after a confirmation, as everywhere in the app; agents, teams and files in the workspace stay (DEC-062) | Working: stop first | New |
| UC-012 | An agent is asked in a normal chat to create or evaluate | Same as current | Same as current | Passing through |
| UC-014 | The first test on this node | The builder starts the two evaluation instances itself. The user signs in nowhere and sets up nothing: the instances use the login the app uses for its agents. Afterwards they are removed with their data | No login on this computer for the runtime: UC-008 | New |
| UC-016 | A person opens the place on a node where no agent or team has the category | One sentence says that Agent Builder needs the AutoByteus agent package, with a link to it on GitHub, where he sees what is in it. A second link opens Agent Packages in Settings with the address filled in; he imports it there himself. Back on the page he can start | The import fails: Settings says so, as today | New |
| UC-015 | He wants to know what happens in a test | The builder says in the conversation what each version does and did; the outputs open from there | - | New |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case |
| --- | --- | --- |
| A form for a new evaluation, a list with verdicts, a separate result page | Rejected | The user: "It's not like a list of tons of stuff" |
| Evaluations on a schedule, or a suite over all agents in one start | Unclear | Not asked for. Several at once is UC-007 |
| A numeric score or a ranking | Unclear | No evidence that a score from one or two runs means anything; our reports use words (E-02) |

## Scope Guardrail

- **Out of scope:** Agent Orgs; the phone; importing old reports; showing here what other chats created or evaluated;
  publishing to GitHub from here; a second builder inside the app; tests in computers and the sign-in there (autobyteus-924);
  another account in a test than the one in use in the app (DEC-032); browser tools in a test (the user, 2026-12-23).
- **Non-goals:** proof that a verdict is right. It is an agent's judgement, shown with the outputs.
- **Preserved:** UC-012; Agents and Agent Teams with their own New buttons and forms; the Agent Package Creator in a normal chat and as a receiver of other agents' work.
- **Project rule files:** DESIGN.md, TESTING.md and RELEASE.md are not changed.

### Prerequisites

| ID | Finding And Evidence | Blocks | Sent To / Task Key | Status |
| --- | --- | --- | --- | --- |
| PRE-001 | Kept computers with a sign-in of their own (autobyteus-924) | Nothing any more: tests run in evaluation instances (DEC-024) | `/project_task_manager`; autobyteus-924 | No longer a prerequisite |
| PRE-002 | A tool with which an agent asks the user for something (autobyteus-54) | Nothing any more: the user dropped it on 2026-12-23. The builder asks in plain text, as agents do today | - | Dropped |

## Requirements

| ID | Requirement | Use Cases | Feasibility Evidence |
| --- | --- | --- | --- |
| REQ-001 | The place has its own entry in the main menu and opens ready to talk. Its middle is the New chat page: the same message field with files, workspace, approval, model and effort; the title is Agent Builder, and below it stands who does the work: "by" and the name of the agent or team with the category (DEC-026). At the top of the page, on plain white and without drawings, two words, each with one short sentence, always say what one can do here: create and improve. Title and message field stay together in the middle (DEC-027, DEC-052 to DEC-054) | UC-001 | N/A |
| REQ-002 | One ready-made builder there creates, evaluates and improves agents and teams. The app has no copy of it and does not name it: the category `agent-builder` says which one it is | UC-002, UC-003, UC-006 | The Agent Package Creator does all three today (E-13); the app can talk to an agent and to a team |
| REQ-003 | Creating and evaluating are steps of the same conversation, in any order | UC-003, UC-006 | E-13 |
| REQ-004 | There is one chat field for everything. Evaluating and improving an existing agent needs no typing: put it into the field and send. The page then gives the builder one fixed order with the agent's name and the wish to be asked before a new version replaces the old one (DEC-061), and with it what he wrote, if anything; his words come first when they differ from the order, for instance "change nothing". A new agent begins with what he writes there. The conversation then opens, and he goes on writing there when he wants | UC-001 to UC-003 | E-02; the builder works a task to the end today (E-13) |
| REQ-005 | An agent or team created here is the user's own and appears under Agents or Agent Teams without a restart | UC-003 | A definition written into a watched folder appears by itself (E-14) |
| REQ-006 | An existing agent changes only after the user says yes to the new version | UC-006 | Own agents: files in his folder. Agents of a GitHub package: his own copy (DEC-018) |
| REQ-025 | **Not in this ticket (DEC-048).** Improving an agent or team begins with how it worked for this user: the builder reads its earlier conversations on this node, for a team also how the members handed over work, and says what it found there. It looks first for the user's feedback (what he corrected or asked for again: with a good skill he would not have to), then for where the agent struggled and needed several tries until it worked. Without earlier conversations it says so and goes on with tests (the user, 2026-12-24) | UC-002, UC-006 | The app keeps a catalog of each agent's runs (`memory/episodic/index.md`); `search_memory` alone also brings other agents' runs and has no index on a fresh node (found 2026-12-30). Today the skill reads them only when asked: a change in `autobyteus-agents` |
| REQ-026 | Below the message field in the main area stand sample questions, for people who do not know what they can create or improve: whole sentences as a person would say them, which read as text, not as buttons and not as links: dark, in the app's normal font, with space above them; under the mouse and when pressed the whole line gets a soft grey ground (DEC-053 to DEC-056). Without an agent in the field: for creating. With one: for improving it; for a team also what concerns its members. Four are seen, "More" shows the others. First comes learning from the feedback he gave, then where it struggled, then whether its instructions are clean. A click writes the sentence he sees into the field, where he can change it; it never sends and never deletes what he wrote himself (the user, 2026-12-24 and 2026-12-28) | UC-001 to UC-003 | N/A |
| REQ-027 | **Withdrawn (DEC-057).** It was: the tab Builder shows the builder's steps and its published files in a conversation | N/A | E-34 |
| REQ-007 | A test never uses the user's AutoByteus data, memory or running agents. Old and new run at the same time, in two evaluation instances with separate data folders | UC-002, UC-006 | Tried: E-28 |
| REQ-023 | Creating, evaluating and improving need only the downloaded app and the login or key its agents use: no Computer Engine, no source code of AutoByteus, no Git repository, no test vault. `python3` may be assumed (DEC-047) | UC-002, UC-003, UC-006 | Evaluating and improving an agent outside Git worked this way (E-32); its other scripts need `python3`, which is accepted |
| REQ-008 | A result has a verdict in words, a short why, the outputs of the test runs, and what was not tested; no number as a grade. The builder gives it in the conversation, with a link to the page it wrote (DEC-057) | UC-005 | E-02; the app shows Markdown and HTML files an agent wrote (E-21) |
| REQ-009 | Several pieces of work go on at the same time, each with the state every conversation has: working or not (DEC-016). Each comparison has its own two evaluation instances | UC-007 | DEC-013; an instance uses about 300 MB of memory, without its agents (E-28) |
| REQ-014 | Each piece of work is a conversation like any other. They are listed under Agent Builder with their state, so that he finds the one that needs him from every page | UC-002, UC-004, UC-009 | The state is what the app knows of every conversation |
| REQ-022 | On the main page the tab Builder is the list of all agents and teams he can evaluate or improve, also while one is in the field, Agents and Agent Teams apart (the user, 2026-12-23), with search; own ones and those of packages, the builder too. Drag and click do the same | UC-001 | The Agents and Agent Teams pages list them today |
| REQ-015 | The page works with every agent or team that has the category `agent-builder`. With one, which is the normal case, nothing is to choose. With several, the user chooses; ours is chosen at first. The user chooses the runtime and model the builder works with, once for both ways to start. The page keeps his last choice of builder, runtime and model. Outside the page a builder is an agent like any other | UC-001 | The category is read and kept by the app today (E-22) |
| REQ-016 | The builder can start an evaluation instance, put a version of an agent or team into it, talk to it there as a user would, read what it did and wrote, and remove the instance, without asking the user. The app starts and removes an instance for it, through a tool; in it the builder works as the evaluator does today and calls the API (the user, 2026-12-23 and 2026-12-24; E-30, E-34; DEC-029). One call makes one instance. An instance that nobody uses any more does not stay, also after a restart of the app. Nothing of an instance is written into the app's own data folder; what the builder wants to keep, it copies out before the instance goes (DEC-034, DEC-036) | UC-014 | Each step tried by hand with the downloaded app (E-28); done in every evaluation today with our repository (E-30) |
| REQ-017 | What the tested agents did, the builder says and writes. The page has no view of an evaluation instance | UC-015 | E-21; DEC-019 |
| REQ-018 | The right side is the app's own. On the main page its tabs (Files, Terminal, Activity and the others) have one more, Builder, first and open from the start. A conversation of the Agent Builder has the same right side as any other conversation, without the tab Builder (DEC-057). Nothing of the other tabs is lost. Its own button collapses and opens it; there is no second panel (the user, 2026-12-24 and 2026-12-28) | UC-001, UC-004 | The tabs and the button exist; New chat has them too, closed at first (E-35) |
| REQ-019 | The builder improves without an app release: a change in its GitHub package reaches the page with the package's update. The page knows nothing about how the builder creates or evaluates | UC-001 | Package updates exist (E-20) |
| REQ-021 | The package can put another agent, or a team instead of an agent, in the builder's place. New pieces of work then go to it, with the same app. Earlier conversations stay readable | UC-001, UC-009 | Architecture phase |
| REQ-020 | When no agent or team has the category, one sentence in place of the message field says which package is needed and leads to it on GitHub and to Agent Packages in Settings, with the address filled in. The page itself installs nothing | UC-016 | Importing a GitHub package exists there (E-20); the package is public |
| REQ-024 | The page follows the kind of the builder, as New chat does (the user, 2026-12-24). An agent: one runtime, model and effort. A team: the same field sets them for all members, and the line below it lets the user give a member its own; after sending, the app's normal view of a team opens, and he writes to the coordinator. The conversation's row in the left menu shows a single agent as an agent and a team as a team, as the app's run rows do; the members stand below the open one and can be opened (DEC-059, DEC-063) | UC-001, UC-004 | All of it exists in New chat (E-33) |
| REQ-010 | Conversations stay until the user deletes them, and survive a restart of the app. They are listed in the place, not in Workspaces | UC-009, UC-011 | Runs an application starts are left out of Workspaces today (E-12) |
| REQ-011 | What was tested is kept in the files of the conversation's workspace, which Delete does not touch (DEC-062), so a later test can compare with it, also without Git | UC-009 | A definition is a folder of files (E-08) |
| REQ-012 | When a test is not possible, the user knows what is missing: a login or key, or a tool that does not exist in an evaluation instance. A test uses the account that is in use in the app, never another one (DEC-032) | UC-008 | E-28, E-38 |
| REQ-013 | Test runs use the runtime and model the agent normally runs on; when none is saved for it, those of the builder. Old and new use the same, and the result names it. The user can name another in the conversation. This works for every runtime the app has: Claude, Codex, Antigravity, Grok, DeepSeek Harness and AutoByteus with an API key (the user, 2026-12-29) | UC-005 | Only 2 of our 29 agents and teams save one in their package (E-22) |

## Acceptance Criteria

| ID | REQ | UC | Observable Expected Outcome |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | UC-001 | The place is in the menu, and on a node with the package the first message can be sent at once. A person who sees the page for the first time can say at a glance how to create an agent or team and how to improve one |
| AC-002 | REQ-003, REQ-005 | UC-003 | From "I want an agent that …", a new agent stands under Agents and answers in a chat, without the user editing a file or form |
| AC-003 | REQ-004, REQ-022 | UC-002 | Every agent and team of the node is in the list. Dragging or clicking one and sending is enough to get, without typing, a result and the question whether to keep a new version. Nothing runs before he sends |
| AC-004 | REQ-007 | UC-002 | After an evaluation, the agent's own memory, runs and workspaces on the node are unchanged |
| AC-005 | REQ-006 | UC-006 | Until the user keeps a new version, the agent's files are unchanged; after his yes they are the new version |
| AC-006 | REQ-008, REQ-013 | UC-005 | From the builder's answer the user reaches every test run's output, old next to new, and sees the model |
| AC-007 | REQ-009 | UC-007 | With one test running, the user creates another agent and starts a second test; both tests give a result, and each conversation shows its state |
| AC-008 | REQ-010 | UC-009 | After a restart every piece of work is there and can be continued; none is in Workspaces |
| AC-009 | REQ-011 | UC-009 | After the user changed an agent evaluated before, "test it again" compares it with what was tested then |
| AC-010 | REQ-012 | UC-008 | Without a login or key for the tested agent's runtime, a wanted test names what is missing and where to set it up |
| AC-014 | REQ-019 | UC-001 | After a changed text of the builder is merged in its repository and the package is updated, the next piece of work uses it, with the same app version |
| AC-016 | REQ-021 | UC-001 | A package version that names a team instead of an agent: the next piece of work goes to the team, with the same app version, and the earlier conversations still open |
| AC-018 | REQ-023 | UC-002, UC-003 | On a computer that has only the downloaded app and `python3`, a person creates an agent, gets it evaluated and keeps an improved version |
| AC-015 | REQ-020 | UC-016 | On a node without the package, opening the page and its links installs nothing. After the user has imported the package in Settings, the page has the message field without a restart, and the first message gets an answer |
| AC-012 | REQ-016, REQ-023 | UC-014 | With a Claude subscription signed in on this computer and no key, the first test runs without asking for anything. After it, the instance and its data folder are gone, and the app's own data folder holds nothing of it. Known limit: a program that a tested agent detached completely goes on, as in the app today (E-45). What the runtimes keep of a test in their own folders, chats included, stays, as after a normal chat (DEC-040) |
| AC-013 | REQ-016 | UC-009 | The app is closed or stopped by force during a test: after the next start no evaluation instance is left running, and the conversation can go on. Known limit (DEC-039): after a force quit of the desktop app while an agent works, the app's own server can go on and the next start fails until it is ended, as in the app today without a test; the instance goes with that server |
| AC-019 | REQ-024 | UC-001 | With the Agent Package Creator Team as builder, the user gives its reviewer another model than the creator, sends, and both run with their own. With a single agent as builder, no line about members is shown |
| AC-020 | REQ-025 | UC-002 | **Not in this ticket (DEC-048).** An agent whose earlier conversations show a repeated mistake is improved without a comment from the user: the builder names the mistake and where it saw it, and the new version is tested for it |
| AC-024 | REQ-025, REQ-026 | UC-002 | **Not in this ticket (DEC-048).** (1) An agent the user corrected the same way in several conversations: the question about his feedback names these corrections with the conversations, and the new version follows them in a test without being told. (2) An agent that needed several tries for the same step: the question about where it struggled names the step and what worked in the end, and the new version does it so at once. (3) An agent with repeated and unneeded text in its instructions: the question about its instructions removes it, and the test shows that it works as well as before |
| AC-021 | REQ-026 | UC-001 to UC-003 | A click on an idea puts its text into the field with the cursor behind it; nothing is sent. Another idea replaces the first while that is unchanged; words of his own stay, and the idea is added below them. An unchanged idea goes when the agent it was for is taken out or replaced. Putting an agent in changes the sentences to those for improving, and it is marked in the list, which stays; taking it out brings back those for creating |
| AC-022 | REQ-018, REQ-022 | UC-001, UC-004 | The tab Builder is on the Agent Builder's main page, first and open; in its conversations and everywhere else it is absent. A conversation of the Agent Builder has the tabs, the first tab and the open or closed right side of any other conversation. Beside the tab Builder all other tabs work as in New chat |
| AC-023 | REQ-016 | UC-014 | An instance that the tool made is gone after the builder removed it, after its conversation was stopped or deleted, after 60 minutes in which nothing happened in it, and after a crash or restart of the app |
| AC-025 | REQ-012, REQ-013 | UC-002, UC-008 | For each runtime of REQ-013 that is ready in the app, an agent answers in an evaluation instance without a new sign-in and without the user entering a key again. The evaluation instance uses the account in use in the app, also an added one. For a runtime that is not ready, the missing login or key is named |
| AC-011 | REQ-015 | UC-001 | With one builder on the node, the opening page names it below the title and has no choice of a builder. With a second one it has, ours is chosen, and the first message goes to the chosen one. In Agents, New chat and @ the Agent Package Creator is found as today |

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
| DEC-004 | Forms and pages, or a conversation? | The New chat page with the title Agent Builder, and all agents beside it. The user tried a page with two boxes and a work list (SR-019 to SR-022) and came back to the chat | User, 2026-12-23 | Decided |
| DEC-005 | Several at the same time? | Yes, each its own conversation (REQ-009) | User, 2026-12-23 | Decided |
| DEC-006 | Where do test runs happen? | Replaced by DEC-024 | User, 2026-12-23 | Replaced |
| DEC-007 | The Agent Package Creator alone, or its Team? | The package decides, and can change it later (DEC-020). Now its Team: the user had its category set to `agent-builder` on `main` of `autobyteus-agents` (`3342df0`). He talks to its coordinator | User, 2026-12-23 | Decided |
| DEC-008 | Does the builder change an existing agent by itself? | No. It asks first (REQ-006) | Solution Designer | Decided |
| DEC-009 | How long does an evaluation take? | It can take an hour or more (E-11) | Solution Designer | Decided |
| DEC-010 | The name of the place | **Agent Builder**, for the menu item and the page. The user: "great name, agent builder" | User, 2026-12-23 | Decided |
| DEC-011 | Is the builder internal, built into the app? | No. It is the Agent Package Creator from the GitHub package, like any other agent. Built in, each improvement would need an app release; it had 57 commits in 60 days (E-20). Replaces my recommendation of an internal agent | User, 2026-12-23 | Decided |
| DEC-012 | Which computers? | None any more (DEC-024) | User, 2026-12-23 | Replaced |
| DEC-013 | How many tests at the same moment? | Each conversation has its own two instances: they need no sign-in, so the reason for waiting is gone. The user wants several at once (DEC-005). The design sets a limit of 6 instances at once, that is three comparisons, because each needs about 300 MB without its agents. A seventh is refused and the builder tries later | Solution Designer | Decided |
| DEC-014 | Who prepares a test, and when? | The builder, with its own tools, when a test is wanted. The user prepares nothing | User, 2026-12-23 | Decided |
| DEC-015 | Names of the two computers | No computers any more (DEC-024) | Solution Designer | Withdrawn |
| DEC-016 | How does the builder ask, and how does the user see that it waits for him? | In plain text. The list in the left menu shows the two states every conversation has: working or not. An own state "needs you" is dropped: without a tool for asking (PRE-002) the app cannot tell a question from a finished answer, and in both cases the user looks. Since autobyteus-1016 an agent can ask with the app's own tool; if the builder does, its row shows the hand, as every row does. The page adds nothing | Solution Designer | Decided |
| DEC-017 | Automatic updates of the builder's package? | As for every package: the user's own setting, off by default, and he is told about an update (E-20). The page installs nothing any more, so it changes no setting either | Solution Designer | Decided |
| DEC-018 | Where is the new version of an agent from a GitHub package kept? | As the user's own copy, a second agent with the name "<name> (improved)"; the package's agent stays as it is. A package update replaces the folder, and with automatic updates it would replace his version without asking (E-08, E-20). In a package linked from a local folder, the files there are changed, as today | Solution Designer | Decided |
| DEC-019 | Does the page have special cards for an evaluation (progress, verdict, old beside new)? | No. With them the app has to know how the builder evaluates, and a change of its method needs an app release. For the same reason no card for a created agent, no answer buttons of its own, no own place for the computers. Cost: less polish. The user's answer to the recommendation: "Exactly" | User, 2026-12-23 | Decided |
| DEC-020 | How does the page find the builder, when the agent may become a team later? | By its category, `agent-builder`, in the top block of `agent.md` or `team.md`. No new field, and the app keeps the category when it saves. Moving it from an agent to a team needs one edit on GitHub. Replaces my proposals of an entry in the package and of a field `job` | User, 2026-12-23 | Decided |
| DEC-021 | What if several have this category? | The user chooses ("as many as there are … user can select"); he expects that ours is normally the only one. Narrows DEC-002: still no choice while there is one | User, 2026-12-23 | Decided |
| DEC-022 | How does he see and choose what he can evaluate, when the page is a chat? | From the list on the right, by dragging it into the chat or by a click. The page stays thin (REQ-019): it knows an agent, an order and a state, nothing about evaluating | User, 2026-12-23 | Decided |
| DEC-023 | A screen large enough to sign in | No sign-in any more (DEC-024) | Solution Designer | Withdrawn |
| DEC-024 | Where do test runs happen, so that every user can evaluate with his subscription? | In two temporary evaluation instances on the same computer, on the login that is there (which account: DEC-032). Passing the Mac's login to computers (relay) is forbidden by Anthropic for a shipped feature (924). Tried with the downloaded app: E-28. Accepted by the user: the tested agent also sees the Claude skills and hooks of this computer, as every agent of the app does. The tested agent works on the user's computer with his rights, as every agent does; it is no protection against an agent from a stranger. Replaces DEC-006 and DEC-012 | User, 2026-12-23 | Decided |
| DEC-025 | Does the page install the missing package with one click? | No. The user: "it installs our agent package and then the user doesn't know what has been installed, then they feel scared". A sentence, and the user imports it himself where he sees what it is | User, 2026-12-23 | Decided |
| DEC-026 | Does the page say who the builder is? | Yes, always, in small text below the title: "by Agent Package Creator Team". The title stays Agent Builder: it is the name in the menu, says what one can do there, and stays when the builder changes. The user asked for more transparency and chose this over the team's name as the title | User, 2026-12-24 | Decided |
| DEC-027 | Does the page explain itself? | Yes, because without it a user asks why there is a second chat: two small diagrams side by side at the top of the page, each with its word and sentence in a stylish font; title and field stay in the middle. They are always there, also without a builder. Create: "Describe your task and get an agent or agent team." Improve: "Drag and drop an agent or agent team. Say what bothers you, or let it decide." Nothing more: "Nobody wants to read so many words". No cards: "It makes people feel … I can click it". Diagrams, drawn in the code: "some kind of infographics" | User, 2026-12-24; the last parts told to the Product Team's designer | Decided; the drawings are replaced by DEC-052, the font by DEC-053 and DEC-054 |
| DEC-028 | Typical orders to click? | Yes: a click fills the field and he can change the text (REQ-026). First as three buttons below the field; since 2026-12-28 more of them, whole sentences. Tried in the tab Builder at the right, then moved back below the field in the main area ("put the question at the bottom of the main chat area, like earlier"). Sentences like questions, no boxes and no short labels: "looks like a button user can click instead of like questions or ideas" | User, 2026-12-24 and 2026-12-28 | Decided; the words are proposed |
| DEC-029 | Who starts the evaluation instances? | The app, through a tool for one instance per call: it knows its own path on every system, cleans up after a crash, and the user does not read commands. Replaces the script in the skill (DEC-024 stays otherwise) | The user's idea, 2026-12-24; recommended by the Solution Designer | Decided with the user's direction to build these tools (2026-12-29) |
| DEC-032 | Which account does a test use? | The one in use in the app for each runtime, also an added one. Narrows DEC-024 ("only the default account"), which came from the wish that a test needs no second account and no sign-in; that stays true. The user asked on 2026-12-29 that it works with his two accounts; tried in E-38 | User, 2026-12-29, with the approval of part 1 | Decided |
| DEC-033 | How does an evaluation instance get the API keys? | The app puts the keys in use into the instance's own Key Vault; they are deleted with it. Not the sharing of the Key Vault: that would have to be on for the whole app, and does not work when the app itself takes its keys from another node (E-41) | User, 2026-12-29: "you can copy" | Decided |
| DEC-034 | Where is the data of an evaluation instance? | In a private temporary folder outside the app's data folder, deleted at the end. The user: "It's not in our production data folder, right? … similar to how the test instance works" | User, 2026-12-29 | Decided |
| DEC-036 | When does a forgotten instance go? | When its conversation ended, or after 60 minutes in which nothing happened in it. All its data goes with it, so the tools tell the builder to save results as soon as a run ends | Solution Designer | Decided |
| DEC-035 | Its name | **Evaluation instance**: says what it is for, and "test instance" already means the isolated app of our software tests | User's idea, 2026-12-29 | Decided |
| DEC-037 | Evidence for AC-025 in part 1: a real provider key copied into an instance | Accepted as not tried; real keys stay out of test instances (TESTING.md, rule 4). Proof instead: every kind of key copied with an invented value; a run on the AutoByteus runtime and one on DeepSeek Harness reach a stand-in with exactly the copied key; and a node that takes its invented keys from a second test node that shares them. Untested: a real provider accepting the copied key. Low risk: the value goes on unchanged, and a refusal would show as the provider's error in a test, without damage | Solution Designer, 2026-12-29 (evidence decision); the user informed | Decided |
| DEC-039 | Must a force quit of the desktop app be repaired before part 1? | No. The app's server and its agents go on after a force quit also without a test, and the user put this off on 2026-10-05 (`busy-quit-shutdown-orphan`, DEC-004). The instance's own part works: it ends with that server. Name it as a limit in AC-013 and give it a Task of its own (FU-004) | The user, 2026-12-30: "Yeah, clean it up … You understand more what you have designed", to a message that asked this and DEC-040 together, both with "I recommend yes". Read as a yes to both, and said so to him | Decided |
| DEC-040 | What may stay of a test in the runtimes' own folders? | **Everything, the chats too.** The user: "for the things we cannot really easily remove. We do not remove … we don't want to add any like a really weird logic … as long as it doesn't influence our product, then that's fine" and "I personally actually want to keep the code clean. For the stuff we cannot control then I don't think it's a good idea to do it." Then, on "we don't add any [odd] code to remove certain stuff … those data doesn't influence us at all", he was asked whether deleting the chats should go as well: "Yeah, clean it up." So the app deletes nothing in a runtime's folder | The user, 2026-12-30, in this conversation | Decided |
| DEC-041 | Is part 1 released before parts 2 and 3? | Yes, as a new beta. The tools are in the app itself, so without a release nobody can put them on an agent. No agent we ship lists them yet, so the beta changes nothing for other users. The Windows PC check stays a condition of part 2 (DEC-038) | The user, 2026-12-30: "for this ticket we need to [release] the new beta … then we can configure the tools. Can you write to like release a new beta in the requirement and send a message to Delivery Engineer?" | Decided |
| DEC-042 | Evidence for AC-025: an added account of Claude or a second account of Grok that is really signed in, in an instance | Accepted as not tried through the tools; neither exists here to test with. Proof instead: added accounts with invented sign-ins reach the instance (API-10), the variables were followed (E-38), and the same way works in the app (ticket 498). Low risk: it would show as a missing sign-in at the first message | Solution Designer, 2026-12-30, on the delivery engineer's note; the user informed | Decided |
| DEC-043 | Who does part 2, and how much of it first? | The Agent Package Creator Team changes its own evaluation skill to use the two tools (REQ-012, REQ-016, REQ-023 as far as evaluating goes). The user: "update evaluation skill … ask the evaluation agent team to update itself, the second ticket". It prepares a pull request; merging waits for the Windows PC (DEC-038). Later: REQ-025 and what else part 2 needs for the page | The user, 2026-12-30 | Decided |
| DEC-044 | Is the evaluation skill merged before the check on a real Windows PC? | Yes. This changes the condition in DEC-038 and DEC-043: the check follows the merge. If the tools fail on Windows, the skill says that the evaluation could not run; the way before needed our source code there | The user, 2026-12-30, after the open Windows check was named to him: "If it's expected, you can send messages that the task finished, it can merge" | Decided |
| DEC-045 | Where is the Windows check done, now that the user's PC is not available? | On a Windows machine of GitHub Actions, if WSL 2 runs there: first a short trial, then start, one run and stop with the published v1.5.22-beta.9. The user's PC stays untouched until he says otherwise. If WSL 2 does not run there, the check waits for the PC; no paid cloud machine without his yes. Left open by a Pass on GitHub: Windows 11 Home itself, and a signed-in person's session | The user, 2026-12-30: "possibly we have to do it to test it in virtual machine if it's possible" (his PC has a fault after an upgrade); the kind of machine: Solution Designer | Decided |
| DEC-046 | The user's Windows PC after all? | **Withdrawn the same day, before anything was changed there (SR-063): another team repairs the upgrade fault on that PC and needs it as it is. DEC-045 holds: GitHub's Windows machine.** First decided: it is used for this check, and the app there may be uninstalled and reinstalled. What the failed upgrade left is saved first, because it can show the fault. GitHub's Windows machines stay the second way: WSL 2 runs there (trial of 2026-12-30) | The user, 2026-12-30: "You can ask API E2E to use our own machine … currently I have a bug. I cannot upgrade, but then the API E2E can help me to uninstall and reinstall … I never use it to run any like a real" | Withdrawn |
| DEC-047 | May the builder need `python3`? | Yes. Its check scripts stay in Python; there is no second way without it. The builder's text does not speak of a missing `python3`: "we basically assume that Python is already there, so you don't have to mention Python stuff like this" (to the Agent Package Creator, the same day) | The user, 2026-12-30: "I think everybody has Python 3 … let's assume that most users already have a Python 3 installed" | Decided |
| DEC-048 | Do improving from earlier conversations (REQ-025) and working without a Git repository (the rest of REQ-023) belong to this ticket? | No. Part 2 ends with the evaluation skill (pull request 250). The builder reads earlier conversations when it is asked, as today; so the sample questions of part 3 (REQ-026) stay true, while its look back without being asked ("What I found" in the design) goes | The user, 2026-12-30, to the Agent Package Creator: "I don't want the second update. Because it doesn't belong to this task. This task is only to update … your skill package. And so that we use … we no longer depend on the source code" | Decided |
| DEC-049 | Is the ticket closed without the page? | Yes. The page becomes a possible Task of its own (FU-010); its design is kept | The user, 2026-12-30, asked whether he still wants the page: "No, the task is already done. The evaluation team has fulfilled the task of updating this agent package to use the two tools and its skill as well" | Replaced by DEC-050 |
| DEC-050 | Does the page go on in this ticket after all? | Yes, as part 3, from the design of 2026-12-28 (`990fc206`) | The user, 2026-12-30: "we still haven't finished with the UI. We should still continue with the UI" | Decided |
| DEC-051 | How do the sample sentences look, and what stands below them in a narrow window? | More noticeable than plain black text, by colour or another font, still no buttons (DEC-028); he chooses from ways the designer shows. The link "Your agents and teams" in a narrow window goes: the button at the top right opens the list | The user, 2026-12-30: "they make it more noticeable … for example, color"; "there's no need to show your agent or team … there was already … a collapse button on the top right corner" | Decided; the look is settled by DEC-053 to DEC-056 |
| DEC-052 | Drawings and coloured ground at the top of the page? | No: a completely white page, Create and Improve as text only, in a font with more style. Replaces the drawings of DEC-027; the words, their place and the title in the middle stay | The user, 2026-12-30: "It makes your eye looks not so clean … if the font itself becomes a little bit more recognizable … maybe we don't need the pictures … We can make it as a completely white background" | Decided; the type is open |
| DEC-053 | Look of Create and Improve, and of the sample sentences? | Create and Improve in the dark serif font (way A of design `43c512d5`). The sample sentences are dark, not blue, lighter in weight, in a font with some style, with more space above them; the colour shows only under the mouse, at the keyboard focus and at the click | The user, 2026-12-30: "you will decide and I'll normally take your what you recommended for me and only a small feedback the the blue words … should be a little be lower … a little bit too highlighted … a little bit lighter but not in blue … still dark, dark font, but a little bit with the styles" | Decided; the user leaves the taste to the recommendation |
| DEC-054 | Font of the sample sentences? | The app's normal font, dark. Replaces "a font with some style" in DEC-053; the rest of DEC-053 holds | The user, 2026-12-30, on seeing them in the serif font: "not so weird fonts? Make the fonts like normal fonts, maybe?" | Decided |
| DEC-055 | How does a sample sentence show that it can be clicked? | Never like a link, because a click opens nothing but writes the sentence into the field: no underline, no blue. At rest a small quiet arrow in front of it; under the mouse a soft grey ground behind the whole line, as in the app's menu. Replaces the colour under the mouse of DEC-053 | The user, 2026-12-30: "normally people use underline to represent that it's a link … How do you get rid of this confusion?"; the solution by the Solution Designer | Decided; the arrow is to be judged on the page |
| DEC-056 | The arrow in front of the sample sentences? | Removed. Plain dark sentences; the line is highlighted in grey under the mouse and when pressed. Replaces the arrow of DEC-055 and "show at once" of DEC-051; no blue and no underline holds | The user to the designer, 2026-12-30: "remove that arrow and when I click it, you just highlight it. That's it. … just follow industry" | Decided |
| DEC-057 | Steps and results at the right in a conversation? | No: a conversation of the Agent Builder is a normal conversation, without the tab Builder. The conversation says the same with more detail; no tool for steps exists, the app does not show published files, and the steps would be right only as long as the agent keeps them up to date. Activity, Artifacts and Team already show what happens. On the main page the tab stays: the agents are dragged from it. Replaces DEC-030 and REQ-027 | The user, 2026-12-30, on the steps: "It's kind of really strange … I don't know what to show on the right side to be honest"; to the proposal to take them out: "Yeah, but you investigated how the source code works … it will not work, right?". Read as a yes, and told to him so | Decided |
| DEC-058 | Does the link to old beside new open enlarged at once? | Not in this ticket: a link to a page an agent wrote opens in the tab Files, as everywhere in the app, and the app's button "Maximize view" shows old and new side by side. Opening every such page enlarged would change the whole app; the designer recommends it, and it can be a Task of its own | Solution Designer, 2026-12-30 | Decided |
| DEC-059 | Are the other members of the builder's team shown? | Yes, behind the app's small arrow at the conversation's row, closed at first: simple, and nothing of the app's team view is lost. The row's dot is the highest state of all members, as everywhere | The user, 2026-12-30: "in the chat we only show the package creator, is that right? … Do you think it's good or I don't know? Of course, the UI looks simplified"; answered and told to him by the Solution Designer | Decided |
| DEC-060 | "@" in the field of the first page? | No menu there: a mention tells the builder to delegate to that agent, not to improve it. In the conversation it stays | Solution Designer, 2026-12-30, from the mention rules in `autobyteus-web/docs/chat.md` | Decided |
| DEC-061 | How is REQ-006 kept with the builder as it is? | The page's fixed order asks for it. The builder's skill merges a better version itself unless the user wants to be asked; the order says so without a change of the skill. When he only writes and puts no agent into the field, his own words count, as in any chat | Solution Designer, 2026-12-30 | Decided |
| DEC-062 | What does Delete remove? | The conversation, as the app's delete does today; no files. The workspace can be the user's own folder | Solution Designer, 2026-12-30 | Decided |
| DEC-063 | Is a conversation shown as a team or only as its coordinator? | It follows the builder's kind, by the app's own rule: a single agent as one row; a team with an arrow, unfolded when it is opened and until he folds it, the coordinator selected. Replaces "closed at first" of DEC-059 for the open conversation | The user, 2026-12-30: "if it's a single agent, it should show as an individual agent, but if it's a team, I think it should show as a team"; the way by the Solution Designer | Decided |
| DEC-064 | Does part 3 start, and how does it end? | Yes, with the design `92af6daf`, once requirements and design say the same. After building and testing comes a new beta. The check (SR-084) found the design consistent and seven old passages in this document, now corrected | The user, 2026-12-31: "if it's consistent then I think we can start to work on it right? … after implementing it so we can release a new beta version" | Decided |
| DEC-065 | One conversation took all 6 evaluation instances; the other gave up its test at once (IMP-43). What changes? | The refusal of a full node says what to do: how many of the 6 are this conversation's, stop one of those when its test is done, otherwise wait and try again, and tell the user. The tool's description says that the 6 are for all conversations together. No limit per conversation: it would slow down the usual case, one evaluation alone. No change of the skill (DEC-048): it gives up only for a reason that can't be put right, and a full node passes by itself. This carries out DEC-013, UC-007 and AC-007; no intended behavior changes | Solution Designer, 2026-12-31 | Decided |
| DEC-038 | Evidence for AC-025 in part 1: Windows | Part 1 is delivered on Linux evidence: the server package in a Linux image with the runtimes, and the WSL image's layer on it. **The check on a real Windows PC becomes a condition of part 2**, before we publish an agent that lists the tools: start, one run and stop, under the Windows app. Untested until then: the WSL kernel, x64, the Windows app. Low risk for part 1 alone: no agent we ship lists the tools before part 2, and nothing but an agent that lists them starts an instance. Not taken: switching the PC on now with a 25-minute Windows build, or waiting with part 1 | Solution Designer, 2026-12-29 (evidence decision); the user informed | Decided |
| DEC-030 | Progress and results at the right? | Yes, in the tab Builder (DEC-031). It does not break DEC-019: the builder writes the steps and publishes the files, the app knows nothing about evaluating | The user's idea, 2026-12-24; one additional tab confirmed 2026-12-28 | Replaced by DEC-057 |
| DEC-031 | Own panel, or the app's tabs at the right? | The app's tabs with one additional tab, on the main page; no longer in the conversations (DEC-057). The user: "you can have just one additional tab … but you also don't lose the functionality from the other tabs". Name "Builder", because it covers creating too; he had said "agent evaluation, or I don't know how you call that" and agreed to the proposal | User, 2026-12-28 | Decided; the name is proposed |

IDs were assigned anew in SR-004; earlier meanings are in the Git history of this file.

## Architecture Phase Input

- The Agent Package Creator's way of working (repositories, branches, pull requests, a private-information check) does not fit a person
  without Git. What it does for him is a change in `autobyteus-agents`, not in the app.
- `agent-builder` as a category is the only thing page and package agree on (DEC-020). Only agents and teams of the top level count, not the
  members inside a team: the Creator Team's reviewer has the same category as the Creator today. Which one is ours, also from a local folder.
- "Working" has to include what the builder waits for: while the agents work in the evaluation instances, the builder itself can be idle.
- What a conversation does when its agent is no longer in the package (REQ-021).
- The own copy of a package agent (DEC-018) is made by the builder, not by the page; the order names it.
- How the place knows a piece of work's state, its test runs and outputs; the smallest stored record, contract first (rule 13).
- REQ-012, REQ-013, REQ-016 (evaluation instances): designed in [design-spec.md](design-spec.md), part 1.
- Which copy counts: a user can have the package from GitHub, as a local folder, or twice.
- Stop; what a restart does to a piece of work; whether an app update should wait.
- To try with the finished page: a person without Git creates, tests and improves an agent (AC-002, AC-005, AC-018).
