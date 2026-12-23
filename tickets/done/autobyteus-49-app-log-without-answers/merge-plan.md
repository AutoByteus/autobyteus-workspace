# Merge Plan: autobyteus-49 into `origin/personal`

For the Project Task Manager, whose clearance the ticket requires before the merge. Nothing is pushed.

## What would merge

`codex/autobyteus-49-app-log-without-answers`, `--no-ff` into `origin/personal`. The base `8a5a843427` is already merged into the branch (`d973312b31`, no conflict). The exact commit hash is in the message that carries this plan.

## Files outside `tickets/`

All under `autobyteus-server-ts/`:

| File | Change |
| --- | --- |
| `src/application-engine/runtime/protocol.ts` | The message pipe's descriptor (3); an unused type removed |
| `src/application-engine/runtime/application-worker-supervisor.ts` | Spawns the worker with four pipes; unused members removed |
| `src/application-engine/runtime/application-engine-client.ts` | Reads messages from the new pipe |
| `src/application-engine/runtime/json-line-frame-writer.ts` | Unused parameter removed |
| `src/application-engine/worker/application-worker-entry.ts` | Opens the message stream |
| `src/application-engine/worker/application-worker-output-redactor.ts` | Writes messages to it; `error` listeners on stdout and stderr |
| `docs/modules/application_engine.md`, `docs/modules/application_storage.md` | What each pipe and log holds |
| `tests/...` (6 files) | One new real-worker test with its two fixtures; three tests follow the new channel |

## User-visible text (release-note lines)

See `release-notes.md`: applications' answers are no longer copied into their log files; multi-byte and unterminated-output faults fixed. Old logs keep what they hold.

## Constraint checks

| Constraint | Result |
| --- | --- |
| No release | None: no version, tag or release commit |
| Public repository: no private content | No private application, team or personal data in the ticket files or source changes; test data is invented; Secret Gate passes |
| User's running system and logs untouched | Delivery ran static gates only |
| Migration | None (DEC-004) |
| Package format, SDKs, message shapes | Unchanged |

## Risks to weigh

Every application backend now depends on a fourth pipe. Proven on Linux with Node 22 and with the desktop's Electron Node. Not run: macOS, native Windows, the packaged desktop app (the Windows desktop runs its server in Linux). FU-003: a developer's natively run Windows server might lose messages sent just before a worker exits (reasoned, not observed).

## After clearance

Merge and push, update the main checkout by fast-forward, record the receipt, remove the ticket worktree and local branch, then return Delivery Completed to the Solution Designer.
