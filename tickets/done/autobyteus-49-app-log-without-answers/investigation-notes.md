# Investigation Notes: autobyteus-49

- Workspace: branch `codex/autobyteus-49-app-log-without-answers` from `origin/personal` 0b243f0d3e; finalization target `origin/personal`, held until the Project Task Manager clears it.
- Paths are under `autobyteus-server-ts/` unless noted. No user data or running system was read.

## Evidence

| ID | Source | Observation |
| --- | --- | --- |
| E1 | `src/application-engine/runtime/application-worker-supervisor.ts` `start` | The worker is spawned with three pipes. Its whole stdout is piped to `worker.stdout.log`, stderr to `worker.stderr.log` (and to the standalone host's stderr); both append and are never rotated. |
| E2 | `src/application-engine/worker/application-worker-output-redactor.ts`, `application-worker-entry.ts` | Messages (answers, errors, notifications, bridge requests) are JSON lines written to the same stdout through its unpatched `write`; the app's output goes through the patched `write` with the text redaction. Every message goes through the one `writeFrame`. |
| E3 | `src/application-engine/runtime/application-engine-client.ts` `attach`, `onStdout`, `handleLine` | The host reads the same stdout, decodes each chunk on its own (`chunk.toString("utf-8")`), splits lines and ignores what is not a message. Messages to the worker go through stdin and are in no log. |
| E4 | `git grep` for the log paths and names over `src`, `autobyteus-web`, the devkit and `autobyteus-ts` | Only the launcher and supervisor use the log paths; nothing reads the logs. `context` gives the app `logsPath`, the folder. |
| E5 | `git grep` for `logger.`/`console.` in the engine, gateway and application routes | No other log writes an answer. To be confirmed by AC-001's real run. |
| E6 | `src/app-data-migrations/migrations/remove-old-model-routing-logs/`, `remove-external-messaging-data/`; `docs/design/data_migration_guideline.md` | Retired logs are deleted by a registered start-up migration that runs once, without a backup, reports `FAILED` and retries when a file cannot be removed, and never blocks starting. Both hosts run the migrations before any application starts (`server-runtime.ts`, `standalone-application-host/start-standalone-application-host.ts`). |
| E7 | `src/application-storage/utils/application-storage-paths.ts` | An application's log is `<data>/applications/<folderName>/logs/worker.stdout.log`, for short and older long folder names. `applications/_global` has no `logs`. |
| E8 | `tests/integration/application-backend/application-configuration-worker.integration.test.ts:284`, `tests/e2e/applications/app-config/application-configuration.e2e.test.ts:495` | Both expect the redaction marker in the stdout log. The fixtures also print it, so the expectation should hold; to be run. |

## Probes

**P1, 2026-12-23. Prototype of the design on the real engine source** (supervisor, client and worker entry bundled from 0b243f0d3e, once unchanged and once with the change; Node 22.23.2, Linux; a test app with marked answers). The prototype was removed afterwards.

| Check | Today | With a separate message pipe |
| --- | --- | --- |
| Marked answers and notification in the log | all | none |
| Log size after the run (four 3.4 MB answers included) | 6.8 million characters | 128 |
| App's console lines, a child process's inherited output, error stack | logged | logged |
| Answer right after `process.stdout.write("progress...")` without a line break | **never arrives** | arrives |
| Four 3.4 MB answers of "é" | **2 of 4 damaged** | none damaged |
| Refused by the 4 MiB queue limit: 4 × 3.4 MB / 8 × 0.5 / 20 × 0.5 / 40 × 0.1 / 600 small | 2 / 0 / 11 / 0 / 0 (every repeat) | the same |
| Stop: last answer arrives, process ends | yes | yes |
| A child process the app starts can reach the pipe | - | no (`EINVAL`) |

**P2.** A pipe on descriptor 3 opened with `net.Socket` buffers, signals back-pressure and behaves at `process.exit` as `process.stdout` does on a pipe.

**P3, 2026-12-23, after ARCH-REV-001.** Real worker source at 0b243f0d3e: unchanged, with the pipe only, and with the pipe plus one `error` listener on each patched stream. The host is killed with SIGKILL; the test app's `onStop` prints three times with a step after each. Removed afterwards.

| `onStop` prints with | Today | Pipe only | Pipe and listeners |
| --- | --- | --- | --- |
| `console.log` | finishes, exit 0 | cut off after step 1, exit 1 | finishes, exit 0 |
| `process.stdout.write` | finishes, exit 0 | cut off before step 1, exit 1 | finishes, exit 0 |
| `console.error` | **cut off after step 1, exit 1** | the same | finishes, exit 0 |
| `process.stderr.write` | **cut off before step 1, exit 1** | the same | finishes, exit 0 |

**P4, 2026-12-23. How an old log is recognised.** Every message any version wrote starts with `{"jsonrpc":"2.0"`: read in each commit of `application-worker-entry.ts` and `application-worker-host-bridge-client.ts` since the first (48a66844f9, 2026-04-15), and seen in the unchanged engine's log in P3 (8 times). The changed engine's log holds none. A worker that answered at all has at least one, the answer to loading the app.

**P5, 2026-12-23. Earlier migrations that touch `applications/`** (`git grep` over all migration folders; the reviewer checked all 48 folders and `frozen/`): `20261204_application_short_folders` renames folders and creates `workspace/`; `20260803_custom_provider_readable_identity` opens only `db/platform.sqlite` in each folder. Neither writes, reads or copies a log.

## Unknowns

- Not run: the engine started from an installed desktop app (Electron in Node mode). The pipe is an ordinary Node `stdio` entry, so no difference is expected; validation should run it once if an installed or packaged engine is available.

## Supplements

None.
