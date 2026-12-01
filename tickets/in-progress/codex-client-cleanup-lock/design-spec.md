# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements baseline: `requirements-doc.md` at SR-001, approved by the Solution Designer within the Task's direction (user informed in the Solution Designer's conversation, 2026-12-01).
- Behavior-defining supplements: None.
- User approval of the design: `Not required`
- Design status: `Ready`
- Canonical investigation-notes path: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/investigation-notes.md`
- Authorities read (2026-12-01): `references/architecture-design.md`, `references/design-principles.md` (updated package, incl. Principle 17), `templates/design-spec-template.md` (updated), `DESIGN.md` (repository root at `b835c56f5c`; rules 1, 4, 5, 11, 13), `docs/design-cases.md` (Case 21 premise on a stand-in: applied, the lead about grandchildren was measured on real Codex and refuted for this host). `references/design-examples.md`: not used.
- Conflicts or discrepancies: None.

## Current-State Read

- One Codex app-server process ("generation") per folder, owned by `CodexAppServerClientManager` (`codex-app-server-client-manager.ts`). `beginAcquire(cwd)` (`:30-55`) returns a lease and counts a holder. `acquire()` starts the client once (`ensureStarted :93-97`, `startClient :99-116`). The last `release()` closes the entry (`closeEntry :71-91`).
- The folder's slot holds the generation while it is `closing`. `closing` is set when the close starts (`:73`) and when the process closes unexpectedly (`onClose :102-108`). It is cleared only by deleting the entry after a successful close (`:86`). While it is set, `beginAcquire` throws "unresolved cleanup" (`:33`). So a close in flight (M1), a lost process with a lingering holder (M2), a close that cannot confirm exit, or a startup still pending 5 s after close (M3, M3b) all refuse the folder; the last three do so permanently (OBS-006).
- `CodexAppServerClient.closeProcess` (`codex-app-server-client.ts:97-120`): SIGTERM; SIGKILL at 2 s; reject at 5 s unless the `close` event (stdio closed) arrived. A process that exited while something still holds its stdio never confirms. Real Codex 0.171.0 confirms in 38–322 ms (OBS-004/005).
- A run's cleanup (`codex-thread-manager.ts releasePreparation :110-145`) releases its lease only when the thread cleanup and skills release succeeded (`:131-133`). `CodexThreadReleaseScope.release` (`codex-thread-release-scope.ts:22-37`) fails when the last input's outcome is unknown, even after the process is gone. The run's preparation then stays, and `startThread` refuses that run (`:153` "still owns preparation/cleanup") until restart (OBS-008).
- Callers of `beginAcquire`: `codex-thread-manager.ts:156`, `codex-workspace-skill-request-planner.ts:75`, `codex-agent-runtime-strategy.ts:25, 73`, `codex-model-catalog.ts:24`. All call `beginAcquire` synchronously and await `acquire()` (or, for `holdClient`, never acquire).
- The server log records none of these events (OBS-002).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: three source files changed (manager, client, release scope) and one method in the thread manager; regression tests in two new test files plus one rewritten test. All within the Codex runtime-management and Codex backend owners.
- Architectural risk: `High`
- Risk rationale: it changes the lifecycle ownership and concurrency of a shared per-folder process: the slot now moves to a successor while a predecessor may still be closing, and starts wait on predecessors. Interleavings of start, release, unexpected exit and shutdown must stay correct, and the "never two live processes per folder" guarantee must hold.
- Escalation trigger: a `beginAcquire` caller that cannot tolerate `acquire()` waiting up to the predecessor bound; any path where a successor process could start while the predecessor's exit is unconfirmed; the thread-manager retry touching a live preparation → `Design Impact`.

## Architecture Investigation Evidence

| Source | Reference | Observation | Decision Supported | Uncertainty |
| --- | --- | --- | --- | --- |
| Manager code | `codex-app-server-client-manager.ts:30-116` | Slot holds closing generation; no retry; `onClose` marks closing | Retire the generation from the slot at close or exit; successor waits on predecessor | — |
| Client code | `codex-app-server-client.ts:79-120` | Close proof is the `close` event | Proof becomes the process `exit` event | — |
| Real Codex | OBS-004, OBS-005 (`probes/close-probe.mjs`) | Close confirms in ≤ 322 ms during an active turn; no orphan holds stdio | Bounds stay (2 s / 5 s); waiting is cheap in the normal case | Older Node: spawn wrapper (OBS-005, Read) |
| Deployed manager | OBS-006 (`probes/manager-lock-probe.mjs`) | M1–M3b reproduce | Regression tests mirror them | — |
| Thread cleanup | `codex-thread-manager.ts:110-160`, `codex-thread-release-scope.ts:22-37`, router `:284-296`, thread `:387-430` | Lost process + unknown input outcome → lease kept, run stuck | Release scope accepts process exit as proof; `startThread` retries a failed leftover cleanup | — |
| Claude manager | `claude-session-manager.ts:55-130` | Retries a failed cleanup on the run's next start | Same rule for Codex runs (consistency) | — |
| Callers | `beginAcquire` call sites (above) | All tolerate an awaited `acquire()`; `holdClient` never acquires | No caller change | — |

## Intended Change

Make a folder's slot hold only a live-or-starting generation. A generation leaves the slot as soon as it begins closing or its process exits; the next lease for the folder gets a new generation. That generation starts only after the previous one's process has exited, forcing the exit when needed. The close proof becomes the process's exit. A run whose process is gone can finish its cleanup and be started again. The manager logs each lifecycle event.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002. Areas: `src/runtime-management/codex/client/` (manager, client), `src/agent-execution/backends/codex/thread/` (release scope; `startThread` leftover-cleanup retry in the thread manager); tests for both.
- Derived consumers: `N/A` (no stored or shared structure; the lease interface is unchanged).
- Deliberately left alone: how Codex runs share a process per folder; the other runtimes (BEH-006); `codex-thread.ts` (561 lines, over the limit before this change; untouched); the skill planner, model catalog and runtime strategy callers (unchanged interface); live-process cleanup proof rules.
- Follow-ups: FU-001 (`codex-thread.ts` 561 lines), FU-002 (`codex-thread-manager.test.ts` 512 lines).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | REQ / AC | Trigger | Existing Behavior | Approved Change | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | REQ-001 / AC-001 | Start during a close | Refused (M1) | Waits, then new generation | DS-001 |
| BEH-002 | System | REQ-002 / AC-002, AC-007 | Process exits on its own | Slot blocked until all holders release (M2) | Generation retired at exit; next lease starts a new one | DS-002, DS-001 |
| BEH-003 | System | REQ-003, REQ-004 / AC-003..AC-006 | Close cannot confirm / startup hangs | Permanent block (M3, M3b) | Exit proof, forced kill, successor proceeds; last-resort refusal re-evaluated each attempt | DS-003, DS-001 |
| BEH-004 | User | REQ-005 / AC-007 | Resume a run whose process died | "still owns preparation/cleanup" | Cleanup completes on exit proof; a failed leftover cleanup is retried at start | DS-004 |
| BEH-005 | Operational | REQ-006 / AC-008 | Any of the above | No log | Manager logs | all |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `probes/manager-lock-probe.mjs`, `evidence/manager-lock-probe.log` | M1–M3b | AC-001..AC-005 | Tests mirror these cases; all must turn from REFUSED to accepted | Evidence |
| `probes/close-probe.mjs` | Real Codex close | AC-006, AC-007 | Real-process check | Evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `Yes`
- Structural triggers that fire:
  - *Behavior by absence* (Principle 13): today a folder is usable only when its slot is empty, i.e. "no entry, so start". The required behavior (start after the predecessor's process is gone) becomes an explicit rule: a successor generation with a predecessor it waits on.
  - *Capability-area reuse* (Principle 4): lifecycle logging attaches to the manager, the generation's owner. It does not get a new logging helper; it uses the `[Codex…]` console convention of the client (`codex-app-server-client.ts:68, 216`).
  - *Several kinds or forms* (Principle 1): a generation leaves the slot in three ways: last-holder close, unexpected exit, and server shutdown. Each is traced below (DS-001..DS-003, shutdown in Ownership Map). Leases have two forms, acquired and held-only (`holdClient`); a held-only lease on a retired generation releases into that generation only.
  - Ruled out: *Empty indirection* (no new interface or wrapper); *Hidden dependency* (the manager singleton `getCodexAppServerClientManager` is unchanged and only used); *Data contract* (log lines and one error message only, see Data Contract).
- Deliberate deviations: None.
- Root cause classification: `Missing Invariant`. The right owner exists (the manager), but it does not enforce "a folder is refused only while its previous process may still be alive, and only for this attempt". It equates "a generation is closing or lost its process" with "the folder is unusable", and has no re-check.
- Refactor needed now: `Yes` (inside the manager): split the folder slot from the set of generations that still need cleanup.
- Evidence: OBS-006, `:33`, `:71-91`, `:102-108`.
- Design response: as Intended Change.
- Refactor rationale: the slot/generation conflation is the cause.
- Intentional deferrals and residual risk: UNK-001 (the exact incident path stays unknown; covered by design, logged from now on); FU-001, FU-002.

## Terminology

- **Generation**: one Codex app-server client (process) and its holders for one folder.
- **Folder slot**: the manager's entry for a folder key; holds the current generation only.
- **Retired generation**: no longer in the slot (closing, or its process exited); its holders still reference it.
- **Predecessor**: the retired generation a new generation waits on before it starts a process.
- **Exit proof**: the child process's `exit` event (or an error saying it never started), as opposed to the `close` event (stdio closed).
- No new domain words for `GLOSSARY.md` (internal runtime terms).

## Legacy Removal Policy (Mandatory)

- Obsolete: the `closing` refusal in `beginAcquire`; the 5 s "startup remains pending after close" wait in `closeEntry` (a hung startup no longer gates the slot; its client is closed with the generation); the `close`-event proof in `closeProcess`.
- Compatibility wrappers, dual paths or fallbacks kept: `None`.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section. Shown to the user: this design's result message (no decision needed). No stored data and no API shape change; the lease interface is unchanged.

| Record / Message | Where | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Lifecycle log line | `server.log` (console) | prefix `[CodexAppServerClientManager]` + event | `generation-exited-unexpectedly`, `generation-close-failed`, `generation-forced-exit`, `start-waited-for-previous`, `start-refused` | Manager | Operator (AC-008) |
| | | `cwd` | Folder key (JSON-quoted) | Manager | Operator |
| | | `pid` | App-server pid (or `none` before spawn) | Manager (from client) | Operator |
| | | `code`, `signal` | Exit code / signal when known, else `unknown` | Manager (from client) | Operator |
| | | `waitedMs` | For `start-waited-for-previous` | Manager | Operator |
| | | `cause` | Error message | Manager | Operator |
| Refusal error | Thrown from `acquire()` to the caller (UI / tool result) | `message` | "Codex's previous app-server for '<cwd>' (pid <pid>) did not exit after it was stopped. AutoByteus will try again on the next message; if this keeps happening, restart the AutoByteus server." | Manager | Callers (unchanged handling) |
| Run cleanup refusal | Thrown from `startThread` | `message` | "Codex run '<runId>' could not finish cleaning up its previous session: <cause>. AutoByteus will try again on the next message." | Thread manager | Callers |

- Identities: the folder key `path.resolve(cwd)` (`:31`, unchanged).
- Lifecycle of a generation: `starting` (waiting on predecessor, then spawn + initialize) → `live` → `retired` (close begun or process exited) → `gone` (exit proof). Only `starting`/`live` generations occupy the slot; `retired` ones stay in the manager's cleanup set until `gone`.
- Examples:
  - `[CodexAppServerClientManager] generation-exited-unexpectedly runtime=codex_app_server cwd="/home/autobyteus/workspace/event-networking" pid=12345 code=1 signal=null holders=1`
  - `[CodexAppServerClientManager] start-waited-for-previous runtime=codex_app_server cwd="/home/autobyteus/workspace/ryan-job-applications" previousPid=12001 waitedMs=318`
  - `[CodexAppServerClientManager] start-refused runtime=codex_app_server cwd="/w" previousPid=777 cause="Codex exact process exit could not be confirmed (pid 777)."`

### Data Contract Validation

| Scenario | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-002 | process exits | client pid, code/signal | `generation-exited-unexpectedly` | Yes |
| SCN-003 | start during close | predecessor pid, wait time | `start-waited-for-previous` (only when it waited) | Yes |
| SCN-004 | forced kill / refusal | pid, cause | `generation-close-failed`, `generation-forced-exit`, `start-refused` + refusal error | Yes |
| SCN-001 | leftover run cleanup fails again | cause | run cleanup refusal | Yes |

- Checks run: real Codex close timings (OBS-004/005); deployed manager reproduction (OBS-006). No stored data to check.
- Contract changes the validation caused: none.

## Persisted Data / State Transition Decision

- Decision: `Not Affected` (in-memory process state only).

## Data-Flow Spine Inventory

| Spine ID | Scope | Behavior | Start | End | Owner | Why |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001..003 | A run/read needs Codex for a folder (`beginAcquire` → `acquire`) | Client ready | Manager | Where the slot, predecessor wait and refusal live |
| DS-002 | Return-Event | BEH-002 | Codex process closes on its own | Generation retired; runs told | Manager (`onClose`) + router | Frees the slot |
| DS-003 | Bounded Local | BEH-003 | Generation close | Exit proof or failure | Client (`closeProcess`) | Proof of gone |
| DS-004 | Primary End-to-End | BEH-004 | User resumes a run whose process died | Thread restored | Thread manager | Run-level recovery |

## Primary Execution Spine(s)

- DS-001: `Caller (thread manager / skill planner / runtime strategy / model catalog) -> manager.beginAcquire(cwd) [slot: live generation, or a new generation with predecessor = retired one] -> lease.acquire() -> manager.ensureStarted(gen) [await predecessor gone: its close attempt → on failure one retry (forced) → else refuse] -> startClient (spawn, initialize) -> client`
- DS-004: `User message -> run activation -> CodexThreadManager.restoreThread -> startThread [leftover preparation with failed cleanup? → releasePreparation(leftover) retry → else refuse with cause] -> beginAcquire (DS-001) -> thread/resume`

## Spine Narratives (Mandatory)

| Spine ID | Narrative | Main Nodes | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | A lease always lands on the folder's current generation. If the slot is empty or its generation has been retired, the lease gets a new generation that remembers the retired one. That new generation's first `acquire()` waits until the predecessor's process is gone, closing it first if nobody has and retrying a failed close once (forced). Only then does it spawn Codex. | slot, generation, predecessor | Manager | lifecycle log |
| DS-002 | On an unexpected process close, the manager retires that generation (slot freed) and logs it; the generation is `gone` when the client reports `hasExited` (true after a `close` event; after an `error` event the process may still be alive, and the successor's predecessor wait then closes it). The router still tells that generation's runs, and their cleanup releases into the retired generation only. | generation | Manager | log, router (existing) |
| DS-003 | Close sends SIGTERM, SIGKILL after 2 s, and resolves on the process's `exit`; it rejects at 5 s only when no exit was seen. A repeated `close()` repeats the kill and the wait. | process | Client | — |
| DS-004 | Starting a run whose earlier preparation is still registered after a failed cleanup first retries that cleanup. Because the release scope accepts the process's exit as proof, a run whose process died now finishes cleaning up; then the run starts normally. | preparation | Thread manager | release scope |

## Spine Actors / Main-Line Nodes

Lease callers; `CodexAppServerClientManager`; generation; `CodexAppServerClient`; `CodexThreadManager`; `CodexThreadReleaseScope`.

## Ownership Map

- `CodexAppServerClientManager`: owns the folder slots, every generation until it is gone (a `retiring` set for shutdown and predecessor lookups), holder counts, the predecessor wait and its bound, the refusal, and lifecycle logging. `close()` (shutdown) closes the slot generations and every retiring one.
- Generation (manager-private record): `key`, `client`, `startPromise`, `holders`, `retired`, `gone`, `closeAttempt`, `predecessor`.
- `CodexAppServerClient`: owns its process. Exposes `processId` (pid or null) and `hasExited` (exit observed), and makes `close()` resolve on exit proof and repeatable after a rejection.
- `CodexThreadReleaseScope`: owns the run's input/turn proof; treats `thread.client.hasExited` as proof that no input or turn is still running.
- `CodexThreadManager.startThread`: owns the decision to retry a leftover cleanup. It retries only a preparation whose release was already started (`owner.cancelled`) and failed (`releaseAttempt` settled with an error). It still refuses a live preparation.

## Thin Entry Facades / Public Wrappers (If Applicable)

N/A.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `beginAcquire` refusal on `entry.closing` (`:33`) | A retired generation leaves the slot | Successor with predecessor wait | — |
| `entry.closing` flag | Split into `retired` (left the slot) and `gone` (exit proof) | Generation fields | `ensureStarted` still rejects starts on a retired generation for its old holders ("Codex client generation is closing.") |
| 5 s startup-pending race in `closeEntry` (`:77-82`) | Exit proof decides gone; a late startup on a retired generation throws at `:114` and its client was already closed | — | — |
| `close`-event proof in `closeProcess` (`:103`, `:115-117`) | Exit is the proof | `exit` listener | `close` stays for `onClose` emission (stdout fully read) |
| Unit test "protects other exact holders, retaining the failed generation…" (`tests/unit/.../codex-app-server-client-manager.test.ts:45-58`) asserting `toThrow('unresolved cleanup')` | Asserts the replaced behavior | Rewritten: same holders, the failed close is retried by the successor, and the next acquire succeeds | ticket-scope "existing tests assert replaced behavior" |

## Return Or Event Spine(s) (If Applicable)

- DS-002: `child 'close' (or 'error') event -> CodexAppServerClient emitClose(error) -> [manager onClose: retire + log; gone = client.hasExited] and [router handleClose: thread.handleClientClosed → onThreadClientClosed → releasePreparation]`. The two listeners are independent; the manager's runs first (registered at `startClient`), as today.

## Bounded Local / Internal Spines (If Applicable)

- Manager, predecessor wait (inside `ensureStarted` of a generation with a predecessor): `predecessor.gone? → done | predecessor.closeAttempt ?? closeEntry(predecessor) → await → gone? → done | failed → closeEntry(predecessor) once more (client.close re-kills) → gone? → done | refuse (log start-refused, retire this new generation so the next beginAcquire re-evaluates)`. Before spawning, re-check that this generation was not retired meanwhile (all its holders released during the wait); if so, reject "closing" without spawning.
- Client, close: `SIGTERM → [2 s] SIGKILL → resolve on 'exit' | [5 s] reject "exit could not be confirmed (pid N)"`; a second `close()` after rejection sends SIGKILL again and waits again; `hasExited` short-circuits to resolve.

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| Lifecycle log lines | DS-001..003 | Manager | Format and emit the contract's lines | REQ-006 | — (a few private helper lines in the manager file) |

## Ownership Boundaries

Callers use only the lease (`beginAcquire`/`acquire`/`release`), unchanged. Only the manager touches generations and the client's `processId`/`hasExited`. The release scope reads `thread.client.hasExited` (the thread's own client).

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | Fix If Too Thin |
| --- | --- | --- | --- | --- |
| Lease (`CodexAppServerClientLease`) | Generations, predecessor wait, refusal | All five callers | Callers inspecting manager state or retrying themselves | Extend the manager |

## Dependency Rules

- Unchanged directions: callers → manager → client; thread manager → manager (lease); release scope → thread → client (read-only `hasExited`).
- Collaborators: the manager keeps `createClient` injection (tests); no new process-wide bindings. Existing singleton getters used unchanged.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `beginAcquire(cwd)` / `acquire()` / `release()` | Folder's Codex client | Unchanged signatures; `acquire()` may wait up to the predecessor bound, or reject with the refusal | Folder path | — |
| `CodexAppServerClient.processId: number \| null` | The client's process | Log/diagnostic | — | New getter |
| `CodexAppServerClient.hasExited: boolean` | The client's process | Exit observed | — | New getter; read by manager and release scope |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguity | Action |
| --- | --- | --- | --- | --- |
| Lease | Yes | Yes | Low | — |
| `processId`, `hasExited` | Yes | Yes | Low | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Consistent? | Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Generation retired from the slot | `retired` | Yes | Yes (replaces the overloaded `closing`) | Low | — |
| Exit proof | `gone` / `hasExited` | Yes | Yes | Low | — |

## Existing Capability / Subsystem Reuse Check

| Need | Existing | Decision | Why |
| --- | --- | --- | --- |
| Retry a failed run cleanup at next start | Claude session manager pattern | Reuse the rule (not the code) | Consistency across runtimes |
| Logging | Client's `console.*` with `[Codex…]` prefix and key=value diagnostics (`describeCodexAppServerSpawnFailure`) | Reuse style | — |

## Subsystem / Capability-Area Allocation

| Area | Owns | Spine | Decision |
| --- | --- | --- | --- |
| `runtime-management/codex/client` | Generations, process proof, logs | DS-001..003 | Extend |
| `agent-execution/backends/codex/thread` | Run cleanup proof and retry | DS-004 | Extend |

## Draft File Responsibility Mapping

See Final.

## Reusable Owned Structures Check

None.

## Shared Structure Tightness Check

N/A.

## Final File Responsibility Mapping

| File | Owner | Change |
| --- | --- | --- |
| `src/runtime-management/codex/client/codex-app-server-client-manager.ts` (121 lines) | Manager | Slot vs `retiring` set; generation fields `retired`, `gone`, `predecessor`; `beginAcquire` without refusal; `ensureStarted` predecessor wait (bounded: the predecessor's close attempt plus one forced retry, each ≤ the client's 5 s bound); `closeEntry` retires first and marks `gone` on success; `onClose` retires + logs, and `gone` follows `client.hasExited` (an `error`-event close may leave the process alive); `close()` covers slot and retiring generations; lifecycle log lines. Expected size < 250 lines. |
| `src/runtime-management/codex/client/codex-app-server-client.ts` (403) | Client | `exit` listener recording `hasExited` (+ code/signal); `closeProcess` resolves on exit; repeatable; `processId`, `hasExited` getters; the rejection message names the pid. |
| `src/agent-execution/backends/codex/thread/codex-thread-release-scope.ts` (49) | Release scope | `release()`: when `thread.client.hasExited`, skip the unknown-input-outcome refusal and the turn interrupt (nothing can still run). |
| `src/agent-execution/backends/codex/thread/codex-thread-manager.ts` (285) | Thread manager | `startThread`: when a leftover preparation for the run exists with `owner.cancelled` and no release in progress, retry `releasePreparation(owner.context)`. On failure throw the run cleanup refusal. A live preparation keeps the existing refusal. |
| `tests/unit/runtime-management/codex/client/codex-app-server-client-manager.test.ts` (59) | Tests | Rewrite the "retaining the failed generation" test; add AC-001..AC-005 cases (fake timers). |
| `tests/unit/runtime-management/codex/client/codex-app-server-client.test.ts` (126) or the integration client test | Tests | AC-006: a real child script that ignores SIGTERM, and one that leaves a grandchild holding stdout: `close()` resolves on exit within the bound. |
| `tests/unit/agent-execution/backends/codex/thread/codex-thread-manager-lost-process.test.ts` (new) | Tests | REQ-005: client exits with unknown input outcome → lease released, run restartable; leftover failed cleanup retried at start. New file because the existing test file is 512 lines (FU-002). |

## Applied Patterns (If Any)

- State machine (implicit, in the generation record): starting → live → retired → gone, owned by the manager.

## Target Subsystem / Folder / File Mapping

As above; no new source files.

## Folder Boundary Check

| Folder | Depth | Clear? | Risk | Note |
| --- | --- | --- | --- | --- |
| `runtime-management/codex/client` | Off-spine runtime provider | Yes | Low | Existing |
| `agent-execution/backends/codex/thread` | Backend | Yes | Low | Existing |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Avoided Shape | Why |
| --- | --- | --- | --- |
| Slot vs retiring | `beginAcquire`: `let gen = slots.get(key); if (!gen \|\| gen.retired) { gen = newGeneration(key, predecessorOf(key)); slots.set(key, gen); }` where `predecessorOf` returns the newest not-`gone` generation of that key in `retiring` | Throwing when `gen.closing`; or starting the new process at once without waiting | Keeps "never two live processes" while never blocking for good |
| Predecessor wait | `if (p && !p.gone) { try { await (p.closeAttempt ?? this.closeEntry(p)); } catch { await this.closeEntry(p).catch(() => undefined); } if (!p.gone) { retire(gen); log start-refused; throw refusal; } }` | A permanent flag; or a timer-based "assume dead" | Each attempt re-checks; the proof is the exit |
| Exit proof | `proc.once("exit", …)` sets `hasExited`; `close()` awaits it | Awaiting `close` (stdio) | A grandchild holding stdio must not block |
| Run retry | `const leftover = preparations.get(runId); if (leftover?.cancelled && !leftover.releaseAttempt) await this.releasePreparation(leftover.context)` | Deleting the leftover without cleanup | Cleanup still runs; only its retry moves to the next start |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| Keep the refusal and add a background retry timer | Smaller change | Rejected | A refusal per attempt with an inline retry: no timers, no lingering state |
| Keep the `close` event as a second proof | Caution | Rejected | Exit proof only |

## Derived Layering (If Useful)

N/A.

## Change / Refactor Sequence

1. Client: exit listener, `hasExited`, `processId`, exit-proof close, repeatable close; client tests (AC-006).
2. Manager: slot/retiring split, predecessor wait, retire on close/exit, shutdown over both, logs; rewrite the old test; AC-001..AC-005 tests.
3. Release scope and `startThread` retry; new thread-manager test file (REQ-005).
4. Run the deployed-manager probe against the new build (`probes/manager-lock-probe.mjs <new dist manager>`): every case accepted.

## Key Tradeoffs

- Waiting (≤ ~10 s worst case, ~0.3 s typical) instead of refusing: callers already await `acquire()`.
- A last-resort refusal remains when even a forced kill shows no exit: keeps the safety guarantee; never permanent.

## Risks

- RSK-001 concurrency: start/release/exit/shutdown interleavings. Covered by tests with fake timers and explicit interleavings (release during the predecessor wait, exit during startup, shutdown with retiring generations).
- UNK-001: the exact 2026-12-01 path remains unknown; all known paths are covered and now logged.

## Guidance For Implementation

- Reproduction to start from: `node tickets/in-progress/codex-client-cleanup-lock/probes/manager-lock-probe.mjs <path to built codex-app-server-client-manager.js>` prints `REFUSED` for M1, M2, M3 and M3b on the current code; on the fix every case must print `accepted` (adapt the M2 case: a stale holder never releases, and the next acquire must still be accepted). The real-Codex probe `probes/close-probe.mjs` shows normal close timing.
- `hasExited` must also be true when the process failed to spawn (`error` event without a process).
- In the predecessor wait, do not call `closeEntry` on a predecessor that still has holders and a live process. It cannot be in `retiring` then, because generations retire only at close or exit; assert this rather than handle it.
