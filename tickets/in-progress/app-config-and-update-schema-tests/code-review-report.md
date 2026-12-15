# Code Review Report — autobyteus-110 / Task 98 Round 15 `app-config-and-update-schema-tests`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `243af4955b..b70bc6ccb5` outside `tickets/`: two test files, +42 lines, no deletions. The product commits are `0c2b25fa85` and `6d66a29b1c`. HEAD contains `origin/personal` (`243af4955b`, re-fetched).
- **Trigger:** the user's standing rule DEC-004 requires an independent code review before merge. The user chose this review; it is not a reclassification.
- **Reviewed:**
  - Ticket documents:
    - `requirements-doc.md`
    - `design-spec.md` (SR-002, including its Rejection Log)
    - `design-review-report.md` (ARCH-REV-001 Pass; AR-001 Low, wording)
    - `implementation-handoff.md` (IR-001)
  - Evidence:
    - base runs: IMP-04a–d
    - final targets: IMP-06b
    - mutants: IMP-07/07b
    - boundaries: IMP-08b
    - uid 65534: IMP-10b
    - suite comparison: IMP-12b
  - Code:
    - both test diffs
    - `agent-runtime-node-policy.ts` (exports) and its four importers
    - `UpdateAutomationSettingsService` (`deps` and the policy reads at `:83` and `:97`)
    - the schema test's singleton setup
    - `AppConfig.discardRetiredSettings` and `environment-assignment-file.ts` (the writer)
    - the `fs` imports of the test and of the writer
    - the `afterEach` hooks of `app-config.test.ts`
- **Classification:** Small / Low. Confirmed: test-only, with no `src` or assertion edit.

### Use Cases And Behavior Basis

- **Schema case (UC-001).**
  - On an AutoByteus image, the policy reports "node installs, checks on" by design (autobyteus-344). The case expects an ordinary node, so it failed on the image whatever the uid (IMP-04a, 04c).
  - The test reaches `UpdateAutomationSettingsService` as a singleton through GraphQL, so it cannot use the service's `deps` injection. A `vi.mock` of the policy module is the test's seam (design, Rejection Log).
  - The mock spreads `importOriginal()` and replaces only `installsAgentRuntimesByDefault` and `checksAgentRuntimes`. Those are the two answers the service reads (`:83`, `:97`), and the other exports stay real. This resolves AR-001 with the narrower comment, and the comment points to the tests that cover the image defaults.
- **AppConfig case (UC-002).**
  - Root ignores the `0o400` mode, so removing the retired key wrote the file and the case failed.
  - The module-level probe writes a `0o400` file. It answers `true` only where that write succeeds: root, or a process with `CAP_DAC_OVERRIDE`. `finally` always removes the probe folder.
  - Only then does `refuseWritesWhereModeIsIgnored` spy on `fs.writeFileSync`, and only for the case's `.env`. It throws the `EACCES` that an ordinary user's `open` returns, and passes every other write to the original.
  - The writer, `removeEnvironmentAssignmentFromFile`, calls `fs.writeFileSync(configFile, …)` on the default `node:fs` object. That is the same object the test spies on, so the exact-path comparison matches.
  - The case lifts the spy right after `initialize()`. If `initialize()` threw, the `afterEach` at `:79–80` (`vi.restoreAllMocks()`) would still lift it; M6 confirms this.
- **Ordinary user, ordinary machine (UC-003).** As uid 65534 the probe is off, so the real `chmod` decides. The schema mock gives the answer the machine would give. Both files pass 52 of 52 (IMP-10b).
- **No assertions changed.** Both diffs only add lines.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | No case pins the spy's exact-path match: M7, a spy that refuses every write, still passes 47 of 47 | Reject | During `initialize()` the only write is to the `.env`, so a broader refusal gives the same result there. IMP-08b checks the boundary directly: one exact refusal, a real sibling write, and the original writer restored. The narrow match is the safer form and costs nothing |
| C-2 | Only two policy answers are stood in, while `agentRuntimeInstallMode` and `isTemporaryComputer` stay real | Reject | These two are not read on this case's path. M3 shows the case needs only the two that are mocked. The comment now says exactly that (AR-001) |
| C-3 | The stand-in error says `syscall: "open"` | Reject | This matches what a real `writeFileSync` on a `0o400` file reports, and the code under test only catches and logs it |
| C-4 | The ETag cases (F3, F9, F11, F14) differ between runs | Reject (this ticket) | A known flake family (autobyteus-55 FU-009), not in these files. The web-codegen red is unchanged and already known |

### Structural Checks

- **Runtime correctness (category 1): Pass.**
  - Both target cases fail on the base and pass after (IMP-12b: 2 fixed, 0 failing after). The final targets pass 52 of 52 as root and as uid 65534.
  - The suite goes from 6 to 4 failures. Nothing new fails outside the flake family.
- **Data contract, spines (categories 2–3): N/A.** No product code changed.
- **Ownership (category 4): Pass.** Each stand-in sits at the point where the machine fact enters its test: the policy module for the schema case, and the one `.env` write for the AppConfig case. The real image-default and policy tests keep their own coverage.
- **Dependencies (category 5): Pass.** No `src` edges, and 0 new cycle pairs (IMP-13b).
- **Interfaces, files, naming (categories 6–8): Pass.** The names say what each piece does, and the comments say why.
- **Legacy and cleanup (categories 9–10): Pass.** The probe folder is always removed and the spy is always lifted.
- **Tests and readiness (category 11): Pass.**
  - Mutants that should fail do fail:
    - M1 (mock removed) and M2 (mock answers `true`) each fail exactly the schema case.
    - M4 (helper never called) and M5 (probe forced off as root) each fail exactly the AppConfig case.
  - Controls that should pass do pass: M3 (mock reduced to two answers) and M6 (`afterEach` lifts the spy).
  - Typechecks are at baseline. The catalog, licensing, hygiene, scope and secret gates all pass.

Source size: no implementation source changed.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
