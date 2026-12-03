# Implementation Handoff

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: direct route (Small–Medium / Low); Round 1 goes to `/api_e2e_engineer` (the Solution Designer's instruction of 2026-12-03).
- Requirements doc: `tickets/in-progress/context-file-cases-708/requirements-doc.md` (REQ-001…004).
- Investigation notes: `tickets/in-progress/context-file-cases-708/investigation-notes.md`.
- Solution revision record: `tickets/in-progress/context-file-cases-708/solution-revision-record.md`.
- Design spec (required on every route): `tickets/in-progress/context-file-cases-708/design-spec.md`.
- Supplemental task artifacts: `source-707-follow-ups.md` (FU-707-01, FU-707-03).
- Design review report: `N/A — not applicable`.
- Architecture review revision record: `N/A — not applicable`.
- Triggering rework report, revision record, or evidence, when applicable: the Solution Designer's split, 2026-12-03:
  - Round 1: case 1 and FU-707-03;
  - case 2 stays red as a known product defect for Round 2, where the runner change and the repair migration go through architecture review.

## Current Implementation Summary

- **Case 1** (`converts a copied retained duplicate-address package…`): **green**, with every conversion and serving assertion kept.
  - **Why it turned red:** first at 469's merge `1ee1ea61cf`. The Team's tree holds only open Tasks' runs since then, so the Team route stopped serving the Task-less retained task (404). It is green at `bff4faa6f6` and `ec2380485c`. Then 461's merge `d5d4fc7c81` (migration `20261111_delegated_runs_own_runs_v1`) took `taskExecutions` out of Team trees, and the setup's `.push` failed on the base.
  - **Fix, setup:** the stopped copy is staged as a release before these migrations stored it. Its tree carries `taskExecutions` with the retained task, and `20261111`'s record is deleted with the others, so the whole upgrade chain runs on start.
  - **Fix, serving:** the retained task's bytes are checked where the current model serves them: as a run of its own (`/rest/runs/retained-task/context-files/<file>`).
  - **Fix, a race:** the copy's run was running when its original stopped, so the first upgraded start brings it back, and that writes one `system_instruction` row to the member's trace shortly after start. The case read the trace before that write, and the "a second start changes nothing" hash raced it (IMP-07). It now waits for the start's "Running runs after the restart:" line. It compares the original rows exactly and allows only that one row after them.
- **Case 2** (`resumes an eligible interrupted old/current corpus…`): **red: a known product defect, Round 2.**
  - **On the base:** migration `20260926_team_context_file_execution_locators_v1` skipped the Team package the current server writes: "PRESERVED_INVALID_PACKAGE: rootTeam is missing required field(s): taskExecutions". So it never committed through the patched frozen writer, and the injected crash never fired. The wrapper patches the writer the migration really uses (the frozen module), so the design's (B) does not hold.
  - **Staging:** I staged the released shape (`rootTeam.taskExecutions: []`, `20261111`'s record deleted). With it, the crash fires and the resume half runs. It then shows the defect:
    - after an interrupted `20260926`, a restart within its lease runs `20261111` anyway, which reshapes the tree;
    - `20260926`'s resume then skips the package, and unconverted trace files keep their old `/members/%2Fworker/` locators.
  - **Evidence:** IMP-04 (records, logs, traces) and IMP-02 (green at `1e8b6e5d0a`, before 461's merge).
  - Reported at once to the Solution Designer and accepted as urgent. Its assertions are unchanged, and it is neither marked nor gated.
- **FU-707-03:** the `DB_TYPE` and `DATABASE_URL` lines are gone from `token-usage-ledger-provider-semantics.e2e.test.ts`'s `.env`. No path is needed: the in-process Prisma binding is the test harness's. 3/3 pass.

Revision references:

- Implementation cycle: `Initial` (Round 1)
- Implementation revision record: `tickets/in-progress/context-file-cases-708/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-001 (and the designer's Round 1/Round 2 split)
- Related architecture-review, code-review, API/E2E and delivery revision IDs: N/A
- Triggering finding IDs: FU-707-01, FU-707-03

## Routing Classification (Mandatory)

- Task size: `Small–Medium`
- Architecture risk: `Low` for Round 1 (test files only). Round 2 is (A) and goes through architecture review.
- Design classification section / evidence reference: `design-spec.md`, Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed` for Round 1
- Evidence and rationale for confirmation or change: Round 1 changes two test files only.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: case 2's product defect, reported and accepted (Round 2).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| Case 1 (FU-707-01) | The setup on the current model; every conversion and serving assertion kept | `tests/e2e/runtime/context-file-storage-runtime.e2e.test.ts` | Green (IMP-08, IMP-09) |
| Case 2 (FU-707-01) | Tell (A) from (B) | the same file (staging only) | (A): red, known product defect, Round 2 (IMP-04, IMP-02, IMP-08) |
| FU-707-03 | The dead `.env` lines removed | `tests/e2e/token-usage/token-usage-ledger-provider-semantics.e2e.test.ts` | 3/3 (IMP-06) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. No released migration and no project rule file changed. `context-file-process-fixture.ts` needed no change.

## Key Files Or Areas

- `autobyteus-server-ts/tests/e2e/runtime/context-file-storage-runtime.e2e.test.ts`:
  - `delegatedRunsOwnRunsMigrationId`;
  - case 1's released-shape tree, own-run serving and restart-resume wait;
  - case 2's released-shape staging.
- `autobyteus-server-ts/tests/e2e/token-usage/token-usage-ledger-provider-semantics.e2e.test.ts`.

## Important Assumptions

- A stopped copy staged "as a release before these migrations" carries the released tree shape (`taskExecutions`) and has none of these migrations recorded. That is what a real upgrade from such a release has.

## Known Risks

- **Case 2:** red until Round 2.
- **Case 1's resume wait:** it relies on the copy having a running run to bring back. Its original is stopped while its run is still active, so it always does.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: tell product from test before changing anything.
- Reviewed root-cause classification:
  - case 1, the test's setup and serving model (469, 461) plus a restart-resume race;
  - case 2, (A).
- Reviewed refactor decision: `No Refactor Needed`.
- Implementation matched the reviewed assessment: `Yes`.
- If challenged, routed as `Design Impact`: `Yes`: case 2 was reported, and the designer split it into Round 2.
- Evidence / notes: `evidence/implementation/IMP-00-summary.log`.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` (FU-707-03's lines)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (test files only; the E2E file is ~240 lines)
- Notes: none.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` in Round 1. Round 2 is the migration change.

## Environment Or Dependency Notes

- Every run was under `env -i`, with `TMPDIR` set to a temp folder of mine, so the kept fixture roots and bisect worktrees were removed by its exact path.
- Evidence is in the ticket folder. No Docker.
- The server was built in the worktree (`evidence/implementation/setup/`).

## Checks Run

The round's tree is base `763d618fad` plus this round's changes, which are the round's commit. The details are in `evidence/implementation/IMP-00-summary.log`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | gated `context-file-storage-runtime.e2e.test.ts -t <cases 1, 2>` | base | macOS, Node 22, env -i | the cases, migrations | FU-707-01 | both Fail | `IMP-01-base-cases*` | `reading 'push'`; `promise resolved "undefined" instead of rejecting`; the skip reason |
| IMP-02 | bisect points (each commit's own build and test) | `ec2380485c`, `bff4faa6f6`, `1ee1ea61cf`, `827f1e68dc`, `1e8b6e5d0a` | as IMP-01 | as IMP-01 | FU-707-01 | see each point | `IMP-02-bisect/*-summary.txt` | case 1 red from `1ee1ea61cf`; case 2 green at `1e8b6e5d0a` |
| IMP-04 | case 2's records, logs and traces after the resume | this round's tree | as IMP-01 | `20260926`, `20261111` | case 2 (A) | defect shown | `IMP-04-case2-interrupted-upgrade/` | `skipped 1`; `/members/%2Fworker/` in `raw_traces_000001.jsonl` |
| IMP-06 | `vitest run tests/e2e/token-usage/token-usage-ledger-provider-semantics.e2e.test.ts` | this round's commit | as IMP-01 | the token-usage GraphQL | FU-707-03 | Pass | `IMP-06-token-usage-e2e.txt` | `Tests  3 passed (3)` |
| IMP-08 | the whole gated file | this round's commit | as IMP-01 | all six cases | FU-707-01 | 5 Pass; case 2 Fail (known product defect, Round 2) | `IMP-08-whole-file-final*` | `Tests  1 failed \| 5 passed (6)`; case 2 at `:235` |
| IMP-09 | case 1 alone, twice | this round's commit | as IMP-01 | case 1 | FU-707-01 | Pass ×2 | `IMP-09-case1-repeat-*.txt` | `Tests  1 passed` |
| IMP-10 | narrow `tsc` of the two changed test files | this round's commit | macOS | the two files | — | Pass | `IMP-10-narrow-tsc.txt` | exit 0, 0 errors |

- Base merged this round: `No`
- Not run, and why: the server's whole `pnpm typecheck` (heavy; only two test files changed, typechecked narrowly with 0 errors).
- **Load rule:** one heavy run at a time with no wait loop; the 1-minute load was 25–72 from other work. Each bisect point's load is in its summary.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: server test files only.

## Downstream Coverage Hints / Suggested Scenarios

- The gated file with `RUN_CONTEXT_FILE_PROCESS_E2E=1` after the server build: five pass. Case 2 stays red (known product defect, Round 2).
- The token-usage E2E file.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- API/E2E's own validation of Round 1 on this commit.
- Case 2 in Round 2.
