# API/E2E Coverage Investigation (autobyteus-97)

## Investigation Meta

- Ticket folder (all paths below are relative to it): `tickets/in-progress/application-tools-after-error-97/`
- Requirements Doc: `requirements-doc.md` (approved, `SR-005`)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (`SR-005`)
- Supplemental Task Artifacts: `evidence/reproduction.test.ts.txt`, `evidence/architecture-review/review-r3.test.ts.txt`, `follow-ups.md`
- Design Review Report / Architecture Review Revision Record: `design-review-report.md`, `architecture-review-revision-record.md` (`ARCH-REV-004`, Pass)
- Implementation Handoff / Revision Record: `implementation-handoff.md`, `implementation-revision-record.md` (`IR-002`)
- Code Review Report / Revision Record: `code-review-report.md`, `code-review-revision-record.md` (`CRR-002`, Pass)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created with the first result)
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: code review Pass (`CRR-002`) of `IR-002`; code commit `5ba1d1b9ba`, branch HEAD `791582d04e`
- Prior Investigation Reviewed: `None` (first round)

## Current Requirement And Design Basis

An application run that is live keeps its application tools after an error. An error a runtime mends by itself is no
failure (no `FAILED`, no `RUN_FAILED`), for a team as for a single agent. A real failure is told once with its text, also
when no turn ends with it (a member's program ended, a message not sent, a paused compaction, once per pause). A failed
run that works again is `ATTACHED` again, with no last error and no second `RUN_STARTED`. In the AutoByteus runtime the
error that ends a turn after an internal error is now sent as `terminal`, so the turn shows as failed and the next message
is answered. Ended or ending runs and unknown members stay refused. Stored data and contract types do not change.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-010.
- Real-use scenarios added from the implemented behavior: API-18 (a message written while the failing turn runs).
- Scenarios that fit no listed use case: `None`.
- Designer's rejected scenario (give tools back only after a time): not tested.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 team, mended error | Changed | AC-001 | Real node, also with a real runtime CLI's own retry notice (the Task's situation) |
| UC-002 single agent, mended error | Passing through | AC-002 | The same |
| UC-003 team, failed turn then works | Changed | AC-003 | Real node, real runtime CLIs |
| UC-004 single agent, the same; program gone | Changed | AC-004 | Real node, including the program ending |
| UC-005 one member fails, another works | Changed | AC-005 | Unit and TAE-5 (reused) |
| UC-006 failed run at rest | Passing through | AC-006 | Existing tests (reused); checked again at each failed turn of the journeys |
| UC-007 refusals | Passing through | AC-007 | Unit (reused); the user's Stop on a real node |
| UC-008 stored `FAILED` | Changed | AC-008 | Update from the base build to this build on the same data |
| UC-009 member stops with no turn ending | Passing through | AC-010 | Real node: program ends, message not sent, paused compaction |
| UC-010 native internal error | Changed | AC-011 | Real node (team and single agent) and the window the user sees |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Lifecycle reporters, shared rule, tool gate | Unit through real observers, transformer, adapter | Order of real runtime events | Live node |
| API / transport / contract | Yes | `RUN_FAILED` / binding status told to application backends | Unit and TAE (native only) | Codex, Claude and AGY event sequences on a real node | Live node with real CLIs and stand-in providers |
| Frontend component / state | No code change | A native internal error now reaches the window as a failed turn | Web unit tests on fixtures | What the window shows on a real node | Browser |
| Browser integration / user journey | Yes (display only) | Same | None | Same | Browser |
| Authentication / session / permissions | Yes | Tool admission by binding status | Unit: all five statuses | Low | Live node |
| Desktop renderer / web-equivalent UI | Yes (display only) | Same conversation renderer | None on a real node | Low | Browser |
| Desktop shell / Electron | No | — | — | — | — |
| Process / lifecycle | Yes | Report goes on after a failure; new `AgentRun` followed; end check waits while failed | Unit | Real process loss and node restart | Live node |
| Persisted-data transition | Yes (no shape change) | A stored `FAILED` binding is admitted | Unit | The real update | Two builds on one data root |
| Worker / queue / distributed | Yes | Binding queue orders phases; application backend worker receives events | TAE | Low | Live node |
| External integration | Yes | Runtime CLIs' error notices | Unit through the real Codex thread and converter | The real CLIs' own sequences | Live node with real CLIs |

## Project Execution Discovery

- Assigned worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-97-application-tools-after-error`
- Project type: pnpm workspace; Node 22.23.2; server (`autobyteus-server-ts`), native runtime (`autobyteus-ts`), Nuxt web.
- Testing guideline: `TESTING.md` (root), catalog `TEST-CATALOG.md`.
- Conflicting or unclear instructions: none.
- Changed build-input paths: `None` (`git diff --name-only a7fef927d4...HEAD` holds no listed path; no web test imports a
  changed server fixture). No fresh-start build case.
- Secrets: none needed. No provider key, login or account is used: every model is a local stand-in.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Project testing rules | E2E and probes under `env -i`; `test:integration:prepare` once; `test:conversation-order` after an `autobyteus-ts` change; web guards once per ticket; one heavy run at a time |
| `TEST-CATALOG.md` | Test groups | Kind 4 (turn ends, failure) reaches the run, streaming, team, org, collaboration, app, phone and view groups |
| `test-support/live-e2e/test-runtime-bootstrap.mjs` | Built test node | `startBuiltTestServer` with own runtime root under `autobyteus-server-ts/tests/.tmp`; attaches a test owner credential |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Build | `autobyteus-server-ts` | `pnpm test:integration:prepare` | Done on `791582d04e` (exit 0) | `dist/` holds the new file and value | Build output stays untracked |
| Test node | built `dist/app.js` | `startBuiltTestServer` | Own port, data root, `HOME`, `CODEX_HOME`, `CLAUDE_CONFIG_DIR` | Health | `server.stop()`, remove own runtime root |
| Runtime CLIs | — | Codex 0.180.0, Claude Code 2.1.358, scripted AGY CLI `tests/fixtures/agy-failure-cli.mjs` | Throwaway homes | First turn answers | Stopped with the node; only own pids |
| Stand-in providers | probe process | Loopback HTTP: OpenAI Responses, Anthropic Messages, LM Studio chat | `127.0.0.1` only | — | Closed by the probe |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Application with one tool, a single agent and a team of two | As the TAE fixture, written into a temp package and imported by GraphQL | Invented data only | Removed with the runtime root |

## Persisted Data Transition Coverage Basis

- Approved decision: `Directly Usable — No Migration`.
- References: design spec "Persisted Data / State Transition Decision"; handoff "Persisted Data Transition Check".
- Setup: a node on the base server code leaves bindings `FAILED` with live runs; the same data root is then served by this build.
- Evidence planned: API-11 (first tool call works, `ATTACHED`, journal and stored shape unchanged).

## Independent Group Pick

Written 2026-12-26 16:59 from `TEST-CATALOG.md`, the requirements, the design and the source diff, before reading the
implementation handoff's Test Impact Plan.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-runtime` | Tool gate and application run lifecycle told to application backends | 4 (run status, failure) |
| `agent-runs` | Single-agent lifecycle reporter; `REMEMBERED_TURNS` moved in the turn-failure path | 4 |
| `teams` | Team lifecycle reporter moved out of `TeamRunService` and changed | 4 |
| `autobyteus-runtime` | An `autobyteus-ts` value the server's native backend exposes (turn-ending internal error) | 3 (changed error effect) |
| `ts-agent` | `AgentTurnRunner` in `autobyteus-ts` | — |
| `streaming` | The native error's effect reaches the run stream and the window | 4 |
| `conversation-view` | A native turn stopped by an internal error now shows as a failed turn | 4 |
| `run-history` | A failed native turn is now recorded where none ended before | 4 |
| `orgs` | Org members run on the native runtime; its turn now ends as failed | 4 |
| `collaboration` | Delegated agents and teams run on the native runtime; same turn end | 4 |
| `phone` | Catalog kind 4; the phone shows the same run status and failure card | 4 |
| `compaction` | A paused compaction is now told by the team reporter's own row | — |
| `codex-runtime` | Shared test fixture `codex-thread-event-harness.ts` changed; Codex's error sequences go through the changed reporters | 7 (shared test infrastructure) |
| `others` | Every ticket | — |

Search hits outside these groups (changed names and behaviors): `autobyteus-agent-presentation-contracts/tests`
(`stream-contracts`, asserts the schema of an effect value, no schema change), and the gated live suites under
`tests/e2e/computers` and `tests/e2e/credential-proxy` (read `diagnostic` in event helpers only).

Not picked: every other runtime group, run settings, app pages/config/catalog/SDKs, desktop shell, packaging: no code
they test changed, and no status value, field or contract type was added or removed.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `app-runtime`, `agent-runs`, `teams`, `autobyteus-runtime`, `others`, `ts-agent`, `streaming`, `run-history`, `orgs`, `collaboration`, `conversation-view`, `phone` | Both | Reuse IMP-11, IMP-12, IMP-15, IMP-17 (same code commit); add the real-node cases below |
| `app-pages`, `ts-memory` | Implementation only | Agree (they read the status, or repair the failed turn's context); reuse IMP-04/15 and IMP-11 |
| `compaction`, `codex-runtime` | API/E2E only | Run their server unit tests (API-07): the pause is now told, and the shared Codex harness changed |

Search hits outside the picks need no run: no schema, field or status value changed.

## Existing Durable Coverage Inventory

| Path / Test (under `autobyteus-server-ts/tests/` unless named) | Current Assertion Or Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `unit/application-orchestration/{observed-run-lifecycle, application-tools-after-error, application-run-failure-reporting, application-native-run-failure-reporting, application-run-ownership-service}` | Shared rule, gate, one `FAILED` per turn, native pause and internal error | AC-001 to AC-011 | Still Valid | New or updated by this ticket; reviewed | Reuse IMP-09, IMP-12 |
| `unit/agent-team-execution/teams/team-run-lifecycle-observer`, `unit/agent-execution/agent-runs/agent-run-lifecycle-observation` | Every row of the team table; agent repeats | AC-004, AC-006, AC-010 | Still Valid | Same | Reuse |
| `unit/application-agent-streaming/application-agent-account-move`, `unit/application-orchestration/application-key-problem` | Updated to the report going on | AC-004, AC-006 | Still Valid | Same | Reuse |
| `e2e/applications/app-runtime/application-tools-after-error.e2e.test.ts` (TAE-1 to 5) | Mended error and refused turn on the native runtime, real node | AC-001 to AC-005 | Needs Update | No real-node case for UC-009 and UC-010 | Add TAE-6 to TAE-8 (API-17, API-19) |
| `e2e/applications/app-pages/application-agent-conversation*.e2e.test.ts`, run control, key problem | A failed turn at rest reads ended, `FAILED` | AC-006 | Still Valid | IMP-04, IMP-15 | Reuse |
| `autobyteus-ts/tests/unit/agent/loop/agent-turn-runner.test.ts` | The value the runtime sends | AC-011 | Still Valid | IMP-09 | Reuse |

No test asserts behavior this change removed without having been rewritten (searched: refusal text, recovered code, observe calls).

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | All | No user sequence | Build | Existing Test | `pnpm test:integration:prepare` | The node must run this commit |
| API-02 | All / AC-001 to AC-011 | No user sequence | Server unit, integration, architecture | Reused | IMP-12 | Ran on `5ba1d1b9ba`; HEAD adds documents only |
| API-03 | UC-010 / AC-011 | No user sequence | `autobyteus-ts` | Reused | IMP-11, IMP-09 | Same |
| API-04 | All | No user sequence | Typechecks, gates | Reused | IMP-13, IMP-02 (web), IMP-16 | Same |
| API-05 | UC-001 to UC-006 / AC-001 to AC-006 | No user sequence | Real node, existing files | Reused | IMP-15, IMP-17 | Same |
| API-07 | UC-009 and Codex event forms / AC-010 | No user sequence | `compaction`, `codex-runtime` server unit | Existing Test | `vitest run` on the groups' unit folders | My pick, not in the implementation's run |
| API-08 | — | No user sequence | Conversation order invariant | Existing Test | `pnpm test:conversation-order` | Required for an `autobyteus-ts` change |
| API-09 | — | No user sequence | Web guards | Existing Test | `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | Once per ticket |
| API-10 | UC-001, UC-002 / AC-001, AC-002; REQ-002 | UC-*, as written | Real Codex CLI on a real node | Journey (temporary) | Stand-in drops the answer stream mid-turn; Codex reconnects; the tool is called. Single agent and team | Temporary: the changed rule is runtime-neutral and durably covered; a gated real-CLI suite would add only the CLI's notice form |
| API-11 | UC-008, UC-001 / AC-008; REQ-006 | Passed | Update from base build to this build | Journey (temporary) | Base server code: team meets the API-10 lost connection, single a refused turn (a lost connection does not fail a single agent on base); tool refused and `FAILED` stored; stop; this build on the same data; send again | Needs two builds; also the control that the probe shows the reported fault |
| API-12 | UC-003, UC-004, UC-006 / AC-003, AC-004, AC-006 | UC-*, as written | Real Codex, failed turn | Journey (temporary) | Provider refuses a turn (HTTP 400; a usage limit), then the next message calls the tool; fails again. Single and team | As API-10 |
| API-13 | UC-004 side path / AC-004 | Passed | Real Codex process ends | Journey (temporary) | After a failed turn, end the run's Codex app-server process; send again | Needs a real process |
| API-14 | UC-001 to UC-004 / AC-001 to AC-004 | UC-*, as written | Real Claude Code on a real node | Journey (temporary) | Stand-in answers overloaded once (mended), then a tool; refuses a turn; next message calls the tool. Single and team | The second main runtime; its error events reach the changed rows |
| API-15 | UC-009 / AC-010 (CR-001) | UC-*, as written | Scripted AGY CLI, program ends mid-turn | Journey (temporary) | Kill the member's CLI process while its turn is held; send again | Real process end through the real backend |
| API-16 | UC-009 / AC-010 | Passed | Scripted AGY CLI, message not sent | Journey (temporary) | Stop a member's turn; its sign-in expires; send; sign in; send | As API-15 |
| API-17 | UC-010 / AC-011 | UC-*, as written | Native runtime, real node | Durable | TAE-6 (team member), TAE-7 (single): memory folder not writable during the turn; restore; next message calls the tool | Reachable in ordinary use and not yet run on a real node |
| API-18 | UC-010 / AC-011 | Passed | Native runtime, real node | Durable (inside TAE-6) | A message sent while the failing turn is held is answered | An everyday follow-up message |
| API-19 | UC-009 / AC-010 | UC-*, as written | Native runtime, real node | Durable | TAE-8 (team member): compaction pauses; retry pauses again; retry succeeds; tool works | Reachable in ordinary use and not yet run on a real node |
| API-20 | UC-010 / AC-011; DEC-006 | UC-*, as written | Studio web in a real browser | Journey (temporary) | An AutoByteus agent run with an unwritable memory folder: failure card, status, next message answered | What the user sees; the web code is unchanged |
| API-21 | UC-006, UC-007 / AC-006, AC-007 | Passed | Real node | Journey (temporary) | The application stops a run that failed and worked again, and a failed one: `TERMINATED` stays | Cheap end of the Codex journey |
| API-22 | AC-010, AC-011 | No user sequence | Control of the new durable cases | Temporary Probe | Run TAE-6 to TAE-8 against the base server code and base runtime value | Shows the tests can fail |
| API-23 | — | No user sequence | Gates after my commits | Existing Test | catalog, hygiene, licensing, secret gate, server typecheck, module cycles | New test code |
| API-24 | AC-006 / REQ-004 | Passed | Real Codex, stand-in provider; base control | Temporary Probe | The text of a single agent's failed turn on fresh runs, HEAD against base; the logged event order replayed into both reporters | Added during the run: API-12 saw a failure told without text |
| API-25 | AC-004 (alternate: the run's program is gone) | Passed | Real Codex, stand-in provider; base control | Temporary Probe | The next message after the app-server process died at rest, on fresh nodes, HEAD against base | Added during the run: API-13 saw the next message refused |
| API-26 | UC-010 / AC-011 | UC-*, as written | Studio web in a real browser; base build | Temporary Probe | API-20 unchanged against the base server code and base runtime value | Shows what the person sees today and that the probe can fail |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-11 | A run of an installed application hits a connection loss (team) or a refused turn such as a usage limit (single) and loses its tools; the user installs the fixed release and writes to the run again | The user who has this fault now; he updates to get the fix | 0 (the fault is the reported one, seen in real use) | Only the provider is scripted | Passed | — |
| API-13 | A turn fails; the run's Codex program ends; the user sends the next message | The user, retrying; the requirements name this side path (UC-004) | Named by the requirements | The program is ended by signal | Passed | — |
| API-16 | The user stops a member's turn; the CLI sign-in has expired; he sends the next message; signs in again; sends | The user; a Stop and an expired sign-in are both ordinary | 1 (the sign-in expired in between) | The scripted CLI answers signed out as agy 1.5.23 does | Passed | — |
| API-18 | The user writes a follow-up while the agent works; the turn then fails because memory cannot be written | The user; follow-ups are daily use; a full disk is named by UC-010 | 1 (the write failure) | The model's answer is held until the follow-up is queued | Passed | — |
| API-24 | A turn on Codex is refused by the provider or meets a usage limit; the application reads why | The provider; usage limits are daily use | 1 (the refused turn) | Only inference is scripted | Passed | — |
| API-25 | The Codex program ends while a run is at rest (crash, killed for memory), then the user or the application writes again | The system; AC-004 names it | 1: it must die while another process of its group is still running (in the reproductions, its own plugin fetch in the first seconds after start). The app-server must also serve a second run of the same folder, which is everyday use (CRR-003). An idle child did not reproduce it, nor did two shared runs with no other process alive; not measured in a real installation | The process is killed with SIGKILL, as a crash or the out-of-memory killer ends it; nothing is delayed | Passed | — |
| API-21 | A run failed (and maybe worked again); the user or application stops it | The application's Stop button | 0 | Nothing | Passed | — |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-17, API-18, API-19 | `autobyteus-server-ts/tests/e2e/applications/app-runtime/application-tools-after-error.e2e.test.ts` (TAE-6 to TAE-8) | UC-009 and UC-010 are proven only through unit fixtures; the server wiring of a real node is not |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-17, API-19 | The same file | New scripted directives and three cases; header updated | — |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Shell: Electron around the Nuxt renderer. No shell code changed (no preload, IPC, window or packaging path).
- Web-equivalent behavior: the conversation's failure card and status. Validated in the browser against a built test node.
- Shell-specific behavior: none. The running AutoByteus and its data are not touched.

## Live Environment And Fixture Plan

- Order: stand-in provider, built test node (own root, homes, port), import the fixture application, probes, stop.
- Choices that matter: `AUTOBYTEUS_SHOW_APPLICATION_RUNS`, throwaway `CODEX_HOME` / `CLAUDE_CONFIG_DIR`, compaction limits.
- Evidence: binding status and last error, journal families, handler results in the provider's requests, conversation
  reads, the CLIs' own error notices (recorded), screenshots, server log lines.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Live provider inference (Codex, Claude accounts) | Real errors cannot be called up on demand; the real CLIs run against stand-ins that produce them | A provider's own error body may differ | No | None |
| Packaged desktop, macOS, Windows | No shell or platform code changed | Low | No | Release checks |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
