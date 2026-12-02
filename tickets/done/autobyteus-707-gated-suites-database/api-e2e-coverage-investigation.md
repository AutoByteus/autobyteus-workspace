# API/E2E Coverage Investigation — autobyteus-707

- Ticket: autobyteus-707 (gated suites read the database the server really opens). Branch `codex/autobyteus-707-gated-suites-database`, code **2bfc876973**, docs 26a0871202, base f63dbee98d. **Small / Low, direct route** (IR-001, self-review). Revision `API-REV-001`.
- Guidelines: root `TESTING.md` (gates, reuse of recorded results), `autobyteus-server-ts/AGENTS.md`; the skill's `reusing-test-results.md`.

## The change and what reaches it

- Production: `AppConfig.getSqlitePath` now calls `serverDatabasePath(dataDir, appEnv)` (`src/config/server-database-location.ts`). Before: `path.resolve(getDbDir(), name)` with `getDbDir() = path.join(dataDir, "db")`; now `path.resolve(dataDir, "db", name)`, the same file for every `dataDir` (absolute after `path.resolve` at construction; a custom data dir resolves the same way in both). `getDbDir()` still creates the folder. Pinned by the new unit test (5 `APP_ENV` cases).
- Tests: 29 files under `autobyteus-server-ts/tests` (21 use the helper; the four vault suites get `useMigratedTestDatabase`; one comment).

## Each changed file against a recorded run (implementation, env -i, evidence `evidence/implementation/`)

| Changed files | Recorded run | Decision |
| --- | --- | --- |
| `tests/unit/config/server-database-location.test.ts`, 13 app-data-migrations startup files, message-sender ×2, org-container-package, server-settings-graphql | IMP-07 `changed-e2e.log`: `Tests 1 failed \| 166 passed \| 3 skipped`, the 1 being node-locality in an intermediate state (its own `DATABASE_URL` removed: P1012), restored before the commit | Reused |
| project-mutation-node-locality | IMP-07 rerun on the committed content, `node-locality-rerun.log`: 1/1 | Reused |
| the four vault suites (two MCP, agy-skill-definition-changes, github-credential-proxy) | IMP-04 red on the base / green before 623; IMP-05 `vault-suites-fixed.log`: `3 passed \| 1 skipped (4)`, `5 passed \| 25 skipped`; the GitHub token cases are FU-707-02 (GitHub refuses the test token: 401), environment | Reused |
| context-file-startup-recovery, context-file-storage-runtime, the context-file fixture | IMP-03: startup-recovery 4/4 now, red on the base; storage-runtime's two failures also on pre-623 `b624aea78f` (FU-707-01, urgent) | Reused |
| `tests/setup/prisma-test-config.ts` | every run above goes through it | Reused |
| 7 built-server gates outside 219's run; scripted DeepSeek | IMP-08 `built-server-gated.log` 40 passed / 7 skipped; IMP-09 `dsh-scripted.log` 6/6 | Reused |
| typecheck | IMP-01: production errors 0, test-file errors at baseline 969/298 | Reused |
| `agent-org-units-conversion-cost` (gated, 1.6 GB) and `codex-native-multi-agent-disabled` (live Codex) | not run | **Not needed**: each replaces `path.join(root, "db", "test.db")` by `serverDatabasePath(root, "test")`, the identical path for their absolute `root` (`realpathSync(mkdtemp(…))`, `mkdtemp(os.tmpdir())`); the import is the one 20 other files ran; IMP-01 compiled them |
| `token-meter-tps-live` | — | **Not needed**: a comment-only change (its key-import instructions) |

## Decision

- No new execution: every changed behavior has a recorded run on the committed content (or a mechanically identical path), with readable evidence. Broader validation: Not Required (no runtime, UI, desktop or Docker behavior changes; production paths identical by construction and pinned by a unit test).
