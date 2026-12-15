# Code Review Report — autobyteus-108 / Task 98 Round 13 `agent-runtime-node-installs-tests`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- Review Entry Point: `Implementation Review`, round 1. Scope: `Full Review` of `e6a31694c9..d875776dd1` outside `tickets/`. That is one test-support file, +4 −1, in commit `a73084b7e9`.
- Trigger: the user's standing rule DEC-004 requires an independent code review before merge. The user chose this review; it is not a reclassification. The ticket is urgent: it fixes the largest group of base failures in Round 12's FU-001.
- Reviewed:
  - Ticket documents: `requirements-doc.md` (DEC-002, DEC-003), `design-spec.md` (SR-002), `design-review-report.md` (ARCH-REV-001 Pass), `implementation-handoff.md` (IR-001), `follow-ups.md` (FU-001).
  - Evidence:
    - IMP-03/05: the files before and after
    - IMP-06: six mutants
    - IMP-07: the startPath probe
    - IMP-08: a view with no runtimes installed
    - IMP-09/10: the other files and the folder
    - IMP-11: the whole unit suite compared case by case
    - IMP-12 and IMP-15
  - Code:
    - `harness()` in `node-installs-fixtures.ts`
    - `AgentRuntimeNodeInstalls.open()` (`agent-runtime-node-installs.ts:93–104`)
    - `findCommandOnPath` (`runtime-shim.ts:39`)
    - the production `startPath` (`prepare-agent-runtime-node-installs.ts:18`)
    - every importer of the fixtures file
- Classification: Small / Low. Confirmed: a test-support change with no change under `src`.

### Use Cases And Behavior Basis

- **The defect.** `open()` records every agent runtime that `findCommandOnPath` finds on `dependencies.startPath` as an image copy, and writes a shim for it. In production, `startPath` is the process `PATH`, as it should be. The harness, though, added the machine's `/usr/bin` and `/bin`. In an AutoByteus image those folders contain codex, claude and grok, so those runtimes entered 14 cases that never created them. The cases depended on the host, so the fault was in the test, not in the product.
- **The fix.** `startPath` is now `[imageBin, systemBin]`, and both folders are created under the harness's own `mkdtemp` root:
  - `systemBin` stays empty.
  - The folder is removed together with the root.
  - `startPath` is used only at `:96`.
  - Shell scripts start with an absolute shebang, so nothing else needed the system folders. The 26 of 26 result confirms this.
- **No coverage was lost.** No case or `src` file changed.
  - `node-installs-files.test.ts` imports only `fakeNodeTarball` and `script` from the fixtures, not `harness`, so it is unaffected (12 of 12).
  - `agent-runtime-node-policy.test.ts` is untouched (13 of 13).
  - The real lookup is still tested by its own case, "finds an image copy on the start PATH, never the store's own bin": scratch mutant M5 (first folder only) fails it. This follows DEC-003.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | The empty `systemBin` changes no result: M4 (`[imageBin]` alone) passes 26 of 26 | Reject | DEC-002 keeps a second folder so the `PATH` keeps its multi-folder shape, which makes the lookup walk past the image folder as it does on a real machine. The design decided this, the comment explains it, and it costs two lines. It is not dead code |
| C-2 | The whole-suite comparison lists 3 "newly failing" cases | Reject (this ticket) | They are the `user-file-routes` ETag cases F9, F13 and F15. That file is a known flake (autobyteus-55 FU-009): run alone, 3 to 5 cases fail each time, a different set each run. The file does not use the harness |
| C-3 | `application-framework-boundaries` timed out once under full-suite load at the base | Reject (this ticket) | Alone it takes 1.7 s and passes 3 of 3 runs (IMP-04b). Recorded as FU-001, not urgent |

### Structural Checks

- **Runtime correctness (category 1): Pass.**
  - Target file: 14 failed and 12 passed before, 26 of 26 after.
  - IMP-07: all 35 stores the harness built searched only folders under their own temporary root. The positive control, with the base's `PATH`, found 70 folders outside it.
  - IMP-08: in a private mount namespace without the runtimes, 26 of 26 pass with and without the change, and the machine's `/usr/bin` is unchanged. So the change makes the tests behave as they would on a machine without those runtimes.
- **Data contract and spines (categories 2–3): N/A.** No product code changed.
- **Ownership (category 4): Pass.** The fix is at the harness's `startPath`, the one place where the machine fact entered the tests.
- **Dependencies (category 5): Pass.** No `src` edges. Cycle counts are identical (IMP-12).
- **Interfaces, files and naming (categories 6–8): Pass.** The names and the comment are clear.
- **Legacy and cleanup (categories 9–10): Pass.** The folder is under the temporary root, and nothing is skipped.
- **Tests and readiness (category 11): Pass.**
  - M1–M3 (the base's `PATH`, `/usr/bin` only, `/bin` only) each fail exactly the base's 14 cases.
  - `tests/unit/runtime-management`: 413 of 413.
  - Typechecks at baseline: server production 0 and tests 848 in 275; web production 0 and tests 85 in 35.
  - Catalog, licensing, hygiene, secret gate and scope oracle all pass (exactly the +4 −1 lines).

Source size: no implementation source changed.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001 (the timeout under load) is recorded by the Implementation Engineer and is not urgent.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
