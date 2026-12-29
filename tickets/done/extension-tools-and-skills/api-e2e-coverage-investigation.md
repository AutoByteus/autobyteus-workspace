# API/E2E Coverage Investigation

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-002, approved 2026-12-25)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (SR-002)
- Supplemental Task Artifacts: `screens/agent-extensions.html`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-002, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: `N/A — not a delivery re-entry`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created with the first result)
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: code_reviewer handoff, source review Pass (CRR-002)
- Prior Investigation Reviewed: `None`
- Latest Authoritative Investigation: this file

Commits under validation: core `4027fd4a92` (code last changed `09f35c8ddf`, base `5e77d09f71`), extensions `899aae1`, agents `da1411d`. Branches `codex/extension-tools-and-skills`, nothing pushed.

## Current Requirement And Design Basis

An extension's package declares agent tools and holds skills (extension contract 8). Only an agent whose definition or personal settings tick the extension gets them, on every runtime, live, including running runs, which are told of each change. No tool, role or class of Desktop Control remains in the node: Desktop Control 2.0.0 brings the six tools and a skill, and the Computer Use Operator ticks it. Application runs never list or call extension tools. Argument refusals for type, range and choice are worded by the node's check of the declaration (accepted by code review).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-008.
- Real-use scenarios added from investigating the implemented behavior: restart with the extension on (API-04), app restart while an agent is mid-turn (API-05), changes while an agent is busy (API-06), turning the extension off while a tool call runs (API-07), a team member agent with the tick (API-08), update of AutoByteus with Desktop Control 1.0.0 already installed (UPG-01 to UPG-03).
- Scenarios that fit no listed use case: `None`.
- Scenarios rejected by the designer as unsupported or contrived: none recorded.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 card says what an extension gives and who uses it | New | AC-011, AC-013 | Reuse rendered evidence; new rendered check of the upgrade state |
| UC-002 tick on an agent, live | New | AC-001, AC-003, AC-011 | Built server, both routes; real Claude and Codex |
| UC-003 tool call, actionable errors | New | AC-001, AC-002 | Built server; real Claude and Codex |
| UC-004 no tick, no tool | New | AC-001, AC-005 | Built server |
| UC-005 off / update / remove | New | AC-003, AC-004, AC-006 | Built server idle and busy; restart |
| UC-006 personal settings and reset | Changed | AC-006, AC-011 | Reuse server tests; one direct check in UPG-03 |
| UC-007 Computer Use Operator as today | Changed | AC-010 | Through the node on a real GNOME desktop |
| UC-008 application run never | New | AC-008 | Reuse server tests |
| Desktop Control in the node (tools, role, classes) | Removed | AC-009, DEC-006 | Search; upgrade from the released node |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Kits, gateway, definition field, personal setting | unit, integration | — | — |
| API / transport / contract | Yes | Extension contract 8, GraphQL, Agent Tools MCP list | built-server e2e | Real runtimes' handling of the list and skill folder | Live Claude and Codex |
| Frontend component / state | Yes | Card, agent page, editor, `/` menu | web specs, implementation rendered checks | Upgrade state of the card | Rendered page |
| Browser integration / user journey | Yes | Same | implementation rendered checks | Same | Headless Chrome |
| Authentication / session / permissions | Yes | Desktop screen permission now asked through the extension's handlers | extension tests | Permission and picture through the node | GNOME test desktop |
| Desktop renderer / web-equivalent UI | Yes | Web app pages | web specs | Same as frontend | Web surface |
| Desktop shell / Electron | No | No shell change | — | — | — |
| Process / lifecycle | Yes | Kit load before run restore; live updates | EAK-05 (restart while off) | Restart while on and while busy | Built server |
| Persisted-data transition | Yes | `extensionIds`, `EXTENSIONS` setting; old operator tool names; installed 1.0.0 | server tests | A real released node's data | Released beta.10 server, then this build |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | Claude Code and Codex CLIs, desktop portal | none live | Both | Live runs, test desktop |

## Project Execution Discovery

- Assigned worktrees: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/extension-tools-and-skills` (core), `…-extensions`, `…-agents`.
- Stack: pnpm monorepo, Node 22, TypeScript server (`autobyteus-server-ts`), Nuxt web, vitest.
- Testing guideline: `TESTING.md` (core root), `TEST-CATALOG.md`; `TESTING.md` of the extensions repository for `tests/desktop-control-live`.
- Conflicting or unclear instructions: live Claude suites expect the test vault; this computer has none. TESTING.md also provides for a signed-in CLI with the real `HOME`; that path is used and recorded.
- Changed build-input paths: `autobyteus-web/generated/graphql.ts` (matches `autobyteus-web/generated/**`) → fresh-start build case FRESH-01.
- Required secrets available: `N/A` (no key; signed-in `claude` 2.1.355 and `codex` 0.180.0).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, gates, safety | E2E under `env -i` with temp `HOME`; build the server before built-server suites; live gates `RUN_CLAUDE_E2E`, `RUN_CODEX_E2E`; throwaway `CODEX_HOME` with linked `auth.json`; never edit user CLI config; never touch the user's nodes or app |
| `TEST-CATALOG.md` | feature groups and cross-feature rules | rules 2, 3, 5, 9 apply |
| `.github/workflows/release-desktop.yml`, `release-server-docker.yml` | release build commands | frozen install, `pnpm build:electron:linux:x64`, server package target of `Dockerfile.monorepo` |
| code_reviewer handoff | host safety | never run the session program or test-desktop helpers on this host |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built server | core | `pnpm -C autobyteus-server-ts build`; suites start `dist/app.js` themselves | test-owned data root | suite harness | harness teardown |
| GNOME test desktop | `…-extensions/tests/desktop-control-live` | own image from `desktop-control-live`, `docker run` | own session, no host session | `/tmp/desktop-ready` | `docker rm -f` by name |
| Released server beta.10 | scratch folder | GitHub release asset `autobyteus-server-1.5.21-beta.10-linux-x64.tar.gz`, run inside the container | real released code | `/rest/health` | container removal |
| Web client | `autobyteus-web` | `BACKEND_NODE_BASE_URL=… pnpm dev` | loopback | page answers | stop its process group |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Test extension | `tests/fixtures/extension-packages.ts` + signed test catalog (`Publisher`) | loopback only | with the runtime root |
| Scripted model | the journey's LM Studio stand-in | no provider | — |
| Claude sign-in | signed-in CLI, real `HOME` for that suite's server only | adds session files under `~/.claude/projects` for the test workspace; user settings hold theme and tui only, no hooks or MCP servers | remove the test workspace's session folder |
| Codex sign-in | throwaway `CODEX_HOME`, linked `auth.json`, apps/plugins/image generation off | user's config untouched | removed with the runtime root |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration`.
- References: design spec persisted data; implementation handoff `Persisted Data Transition Check`.
- Representative existing data: a data folder written by the released beta.10 server with Desktop Control 1.0.0 installed from the public catalog, a saved screen permission, the released Computer Use Operator (six desktop tool names), and a run that was running at the stop.
- Evidence planned: this build starts on that folder; nothing fails or misreports; 1.0.0 gives nothing; 2.0.0 and the new operator give the tools and skill (UPG-01 to UPG-03).
- Migration scenarios: `N/A`.
- Upstream ambiguity: none.

## Independent Group Pick

Decided from the catalog before reading the Test Impact Plan.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| extensions | contract 8, kits, gate, card | feature |
| agent-definitions, agent-packages, settings | `extensionIds`, personal ticks, reset | shared GraphQL (rule 5) |
| skills | extension skills in runs, `/` menu | feature |
| mcp-and-tool-lists, agent-tools | what tools a run gets | rule 2 |
| autobyteus-, codex-, claude-, antigravity-, acp-, grok-, deepseek-runtime | every runtime gets tools and skills | rule 2 |
| collaboration | team and org members are runs with ticks | rule 2 |
| app-runtime | application runs never | rule 9 |
| composer | `/` menu | feature |
| work-journal | tool lines of the removed names | rule 3 |
| restart-resume | kits load before runs are restored | rule 9 |
| server-lifecycle, migrations, projects, remote-collaboration | composition and startup order | rule 9 |
| web-shell | shared web pages | — |
| build-release | generated GraphQL, demo operations | rule 5 |
| others | architecture tests | rule 3 |

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| extensions, agent-definitions, agent-packages, settings, skills, mcp-and-tool-lists, agent-tools, the runtime groups, collaboration, app-runtime, composer, work-journal, server-lifecycle, migrations, projects, remote-collaboration, web-shell, build-release, others | Both | Reuse IMP-03 to IMP-10 (server and web sources unchanged since); run and extend the extension e2e; live runtimes; new team-member case |
| restart-resume | API/E2E only (plan: unaffected) | Run its built-server suites; add restart cases with a ticked extension on |
| agent-runs | Implementation only | Accepted: a run's tools are resolved at creation; covered by the built-server journey; reuse |
| node-access, computers, app-pages, app-config | Implementation only | Accepted (fakes, removed role, descriptions); reuse IMP-05, IMP-06 |
| desktop-control (removed) | Implementation only as a group | Removal proven by search (API-01) and the upgrade journey |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/extensions/extension-agent-kit-built-server.e2e.test.ts` | EAK-01 to EAK-06: tick, install, MCP route, update, untick, off with restart, remove; idle runs | AC-001 to AC-006, AC-013 | `Needs Update` | No restart while on, no busy run, no team member | Add API-04 to API-08 |
| `…/e2e/extensions/extension-signed-catalog.e2e.test.ts` | signed catalog | contract | `Still Valid` | — | Run |
| `…/integration/extensions/extension-agent-kits-composition.integration.test.ts` | application run cannot call | AC-008 | `Still Valid` | IMP-06 | Reuse |
| `…/unit/extensions/*`, personal-settings, skill, definition unit tests | kits, gate, ticks, reset, name clash | AC-004 to AC-009 | `Still Valid` | IMP-03, IMP-19 | Reuse |
| web specs of the changed views and `/` menu | card, editor, detail, menu | AC-011, AC-013 | `Still Valid` | IMP-08, IMP-18 | Reuse |
| `…-extensions/desktop-control` tests and `tests/desktop-control-live/live.test.mjs` | handlers and session program on the test desktop | AC-010 | `Still Valid` | IMP-12, IMP-14 (22/22 on `899aae1`) | Reuse; add the node-to-desktop journey |
| removed `desktop-control` server tests | desktop code in the node | AC-009 | `Stale / Remove` (done by implementation) | handoff table | Check nothing still imports them (API-01) |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-009 | No user sequence | source tree | Temporary Probe | search server `src` and web for the six names, the role and the classes | measurement |
| API-02 | AC-005, AC-006, AC-007, AC-008, AC-010, AC-011, AC-013 | No user sequence | unit, integration, web, rendered | Reused | IMP-03, IMP-06, IMP-08, IMP-11, IMP-14, IMP-18 to IMP-21 | server and web sources unchanged since those commits |
| API-03 | AC-001 to AC-006, AC-013 | UC-002 to UC-005, as written | built server, native and MCP | Durable | the extension e2e folder after a fresh server build | existing journey |
| API-04 | UC-005, AC-004 | UC-004, as written | restart with the extension on, idle runs, native and MCP | Durable | restart; next messages; tool answers, no notice | — |
| API-05 | UC-005, AC-004 | Passed | restart while a run is mid-turn | Durable | hold the model's answer; restart; next message | — |
| API-06 | UC-002, UC-005, AC-003 | Passed | tick, untick, off, update, remove while a native run is busy | Durable | hold the model's answer; change; release | — |
| API-07 | UC-005 | Passed | Off while a tool call runs | Durable | handler that takes seconds; turn off meanwhile | — |
| API-08 | UC-002, UC-003 | Passed | team member runs with and without the tick | Durable | team of two members; tick and off while running | — |
| LIVE-01 | UC-002, UC-003, AC-002, AC-004 | UC-002, as written | real Claude, ticked from the start, then restart | Durable | live gate; tool, skill codeword, returned picture | — |
| LIVE-02 | UC-002, UC-005, AC-003 | UC-002, as written | real Claude, tick then untick mid-conversation | Durable | live gate | — |
| LIVE-03 | UC-002, AC-003 | Passed | real Claude, tick while it runs a long command; since round 2 also: the command is moved to the background, not stopped, and still writes its file | Temporary Probe | live gate | depends on the model's choices; not a stable gate |
| LIVE-04 | as LIVE-01 | UC-002, as written | real Codex | Durable | live gate | — |
| LIVE-05 | as LIVE-02 | UC-002, as written | real Codex | Durable | live gate | — |
| UPG-01 | DEC-006, AC-004 | Passed | released beta.10 data → this build | Journey | beta.10 + Desktop Control 1.0.0 in the test desktop, then this build | needs released artifacts and a desktop |
| UPG-02 | UC-001, DEC-006 | Passed | card and operator page in that state | Journey | rendered pages | — |
| UPG-03 | UC-006, AC-006, DEC-006 | Passed | update to 2.0.0, personal tick, then the operator package | Journey | signed test catalog with the packed 2.0.0 | — |
| UPG-04 | REQ-009, REQ-010, AC-012 (second half) | Passed | published beta.10 node after 2.0.0 and the new operator are published | Journey | beta.10 in the test desktop: the card with 2.0.0 listed; 1.0.0 kept; then the operator package updated | thought of during the run; cheap before the release |
| DESK-01 | UC-007, AC-010 | UC-007, as written | node → gateway → 2.0.0 → desktop | Journey | scripted model: look, click, drag, scroll, type, keys, stop, in use, forget | needs the test desktop |
| DESK-02 | UC-007 | UC-007, as written | real Codex as operator on the test desktop | Journey | one task | real runtime sees the desktop picture |
| FRESH-01 | build inputs | No user sequence | fresh clone | Temporary Probe | frozen install; Linux x64 desktop build; server package target | release proof |
| SUITE-01 | restart-resume group (my pick; runs are restored with kits loaded) | No user sequence | built server | Existing Test | `vitest run tests/e2e/restart-resume` under `env -i` on the built server | the group is in my pick only |
| GATE-01 | — | No user sequence | my test changes | Existing Test | typechecks, catalog, hygiene, licensing, secrets checks | — |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-05 | An agent is working; AutoByteus restarts (update, quit); the user writes again | The app updates or the user quits while agents work; this happens to long tasks every release | 0 | The model's answer is held, as a long model call is | Passed | |
| API-06 | An agent is working; the user ticks, unticks, turns off, updates or removes the extension | The user sees the agent lack or misuse a tool and changes it at once | 0 | The model's answer is held for seconds; real turns take far longer | Passed | |
| API-07 | An agent is calling the tool; the user turns the extension off | The user wants the agent to stop using it | 1 (the Off lands during a call) | A handler that takes a few seconds | Passed | |
| API-08 | A team has a member agent that ticks the extension | The operator works as a team member beside others | 0 | — | Passed | |
| LIVE-03 | Claude runs a long command; the user ticks the extension | He sees the agent working without the tool it needs | 0 | `sleep` in the agent's shell, like any long command | Passed | |
| UPG-01 | A user with Desktop Control 1.0.0 updates AutoByteus | Everyone who installed 1.0.0 | 0 | — | Passed | |
| UPG-02 | He opens Extensions and the operator's page | To see why the agent cannot use the desktop | 0 | — | Passed | |
| UPG-03 | He updates Desktop Control, ticks it on the operator, later the operator package updates | The card offers the update; release order puts the operator last | 0 | — | Passed | |
| UPG-04 | A person on the published beta, before updating AutoByteus: the catalog lists 2.0.0; he opens Extensions; he presses Update on the agents package | Every beta user between the publish and his own app update; the app offers a package update whatever its version | 0 for the card; 1 for the operator (package updated before the app) | The signed test catalog stands for the public one; replacing the package folder stands for the package update | Passed | |
| RSK-01 | A restored run calls the tool before the extension's part has started | Nobody: a restored run posts nothing; a person writes seconds after the start | 2 | Would need a message and a model answer within the part's start | Drop | Extension parts start in the background after the node listens (`server-runtime.ts`) |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| LIVE-01, LIVE-02, LIVE-04, LIVE-05 | `autobyteus-server-ts/tests/e2e/extensions/extension-agent-kit-live.e2e.test.ts` | AC-002 has no test; a CLI update can change how a runtime takes tools or skills |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-04 to API-08 | `…/e2e/extensions/extension-agent-kit-built-server.e2e.test.ts` | restart while on and while busy, busy changes, off during a call, team members | no credentials |

## Durable Coverage To Remove

`None`.

## Desktop Application Validation Plan

- Shell: Electron around the Nuxt web app; this change has no shell-specific code.
- Instructions used: `TESTING.md`, extensions `TESTING.md`.
- Web-equivalent behavior: card, agent page and editor, checked on the web surface against a test node.
- Shell-specific behavior: none changed. The desktop control itself runs in the server's extension and is exercised on the GNOME test desktop.
- Server/frontend setup: built server inside the test desktop container; web dev server on the host on loopback.
- Non-disturbance: nothing runs against the user's app, data, nodes or desktop session.

## Live Environment And Fixture Plan

- Order: fresh build proof → server build → built-server suites → live runs → upgrade and desktop journeys (one heavy run at a time).
- Choices: live Claude `haiku`, live Codex `gpt-6.1-terra` medium; short prompts.
- Readiness: `/rest/health`, desktop-ready marker.
- Seed data: test extension, scripted model, public catalog for 1.0.0, test-signed catalog for 2.0.0.
- Identities and permissions: the desktop's screen permission is answered inside the test desktop only.
- Journeys: UPG-01 to UPG-03, DESK-01, DESK-02.
- Evidence: event frames, tool results, what the model received, desktop pictures, rendered pages, node log lines.
- Cleanup: containers, image, scratch folders, web dev server, live session folders, linked sign-in.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| macOS, Windows, packaged app with this change | Desktop Control is Linux Wayland only; the rest has no platform-specific code; no such machines | Low | No | Release pipeline builds them |
| AC-012 published beta against the public catalog | needs the release | — | No | Delivery |

## Ambiguities Or Reroute Triggers

- **Requirement Gap (found in UPG-04, sent to the Solution Designer):** what a person on an older AutoByteus keeps after
  the new Computer Use Operator is published is not stated. Observed on the published beta.10 node with Desktop Control
  1.0.0: with the old operator package its desktop tools reach the extension; with the new package the operator has
  none of the six, is told "No longer available", and the new skill text tells it to ask the user to tick the
  extension on the agent, which that version cannot do. REQ-009 itself holds (the node keeps 1.0.0 and says 2.0.0
  needs a newer AutoByteus). No acceptance criterion fails. Evidence: `evidence/UPG-04-older-node.json`.
  **Decided, DEC-009** (commit `814a2cb9ee`): accepted; the operator's skill says to update AutoByteus (`d9fab51`,
  read), and the release notes say so. The six old names stay out of the package.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the user asked to be involved only when needed; nothing needs him so far.

## Round 2: Rerun Plan After The Base Merge

Tree to validate: core `c832b7b2a3` (merges `ce3703047b`, beta.11, and `928e1d75bd`, beta.12), extensions `899aae1`,
agents `d9fab51`. Validated before: core `36fd89c05b`. Base `5e77d09f71` -> `6a9444ac13`; the ticket has 165 files, the
base 247, both sides 11. The base changed no lockfile, workflow, extension contract, migration, or any extension,
tool-gateway, agent-definition, skill or Codex backend source.

What the base changed that this ticket's behavior runs through:

- every run's input admission (`agent-execution/input`, `agent-run.ts`) and the Claude session;
- a new rule for every sender, platform notices included (`docs/modules/agent_execution.md`, When A Busy Agent Reads A
  Message): on Claude, Grok and native runs a message still unread after 3 s moves the running shell command to the
  background. A tick's notice is such a message;
- both notice services: a notice whose turn is stopped before its text is written counts as not heard.

Rerun:

| Case | Why the merge reached it |
| --- | --- |
| LIVE-01, LIVE-02 | Claude session, input admission |
| LIVE-03 | the same, and the move-to-background rule meets the tick of a busy agent |
| LIVE-04, LIVE-05 | input admission (the Codex backend itself is unchanged) |
| API-01 | a search over the whole source tree, which gained 247 incoming files |

Stands, not rerun:

| Case | Why it still holds |
| --- | --- |
| API-03 to API-08 | the implementer's IMP-22 ran the built-server journey (11) and signed catalog (7) on `ce3703047b`; since then only the version in `autobyteus-web/package.json` changed |
| UPG-01 to UPG-04 | extension, definition and install code, the contract and the stored data are unchanged by the base; so are the agent editor and extension pages |
| DESK-01, DESK-02 | Desktop Control is unchanged (`899aae1`), and so are the tool gateway and the Codex backend; the native tool phase only passes one more context field and runs in IMP-22; input admission is rerun by LIVE-04/05 |
| FRESH-01 | no build input of the ticket or the release job changed (web version and one test script only) |
| SUITE-01 | existing restart suites, not this ticket's; the base tested its input change with them; restart with an extension runs in IMP-22 and LIVE-01/04 |
| GATE-01 | the implementer's IMP-01, 02, 07, 16 on the merged tree |

No new case. A Stop that lands before an extension notice is written is the base's behavior with its own case in each
notice service's integration file (passed in IMP-22); an extension's notice takes the same path.

Durable test decision made while running: `extension-agent-kit-live.e2e.test.ts` is `Needs Update`. It failed with both
gates in one invocation (shared harness folders, then a hanging teardown) and depended on a model repeating "marker ..."
as part of an answer. Updated in `0b56c6d869`; the assertions are unchanged.

