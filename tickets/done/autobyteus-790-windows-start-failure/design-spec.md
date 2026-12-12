# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements baseline: `requirements-doc.md` at SR-001, approved by the Solution Designer within the
  direction (the Task: "Then the fix, in this ticket if small"), founder informed 2026-12-11
- Behavior-defining supplements: none
- User approval of the design, when the direction requires it: `Not required`
- Design status: `Ready`
- Canonical investigation-notes path: `investigation-notes.md` (this folder)
- Authorities read (design reading gate; 2026-12-11): `references/design-principles.md`,
  `references/project-documents.md`, `references/handoff.md`, `references/ticket-scope.md`,
  `references/finding-the-cause.md`; project `DESIGN.md` (Mandatory Design Rules 1–13); design examples: none needed
  (one-owner local fix)
- Project design-principle conflicts or discrepancies: none

## Current-State Read

`ServerProcessShutdown` (`autobyteus-server-ts/src/shutdown/server-process-shutdown.ts`, 100 lines) is the one
owner of the server's stop: signals, the shell's IPC request, the start-up barrier, the bounded cleanup, the process
tree sweep, the result message and the exit. Its constructor announces IPC readiness by sending
`SHUTDOWN_WIRE.ready` through the same private `send()` it uses for the final result, which rejects after 250 ms
without a callback (`:46-48`, `:90-96`). A rejection marks `transportFailed` and requests a stop (`:47`); at the end
`transportFailed` alone sets exit code 1 without a log line (`:73-74`).

The constructor runs at `server-runtime.ts:47`, immediately before the synchronous Prisma migrations
(`server-runtime.ts:112` → `migrations.ts` `execFileSync`), so on Windows the 250 ms timer is always overdue when the
event loop first turns and fires before the pipe write's completion (investigation notes, Cause; RUN-4 measured
4213 ms / 4214 ms). The limit was meant for the shutdown result flush, where nothing blocks; applied to the readiness
message it measures start-up blocking, not the IPC.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`
- Size rationale: one source file (`server-process-shutdown.ts`, ~10 changed lines), its unit test file, one doc
  paragraph. No new owner, file, contract or dependency.
- Architectural risk: `Low`
- Risk rationale: the change stays inside the shutdown owner; the wire contract with the shell (`SHUTDOWN_WIRE`), the
  start-up order, the cleanup bound and the sweep are unchanged. It narrows one failure condition (a late callback is
  no longer a failure) and keeps every real failure (send error, missing callback at stop time) ending bounded with
  exit 1. Evidence: RUN-4 control (only the limit changed → the app starts), PRB-1.
- Escalation trigger: if a test or the Windows runner shows the stop path hanging on the readiness wait, or a shell
  test needs a change, return a `Design Impact`.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code | `server-process-shutdown.ts:46-48, 73-76, 90-96` | One `send()` with a 250 ms bound serves both readiness and the result; transport failure exits 1 silently | Readiness gets its own unbounded send; the bound moves to the stop path | — |
| Code | `server-runtime.ts:47, 112, 149, 278` | Constructor → synchronous migrations → first await; a self-requested stop makes start-up return silently | The fix must not depend on how long start-up blocks | — |
| RUN-3, RUN-4 | investigation notes | `process.exit(1)` from the shutdown owner; timer fired 1 ms before the error-free callback; raising only the limit makes 1.5.15 start | Cause and fix direction proven | — |
| PRB-1 | `evidence/probe/windows-ipc-ordering-probe.mjs` | Reproduces on macOS with an I/O-completion fake and a > 250 ms block | The regression test (REQ-004) | — |
| Unit tests | `tests/unit/shutdown/server-process-shutdown.test.ts` | "bounds missing send flush callbacks" (no callback at all, stop → exit 1 within 501 ms of fake time); "does not send successful completion when readiness flush fails during signal cleanup" (ready error → failed, exit 1) | Both stay green (UC-003, UC-004) | — |
| Doc | `autobyteus-server-ts/docs/modules/agent_execution.md:355-375` ("Bounded server shutdown") | Describes the bound, sweep and exit code; not readiness | One sentence added about readiness | — |

## Intended Change

The readiness message waits for its confirmation without a time limit; only a send error (callback error or a
synchronous throw) is a transport failure, and that failure is logged once. When a stop happens while the readiness
confirmation is still missing, the stop waits for it at most 250 ms and then ends with exit 1, as now.

## Change Scope (Mandatory)

- In scope: UC-001, UC-003 (REQ-001, REQ-003, REQ-004); preserved UC-002, UC-004, UC-005. Area: the shutdown owner,
  its unit tests, its doc paragraph.
- Derived consumers: `N/A` (no stored or shared structure changes).
- Deliberately left alone: start-up order and the synchronous migrations (a non-goal; the fix must not depend on
  them); the shell's `ManagedBackendShutdownClient` and its start-up error handling; the platform-fatal protocol; the
  Prisma engine override warning (FU-002); project rule files `TESTING.md`, `DESIGN.md`, `RELEASE.md` (not changed).
- Follow-ups: FU-001 (a Windows start check in the release workflow), FU-002 (the Prisma warning labelled ERROR).

## Terminology

- Readiness message: `SHUTDOWN_WIRE.ready`, which tells the shell the server can take a stop request over IPC.
- Result message: `SHUTDOWN_WIRE.complete` / `failed`, sent once at the end of a stop.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Shell spawns server → constructor sends readiness (250 ms bound) → synchronous migrations → first await: bound fires → `request()` → start-up cancelled → exit 1 (RUN-4) | Same, but the readiness send has no bound: its confirmation arrives in the poll phase, nothing is requested, start-up continues to listen | DS-001, DS-002 |
| UC-002 | Passing through | Shell sends `request` → `request()` → barrier → bounded cleanup → sweep → `await transportReady` → result message (250 ms bound) → exit | Same; `await transportReady` becomes a ≤ 250 ms bounded wait (already confirmed in practice) | DS-003 |
| UC-003 | Changed | Readiness send errors → `transportFailed`, `request()`, exit 1, no log line | Same end, plus one `console.error` line naming the readiness failure | DS-002 |
| UC-004 | Passing through | No callback ever → readiness bound fires at 250 ms → `request()` → … → exit 1 | No callback ever → no self-stop; on a stop (signal/request), the readiness wait expires after 250 ms → exit 1, result "failed" (bounded) | DS-003 |
| UC-005 | Passing through | macOS/Linux: confirmation before timers → starts | Same | DS-001 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `evidence/probe/windows-ipc-ordering-probe.mjs` | Reproduction on any OS | REQ-004, AC-001 | The new unit test follows its shape | Evidence |
| `evidence/diag-windows-desktop-start.yml`, `evidence/diag-hook.mjs` | Windows runner diagnostic | AC-002 | Reused for the built-branch check | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `Yes`, local
- Structural triggers: Capability-area reuse (shutdown) — the fix stays in the existing owner (`Reuse`). Behavior by
  absence — today a missing callback within 250 ms "counts as" a broken transport; the fix replaces it with an explicit
  rule: a send error is a failure, a missing confirmation is judged only at stop time, with its own bound. No other
  trigger fires (no contract, persistence, new owner, dependency or file).
- Deliberate deviations: none.
- Root cause classification: `Local Implementation Defect` (one owner applied the result flush's 250 ms bound to the
  readiness message, which is sent before synchronous start-up work).
- Refactor needed now: `No`.
- Evidence: Current-State Read; RUN-4 control.
- Design response: separate the readiness send from the bounded result send inside the same owner.
- Intentional deferrals: none.

## Data Contract

`Not Affected`: the IPC messages and their order are unchanged; only when the server judges the readiness send failed
changes.

## Persisted Data / State Transition Decision

`Not Affected`: no stored data changes. Existing data folders (including the user's) are used as they are.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, UC-005 | - | Shell spawns server (`baseServerManager`) | Server listens; shell health check passes | `startConfiguredServer` (`server-runtime.ts`) | The broken start |
| DS-002 | Bounded Local | UC-001, UC-003 | DS-001 at `new ServerProcessShutdown` (`server-runtime.ts:47`) | Readiness send | Confirmed (nothing happens) or send error (logged, `request()`) | `ServerProcessShutdown` | Where the fix is |
| DS-003 | Bounded Local | UC-002, UC-004 | DS-001 at any checkpoint/stage, and after start-up | `request()` | Result message, `exit(code)` | `ServerProcessShutdown` | Must stay bounded |

**Area:** `ServerProcessShutdown` (`src/shutdown/server-process-shutdown.ts`), `startConfiguredServer`
(`src/server-runtime.ts`, Keep), `ManagedBackendShutdownClient` (`autobyteus-web/electron/server/managedBackendShutdownClient.ts`, Keep).

## Primary Execution Spine(s)

DS-001: `Shell (BaseServerManager.launch) -> Server process (app.ts startServer) -> startConfiguredServer
-> ServerProcessShutdown (readiness, DS-002) -> runMigrations (sync) -> stage(initializePrisma) -> … -> app.listen
-> Shell health check -> app window`

## Return Or Event Spine(s)

The readiness confirmation is a callback into `ServerProcessShutdown` (DS-002); the result message goes to the shell
(`ManagedBackendShutdownClient.message`), unchanged.

## Bounded Local / Internal Spines

- DS-002 (attached at DS-001 `new ServerProcessShutdown`):
  `send(ready, callback) -> callback(null): confirmed | callback(error) or throw: log "Shutdown IPC readiness failed: <error>", transportFailed = true, request()`
- DS-003 (attached at DS-001's checkpoints and at a signal or `request` message):
  `request() -> await startup barrier -> cleanup within 10 s -> sweep -> readiness confirmed within 250 ms? (else code 1, log) -> transportFailed? code 1 -> send result (250 ms bound) -> dispose -> exit(code)`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The shell starts the server; the server announces readiness, migrates, opens its database and services, listens | readiness, migrations, listen | `startConfiguredServer` | logging |
| DS-002 | Readiness is confirmed whenever the pipe delivers it; only an error ends the server, with a log line | readiness confirmation | `ServerProcessShutdown` | console error line |
| DS-003 | A stop is bounded at every step, a missing readiness confirmation included | cleanup, sweep, result | `ServerProcessShutdown` | timers (injected) |

## Spine Actors / Main-Line Nodes

`BaseServerManager` (shell), `startConfiguredServer`, `ServerProcessShutdown`, `runMigrations`, the HTTP server.

## Ownership Map

```text
ServerProcessShutdown (autobyteus-server-ts/src/shutdown/server-process-shutdown.ts; existing, modified)
- Decides: Now: a readiness send without a callback within 250 ms is a transport failure (:46-48, :92).
           After: a readiness send fails only on a send error (callback error or synchronous throw); at stop time a
           still-missing readiness confirmation is waited for at most 250 ms and then counts as unconfirmed (code 1).
           Unchanged: cleanup bound 10 s, sweep, result message bound 250 ms, exit code rules.
- Holds or writes: requested, transportFailed, transportReady (promise), cleanup, completion (unchanged fields).
- Creates: none.
- Starts: Now: a 250 ms timer at construction. After: no timer at construction; the 250 ms readiness wait timer starts
  inside request(), after the sweep; the cleanup and result-send timers as now (injected `timers`).
- Publishes to: the shell over IPC: ready, complete/failed (unchanged); stderr/server.log: After: also
  "Shutdown IPC readiness failed: <error>" and "Shutdown IPC readiness unconfirmed" lines.
- Used by: UC-001/UC-003 DS-002; UC-002/UC-004 DS-003.
- Does not own: start-up stages (startConfiguredServer), the shell's stop policy (ManagedBackendShutdownClient).
```

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| Error line via `console.error` (already used by the owner, `:64, :66, :71, :77`) | DS-002, DS-003 | ServerProcessShutdown | Name a readiness failure | REQ-003 | — |

## Existing Capability / Subsystem Reuse Check

| Need / Item | Search Terms | Places Searched | Existing Holder(s) Found | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| A bounded wait on a promise | `withinBound`, `setTimeout(`, `cleanupWithinBound` | `src/shutdown/` | `cleanupWithinBound` (`:83-89`), `send()` | Extend: generalize the private bound so cleanup and the readiness wait use one helper (implementation's choice of exact shape, inside this file) | — |
| A send without bound | `runtime.send` | `src/**` (grep) | only this owner sends on the shutdown wire | Extend | — |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Readiness message | `SHUTDOWN_WIRE.ready`, `transportReady` | Yes | Yes (shell doc "ready/request/complete/failed") | Low | Keep |
| Transport failure | `transportFailed` | Yes | Yes | Low | Keep |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Owner Chosen / Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Judging the IPC transport failed | `ServerProcessShutdown` only (`:46-48, :74`) | One owner | ServerProcessShutdown | Rule changes inside it |
| 1 | The 250 ms IPC bound | `send()` (`:92`) | One owner | ServerProcessShutdown | Applied to the result send and the stop-time readiness wait; no longer to the readiness send |

Pass 1 found nothing new; settled.

## Ownership Boundaries / Boundary Encapsulation Map

`ServerProcessShutdown` stays the only boundary for stop and IPC readiness; `server-runtime.ts` uses `stage`,
`checkpoint`, `setCleanup`, `settleStartup`, `cleanupOnce`, `requested` as now. No new public member.

## Dependency Rules

No dependency added or removed. `server-runtime.ts -> shutdown/server-process-shutdown.ts` (Allowed, unchanged);
`server-process-shutdown.ts -> shutdown/server-process-tree-sweep.ts` (unchanged). Collaborators: `runtime`, `sweep`,
`timers` through the constructor, as now (Principle 13). Contracts: `SHUTDOWN_WIRE` owned by the server file and
mirrored by the shell, guarded by the pairing test (unchanged).

## Interface Boundary Mapping / Check

No interface changes. `N/A`.

## Subsystem / File Mapping (Target Subsystem / Folder / File Mapping)

| Path | Kind | Change | Owner / Boundary | Responsibility | Must Not Contain |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/shutdown/server-process-shutdown.ts` | File | Modify | ServerProcessShutdown | Readiness send without bound; failure logged; bounded readiness wait at stop time; one private bound helper | Any change to the wire literals or exit-code rules beyond REQ-002/003 |
| `autobyteus-server-ts/tests/unit/shutdown/server-process-shutdown.test.ts` | File | Modify | tests | Add: the Windows ordering (AC-001, real timers, I/O-completion confirmation, > 250 ms synchronous block); ready send error logs one line (AC-003); keep the existing cases (AC-004, AC-005). Adjust any existing case only where it asserted the removed construction-time bound | — |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | File | Modify | docs | One sentence in "Bounded server shutdown": the readiness message has no time limit of its own; a send error ends the server with a logged reason; at stop time a missing confirmation is waited for at most 250 ms | — |
| `autobyteus-server-ts/src/server-runtime.ts` | File | Keep | startConfiguredServer | — | — |
| `autobyteus-web/electron/server/managedBackendShutdownClient.ts` | File | Keep | shell client | — | — |

## Legacy Removal Policy (Mandatory)

- Obsolete paths: the construction-time 250 ms bound on the readiness send (replaced, not kept beside the new rule).
- Compatibility wrappers kept: `None`.

## Removal / Decommission Plan (Mandatory)

| Item To Remove | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `this.send(SHUTDOWN_WIRE.ready).catch(...)` with its 250 ms bound (`:46-48`) | Measures start-up blocking, not IPC | An unbounded readiness send whose error marks the failure; the bounded wait inside `request()` | — |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Replacement |
| --- | --- | --- | --- |
| Raising the 250 ms limit (e.g. 60 s) | The RUN-4 control did exactly that | Rejected | A fixed limit still fails when synchronous start-up work exceeds it (a slow disk, a large migration); the rule must not depend on start-up length |
| Sending readiness after the migrations | Would avoid the first block | Rejected | Later start-up stages can also block; and the shell could not stop a server during migrations |

## Concrete Examples / Shape Guidance

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| Readiness | `send(ready, error => error ? failTransport(error) : confirmed())` with no timer; `request()` later: `await bound(transportReady, 250)` | `setTimeout(reject, 250)` armed before synchronous work | A timer armed before a synchronous block is overdue when the loop turns and wins against any I/O completion |

## Change / Refactor Sequence

1. Add the AC-001 test first and see it fail on the base commit (the PRB-1 shape).
2. Change the owner (readiness send, logged failure, bounded readiness wait in `request()`, one bound helper).
3. Run the shutdown unit file and the shell's shutdown-client/server-manager tests (AC-004, AC-005).
4. Update the doc sentence.

## Key Tradeoffs

A missing readiness confirmation is no longer detected while the server runs; it is judged only when a stop happens.
That is enough: nothing else uses readiness, and the stop stays bounded.

## Risks

- A server whose readiness send never confirms will no longer exit by itself; the shell still stops it with its own
  bounded deadline and force fallback (`managedBackendShutdownClient.ts`, `baseServerManager`). Low.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 Windows: constructor sends readiness (no timer) → migrations block 0.8–12 s → first await → poll phase delivers callback(null) → nothing requested → stages continue → listen | Pass | — |
| UC-003: callback(error) or `send` throws (channel closed) → log line, transportFailed, `request()` → next checkpoint cancels start-up → cleanup, sweep, readiness wait resolves at once, code 1, result "failed" attempt (may fail: logged), exit 1 | Pass | First draft only handled the callback error; added the synchronous throw (`ERR_IPC_CHANNEL_CLOSED`) |
| UC-004: no callback ever; SIGTERM → `request()` → cleanup, sweep → readiness wait expires at 250 ms → code 1, logged → result send bound 250 ms → exit 1 (≤ ~500 ms of fake time, the existing test's 501 ms) | Pass | — |
| UC-002: shell request after start → cleanup, sweep → readiness already confirmed → code 0 → complete → exit 0 | Pass | — |
| UC-005: macOS/Linux unchanged path | Pass | — |
| Overlap check settled; no dependency added; inventory covers area | Pass | — |

## Guidance For Implementation

- Reproduction to start from: `evidence/probe/windows-ipc-ordering-probe.mjs` (run:
  `node <probe> <built dist/shutdown/server-process-shutdown.js> 400` → `requested=true` today; after the fix
  `requested=false`). The unit test for AC-001 takes its shape with real timers (fake timers cannot show the
  timers-vs-poll ordering): the fake `send` confirms through an I/O completion (for example `fs.stat`), the test blocks
  synchronously for more than 250 ms after construction, then awaits once and asserts no stop was requested and
  `exit` was not called.
- Keep the change inside the one file plus its test and the doc sentence; touch no rule file.
- AC-002 is validated by API/E2E on a Windows runner with a build of the ticket branch (requirements AC-002).
