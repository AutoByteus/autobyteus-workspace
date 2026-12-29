# API/E2E Coverage Investigation — autobyteus-998

## Investigation Meta

All documents are in `tickets/in-progress/delegated-failure-status-998/`.

- Requirements Doc: `requirements-doc.md` (SR-003)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `evidence/stopped-failure-status.repro.test.ts`, `evidence/repro-base.txt`, `follow-ups.md`
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report / Revision Record: `N/A — not applicable`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created after the first completed result)
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation_engineer's handoff, `Small` / `Low`, direct route
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file
- Validated tree: `f95c9d289c` (code `07cd5913bd`; `git diff --name-only 07cd5913bd f95c9d289c` lists ticket files only), base `aae0b37b50`

## Current Requirement And Design Basis

`get_agent_status` keeps every status word and adds one optional `reason`: an agent or member that is `stopped` or in `error`
whose last turn failed, and that has not started a new turn since, carries the runtime's message unchanged, also after a server
restart. A team's own line has none. Reading starts and changes nothing. One class (`DelegatedAgentStatus`) asks the existing
owner of open failures (`openTurnFailureOf`) with the run's folders (`listRootAgentMemoryDirs`).

Checked in the code during this investigation: a local delegated run is always a root of its own (`task-delegation.ts`, step 5:
"The work packet starts the run in its own root"), so the folder lookup by the delegated run's own ID covers it whoever
delegated. Delegated runs are not brought back by a server restart (`running-run-restorer.ts`: only runs a person started).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 … UC-006
- Real-use scenarios added from the implemented behavior (case IDs in Planned Cases): the manager switches a failed run's
  model before it continues it (API-11); the user's Continue button (part of API-10); a retried turn that is stopped or cut
  by a restart before it answers (API-12)
- Scenarios that fit no listed use case: `None`
- Scenarios the designer rejected (not tested): a status asked in the milliseconds before the failure record is written; a run
  on another node

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 stopped failed agent (by a person, by idling, by a restart) | Changed | INV-05 | Prove each of the three triggers on the built server |
| UC-002 stopped team with failed members | Changed | INV-05 | Built server |
| UC-003 live failed agent or member | Changed | INV-03 | Built server |
| UC-004 live team with a stopped failed member | Changed | INV-01 | Built server (the requirement asks for unit only) |
| UC-005 worked again | Passing through | INV-04 | Built server: no old reason |
| UC-006 never failed, refusals | Passing through | Existing unit cases | Reuse unit and delegated-copy results |
| Tool description | Changed | REQ-006 | Read the tool list an agent receives, native and MCP |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `DelegatedAgentStatus.read` | Unit, native and MCP (IMP-01) | Records written by a real run, not by the test | Built server |
| API / transport / contract | Yes | The tool's answer and description, native and MCP | Unit (IMP-01) | What an agent actually receives | Built server, two managers |
| Frontend component / state | No | — | — | — | — |
| Browser integration / user journey | No | No screen changes | — | — | — |
| Authentication / session / permissions | No | Ownership check is unchanged and runs first | Unit | None | — |
| Desktop renderer / shell | No | — | — | — | — |
| Process / lifecycle | Yes | Read after restart, after idle shutdown | None | All of AC-003 | Built server restarts |
| Persisted-data transition | No (read only) | Existing records are read | IMP-06 in process | Reading stored records after a restart | Built server |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | No | The runtime's message is passed on | Scripted runtimes | A real provider's wording is not this change's | — |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/delegated-failure-status-998`, branch `codex/delegated-failure-status-998`
- Project type and runtime stack: pnpm workspace, TypeScript server, Vitest, Node 22.23.1, pnpm 10.28.2, macOS arm64
- Project testing guideline path(s): `TESTING.md` (root); no closer one. Also `AGENTS.md`, `TEST-CATALOG.md`
- Conflicting, missing, or unclear project instructions: none
- Changed build-input paths: `None` (`git diff --name-only aae0b37b50...HEAD`: server `src`, `docs`, one unit test, `GLOSSARY.md`, ticket files)
- Required environment variables or secrets available: `N/A` — scripted runtimes only, no provider key, no test vault

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Project testing strategy | Server E2E under `env -i`; built-server suites need `pnpm -C autobyteus-server-ts build`; never the user's running AutoByteus; one heavy run at a time; `test:integration:prepare` once per worktree before an integration file |
| `TEST-CATALOG.md` | Test groups | `collaboration` owns the delegated-agent tools; kind 9 names groups for a server composition change |
| `tests/e2e/agent-collaboration/send-message-json-text-reference-files-built-server.e2e.test.ts` | Built node with a scripted native model | `NATIVE_CALL:` tool calls; private data root, HOME and port |
| `tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` | Scripted usage limit on a built node | `CODEX_APP_SERVER_COMMAND` = `tests/fixtures/codex-usage-limit-app-server.mjs`, state file `ok` / `limit` / `error` |
| `tests/fixtures/agy-failure-cli.mjs` | Scripted AGY, real MCP tool calls | `AGY_FAKE_CASE=linked_skills`; `CALL_TOOL:`, `LIST_TOOLS` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built server | `autobyteus-server-ts` | `pnpm -C autobyteus-server-ts build`; the suite spawns `dist/app.js --data-dir <temp> --host 127.0.0.1 --port <free>` | Private data root and HOME per run | `GET /rest/health` | SIGTERM by the suite; temp root removed |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Definitions, runs, delegations | Public GraphQL, WebSockets and the agent tools | Test-owned data root only | Removed with the temp root |
| Owner credential | `builtServerLaunchEnvironment()` | Never written to evidence | Process memory only |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected`
- Representative existing data: records written by the built server itself, read after a restart (API-06, API-07, API-15). The reader is unchanged.

## Independent Group Pick

**Not fully independent this round:** I opened `implementation-handoff.md`, its Test Impact Plan included, in the same command as
the requirements, before writing this. The pick below is argued from the catalog's own group texts and cross-cutting kinds.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `collaboration` | Owns the delegated-agent tools; their answer, description and a constructor input change | 1 |
| `projects` | Holds the one server suite that calls `get_agent_status` | — |
| `work-journal` | Renders the tool's answer | — |
| `others` | Every ticket | — |
| `server-lifecycle`, `migrations`, `nodes`, `remote-collaboration`, `app-runtime` | `build-studio-server.ts`, the server composition, changes | 9 |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `collaboration` | Both | Reuse IMP-01 (unit); add the built-server suite |
| `projects` | Both | Reuse IMP-07 (the delegated-copy suite, 20 of 20) |
| `work-journal` | Both | Reuse IMP-01 (journal line) |
| `others` | Both | Rerun architecture, catalog check and typecheck after adding the test file |
| Kind 9 groups | API/E2E only | Finding: the plan left out kind 9. The changed line adds one argument, a lookup that reads nothing until asked. A failure to build it would fail every start of the server, so the files that build the studio server are enough (API-04); their other files cannot reach the line |

### Group Evaluation

Filled after the cases have run.

| Group | Test Files Now | Your Answer | Reason | The Plan's Answer | Where They Differ |
| --- | --- | --- | --- | --- | --- |
| `collaboration` | 159 | Still one feature | Read from the group's file list: delegation (run trees, delegated-run starter and the delegated-agent tools), collaborators and recipient resolution, inter-agent messages and their streams, and the web views of those. Delegating and messaging could be read as two, but they sit on one code root (`agent-collaboration`) and the same tools (`send_message_to` reaches a delegated run; DSR-E2E-005 uses it). The new suite sits beside four built-server suites of the same folder. This ticket gives no reason to split it | Still one feature | None |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/agent-tools/delegated-agents/delegated-agent-tools.test.ts` | Answers, refusals, reason cases on real records in temp folders | AC-001, 002, 004, 005, 007, 008 | Still Valid | IMP-01, IMP-08 | Reuse |
| `tests/e2e/projects/projects/delegated-copy-model-change.e2e.test.ts` | Stopped and idle copies that never failed keep their answers | UC-006 | Still Valid | IMP-07 | Reuse |
| `tests/agent-work-journal/rendering/work-journal/platform-tool-converters.test.ts` | Journal line reads `name` | — | Still Valid | IMP-01 | Reuse |
| `tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts` | Failed turn and Continue in the app | — | Out Of Scope | No `get_agent_status`; reader unchanged | None |

No durable server test holds the `reason` field, and none reads it after a restart: **Add Durable Coverage**.

## Planned Cases

`DSR-E2E` names are the test names inside the new suite. Narrowest first.

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001…UC-006; AC-001, 002, 004, 005, 007, 008 | `No user sequence` | Unit: tool native and MCP, failure reader, journal line | `Reused` | IMP-01 | No source or test file changed since `07cd5913bd` |
| API-02 | UC-006; AC-008 | `No user sequence` | Existing server suite that calls the tool | `Reused` | IMP-07 | Same |
| API-03 | — | `No user sequence` | Server build the suites run | Existing Test | `pnpm -C autobyteus-server-ts build` | Built-server prerequisite |
| API-04 | Kind 9 | `No user sequence` | Studio server composition | Existing Test | `vitest run` of the studio-server HTTP contract, the three `studio-*` composition files and the startup e2e | The changed composition line |
| API-05 | UC-003; AC-004, AC-007 | `UC-003, as written` | Built server: live team, two failed members, one healthy | Durable (DSR-E2E-001) | New suite | Live read on real records |
| API-06 | UC-002; AC-002, AC-003 | `UC-002, as written` | Built server: team stopped by a person, then restart | Durable (DSR-E2E-002) | New suite | AC-003 |
| API-07 | UC-001; AC-001, AC-003, AC-004 | `UC-001, as written` | Built server: agent fails at delegation, server restarts while it is still in error | Durable (DSR-E2E-003) | New suite | The restart trigger |
| API-08 | UC-004; AC-005 | `Passed` | Built server: after a restart only the healthy coordinator is started | Durable (DSR-E2E-004) | New suite | Real resting members |
| API-09 | UC-005; AC-006, REQ-005 | `Passed` | Built server: works again (manager message, Continue button), stopped, restarted | Durable (DSR-E2E-005) | New suite | No old reason |
| API-10 | UC-001, UC-005; REQ-001, REQ-005 | `Passed` | Built server: manager moves a stopped failed agent to another runtime, then messages it | Durable (DSR-E2E-006) | New suite | The old failure's records move to the archive on a runtime switch |
| API-11 | UC-005; REQ-005 ("whatever happens next") | `Passed` | Built server: the retried turn is stopped before it answers, once by a person, once by a restart | Durable (DSR-E2E-007) | New suite | No unit case covers a turn without an answer |
| API-12 | UC-001, UC-002; REQ-001 | `Passed` | Built server: failed agent and team shut down by themselves after idling | Durable (DSR-E2E-008) | New suite, grace set to its 60 s minimum | Likely how the reported team stopped |
| API-13 | UC-001, UC-003; AC-009, AC-001, AC-004 | `No user sequence` | Built server: tool list and calls of a native manager and of an MCP manager | Durable (DSR-E2E-001, DSR-E2E-009) | New suite | What an agent receives. The native runtime keeps this opt-in tool searchable, so a native manager gets the description from its `search_tools` call, not from the request's `tools` |
| API-14 | — | `No user sequence` | Typecheck (tests included), architecture, catalog check after the new file | Existing Test | `pnpm -C autobyteus-server-ts typecheck`; `vitest run tests/architecture`; `pnpm check:test-catalog` | The new test file reaches these |
| API-15 | UC-001; AC-001, AC-003, REQ-002 | `UC-001, as written` | Built server: a delegated agent on the native runtime, its model provider refusing the call (HTTP 429), then a server restart | Durable (DSR-E2E-010) | New suite | Added after the first suite runs: every failed delegated run there was a Codex one, and the native runtime writes its failure record through its own path (`agent-run-memory-recorder.ts` `nativeFailureRecord`); IMP-06 read it live and stopped, not after a restart |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-08 | The server restarts; later the manager gives the team more work; the team starts with its coordinator only; the manager asks the status | The manager, continuing the work | None | Nothing held. The running read holds the coordinator's turn (real turns last minutes) | Passed | — |
| API-09 | A worker fails at the limit; later the limit is over; the manager messages it, or the user clicks Continue; it finishes; it is stopped; the server restarts later | Manager or user, to finish the work | None | Scripted runtime switches from `limit` to `ok` (hours in real use) | Passed | — |
| API-10 | A worker fails at the limit; the manager reads the reason, moves it to another runtime and messages it | The manager; the reason is why it switches | None | Nothing held | Passed | — |
| API-11 | The manager retries the failed worker; while it works, the user stops it, or the app restarts its server for an update | User or update | One (the stop falls in a running turn; turns last minutes) | The retried turn is held open | Passed | — |
| API-12 | Workers fail; nobody does anything; the server shuts the idle runs down by itself; the manager asks later | Happens by itself (10 minutes by default) | None | Grace shortened to 60 s by the server's own setting | Passed | — |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-05 … API-13, API-15 | `autobyteus-server-ts/tests/e2e/agent-collaboration/delegated-agent-failure-reason-built-server.e2e.test.ts` (group `collaboration`) | Nothing holds the field on a built server, after a restart or after an idle shutdown |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Startup: the suite spawns one built node with a private data root, HOME and free loopback port.
- Scripted: the native model (an LM Studio stand-in inside the test), Codex workers (`codex-usage-limit-app-server.mjs`), the MCP
  manager (`agy-failure-cli.mjs`). The native stand-in also refuses a delegated worker with HTTP 429 (API-15). No provider call and no credential.
- Evidence: a JSON receipt of every status answer and tool description (`DELEGATED_FAILURE_REASON_E2E_EVIDENCE_DIR`), and the
  test log.
- Owned processes: the node and its scripted CLIs; the founder's running AutoByteus is not touched.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A real provider's usage limit | The change passes on whatever message the runtime sent; scripted runtimes prove that | Wording is the provider's | No | None |
| QR-001 timing | INV-04 measured the same two calls over 728 stored teams | None | No | None |
| Desktop app, web, phone | No screen changes; the tool is called by agents | None | No | None |
| Web typecheck | No web or `test-support` file imports the changed modules; no web input changed | None | No | None |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `Yes` (added)
- Reroute Required Before Validation Execution: `No`
