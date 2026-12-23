# Design Spec: application messages get their own pipe (autobyteus-49)

## Solution And Approval Basis

- Revision: SR-003 (answers ARCH-REV-001). Status: Ready. Requirements: SR-001 as clarified in SR-003, approved by the Solution Designer within the Task's direction. User approval of the design: Not required.
- Investigation: [investigation-notes.md](investigation-notes.md) (E1–E8, P1–P5)
- Authorities read (2026-12-23): `design-principles.md`, root `DESIGN.md`, `docs/design/data_migration_guideline.md`, `autobyteus-server-ts/AGENTS.md`. Conflicts: none.

## Task Size And Architectural Risk

- Size: **Medium**. Six files of one subsystem, one small migration, tests and two documents.
- Risk: **High**. The message channel between AutoByteus and every application's backend moves, and a migration deletes a file in users' data without a backup. The migration guideline (section 2, item 10) asks for an independent review. Bounds: both ends of the channel are one release; the design ran as a prototype on the real engine source with the same limits (P1).
- Escalation: any need to change the package format, the SDKs or the message shapes.

## Intended Change

The worker writes its messages to a fourth pipe instead of its standard output. The log keeps receiving the standard output, which is then only the application's own. A one-time migration removes the logs written before, which it recognises by a message in them.

## Change Scope

- In scope: UC-001 to UC-005; `src/application-engine/`, one migration, their tests, `docs/modules/application_engine.md` and `application_storage.md`.
- Left alone: stdin (messages to the worker, not logged); message shapes; the queue limits; `worker.stderr.log` and its echo; log names and places; SDKs, devkit and packages.
- Derived consumers of the log: none (E4). Follow-ups: None.

## Use Cases And Production Paths

| UC | Status | Today | Target | Spine |
| --- | --- | --- | --- | --- |
| 001 | Changed | Handler -> `writeFrame` -> stdout -> client **and** log | Handler -> `writeFrame` -> message pipe -> client | DS-001 |
| 002 | Passing | Output -> patched stdout/stderr -> supervisor -> logs | Same | DS-002 |
| 003 | New | - | Start -> migration runner -> removal | DS-003 |
| 004 | Passing | `writeFrame` redacts members; patched `write` redacts text | Same rules, two separate streams | DS-001, DS-002 |
| 005 | Changed | Chunks decoded one by one; a message can be glued to output | Streaming decoder; messages never share a line with output | DS-001 |

## Task Design Health Assessment

- Posture: bug fix. Issue found: yes, `Boundary Or Ownership Issue`: one stream carries two subjects, the protocol and the application's output, so the log cannot take one without the other. Refactor now: yes, it is the fix.
- Triggers: *Data contract* (process protocol: below); *Persisted-data transition* (old logs: below). *Hidden dependency*, *empty indirection*: no; the stream is passed to the redactor by the worker entry.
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

- Subject: `<data>/applications/<folder>/logs/worker.stdout.log`, one per application ever opened; text of any size, app output mixed with messages.
- Decision: **Discard**, through a registered migration. New code never reads the file, but the privacy need (REQ-003) requires its removal, and old-data knowledge belongs in a migration.

Guideline checklist: (1) needed for privacy only. (2) Nothing depends on it; a failure leaves the app usable. (3) Shape inventory: one, a regular text file at that path, in a short or a long folder name (E7); folders without the file. (4) Holds a message: removed. Holds none: kept, counted as skipped. Absent: not counted. Cannot be read or removed: failed. (5) One `unlink` per file; no backup, since a copy would keep the data. New code writes the same path, so the migration tells an old log from a new one by its content: a file is old when it contains `{"jsonrpc":"2.0"` anywhere, not only at a line start (P4). A retry therefore keeps the logs written since. The failed file may by then hold new lines too; they go with it. (6) Appended last to the registry with a date later than the last entry. Predecessors: classified (P5): `20261204_application_short_folders` renames application folders and never writes a log; this migration lists the folders by directory, so either order works: none. `20260803_custom_provider_readable_identity` opens only `db/platform.sqlite`: none. All others work outside `applications/`: none. No follow-up migration is needed; the registry comment states this. (7) One directory listing, one read and one `unlink` per application. The read streams the file and stops at the first message, which an old log has near its start; only a log without messages is read to its end. (8) None. (9) AC-003, AC-004. (10) Consulted `remove-old-model-routing-logs` and `remove-external-messaging-data`; the architecture review is the independent review.

Rolling back is possible: an older build appends to the log again. What it writes then stays after a second update, because the migration has already succeeded; the release notes mention it.

## Spines

| ID | Scope | UC | Attached At | Chain | Owner |
| --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | 001, 004, 005 | - | Page -> gateway -> engine controller -> `ApplicationEngineClient` -> stdin -> worker entry -> `ApplicationBackendHost` handler -> `writeFrame` (redacts, queues) -> message pipe -> `ApplicationEngineClient` (decodes, splits, resolves) -> page | `ApplicationEngineClient` for the exchange |
| DS-002 | Return/Event | 002, 004 | DS-001 at `ApplicationBackendHost` | App output -> redacting `write` -> stdout / stderr -> supervisor -> log files (stderr also to the echo) | `ApplicationWorkerSupervisor` |
| DS-003 | Primary | 003 | - | Host start -> migration runner -> removal migration -> migration record -> applications start | the migration |

## Ownership Map (deltas)

- **`ApplicationWorkerSupervisor`** Now: spawns with three pipes, logs stdout and stderr. After: spawns with four; the logging lines stay as they are. Does not own: the message pipe's content.
- **`ApplicationEngineClient`** Now: reads messages from stdout. After: reads them from the message pipe with a streaming UTF-8 decoder (`setEncoding("utf8")`); no longer touches stdout. The supervisor's pipe to the log keeps stdout flowing.
- **`WorkerOutputRedactor`** Now: stdout is both the message stream (unpatched write) and a patched output stream. After: gets the message stream as its own hook, gives it to `JsonLineFrameWriter`, and patches stdout and stderr alike. In the same `patch` step it puts an `error` listener on each of the two streams that ignores the error: output nobody can receive any more is dropped and must not end the worker. Until now the frame writer's listener did this for stdout as a side effect, and nothing did it for stderr (P3). Failures of the message stream stay with the frame writer. The rules of what is redacted do not change.
- **Worker entry** creates the message stream on the descriptor (write-only `net.Socket`) and passes it in.
- **`RemoveApplicationOutputLogsMigration`** (planned): removes `worker.stdout.log` in each folder under `applications/` when it holds a message; regular files only. It owns the frozen knowledge of the old content (the literal above).

Overlap check, one pass: the log paths stay with the storage layout (the migration keeps its own frozen literal, as the guideline requires); the descriptor has one owner; redaction has one owner. Settled.

Dependencies: no new edge between modules. The migration imports only `domain/`; the registry wires it.

## File Mapping

| File (`autobyteus-server-ts/`) | Change |
| --- | --- |
| `src/application-engine/runtime/protocol.ts` | Modify: the descriptor constant |
| `src/application-engine/runtime/application-worker-supervisor.ts` | Modify: fourth `stdio` entry; types follow (`ChildProcessWithoutNullStreams` still fits, the pipe is `stdio[3]`) |
| `src/application-engine/runtime/application-engine-client.ts` | Modify: read the message pipe; rename the stdout-named members (`onStdout`, `stdoutBuffer`) |
| `src/application-engine/runtime/json-line-frame-writer.ts` | Modify: remove the `writeLine` parameter, which only the redactor used |
| `src/application-engine/worker/application-worker-output-redactor.ts` | Modify: message stream hook; `error` listener in `patch`; class comment |
| `src/application-engine/worker/application-worker-entry.ts` | Modify: create and pass the stream; comment |
| `src/app-data-migrations/migrations/remove-application-output-logs/remove-application-output-logs-migration.ts` | Add; ID dated at implementation, `requiredOnStartup`, `STARTUP_ONLY` |
| `src/app-data-migrations/app-data-migration-registry.ts` | Modify: append last |
| `docs/modules/application_engine.md` | Modify: the redaction section (stdout is no longer "protocol and log"), the logs under Operational Artifacts, the stdin remark at `context.configuration` |
| `docs/modules/application_storage.md` | Modify: what `worker.stdout.log` holds |
| Tests: `tests/unit/application-engine/application-engine-client.test.ts`, `application-worker-output-redactor.test.ts`, `tests/integration/application-backend/application-worker-completion-coupling.integration.test.ts` | Modify: their fake processes and hooks give the message stream |
| Test: a real worker for AC-001, AC-002, AC-006, AC-007 in `tests/integration/application-backend/` | Add, or extend an existing file there |
| Test: `tests/app-data-migrations/remove-application-output-logs/` | Add; tests that list the registry's last entries follow |

## Removal

- The `writeLine` parameter and the redactor's `rawStdoutWrite`: replaced by the separate stream.
- The client's reading of stdout: replaced by the pipe. No fallback to stdout.
- The frame writer's `error` listener on stdout: replaced by the redactor's.

## Design Walk

- UC-001: each message kind goes through `writeFrame` (E2), so none can reach stdout. A closed message pipe fails the writer as a closed stdout does today (`error` handler of `JsonLineFrameWriter`).
- UC-002: console, direct writes and inherited output still arrive on 1 and 2. Stop: the output printed in `onStop` is logged (P1). AutoByteus killed: stdin closes, `onStop` runs, what it prints is dropped, it finishes and the worker exits with 0 (P3).
- UC-003: removal runs before any worker starts, on both hosts (E6). A failed removal is recorded, startup continues, applications write new logs; the next start lists every folder again, finds a message only in the file that is left, and keeps the new logs.
- UC-004: both redaction paths keep their input.
- UC-005: the decoder keeps a split character until the rest arrives; output cannot join a message (P1).
- Worker exit: `close` waits for all pipes, so the last messages are read before the exit is reported, as today.

## Guidance For Implementation

- Order: channel, tests, migration, documents.
- Attach the client before any message can arrive, as today (same tick as `start`).
- Test with one marked value per message kind and search every file under the test data folder's `logs`.
- The search for a message must also find it across two read chunks.
- The migration test for AC-004 gives another application new output between the two runs.
- Use invented data; this repository is public.
