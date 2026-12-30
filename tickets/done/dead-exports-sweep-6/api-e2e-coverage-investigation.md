# API/E2E Coverage Investigation · autobyteus-161 (Round 37) `dead-exports-sweep-6`

## Investigation Meta

- Requirements Doc: [requirements-doc.md](requirements-doc.md) (Approved, SR-001)
- Investigation Notes: [investigation-notes.md](investigation-notes.md) (E1–E13)
- Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Design Spec: [design-spec.md](design-spec.md) (SR-002)
- Supplemental Task Artifacts: `evidence/SD-01` to `SD-05`, [follow-ups.md](follow-ups.md)
- Design Review Report: [design-review-report.md](design-review-report.md) (ARCH-REV-001 Pass)
- Implementation Handoff: [implementation-handoff.md](implementation-handoff.md); [implementation-revision-record.md](implementation-revision-record.md) (IR-002)
- Code Review Report: [code-review-report.md](code-review-report.md); [code-review-revision-record.md](code-review-revision-record.md) (CRR-002 Pass)
- API/E2E Revision Record: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001` after the first result
- Current Investigation Round: 1
- Trigger: implementation review passed, CRR-002
- Commit under test: `8a527cc0d4` (source last changed at `4ab3ead70d`); base `952947ea34`

## Current Requirement And Design Basis

Unused exports, unread values and options only tests set leave application packages, update notifications, tool list updates and the services they touch (REQ-001). Nothing the node does changes (REQ-002) and no production behaviour loses its check (REQ-003). Two things nobody can see go: the `tool_list_update_notice` metadata label (DEC-005) and the package registry's unread `diagnostics` and `refreshedAt` with their disk checks (DEC-006).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-005.
- Real-use scenarios added from investigating the implemented behavior: a failed update of a listed application (rollback); a package folder the user moved or deleted after installing it (the removed disk checks ran on every read); a node opened again after a day (the first update pass finds its sources due); an update that fails during that pass; a user's edits to an Org definition at a package update (the kind list is now shared).
- Scenarios that fit no listed use case: `None`.
- Rejected by the designer, not tested: an import with another `sourceKind`; a registry without an app root.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 dead code gone | Changed (structure) | AC-001 | Reused checks |
| UC-002 applications | Passing through | AC-002, AC-003 | Built server, head against base (API-03); standalone host suites (REPO-01) |
| UC-003 update checks | Passing through | AC-002 | Built server, real first pass, head against base (API-04); runtime kind rests on IMP-11 |
| UC-004 tool list notices | Passing through | AC-002, AC-004 | Native run with a stand-in model, head against base (API-05) |
| UC-005 packages, skills, MCP, media | Passing through | AC-002 | Built server, head against base (API-06, API-07) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | 34 source files, removals in place | IMP-11, IMP-12 (480 server files), IMP-21, IMP-24 | a removal that only the composed server would miss, or a difference no assertion reads | built server, head against base |
| API / transport / contract | Types only | `api/graphql/types/application-packages.ts` | typecheck, resolver tests | an answer difference | GraphQL and REST, head against base |
| Standalone application host | Yes | fixed registry snapshot | host unit and integration suites | built standalone host suites, not selected by the implementer | run them (REPO-01) |
| Process / lifecycle (timers, scheduler, retries) | Yes | scheduler, pass, tool list retries | fake-clock suites | the real clock and timer in the composed server | built server |
| Persisted-data transition | No (`Not Affected`) | — | — | formats compared on disk | built server |
| Frontend / browser / desktop shell | No | no web file, GraphQL document or schema change | — | — | — |
| Authentication, distributed | No | — | — | — | — |

## Project Execution Discovery

- Assigned task worktree: `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-6`
- Project type and runtime stack: pnpm monorepo; Node 22 server, Linux aarch64
- Project testing guideline: `TESTING.md` with `TEST-CATALOG.md`, repository root
- Conflicting, missing, or unclear project instructions: none
- Changed build-input paths: `None` (DEC-009)
- Required environment variables or secrets available: `N/A` (no provider or token is used)
- Safety: this workspace has `/opt/autobyteus/system-level`, so a test server here is a node with node installs: automatic agent-runtime updates are on by default. Probe servers that live long enough for an update pass set `AUTOBYTEUS_TEMPORARY_COMPUTER=1`.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md`, `TEST-CATALOG.md` | project testing rules | `env -i`, scratch `HOME`; never the user's node or data; groups by feature |
| Review request, design "Guidance For Implementation" | ticket constraints | one heavy job at a time; no real provider call; no release or tag; never commit `dist/` |

## Independent Group Pick

Not fully independent: the design spec, which I read first, lists its groups. I fixed this pick from the changed files against the catalog's `Code:` lines, the catalog's cross-cutting kinds and a search for tests that name a changed owner, before reading the handoff's Test Impact Plan.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-catalog` | application package registry, stores, command service, listing | 1 (inputs now required) |
| `app-runtime` | the standalone host's snapshot; tests build package owners | 1 |
| `updates`, `runtime-installs` | pass, scheduler and services lose clock and random inputs | 1 |
| `agent-packages` | `package-edit-capture.ts` | — |
| `skills`, `mcp-and-tool-lists`, `agent-definitions` | services lose `resetInstance` and `getInstance` options | 7 (new test helper) |
| `running-agent-updates` | tool list update service and store | 1 |
| `user-files` | media storage service | — |
| `team-org-definitions`, `agent-runs` | edited tests | 7 |
| `others` | every ticket | — |
| `app-config`, `app-pages`, `autobyteus-runtime`, `remote-collaboration`, `migrations` | my search only: one suite each starts the built standalone host, which reads the changed snapshot | 1 |

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| the named groups and `others` | Both (the plan adds nothing I lack) | reuses the implementer's runs |
| `app-config`, `app-pages`, `autobyteus-runtime`, `remote-collaboration`, `migrations` | My search only | a finding: the five suites were not run. Run them (REPO-01) |

### Group Evaluation

Judged from each group's file list after the cases ran. The ticket adds, moves and renames no test; it edits setup in 37 test files and adds one helper outside any group (`tests/helpers/forget-process-instance.ts`).

| Group | Test Files Now | Your Answer | Reason | The Plan's Answer | Where They Differ |
| --- | --- | --- | --- | --- | --- |
| `updates` | 42 | Still one feature | What has an update and applying it: the Notification Center, the desktop updater, About, and the node's source updates | Still one feature | — |
| `app-catalog` | 21 | Still one feature | Packages, bundles, listing, install, replace, remove | Still one feature | — |
| `app-runtime` | 119 | Still one feature | Running an application: engine, platform, workers, storage, orchestration, standalone host | Still one feature | — |
| `agent-definitions` | 55 | Still one feature | What an agent definition is and the user's own changes to it; the `prompts` suite only asserts that the old prompt operations are gone since instructions moved into `agent.md` | Still one feature | — |
| `agent-packages` | 29 | Still one feature | Import, reload and listing of agent packages and their definitions | Still one feature | — |
| `skills` | 44 | Still one feature | Skill definitions, sources, linking, loading | Still one feature | — |
| `mcp-and-tool-lists` | 45 | Still one feature | MCP servers, gateway and the tools the user manages | Still one feature | — |
| `running-agent-updates` | 16 | Still one feature | What a running agent gets and is told when its skills or tools change | Still one feature | — |
| `runtime-installs` | 10 | Still one feature | A node's runtime installs and updates | Still one feature | — |
| `user-files` | 39 | Still one feature | Files a user gets from or gives to the node: replies, routes, artifacts, media, previews | Still one feature | — |
| `team-org-definitions` | 45 | Still one feature | What a team or org is made of | Still one feature | — |
| `agent-runs` | 128 | Still one feature | The life of one agent run | Still one feature | — |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/{unit,integration}/application-packages/*`, `app-catalog` e2e | install, update, remove, registry, listing | UC-002 | Still Valid | IMP-11, IMP-28; SD-05 A-faults | reuse; faults rerun |
| `tests/unit/update-notifications/*`, update e2e | pass, scheduler, records, runtime updates | UC-003 | Still Valid | IMP-11; SD-05 U-faults | reuse; faults rerun |
| `tests/{unit,integration}/tool-list-updates/*` | notices, retries (new case), stored list | UC-004 | Still Valid | IMP-11; T01–T08 | reuse; faults rerun |
| MCP, skills, media, package-capture suites | the same behaviour through what production runs | UC-005 | Still Valid | IMP-11, IMP-12; D, K faults | reuse; faults rerun |
| `mcp-config-service.integration.test.ts`, `agent-runtime-graphql.e2e.test.ts` | need external MCP servers / a real runtime | UC-005 | Out Of Scope here | typecheck only | none |
| 5 standalone-host suites | built standalone host | UC-002 | Still Valid | not run by anyone | run (REPO-01) |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REU-01 | AC-001 | No user sequence | flags, unused names, scans | Reused | IMP-04, IMP-05, IMP-07, IMP-20, IMP-26, IMP-29 | same files |
| REU-02 | AC-003, REQ-004 | No user sequence | typecheck, cycles, gates | Reused | IMP-02, IMP-08, IMP-10, IMP-18, IMP-23, IMP-25 | the one later commit is covered by IMP-25; no import changed |
| REU-03 | AC-002 | No user sequence | emitted JavaScript | Reused | IMP-06, IMP-27 | same source |
| REU-04 | REQ-002, AC-003 | No user sequence | server suites, harnesses, `others` | Reused | IMP-09, IMP-11 to IMP-17, IMP-19, IMP-21, IMP-22, IMP-24, IMP-28 | files changed since touch only what IMP-28 reruns |
| API-01 | AC-002 | No user sequence | built `dist`, head and base | Temporary Probe | build both; list the JavaScript files that differ; a removed name marks the base | the control the next cases need |
| REPO-01 | UC-002 · AC-003 | UC-*, as written | built standalone host | Existing Test | the five suites of the search, scripted gates on | the changed snapshot's other host |
| API-02 | AC-004 | No user sequence | suites under SD-05's faults | Temporary Probe | SD-05 script on the committed head; compare with its trial results | source and test files of those sets changed after SD-05 |
| API-03 | UC-002 · AC-002 | Passed | built server, GraphQL, signed listing stand-in, data folder | Temporary Probe | list install, failed update, update, remove, reinstall; file install, replace, remove; folder import, reload, remove; busy; refusals; restart; a moved package folder; head against base | the shipped composition and the removed disk checks |
| API-04 | UC-003 · AC-002 | Passed | built server, real scheduler and pass, GitHub stand-in | Temporary Probe | GitHub package and skill source; node closed a day; first pass; notifications; automatic updates; a failing update; checks off; head against base | real clock, random and timer with nothing injected |
| API-05 | UC-004 · AC-002 | Passed | built server, native run, MCP server, stored run folder | Temporary Probe | definition tools changed while idle and during a turn, an MCP server's tools changed, stop and continue; compare what the model received and what is stored, head against base | composition and the removed label |
| API-06 | UC-005 · AC-002 | UC-*, as written | built server, GitHub stand-in | Temporary Probe | edit an agent, a team and an org in an installed package, update, head against base | the shared kind list |
| API-07 | UC-005 · AC-002 | UC-*, as written | built server, GraphQL and REST | Temporary Probe | skills and a skill source; MCP server configure, preview, import, delete; media upload, serve, delete; head against base | services that lost members and branches |
| API-09 | UC-002 (found while running API-03) | Passed | built server, GraphQL, registry file, application data | Temporary Probe | install a folder, save a setting and a secret, install the same folder again, look at the applications, restart, install it again; head against base | a refused re-install removed the installed application in API-03 |
| REPO-02 | UC-005 · AC-003 | No user sequence | `mcp-config-service.integration.test.ts` | Existing Test | run its three SQLite-gated cases with the repository's stdio MCP fixture server standing in for the SQLite server | code review: the edited suite runs no case here, so only typecheck covered its edit |
| API-08 | all | No user sequence | repository gates after my commits | Existing Test | secret scan, artifact hygiene, licensing, test catalog | my evidence is committed |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-03 | The user installs an application from the list or a file, updates it, one update fails its check, he removes or reinstalls it; later he moves a folder he installed from and opens the Applications page | A user of the Applications page; each step is a button or an ordinary file move | 0 | the listing publisher is a local server with its own signing key; one download is held to show the busy state | Passed | |
| API-04 | The user adds a package and a skill source from GitHub, quits AutoByteus, opens it the next day; both repositories have a new commit; he turns automatic updates on; one of them cannot be downloaded | Anyone who uses GitHub packages over several days | 0 | GitHub is answered by the test; the stored check times are set a day back instead of waiting a day | Passed | |
| API-05 | While an agent is working or waiting, the user changes its tools on the agent page or changes an MCP server; he writes to it; later he stops it, changes the tools, continues | The user who adds a tool to a running agent | 0 | the model is a stand-in; one answer is held so the change lands during a turn | Passed | |
| API-09 | The user built an application in a folder and installed it. After changing and rebuilding it, or forgetting it is installed, he types the same folder in "Install from file or folder" and presses Install | The developer of an application; one ordinary action, and the web dialog has no duplicate check (`ApplicationInstallDialog.vue`) | 0 | nothing held or scripted | Passed | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| — | None | behaviour is unchanged and already checked; the faults show the checks bite; old gaps are FU-004 |

## Live Environment And Fixture Plan

- Startup order: build head; make the base control; run the standalone suites; run the faults alone (they edit sources); then each probe, head and base side by side.
- Environment: `env -i`, scratch `HOME` and `TMPDIR` under `/var/tmp/api161`.
- Evidence: probe JSON lines (head, base and their difference), the fault run's log, the suites' output.
- Cleanup: probe servers, data folders, base control, scratch; nothing of the user's.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Windows, macOS | Linux only here | low: no platform branch changed | No | none |
| Real models, real GitHub, Docker, Computer Engine, released-build upgrades, external MCP servers | need credentials, hosts or releases; no changed path is specific to them | low | No | none |
| Web specs and probes | no web file, document or schema change | none | No | none |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `No`
- Reroute Required Before Validation Execution: `No`
