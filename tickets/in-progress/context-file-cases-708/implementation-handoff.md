# Implementation Handoff

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Round 2 is `Large` / `High`, so architecture review was required and passed (`ARCH-REV-003`). The audit (R2-c) found a loss outside the designed repair, `DI-R2-1`, so this round goes to `/solution_designer` as `Design Impact` (the rule for Design Impact). Without DI-R2-1 the route would be `/code_reviewer`.
- Requirements doc: `tickets/in-progress/context-file-cases-708/requirements-doc.md` (REQ-R2-1…6, AC-R2-1…6).
- Investigation notes: `tickets/in-progress/context-file-cases-708/investigation-notes.md`.
- Solution revision record: `tickets/in-progress/context-file-cases-708/solution-revision-record.md` (SR-003…SR-005).
- Design spec: `tickets/in-progress/context-file-cases-708/design-spec.md` (Round 2: R2-a…R2-d, AR-003…AR-007, MP-001).
- Architecture review revision record: `tickets/in-progress/context-file-cases-708/architecture-review-revision-record.md` (ARCH-REV-003: Pass).
- Supplemental task artifacts: `round-2-proposal.md`, `follow-ups.md` (FU-001, folded into this round at the designer's request).
- Triggering rework report: the architecture reviewer's Pass with R2-a…R2-d, and the designer's two notes (FU-001's short evidence keys and the renames of Round 1's long logs; the merge of origin/personal).

## Current Implementation Summary

- **R2-a, the runner** (`app-data-migration-runner.ts`):
  - `inFlight` is the only owner of "is it running" (MP-001: one live server process per data root). `DEFAULT_STALE_RUNNING_MS`, the `staleRunningMs` option and the time check are gone.
  - A `RUNNING` record that no run of this process holds is an interrupted run of a gone process. It runs again at once, in registered order, before later migrations. This holds for `runPending` and `runMigration` alike, and its log names the resume (`resumed=after an interrupted start`).
  - `classifyRecoveryAction`: `RUNNING` with an `inFlight` entry → `NONE`; without one → the `FAILED`/`NOT_RUN` answer.
  - `FAILED` still holds back only itself.
  - `docs/design/data_migration_guideline.md` §8 has one paragraph on MP-001 and the resume rule.
- **R2-b, the repair** `20261203_old_team_member_attachment_links_v1` (new folder `migrations/old-team-member-attachment-links-v1/`): frozen (imports only `domain/**`, `frozen/**`, its own folder and Node), registered and appended last.
  - **Owner proof (AR-003)** by the folder that holds the trace plus the file:
    - K1, a Team member, and K3, a Team unit of an Org: the selector names exactly one member of that Team's tree (current `members` and `formerMembers`), and the file is in that member's `context_files`. Result: `/rest/team-runs/<team>/agent-runs/<m>/context-files/<file>`.
    - K2, a run of its own (a 461 own run, or an Org agent unit): the file must be in the run's own `context_files`. Result: `/rest/runs/<run>/context-files/<file>`.
    - The old `<X>` proves nothing. A multi-match, no match, a missing file, a draft or absolute URL, or a bad file name is unprovable: the link stays, and the reason is named.
  - **Per file, the 677 backup rule:** a byte pre-check, then the frozen locator transform (only `media.*[]` and `file_attachments[].uri`), a backup copy, an atomic rewrite, a re-read, and removal of the copy. A failed rewrite or re-read restores the original and fails the attempt. A retry finds converted files current and never restores a leftover copy over them.
  - **Status (AR-005):** `scannedCount`, `migratedCount`, and one `SKIPPED` detail per unprovable link (`<file> line N.media.images[i]`, "left as it is: <reason>"). The record is `SUCCEEDED_WITH_WARNINGS` when any link is unprovable or any file unparseable.
  - **Prerequisites:** `20261017`, `20261111` and `20261122`, the migrations that place the run folders. Every earlier migration is classified in `old-team-member-attachment-links-predecessors.ts` (prerequisite, reader, relocator or none; no writer, so no follow-up).
- **R2-c, the audit** (`tests/app-data-migrations/late-predecessor-audit/late-predecessor-audit.test.ts`):
  - The pair table is 48 pairs: each candidate P × each reshaping family S registered after it; no S waits for its P.
  - Each pair runs P's synthetic input twice through the real registry: in order, and late (P fails once; at the next start, P and every migration that waits for it run).
  - The outcome depends only on P, because the repair's prerequisites run in every pair:
    - fine: `20260814`, `20261015`, `20261019`;
    - repaired here: `20260926`;
    - fine, with inert residue: `20261017`;
    - **lost: `20260823`, `20260824`, `20260901`, `20260905` (DI-R2-1, below).**
  - Each pair asserts its decided outcome. The table is in `evidence/implementation-r2/IMP-R2-00-summary.md`.
- **R2-d, the proofs**, all on synthetic data under `env -i`:
  - case 2 passes as written (AC-R2-1);
  - the new repair case passes (AC-R2-2): converted, served over HTTP, no backup left, a second start changes nothing;
  - the new byte-identical case passes (AC-R2-3): fresh and fully migrated installs, the repair converting none;
  - all three fail on the base (IMP-R2-06).
- **FU-001 (the designer's note 1):**
  - the E2E file names each kept log by a short key (the first five words of the case's title);
  - Round 2's evidence uses short names;
  - the seven long Round 1 logs were renamed on the branch per delivery's `evidence/delivery/evidence-renames.txt` (in the merge commit).
- **The merge (the designer's note 2):** origin/personal `76954a6776` merged at `5e3c05c0a9`. The branch's versions of Round 1's design-spec, requirements-doc and solution-revision-record (the supersets) are kept, and so are delivery's new files.

### DI-R2-1 (Design Impact): four predecessors are lost when they run late

- **What:** with `20260823`, `20260824`, `20260901` or `20260905` FAILED at a start, `20261111_delegated_runs_own_runs_v1` runs anyway, because it has no prerequisites. It rewrites the Team and Org trees still in that P's input shape and drops their `taskExecutions`.
- **The result:** at every later start, P's frozen reader (or that of P's held dependent) rejects the tree and the migration stays FAILED:
  - `20260824`: "The exact V1 tree could not be transformed deterministically" (this is also what `20260823` late leads to);
  - `20260901`: "rootTeam has unsupported or missing field(s)";
  - `20260905`: "rootOrg is missing required field(s): taskExecutions".
- **What the user loses:** the Team or Org run is not converted (it stays in its old place and shape, not admitted), and the Org's history summary stays empty. The existing `20261114_preserved_items_after_*` follow-ups cannot help, because they wait for P.
- **The cause is isolated:** the audit's last test runs P's held set with and without `20261111` alone. Without it nothing fails; with it, exactly the named migration fails. It is case 2's mechanism, in four more predecessors.
- **How likely:** since R2-a, an interrupted migration resumes first, so only a P that really FAILS at a start becomes late, for example from an I/O or database error. `20260901`'s token-attribution transition uses the database.
- **Why it is routed, not fixed:**
  - REQ-R2-4 says such a migration is "repaired in the same new migration or a second one, named", and AR-004 asks for the pair's repair and where.
  - The repair this needs is not a link conversion. It has to rebuild what `20260824`/`20260901`/`20260905` would have produced from trees `20261111` already rewrote, or change how a FAILED P holds later migrations.
  - That is a design decision (which option, and whether here or a follow-up Task), so I made no change for it. The audit asserts today's outcome for these pairs; a fix turns them to "fine" or "repaired" and updates `OUTCOMES`.

Revision references:

- Implementation cycle: Round 2
- Implementation revision record: `tickets/in-progress/context-file-cases-708/implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: SR-003, SR-004, SR-005
- Related architecture-review revision IDs: ARCH-REV-003 (AR-003…AR-007)
- Related code-review, API/E2E and delivery revision IDs: delivery's FU-001 (Round 1)
- Commits: `c5d1d9562d`, `5e3c05c0a9` (merge), `c38e933483`, `fc549d793d`, `1f454b26cc` (documents), `c198aff3e9`
- Triggering finding IDs: R2-a…R2-d, FU-001; new: DI-R2-1

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md`, Round 2 Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: Round 2 changes the start-up migration runner and stored user data (a new registered migration).
- Selected route: `Design Impact` to `/solution_designer` for DI-R2-1. When the designer decides, the package (unchanged, or with DI-R2-1's fix) goes to `/code_reviewer`.
- Lightweight implementation self-review for the direct route: not applicable (Large/High).
- New design impact or escalation trigger: DI-R2-1.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| R2-a / REQ-R2-1 / AC-R2-1 | An interrupted migration resumes first, in order; `inFlight` owns "running"; no time window | `app-data-migration-runner.ts` (`runDefinitionWithRecordLock`, `classifyRecoveryAction`, `writeLog`); guideline §8 | runner spec 34/34 (red 4 on the base runner); case 2 passes as written (IMP-R2-04, IMP-R2-10) |
| R2-b / REQ-R2-2 / AC-R2-2 | Old Team member links converted to the served form, owner proven K1–K3; the 677 backup rule; AR-005 status | `migrations/old-team-member-attachment-links-v1/*` | spec 9/9; E2E repair case passes, red on the base (IMP-R2-06) |
| REQ-R2-3 / AC-R2-3 | Fresh and fully migrated installs byte-identical | the same; E2E byte-identical case | passes (IMP-R2-05, IMP-R2-10); `memory/episodic/` excluded (see Known Risks) |
| R2-c / REQ-R2-4 / AC-R2-4 | Each P × S pair run late, decided | `late-predecessor-audit.test.ts` | 48 pairs + table + cause test, 50/50; DI-R2-1 routed |
| REQ-R2-5 / AC-R2-5 | Appended last, dated after every released entry | `app-data-migration-registry.ts` | registry-order test passes (IMP-R2-07) |
| REQ-R2-6 / AC-R2-6 | Release notes | delivery | not implementation's |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. No released migration and no project rule file changed.

## Key Files Or Areas

- `autobyteus-server-ts/src/app-data-migrations/app-data-migration-runner.ts`
- `autobyteus-server-ts/src/app-data-migrations/app-data-migration-registry.ts`
- `autobyteus-server-ts/src/app-data-migrations/migrations/old-team-member-attachment-links-v1/` (five files)
- `autobyteus-server-ts/docs/design/data_migration_guideline.md` (§8)
- `autobyteus-server-ts/tests/unit/app-data-migrations/app-data-migration-runner.test.ts`
- `autobyteus-server-ts/tests/app-data-migrations/old-team-member-attachment-links-v1/old-team-member-attachment-links-v1-app-data-migration.test.ts`
- `autobyteus-server-ts/tests/app-data-migrations/late-predecessor-audit/late-predecessor-audit.test.ts`
- `autobyteus-server-ts/tests/e2e/runtime/context-file-storage-runtime.e2e.test.ts`

## Important Assumptions

- MP-001: one live server process per data root (the design's basis for removing the time window).
- The audit's in-order and late runs record every migration outside the pair's set as done, as on an install that has it. So a pair compares only what P, its held dependents, the family, the repair and its prerequisites do.

## Known Risks

- **DI-R2-1** (above), open until the designer decides.
- **The repair scans run traces only** (AR-003). `20260926` also converted Team task records and message logs. An old link left in those files by the same interrupted upgrade is not converted here.
- **`20261017` run late** leaves inert residue: stale `taskExecutions` lists in trees, an unread `collaboration_tree.json`, and the hub's `address`, which is written again on restore. Recorded as fine.
- **Unchecked:**
  - in order, `20260926` leaves a task run's link in the Team-route form (`/rest/team-runs/<team>/agent-runs/<task>/…`), and `20261017` then moves the task to a run of its own;
  - I could not check whether today's server serves that link: the audit's synthetic roots are not complete current packages, so the owner resolver rejects even a configured member there;
  - Round 1's case 1 saw the Team route answer 404 for a Task-less task;
  - this concerns ordinary in-order upgrades, not this repair; worth a look by the designer.
- **AC-R2-3's hash excludes `memory/episodic/`.** The episodic catalog is derived and written asynchronously (autobyteus-493), and it differs between two starts by itself. This narrows AR-006's `memory/**` and needs the designer's agreement.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: a runner change plus one frozen repair migration; audit before deciding further repairs.
- Implementation matched the reviewed assessment: `Yes`, except DI-R2-1, which the audit found and which is routed.
- Evidence / notes: `evidence/implementation-r2/IMP-R2-00-summary.md`.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (the time window was removed, not kept beside `inFlight`).
- Legacy old-behavior retained in scope: `No`.
- Dead code in the touched files and modules removed: `Yes` (`isCurrentlyRunning`, `DEFAULT_STALE_RUNNING_MS`, the `staleRunningMs` option and its tests).
- Dead code found elsewhere, added to `follow-ups.md`: none.
- Shared structures remain tight: `Yes`.
- Canonical shared design guidance was reapplied during implementation: `Yes`.
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`. The runner has 268 non-empty lines (+17/−22); the repair's largest file has 188 lines; the registry has 254 (+6).

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Migration Required` (R2-b). The historical shapes stay in the migration's own folder and `frozen/`. No current service or repository reads old shapes.
- Ordering: appended last, with three prerequisites. Interruption and recovery: the 677 backup rule, retried by the next start. Status: AR-005.

## Environment Or Dependency Notes

- Every server-starting run was under `env -i` with an explicit allowlist, a temporary `HOME` and an owned `TMPDIR`, removed afterwards by exact path. Synthetic data only; no Docker; no `~/.autobyteus` root.
- The server build used by the E2E is newer than every source file (`setup-server-build.log`).

## Checks Run

The round's code is at `c198aff3e9` (the source unchanged since `c5d1d9562d`; `c198aff3e9` changes only the audit test's temp-root handling). Details: `evidence/implementation-r2/IMP-R2-00-summary.md`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-R2-01 | runner spec on the base runner, then on the new one | base runner; `c5d1d9562d` | macOS, Node 22 | runner | R2-a | red 4/26; green 34/34 | `IMP-R2-01-runner-spec-*.txt` | `4 failed`; `34 passed` |
| IMP-R2-06 | gated E2E cases 2, repair, byte-identical on the base | `76954a6776` | env -i | the whole start-up | AC-R2-1…3 | 3 Fail (expected red) | `IMP-R2-06-base-red.txt` | `3 failed` |
| IMP-R2-07 | `vitest run --maxWorkers=2` runner, registry order, record repository, summary formatter, repair spec, audit, 461's and 29's late-predecessor specs, 677's spec | `fc549d793d` | macOS | runner, repair, registry | R2-a…c, AC-R2-4, AC-R2-5 | Pass | `IMP-R2-07-specs.txt` | `109 passed (109)` |
| IMP-R2-08 | `vitest run tests/architecture/app-data-migration-boundaries.test.ts` | `fc549d793d` | macOS | the sealed area | R2-b (frozen) | Pass | `IMP-R2-08-boundaries.txt` | `3 passed` |
| IMP-R2-09 | `tsc` of every changed `.ts` file, `tsconfig.tests.json` settings | `c198aff3e9` | macOS | changed files | — | Pass | `IMP-R2-09-narrow-tsc.txt` | `exit 0` |
| IMP-R2-11 | `vitest run` the audit, after its temp-root fix; leftover roots counted before and after | `c198aff3e9` | macOS | the audit | R2-c, AC-R2-4 | Pass | `IMP-R2-11-audit.txt` | `50 passed (50)`; leftover roots 0 and 0 |
| IMP-R2-10 | the gated E2E file, `-t` the three Round 2 cases (case 2, the repair, byte-identical) | `fc549d793d` | env -i | the whole start-up and HTTP serving | AC-R2-1…3 | Pass | `IMP-R2-10-gated-file.txt`, `IMP-R2-10/` | `3 passed \| 5 skipped (8)` |
| IMP-R2-04 (reused for the other five cases) | the whole gated E2E file | `c38e933483` tree (same source and same five cases' code) | env -i | Round 1's cases | FU-707-01, earlier cases | 7 Pass; the byte-identical case failed then (fixed, IMP-R2-05 and IMP-R2-10) | `IMP-R2-04-gated-file.txt`, `IMP-R2-04/` | `7 passed` |

- IMP-R2-02, 03 and 05 ran on earlier trees of this round and are superseded by IMP-R2-07, 08 and 10, which ran on `fc549d793d` (the same source). IMP-R2-04 is reused only for the five cases whose code and source have not changed since.
- IMP-R2-10 ran three cases, not the whole file, under the load rule (1-minute load 48–60 at the time).
- Base merged this round: `Yes`, `76954a6776` at `5e3c05c0a9`. The base changed only 708's own Round 1 test files (identical to the branch's) and ticket documents, so no check reran for the merge.
- IMP-R2-07's audit result (on `fc549d793d`) is superseded by IMP-R2-11: `c198aff3e9` changed only the audit file. The other files in IMP-R2-07 did not change.
- Not run, and why: the server's whole `pnpm typecheck` and full test suite (heavy; the round's files are typechecked narrowly, and the affected specs ran).
- **Load rule:** one heavy run at a time with no wait loop. The 1-minute load was 8–56 from other work; the E2E ran when it allowed.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: server migrations and tests only.

## Downstream Coverage Hints / Suggested Scenarios

- The gated E2E file with `RUN_CONTEXT_FILE_PROCESS_E2E=1` after the server build: all eight pass (the three Round 2 cases at `fc549d793d`; the other five at `c38e933483` with the same source).
- The audit file is the place to prove a fix for DI-R2-1: the four "lost" pairs turn to "fine" or "repaired".

## API / E2E / Executable Coverage Investigation And Execution Still Required

- After the designer's decision on DI-R2-1: code review, then API/E2E's own validation on the final commit.
