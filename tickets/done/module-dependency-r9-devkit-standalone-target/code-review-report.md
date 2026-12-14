# Code Review Report — autobyteus-103 / Task 98 Round 9 `module-dependency-r9-devkit-standalone-target`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- Review Entry Point: `Implementation Review`, round 1. Scope: `Full Review` of `2bd95c6998..010573ab59` outside `tickets/`. That covers two paths under `autobyteus-application-devkit`, in commits `6d6ad36c94` (tests run against the module before its type changed) and `094187f893` (the type change).
- Trigger: the user's standing rule DEC-004 requires an independent code review before merge. The user selected this review; the work was not reclassified.
- Reviewed:
  - `requirements-doc.md` (DEC-001..005), `design-spec.md`, and `design-review-report.md` (ARCH-REV-001 Pass)
  - `implementation-handoff.md` (IR-001) and `follow-ups.md` (empty)
  - evidence IMP-03b/04/05d/06a-c/07/08/11a and SD-01
  - the code: the resolver, both diffs, its three callers, `ApplicationDevelopmentProjectState`, and every import of `standalone/`
- Classification: Small / Low. I confirmed it: one import is removed, one input type is narrowed, and five tests are added.

### Use Cases And Behavior Basis

- **The change is type-only.** The function body did not change: the paths, the `dev` refusal and its message, and `Object.freeze` are all the same. IMP-05d hashes all 100 emitted files before and after the change. All 50 `.js` files are identical; only `standalone-application-target.d.ts` differs.
- **The narrow type matches what the resolver reads.** The resolver reads `input.state.manifest.id` (in both modes) and `input.state.outputPackageRoot` (in `start`). `StandaloneTargetProjectState` lists exactly those two fields, read-only.
- **The callers are unchanged and still type-check:**
  - `commands/start.ts:34`
  - `commands/config.ts:100`
  - `development/standalone-development-session.ts:61`

  Each passes the full `ApplicationDevelopmentProjectState`, which has `manifest: ApplicationSourceManifest` and `outputPackageRoot: string`, so it can be assigned to the narrow type. IMP-08 D1 and D2 show the other direction too: renaming a field or changing its type in the narrow type breaks the build at all three callers. Any drift is therefore caught at compile time.
- **Direction.** `src/standalone/` now imports nothing but `node:path`: it is a leaf. It is imported by `commands/` (two files) and `development/` (one file), and nothing it imports points back.
- **Behavior is pinned (UC-001..003).** The five `standalone target:` cases cover:
  - `start` defaults, with absent and `null` overrides
  - each `start` override on its own and both together, and relative overrides resolved against the working directory
  - `dev` paths
  - the `dev` refusal for a package root, a data dir, and both
  - the frozen result in both modes

  The cases passed before the type change (IMP-04, 5/5) and after it (IMP-06a). The devkit suite went from 121 to 126 tests, 0 skipped (IMP-03b, IMP-06b). `test:engine-config` passed 33 of 33 before and after.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | The narrow type restates two field names that `ApplicationDevelopmentProjectState` also declares: a second owner of the state's shape? | Reject | It is the resolver's own input contract, not a copy of the state. It owns no fact, value or logic. The design chose it (Rejection Log: `Pick<…>` keeps the import; moving the state type adds files and keeps the pair). IMP-08 D1 and D2 show the compiler keeps the two in agreement |
| C-2 | The design's example says `export type`, but the implementation does not export it | Reject | The design gave the code "for example", and no caller names the type. Leaving it unexported keeps the public surface smaller, and the emitted `.d.ts` still describes the parameter |
| C-3 | `dev` treats an empty-string override as absent (`\|\|`), while `start` resolves `''` to the working directory (`??`) | Reject (this ticket) | This behavior was there before the change, which did not touch it. The CLI is the supported entry, and it does not pass empty strings as a normal case. No supported scenario is affected |
| C-4 | The devkit tests leave `.tmp-tests/` behind | Reject (this ticket) | Already a known follow-up (autobyteus-49) and unchanged here |

### Structural Checks

- **Runtime correctness (category 1):** Pass. The emitted JavaScript is identical.
- **Data contract (category 2):** Pass. The resolver's input contract now states exactly the two facts it uses.
- **Spines (category 3):** Pass. The `start`, `config` and `dev` paths are unchanged.
- **Ownership (category 4):** Pass. The standalone module owns its target paths and its own input contract. It no longer depends on the development folder's state type for two fields.
- **Dependencies (category 5, Principle 11):** Pass.
  - IMP-07 (`--ticket`, exit 0): devkit goes from 12/28/1 to 12/27/0 at depths 1–3. The totals go from 93/228/262 to 92/227/261. `development <-> standalone` is gone at each depth, `new reciprocal folder pairs: 0`, and the result is `review: no finding`. This matches SD-01.
  - Devkit `src` now has no reciprocal folder pairs at all.
- **Interfaces, files, naming (categories 6–8):** Pass. The function signature is the same apart from the narrower parameter, the type's name says what it is, and the file grew by 5 lines.
- **Legacy and cleanup (categories 9–10):** Pass. The old import is removed, and nothing is left behind or re-exported.
- **Tests and readiness (category 11):** Pass.
  - IMP-08 made eleven changes to the resolver's behavior. Each made its named case fail, and each was reverted with the tree left clean. Examples:
    - a renamed default or `dev` path
    - the refusal checking only one override
    - a changed refusal message
    - a result that is not frozen
    - an override that is not made absolute
    - a local id that is not the manifest id
  - The test path under `os.tmpdir()` is only a string; nothing is created.
  - The placement follows DEC-003: an existing file that the test script already lists, so neither the catalog nor the script changed.
  - The typechecks match the baseline: web has 0 production errors and 85 test-file errors in 35 files; the server has 848 in 275.
  - SDK verify, the test catalog, licensing, hygiene, the scope check (IMP-11a: two paths only) and the secret gate all pass.

Source size: the only source change is +7/−2 in a 46-line file.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
