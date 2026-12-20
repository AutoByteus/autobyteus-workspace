# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/project-index-load-suite-setup/requirements-doc.md` (SR-001, Approved; DEC-002 decided by the Project Task Manager)
- Upstream Investigation Notes: `tickets/in-progress/project-index-load-suite-setup/investigation-notes.md` (E1–E11)
- Upstream Solution Revision Record: `tickets/in-progress/project-index-load-suite-setup/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/project-index-load-suite-setup/design-spec.md` (SR-003, commit `8e1c936660`; SR-002 reviewed in round 1)
- Supplemental Task Artifacts Reviewed:
  - `solution-handoff.md`;
  - `follow-ups.md` (FU-001, FU-002);
  - `evidence/SD-12-final-trial.diff` and `SD-13-timings-table.md`;
  - QR-001 and DEC-012 in `tickets/done/search-model-settings/requirements-doc.md:164`, `:201`.
  - `q2-gated-suite-check.md` was read for context only. It is not for implementation, and its wording goes to the user through the Project Task Manager.
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Architecture Review Revision Record: `tickets/in-progress/project-index-load-suite-setup/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: the Design Impact revision SR-003, for the Implementation Engineer's DI-001 (`451572bb76`, `evidence/IMP-03-seeded.log`): the write-only seeding counters. Small/Low.
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Pass 10)
- Latest Authoritative Round: 2
- Current-State Evidence Basis:
  - base `origin/personal` `02ef7b30b0`;
  - my own runs in a throwaway worktree (removed) on this container host (`/.dockerenv`, 10 CPUs, load average about 2.9): base, then the exact trial diff applied with `git apply`;
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`. One gated test file: 42 insertions and 8 deletions.
- Architectural risk: `Low`. No production code and no build input change.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### Current code (verified)

**UC-001, the broken start.** `reset()` calls `releaseProjectTaskServiceProcessInstance(getProjectTaskService())`. The getter throws "The process ProjectTaskService is created by the composition", then `afterAll` adds `TypeError … reading 'index'`. I reproduced both on base.

**The helper.** `releaseComposedProjectTaskService()` (`tests/helpers/explicit-host-collaborators.ts:102`) returns when no process instance exists, and releases it otherwise. It is the helper made for this case (DEC-001).

**QR-001** (user-approved, `search-model-settings` SR-006 and DEC-012):
- the first load is within 1 s on the desktop host;
- on a Docker node it is "no slower than the existing Projects list for the same backlog, because both are bounded by the Project store's whole-backlog read";
- refreshes are within 300 ms.

**What each read touches.**
- `ProjectStore` has no in-memory cache: `listProjects` and `listTasks` read the folders and files every time (`project-store.ts:86–104`).
- `ProjectService.listProjects()` reads every Project and each one's Tasks for its view.
- A restart (`startSearch()`) gives a new search service with no kept fingerprints, so the next `indexStatus()` reads every Project's Tasks.
- The first load after a Projects list read is therefore still a full backlog read. The only shared warmth is the OS page cache, which seeding has already filled. The non-container measurement keeps its meaning.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (the gated suite starts) | Changed | Pass | Pass (E1–E4; reproduced) | Pass | Confirmed | None |
| UC-002 (container host: first load vs Projects list) | Changed | Pass. It encodes QR-001's Docker clause, with the allowance stated (DEC-004) | Pass (E6–E8; reproduced at full size) | Pass | Confirmed | None |
| UC-003 (desktop host: 1 s) | Passing through | Pass. The assertion is unchanged (AC-004 by diff) | No desktop host is available here; FU-001 covers it | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-12-final-trial.diff` | Pass (the exact change) | Pass | Pass | Pass. It applies cleanly to the base and its stat is 42 + / 8 − | Pass | None |
| `evidence/SD-13-timings-table.md` | Pass | Pass (E8) | Pass | Pass. My full-size ratio of 1.09 is within its spread | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass (FU-001 desktop budget on the Mac; FU-002 the gated-suite rule) | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | A product change updated the ungated suites but not this gated one, and nothing ran it (E2) | None |
| Decision explicit | Pass | DEC-001 to DEC-004 | None |
| Decision supported | Pass | E1–E11; my runs | None |

## Data Contract Verdict

`N/A`. No data contract changes.

## Persisted-Data Transition Verdict

`N/A`. No stored data is affected.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001: `beforeAll` → `reset()` → `releaseComposedProjectTaskService()` (returns when there is no process instance) → seeding with the suite's own services | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| UC-002: restart → `listProjects()` → `indexStatus()` + `modelsStatus()` (first load), then 10 refreshes; in a container 2 more pairs; compare the medians | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`Pass`. The suite uses the product's reads (`listProjects`, the GraphQL `projects` read, and `indexStatus`) and the product's own container fact (`runsInContainer`). It adds no production seam.

## Existing Capability / Subsystem Reuse Verdict

`Pass`.
- It reuses `releaseComposedProjectTaskService` (DEC-001), which five suites already use.
- It reuses `runsInContainer`.
- It reuses the existing `median` helper.

## Ownership Overlap Verdict

`Pass`.
- **Ownership:** the test owns its measurement and its stated allowance.
- **The allowance:** QR-001 owns the requirement. DEC-002 (option B) is the Project Task Manager's reading of QR-001. DEC-004's allowance of 1.25 with a 50 ms floor is stated in the test, reported in the JSON, and reported to the Project Task Manager, who asked for exactly that.
- **Why not a literal 1.0:** the status read does slightly more than the list read (fingerprints and index status), so 1.0 would fail on every container host. Measured median ratios are 1.03–1.07 (SD) and 1.09 (mine).
- **A real regression is still caught,** for example a status read that rereads the backlog or does twice the work.

## Dependency Graph Verdict

`N/A`.
- The test imports two existing modules, and no source import changes.
- Rule 12 is not triggered.

## Interface Boundary Verdict

`N/A`.

## Subsystem / Capability-Area Allocation Verdict

`N/A`.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/tests/integration/projects/project-task-index-status-load.integration.test.ts` | Pass | Pass | N/A | Pass | |

## Subsystem / Folder / File Placement Verdict

`N/A`.

## Removal / Decommission Completeness Verdict

`Pass`.
- The old getter call and its two imports are removed (AC-001 grep empty), with no fallback.
- **Round 2 (SR-003, step 9).** `seeded` keeps only `ms`, and the write-only `seeded.projects++` and `seeded.tasks += TASKS` are deleted. Nothing read them: the result JSON takes `PROJECTS` and `TASKS`.
- **My miss in round 1.** I did not run my whole-file check on this touched test file. `--noUnusedLocals` cannot see write-only properties anyway; implementation's DI-001 caught them.
- **Round-2 check of the final file (SD-12 plus step 9):**
  - a TypeScript AST scan finds no unread local and no property that is written but never read (`seeded.ms` is the only written property, and it is read into `seedingMs`);
  - `tsc --noUnusedLocals --noUnusedParameters` reports nothing for the file.

## Legacy / Backward-Compatibility Verdict

`Pass`. The rejection log is complete.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One commit → base and change at 4 × 50 → the mutation, restored by hash → full size alone → typecheck | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. The design names the exact diff, which applies cleanly.

## Design Walk Verdict

`Pass`. My walk, with my own runs on this container host, one heavy job at a time:

- **AC-001:**
  - On base at 4 × 50, `beforeAll` fails with the getter error, plus `TypeError … reading 'index'` from `afterAll`.
  - On the change, the same run passes: container true; lists 14/14/14 ms; first loads 16/17/15 ms.
  - The grep for the old calls is empty.
- **AC-002:** with the old getter call put back, `beforeAll` fails with the getter error only, and there is no `fake.index` TypeError. The error appears twice because `afterAll` calls the same mutated `reset()`. The file was restored, with an identical hash.
- **AC-003:** full size, 20 × 1,000, run alone with `--maxWorkers=1`, passes. Seeding took 65.6 s.
  - States: 17 ready, 3 needsUpdate.
  - Projects list reads: 1,200 / 1,110 / 1,416 ms. First loads: 1,519 / 1,308 / 1,154 ms.
  - Medians: 1,200 ms and 1,308 ms, a ratio of 1.09 against the 1.25 allowance.
  - Maximum refresh: 25 ms. Load average 2.45 → 2.41.
  - The per-pair ratios were 0.82–1.27, which confirms DEC-003's choice of medians.
- **AC-004 (by diff):** the non-container branch asserts `first.ms < FIRST_LOAD_BUDGET_MS`; the refresh and states assertions are unchanged.
- **AC-005:** only the suite file changes. Build typecheck 0, and the test typecheck has 845 errors before and after, with an identical set.
- **Round 2:** I applied SD-12 plus step 9 (1 file, 43 + / 11 −).
  - The typecheck is at its baseline (845, identical set; build 0).
  - The 4 × 50 run passes: container true; medians 13 ms (list) and 16 ms (first load); `seedingMs` still reported.
  - Step 9 removes only statements, so the measurements are unchanged and the full-size result of round 1 stands.

## Material Premise Validation

No assumed scenario is involved. The container host is this team's real host.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (round 2).

## Findings

None. DI-001 (implementation's) is resolved by SR-003.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | N/A | — |
| 7 | Interface Boundaries | N/A | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10 / 10** (7 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- **The allowance's margin.** It rests on one host's measurements: ratios of 1.03–1.09 against an allowance of 1.25. Single pairs spread from 0.82 to 1.27. A more heavily loaded container host could approach the margin. The JSON reports every read, so a failure there can be read directly.
- **The desktop branch now does one Projects list read before the first load.** It is measured but not asserted. Because the store has no in-memory cache, the first load is still a full backlog read. The 1 s check on a desktop host is FU-001 (Mac team).
- **Temp folders.** A failed base run leaves an `index-status-load-*` temporary folder, because base's `afterAll` throws before removing it. I removed the one from my own base run. As of round 2 none remain.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10/10 (7 applicable categories)
- Notes:
  - Round 2: SR-003 removes the 2 write-only counters. The final file's AST scan and the unused-name check are clean, and the typecheck and the small run pass.
  - Reproduced on this container host:
    - base fails as reported;
    - the change passes at 4 × 50 and at full size (median ratio 1.09);
    - the mutation shows the getter error only;
    - the typecheck is at its baseline.
  - The 1.25 allowance encodes QR-001's Docker clause and is stated and reported, as the Project Task Manager asked.
