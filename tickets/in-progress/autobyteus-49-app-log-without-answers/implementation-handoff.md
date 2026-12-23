# Implementation Handoff

**Paused (2026-12-23). Not ready for code review.** The Solution Designer paused this ticket at the user's request, so
that a change to autobyteus-42 comes first. The design is unchanged; work resumes later.

## Where The Work Stands

- Done: dependencies installed and `prebuild` run in the worktree; upstream documents and engine sources read; the
  Test Impact Plan below.
- Not started: all source and test changes. No check has run.
- A `test:integration:prepare` build was stopped midway. Run it again before any real-worker test.

Still open, in the design's order:

1. Channel: descriptor 3 in the supervisor, client, worker entry and redactor (with the `error` listeners on stdout and
   stderr); remove `writeLine` and `rawStdoutWrite`.
2. Tests: the decisions in the Test Impact Plan.
3. Migration `remove-application-output-logs`, appended to the registry.
4. Documents: `docs/modules/application_engine.md` and `application_storage.md`.
5. Checks, self-review, revision record `IR-001`, handoff to code review.

Resume notes:

- Write the real-worker test first and see it fail on the base: answers are in `worker.stdout.log`.
- AC-007 needs a real host process to kill: a small host script over the built supervisor and client, and a fixture
  backend whose `onStop` writes each step and the worker's exit code to a file.
- `pnpm` is not on PATH; use a `corepack pnpm` wrapper with Node 22.

## Test Impact Plan

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-runtime` | The engine's worker channel, redactor and client change | — |
| `migrations` | A new start-up migration | 9 (migrations run at start) |
| `server-lifecycle` | Named by reach rule 9 | 9 |
| `projects` | Named by reach rule 9 | 9 |
| `remote-collaboration` | Named by reach rule 9 (start-up e2e) | 9 |
| `app-config` | Its tests read the worker logs and assert the redaction marker there | — |
| `others` | Every ticket | — |

Unaffected areas: the groups not picked, gathered under one reason each.

- No web, desktop, mobile or library code changes, and they build none of the changed engine classes: all web-only and
  `autobyteus-ts` groups.
- No runtime, run, tool-list, memory or provider behavior changes, and the registry append only adds a migration that
  looks in `applications/*/logs`: the runtime, run, team, org, collaboration and settings groups.
- Application packaging and pages are untouched; packages run unchanged: `app-catalog`, `app-pages` (its
  `application-reload-repair` e2e is a search hit, below).

Search: every name the change removes or renames, and every owner it changes. A test found is a candidate whatever its group.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `writeLine`, `rawStdoutWrite`, `onStdout`, `stdoutBuffer` (removed or renamed) | `git grep -lE <name> -- '*.test.ts' '*/tests/*' ':!tickets'` | None |
| `ApplicationEngineClient`, `ApplicationWorkerSupervisor`, `WorkerOutputRedactor`, engine file names | `git grep -lE "application-engine-client\|application-worker-supervisor\|application-worker-output-redactor\|json-line-frame-writer\|application-worker-entry\|ApplicationEngineClient\|…"` | 17 files: the three fake-process tests below, real-worker integration tests of `application-backend/`, two unit tests of other callers, `application-framework-boundaries.test.ts`, `application-reload-repair.e2e.test.ts` |
| `worker.stdout.log`, `workerStdoutLogPath` | `git grep -lE "worker\.stdout\|workerStdoutLogPath"` | `application-configuration-worker.integration.test.ts`, `application-configuration.e2e.test.ts` |
| Registry's last entry | `git grep -lE "LabelSavedKeysMigration\|20261220_label_saved_keys"` | `label-saved-keys-migration.test.ts`, `released-run-tree-skip-version-upgrade.test.ts` |

Coverage decisions: the picked groups' tests and the search's hits.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/application-engine/application-engine-client.test.ts` | app-runtime | Needs Update | REQ-001, REQ-005 | The fake process must give the message stream |
| `unit/application-engine/application-worker-output-redactor.test.ts` | app-runtime | Needs Update | REQ-002, REQ-004, AC-005 | Hooks take the message stream; new case for the error listener |
| `integration/application-backend/application-worker-completion-coupling.integration.test.ts` | app-runtime | Needs Update | — | The fake process must give the message stream |
| `integration/application-backend/application-worker-message-channel.integration.test.ts` | app-runtime | Add | AC-001, AC-002, AC-006, AC-007 | Real supervisor and worker: what reaches which log |
| `app-data-migrations/remove-application-output-logs/…` | migrations | Add | AC-003, AC-004 | New migration |
| `application-configuration-worker.integration.test.ts` | app-runtime | Still Valid | AC-005 | The app's own prints of the secret still reach the stdout log, redacted |
| `e2e/applications/app-config/application-configuration.e2e.test.ts` | app-config | Still Valid | AC-005 | Same, through the built Studio server |
| `architecture/others/application-framework-boundaries.test.ts` | others | Still Valid | — | Source assertions on the client, bridge and entry that the change keeps |
| `e2e/runtime/app-pages/application-reload-repair.e2e.test.ts` | app-pages (search hit) | Still Valid | — | Finds worker processes by the entry's name, which stays |
| `unit/app-data-migrations/app-data-migration-registry-order.test.ts` | migrations | Still Valid | — | The new ID is appended with a later date |
| `label-saved-keys-migration.test.ts`, `released-run-tree-skip-version-upgrade.test.ts` | migrations | Still Valid | — | The upgrade test runs the whole registry, now with a migration that finds no application folder |
| All other tests of the picked groups | — | Still Valid | — | They assert nothing about the channel or the registry's end |

- Selected to run: see Checks Run.
