# Investigation Notes · autobyteus-146 · project-index-load-suite-setup

## Investigation Meta

- Date: 2026-12-20 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/project-index-load-suite-setup`, branch `codex/project-index-load-suite-setup`, created right after `git fetch origin personal` from origin/personal `02ef7b30b02af9b8e049ba710ae36900d4193db0` (includes Round 32). `node_modules` installed (`--ignore-scripts`); server prepared (`prisma generate`, `prepare:shared`).
- S = `autobyteus-server-ts`. The suite: `S/tests/integration/projects/project-task-index-status-load.integration.test.ts` ("Embedding section status load (QR-001)", gate `RUN_PROJECT_INDEX_STATUS_LOAD=1`).
- Authorities: solution-designer SKILL.md, ticket-scope.md, `DESIGN.md`, `TESTING.md` (Gates, line 544; Step 2, line 155), `tickets/done/search-model-settings/requirements-doc.md` (QR-001 :164, DEC-012 :201), `tickets/done/dead-exports-sweep-2a/follow-ups.md` FU-003.

## Initial Request And Clarifications

- **Task autobyteus-146** (standalone, not part of 98), IN_PROGRESS, from /project_task_manager (text pasted 2026-12-20). Urgent FU-003 of autobyteus-143 (Code Reviewer CRR-002). Direction: fix the fixture (test only, no production change, no assertion or budget changed); run the suite alone at full size and report times; on a budget-only failure stop for the Project Task Manager; answer a second question (a cheap routine check for gated suites that no longer load and set up), with any rule wording sent to the Project Task Manager, no rule file edited.
- **Decision 1 (Project Task Manager, 2026-12-20, after my stop report):** option **B**. The first-load assertion follows QR-001 as approved: 1000 ms on a host that is not a container (unchanged); in a container, the first load is compared with the Projects list read for the same backlog in the same run, with any tolerance stated and reported. Refresh budget and every other assertion unchanged. Keep the fixture fix; commit both together. The desktop-host 1 s budget is confirmed once by the Mac team (a follow-up, not blocking). It encodes the approved text and needs no new user decision.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | **The failure.** `reset()` (:33) calls `releaseProjectTaskServiceProcessInstance(getProjectTaskService())`; `beforeAll` (:50) runs it before any composition; `getProjectTaskService()` throws until the composition creates the process instance (`S/src/projects/services/project-task-service.ts:470–473`). `afterAll` (:83) then throws on `fake.index` (never set). Reproduced on base `02ef7b30b0` at 4 × 50: exactly these two errors. | run (`evidence/SD-01-base-small.log`), read |
| E2 | **Root cause.** `6107590026` (2026-11-17, autobyteus-500 FU-011) made the getter throw before composition. Its API/E2E commit `c0770ea7b0` (same day) added the helper `releaseComposedProjectTaskService()` (`S/tests/helpers/explicit-host-collaborators.ts:97–112`: releases the process instance if one exists, returns when the getter says none was created) and moved 5 e2e suites onto it (`projects-graphql`, `project-task-search`, `project-task-search-model-unavailable`, `project-task-boundaries`, `embedding-settings`). This gated suite, last changed 2026-11-11 (`5df490f7d9`), kept the old call: the only remaining `releaseProjectTaskServiceProcessInstance(getProjectTaskService())` in S. | `git log -S`, grep |
| E3 | **The suite never uses the process instance:** it builds its own `ProjectTaskService` (:53) and its own search service; `getProjectService().createProject/listProjectSummaries/listProjects` read the Project store directly (`S/src/projects/services/project-service.ts:117–126, 265–280`), no process Task service. | read |
| E4 | **Fixture fix, trial:** `reset()` calls `releaseComposedProjectTaskService()`; `afterAll` shuts the fake index down and removes the folder only when `beforeAll` made them. At 4 × 50: 1/1 passed (`SD-01-trial-small.log`). Scratch mutation (old getter call restored with the guard kept): only the getter's errors, no `fake.index` TypeError (`SD-09-mutation-guard.log`); restored. | run |
| E5 | **Full size (20 × 1,000), run alone, this host** (linux-arm64 container, `/.dockerenv`, 10 CPUs, node 22.23.5, load average about 3 from the user's other processes, no other test job): the suite runs to its end; states 17 ready / 3 needsUpdate (as asserted); refresh median 22–25 ms, max 25–28 ms (budget 300); first load 1151 and 1348 ms against the hard-coded 1000 ms: a budget-only failure (`SD-02`, `SD-03`). Baseline when the budget was set: 773 ms on darwin-arm64 (`tickets/done/search-model-settings/evidence/implementation/IMP-14-ir003-qr001-status-load.json`, 2026-10-19). | run, read |
| E6 | **QR-001 as approved** (search-model-settings requirements-doc.md:164, user-approved 2026-10-19 with DEC-012 :201): first load within 1 s **on the desktop host**; on a Docker node no slower than the existing Projects list for the same backlog (both bounded by the Project store's whole-backlog read; Docker measured 1.8–2.0 s then); every refresh within 300 ms. The suite hard-codes the desktop budget on every host. | read |
| E7 | **The Projects list** is GraphQL `projects` → `ProjectService.listProjects()` (`S/src/api/graphql/types/projects.ts:166–168`): every Project's Tasks read through the store (`toView`, :268). The store keeps no Task cache (`S/src/projects/stores/project-store.ts`, no cache), so read order does not warm an in-process cache; the OS file cache is warm for both after seeding. | read, grep |
| E8 | **Comparison design, measured** (`SD-13-timings-table.md`): single first load vs median of Projects list reads gave 0.95–1.18 (one sample spikes: the first read in a process is about 20–30% slower, single list reads spread about ±15%). Interleaved pairs (3× restart, Projects list read, first load; the order a user takes: Projects page, then Embedding section) and medians: **1.03, 1.05, 1.07** over three full-size runs. At smoke size (4 × 50) reads are 12–16 ms; a ratio alone would fail on a few ms of timer/GC noise. | runs `SD-04`–`SD-11` |
| E9 | **Final trial** (`SD-12-final-trial.diff`, 42+/8− in the one test file): full size passed (median first load 1078 vs median list 1011, ratio 1.07, refresh 22/26, `SD-11`); small passed (`SD-10`); typecheck production 0, tests 845 in 274 (baseline): PASS. | runs |
| E10 | **Second question, collect-only:** `vitest list` (vitest 4.1.12) on the broken base suite with the gate on exits 0 and lists its test (`Q2-list-base-this-suite.log`): collection runs `describe` bodies, never `beforeAll`, so it cannot catch this class. Over all 123 files that use `runIf`/`skipIf` it takes 171 s (`Q2-list-all-gated.tail.log`) and catches only import/collection errors, which the test typecheck (count against its baseline) already catches in most cases. | run |
| E11 | **Second question, what does catch it:** running the suite's hooks with its gate on. Of the 123 gated files (`Q2-gated-files.txt`), a heuristic classification of their gates: about 21 need only a `RUN_*` flag (9) or a flag plus a platform check (12); the rest need real provider keys from the test vault, Docker, a built package or binary, or another host. Round 32's API/E2E ran this suite because it imports a touched module (API-02), which is how the defect surfaced; autobyteus-500 changed `project-task-service.ts`, which the suite imports, so the same choice would have caught it the day it broke. TESTING.md already requires searching gated files (Gates :544–549, Step 2 :159), but a missed gated file stays invisible because it is skipped. | grep, read |

## Persisted Data And State Facts

- Nothing stored changes. The suite writes only to its own temp folder.

## Supplemental Artifact Inventory

| Artifact | Purpose |
| --- | --- |
| `evidence/SD-00-trial-fix.diff`, `SD-12-final-trial.diff` | The fixture-only trial; the final trial (fixture fix plus option B) |
| `evidence/SD-01-*`, `SD-02-*`, `SD-03-*` | Base failure, fixture trial small, two full-size runs with the old assertion |
| `evidence/SD-04-*`–`SD-11-*`, `SD-13-timings-table.md` | Option-B measurements and the timings table |
| `evidence/SD-09-mutation-guard.log` | The afterAll guard check |
| `evidence/Q2-*` | Second question: collect-only on the broken suite, the 123 gated files, the collect-only cost |
| `q2-gated-suite-check.md` | The answer to the second question with the proposed TESTING.md wording |

## Assumptions, Unknowns And Risks

- The desktop-host 1 s budget is not measured here (no desktop host; the user's machine is the Mac team's): FU-001.
- The container allowance rests on three paired full-size runs on one host; a much more loaded host could need a review of the allowance (the suite records host load with every result).

## Notes For Architecture Design

- Test-only change in one file; it reuses the existing test helper and the product's own container fact (`runsInContainer`, `S/src/server-addressing/runs-in-container.ts`).
