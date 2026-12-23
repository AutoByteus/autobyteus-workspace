# Design Spec: application messages get their own pipe (autobyteus-49)

## Solution And Approval Basis

- Revision: SR-004 (SR-003 without the migration). Status: Ready. Requirements: SR-004; the Solution Designer approved them within the Task's direction, and the user decided DEC-004. User approval of the design: Not required.
- Investigation: [investigation-notes.md](investigation-notes.md) (E1–E8, P1–P5)
- Authorities read (2026-12-23): `design-principles.md`, root `DESIGN.md`, `docs/design/data_migration_guideline.md`, `autobyteus-server-ts/AGENTS.md`. Conflicts: none.

## Task Size And Architectural Risk

- Size: **Medium**. Six files of one subsystem, their tests and two documents.
- Risk: **Low** (High until SR-003, because of the deletion of files in users' data, which is gone). What is left is internal to one release, ran as a prototype on the real engine source with the same limits (P1, P3), and passed architecture review unchanged (ARCH-REV-002).
- Escalation: any need to change the package format, the SDKs or the message shapes.

## Intended Change

The worker writes its messages to a fourth pipe instead of its standard output. The log keeps receiving the standard output, which is then only the application's own.

## Change Scope

- In scope: UC-001, 002, 004, 005; `src/application-engine/`, its tests, `docs/modules/application_engine.md` and `application_storage.md`.
- Left alone: logs written before the update; stdin (messages to the worker, not logged); message shapes; the queue limits; `worker.stderr.log` and its echo; log names and places; SDKs, devkit and packages.
- Derived consumers of the log: none (E4). Follow-ups: None.

## Use Cases And Production Paths

| UC | Status | Today | Target | Spine |
| --- | --- | --- | --- | --- |
| 001 | Changed | Handler -> `writeFrame` -> stdout -> client **and** log | Handler -> `writeFrame` -> message pipe -> client | DS-001 |
| 002 | Passing | Output -> patched stdout/stderr -> supervisor -> logs | Same | DS-002 |
| 004 | Passing | `writeFrame` redacts members; patched `write` redacts text | Same rules, two separate streams | DS-001, DS-002 |
| 005 | Changed | Chunks decoded one by one; a message can be glued to output | Streaming decoder; messages never share a line with output | DS-001 |

## Task Design Health Assessment

- Posture: bug fix. Issue found: yes, `Boundary Or Ownership Issue`: one stream carries two subjects, the protocol and the application's output, so the log cannot take one without the other. Refactor now: yes, it is the fix.
- Triggers: *Data contract* (process protocol: below). *Hidden dependency*, *empty indirection*: no; the stream is passed to the redactor by the worker entry.
- Deviations: none.
- Rejected: filtering messages out of the log on the host's side. Output without a line break followed by an answer makes one mixed line, which would be logged with the answer (P1), and both faults of REQ-005 stay. Node's `ipc` channel: would replace the message format, limits and redaction path for no gain.

## Data Contract

| Boundary | What | Written By | Read By |
| --- | --- | --- | --- |
| Worker stdin (0) | messages to the worker, JSON lines; unchanged | `ApplicationEngineClient` | worker entry |
| Worker stdout (1) | the application's own output, any text | application | supervisor -> `worker.stdout.log` |
| Worker stderr (2) | errors; unchanged | application, worker entry, crash handler | supervisor -> `worker.stderr.log`, echo |
| **Worker message pipe (3)** | messages from the worker, JSON lines as today, nothing else | `WorkerOutputRedactor.writeFrame` only | `ApplicationEngineClient` only; never a log |

The descriptor number has one owner: a constant in `runtime/protocol.ts`, for example `APPLICATION_ENGINE_WORKER_FRAME_FD = 3`, imported by the supervisor, the client and the worker entry. Message shapes do not change. Validated by P1 with a request, notification, error, stop and load.

Shown to the user: the result message of 2026-12-23.

## Persisted Data Decision

**Not Affected.** The log keeps its name and place, and nothing reads it. No migration (DEC-004, the user): old logs stay as they are.

## Spines

| ID | Scope | UC | Attached At | Chain | Owner |
| --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | 001, 004, 005 | - | Page -> gateway -> engine controller -> `ApplicationEngineClient` -> stdin -> worker entry -> `ApplicationBackendHost` handler -> `writeFrame` (redacts, queues) -> message pipe -> `ApplicationEngineClient` (decodes, splits, resolves) -> page | `ApplicationEngineClient` for the exchange |
| DS-002 | Return/Event | 002, 004 | DS-001 at `ApplicationBackendHost` | App output -> redacting `write` -> stdout / stderr -> supervisor -> log files (stderr also to the echo) | `ApplicationWorkerSupervisor` |

## Ownership Map (deltas)

- **`ApplicationWorkerSupervisor`** Now: spawns with three pipes, logs stdout and stderr. After: spawns with four; the logging lines stay as they are. Does not own: the message pipe's content.
- **`ApplicationEngineClient`** Now: reads messages from stdout. After: reads them from the message pipe with a streaming UTF-8 decoder (`setEncoding("utf8")`); no longer touches stdout. The supervisor's pipe to the log keeps stdout flowing.
- **`WorkerOutputRedactor`** Now: stdout is both the message stream (unpatched write) and a patched output stream. After: gets the message stream as its own hook, gives it to `JsonLineFrameWriter`, and patches stdout and stderr alike. In the same `patch` step it puts an `error` listener on each of the two streams that ignores the error: output nobody can receive any more is dropped and must not end the worker. Until now the frame writer's listener did this for stdout as a side effect, and nothing did it for stderr (P3). Failures of the message stream stay with the frame writer. The rules of what is redacted do not change.
- **Worker entry** creates the message stream on the descriptor (write-only `net.Socket`) and passes it in.

Overlap check, one pass: the log paths stay with the storage layout; the descriptor has one owner; redaction has one owner. Settled.

Dependencies: no new edge between modules.

## File Mapping

| File (`autobyteus-server-ts/`) | Change |
| --- | --- |
| `src/application-engine/runtime/protocol.ts` | Modify: the descriptor constant |
| `src/application-engine/runtime/application-worker-supervisor.ts` | Modify: fourth `stdio` entry; types follow (`ChildProcessWithoutNullStreams` still fits, the pipe is `stdio[3]`) |
| `src/application-engine/runtime/application-engine-client.ts` | Modify: read the message pipe; rename the stdout-named members (`onStdout`, `stdoutBuffer`) |
| `src/application-engine/runtime/json-line-frame-writer.ts` | Modify: remove the `writeLine` parameter, which only the redactor used |
| `src/application-engine/worker/application-worker-output-redactor.ts` | Modify: message stream hook; `error` listener in `patch`; class comment |
| `src/application-engine/worker/application-worker-entry.ts` | Modify: create and pass the stream; comment |
| `docs/modules/application_engine.md` | Modify: the redaction section (stdout is no longer "protocol and log"), the logs under Operational Artifacts, the stdin remark at `context.configuration` |
| `docs/modules/application_storage.md` | Modify: what `worker.stdout.log` holds |
| Tests: `tests/unit/application-engine/application-engine-client.test.ts`, `application-worker-output-redactor.test.ts`, `tests/integration/application-backend/application-worker-completion-coupling.integration.test.ts` | Modify: their fake processes and hooks give the message stream |
| Test: a real worker for AC-001, AC-002, AC-006, AC-007 in `tests/integration/application-backend/` | Add, or extend an existing file there |

## Removal

- The `writeLine` parameter and the redactor's `rawStdoutWrite`: replaced by the separate stream.
- The client's reading of stdout: replaced by the pipe. No fallback to stdout.
- The frame writer's `error` listener on stdout: replaced by the redactor's.

## Design Walk

- UC-001: each message kind goes through `writeFrame` (E2), so none can reach stdout. A closed message pipe fails the writer as a closed stdout does today (`error` handler of `JsonLineFrameWriter`).
- UC-002: console, direct writes and inherited output still arrive on 1 and 2. Stop: the output printed in `onStop` is logged (P1). AutoByteus killed: stdin closes, `onStop` runs, what it prints is dropped, it finishes and the worker exits with 0 (P3).
- UC-004: both redaction paths keep their input.
- UC-005: the decoder keeps a split character until the rest arrives; output cannot join a message (P1).
- Worker exit: `close` waits for all pipes, so the last messages are read before the exit is reported, as today.

## Guidance For Implementation

- Order: channel, tests, documents.
- Attach the client before any message can arrive, as today (same tick as `start`).
- Test with one marked value per message kind and search every file under the test data folder's `logs`.
- Use invented data; this repository is public.
