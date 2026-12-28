# Implementation Handoff: autobyteus-49, application messages get their own pipe

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: SR-003 (Medium / High, with a migration) passed independent
  architecture review (ARCH-REV-002). SR-004 removed the migration and reclassified to Medium / Low; what remains is
  what ARCH-REV-002 reviewed. Direct route to API/E2E.
- Requirements doc: [requirements-doc.md](requirements-doc.md) (SR-004)
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Solution revision record: [solution-revision-record.md](solution-revision-record.md)
- Design spec: [design-spec.md](design-spec.md) (SR-004)
- Supplemental task artifacts: [follow-ups.md](follow-ups.md), [solution-handoff.md](solution-handoff.md)
- Design review report: [design-review-report.md](design-review-report.md)
- Architecture review revision record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Triggering rework report, revision record, or evidence: `N/A`

## Current Implementation Summary

The application worker sends its messages to AutoByteus on a pipe of its own, descriptor 3. Its standard output then
carries only what the application and its child processes print, so `worker.stdout.log` no longer receives answers,
notifications, WebSocket frames or backend calls. There is no fallback to reading messages from stdout. The redactor
puts an `error` listener on stdout and stderr, so printing into a closed pipe no longer ends the worker during `onStop`.

- Implementation cycle: `Initial`
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001` to `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`
- Source commits: `b3ab3ab142` (the change) and `abfd399c50` (dead code), on `codex/autobyteus-49-app-log-without-answers`, not pushed. Base `origin/personal`
  `0b243f0d3e`; fetched 2026-12-23 after testing: 7 behind (autobyteus-923 and the 1.5.20-beta.12 version bump; no file
  in common with this change). Not merged here.

**Merge is held.** Do not merge into `origin/personal` until the Project Task Manager clears it. No release.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `Low`
- Design classification section / evidence reference: design-spec.md, "Task Size And Architectural Risk" (SR-004)
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the change stayed inside the design's file list; package format, SDKs and message shapes did
  not change; the channel behaved as the design's prototype said on Linux. Windows and macOS were not run (Known Risks).
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Changed: no message is in any log | Handler -> `writeFrame` -> descriptor 3 (`application-worker-entry.ts`) -> `ApplicationEngineClient.onMessageData` | Marked answer, notification, socket frame and backend call arrive and are in no engine log (IMP-03). `server.log` needs a running server: API/E2E |
| UC-002 | Preserved: what the app prints is in its logs; `onStop` runs to its end | App output -> patched `write` -> stdout/stderr -> supervisor -> logs | Printed line, child-process line and failure stack are in the logs; with the host killed, all five steps run and the worker exits 0 (IMP-03) |
| UC-004 | Preserved: resolved secrets stay redacted | `WorkerOutputRedactor`: members by value on frames, text pass on stdout and stderr; rules unchanged | Unit, real-worker and built-server redaction tests (IMP-03, IMP-04) |
| UC-005 | Changed: an answer arrives unchanged | Message pipe read with a streaming UTF-8 decoder; output cannot join a message line | 3 MiB of 2-, 3- and 4-byte characters and an answer after unterminated output arrive identical (IMP-03) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

All under `autobyteus-server-ts/`:

- `src/application-engine/runtime/protocol.ts`: `APPLICATION_ENGINE_WORKER_FRAME_FD = 3`, the descriptor's one owner.
- `src/application-engine/runtime/application-worker-supervisor.ts`: four pipes.
- `src/application-engine/runtime/application-engine-client.ts`: reads the message pipe; no longer touches stdout.
- `src/application-engine/runtime/json-line-frame-writer.ts`: `writeLine` parameter removed.
- `src/application-engine/worker/application-worker-output-redactor.ts`: message stream hook; `error` listeners.
- `src/application-engine/worker/application-worker-entry.ts`: opens the message stream.
- `docs/modules/application_engine.md` (new "Worker Streams" section), `docs/modules/application_storage.md`.
- New test `tests/integration/application-backend/application-worker-message-channel.integration.test.ts` with
  `tests/fixtures/application-message-channel/` (a test app and a host process the test kills).

## Important Assumptions

- Nothing outside AutoByteus reads protocol messages from the worker's stdout (design E4). A package cannot: it runs
  inside the worker.

## Known Risks

- **Windows and macOS were not run**, nor an installed desktop app. If a fourth pipe failed to open on one of them,
  application backends would not start there at all. To my knowledge Node's own `fork` IPC uses descriptor 3 on every
  platform, which is why I did not raise the risk, but I have no run that proves it.
- A log that an earlier release wrote to keeps its copies of the messages (DEC-004). Someone who checks AC-001 on a data
  folder that already has logs will find old marks; use a fresh one. The storage document says this.
- Both faults of REQ-005 exist on the base and are fixed here: a multi-byte character cut between two chunks was
  damaged (IMP-01: 3146028 bytes for 3145728), and output without a line break swallowed the next answer.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: bug fix
- Reviewed root-cause classification: `Boundary Or Ownership Issue` (one stream carried the protocol and the app's output)
- Reviewed refactor decision: `Refactor Needed Now`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the red run (IMP-01) shows the fault the assessment names.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`. Beyond the design's removals: the supervisor's unused
  `isRunning()` and `env` input, and the unused type `ApplicationAgentStreamWorkerNotification` in `protocol.ts`.
- Dead code found elsewhere, added to `follow-ups.md`: `None`
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle: `None`
- Changed source implementation files stayed within size guardrails: `Yes` (all under 500 lines, small deltas)
- Notes: `None`

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: design-spec.md, "Persisted Data Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result: `N/A`
- Migration implementation and focused checks: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- No dependency or lockfile change. `pnpm` came from a `corepack pnpm` wrapper with Node 22.23.2.
- The web package needed `nuxt prepare` before its tests would load.
- The build leaves untracked `dist/` folders in the worktree; they are not committed.

## Test Impact Plan

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-runtime` | The engine's worker channel, redactor and client change | — |
| `app-config` | Its tests read the worker logs and assert the redaction marker there | — |
| `others` | Every ticket | — |

Unaffected areas: the groups not picked, gathered under one reason each.

- No web, desktop, mobile or library code changes, and they build none of the changed engine classes: all web-only and
  `autobyteus-ts` groups.
- No runtime, run, tool-list, memory, provider or persisted-data behavior changes, and no migration (SR-004): the
  runtime, run, team, org, collaboration, settings, migrations, server-lifecycle, projects and remote-collaboration
  groups.
- Application packaging and pages are untouched; packages run unchanged: `app-catalog`, `app-pages` (its
  `application-reload-repair` e2e is a search hit, below).

Search: every name the change removes or renames, and every owner it changes. A test found is a candidate whatever its group.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `writeLine`, `rawStdoutWrite`, `onStdout`, `stdoutBuffer` (removed or renamed) | `git grep -lE <name> -- '*.test.ts' '*/tests/*' ':!tickets'` | None |
| `ApplicationEngineClient`, `ApplicationWorkerSupervisor`, `WorkerOutputRedactor`, engine file names | `git grep -lE "application-engine-client\|application-worker-supervisor\|application-worker-output-redactor\|json-line-frame-writer\|application-worker-entry\|ApplicationEngineClient\|…"` | 17 files: the three fake-process tests below, real-worker integration tests of `application-backend/`, two unit tests of other callers, `application-framework-boundaries.test.ts`, `application-reload-repair.e2e.test.ts` |
| `worker.stdout.log`, `workerStdoutLogPath` | `git grep -lE "worker\.stdout\|workerStdoutLogPath"` | `application-configuration-worker.integration.test.ts`, `application-configuration.e2e.test.ts` |
| `isRunning`, `env` of the supervisor, `ApplicationAgentStreamWorkerNotification` (dead code removed) | `git grep -n <name> -- src tests` | None use them |

Coverage decisions: the picked groups' tests and the search's hits.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/application-engine/application-engine-client.test.ts` | app-runtime | Needs Update; one case added | REQ-001, REQ-005 | The fake process gives the message stream; the new case: stdout is not read, a split character stays whole |
| `unit/application-engine/application-worker-output-redactor.test.ts` | app-runtime | Needs Update; one case added | REQ-002, REQ-004, AC-005 | Hooks take the message stream; the new case: a failed write is not an uncaught error |
| `integration/application-backend/application-worker-completion-coupling.integration.test.ts` | app-runtime | Needs Update | — | The fake process gives the message stream |
| `integration/application-backend/application-worker-message-channel.integration.test.ts` | app-runtime | Add | AC-001, AC-002, AC-006, AC-007 | Real supervisor and worker: what reaches which log |
| `integration/application-backend/application-agent-tool-worker.integration.test.ts` | app-runtime | Still Valid | — | Already proves a worker that exits mid-request fails it, which now waits for one more pipe |
| `integration/application-backend/application-configuration-worker.integration.test.ts` | app-runtime | Still Valid | AC-005 | The app's own prints of the secret still reach the stdout log, redacted |
| `e2e/applications/app-config/application-configuration.e2e.test.ts` | app-config | Still Valid | AC-005 | Same, through the built Studio server |
| `architecture/others/application-framework-boundaries.test.ts` | others | Still Valid | — | Source assertions on the client, bridge and entry that the change keeps |
| `e2e/runtime/app-pages/application-reload-repair.e2e.test.ts` | app-pages (search hit) | Still Valid | — | Finds worker processes by the entry's name, which stays |
| All other tests of the picked groups | — | Still Valid | — | They assert nothing about the channel |

- Selected to run: IMP-02 to IMP-06.

## Checks Run

Environment for all: Linux 7.0, Node 22.23.2. Evidence in [evidence/](evidence/).

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | The new real-worker test on the unchanged engine | `873141c035` (engine as base) + the uncommitted test | The new test, the base engine | AC-001, 002, 006, 007 | Fail, as it must | [IMP-01](evidence/IMP-01-red-run-on-base.log) | `Tests  3 failed (3)` |
| IMP-02 | `pnpm -C autobyteus-server-ts typecheck` | `abfd399c50` | Server source and tests | — | Pass | [IMP-02](evidence/IMP-02-server-typecheck.log) | `production errors: 0`, test files at baseline 773 |
| IMP-03 | Build, then the server unit and integration tests of the three groups (142 files, `env -i`) | `abfd399c50` | Engine, application backends, architecture checks | AC-001, 002, 005, 006, 007 | Pass, but for the known base failure | [IMP-03](evidence/IMP-03-server-unit-integration.log) | `879 passed (880)`; the one failure names only `NAS-86` (FU-002) |
| IMP-04 | The six `app-config` e2e suites (`env -i`) | `abfd399c50` | Built server, real workers, their logs | AC-005 | Pass | [IMP-04](evidence/IMP-04-app-config-e2e.log) | `Tests  33 passed (33)` |
| IMP-05 | Script, web, conversation-order and core-library tests of the picked groups; native input history | `b3ab3ab142` (nothing they load changed after it) | `others`, two `app-config` web specs | — | Pass; native input history does not load, on the base too (autobyteus-823 FU-001) | [IMP-05](evidence/IMP-05-others-script-web-harness.log) | 116, 29, 85 and 4 passed |
| IMP-06 | Web typecheck, licensing, artifact hygiene, test catalog, `check:module-cycles --ticket` | `abfd399c50` (web typecheck), `b4012edea8` (the rest) | Whole tree | — | Pass; no module-cycle finding (target `8a5a843427`, base `0b243f0d3e`) | [IMP-06](evidence/IMP-06-gates.log) | `[typecheck] PASS`; `no new reciprocal folder pair` |
| IMP-07 | A probe of what a worker's child processes hold | none (Node behaviour) | Fourth pipe and child processes | UC-002 | Pass | [IMP-07](evidence/IMP-07-descriptor-inheritance.log) | `fds: 0 1 2`; close after 42 ms with a 4000 ms background child |

- Base merged this round: `No`
- Not run, and why:
  - Server e2e outside `app-config`, among them `application-reload-repair` (app-pages): downstream.
  - The three web browser probes of the picked groups (`application-configuration-probe`,
    `application-setup-without-default-runtime-probe`, `native-video-node`): no web code changed; downstream.
  - AC-001 and AC-002 on a real server, Studio and standalone, `server.log` and the standalone terminal included.
  - Windows, macOS, an installed desktop app.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: no rendered frontend or interaction changes.

## Downstream Coverage Hints / Suggested Scenarios

- **AC-001 on both hosts, fresh data folder** (the real run the criteria ask for): open something with a marked text in a
  real app, then search every file under `logs`, `server.log` included. This is the user's case.
- **AC-002 on the standalone host**: a failing request's stack is in the terminal as well as `worker.stderr.log`
  (developers read it there).
- **An installed desktop app on Windows and macOS**, if you have one: any application backend that answers one request
  proves the fourth pipe there. It is the one thing I could not check, and users run applications there.
- **Stop an application, and quit AutoByteus, while the app is open**: both are daily actions and go through `onStop`.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- AC-001 and AC-002 as real runs on both hosts.
- The platforms under Known Risks.
