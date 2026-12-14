# Code Review Report — autobyteus-101 / Task 98 Round 8 `module-dependency-r8-devkit-close-timeout`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- Review Entry Point: `Implementation Review`, round 1. Scope: `Full Review` of `0de9c32a7c..49c939b813` outside `tickets/`: four paths under `autobyteus-application-devkit`, in commits `bf1eb1a396` (the tests, at the old module) and `36959d699f` (the move).
- Trigger: the user's standing rule DEC-004 requires an independent code review before merge. This is a review the user chose, not a reclassification.
- Reviewed:
  - `requirements-doc.md` (DEC-001..005, incl. DEC-003 on where the tests go), `design-spec.md` (SR-002), `design-review-report.md` (ARCH-REV-001 Pass)
  - `implementation-handoff.md` (IR-001), `follow-ups.md` (FU-001)
  - evidence IMP-03/04/05b/06a/07/07a/08/09a-c/10a-d/11a/11b and SD-01
  - the code: the new module, all four diffs, every reference to the two names, and each import between `engine/` and `development/`
- Classification: Small / Low (confirmed: a verbatim 27-line move, one import edit, one import replacing the moved lines, and four tests).

### Use Cases And Behavior Basis

- **Verbatim move.** I compared lines 1–27 of the base's `development/development-process-lifetime.ts` with `engine/close-within-timeout.ts` myself and they are `IDENTICAL`; IMP-05b's `cmp` agrees. The new module has no imports.
- **The two importers.**
  - `development-process-lifetime.ts` now has a single import line in place of the moved lines, and does not re-export the names.
  - `autobyteus-engine-controller.ts` changes only the import specifier, to `./close-within-timeout.js`.
- **One definition, no leftover.** `git grep` finds each name defined once, in the new module. The only other references are the two importers and the test file.
- **Direction.** `src/engine/` imports nothing from `development/` (`git grep` finds nothing). The `development → engine` edges already existed, in `standalone-development-session.ts`, so this round adds no new folder direction.
- **Behavior unchanged (UC-001..003).**
  - The function is byte-identical.
  - The devkit suite goes from 117 to 121 tests, all passing; the four new tests account for the difference (IMP-03, IMP-06a).
  - The force-stop, Ctrl-C, SIGTERM and terminal-close cases that run through the moved import still pass.
  - The four new tests passed against the module at its old path before the move (IMP-04, commit `bf1eb1a396`), so the move keeps the behavior they pin.
- **DESIGN.md:504 is still true.** It cites `development-process-lifetime.ts` for not letting a failed terminal write end the close. That code (`ignoreOutputErrors`) stays in the file.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | The shared primitive lives in `engine/` rather than in a neutral folder | Reject | DEC-002 and the design spec chose this home: `development` already depends on `engine`, so the leaf sits in the lower folder without adding a folder. The design review passed it. No supported contract is broken |
| C-2 | The new tests go in `autobyteus-engine.test.mjs` and import `dist/` | Reject | DEC-003: an existing test file that the devkit `test` script already lists, importing the built module, as the other devkit tests do. The test catalog passes (IMP-10b) |
| C-3 | The tests leave `.tmp-tests/` behind, which makes the cycle check exit 2 | Reject (this ticket) | The base behaves the same way, and the folder comes from `application-devkit.test.mjs:16`, which this ticket does not change. Already FU-001, not urgent |

### Structural Checks

- **Runtime correctness (category 1):** Pass. The code is byte-identical and both importers are repointed.
- **Data contract (category 2):** N/A. The change involves no data.
- **Spines (category 3):** Pass. The engine stop path and the development shutdown path are unchanged.
- **Ownership (category 4):** Pass. The close-budget primitive now has its own owner module. The engine no longer borrows it from the development shutdown policy, which keeps its own logic (`waitForDevelopmentShutdown`, `ignoreOutputErrors`).
- **Dependencies (category 5, Principle 11):** Pass.
  - IMP-07 (`--ticket`, exit 0): devkit goes from 12/29/2 to 12/28/1 at depths 1, 2 and 3. Totals go from 94/229/263 to 93/228/262.
  - Gone: `development <-> engine` at each depth. `new reciprocal folder pairs: 0`, `review: no finding`.
  - This equals the design's experiment (SD-01). The new module has no imports, so it cannot close a cycle.
- **Interfaces, files, naming (categories 6–8):** Pass. The names are unchanged. The file is named after its function, and the controller (357 lines) did not grow.
- **Legacy and cleanup (categories 9–10):** Pass. No re-export or shim remains at the old place.
- **Tests and readiness (category 11):** Pass.
  - The four cases pin:
    - that an in-time close leaves no timer pending
    - the timeout's error class, `name` and exact message
    - that another close error passes through as the same object, with no timer pending
    - the 15000 ms default, using mock timers at 14999 ms and then 1 ms more
  - IMP-08: each of six mutations fails its intended case, and the tree is clean after each revert:
    - the timer is never cleared
    - the error is wrapped
    - the default is 10000 ms
    - `name` is not set
    - the message wording changes
    - the timeout rejects with a plain `Error`
  - Devkit build passes. Typechecks are at baseline: web production 0, test files 85/35; server 848/275.
  - SDK verify, test catalog, licensing, hygiene, the scope check and the secret gate all pass.
  - Node 22 prints a MockTimers ExperimentalWarning, which is harmless.

Source size: no source file grew.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001 (the `.tmp-tests/` scratch folder) was already recorded by the Implementation Engineer and is not urgent.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
