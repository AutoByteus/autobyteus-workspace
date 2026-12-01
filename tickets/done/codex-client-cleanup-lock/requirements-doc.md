# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002` (SR-002 sharpened the Codex CLI contract row and AC-006 after ARCH-REV-001 AR-004; intended behavior and REQs unchanged, SR-001 approval applies)
- Package identifier: `codex-client-cleanup-lock`
- Request / ticket: Project Task `autobyteus-43` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`): "a failed Codex client cleanup locks a workspace for good ('Codex client generation for '<workspace>' has unresolved cleanup')".
- Requested by: `/project_task_manager` (run `project_task_manager_2f41a1df4e464bf2aa8970327d9d7ad0`), for the user (2026-12-01).
- Requirements owner: Solution Designer
- Date: 2026-12-01
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: the Solution Designer's conversation message of 2026-12-01 announcing SR-001 (`solution-revision-record.md` SR-001).
- Exact approved requirements baseline / solution revision: this document at SR-001.
- Behavior-defining supplements and their approved versions: None.

## Problem And Desired Outcome

- Problem: all Codex runs in one workspace folder share one Codex app-server process (a "generation"), kept in a manager keyed by the folder. While a generation is `closing`, the manager refuses every new run in that folder with "Codex client generation for '<folder>' has unresolved cleanup." Nothing ever re-checks that state. It is entered not only when a close fails but whenever a close is in progress, and whenever the Codex process exits on its own. It is left only when every run holding that generation lets go and its close succeeds. So a close in progress refuses runs for a moment, and a failed close, a hung startup, or a holder that never lets go refuses every Codex run in the folder until the server restarts. Seen on node docker-8001 for `event-networking` (2026-12-01, every message for ~50 minutes), `ryan-job-applications` (2026-11-30 twice; 2026-12-01 06:16) and the hack-day folder (2026-11-20).
- Affected actors or systems: users of Codex-runtime agents (directly, and agents messaging them via `send_message_to`/`delegate_task`); all Codex runs sharing a folder; the operator reading server logs.
- Desired outcome: no earlier generation's closing, close failure, hang or lost process can keep a folder's Codex runs from starting for more than a short bounded time. Where a start must still be refused, the message says what is happening and what to do, and the next attempt tries again. The server log records each such event.
- Observable definition of success: with a forced close failure (a `close()` that rejects) or a hung startup, the next run in the same folder starts. Regression tests cover both, plus the in-flight-close race and the lost-process case.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | SCN-003 | When the last holder releases, the generation closes (real Codex 0.171.0: 38 ms idle, 322 ms during an active turn; the client bound is 2 s SIGTERM→SIGKILL + 5 s). During the close, any new run in the folder is refused ("unresolved cleanup"); a retry after the close succeeds. | A new run during a close waits for that close to end, then starts a new generation. | Closing an idle generation when its last holder leaves. | OBS-003, OBS-004, OBS-006 (M1) |
| BEH-002 | System | SCN-002 | When the Codex process exits on its own (crash, kill, OOM), the generation is marked closing and stays in the folder's slot until every holder releases. A holder whose cleanup fails never releases, so every new run in the folder is refused until the server restarts. Cleanup fails, for example, when a run's last input has no confirmed outcome, or its skills release fails. | Once the generation's process has exited, new runs in the folder start a new generation, whatever the old generation's holders do. | Runs bound to the dead process are told it closed (existing error to those runs). | OBS-006 (M2), OBS-008 |
| BEH-003 | System | SCN-004 | A close that cannot confirm the process ended within its bound rejects ("Codex exact process exit could not be confirmed."). So does a startup still pending 5 s after close ("Codex exact startup remains pending after close."). The generation stays closing forever; nothing retries. The client waits for the `close` event (stdio closed), not `exit`. | The old process is made to end (forced if needed), and its end is confirmed by the process actually exiting. The next run in the folder then starts. If even that cannot be confirmed, the start is refused with an actionable message, and the next attempt tries again. | Never two live app-server processes for one folder at once: a new generation starts only after the previous one's process is confirmed gone. | OBS-005, OBS-006 (M3, M3b) |
| BEH-004 | User | SCN-001 | A run whose cleanup failed after its process died keeps its preparation registered. Resuming that run fails with "Codex thread still owns preparation/cleanup." until the server restarts. | A run whose Codex process has exited can be resumed: its cleanup completes when the process is gone. | Cleanup of a run on a live process keeps its current proof rules: the turn ended, input outcome known. | OBS-008 |
| BEH-005 | Operational | SCN-005 | The server log has no line for an unexpected Codex exit, a failed or forced close, or a refused start. The incidents left no trace in `server.log`. | Each of these is logged with the folder, the app-server pid, the exit code/signal and the cause. | Existing stderr forwarding. | OBS-002 |
| BEH-006 | Contract | — | Other runtimes (Claude, ACP, Antigravity) own a process or session per run. A failed Claude cleanup is retried when that run next starts. None shares a process per folder. | Unchanged. | — | OBS-009 |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| User of a Codex agent | Resume or message the agent | It starts, or says clearly why not and what to do | No server restart needed |
| Agents messaging Codex agents | Deliver work (`send_message_to`, `delegate_task`) | Activation is not refused by a sibling generation's close | — |
| Node operator | Diagnose incidents | Server log shows the Codex lifecycle events | — |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Start or resume a Codex run in a folder whose previous app-server generation is closing, failed to close, hung at startup, or lost its process | SCN-001..SCN-004 |
| UC-002 | Diagnose a Codex app-server lifecycle problem from the server log | SCN-005 |

### Out Of Scope

- Why a Codex app-server process exits on its own (Codex itself, the OS); this ticket makes the server recover from it.
- Changing how Codex runs share one app-server per folder (one shared process stays).
- Other runtimes' process lifecycles (checked only, BEH-006).
- A release (the user's decision).

### Non-Goals

- Recovering a turn that was running in a process that died (it stays failed, as today).

### Preserved Behavior Boundary

- One app-server generation per folder, shared by its Codex runs while alive; it closes when its last holder leaves.
- A new generation's process is started only after the previous generation's process is confirmed gone (BEH-003 preserved column).
- Live-process cleanup proof rules for a run (BEH-004 preserved column).
- Server shutdown closes every generation.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A Codex run starting in a folder while that folder's generation is closing waits for the close to finish (bounded by the close's own bound), then starts on a new generation; it is not refused. | BEH-001 | High | Transient refusals hit agent-to-agent activation | OBS-006 M1 | Task direction; DEC-001 |
| REQ-002 | When a generation's app-server process has exited, the folder's next Codex run starts a new generation even while holders of the old generation remain; old holders' later release affects only their own generation. | BEH-002 | Critical | One stuck holder must not lock the folder | OBS-006 M2 | Task direction |
| REQ-003 | When a generation's close cannot confirm the process ended, or its startup does not settle, the manager ends the process itself: graceful, then forced. It treats the process's exit as the proof. The next run then starts. | BEH-003 | Critical | The Task's "Done when" | OBS-005, OBS-006 M3/M3b | Task direction; DEC-002 |
| REQ-004 | A new generation for a folder is started only after the previous generation's process is confirmed gone. If that cannot be confirmed within a bound, even after a forced kill, the start is refused. The message names the folder and the old process, says the server will retry on the next message, and says to restart the server if it persists. The next start attempt retries; no refusal is permanent. | BEH-003 | High | Keeps the existing safety guarantee; makes the leftover block actionable and temporary | — | Task direction ("actionable error"); DEC-003 |
| REQ-005 | A Codex run whose app-server process has exited can be started again (resumed) without a server restart, even if its cleanup could not prove its last input's outcome. | BEH-004 | High | "can't resume the Computer Use Operator" | OBS-008 | Task direction |
| REQ-006 | The server log records each unexpected app-server exit, failed or forced close, and refused or delayed start, with folder, pid, exit code/signal and cause. | BEH-005 | Medium | The incidents left no evidence | OBS-002 | DEC-004 |
| REQ-007 | The result tells the user why close fails or hangs, why the folder was blocked, how this is now more resilient, what the other runtimes do, and how running nodes recover until a release ships. | BEH-006 | Medium | The user's questions (Task comment) | — | Task comment |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001 / SCN-003 | Scripted client whose close takes ~1 s; the last holder releases; a new lease is begun and acquired during the close | The new acquire resolves with a new client after the old close ended; no "unresolved cleanup" | — | Regression unit test (manager) |
| AC-002 | REQ-002 | BEH-002 / SCN-002 | The generation's client reports process exit while a holder never releases | A new acquire for the folder starts a new client; the stale holder's later release leaves the new generation open | — | Regression unit test |
| AC-003 | REQ-003, REQ-004 | BEH-003 / SCN-004 | Scripted client whose `close()` rejects (exit not confirmed) and whose process exit is confirmed by the forced kill | The next acquire for the folder succeeds; the new client is started only after the old exit was confirmed | — | Regression unit test ("a client.close that throws", Task "Done when") |
| AC-004 | REQ-003, REQ-004 | BEH-003 / SCN-004 | Scripted client whose startup never settles, then the generation is released | The next acquire for the folder succeeds after the hung process is ended | — | Regression unit test ("a startup that hangs", Task "Done when") |
| AC-005 | REQ-004 | BEH-003 / SCN-004 | Scripted client whose process cannot be confirmed gone even after the forced kill | The acquire is refused with a message naming the folder and pid, saying it retries on the next message and to restart the server if it persists; a later acquire tries again (and succeeds once the old process is gone) | — | Regression unit test |
| AC-006 | REQ-003, REQ-004 | BEH-003 | Client stop against real child processes: (a) one that ignores SIGTERM and stdin EOF; (b) one that leaves a grandchild holding stdout; (c) a forwarding parent (the wrapper form) whose child ignores SIGTERM | `close()` resolves only when the whole app-server (the native child included) is gone, and within the bound; the forced step reaches the child in (c) | On Windows the forced step ends the process tree | Client-level tests with small scripts (POSIX); real `codex app-server` close (AC-007) |
| AC-007 | REQ-002, REQ-005 | BEH-002, BEH-004 / SCN-001, SCN-002 | A real server with two Codex runs in one folder, one in an active turn; the app-server process is killed (`kill -9`) | Both runs can be messaged again and work (new generation); no "unresolved cleanup", no "still owns preparation" | — | API/E2E with real Codex on this host |
| AC-008 | REQ-006 | BEH-005 / SCN-005 | AC-002..AC-005, AC-007 | The server log shows the events with folder, pid, code/signal and cause | — | Read the logs of those cases |
| AC-009 | REQ-007 | — | Ticket result | The result answers the user's three questions, the other-runtimes check and the recovery steps | — | Solution Designer result |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator | Goal Or Event | Trigger / Entry Surface | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence | Related REQ / AC |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | User | Resume a Codex agent | Message to an idle/stopped run | Its earlier generation is closing, failed, or lost its process | Activation → lease for the folder → generation start → thread resume | Agent answers | Refusal with actionable message, retry works (REQ-004) | Supported Normal Scenario | Task (event-networking, 2026-12-01) | REQ-002..005 / AC-002..AC-005, AC-007 |
| SCN-002 | System | Codex process | Process exits on its own | Crash, kill, OOM | Runs hold the generation | Runs told the process closed → new messages start a new generation | Runs usable again | — | Supported Explicit Edge Scenario (process failure handled by the existing close handling) | `codex-app-server-client.ts:79-86`, manager `:102-108` | REQ-002, REQ-005 / AC-002, AC-007 |
| SCN-003 | System | Agent or user | Start a run while a sibling run in the folder ends | `send_message_to` / `delegate_task` / user message | Last holder releasing | Close in flight → new start waits → new generation | Starts | — | Supported Normal Scenario | ryan-job-applications 2026-11-30 ("second attempt went through") | REQ-001 / AC-001 |
| SCN-004 | System | Server | Close cannot confirm exit / startup hangs | Release of the last holder | — | Force end → confirm exit → next start | Next run starts | Process cannot be confirmed gone → actionable refusal, retried next time | Supported Explicit Edge Scenario (explicit code paths with bounds) | manager `:71-91`, client `:97-120` | REQ-003, REQ-004 / AC-003..AC-006 |
| SCN-005 | Operational | Operator | Diagnose | Read `server.log` | After an incident | — | Cause visible | — | Supported Normal Scenario | OBS-002 | REQ-006 / AC-008 |

## UI, Interaction, And Experience Requirements

- Applicable: `No` (error text only, REQ-004). All Product design fields: `N/A — not applicable`.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001, REQ-003 | Reliability | A start waiting on a predecessor waits no longer than the predecessor's close bound plus the forced-kill confirmation bound; values are set in design | Per folder | Unit tests with fake timers |
| QR-002 | REQ-004 | Reliability | No state that refuses a folder outlives the attempt that found it; every refusal is re-evaluated on the next attempt | Manager | AC-005 |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No` (in-memory process management only).

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Codex CLI 0.171.0 (`/usr/bin/codex` → `codex.js`, run by the `node` on PATH) | Two launch forms: `process.execve` into the native binary (Node ≥ 22.15 on POSIX; one process), or a wrapper that spawns the native binary with inherited stdio and forwards only SIGINT/SIGTERM/SIGHUP (older Node, and always on Windows). Both exit on stdin EOF. A SIGKILL to the wrapper alone does not reach the native process | OBS-004, OBS-005, OBS-010, OBS-011 | The stop and the exit proof must reach the native app-server in both forms (ARCH-REV-001 AR-004) |
| Node `child_process` | `exit` fires when the process ends; `close` only after its stdio streams close | Node docs | — |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval Applicability |
| --- | --- | --- | --- | --- |
| `evidence/incident-timeline.md` | Incident evidence | REQ-007 | Current | Evidence |
| `probes/manager-lock-probe.mjs`, `evidence/manager-lock-probe.log` | Reproduces M1, M2, M3, M3b on the deployed manager | AC-001..AC-005 | Current | Evidence / starting point for tests |
| `probes/close-probe.mjs`, `evidence/real-codex-close-*.log` | Real Codex close timing | AC-006 | Current | Evidence |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Two app-server processes on one folder at once are unsafe only while the old one may still act on the same threads; once it has exited, a new one is safe | Basis for REQ-002/REQ-004 | Existing design comment ("Failed startup/close never loses its client"); Codex threads persist in rollouts | Accepted |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Refuse or wait when a close is in flight? | M1 transient failures | Refuse (today) vs wait for the close | Wait: a close takes well under a second with real Codex and is bounded; waiting removes the race without risking two processes | Solution Designer | Decided |
| DEC-002 | What proves the old process is gone? | M3: `close` never fires while a grandchild holds stdio | `close` event (today) vs `exit` event / signal-0 check | The process's `exit` (and a forced kill when it does not come); stdio closing is not needed to know the process ended | Solution Designer | Decided |
| DEC-003 | If even a forced kill cannot be confirmed: start anyway or refuse? | Two processes on one folder vs availability | Start anyway (risk) vs refuse with message and retry next time | Refuse, actionable and temporary (every attempt retries). A SIGKILL that does not end a process is practically impossible, so this is a last-resort message, not a normal path | Solution Designer | Decided |
| DEC-004 | Log level for these events | Operator evidence | warn/error | `warn` for recovered events (unexpected exit, forced close, waited start), `error` for a refused start | Solution Designer | Decided |
| DEC-005 | Fix the run-level stuck preparation (REQ-005) here? | Without it, resuming the same run still fails after the folder is freed | Follow-up vs this ticket | This ticket: the Task's user scenario is resuming that run, and the cause is the same lost-process path | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001 | AC-001 | SCN-003 |
| REQ-002 | UC-001 | BEH-002 | AC-002, AC-007 | SCN-002 |
| REQ-003 | UC-001 | BEH-003 | AC-003, AC-004, AC-006 | SCN-004 |
| REQ-004 | UC-001 | BEH-003 | AC-003..AC-005 | SCN-004 |
| REQ-005 | UC-001 | BEH-004 | AC-007 | SCN-001 |
| REQ-006 | UC-002 | BEH-005 | AC-008 | SCN-005 |
| REQ-007 | UC-002 | BEH-006 | AC-009 | — |

## Architecture Phase Input

- Approved scenarios: SCN-001..SCN-005.
- Constraints: one shared generation per folder; predecessor confirmed gone before successor starts; live-process cleanup proof unchanged; existing callers use `beginAcquire` (synchronous) then `acquire()` (async).
- Deferred to design: where the wait lives (`acquire()`), bounds, proof via `exit`, how old holders keep their own generation, the run-level fix, log owner.
- Facts to verify in design: every `beginAcquire` caller tolerates a delayed `acquire()`; `holdClient` (home folder) semantics; server shutdown path.
- Risks: concurrency in the manager (several starts and releases interleaving).

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes`
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None
