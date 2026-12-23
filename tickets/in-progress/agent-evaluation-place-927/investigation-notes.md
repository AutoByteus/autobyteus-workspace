# Investigation Notes

## Investigation Meta

- Package identifier: `agent-evaluation-place-927`
- Worktree / branch: `autobyteus-worktrees/agent-evaluation-place-927`, `codex/autobyteus-927-agent-evaluation-place`
- Base and finalization target: `origin/personal` at `8a5a843427`
- Bootstrap result: done
- Current solution revision ID: SR-023
- Authorities read (2026-12-23): `requirements-engineering.md`, `ticket-scope.md`, the project's `DESIGN.md`
- Investigation status: complete for the requirements draft; architecture not started

## Initial Request

The Task autobyteus-927 with the user's words and his comment, read in full on 2026-12-23. The way of working is his: the
Solution Designer analyzes, then delegates the design to the Product Team; nothing is built before he approves.

## Evidence

Everything below was read, except E-11, which was measured from records. No evaluation was started for this investigation.

| ID | Source | Finding |
| --- | --- | --- |
| E-01 | `find` for `evaluation-report.md` in `autobyteus-agents/tickets`, without copies inside run outputs | 33 evaluation reports from the last weeks, each in its ticket's folder. No place lists them. |
| E-02 | The "Evaluated" line and the start of the verdict of all 33; three read closely (`event-networking/evaluation`, `article-team-audit`, `evaluation-sandboxes`) | One agent did them, the Agent Package Creator: its run records mention all 33 tickets (searched; authorship not checked report by report). All but a few compare an old text with a new one, named by Git commit. Verdicts are words: Better, No difference, Worse, Could not run. The three read closely share one form: verdict, runs, read as its user, criteria with evidence, old against new, defects, what was not tested. |
| E-03 | Project Tasks; the Project Task Manager's journal | Evaluations start from a chat or a Task to the Agent Package Creator. There is no other entry. |
| E-04 | `agent-package-evaluation/SKILL.md` and `references/live-checks.md`; `evaluation-sandboxes` report | Subjects run in fresh computers, never in the user's app. Attached skills must be copied with the package. One real evaluation took 40 minutes, and 10 with parallel computers (one measurement each). Subjects sometimes ask questions; some runs cannot finish. Agents that need Antigravity, media tools, integrations or browser tools cannot be tested in a computer. |
| E-05 | `autobyteus-server-ts/src/built-in-agents/templates/`; `docs/modules/agent_definition.md` | A new installation has two built-in agents, Daily Assistant and Model Router. The Agent Package Creator comes only with the imported `autobyteus-agents` package. A built-in agent can carry its own skills. |
| E-06 | `docs/modules/computers.md` | Computers need the Computer Engine extension, which the user installs. Refusals say why (not installed, off, not supported here). A node holds at most 4 temporary computers; they are removed 30 minutes after their last use. |
| E-07 | autobyteus-924 `investigation-notes.md` E-01 to E-10 (its own reading and probes) | In a computer, agents reach a model through this node's relay. The API-key relay is on; the login relay is off, and a sign-in made inside a computer is ignored. The user's direction there is open. |
| E-08 | `docs/modules/agent_packages.md` | A definition is a folder of files. A GitHub package keeps only its installed revision, and an agent the user made in the app has no history. |
| E-09 | `autobyteus-web/composables/useShellPrimaryNavigation.ts`; `components/projects/ProjectsList.vue`; `docs/projects.md` | The main menu: Chat, Agents, Agent Teams, Agent Orgs, Projects, Applications, Skills, Memory, Nodes, Integrations. Projects is the nearest sibling: a list with search, a New button, detail pages, desktop only. |
| E-10 | The Agent Package Creator's journal, 2026-11-06 | The user and the Agent Package Creator decided against a separate evaluator beside the Creator, because each change would need a handoff. Here the user starts it himself, so no handoff arises, and the evaluator did not write what it judges. |
| E-11 | Measured 2026-12-23 in the Agent Package Creator's run records: time from the first write of a criteria file to the first write of its `evaluation-report.md`, where both were found in the same folder | 30 evaluations: 6 minutes to 21 hours, median 54 minutes; 14 took at most 40 minutes. Waiting and extra rounds are included, so this is elapsed time, not work time. It replaces the "10 to 40 minutes" of the design brief. |
| E-12 | `docs/modules/applications.md` (Show application runs), `run_history.md` line 362, `agent_definition.md` Internal Agents | Runs an application starts and runs of internal agents are left out of the run list and Workspaces by default. |
| E-13 | `autobyteus-agents`, `agents/agent-package-creator/` (`agent.md`, `agent-config.json`, `agent-package-creation/SKILL.md`), read 2026-12-23 on `main` | One agent creates, checks, evaluates and updates agents, teams and skills, with the computer tools. Its creation skill works in a Git repository with a branch, checks and a pull request; the checks and an optional reviewer team are part of it. |
| E-14 | `autobyteus-web/docs/agent_management.md` lines 188 to 194; `docs/modules/agent_packages.md` (folder watching) | A definition created or edited in a watched folder appears on the Agents page without a reload. An installed GitHub package's folder is replaced by its updates. Read, not tried. |
| E-15 | `docs/modules/computers.md`, creation steps | At most 4 computers run on a node, temporary and kept together; a fifth is refused (`COMPUTER_LIMIT_REACHED`), not queued. |
| E-16 | `autobyteus-server-ts/docs/modules/agent_definition.md`, Internal Agents and Built-In Agent Sync | An internal agent is hidden from the Agents page, every picker, `@`, `list_available_agents` and `delegate_task`, and its runs from the run history; opening its runs by ID still works. So hidden also means that other agents cannot hand it work. |
| E-17 | `autobyteus-web/docs/settings.md` lines 866 to 870; `components/workspace/tools/ComputersPanel.vue`, `DesktopTile.vue`; `computers.md` line 334 | A node in the AutoByteus image opens its runtimes' sign-in in its own browser, and the user finishes it on the computer's screen in the Computers tab, after switching from View only to Control. The tab shows a conversation's computers and the user's kept ones, one below the other. A kept computer with AutoByteus can also open in its own window. Read, not tried. |
| E-18 | autobyteus-924 `investigation-notes.md` E-07 to E-10, `requirements-doc.md` DEC-001 (SR-002) | The user's idea there is the same: two kept computers for evaluation, each signed in once (option E). Missing for it: a computer uses its own sign-in, an agent puts a package into it, a reset that keeps the sign-in. Nothing is built. |
| E-19 | The Project Task Manager's journal, 2026-12-23 12:06; `computer-tool-contract.ts` (`create_computer`: `autobyteus`, `name`) | autobyteus-54 (`request_user_action`): an agent asks the user for something and AutoByteus shows that it waits for him. Started on the Linux node, no code. Its draft requirements (SR-003, read 2026-12-23): action name, description, files; the agent ends its turn; the user's next message answers; survives a restart. `create_computer` makes a temporary computer with AutoByteus, or a kept one without it, not both. |
| E-20 | `autobyteus-server-ts/docs/modules/update_notifications.md` (settings table), `src/update-notifications/domain/settings.ts`, `src/built-in-agents/built-in-agent-registry.ts`; `git log` of `autobyteus-agents`, 2026-12-23 | The node checks GitHub packages every 30 minutes and tells the user about an update. Installing it automatically is one switch for all packages, off by default. A built-in agent is part of the app and changes only with an app release. No part of the app names the `autobyteus-agents` package, so a new installation does not have it. The Agent Package Creator and its Team had 57 commits in the last 60 days. |
| E-21 | `autobyteus-web/docs/content_rendering.md` lines 25 to 58; `autobyteus-server-ts/src/agent-packages`, `autobyteus-agents` (top folder), 2026-12-23 | The app shows Markdown and HTML files that an agent wrote. A package is only its folders `agents`, `agent-teams` and `agent-orgs`: there is no file that says something about the package as a whole. |
| E-22 | `src/agent-definition/utils/agent-md-parser.ts`, `src/agent-team-definition/utils/team-md-parser.ts` in `autobyteus-server-ts`; 12 agents and 17 teams of `autobyteus-agents`, 2026-12-23 | `agent.md` and `team.md` begin with the same block of `key: value` lines: name, description, category, and for agents role. An unknown line is ignored when read, so an older app is not disturbed by it. The writers put back only the known fields, so an edit in the app drops an unknown line. The category is kept, is free text the user can edit, and the app only shows it. In our package the Creator, its Team and the reviewer inside the Team have `agent-package-creation`; nothing else has it, and nothing found reads this value. |
| E-23 | `agent-package-evaluation/references/live-checks.md` section 2 in `autobyteus-agents`; `computers.md` lines 14, 203 to 215, 333; `autobyteus-web/docs/settings.md` line 866, 2026-12-23 | How a test runs when a computer is used (not the usual way today, E-24): the evaluator copies each version of the package, creates one temporary computer for each with that copy, and the node inside imports it. The evaluator gives the agent in there its task with `delegate_task` and reads the results from folders on the user's computer. The person uses no AutoByteus window inside the computer. Models are reached through this node's relay, with its API keys. |
| E-24 | `agent-package-evaluation/SKILL.md` step 3 and `live-checks.md` section 1 on `main` of `autobyteus-agents` (`92af4d6`); commit `a28f49d` of 2026-12-23; the Agent Package Creator's memory, `repositories-and-tools.md` | The evaluator's usual way today is a second, isolated AutoByteus app on this Mac, started with a `pnpm` script from the AutoByteus source repository, with keys from our test vault. Computers are its second choice; from 2026-12-02 until today's commit they were the first. In a computer its agents on Claude failed with "Invalid API key" on 2026-12-09, when Anthropic refused the key of the API-key relay (924 E-03; not a sign-in problem); its memory says to use app instances until that is fixed. A person with only the downloaded app has no source repository and no test vault: for him only computers remain. The evaluator's own scripts also need `node` and `python3` on his computer. |
| E-25 | `autobyteus-server-ts/src/api/graphql/types/agent-runtimes.ts` line 319 (`startAgentRuntimeSignIn`), `docs/modules/agent_runtimes.md` lines 52 to 56, `autobyteus-web/docs/settings.md` line 866 | A sign-in in a computer needs no AutoByteus window there: the node starts the runtime's own login program, which opens the login page in the browser on the computer's desktop; the person sees that desktop in the Computers tab. Docker nodes of the same image do this today, started from Settings, Agent Runtimes. Missing: an agent can start it, and the computer then uses the sign-in (924 E-07). |
| E-26 | `autobyteus-web/docs/settings.md` lines 497 to 506, `composables/useControlledComputerNodes.ts` | A kept computer with AutoByteus is a node the desktop app controls. Settings, Computers, "Open its AutoByteus" opens it in its own window, with its Settings, Agent Runtimes and its conversations. So the user can start a sign-in there, and could watch the tested agents work. A temporary computer has no such window. Read, not tried. |

## Unknowns

| ID | Unknown | Resolution |
| --- | --- | --- |
| U-1 | Whether an own agent or team chosen as evaluator returns a usable result | No longer needed: the choice is withdrawn (DEC-002) |
| U-2 | When and how autobyteus-924 lets agents in computers use a subscription | autobyteus-924 |
| U-3 | What the user means by creating a team in this place | Answered 2026-12-23: people create agents and teams there (DEC-003) |
| U-4 | How an improved version of an agent from an installed package is kept, since an update replaces its folder | Answered: as the user's own copy (DEC-018) |
| U-5 | What a computer's screen shows while an agent works in it: its node runs the agent in the background, so perhaps only an empty desktop | A look at a real one before the design is final |
| U-6 | Whether a test with an API key really runs in a computer for each runtime (924 read the code and probed the routing without a network; E-24 has a failure without a key) | A real run before the design is final |

## Supplemental Artifact Inventory

| Artifact | Owner | Purpose | Status |
| --- | --- | --- | --- |
| `product-design-request.md` | Solution Designer | Brief to the Product Team | sent |
| `ui-ux-spec.md`, 42 pictures, clickable reference: `autobyteus-web-design`, branch `design/evaluations-927`, commit `145a426a` | Product Team | Design of the earlier requirements (SR-001 to SR-003); second round `1a87a6e5` | superseded by SR-004 |
| `ui-ux-spec.md`, 50 pictures, clickable reference: same branch, commit `056f39b9` | Product Team | Design of the Agent Builder, UC-001 to UC-015 | checked 2026-12-23 (every picture seen); waiting for the user |
