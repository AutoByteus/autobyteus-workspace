# Requirements Document

## Document Status

- Status: `Approved`.
- Current solution revision ID: SR-001.
- Requested by: `/project_task_manager`, Task autobyteus-708.
- Approved by: the Solution Designer within the Task's direction.

## Scope Guardrail

- **In scope:** case 1, case 2, FU-707-03.
- **Out of scope:** autobyteus-703 and 710, any release, project rule files.
- **Preserved:** the resume rule the case states; old runs' files stay readable after their migration.

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-001 | Case 2 proves its rule on the current product. An interrupted context-file locator migration (a real crash after a trace commit) resumes without a journal, converts what is still old, never overwrites a later current write, and leaves no backup. The case's injected crash really happens. If the migration no longer converts an old Team member trace, that is a **product defect**: report it at once and fix it, red test first |
| REQ-002 | Case 1 proves on the current model that a copied, retained duplicate-address package converts and serves its files. It reads no field the product removed (`taskExecutions`) |
| REQ-003 | The token-usage E2E writes no `DB_TYPE` / `DATABASE_URL` into its `.env`, and uses `serverDatabasePath` where it needs the database path |
| REQ-004 | For each case: the commit range where it turned red, and who was right, said plainly |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001 | With the gate on: case 2 passes, the injected SIGKILL is seen in its log, and the resume assertions hold. If (A) holds, it was red first with the product cause named | Gate run logs; trace notes |
| AC-002 | 002 | Case 1 passes on the current model | Gate run log |
| AC-003 | 003 | The token-usage E2E passes without those lines | Run log |
| AC-004 | 004 | Bisect logs or a reasoned range with each case's decision | Trace notes |
| AC-005 | all | `env -i` with an allowlist; test data only; no Docker; the load rule | Logs |

## Requirements: Round 2 (SR-003; the PM's go for review and implementation on the ticket branch; **the founder decides at merge time**; nothing merges to personal before)

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-R2-1 | **Runner:** at start-up, while an earlier registered migration holds an **active lease** (`RUNNING` within the stale window, including a crashed process's), no later migration runs in that start; they run in order once it has finished. A `FAILED` migration does **not** hold back later ones (the Data Migration Guideline; autobyteus-461). Released migrations stay sealed | The PM; SR-003 |
| REQ-R2-2 | **Repair:** one new registered migration converts every run trace that still holds a Team member's old `/rest/team-runs/<team>/members/<address>/context-files/<file>` locator into **the current locator the server serves for that file**. It proves one owner, as `20260926` does: the address maps to one member run, and the file exists in that run's `context_files`. It changes nothing else; every other byte stays the same. Each file it rewrites is backed up, verified, and the backup is removed after success (the founder's 677 rule). A reference it cannot prove stays as it is, named in its status. Where nothing is affected it is a no-op that reports "scanned N, converted M" | The PM; SR-003 |
| REQ-R2-3 | **Untouched installs:** a synthetic **fresh** install and a synthetic **fully-migrated** install end **byte-identical** after the change (runner and repair) | The PM |
| REQ-R2-4 | **Audit:** each of `20260905`, `20261015`, `20261017` and `20261019` gets a synthetic **late run** after `20261111` (and after `20261122` for Org data). For each: does it skip or mis-handle reshaped data? Any that does is repaired in the same new migration or a second one, **named**. autobyteus-29's follow-ups get the same question | The PM; SR-003 |
| REQ-R2-5 | **Registry:** the new migration's id is dated after every released entry and appended last; the registry-order test passes with the real released list | The PM |
| REQ-R2-6 | **Release notes:** affected runs' attached files open again; it cannot be undone by installing an older version; and, in plain words without alarm, the defect only hit an install whose upgrade was interrupted during that one conversion. It is in every release since 2026-11-17 (v1.5.13-beta.7 onward, stable v1.5.13 and v1.5.14 included) | The PM |

## Acceptance Criteria: Round 2

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-R2-1 | R2-1 | A synthetic interrupted `20260926` (active lease) and a restart: `20261111` does not run in that start; on the next start, in order, both complete and the trace is converted (case 2 passes as written) | Spec; gated E2E (case 2) |
| AC-R2-2 | R2-2 | The released-shape data of case 2 staged into the defect state (`20261111` done, `20260926` skipped, old locators left): the repair converts every provable locator, the attached files are served (HTTP), the backups are gone, and a second start changes nothing. Red on the base, green after | Gated E2E; spec |
| AC-R2-3 | R2-3 | Fresh and fully-migrated synthetic installs: a byte-identical tree hash before and after, with the repair reporting `scanned`/`converted 0` | Spec or E2E |
| AC-R2-3b | R2-3 | (SR-007) The fresh and fully-migrated fixtures each include an Org agent unit holding a current, served Org-route link; both end byte-identical. An Org member's delegated run's Org-route link (404) is converted and served (K5) | E2E; spec |
| AC-R2-4 | R2-4 | A per-migration synthetic late-run result, with the decision (fine, or repaired where) | Trace notes; specs |
| AC-R2-5 | R2-5 | The registry-order test with the real list | Test |
| AC-R2-6 | R2-6 | The release-notes lines | Delivery |
