# Code Review Report — autobyteus-114 / Task 98 Round 18 `workspaces-run-history-leaf`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `0c6fd3a63b..04552e6855` outside `tickets/`. That is two paths, +43 −3, in commit `d2357126d8`.
- **Trigger:** the user's standing rule DEC-004 requires an independent code review before merge. The user chose this review; the ticket was not reclassified.
- **Reviewed:**
  - Documents: `requirements-doc.md`, `design-spec.md` (SR-002), `design-review-report.md` (ARCH-REV-001 Pass), `implementation-handoff.md` (IR-001).
  - Evidence: IMP-02 (mutation), IMP-04/05 (affected cases and assemblies), IMP-08 (cycles), IMP-10 (scope, JS byte-identity).
  - Code:
    - the `workspace-manager.ts` diff
    - `compositions/late-application-host.ts` (the one place `useApplicationRunVisibility` is called, `:32`) and both of its callers: `build-studio-server.ts:199` and `start-standalone-application-host.ts:224`
    - `ApplicationRunVisibility.isFolderListed` (`:45`)
    - `readShowApplicationRuns` and `AppConfig.get` (`:457–458`, environment first)
    - every `run-history` import left under `src/workspaces`
    - the new test
- **Classification:** Small / Low. Confirmed: one import is removed, a local type replaces `Pick<ApplicationRunVisibility, "isFolderListed">`, and one composition test is added.

### Use Cases And Behavior Basis

- **The cut changes only types.** `FolderListing` is `Readonly<{ isFolderListed(rootPath: string): Promise<boolean> }>`. That is exactly the one method `WorkspaceManager` calls, and it matches `ApplicationRunVisibility.isFolderListed`. The field, the method `useApplicationRunVisibility` and both callers are unchanged. IMP-10 confirms the emitted JavaScript is byte-identical to the base and to the current `tsc` build.
- **Direction.** `src/workspaces` no longer imports anything from `run-history` (`grep` finds nothing). The composition root, `late-application-host.ts`, already imports both sides. It creates the visibility and hands it to Workspaces, which is where that binding belongs.
- **Why the new test is needed.** Before the cut, nothing checked that the composition hands Workspaces its folder rule: deleting `late-application-host.ts:32` would have broken only behavior. The new test calls the real `createLateApplicationHost` with a recording `useApplicationRunVisibility` and checks:
  - **Identity:** called exactly once, with the very `runVisibility` the host exposes, an `ApplicationRunVisibility`.
  - **Before bind:** with the setting off, the folder is listed, because no application owns it yet.
  - **After bind:** with the setting off, the app's folder is hidden; turning the setting on lists it again. The test reads the setting through the real `AppConfig.get`, which reads the environment first, via `vi.stubEnv`.
  - **After release:** with the setting off, the folder is listed again.

  `afterEach` calls `vi.unstubAllEnvs()`. No singleton is touched, because the test passes its own recording function.
- **The test catches the bug it is for.** With `late-application-host.ts:32` removed, the test fails with "expected 1 call, got 0" (IMP-02).

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | The method and field still say `applicationRunVisibility`, while the type is now `FolderListing` | Reject | Renaming them would touch the composition and both callers for no behavior change, which the design ruled out. The names still describe what is supplied. The type's comment says that run history supplies it |
| C-2 | The local type restates one method of `ApplicationRunVisibility` | Reject | It is Workspaces' own input contract and owns no logic. The composition passes the real class, so the build would fail if the two ever disagreed. This is the same consumer-side pattern as Rounds 9 and 11 |

### Structural Checks

- **Runtime correctness (category 1):** Pass. The JavaScript is byte-identical. The 80 affected cases and the 26 architecture cases pass (IMP-04, IMP-05).
- **Data contract, spines (categories 2–3):** Pass. The folder rule still flows from the composition to Workspaces, unchanged.
- **Ownership (category 4):** Pass. Run history owns the rule, Workspaces declares what it needs, and the composition binds the two.
- **Dependencies (category 5, Principle 11):** Pass.
  - IMP-08 (`--ticket`, exit 0): server `src` goes from 76/113/133 to 75/112/132 pairs, and the totals from 90/225/259 to 89/224/258.
  - `run-history <-> workspaces` is gone at depth 1, and `run-history/services <-> workspaces` at depths 2 and 3.
  - `new reciprocal folder pairs: 0`.
- **Interfaces, files, naming (categories 6–8):** Pass. The type is small and well named, and its comment says why it exists. The test sits beside the other composition tests.
- **Legacy and cleanup (categories 9–10):** Pass. The import is gone, nothing is re-exported, and the environment stubs are undone.
- **Tests and readiness (category 11):** Pass. The required mutation fails as expected, and no existing assertion changed. Both typechecks are at baseline. The catalog, licensing, hygiene and secret gates pass.

Source size: `workspace-manager.ts` grew by 5 lines (+8 −3).

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
