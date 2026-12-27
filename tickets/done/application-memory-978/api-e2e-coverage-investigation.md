# API/E2E Coverage Investigation: autobyteus-978

## Investigation Meta

All paths are in `tickets/in-progress/application-memory-978/`.

- Requirements Doc: `requirements-doc.md` (SR-009)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (SR-009)
- Supplemental Task Artifacts: `data-contract.md` (SR-008)
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (round 4, CRR-004, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record / Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md` (after the first result)
- Current API/E2E Revision ID: `API-REV-002` (round 2, `Pass`)
- Current Investigation Round: 2
- Trigger: round 1, code review pass CRR-002; round 2, code review pass CRR-004 (task_size Large, architectural_risk High)
- Prior Investigation Reviewed: round 1 (this file)
- Latest Authoritative Investigation: this file

## Round 2: What Changed And What It Needs

- Upstream now: `requirements-doc.md` SR-009 (DEC-005), design SR-009, ARCH-REV-004, IR-004, CRR-004.
- Requirement change: REQ-003 and AC-003 narrowed. A conversation begun before the update can keep its earlier
  instructions; for such a run AC-003 asks for what AutoByteus composes and passes at resume. "Accepted" lists what
  each runtime then tells the model, and bounds Claude Code's case: until it compacts the conversation.
- Code change: none. `git diff 53f1f35398 HEAD` outside tickets holds documents, my round 1 tests and one new
  integration test. Installed CLI versions are those of round 1. Round 1 results on product source are reused.
- Re-decide API-07, API-08 and API-13 against SR-009 and the corrected documents.
- Gap found in the new basis: no round has shown that compaction ends Claude Code's old instructions. DEC-005, the
  release note text and three documents state it, on the vendor's page alone (API-15).
- Windows (raised by the review): the shipped Windows app runs the server only inside its own Linux, at
  `/home/autobyteus/data`, and neither moves nor deletes data of an older native Windows server
  (`autobyteus-web/README.md` 92-96, `docs/electron_packaging.md` 1246). The migration therefore meets Linux paths
  there (API-12), and no Windows shell code changed. No added case.

## Current Requirement And Design Basis

Each application keeps its agents' memory in its own home, `<data>/applications/<folder>/memory/`, with the platform's
structure (run folders, semantic, global semantic and episodic memory). A run belongs to one home: the application that
started it, else the application that owns the agent or team, else the platform. The run is told its home's semantic
folders. `search_memory` searches the asking run's home only. At the first start after the update, migration
`20261227_application_memory_folders` moves existing application memory and corrects the paths moved runs store about
themselves (data contract 9.1). Everything the user can do with runs and memory keeps working (REQ-005), Memory Sync and
phone access treat moved runs as before (REQ-006).

Accepted limits, not failures: words in old conversations keep old paths; an old Antigravity or Grok Build conversation
keeps the instructions of its creation (design, "Risks"); Memory Sync uploads each corrected file once more; the source
path in `published_artifacts.json` is not corrected.

Reviewed source: `2a1320d736`. Commit validated: `53f1f35398` (documents only after the reviewed source;
`git diff --stat 2a1320d736 HEAD -- . ':(exclude)tickets'` is empty).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-013.
- Real-use scenarios added from the implemented behavior: after the update the user opens, from an old conversation,
  a knowledge document the agent changed, a file it published, a file sent to a teammate and a file another node sent
  (API-03, API-04: the four kinds of stored path step 7 corrects besides attached pictures); Memory Sync on a node that
  synced before the update (API-05); a conversation begun before the update, continued after it on each real runtime
  program (API-07, API-08).
- Scenarios that fit no listed use case: None.
- Scenarios the designer rejected as contrived: none are recorded as such; Agent Orgs started by applications and a
  lock against reading other folders are out of scope and are not tested.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 application starts an agent or team | Changed | REQ-001..003, AC-001, AC-003, AC-009 | Prove the new homes, prompt and catalogs (API-02, API-07, API-08) |
| UC-002 user starts an application's agent | Changed | AC-002 | Prove with real runtime programs (API-07) and an upgrade (API-04) |
| UC-003 application starts a shared agent or team | Changed | AC-002 | Unit/integration (reused); Memory page shows both homes (API-03) |
| UC-004 application agent searches memory | Changed | REQ-004, AC-005, AC-007 | Real tool, real embedding model (API-09) |
| UC-005 platform agent searches memory | Changed | AC-006 | Same (API-09) |
| UC-006 browse, search, open, resume, delete | Passing through | REQ-005, AC-008 | Prove unchanged on GraphQL and an isolated instance (API-03, API-11) |
| UC-007 first start after the update | New | REQ-007, AC-011, AC-012 | Prove on data a released build wrote (API-02, API-03, API-12) |
| UC-008 application removed, added again | Passing through | REQ-005 | Removed before the update, added after (API-03) |
| UC-009 Memory Sync | Passing through | AC-010 | Real source and hub across the update (API-05) |
| UC-010 paired phone opens a file | Passing through | AC-010 | Real pairing and read on moved files (API-06) |
| UC-011 platform runs | Passing through | AC-004 | Unit byte equality (reused); platform bytes unchanged by the update (API-02, API-03) |
| UC-012 standalone host | Changed | REQ-001 | Prove where a standalone run writes (API-10): no existing test asserts it |
| UC-013 application agent works with shared agents, also on another node | Passing through | REQ-005 | Two real nodes (API-04) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Memory homes, home rule, layout, search scope, catalogs | Unit and integration suites (IMP-18, IMP-20) | Low | — |
| API / transport / contract | Yes | Same GraphQL and REST answers from new places; `search_memory` description | Built-server E2E (IMP-19, IMP-22) | File opening routes for moved changed/received/reference/published files | Built servers on released data |
| Frontend component / state | Yes | One Memory page sentence | Web unit, Memory page probe (IMP-07, IMP-11) | Low | Isolated instance |
| Browser integration / user journey | Yes | History, Memory page, file views of moved runs | None across an update | The user's clicks on an upgraded folder | Isolated instance |
| Authentication / session / permissions | Yes | Phone access rule for `applications/<folder>/` | Unit test | Real paired-phone request | Built server with a phone credential |
| Desktop renderer / web-equivalent UI | Yes | As above | As above | As above | Isolated instance |
| Desktop shell / Electron-specific | No | No file of `autobyteus-web/electron` changed | — | — | — |
| Process / lifecycle | Yes | Startup migration and capability order; standalone host | IMP-19, IMP-21 | Standalone host write location | Standalone host run |
| Persisted-data transition | Yes | Folder moves and stored path correction | Migration tests, one released-data start (pictures only) | Changed, reference, received files; Sync; Linux file system | Built releases on two nodes; Linux container |
| Worker / queue / distributed coordination | Yes | Paired-node files land in an application run folder | Unit (received files) | A real exchange before and after the update | Two built nodes |
| External integration | Yes | Instructions and writable folders handed to CLI programs | Unit with fakes per backend | What each real CLI sends its model, on new and resumed runs | Real CLIs with a scripted local model |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-memory-978`, branch
  `codex/autobyteus-978-application-memory`.
- Stack: Node 22 / pnpm workspace; server (`autobyteus-server-ts`), Nuxt/Electron web (`autobyteus-web`).
- Project testing guideline: `TESTING.md` (root), with `TEST-CATALOG.md`. Also `AGENTS.md`, `DESIGN.md`, `RELEASE.md`,
  `docs/isolated-app-instances.md`.
- Conflicting or unclear instructions: none found.
- Changed build-input paths: `autobyteus-server-ts/scripts/evaluate-memory-search.mjs` (`*/scripts/**`). Fresh-start
  build case: API-14.
- Required secrets: N/A. No live provider is needed: the changed behavior is what is put into the model request and
  where files lie, which a scripted local model records exactly. `AUTOBYTEUS_TEST_VAULT` is not set here.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` Environments, Rules | Test safety | E2E and server probes under `env -i` with a temp resolved HOME; never the user's app or `~/.autobyteus`; migrations only on made-up data; one heavy run at a time |
| `TESTING.md` Fresh-start build | Build proof | Fresh clone, frozen install alone, the release job's build command |
| `TESTING.md` Changes that reach other features | Runtimes | A change to how agents run on a CLI is checked by starting an agent on each affected real CLI |
| `docs/isolated-app-instances.md` | Desktop evidence | `pnpm isolated-app start --app <app> --data-root <owned dir>`; server data is `<root>/server-data` |
| `tests/e2e/runtime/teams/team-tools-real-runtimes.e2e.test.ts` | Real CLIs with a scripted model | How each CLI is pointed at `tests/e2e/helpers/scripted-team-model.ts` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server at HEAD | worktree | `pnpm -C autobyteus-server-ts build`; `dist/app.js --data-dir <temp> --host 127.0.0.1 --port <free>` | Temp data and HOME | "Server listening" and GraphQL answers | SIGTERM, temp folder removed |
| Released server v1.5.21 | temp folder | `git archive v1.5.21` into a new folder, frozen install, build | Built for this run (log in evidence) | Same | Same |
| Scripted models | test process | `startScriptedTeamModel`, LM Studio stand-ins | Loopback only | Listening | Closed by the test |
| Real CLIs | installed | `codex`, `claude`, `grok`, `dsh`, `agy` with disposable configuration | No real account or key | A reply arrives | Child processes of the server |
| Isolated desktop instance | worktree / fresh clone build | `pnpm --silent isolated-app start --app <built app> --data-root <mine>` | Own ports and data | Backend health and window | `pnpm --silent isolated-app stop <id>` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Data written by a released build | v1.5.21 server, probe application package, public GraphQL/REST/WebSocket, scripted tool calls | Made-up data only | Temp folders removed |
| Probe application | `tests/fixtures/application-configuration/build-package.mjs`, extended per test in its own temp copy | Temp package | Removed |
| Paired nodes, Sync hub, paired phone | Public mutations and routes (`helpers/pair-nodes.ts`) | Node keys and tokens stay in temp folders and are never printed | Removed |

## Persisted Data Transition Coverage Basis

- Approved decision: `Migration Required`.
- References: design "Persisted-Data" and step 7 (D-9); handoff "Persisted Data Transition Check".
- Representative existing data and required behavior: application agent and team runs written by v1.5.21 with
  attached pictures, changed knowledge and workspace files, a published artifact, reference files between members, a
  file from a paired node; platform runs beside them. Required: all open after the update, platform bytes unchanged.
- Evidence planned: API-02 (migration tests, real starts), API-03 to API-06 (surfaces on upgraded data), API-12 (Linux).
- Completion and recovery: a start force-stopped mid-move and started again (API-17); second start changes nothing (API-03); warnings, retries and a failed predecessor are
  covered by migration tests (reused, API-02).
- Upstream ambiguity: none.

## Independent Group Pick

(The group pick was recorded before the implementation handoff was opened.)

From `TEST-CATALOG.md`, using the requirements, design, data contract and changed-file list.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `memory` | Homes, layout, semantic folders, catalogs, search, Memory page text | — |
| `work-journal` | Journals move with their runs; catalogs and search read them | 6 |
| `migrations` | New `20261227_application_memory_folders`, registry, frozen copies | 6, 9 |
| `run-history` | Every by-ID lookup and listing now spans homes; metadata store | 6 |
| `agent-runs` | Run creation places the run; status projection; prompt composer | 8 |
| `teams` | Team run manager places the run | — |
| `orgs` | Org history catalog changed; an Org's unit run lives in a home | 6 |
| `collaboration` | Delegated runs, compositions that look a run up | 6 |
| `context-files` | Containment check of attachments now per home | 6 |
| `user-files` | File changes and published artifacts of moved runs | 6 |
| `projects` | Message reference views read run files | 6 |
| `phone` | Phone reads run files of application runs | 6 |
| `remote-collaboration` | Received files; phone file access (`node-files`) | 9 |
| `memory-sync` | Scanner walks every home | — |
| `app-runtime` | How an application's runs are created; standalone host | 9 |
| `app-config` | Launch of an application; its E2E changed | — |
| `server-lifecycle` | Startup binds the rule and Sync folders after capabilities | 9 |
| `restart-resume` | Moved runs resume after a restart | — |
| `agent-definitions` | `agent-definition-service` owner check now shared | — |
| `agent-tools`, `mcp-and-tool-lists` | `search_memory` description and asker input | 2 (description only) |
| `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | Each runtime's prompt names the run's home | 8 |
| `others` | Always | — |

Not picked: `runtime-switch`, `compaction`, `token-usage`, `conversation-view`, `streaming`, `composer`,
`run-settings`, `background-tasks` (they reach a run by ID or by the folder they are handed; no changed file of
theirs); `ts-*`, `stream-contracts` (no file of those packages changed); `web-shell` (one localization sentence).

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| All groups in the table above | Both | Cases below |
| `llm-providers`, `node-access` | Implementation only | Real differences: `embeddings/embedding-index.ts` (search filter) is under `llm-providers`, covered by API-09; `phone-file-access` tests live in `node-access`, covered by API-06 |
| `workspaces`, `app-catalog` | Implementation only | Layout getter removal and the application folder record; unit/integration reused (API-02), workspace paths seen in API-03 |
| `web-shell` | Implementation only | Localization sentence; web checks reused (API-02) and read in API-11 |
| `app-pages`, `extensions`, `runtime-management` | Implementation only (added by it while testing) | Their E2E launch application runs; reused IMP-22, IMP-15 |

## Existing Durable Coverage Inventory

The implementation added or updated the coverage listed in its Test Impact Plan; its removed-name searches and runs
(IMP-18, IMP-20, IMP-22) found no stale test left. I judge those files `Still Valid` and reuse their results. The
files that matter for what I add:

| Path / Test | Current Assertion Or Intent | Related Requirement / AC | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/e2e/app-data-migrations/application-memory-folders-startup.e2e.test.ts` | v1.5.21 data moves, pictures open, runs resume, new runs write to the application | AC-001, 003, 008, 009, 011 | Still Valid | IMP-19, 9/9 | Keep; no file-change, reference, published or received file in it |
| `tests/unit/app-data-migrations/application-memory-folders/*` | Moves, step 7 fields, warnings, retries | AC-011, AC-012 | Still Valid | IMP-18 | Reuse |
| `tests/e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts` | A standalone run switches runtime and continues | UC-012 adjacent | Needs Update | It never asserts where the run is written | Add the home assertions (API-10) |
| `tests/e2e/memory-sync/*` | Sync between two built servers with seeded platform runs | AC-010 | Still Valid | IMP-22 | Application folders across an update are not in it (API-05) |
| `tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` | Delegation and files between nodes, platform runs | UC-013 | Still Valid | Unchanged area | Application runs across an update are not in it (API-04) |
| `tests/e2e/node-files/node-files.e2e.test.ts` | Phone reads by path | AC-010 | Still Valid | Unit for the new rule | Real paired read of a moved file (API-06) |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | All; AC-004 | No user sequence | Build and repository checks at HEAD | Existing Test | server build; `check:test-catalog`; licensing; hygiene; `check:module-cycles --ticket` | Cheap gates before realistic runs |
| API-02 | UC-001 to UC-013; AC-001 to AC-012 | No user sequence | Implementation's recorded suites | Reused | IMP-18, 19, 20, 21, 22, 15, 06, 07, 11 | Source unchanged since the reviewed commit |
| API-14 | Release build | No user sequence | Fresh clone, frozen install, desktop build; Docker builder stage | Temporary Probe | `TESTING.md` Fresh-start build commands | A proof of one commit's build, not a test to keep |
| API-03 | UC-007, UC-006, UC-008, UC-003; AC-008, AC-011, AC-001, AC-009 | Passed | Built v1.5.21 data, built HEAD server, GraphQL/REST | Durable | New gated E2E: released server writes changed, published and reference files; update; open each; delete; app removed and added; platform agent in two homes; second start | |
| API-04 | UC-013, UC-002, UC-007; AC-008 | Passed | Two built nodes, paired | Durable | In the same suite family: received file made on v1.5.21 opens after the update; a new exchange after it | |
| API-05 | UC-009; AC-010 | Passed | Source and hub across the update | Durable | Sync before and after; compare the hub's files | |
| API-06 | UC-010; AC-010 | Passed | Paired phone routes on moved files | Durable | Pair a phone; read moved files; `db/`, `_global` refused | |
| API-09 | UC-004, UC-005; AC-005, AC-006 | UC-004, as written | `search_memory` tool with the real embedding model | Temporary Probe | Built server, scripted CLI calls the tool as application and platform agent | Downloads a model; separation logic has durable unit and E2E tests with a fake model |
| API-10 | UC-012; AC-001 | UC-012, as written | Standalone host | Durable | Add home assertions to the standalone conversation test and run it | |
| API-07 | UC-001, UC-002, UC-006, UC-007; AC-003, AC-008 | Passed | Real `codex`, `claude`, `grok`, `agy`, native, on built servers | Temporary Probe | A conversation begun on v1.5.21 is continued after the update; a new application run; read each model request; Codex writes a knowledge file | One-time upgrade behavior against installed programs; the composed text per backend has durable unit tests |
| API-08 | UC-001, UC-006; AC-003 | Passed | Real `dsh` (its relay target is fixed, so the server runs in the test process) | Temporary Probe | New application run; restart it and read the instructions sent | Same as API-07 |
| API-11 | UC-006, UC-007, UC-002; AC-008, AC-009, AC-013 | Passed | Isolated desktop instance on upgraded data | Journey | History, open runs, file views, Memory page Browse and Search, resume, delete; added during the run: show application runs, start the application's team from the Agent Teams page, delete that team run | |
| API-12 | UC-007; AC-011 | UC-007, as written | Linux (test-owned container): migration tests and the upgrade suite | Temporary Probe | In the Docker builder image built by API-14 | Platform proof of the same durable tests |
| API-13 | UC-004, UC-006; AC-013 | No user sequence | Tool description, Memory page text, glossary and module docs | Temporary Probe | Read what the model and the page show, and the documents | A reading check |
| API-15 | UC-006; AC-003, REQ-003, DEC-005 | Passed | Real `claude` through built servers: a conversation begun on v1.5.21, resumed, then compacted by Claude Code | Temporary Probe | Own Anthropic stand-in that reports a nearly full window for one reply; read the instructions of each model request before compaction, after it, and after another restart | The stated end of the accepted limit is in documents and release notes and was not shown |
| API-16 | UC-006; AC-003 | No user sequence | The implementation's new integration test (moved Claude run, what reaches the SDK) | Existing Test | `vitest run` on `claude-moved-application-run-resume.integration.test.ts` | It is the durable proof of the narrowed criterion |
| API-17 | UC-007; AC-011, REQ-007 | Passed | Built v1.5.21 data, built HEAD server quit (SIGTERM), then force-killed (SIGKILL), during its first start, reopened, started again 15 minutes later | Temporary Probe | Quit, then force-kill, the server once the first run folder has reached the application's memory; check that it stopped with runs on both sides; reopen at once and use the runs; start again after 15 minutes of real time; every run moved once, listed and resumable | Closes the gap round 1 left in the lifecycle score: an unfinished attempt was shown by the migration's tests, not by stopping a real start. The design says the next start finishes it; the runner treats a RUNNING record as in progress for 15 minutes |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-03 | On v1.5.21 an application's agent keeps a note, changes files, publishes one, sends one to a teammate; the user updates; he opens them from the old conversations, deletes an old run, adds the application again | Any user of an application, continuing his work after an update | None | Model replies and tool calls are scripted; no timing | Passed | |
| API-04 | A user starts an application's agent from the Agents page; it asks a shared agent on his second node, which sends a file back; later he updates and opens that file | A user with two nodes; UC-013 is supported use | None | Scripted agents; no timing | Passed | |
| API-05 | A node that syncs its memory to a hub is updated and syncs again | Anyone with Memory Sync on | None | None | Passed | |
| API-06 | A user with a paired phone opens a file of an old application run after the update | A phone user reading his agent's work | None | The phone is the test's HTTP client with a real pairing credential | Passed | |
| API-07 | A user talks to an application's agent on a CLI runtime, updates, and goes on in the same conversation; also starts a new one | Every user of a long conversation | None | The model is scripted; the programs are real | Passed | |
| API-08 | The same for DeepSeek Harness, with the app restarted | Same | None | Model scripted; server in the test process | Passed | |
| API-11 | After the update the user opens the app, looks through his runs and the Memory page, goes on in an old run, deletes it, shows application runs, starts the application's team and deletes that run | Every user after an update; only a run the user started offers a permanent delete, so a team delete starts with his own team run | None | Data made by scripted agents; the model is a stand-in | Passed | |
| API-15 | A user has a conversation with an application's agent on Claude Code, updates, goes on in it; it grows until Claude Code compacts it on its own; he goes on, and later restarts the app and goes on again | Every user of a long conversation | None | Model replies and their token counts are scripted by a stand-in; Claude Code decides by itself to compact; nothing is held or delayed | Passed | |
| API-17 | A user updates and opens the app; while its first start is still moving application memory he quits or force-quits it, or the machine loses power; he opens it again at once and goes on working; another day, or an hour later, he restarts it | Anyone on the first start after an update, sooner the more runs he has | The stop falls while runs are being moved; the design plans for it | The server is sent SIGTERM (ordinary quit) or SIGKILL (force-quit, power loss) when the first moved folder appears; nothing else is held or delayed; the 15 minutes pass in real time | Passed | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-03 | `autobyteus-server-ts/tests/e2e/app-data-migrations/application-memory-folders-files.e2e.test.ts` (scripted model: `tests/e2e/helpers/tool-calling-model-stand-in.ts`) | Step 7 is what keeps old files openable; unit tests rewrite made-up records, only a released build writes the real ones |
| API-04, API-05, API-06 | `autobyteus-server-ts/tests/e2e/app-data-migrations/application-memory-folders-two-nodes.e2e.test.ts` | Received files and Sync across the update need a second node |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-10 | `tests/e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts` | Assert the run and its knowledge folders lie in the application's home of the host's data folder, not in `memory/` | |
| API-04 | `tests/e2e/helpers/built-studio-roots.ts` | An optional fixed port for two nodes (needed) | |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Shell: Electron. Instructions: `TESTING.md`, `docs/isolated-app-instances.md`.
- Web-equivalent behavior: run history, run and team views, file and artifact views, Memory page.
- Shell-specific behavior: none changed. The instance also shows the bundled server migrating at its first start.
- Approach: a packaged build of this commit (from the fresh clone of API-14) on a data folder the released server
  filled, so the user surfaces are seen after a real update.
- Not disturbing the running application: `isolated-app` gives its own ports and data root; only my instance is stopped.

## Live Environment And Fixture Plan

- Startup: released server writes data into `<root>/server-data`; stop it; start the isolated instance on `<root>`.
- Choices that affect the run: native runtime through a local LM Studio stand-in so resume works inside the instance.
- Readiness: `/rest/health`; the window listed on the control port.
- Seed data: as API-03.
- Journeys: AC-008's list (Memory Browse and Search, history, open, resume, delete; agent and team).
- Evidence: screenshots, GraphQL answers, the migration's log lines.
- Cleanup: instance stopped, data root removed, stand-in closed.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| Live provider inference | Changed behavior is the request content and file places, recorded exactly by a scripted model | Low: a real model reading a different folder name | No | None |
| A run on a Windows PC | None here. The shipped app runs the server inside its own Linux (WSL), covered by API-12 (arm64); an older native Windows server's data is left unused | Step 7's handling of Windows-written paths stays unit-tested only; linux/amd64 not built | No | Delivery's release pipeline |
| Real phone app | The server rule and route are what changed; the phone client is unchanged | Low | No | None |

## Ambiguities Or Reroute Triggers

Found during execution (round 1):

- **API-07, `Design Impact`:** the design takes for granted that instructions are composed again at each start and so
  name the new folders (design review report, "UC-006, go on on Claude, Codex, ACP"). Claude Code records the system
  prompt on a conversation's first request and reuses it on resume, so a conversation begun before the update is still
  told the platform folders. For the Solution Designer: pass the SDK's `snapshot: false` on resume, or ask the user to
  accept it as he accepted Antigravity and Grok Build.
- **API-08, for the same decision:** a resumed DeepSeek Harness run is sent the creation-time instructions (old
  folders) before the current ones. The released build sends both too; this change makes them disagree.
- **API-13, `Local Fix`:** one module document sentence about `search_memory` is no longer true.

## Investigation Decision

- Round 2: proceed. The new integration test is `Still Valid` (it asserts AC-003 as narrowed and says what it does not
  prove). No durable test to add, update or remove: what Claude Code does with its instructions is the vendor's behavior,
  which the design leaves unpinned; API-15 is a temporary probe.
- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (add, update; none removed)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: N/A
- Notes: heavy runs one at a time; machine load is recorded, not waited for.
- Round 2 outcome: all planned cases ran and passed (API-15, API-16, API-17; API-07, API-08, API-13 decided again). No
  reroute. API-17 found the retry delay of the migration runner, older than this ticket: FU-009.
