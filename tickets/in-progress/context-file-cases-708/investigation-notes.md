# Investigation Notes

## Meta

- Package: `context-file-cases-708`. Task autobyteus-708: autobyteus-707's urgent FU-707-01 (two cases of `tests/e2e/runtime/context-file-storage-runtime.e2e.test.ts`, gate `RUN_CONTEXT_FILE_PROCESS_E2E=1`), and FU-707-03 (dead `.env` lines in the token-usage E2E).
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-file-cases-708`, branch `codex/context-file-cases-708`, base `origin/personal` @ `b8dc529f70`. autobyteus-707's fix is included.

## Case 2: what "rejects" means (read)

- The failing line is `test.ts:204`, `await expect(f.start({ interruptAfterTraceCommit: true })).rejects.toThrow("SIGKILL")`.
- `start({ interruptAfterTraceCommit })` (`tests/e2e/helpers/context-file-process-fixture.ts:104–125`) launches the server through a wrapper. The wrapper patches the migrations' **frozen** writer (`dist/app-data-migrations/frozen/server/run-history/store/atomic-run-package-file-commit-writer.js`, `AtomicRunPackageFileCommitWriter.prototype.writeSerializedText`) to **SIGKILL the process** right after it commits a run's `raw_traces_active.jsonl` as a `context-record`.
- So the expected rejection is **the test's own injected crash** during migration `20260926_team_context_file_execution_locators_v1`, not the product refusing a resume. The case then checks that the restart **resumes safely**: the converted trace is kept, a later current write is not overwritten, the still-old file is converted, and no backup is left.
- **The PM's reading ("a resume that should be refused is accepted") does not fit the code.** "Resolves" means the kill never fired, so in this run the migration did **not** commit that trace file through the patched writer. Two explanations to tell apart:
  - **(A) Product:** the migration no longer converts this old locator shape (`/members/%2Fworker/`) in a Team member's trace. For example, since autobyteus-461 a member's run lives in its own folder, so the migration may not find this file, or may skip it. Old runs' file references would then stay unconverted, and their files would not be served.
  - **(B) Test:** the migration does convert it, but through another module instance or path than the patched frozen writer, so the crash is never injected and only the resume half goes untested.
- **The resume rule the case states** (data safety around retained context files): an interrupted locator migration resumes without a journal, converts what is still old, never overwrites a later current write, and leaves no backup behind. Whether the product enforces it today is answered by (A) or (B), with the case run.

## Case 1 (read)

- `test.ts:~141`: `tree.rootTeam.taskExecutions` is undefined. Task executions left the Team tree with autobyteus-461 (Tasks own delegated runs), so the case's setup or assertion reads a removed field.
- The question is whether what the case proves (a copied, retained duplicate-address package converts and serves its files) still holds with the current model, where the retained task is a run of its own. The case already expects that (`movedOtherDir` under `memory/agents/retained-task/`).

## FU-707-03

- `tests/e2e/token-usage/token-usage-ledger-provider-semantics.e2e.test.ts:~121–122` writes `DB_TYPE` / `DATABASE_URL` into the test's `.env`. Since autobyteus-623 they are not inputs, so remove them. Where a database path is needed, use `serverDatabasePath` (`src/config/server-database-location.ts`); a literal `production.db` in a test is a bug.
