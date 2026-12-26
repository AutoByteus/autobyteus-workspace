# API/E2E Coverage Investigation: autobyteus-965 Team tools

## Investigation Meta

- Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/requirements-doc.md` (SR-001, approved)
- Investigation Notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/investigation-notes.md`
- Solution Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/solution-revision-record.md`
- Design Spec (required on every route): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/design-spec.md` (SR-003)
- Supplemental Task Artifacts: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/evidence/contract-prototype-result.json` (P-1, evidence only)
- Design Review Report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/design-review-report.md`
- Architecture Review Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/architecture-review-revision-record.md`
- Implementation Handoff: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/implementation-handoff.md`
- Implementation Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/implementation-revision-record.md` (IR-001)
- Code Review Report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/code-review-report.md` (CRR-001 Pass)
- Code Review Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools/tickets/in-progress/autobyteus-965-team-tools/api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: source review passed (`/code_reviewer`), `task_size=Medium`, `architectural_risk=High`
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

A Team definition has `toolNames`. Every member of a run of that Team gets its own tools plus the Team's, each once,
on every runtime (REQ-002); a change reaches running members with the same notice as an agent's own change (REQ-003,
REQ-004); for a package Team the user's choice is a personal setting with Reset (REQ-005); the Team's tools go with
the Team into an Org, a delegated copy and an application (REQ-006) and nowhere else (REQ-007); a reopened run uses the
current tools (REQ-008); Teams saved before keep working (REQ-009). Design: names are resolved at each tool resolution
(`selectedToolNames`: own names, then `MemberExecutionContext.teamToolNames()`), stored in `team-config.json` or in
`personal-settings.json`; no migration (tolerant reader).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 to UC-009.
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases):
  - a Team tool is no longer on the node, because its MCP server was removed (TT-05, under UC-002);
  - a member delegates a Task to an agent on its own (TT-06, under UC-007);
  - a Team that belongs to an Org has tools in its file (TT-07, under UC-006; the Scope Guardrail names it);
  - a save of a package Team that changes something else, not its tools (PK-02, under UC-005);
  - a user tries to change the Team of an ordinarily imported application (APP-02, under UC-006);
  - an application's author edits the application's Team while a Studio-started run of it is live (APP-03, under UC-006 and UC-003);
  - an application package's Team names a tool this node does not have (APP-04, under UC-006);
  - a user changes an application agent's own tools while the application's run is live (PRB-01, under UC-006 and UC-009; the comparison REQ-003 asks for);
  - a user removes an agent's own tool while it runs on Claude (PRB-02, under UC-009 and UC-004; the same comparison).
- Scenarios that fit no listed use case: `None`.
- Scenarios the designer rejected (not tested): a Team inside a Team; keeping one member from a Team tool; deleting a
  Team's definition while it runs.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 set tools on a Team | New | REQ-001, AC-001 | Real app journey plus server save/read |
| UC-002 a run starts with them | New | REQ-002, AC-002 | Real server runs; each runtime's own path |
| UC-003 live add | New | REQ-003, AC-003 | Real server run; each runtime's own path |
| UC-004 live removal | New | REQ-004, AC-004 | Real server run |
| UC-005 package Team | New | REQ-005, AC-005 | Real package update and reset |
| UC-006 Org, delegated copy, application | New | REQ-006, AC-006 | Real server runs of each form |
| UC-007 agent outside the Team | Passing through | REQ-007, AC-007 | Prove unchanged |
| UC-008 reopen | New | REQ-008, AC-008 | Real server restart |
| UC-009 agent's own tools page | Passing through | AC-009 | Prove unchanged in the app |
| Saved Team without the field | Passing through | REQ-009, AC-009 | An old-shape file opens, runs, saves |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Tool resolution becomes async and adds Team names; Team definition and personal settings | Unit and integration suites (IMP-06, IMP-07) | Real definitions and services joined on a running server | Server E2E |
| API / transport / contract | Yes | `toolNames` on Team GraphQL types and inputs; reset of `TOOLS` | Unit, integration | The real schema driven by a real process | Server E2E |
| Frontend component / state | Yes | Tools section, Team page card, moved picker and member card | Web specs, IMP-02, IMP-03 | The packaged app | Isolated desktop instance |
| Browser integration / user journey | Yes | Edit and create a Team with tools | IMP-02 (browser on a test node) | AC-001 says "in the real app" | Isolated desktop instance |
| Authentication / session / permissions | No | No request gate or permission change | - | - | - |
| Desktop renderer / web-equivalent UI | Yes | Same renderer | Web specs | - | Isolated desktop instance |
| Desktop shell / Electron-specific | No | No main process or preload change | - | - | - |
| Process / lifecycle | Yes | A reopened run after a server restart | None | Restart | Server E2E with a built server |
| Persisted-data transition | Yes | `team-config.json`, `personal-settings.json` | Config unit tests | An old file on a running server | Server E2E |
| Worker / queue / distributed | No | - | - | - | - |
| External integration | Yes | What five runtime CLIs or SDKs are given: Claude, Codex, AGY, Grok, DeepSeek harness; and the native runtime | Unit cases per backend; IMP-01 (scripted AGY) | Whether each real program's model request carries the tools and the call runs | Real CLIs on a scripted local model |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools`,
  branch `codex/autobyteus-965-team-tools`, HEAD `556c2ff1e1` (code `fe7d8846ac`). Tests run in my own clones under
  `/private/tmp/api965/`; durable changes are committed back to the worktree.
- Project type and runtime stack: pnpm monorepo; Fastify + GraphQL + WebSocket server, Nuxt/Electron app; Node 22.
- Project testing guideline path(s): `TESTING.md`, `TEST-CATALOG.md` (repository root), `DESIGN.md`, `RELEASE.md`,
  `AGENTS.md`, `docs/isolated-app-instances.md`.
- Conflicting, missing, or unclear project instructions: none found so far.
- Changed build-input paths: `autobyteus-web/generated/graphql.ts` -> fresh-start desktop build (BLD-01).
- Required environment variables or secrets available: `N/A` (every model is scripted and local; no provider key used).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` "Choosing the path" | Test selection | Tool-exposure changes: search unit, integration and E2E for exact tool lists; both typechecks; real CLI on each affected runtime with disposable homes and a local model endpoint |
| `TESTING.md` "Cheap gates and whole suites" | Gates | Typechecks, catalog check, licensing, hygiene, `check:module-cycles --ticket`; whole suites only for a stated reason |
| `TESTING.md` "Fresh-start build" | Release proof | Fresh clone, `pnpm install --frozen-lockfile` alone, desktop job's checks and build command |
| `TESTING.md` "Environments, credentials and data" | Safety | E2E under `env -i` with a temp HOME; isolated instances only; never the user's running app or `~/.autobyteus` |
| `TEST-CATALOG.md` | Test groups | New tests go into their group's folder; `pnpm check:test-catalog` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Test server (in process) | clone `autobyteus-server-ts` | `startStudioE2eRuntimeServer` | temp data dir | listen address | `close()` in `afterAll` |
| Built server | clone `autobyteus-server-ts` | `pnpm build`; `startBuiltTestServer` | temp runtime root, real restart | health | `stop()` |
| Scripted AGY CLI | `tests/fixtures/agy-failure-cli.mjs` | `ANTIGRAVITY_CLI_COMMAND` | free | - | with the server |
| Real CLIs: claude 2.1.358, codex 0.180.0, grok 2.0.25, dsh 0.3.0-rc.5, agy 1.6.4 | per run | env pointing each at a loopback model; disposable homes; `agy` behind a `sandbox-exec` loopback-only profile | no provider traffic | version query | process ends with the server |
| stdio MCP fixture | `autobyteus-ts/tests/fixtures/mcp-stdio-fixture-server.mjs` | `configureMcpServer` | tool `<prefix>_echo` | discovery | with the server |
| Isolated desktop instance | fresh clone | `pnpm isolated-app start --from-worktree` | own data folders | reported ports | `isolated-app stop <id>` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Agents, Teams, Orgs | GraphQL mutations; files written into the temp data dir | temp data dirs only | removed with the temp dir |
| A package from GitHub | stubbed `fetch` (existing personal-settings suite) | no network | suite cleanup |
| Application package with a Team | `tests/fixtures/application-configuration/build-package.mjs` | temp dir | suite cleanup |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration`.
- References: design spec "Persisted Data / State Transition Decision"; handoff "Persisted Data Transition Check".
- Representative existing data and required behavior: a `team-config.json` without `toolNames` opens, runs with no Team
  tools, and saves; a saved Team run reopens.
- Evidence planned: TT-01 (built server, hand-written old-shape file), TT-08.
- Migration-specific scenarios: `N/A`.
- Upstream ambiguity or reroute required: none.

## Independent Group Pick

Written 2026-12-26 from `TEST-CATALOG.md`, the requirements doc, the design spec and the changed-file list
(`git diff --name-only 22fb84a7f5...fe7d8846ac`), **before** opening the implementation handoff.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `teams` | Team definition field, service, GraphQL, form, page, run member context | — |
| `orgs` | An Org's Team members get the Team tools; `GetAgentOrgReferencedTeam` query and the Org personal-settings note change | 1, 3, 5 |
| `collaboration` | Delegated copies of a Team; member context gets a required input | 1, 2 |
| `agent-runs` | Shared exposure resolution under `agent-execution/`; standalone builder | 1 |
| `agent-definitions` | Shared tool picker moved out of the agent form; `components/definitions` | 5 |
| `agent-packages` | Package-edit capture now reads a Team's tools; package update keeps them | 5 |
| `settings` | Personal settings: `agent_team` gets the two tool fields | 3 |
| `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | The tools a run gets; each backend call site now awaits the resolution | 2 |
| `agent-tools` | The tools a run gets | 2 |
| `mcp-and-tool-lists` | Live tool-list updates; a configured MCP server's tool as a Team tool | 2 |
| `app-runtime` | Launch check of an application Team's tools; application-owned Team save signals | 1, 2 |
| `app-config` | Application launch readiness uses the validator | — |
| `app-catalog`, `app-sdks` | Two sample applications' `team-config.json` gain `toolNames` | — |
| `restart-resume`, `run-history` | A reopened Team run uses the current Team tools (AC-008); member context is rebuilt | 1 |
| `remote-collaboration`, `token-usage`, `projects`, `skills` | Their tests build a member context, which has a new required input (`skills`: Codex thread bootstrapper) | 1 |
| `web-shell` | New English and Chinese texts | — |
| `build-release` | GraphQL operations and demo data change (demo coverage, generated types) | 5 |
| `others` | Always | — |

Not picked, with reason: `runtime-management`, `runtime-switch`, `llm-providers` (no runtime availability, model or
switch change); `streaming`, `conversation-view`, `composer`, `run-settings`, `background-tasks`, `compaction` (no
stream, conversation or run-setting change); `memory`, `memory-sync`, `work-journal`, `context-files`, `user-files`,
`file-explorer`, `workspaces`, `file-shares`, `terminal`, `computers`, `node-access`, `remote-access`, `extensions`,
`updates`, `migrations` (no migration: tolerant reader), `server-lifecycle`, `phone` (no Team definition screen on the
phone, DEC-006), `ios-app`, `android-app`, `desktop-shell`, `message-gateway`, `ts-*` (autobyteus-ts unchanged),
`stream-contracts`, `app-pages`.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `teams`, `agent-definitions`, `agent-packages`, `settings`, `orgs` | Both | Server unit, integration and E2E run; new E2E added under `teams` and `settings`; web results reused (web source unchanged since `fe7d8846ac`) |
| `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | Both | Server unit and integration run; real CLI proof (RT) |
| `agent-tools`, `mcp-and-tool-lists`, `collaboration`, `app-runtime`, `agent-runs`, `restart-resume` | Both | Server unit, integration and E2E run |
| `web-shell`, `build-release` | Both | Web results reused; fresh-start build |
| `others` | Both | Server `others` tests run |
| `run-history`, `remote-collaboration`, `token-usage`, `projects`, `skills` | API/E2E only (implementation ran only its search hits there) | Their server unit and integration tests run: they build member contexts, which have a new required input |
| `app-config`, `app-catalog`, `app-sdks` | API/E2E only (implementation: no shape change) | Server unit and integration run: two shipped application Team files changed |

The difference is resolved by running the server tests of the wider pick; no web test of those groups is run, because
no web file of theirs changed.

## Existing Durable Coverage Inventory

Server paths under `autobyteus-server-ts/`.

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit` tests edited by implementation (config, service, settings, capture, exposure, context builder, backends, validator) | Union once each, personal setting, capture, per-runtime pass-through | AC-002, AC-004, AC-005, AC-007, AC-009 | `Still Valid` | IMP-06, review CRR-001 | Run |
| `tests/e2e/personal-settings/package-personal-settings.e2e.test.ts` | Agent personal settings across package updates | AC-005 | `Needs Update` | No Team tool step | Extend (PK-01, PK-02) |
| `tests/e2e/personal-settings/personal-tools-in-runs.e2e.test.ts` | Personal tools reach runs, Team and Org included | AC-002, AC-006 | `Still Valid` | Agent tools only | Run |
| `tests/e2e/agent-team-definitions/agent-team-definitions-graphql.e2e.test.ts` | Team definition CRUD | REQ-001, AC-009 | `Still Valid` | No exact config equality | Run |
| `tests/e2e/agent-team-definitions/registered-package-definition-edit.e2e.test.ts`, `tests/integration/agent-team-definition/registered-package-team-update-graphql.integration.test.ts` | Package Team saves | AC-005 | `Still Valid` | An unchanged tool list records nothing | Run |
| `tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts` | MCP tools after a restart | AC-008 | `Still Valid` | Pattern for TT-08 | Run if its gate is free |
| `tests/e2e/applications/app-pages/application-run-control.e2e.test.ts` | An application starts and drives runs | REQ-006 | `Still Valid` | No Team tools | Run; pattern for APP |
| Web specs edited by implementation, `tests/e2e/teams/agent-team-detail-probe.mjs` | Form, page, picker | AC-001, AC-009 | `Still Valid` | IMP-03, IMP-08 | Reuse |
| No existing E2E case | Team tools on a real server | AC-002 to AC-008 | - | code review "Residual Risks" | Add |
| `tests/e2e/agent-definitions/agent-definitions/json-file-persistence-contract.e2e.test.ts` (found by REPO-03) | The exact `team-config.json` of a new Team | REQ-009 (saves as before), design's file shape | `Needs Update` | A new Team's file now holds `"toolNames": []` | Update the expectation |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| GATE-01 | all | No user sequence | Repository gates | Existing Test | server typecheck; `check:test-catalog`; licensing; hygiene; `check:module-cycles --ticket`; secret check | Rerun after adding tests |
| BLD-01 | build input | No user sequence | Release build | Temporary Probe | fresh clone; frozen install; hygiene, licensing; desktop macOS ARM64 build; verify Prisma and terminal runtime | RELEASE.md, before merge |
| REPO-01 | AC-002, 004, 005, 007, 009 | No user sequence | Server unit | Existing Test | picked groups' `tests/unit` files | Shared resolution and a new required input |
| REPO-02 | same | No user sequence | Server integration | Existing Test | picked groups' `tests/integration` files | Same |
| REPO-03 | AC-002 to 009 | No user sequence | Server E2E | Existing Test | E2E files of the picked groups that build Teams, Orgs, packages, tool lists or applications, with their free scripted gates | TESTING.md tool-exposure rule |
| REUSE-01 | AC-001, AC-005 (form), AC-009 | No user sequence | Web in a browser | Reused | IMP-02, IMP-03 | Web source unchanged since `fe7d8846ac` |
| REUSE-02 | AC-001, AC-009 | No user sequence | Web unit, typecheck, demo | Reused | IMP-05, IMP-08, IMP-09 | Same |
| TT-01 | UC-001, UC-009; AC-009 | UC-001, as written | Built server, old-shape file | Durable | a `team-config.json` without `toolNames`: read, run, save | No E2E case exists |
| TT-02 | UC-001, UC-002; AC-001 (server), AC-002 | UC-002, as written | Built server, scripted AGY, stdio MCP | Durable | set local and MCP tools; start a run; every member's list; one MCP call | Same |
| TT-03 | UC-003; AC-003 | UC-003, as written | Same | Durable | add a tool while members run; list and notice of each | Same |
| TT-04 | UC-004; AC-004 | UC-004, as written | Same | Durable | remove a tool one member also has | Same |
| TT-05 | UC-002; AC-002 (missing tool) | Passed | Same | Durable | remove the MCP server, start a run | The alternate outcome of AC-002 |
| TT-06 | UC-007; AC-007 | Passed | Same | Durable | the member's agent alone, delegated alone by a member, and in another Team | Negative clause |
| TT-07 | UC-006; AC-006 | UC-006, as written | Same | Durable | delegated copy; Org with a mounted Team and a direct agent; Org-owned Team | Every place a Team runs |
| TT-08 | UC-008; AC-008 | UC-008, as written | Same, real restart | Durable | stop the run, restart the server, change the Team's tools, open the run | Users close the app between runs |
| TT-09 | UC-005; AC-005 (running members follow) | UC-005, as written | Built server, local package, scripted AGY | Durable | package Team; save its tools and Reset while a run is live | Reset of a package Team must reach the run |
| PK-01 | UC-005; AC-005 | UC-005, as written | Server, stubbed GitHub | Durable | save tools on a package Team; hand-edit its file; upstream adds Team tools; update; reset with a run live | Extends the personal-settings suite |
| PK-02 | UC-005; AC-005 (marked personal) | Passed | Same | Durable | save the package Team changing only its runtime/model | The form sends `toolNames` on every save |
| APP-01 | UC-006; REQ-006 | UC-006, as written | Application platform, scripted AGY, MCP | Durable | application package Team with a local and an MCP tool; the application starts it | Application path untested |
| APP-02 | UC-006; REQ-006 | Passed | Same, ordinary import | Durable | save the Team's tools, then its description, while the application's run is live | Says which saves can reach the new change signal |
| APP-03 | UC-006, UC-003; REQ-006, REQ-003 | Passed | Folder imported as application and agent package | Durable | Studio-started run of the application's Team; save its tools; then a new application-started run | The change signal this ticket added |
| APP-04 | UC-006; REQ-006 | Passed | Application platform | Durable | the Team file names a tool this node lacks; make ready and launch | Launch check added by this ticket |
| PRB-01 | UC-006, UC-009; REQ-003 | Passed | Application platform | Temporary Probe | change an application agent's own tools while the application's run is live | Tells whether APP-03's limit is this ticket's or older |
| PRB-02 | UC-009, UC-004; REQ-003, AC-004 | Passed | Claude Agent SDK, real CLI, scripted model | Temporary Probe | remove an agent's own tool, then a Team tool, while the member runs; call the removed tool | Tells whether RT-01's removal behavior is this ticket's or older |
| RT-01 | UC-002, UC-003, UC-004; AC-002, AC-003, AC-004 | UC-002, as written | Claude Agent SDK, real CLI | Durable (gated) | Team with a local and an MCP tool; inspect the model request; call the MCP tool; add and remove live | Each runtime passes the list its own way |
| RT-02 | same | UC-002, as written | Codex app-server, real CLI | Durable (gated) | same | Same |
| RT-03 | same | UC-002, as written | Grok Build (ACP), real CLI | Durable (gated) | same | Same |
| RT-04 | same | UC-002, as written | DeepSeek harness (ACP), real CLI | Durable (gated) | same | Same |
| RT-05 | same | UC-002, as written | Native AutoByteus runtime | Durable (gated) | same, on a local OpenAI-compatible provider | Same |
| RT-06 | same | UC-002, as written | Antigravity, real `agy` 1.6.4 | Durable (gated) | same, on a local Gemini endpoint | TESTING.md: a scripted CLI alone does not prove it |
| J-01 | UC-001, UC-005, UC-009; AC-001, AC-005 (form), AC-009 | UC-001, as written | Isolated desktop instance of the fresh build | Journey | create and edit a Team, add a local tool and an MCP server's tools, save, reopen; empty state; package Team mark and Reset; agent page; Chinese | AC-001 says "in the real app" |

- Test progress log needed: `Yes`.

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| TT-05 | A user adds an MCP server's tool to a Team, later removes that MCP server, then starts the Team | The user: the server is no longer wanted and the Team was not edited. Removing an MCP server is an ordinary settings action | None | Nothing is held; the model is scripted | Passed | - |
| TT-06 | A user runs the member's agent on its own; a member delegates a Task to an agent; the same agent is in a second Team | The user and agents in daily use; all three are listed in UC-007 | None | Scripted model replies | Passed | - |
| PK-02 | The user opens a package Team, sets its default runtime/model and saves | A user choosing a model for the Team; the form sends every field | None | Nothing | Passed | - |
| APP-02 | A user imports an application, it starts a run, and the user tries to change its Team on the Team page | A user who wants the application's agents to have one more tool | None | Nothing | Passed | - |
| APP-03 | An application's author imports its folder as an application package and as an agent package, starts its Team from Studio, and adds a tool to the Team while it runs | The author, working on the application: the second import is the one way the app lets the Team be saved | None beyond the two imports | Nothing | Passed | - |
| APP-04 | A user installs an application whose Team lists a tool from an MCP server the user has not configured, and starts it | The user; an application author cannot know which MCP servers the node has | None | Nothing | Passed | - |
| PRB-01 | A user has an application running and adds a tool to one of its agents on the agent page | The same user as APP-02 | None | Nothing; the folder is also an agent package so that the save is allowed | Passed | - |
| PRB-02 | A user removes a tool from a running agent or Team on Claude, and the agent is asked to use it | An ordinary removal; the model's call of the removed tool is what the scripted model supplies | A model that still picks a tool it was told is gone | The model's call is scripted | Passed | - |

## Durable Coverage To Add

Server paths under `autobyteus-server-ts/`.

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| TT-01 to TT-09 | `tests/e2e/agent-team-definitions/team-tools-in-runs.e2e.test.ts` | No E2E case for Team tools |
| APP-01 to APP-04 | `tests/e2e/agent-team-definitions/application-team-tools.e2e.test.ts` | The application path has its own change signal and launch check |
| RT-01 to RT-06 | `tests/e2e/runtime/teams/team-tools-real-runtimes.e2e.test.ts` (in the file each runtime runs as `<runtime>` RTT-01 start and call, RTT-02 live add, RTT-03 live removal) | Each runtime passes the list its own way |
| TT, RT, APP support | `tests/e2e/helpers/scripted-team-model.ts` | One local model for the four provider protocols, so the real programs run without a provider |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| PK-01, PK-02 | `tests/e2e/personal-settings/package-personal-settings.e2e.test.ts` | Team tools across a package update and Reset | Reuses its stubbed package |
| REPO-03 | `tests/e2e/agent-definitions/agent-definitions/json-file-persistence-contract.e2e.test.ts` | Add `toolNames: []` to the expected Team file | The one test this ticket made untrue |

## Durable Coverage To Remove

| Existing Path / Test | Obsolete Assertion And Why | Evidence | Replacement |
| --- | --- | --- | --- |
| None | - | - | - |

## Desktop Application Validation Plan

- Desktop framework / shell: Electron.
- Instructions used: `TESTING.md` (surfaces and Rules), `docs/isolated-app-instances.md`.
- Web-equivalent behavior: the Team form, Team page and agent form.
- Shell-specific or lifecycle behavior: none changed; the build itself is proven by BLD-01.
- Chosen approach: an isolated instance of the fresh-start build, driven through its debugging port.
- Server/frontend setup: the instance's embedded server with its own data folder.
- How the run avoids disturbing the running app: own ports and data folders; only instances I start are stopped.

## Live Environment And Fixture Plan

- Order: fresh clone and build (BLD-01); test clone, install and server build; repository suites; new E2E; real CLIs;
  desktop journey.
- Environment: `env -i` with `PATH`, temp `HOME`, `TMPDIR`; one heavy run at a time; `--maxWorkers=2` where the pool
  would exceed it.
- Evidence: test logs with headers, per-member tool lists and model-request tool names, `team-config.json` and
  `personal-settings.json` contents, screenshots of the desktop journey.
- Owned processes and temporary state: everything under `/private/tmp/api965/`; isolated instances stopped by ID.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| Desktop builds for other operating systems, signing, notarization | Need the release runner | Low: no shell or packaging input beyond the generated types | No | Release pipeline |
| Real provider models | Every model is scripted: the changed boundary is the tool list each program gets, not model behavior | Low | No | None |
| A delegated Team on another node | It uses that node's own definition (DEC-004); no transfer code changed | Low | No | None |

## Plan Changes During The Round

| What Changed | Why |
| --- | --- |
| TT-06: the member that delegates belongs to a second Team (`TT Leads`), not to the Team under test | A teammate cannot be delegated to, by design |
| APP-02 rewritten, APP-03 split into APP-03 and APP-04 | An ordinarily imported application's Team cannot be saved (older rule), and a run the application starts does not follow definition changes (older composition) |
| PRB-01, PRB-02 added | To tell whether two observed behaviors come from this ticket |
| RT-01: a removal on Claude is proven by the notice and a refused call, not by the tool leaving the request | Claude Code keeps a removed MCP tool's definition while its process runs (PRB-02) |
| One older E2E expectation updated | REPO-03 found it stale |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None. Three behaviors seen here are older than this ticket and fail no criterion; they are recorded as follow-ups (FU-004, FU-005) and in the execution report | - | `evidence/API-PRB-01-application-run-tool-changes.log`, `evidence/API-PRB-02-claude-removed-tool.log` | - |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: implementation's probe (IMP-01) is the pattern for TT-02 to TT-08; it is replaced by durable cases, not reused.
