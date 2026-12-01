# Implementation Handoff — codex-client-cleanup-lock (autobyteus-43)

## Upstream Artifact Package

All paths are under `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/`.

- Upstream review applicability and handoff-rule result: architecture review selected (task_size `Medium`, architectural_risk `High`). ARCH-REV-003 passed SR-003. Handoff rule: implementation complete with `architectural_risk=High` → `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (intent approved at SR-001; SR-002 sharpened the Codex CLI contract row and AC-006)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` (SR-003, `Ready`)
- Supplemental task artifacts:
  - probes: `probes/manager-lock-probe.mjs`, `probes/close-probe.mjs`, `probes/fake-codex-wrapper.mjs`, `probes/wrapper-form-probe.mjs`;
  - evidence: `evidence/codex-stop-forms.log`, `evidence/manager-lock-probe.log`;
  - `follow-ups.md`.
- Design review report: `design-review-report.md` (ARCH-REV-003)
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: N/A (initial implementation)

## Current Implementation Summary

- **Client:** it launches the Codex app-server as the leader of its own process group on POSIX, and remembers the pid and group at spawn. `close()` stops the whole app-server and resolves only when it is gone:
  - first it ends stdin and sends SIGTERM to the group;
  - after 2 s it sends SIGKILL to the group (Windows: `taskkill /T /F`, only while the spawned process still runs);
  - it rejects at 5 s, naming the pid.
  - It acts on the remembered group whether or not the spawned process still runs.
  - `isGone` latches: once it is proven, the client never reads or signals that pid or group again.
- **Manager:** a folder's slot holds only its starting or live generation. A generation retires when its close begins or its process exits, and then waits in `retiring` until gone.
  - A new generation spawns only after every earlier generation of its folder is gone. It closes each one, retries a failed close once, and otherwise refuses this start with an actionable message. The next start checks again.
  - An unexpectedly exited generation that is not yet gone is stopped at once (N-1).
  - Each lifecycle event is logged.
- **Runs:**
  - A run whose app-server is gone finishes its cleanup, even when its last input's outcome is unknown.
  - A run's failed leftover cleanup is retried when the run next starts.
- **Removed:** the dead `holdClient` null path.

- Implementation cycle: `Rework` (IR-002: CRR-001 Local Fix CR-001, two dead guards removed at `d42eee50cb`; evidence IMP-10)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `CRR-001` (Fail, CR-001 fixed in IR-002). API/E2E, delivery: N/A
- Triggering finding IDs: CR-001 (IR-002). In IR-001, recommendation N-1 was applied.
- Commits on `codex/codex-client-cleanup-lock` (not pushed):
  - `6956d5f114`: the implementation;
  - `17515c52ea`: test fixture types for the server typecheck gate;
  - `0ebd45c876`: AC-006 stand-ins record their pid when ready;
  - `42dc8a4c11`: handoff and evidence;
  - `d42eee50cb`: CR-001 fix (IR-002);
  - the commit that contains this revision of this file: IMP-10 and documents.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: design-spec.md § Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the files are those the design names, plus the dead `onClose` API removed from the manager. The risk surfaces are as designed: the process launch and stop, and the per-folder concurrency. No escalation trigger fired:
  - no `beginAcquire` caller changed or needs to: the interface is unchanged and callers already await `acquire()`;
  - no path starts a successor while a predecessor is not gone: the wait reads every not-gone `retiring` generation of the key, and a refused or never-spawned generation never enters `retiring` (AR-001 test);
  - the `startThread` retry touches only a preparation whose cleanup was started and failed (`cancelled && !releaseAttempt`); a live preparation keeps the existing refusal (test).
- Selected route: `Code Review`
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | A start during a close waits for it, then gets a new generation | `beginAcquire` puts a new generation in the slot (`retire()` removed the closing one) → `acquire()` → `ensureStarted` → `startClient` → `awaitPredecessors` (awaits the predecessor's `closeAttempt`) → spawn | AC-001 test; probe M1: `accepted (after 301 ms)`, log `start-waited-for-previous … waitedMs=301` (IMP-02, IMP-06) |
| BEH-002 | After the process exits, the next lease starts a new generation whatever old holders do; their release affects only their own generation | client `close` event → manager `handleClientClose`: retire, log, then prune if gone, else `closeEntry` at once (N-1) | AC-002 and AR-005 (i) tests; probe M2 accepted at 0 ms (IMP-02, IMP-06) |
| BEH-003 | The old process is ended (forced if needed) and its exit, i.e. the whole group, proven before a successor; otherwise an actionable refusal, re-evaluated on every attempt | client: `isGone`, `closeProcess`, `forceStop`, `signalGroup`. Manager: `awaitPredecessors` (close plus one retry), `refuseStart` (retires the never-spawned generation) | AC-003/004/005 and AR-001 tests (IMP-02); AC-006 (a)–(d) with real processes, including the wrapper form and a leader that exited first (IMP-05); client unit stop, latch and Windows logic (IMP-01) |
| BEH-004 | A run whose app-server is gone can be resumed; live-process proof rules unchanged | `CodexThreadReleaseScope.release`: returns once `thread.client.isGone` holds, after pending RPCs settle. `CodexThreadManager.startThread` → `retryLeftoverCleanup` | New `codex-thread-manager-lost-process.test.ts`: 3 of its cases fail on the base code; the live-preparation refusal is preserved (IMP-03) |
| BEH-005 | Lifecycle log lines | manager `log()`: `generation-exited-unexpectedly`, `generation-close-failed`, `generation-forced-exit` and `start-waited-for-previous` at warn; `start-refused` at error. Fields: `runtime`, JSON `cwd`, pid (`none` before spawn), `code`/`signal` (`unknown` when no exit was seen), `holders`, `waitedMs`, JSON `cause` | Exact lines asserted in the manager tests (IMP-02) and printed by the probe (IMP-06) |
| BEH-006 | Other runtimes unchanged | — | Untouched |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

All under `autobyteus-server-ts/`.

- `src/runtime-management/codex/client/codex-app-server-client.ts` (403 → 483 lines):
  - `detached: true` on POSIX;
  - a `SpawnedAppServer` record (`pid`, `pgid`, `exit`, `stdioClosed`), kept after exit;
  - getters `processId`, `exitStatus`, `isGone` (latched);
  - `close()`: stdin EOF, SIGTERM to the group, forced step at 2 s, 50 ms polling of `isGone`, rejection at 5 s naming the pid;
  - the `:98-99`/`:110` guards are gone;
  - `start()` spawns at most once per client (only the manager starts a client, once).
- `src/runtime-management/codex/client/codex-app-server-client-manager.ts` (121 → 187 lines):
  - `slots` plus `retiring`; generation fields `retired` and `closeAttempt` (gone is derived);
  - `retire`, `closeEntry`, `awaitPredecessors`, `refuseStart`, `handleClientClose` (N-1), `log`.
  - `retiring` is pruned at the four named points: close resolved; `onClose` when already gone; in the predecessor scan; a never-spawned generation never enters it.
- `src/agent-execution/backends/codex/thread/codex-thread-release-scope.ts`: gone ⇒ no input or turn can still run.
- `src/agent-execution/backends/codex/thread/codex-thread-manager.ts` (285 → 304 lines): `retryLeftoverCleanup` and its call in `startThread`. The no-leftover path stays synchronous up to `beginAcquire`.
- `holdClient` null path removed: `codex-agent-runtime-strategy.ts`, `agent-runtime-strategy.ts` (`RuntimeClientHold` without `| null`), `available-agent-runtimes-service.ts`.
- Tests:
  - client unit test (16 cases, two of them rewritten);
  - manager unit test (rewritten; 10 cases);
  - new `tests/unit/agent-execution/backends/codex/thread/codex-thread-manager-lost-process.test.ts`;
  - the rewritten `holdClient` case in `available-agent-runtimes-concurrency.test.ts`;
  - AC-006 (a)–(d) in `tests/integration/runtime-management/codex/client/codex-app-server-client.integration.test.ts` (POSIX, ungated).
- Ticket: `probes/manager-lock-probe-sr003.mjs`, the probe adapted as the design's Guidance says.

## Important Assumptions

- Only `CodexAppServerClientManager.startClient` starts a `CodexAppServerClient` (repository search: `new CodexAppServerClient(` and `.start()`), so a client owns exactly one spawned app-server.
- `CodexAppServerClientManager.onClose(listener)` had no subscriber anywhere (searched `src` and `tests`). It was removed as dead code with its `CloseListener` type and listener set.

## Known Risks

- RSK-002 (Windows): the stop's logic is unit-tested with a mocked platform and `spawnSync` only. Implementation choice, deviating from the DS-003 wording: on Windows the graceful step is stdin EOF only, without `child.kill()`.
  - On Windows `kill()` is `TerminateProcess` of the wrapper alone. It would orphan the native process and turn the later `taskkill /T` into a no-op, because `taskkill` runs only while the spawned process has not exited.
  - Without it the tree stays intact for `taskkill /T /F` at 2 s.
  - Recorded here for the reviewer.
- RSK-003: the detached session (terminal signals do not reach Codex on a dev server). Shutdown closes every generation, slot and retiring.
- RSK-004: pgid reuse is ruled out after the first proof (latch). With N-1, an unexpectedly exited generation is proven gone within the 5 s bound instead of at the folder's next start.
- `processGroupsInactive` EPERM:
  - in `close()` it rejects the close (loud; unit case);
  - in the predecessor scan it becomes a `start-refused` with that cause, and the refused generation is retired, so the next attempt checks again;
  - in `handleClientClose` it is treated as not gone, and the immediate close reports it.
- A refused generation's other concurrent holders: one that already awaited `acquire()` gets the refusal; one that calls `acquire()` afterwards gets "Codex client generation is closing.". New leases get a fresh generation, which checks again.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Bug Fix
- Reviewed root-cause classification: Missing Invariant
- Reviewed refactor decision: `Refactor Needed Now` (inside the manager): the slot is split from `retiring`. Done.
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the manager's slot-versus-generation conflation is gone; `closing` no longer exists.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`. Removed: the `closing` refusal; the 5 s startup-pending race; the `close`-event-only proof; the single-pid SIGKILL; the `:98-99`/`:110` guards; the `holdClient` null path; and the client's restart reset (`this.closed = false` in `start()`, unreachable because a client is started once).
- Dead code in the touched files and modules removed (Core Principle 7): `Yes`. The manager's `onClose`/`closeListeners`/`CloseListener` had no subscriber (searched `src` and `tests`).
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`. `CodexAppServerExitStatus` is the one new exported type, read by the manager's log.
- Canonical shared design guidance was reapplied: `Yes`
- Deviations decided during implementation:
  - the Windows graceful step (Known Risks);
  - the client exposes `exitStatus` in addition to the design's `processId` and `isGone`, because the data contract's `code`/`signal` come "from client";
  - an unexpected-exit log also carries `cause` (the contract lists `cause` as a field).
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`. The client is 484 lines, under 500 (the design's split threshold) and over its estimate of 470; the manager is 187 lines.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (in-memory process state only).

## Environment Or Dependency Notes

- The host has Codex CLI 0.171.0 on Node 22.23.5 (execve form). Tests run as root.
- The wrapper form was exercised only through the stand-in scripts: AC-006 (c), and the design's `probes/fake-codex-wrapper.mjs`.

## Checks Run

Evidence is in `evidence/`. IMP-01..IMP-03 ran on `17515c52ea`, and `0ebd45c876` changes only the integration test file. IMP-06/07 ran on a dist built from `6956d5f114`, whose source equals the later commits'.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm exec vitest run tests/unit/runtime-management/codex/client/codex-app-server-client.test.ts` | 17515c52ea | aarch64 container, Node 22.23.3 | client spawn, `isGone`, stop, latch, Windows logic | AC-006, RSK-002, RSK-004 | Pass | `IMP-01-client-stop-unit.log` | `Tests  16 passed (16)`; `AR-005 (ii): once gone, it never reads or signals the group again` |
| IMP-02 | `pnpm exec vitest run tests/unit/runtime-management/codex/client/codex-app-server-client-manager.test.ts` | 17515c52ea | same | manager | AC-001..AC-005, AR-001, AR-005 (i)/(iii), N-1, AC-008 lines | Pass | `IMP-02-manager-unit.log` | `Tests  10 passed (10)`; against the base manager: 9 failed, 1 passed |
| IMP-03 | `pnpm exec vitest run` on the new lost-process file and `available-agent-runtimes-concurrency.test.ts` | 17515c52ea | same | release scope, `startThread` retry, `holdClient` | REQ-005, AR-003 | Pass | `IMP-03-lost-process-and-hold-unit.log` | `Tests  9 passed (9)`; base: 3 failed, 1 passed (the preserved refusal) |
| IMP-04 | Affected unit folders (codex runtime-management, codex backend, availability, agent-runtimes, process-tree); full `pnpm -C autobyteus-server-ts test:unit` | 6956d5f114 | same | everything the change reaches | REQ-001..REQ-006 | Pass (folders); full suite: 8 failures, causes below, none in changed code | `IMP-04-affected-folders-and-full-unit-suite.log` | `Tests  557 passed (557)`; full suite: `8 failed \| 9373 passed`, with each cause |
| IMP-05 | `RUN_CODEX_E2E=1 pnpm exec vitest run tests/integration/runtime-management/codex/client` | 0ebd45c876 | same + real `codex app-server` (no model turn) | client stop against real processes; live client/manager | AC-006 (a)–(d), REQ-003 | Pass | `IMP-05-client-integration-ac006-and-live.log` | `(c) reaches the native child behind a forwarding wrapper…` ✓; `releases the last acquired client and starts a fresh process on the next acquire` ✓ |
| IMP-06 | `node probes/manager-lock-probe-sr003.mjs <dist>/…/codex-app-server-client-manager.js` | 6956d5f114 (dist) | same | built manager | M1, M2, M3, M3b (OBS-006) | Pass | `IMP-06-manager-lock-probe-new-build.log` | four `accepted` lines; `start-waited-for-previous … waitedMs=301` |
| IMP-07 | `node probes/close-probe.mjs <dist>/…/codex-app-server-client.js idle /tmp/ac43-idle` | 6956d5f114 (dist) | same, real Codex 0.171.0 | detached spawn + stop of the real app-server | AC-007 (idle part), OBS-004 | Pass | `IMP-07-real-codex-idle-close.log` | pgid = pid in the `ps` line; `close() resolved after 52 ms`; `onClose null`; `app-server alive? no` |
| IMP-08 | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | server 0ebd45c876; web 6956d5f114 | same | src and tests under both gates | — | Pass | `IMP-08-typechecks.log` | `production errors: 0; test-file errors: 971 in 298 files (baseline 971 in 298 files)`; web `PASS` |
| IMP-09 | `test:integration:prepare`; the Codex integration folders without the live gate | 0ebd45c876 | same | thread manager, bootstrapper, factory, model catalog with fakes | REQ-005, BEH-004 | Pass | `IMP-09-codex-integration-folders.log` | `Tests  8 passed \| 34 skipped (42)` |
| IMP-10 | Client and manager unit files; client integration file with `RUN_CODEX_E2E=1`; server typecheck (CR-001 rerun) | d42eee50cb | aarch64 container, Node 22.23.3, Codex 0.171.0 | client `close` handler, manager `retire` | AC-001..AC-006 (unchanged behavior) | Pass | `IMP-10-cr001-rerun.log` | unit `Tests  26 passed (26)`; integration `Tests  6 passed (6)`; typecheck `PASS` |

- Failures met along the way, each with its cause:
  - **Full unit suite:**
    - `codex-app-server-client.test.ts`: the suite started before my last client edit and ran a stale transform of it; the file passes on the commit (IMP-01, IMP-04).
    - Root-only checks and Socratic module loading (folder watcher, app-config read-only, unreadable-package-root, socratic-*): this host runs as root; the files are untouched.
    - `user-file-routes` F9: filesystem `ctime` granularity; FU-003.
  - **Server typecheck:** 4 new test-file type errors in my fixtures; fixed in `17515c52ea`.
  - **AC-006 (c), once:** my stand-in recorded its child's pid before the child installed its SIGTERM handler, so the stop met it half-started; fixed in `0ebd45c876`. A broken stand-in now fails the case (checked).
- Not run, and why:
  - AC-007 (a real server with two Codex runs in one folder, one in an active turn, `kill -9` of the app-server; both runs usable again): API/E2E, needs a model turn.
  - The wrapper form with the real `codex.js`: this host's Node uses `execve`; covered with the stand-in.
  - The Windows stop on a Windows host (RSK-002).

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: server runtime-management and backend only. The refusal text reaches the UI through the existing error path, unchanged.

## Downstream Coverage Hints / Suggested Scenarios

- AC-007 on a worktree build with real Codex:
  - two runs in one folder, one in an active turn; `kill -9` the app-server leader (its group may keep command children);
  - both runs answer again;
  - the log shows `generation-exited-unexpectedly` and, when the group lived on, the immediate close.
  - Also kill only the native process behind a wrapper, if a Node without `execve` can be arranged.
- Resume the same run after its process died with an input in flight: it starts without "still owns preparation/cleanup" (REQ-005).
- AC-008: read the log lines of the above in the server log.
- Review focus:
  - `awaitPredecessors` against concurrent starts and releases of the same folder;
  - the `retiring` pruning points;
  - `handleClientClose`'s immediate close (N-1) racing a holder's release (both share `closeAttempt`);
  - `isGone` latching inside a getter;
  - the Windows choice.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- AC-007 and AC-008 with real Codex on a real server; AC-009 (the Solution Designer's result).
