# Code Review Report — autobyteus-146 `project-index-load-suite-setup`

## CRR-001: Implementation Review of IR-002 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1 (the first code review; IR-002 includes IR-001's DI-001 resolved through SR-003).
- **Scope:** `Full Review` of `02ef7b30b0..5e538fe60f` outside this ticket's folder: commit `94c0af45f6`, one gated test file, `S/tests/integration/projects/project-task-index-status-load.integration.test.ts`, +43 −11. It is exactly SD-12 plus step 9.
- **Trigger:** the user's standing rule (DEC-006) requires an independent code review, even though Small/Low work would normally go straight to API/E2E. The ticket's origin is autobyteus-143 FU-003, from my CRR-002 there.
- **What I read:**
  - Ticket documents: `requirements-doc.md` (REQ-001–004, AC-001–005, DEC-001–006), `design-spec.md`, `investigation-notes.md` (E1–E8), ARCH-REV-001/002 (Pass 10), `follow-ups.md`, `implementation-handoff.md`, and the evidence IMP-07 (full-size timings).
  - Code:
    - the full diff
    - `releaseComposedProjectTaskService` (`tests/helpers/explicit-host-collaborators.ts:102`), which five other suites already use
    - the timing JSON
- **Classification:** Small / Low. Confirmed: test only.

### Use Cases And Behavior Basis

- **UC-001, the suite starts again (REQ-001/002).**
  - `reset()` now uses the existing helper. It releases the composed process service only if one exists, and returns quietly on the getter's "is created by the composition" error.
  - The suite no longer imports the getter or the release function (AC-001's grep is empty).
  - `afterAll` guards `fake` and `root`, so a failed `beforeAll` leaves only its own error.
  - Evidence:
    - AC-001: base 4×50 fails, change 4×50 passes.
    - AC-002: with the old getter call restored in scratch, the only output is the composition error twice, with no `fake.index` TypeError, and the file hash was restored afterwards.
- **UC-002, QR-001 on a container host (REQ-003, DEC-002 decided by the Project Task Manager).**
  - With `runsInContainer()` true, the test runs 3 interleaved pairs: restart, a Projects list read, then the first load.
  - It asserts: median first load ≤ max(median list × 1.25, median list + 50 ms).
  - The constants and their reason are stated in the test, and every sample is in the JSON.
- **UC-003, a host that is not a container (REQ-004).**
  - That branch still asserts `first.ms < 1000`, and the refresh (< 300 ms) and states assertions are unchanged on every host (AC-004).
  - Desktop timing is FU-001.
- **Step 9 (SR-003).** The two counters that were written but never read (`seeded.projects`, `seeded.tasks`) are removed. `seeded.ms` stays and is reported.
- **AC-003, full size (20×1,000), alone, one worker.**
  - It passes: states 17 ready / 3 needsUpdate; refresh median 22 ms, max 27 ms; medians 1,056 ms for the list and 1,297 ms for the first load.
  - Typechecks are at baseline: server 0 production / 845 in 274 test files.
  - The cycle check is unchanged. The architecture suite's only failure is NAS-80 (827 B).

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | At full size the median ratio was **1.228** against the 1.25 allowance, a margin of about 23 ms. The per-pair ratios 1.228 and 1.216 show a steady difference of about 22%, not noise. DEC-004 based the allowance on 1.03–1.07 (E8), and the architecture review measured 1.09 | Reject as a code finding; **recorded as FU-003** for the requirement's owner | The code implements the approved allowance exactly (REQ-003), and the implementer reported the narrow margin. The allowance is a tolerance the Project Task Manager decided and asked to have reported. Across five full-size runs (1.03–1.23) it now covers both noise and a possibly real difference, so a run near 1.25 can fail on noise alone. Whether to keep it, widen it or call the clause unmet is QR-001's owner's decision, not the implementation's. **For API/E2E:** if a rerun at full size lands just above 1.25, record it against FU-003 with its JSON rather than as a regression |
| C-2 | `projectsListRead()` runs once before the first poll on every host, including hosts that are not containers. DEC-003 says "only on a container host, so the non-container run is as before" | Reject | The approved trial (SD-12) has it this way. The assertion on such hosts is unchanged. The read cannot warm anything the first poll depends on: the store keeps no Task cache (E7), and seeding plus the indexing loop have already warmed the OS file cache and the code paths. It follows a user's order (Projects page, then Embedding) and gives FU-001's desktop run a list time to compare. Only DEC-003's wording is broader than the code |
| C-3 | The reset helper recognizes the getter's error by its message text | Reject | It is an existing shared helper used by five suites, which this ticket reuses (DEC-001) rather than duplicating |

### Structural Checks

- **Runtime correctness (category 1): Pass.** The suite starts, tears down cleanly after a failure, and asserts per host as approved.
- **Data contract, spines (categories 2–3): N/A.** Test only, nothing stored.
- **Ownership (category 4): Pass.** The fixture uses the shared release helper, and the test owns its stated allowance.
- **Dependencies (category 5): Pass.** The test imports the product's `runsInContainer` and an existing helper. No source edges changed.
- **Interfaces, files and naming (categories 6–8): Pass.** The header, constants and test name state the per-host rule.
- **Legacy and cleanup (categories 9–10): Pass.** The stale getter call and the write-only counters are gone.
- **Tests and readiness (category 11): Pass.**
  - The evidence for AC-001, AC-002, AC-003 and AC-005 is complete. AC-004 is checked by reading the diff, with desktop timing in FU-001.
  - API/E2E owns its independent choice of tests and the broader validation, reusing the unchanged results.

### Review Scorecard

All 11 categories score 10 (categories 2 and 3 are N/A). Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

Added **FU-003** (not urgent): the container allowance against five full-size runs, for the Project Task Manager's decision via the Solution Designer. FU-001 (desktop timing) and FU-002 (the wording of the second question) stand.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
