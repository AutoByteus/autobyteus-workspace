# Requirements: keep what applications answer out of AutoByteus's logs (autobyteus-49)

## Document Status

- Status: Approved (SR-001, clarified in SR-003; SR-004: old logs are left alone, decided by the user, 2026-12-23) by the Solution Designer within the Task's direction; the user approved starting ("Yes, go ahead.") and is informed of DEC-001 and DEC-003
- Requested by: Project Task Manager, run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805` (Project Task autobyteus-49)
- Authorities read: `requirements-engineering.md`, `reality-check.md`, `ticket-scope.md`, the Task with its comment (2026-12-23)
- Investigation: [investigation-notes.md](investigation-notes.md)

## Problem And Desired Outcome

AutoByteus writes everything an application's backend answers into `<data>/applications/<app>/logs/worker.stdout.log`.
A document an app shows is copied there in full each time it is opened, stays after the user deletes it in the app, and
the file is never cleared. Outcome: the log keeps the application's own console output and errors, and no longer the
messages between the application and AutoByteus.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A user uses an application; its page asks the backend, or the backend notifies the page or calls AutoByteus | The page gets the answer; no log holds it | A failing request answers its message; its stack is in `worker.stderr.log`, as today | Changed | Supported Normal Scenario; E3, P1 |
| UC-002 | User | An application's developer reads the app's logs to find a fault | The app's console output, its direct writes and its child processes' inherited output are in `worker.stdout.log`; errors in `worker.stderr.log` | AutoByteus ends without stopping the application: its `onStop` still runs to its end, also when it prints | Passing through | Supported Normal Scenario; docs `application_engine.md`, `custom-application-development.md:247` |
| UC-004 | Contract | An application resolves a saved secret and then answers with it or prints it | Page and logs show the marker, not the value | - | Passing through | Governing contract, `application_engine.md` "Worker Output Redaction" |
| UC-005 | User | A user opens a long text with ü, é or 日 in an application, or the app prints progress without a line break and then answers | The answer arrives complete and unchanged | - | Changed | Supported Normal Scenario; both faults reproduced on today's code (P1) |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case |
| --- | --- | --- |
| An application writes to the message pipe itself | Contrived | Nothing offers it to applications; no one has a reason to |

## Scope Guardrail

- **In scope:** UC-001, 002, 004 and 005 on both hosts that run application backends (Studio and the standalone host), which share one engine.
- **Out of scope:** logs written before the update (DEC-004); limiting or rotating the logs; the queue limit for answers (4 MiB); what an application itself prints; a release.
- **Non-goals:** a switch that turns message logging on.
- **Preserved:** redaction of secrets in answers and output (UC-004); errors in `worker.stderr.log` and in the standalone terminal; file names and places of both logs; refusals and limits of the message queue; every application package runs unchanged.
- **Prerequisites:** none.

## Requirements

| ID | Requirement | UC | Rationale | Feasibility |
| --- | --- | --- | --- | --- |
| REQ-001 | No answer, notification, WebSocket frame or request between an application's backend and AutoByteus is written to any log. | 001 | A user's documents must not be copied out of the app's own storage | P1 |
| REQ-002 | `worker.stdout.log` keeps everything the application's process writes to its standard output, and `worker.stderr.log` its errors. Output that can no longer be delivered never stops the application's own shutdown. | 002 | Developers find faults there; packages run unchanged | P1, P3 |
| REQ-004 | Secrets an application resolved stay redacted in answers and in both logs. | 004 | Existing security contract | P1, existing tests |
| REQ-005 | An answer arrives unchanged whatever characters it holds, whatever its length within today's limits, and whatever the application prints. | 005 | Two faults in the same code | P1 |

## Acceptance Criteria

| ID | REQ | UC | Precondition / Trigger | Observable Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| AC-001 | 001 | 001 | A real AutoByteus server and a test app; a marked query answer, a marked notification, a marked WebSocket frame and a marked input of a backend call to AutoByteus | Each arrives; no file under any `logs` folder of the test data folder, `server.log` included, holds a mark | Real run, both hosts |
| AC-002 | 002 | 002 | The same app prints a marked line, a marked line through a child process that inherits its output, and fails a request with a marked error | The two lines are in `worker.stdout.log`, the error's stack in `worker.stderr.log`; on the standalone host the stack is also in the terminal | Real run |
| AC-007 | 002 | 002 | The host process is killed while an app runs whose `onStop` prints several times, with a step after each, on standard output and on the error output | Every step of `onStop` finishes and the worker exits with code 0 | Test through a real worker |
| AC-005 | 004 | 004 | The existing redaction tests | Pass, with their secret in no answer and no log | Existing suites |
| AC-006 | 005 | 005 | An answer of several MB of multi-byte characters; an answer right after output without a line break | Both arrive identical, without delay | Test through a real worker |

## Data Continuity And Acceptable Loss

Nothing stored changes and nothing is deleted. A log written before the update keeps the answers it holds (DEC-004); the user can delete the file.

## Decisions

| ID | Question | Reasoning | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | How are the messages kept out? | The messages get their own channel instead of a filter on the log: a filter fails when output without a line break precedes a message (P1), and would keep the two faults of REQ-005 | Solution Designer | Decided |
| DEC-004 | What happens to logs that already hold answers? (replaces DEC-002, which removed them by a migration) | The user, 2026-12-23: "for migrations I don't think we need any migrations right because […] the past is the past". They stay as they are, and new output is appended to the same file | User | Decided |
| DEC-003 | Does the split-character fault (autobyteus-42 FU-001) go with it? | Yes: same lines, reproduced (P1) | Solution Designer | Decided |

## Traceability

REQ-001: UC-001, AC-001 · REQ-002: UC-002, AC-002, AC-007 · REQ-004: UC-004, AC-005 · REQ-005: UC-005, AC-006
