# Code Review Report — codex-client-cleanup-lock (autobyteus-43)

All paths are relative to `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/` unless absolute; source paths are under `autobyteus-server-ts/`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `tickets/in-progress/codex-client-cleanup-lock/requirements-doc.md` (approved at SR-001; SR-002 sharpened the Codex CLI contract row and AC-006)
- Investigation Notes Reviewed As Context: `tickets/in-progress/codex-client-cleanup-lock/investigation-notes.md` (OBS-010..OBS-013 as cited by the design)
- Solution Revision Record Reviewed As Context: `tickets/in-progress/codex-client-cleanup-lock/solution-revision-record.md`
- Design Spec Reviewed As Context: `tickets/in-progress/codex-client-cleanup-lock/design-spec.md` (SR-003, `Ready`)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; the IMP-01..IMP-09 evidence named in the handoff; `probes/manager-lock-probe-sr003.mjs`
- Relevant Solution Revision IDs: `SR-003`
- Design Review Report Reviewed As Context: `tickets/in-progress/codex-client-cleanup-lock/design-review-report.md` (ARCH-REV-003 Pass; N-1; residual risks RSK-002..RSK-004)
- Architecture Review Revision Record Reviewed As Context: `tickets/in-progress/codex-client-cleanup-lock/architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-003`
- Implementation Handoff Reviewed As Context: `tickets/in-progress/codex-client-cleanup-lock/implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `tickets/in-progress/codex-client-cleanup-lock/implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`, `IR-002` (CR-001 Local Fix)
- Code Review Revision Record: `tickets/in-progress/codex-client-cleanup-lock/code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: `2`
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): `4780fc71ea..e0f3159030` changes source only in `d42eee50cb`: one line deleted in the client's `close` handler and one condition removed in the manager's `retire`, exactly the two lines of CR-001. Nothing else in source or tests changed (`git diff --stat`). The checks and scores from round 1 that this delta does not touch are carried forward.
- Trigger (round 2): IR-002 Local Fix for CR-001 from `/implementation_engineer`, branch at `e0f3159030` (fix `d42eee50cb`). Round 1 trigger: implementation complete IR-001 from `/implementation_engineer`, branch `codex/codex-client-cleanup-lock` (local) at `42dc8a4c11`; source at `0ebd45c876`; base `origin/personal` `b835c56f5c`
- Prior Review Round Reviewed: `1` (CRR-001, Fail: CR-001)
- Latest Authoritative Round: `2`
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. The change stays in the files the design names, plus removal of the manager's dead `onClose` API. It reaches four source owners: client, manager, release scope and thread manager, plus the three files of the `holdClient` null path. The risk is High because the change alters how the shared per-folder process is launched (own group and session), stopped and proved gone, and how generations hand over under concurrency.

## Review Scope

- Changed implementation and behavior reviewed: diff `b835c56f5c..0ebd45c876`:
  - client: spawn, `isGone`, stop sequence, Windows branch;
  - manager: slot/`retiring` split, `awaitPredecessors`, `refuseStart`, `handleClientClose` (N-1), shutdown, log lines;
  - release scope gone-proof;
  - `startThread` leftover-cleanup retry;
  - `holdClient` null path removal;
  - all changed tests.
- Files read in full or traced beyond the diff:
  - `src/utils/process-tree.ts` (`signalProcessGroups`, `processGroupsInactive`);
  - `codex-thread-manager.ts` (`releasePreparation`, `startThread`, `handleUnexpectedThreadClosure`);
  - `codex-thread.ts` (`releaseRuntimeInput` → release scope);
  - every `beginAcquire`/`holdClient` caller (`codex-thread-manager.ts:161`, `codex-workspace-skill-request-planner.ts:75`, `codex-agent-runtime-strategy.ts:25, 72`, `codex-model-catalog.ts:25`);
  - the only `new CodexAppServerClient(` site (manager `:33`);
  - `docker/entrypoint.sh` and `docker/supervisor-autobyteus-server.conf` (who is PID 1 and reaps orphans; C-06);
  - `docs/modules/codex_integration.md`.
- Explicit exclusions: ticket probes and evidence (not product source). I reran no recorded check: the source is unchanged since IMP-01..IMP-03 (`17515c52ea`) and IMP-05/IMP-08/IMP-09 (`0ebd45c876`), and their results are clear.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: REQ-001..REQ-006 / AC-001..AC-008 (REQ-007/AC-009 is the Solution Designer's). Preserved: one generation per folder; a successor spawns only after its predecessor is confirmed gone; live-process cleanup proof rules; server shutdown closes every generation.
- Design-spec behavior map verified against the implementation: yes. DS-001..DS-004 were traced in code (below).
- Design review report and round confirmed: ARCH-REV-003, round 3, Pass. N-1 is applied (`handleClientClose`, manager `:160-173`).
- Data contract (Principle 17): the design's Data Contract section covers the five lifecycle log events, the refusal error and the run-cleanup refusal. The implementation emits exactly those events, with the contract's fields and the refusal wording. The deviations it records (`exitStatus` getter; `cause` on the unexpected-exit line) both serve contract fields.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: None
- Remaining material ambiguity: None

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| BEH-001 | Confirmed | `release()` → `closeEntry` retires G1 first (`retire` deletes the slot, adds to `retiring`) → a new `beginAcquire` creates G2 in the slot (`:39-45`, no refusal) → `acquire()` → `ensureStarted` → `startClient` → `awaitPredecessors` awaits G1's `closeAttempt` → G1 is pruned once gone → G2 checks `retired` → spawns. Logs `start-waited-for-previous`. AC-001 test; probe M1 (IMP-06). | — |
| BEH-002 | Confirmed | Child `exit` (recorded) → `close` → `emitClose(error)`. The manager listener runs first (registered in `startClient` before the router's): `handleClientClose` retires and logs. If the group is gone it is pruned; otherwise `closeEntry` starts at once (N-1). The router then tells the threads. A stale holder's later `release()` goes to its own retired generation (`closeEntry` → `client.close()` → `isGone` latched → resolves without signalling). Node emits `close` only after `exit`, so `exitStatus` is set when logged. AC-002, AR-005 (i). | — |
| BEH-003 | Confirmed | Client `closeProcess`: `isGone` short-circuit → stdin EOF + SIGTERM to the remembered pgid → poll every 50 ms → SIGKILL to the pgid at 2 s (Windows: `taskkill /T /F` only while the leader has not exited) → resolves when `isGone` latches; rejects at 5 s naming the pid; repeatable. Manager: one close plus one retry per not-gone predecessor, else `refuseStart` retires the never-spawned generation (not added to `retiring`) and throws the contract message. AC-003/004/005, AR-001; AC-006 (a)–(d) against real processes (IMP-05). | — |
| BEH-004 | Confirmed | Release scope: after pending RPCs settle, returns when `thread.client.isGone`. Otherwise the unknown-input refusal and turn interrupt run unchanged. `startThread`: `leftover.cancelled && !leftover.releaseAttempt` matches only a preparation whose release ran and failed: `cancelled` is set only by `releasePreparation` (`:115`), which immediately records the attempt, and success deletes the owner (`:136`). That case is retried; otherwise the existing refusal. Lost-process tests (IMP-03). | — |
| BEH-005 | Confirmed | `log()` (manager `:175-180`): the five events at the contract's levels (warn; `start-refused` error) with `runtime`, JSON `cwd`, `pid`/`previousPid`, `code`/`signal` (`unknown` when absent), `holders`, `waitedMs`, JSON `cause`. Exact lines asserted in manager tests. | — |
| BEH-006 | Confirmed | No other runtime touched; the `holdClient` interface loses only `\| null` (Codex is its only implementer). | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | BEH-004 / REQ-005 | User | User | Resume a Codex agent whose process died | Message to the run | Normal | activation → `restoreThread` → `startThread` (retry) → lease → resume | Agent answers, or actionable refusal retried next time | requirements SCN-001; incident 2026-12-01 | Supported Normal Scenario | Use |
| SCN-002 | BEH-002 / REQ-002 | System | Codex process | Process exits on its own | crash / kill / OOM | Explicit Edge | `close` event → retire + N-1 close → next lease starts anew | Folder usable whatever old holders do | requirements SCN-002 | Supported Explicit Edge Scenario | Use |
| SCN-003 | BEH-001 / REQ-001 | System | Agent or user | Start a run while a sibling ends | `send_message_to` / `delegate_task` / user message | Normal | close in flight → wait → new generation | Starts | requirements SCN-003 | Supported Normal Scenario | Use |
| SCN-004 | BEH-003 / REQ-003, REQ-004 | System | Server | Close cannot confirm / startup hangs | last-holder release | Explicit Edge | forced stop → proof → start, or refusal per attempt | Next run starts, or actionable refusal | requirements SCN-004 | Supported Explicit Edge Scenario | Use |
| SCN-005 | BEH-005 / REQ-006 | Operational | Operator | Diagnose | `server.log` | Normal | manager log lines | Cause visible | requirements SCN-005 | Supported Normal Scenario | Use |
| SCN-006 | Preserved boundary | Operational | Operator / Electron | Server shutdown | shutdown hook → `manager.close()` | Normal | closes slot and `retiring` generations | No app-server survives | requirements Preserved Behavior | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 (resolved in round 2: `d42eee50cb`) | Unreachable identity guards in touched code: client `close` handler `if (this.process !== child) return;` and `retire`'s `if (this.slots.get(generation.key) === generation)` | Principle 7 (no dead code in touched files; not a trade-off) | — | Client: `this.process` is assigned only at `:116` to `child`, and `start()` returns early once `spawned` is set (`:94`). Node emits `close` once per child, so `this.process === child` whenever the handler runs, and the `return` can never execute. Manager: a generation enters the slot at creation (`:42-44`), and the slot is replaced only after `retire` deleted it; `retire` runs its body once (`:77`). So the condition is always true at `:79`. Consequence: both guards suggest states this ticket removed (a client with several processes; a retired generation outside its slot), which misleads readers of exactly the invariants the ticket establishes. | code at the lines cited | Promote | This ticket | Remove both guards (`:137` → drop the line; `:79` → unconditional `this.slots.delete(generation.key)`). Two lines; no behavior change. |
| C-02 | Windows graceful stop is stdin EOF only, without `child.kill()` (design bounded-local text says `child.kill()` while the leader runs) | RSK-002; REQ-003 | Windows server stops a generation | On Windows `kill()` is `TerminateProcess` of the wrapper alone. It would orphan the native app-server, record `exit`, and turn the 2 s `taskkill /T /F` into a skip (`:190`), so the tree kill could no longer reach the native process. Without it the tree stays intact for `taskkill /T`. stdin EOF reaches the native process in the wrapper form (OBS-011). | client `:166-168`, `:185-195`; Windows unit cases | Reject (deviation recorded in the handoff, reason holds) | — | The implemented order serves REQ-003 better than the design's wording; design DS-003 narrative and Ownership Map already describe the graceful stop without a Windows kill. |
| C-03 | N-1 immediate close races a holder's release of the same retired generation | SCN-002 | Unexpected exit, then a holder's cleanup releases | Both go through `closeEntry`, which returns the shared `closeAttempt`. After it settles, a later `closeEntry` calls `client.close()` again, which short-circuits on the latched `isGone`. No double signal after the latch (`signalGroup` re-checks `isGone`). | manager `:87-101`; client `:160-163`, `:197-198`; AR-005 (i) test | Reject (no defect) | — | — |
| C-04 | `awaitPredecessors` under concurrent starts and releases | SCN-003, SCN-004 | Several leases of one folder | Only one non-retired generation exists per key (slot). A successor exists only after its predecessor retired. If the waiting generation's holders all release, `closeEntry` retires it (client still null, so not added to `retiring`), and `startClient` re-checks `retired` with no `await` between the check and `createClient` + synchronous spawn. So it never spawns. Two waiters on one predecessor share its `closeAttempt`, and the retry also goes through `closeEntry`, so they share it. A refused generation is never a predecessor. Rejection-handler order (client `finally`, manager `then`, then the awaiting scan) resets both `closeAttempt`s before the retry. | manager `:103-149`; AR-001, AC-003, AC-005 tests | Reject (no defect) | — | — |
| C-05 | `isGone` getter latches and performs a syscall; may throw EPERM | Design Terminology (latched), ARCH-REV-003 residual | Any reader | Every reader handles the throw: `closeProcess` rejects (loud); `awaitPredecessors` turns it into `start-refused` with the cause; `handleClientClose` treats it as not gone and closes; the release scope rejects the cleanup, which is retried at next start. | client `:82-90`; manager `:131-141`, `:167-168` | Reject (as designed) | — | — |
| C-06 | Could zombie members keep `kill(-pgid, 0)` succeeding, so `isGone` never latches? | BEH-003 | Forced group kill; orphans reparented to PID 1 | In the Docker image PID 1 is `supervisord` (`docker/entrypoint.sh` `exec … supervisord` / base entrypoint), which reaps every child. The desktop server's orphans go to `init`/`launchd`/`systemd`. Node reaps the leader itself. No supported deployment leaves unreaped members. | `docker/entrypoint.sh`, `supervisor-autobyteus-server.conf` | Reject (not reachable in supported deployments) | — | — |
| C-07 | Unexpected-exit detection still relies on the `close` event (stdio closed) | SCN-002 | Leader exits while something holds its stdout | In the execve form, Codex's command and MCP children get their own pipes. In the wrapper form, a native process that holds the stdio is the live app-server and keeps serving. So no supported state leaves a dead generation in the slot. The behavior is unchanged from base, and the design's DS-002 rests on it. | client `:132-143`; OBS-010/011 | Reject (no supported trigger) | — | — |
| C-08 | `CodexAppServerExitStatus` exported but imported nowhere | Principle 7 | — | It is the return type of the public `exitStatus` getter, so callers can name it. It is not dead in substance. | grep | Reject | — | — |
| C-09 | `generation-forced-exit` may be logged when the retry found the predecessor already gone without forcing | BEH-005 | Group empties right after the first close rejected | The log says the generation ended after the retry, which is true; only "forced" may be loose in a rare timing. It doesn't mislead diagnosis. | manager `:133-137` | Reject (wording nuance) | — | — |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment is present, evidence-backed, and preserved by the implementation | Pass | Missing Invariant; the slot/generation conflation is replaced by `slots` + `retiring` and the explicit predecessor rule (manager `:27-28`, `:124-149`). | — |
| Implementation matches approved behavior-defining supplemental artifacts | Pass | None are behavior-defining. The data-contract lines and messages match the design's Data Contract. | — |
| Data-flow spine inventory clarity and preservation under shared principles | Pass | DS-001..DS-004 trace one-to-one to `beginAcquire`/`ensureStarted`/`startClient`/`awaitPredecessors`, `handleClientClose`, `closeProcess`, `startThread`/`retryLeftoverCleanup`. | — |
| Ownership boundary preservation and clarity | Pass | Callers still use only the lease; only the manager touches generations and `processId`/`exitStatus`/`isGone`; the release scope reads its own thread's client. | — |
| Off-spine concern clarity | Pass | Lifecycle logging is a private manager helper; process-group signalling stays in `utils/process-tree.ts`. | — |
| Existing capability/subsystem reuse check | Pass | Reuses `signalProcessGroups`/`processGroupsInactive` (OBS-012); the `[Codex…]` console convention. | — |
| Reusable owned structures check | Pass | No repeated structure; `SpawnedAppServer` is client-private. | — |
| Shared-structure/data-model tightness check | Pass | `Generation` has six fields, with `gone` derived rather than stored; `SpawnedAppServer` keeps only pid, pgid, exit and stdioClosed. | — |
| Repeated coordination ownership check | Pass | The predecessor policy (close, one retry, refuse) lives only in `awaitPredecessors`; the run retry only in `startThread`. | — |
| Empty indirection check (Core Principle 13) | Pass | No new interface or wrapper; `retryLeftoverCleanup` owns the refusal message; `signalGroup` owns the latch check and the error wording. | — |
| Scope-appropriate separation of concerns and file responsibility clarity | Pass | Process proof in the client, generation lifecycle in the manager, run proof in the release scope. | — |
| Ownership-driven dependency check | Pass | Directions unchanged: callers → manager → client → `utils/process-tree`; release scope → thread → client. | — |
| Visible dependencies check (Core Principle 16) | Pass | No new lookups; `createClient` injection kept; the existing `getCodexAppServerClientManager` singleton only used. | — |
| Authoritative Boundary Rule check | Pass | No caller reaches past the lease into generations or the client's process state. | — |
| File placement check | Pass | Existing folders; the new test file is placed beside the thread-manager tests (FU-002 reason). | — |
| Flat-vs-over-split layout judgment | Pass | No new source files; the client stays under the 500 split threshold (raw 484). | — |
| Interface/API/query/command/service-method boundary clarity | Pass | Lease signatures unchanged; `processId`, `exitStatus`, `isGone` singular. `holdClient?(cwd): RuntimeClientHold`. | — |
| Naming quality and naming-to-responsibility alignment check | Pass | `retired`/`retiring`/`isGone` follow the design's Terminology; the overloaded `closing` is gone. | — |
| No unjustified duplication of code / repeated structures in changed scope | Pass | — | — |
| Patch-on-patch complexity control | Pass | Two in-round fixes touch only tests (fixture types; stand-in readiness). | — |
| Dead code removed in the touched files and modules (Core Principle 7) | Pass | The handoff's removals are good: `closing`, the 5 s startup race, the single-pid kill, the `:98-99`/`:110` guards, the restart reset, the manager's `onClose`. The two unreachable guards (CR-001) were removed in `d42eee50cb`: the client's `close` handler no longer compares `this.process`, and `retire` deletes the slot unconditionally, with a comment stating the invariant. | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass | Manager cases are named by AC/AR. They assert spawn order (`goneAtCreate`), the exact log lines, the exact refusal text and the re-evaluation. Lost-process cases cover retry, refusal-then-retry and the preserved live refusal. Client cases cover the latch, Windows `taskkill` gating and EPERM. Base-failure counts in IMP-02/IMP-03. | — |
| Test fixtures/helpers are reasonably reusable and test structure remains coherent | Pass | `createFakeClient`/`setup` in the manager test; `createGeneration` in the lost-process test. | — |
| No stale, duplicated, or compatibility-only tests are retained in changed scope | Pass | The "unresolved cleanup" and "closing generation gives no hold" assertions are rewritten to the new behavior. | — |
| API/E2E readiness for the next workflow stage | Pass | AC-007/AC-008 hints are concrete (kill -9 the leader with two runs, read the log). IMP-10 reran the client and manager unit files (26/26), the client integration file with AC-006 (a)–(d) and the live intentional close (6/6), and the server typecheck (baseline). | — |

## Source File Size And Structure Audit (If Applicable)

| Source File | Effective Non-Empty Lines Before Change (base branch) | Effective Non-Empty Lines After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `src/runtime-management/codex/client/codex-app-server-client.ts` | 363 (raw 403) | 436 (raw 484) | Pass | Pass (+73) | Pass | Pass | — | — (the design's split threshold is 500; not reached) |
| `src/runtime-management/codex/client/codex-app-server-client-manager.ts` | 111 (raw 121) | 171 (raw 187) | Pass | Pass (+60) | Pass | Pass | — | — |
| `src/agent-execution/backends/codex/thread/codex-thread-manager.ts` | 267 (raw 285) | 285 (raw 304) | Pass | Pass (+18) | Pass | Pass | — | — |
| `src/agent-execution/backends/codex/thread/codex-thread-release-scope.ts` | 48 | 50 | Pass | Pass | Pass | Pass | — | — |
| `src/runtime-management/agent-runtimes/strategies/codex-agent-runtime-strategy.ts` | 78 | 74 | Pass | Pass | Pass | Pass | — | — |
| `src/runtime-management/agent-runtimes/agent-runtime-strategy.ts` | 45 | 45 | Pass | Pass | Pass | Pass | — | — |
| `src/available-agent-runtimes/available-agent-runtimes-service.ts` | 348 | 344 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | No fallback to the `close`-event proof; no timer-based "assume dead". |
| No legacy old-behavior retention in changed scope | Pass | The `closing` refusal and the startup-pending race are removed. |
| Dead code removed in the touched files and modules (Core Principle 7) | Pass | CR-001 resolved (`d42eee50cb`). |
| Approved persisted-data transition decision is followed without unnecessary migration work | Pass | `Not Affected`. |
| No version-specific dual reads/writes or request-time old-shape fallback exists | Pass | — |
| Approved transition mechanics match the reviewed design | Pass | N/A (no migration). |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
None remaining. Round 1 listed two items (client `close` handler guard; `retire`'s slot-identity condition); both were removed in `d42eee50cb` (CR-001).

## Docs-Impact Verdict

- Docs impact: `Yes` (for delivery's docs sync; not a code-review blocker)
- Why: operators now have five lifecycle log events and a refusal message (REQ-006), and Codex now runs in its own process group and session (RSK-003: terminal Ctrl+C no longer reaches it on a dev server).
- Files or areas likely affected: `autobyteus-server-ts/docs/modules/codex_integration.md`. It mentions the client and manager (line 39) and client generations (line 595), but describes neither the per-folder lifecycle, nor the log events, nor the process group.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| P-004, P-005 (ARCH-REV-003: resolved by SR-003) | Confirmed | Implemented as designed: remembered pgid, latched `isGone`, guards removed, four pruning points. |
| N-1 window (pgid reuse before first observation) | Confirmed resolved | `handleClientClose` starts the close at once, so the group is observed (latched) within the 5 s bound. |

No new or reclassified premises (C-06 and C-07 were rejected in the candidate gate).

## Review Scorecard (Mandatory)

- Overall score: `9.5/10`
- Score calculation note: simple average for trend visibility. Round 2 changes only the two rows that CR-001 held down.

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| `1` | `Data-Flow Spine Inventory and Clarity` | 9.5 | Each spine maps to one or two named methods; the predecessor loop reads as the design's bounded spine. | — | — |
| `2` | `Ownership Clarity and Boundary Encapsulation` | 9.6 | Manager owns generations; client owns process proof; lease unchanged for callers. | — | — |
| `3` | `API / Interface / Query / Command Clarity` | 9.5 | Three narrow getters; `holdClient` loses only the dead `\| null`. | — | — |
| `4` | `Separation of Concerns and File Placement` | 9.4 | Each concern in its owner; client stays under its split threshold. | The client is near 500 raw lines (484). | Split the stop sequence out if it grows (design's named target). |
| `5` | `Shared-Structure / Data-Model Tightness and Reusable Owned Structures` | 9.5 | `gone` derived, not stored; tight private records. | — | — |
| `6` | `Naming Quality and Local Readability` | 9.5 | Names follow the Terminology; comments explain the why (latch, Windows order, and now the slot invariant in `retire`). | — | — |
| `7` | `API/E2E Readiness` | 9.4 | Concrete AC-007/AC-008 plan; real-process AC-006 already green. | Wrapper form only on stand-ins; Windows logic only (RSK-002). | API/E2E as planned. |
| `8` | `Runtime Correctness And Behavioral Fidelity` | 9.5 | Interleavings traced (C-03, C-04): no spawn before predecessor gone, no permanent refusal, no signal after latch. | — | — |
| `9` | `No Backward-Compatibility / No Legacy Retention` | 9.6 | Clean cut from `closing` and the `close`-event proof. | — | — |
| `10` | `Cleanup Completeness` | 9.5 | Large removals done well; CR-001's two guards removed. | — | — |

## Findings

| Finding ID | Severity | Location | Problem | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- | --- |
| CR-001 (Resolved, round 2) | Low | `codex-app-server-client.ts:137`; `codex-app-server-client-manager.ts:79` | Two guards in touched code can never take their other path: the client's `close` handler `return` (a client owns exactly one child, and `close` fires once), and `retire`'s slot-identity condition (a generation is in its slot until its one `retire`). Principle 7 makes dead branches in touched files part of the change. Here both guards also contradict the invariants this ticket establishes ("a client never spawns a second process"; "the slot holds only the starting or live generation"). | Delete `:137`; make `:79` `this.slots.delete(generation.key);`. Rerun the client and manager unit files. | `Local Fix` / implementation (candidate C-01) |

## Follow-ups

- Follow-ups this review added: None (FU-001..FU-003 already recorded).

## Classification

- Round 2: N/A (Pass). Round 1 was `Local Fix` (CR-001), now resolved.

## Recommended Recipient

- `/api_e2e_engineer` (primary pass rule), then an informational note to `/implementation_engineer`.

## Residual Risks

- RSK-002: Windows stop and proof are logic-tested only. The Windows deviation (C-02) is sound.
- RSK-003: the detached session means terminal signals no longer reach Codex on a dev server. Shutdown and stdin EOF still end it. Docs note recommended (Docs-Impact).
- The wrapper form is exercised only with stand-ins on this host (execve Node).
- AC-007/AC-008 (real server, model turn, `kill -9`) are still to be proven by API/E2E.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review` (round 2, targeted delta)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.5/10; every category ≥ 9.4
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: CR-001 resolved in `d42eee50cb` (two lines, no behavior change; IMP-10 reran the affected unit and integration files and the typecheck). The round-1 conclusions on concurrency, launch, stop and proof logic, and the Windows deviation, carry forward unchanged.
