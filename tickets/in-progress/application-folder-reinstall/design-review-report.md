# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved, SR-001)
- Upstream Investigation Notes: `investigation-notes.md` (E1–E13)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-003, commit `6cdaf96a21`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001–FU-003); `evidence/SD-01` to `SD-05`
- My evidence: `evidence/AR-01-probe-fix.diff`, round 1; now contained in SD-01 with one difference
- Relevant Solution Revision IDs: SR-001–SR-003
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-003, the revision for AR-001, AR-002 and AR-003
- Prior Review Round Reviewed: ARCH-REV-001 (Fail 9.6)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: base `9e355bd872`. I applied the new SD-01 in a scratch worktree, built it and compared it with the old SD-01 plus my fix. It also merges into the current `origin/personal` (`c11a400ab9`) without a conflict. S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`. Architectural risk: `Low`.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the user's standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Every blocking `Design Impact` finding is traceable to a requirement: N/A, no blocking finding.
- Use cases missing from the design: none found.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (install again) | Changed | Pass | Dialog, command service; ALL-162-01 on a built server | Pass | Confirmed | None |
| UC-002 (broken folder) | Changed | Pass | `validatePackageRoot` runs before anything changes; ALL-162-01 | Pass | Confirmed | None |
| UC-003 (Reload, folder gone) | Changed | Pass | ALL-162-02; my probe, also after a restart | Pass | Confirmed | None |
| UC-004 (reload of one application) | Changed | Pass | ALL-162-02: 409 with code and text, also when `applications/` is missing | Pass | Confirmed | None |
| UC-005 (Remove, folder gone) | Changed | Pass | API-31; ALL-162-02 after a restart | Pass | Confirmed | None |
| UC-006 (application taken out) | Passing through | Pass | API-31 | Pass | Confirmed | None |
| UC-007 (other installs) | Passing through | Pass | Existing suites | Pass | Confirmed | None |
| UC-008 (container suite) | Changed | Pass | 4 of 4 in this container | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-trial.diff` | Pass | Pass | Pass | Pass | Pass | None |
| `evidence/SD-02` to `SD-05` | Pass | Pass | Pass | Pass. My typecheck and cycle totals are the same | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec, "Current State And Health" | None |
| Root cause explicit | Pass | Three owners were never asked (E1, E2, E10) | None |
| Decision explicit | Pass | DEC-001–DEC-008 | None |
| Decision supported | Pass | E1–E13 | None |

### The three points of round 1

1. **DEC-001 and DEC-002 (ask, then replace): accepted.** This gives Ryan what he asked for, and it is the rule AutoByteus already has for a package file. Without an answer nothing changes, which also meets the Task's text.
2. **DEC-005 (Reload keeps the keys when the folder is gone): accepted.** Its reason now holds after a restart too.
3. **The check sits in `ApplicationCatalogTransitionService`: accepted.** Both reloads pass there, and it runs before anything is stopped. In the scan, one missing folder would stop the other packages.

## Data Contract Verdict

`Pass`. The code `APPLICATION_ALREADY_INSTALLED` and its fields exist. The new sender fills them as described.

## Persisted-Data Transition Verdict

`N/A`. No stored shape changes.

## Spine Inventory Verdict

`Pass`. DS-001 to DS-005 match the code in call order.

## Boundary Encapsulation Verdict

`Pass`. The transition asks the bundle service, which asks the registry it already owns.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. The path check, the Replace question and the reload are reused.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem |
| --- | --- | --- | --- | --- |
| "Can a package be read from this folder" | `application-import-path.ts` | One owner | Yes | None |
| "Whose folder is this" | `ApplicationPackageRegistryService` | One owner | Yes | None |
| Install state of a folder | `ApplicationPackageCommandService` | One owner | Yes | None |
| "Which applications does AutoByteus know" | `ApplicationStorageLifecycleService` | One owner; the transition filters by package | Yes | None |

## Dependency Graph Verdict

`Pass — deviation recorded, reason holds`. `check.mjs`: pairs 75 / 217 / 248, 0 new. It lists one new edge inside the existing cyclic group: `application-orchestration/services → application-bundles/utils`. The design records it as accepted. I checked the reason: `application-bundle-identity.ts` has no imports, so no import cycle passes through it, and it owns the ID format. Orchestration already imports from application-bundles.

## Interface Boundary Verdict

`Pass`. `POST …/backend/reload` keeps its contract row.

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`Pass`.

## Shared Structure Tightness Verdict

`Pass`.

## File Responsibility Mapping Verdict

`Pass`.

## Subsystem / Folder / File Placement Verdict

`Pass`. The one new file is a test fixture beside the others.

## Removal / Decommission Completeness Verdict

`Pass`. The unused code of E7 goes.

## Legacy / Backward-Compatibility Verdict

`Pass`.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One change, then the docs | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. Exact diff and an example answer.

## Design Walk Verdict

`Pass`. The walk of UC-005 now covers the restart.

### What I ran in round 2, on the new SD-01

| Check | Result |
| --- | --- |
| Comparison with the old SD-01 plus my fix | The filter by package moved from the storage owner to the transition; one parameter has a new name; one new unit test. Nothing else |
| Build, `pnpm typecheck` | PASS: production 0, tests 711 in 242 |
| 213 server test files: application units, integration, E2E, architecture, container suite | 209 passed, 4 skipped, 0 failed; 1415 tests passed |

`application-update-reaches-agents.e2e.test.ts`, which failed once in round 1, passed.

From round 1, on code that did not change since: the 282 web tests, the path check as a user who is not root, and my probe on a built server.

### Not run by me

The dialog in a browser, the thirteen faults of SD-05, the secret scan, the old tests on the base, and anything on macOS or Windows.

## Material Premise Validation

| Premise | Trigger | Traced to | Result |
| --- | --- | --- | --- |
| The node restarts while a package folder is gone, and the user then removes the package | The user moves or deletes the folder, the app or computer is restarted, the card's Remove is pressed | Startup builds the catalog without the applications; `remove` finds none in the live catalog, so none counts as gone | `Reachable`, reproduced |
| `backend/reload` is called for an application whose package folder is gone | A documented REST route, an owner action | `reloadAndReenter` | `Reachable` by a direct call, as UC-004 now says |

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Pass**

## Findings

None. AR-001, AR-002 and AR-003 are resolved; see ARCH-REV-002 in the revision record.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | |
| 2 | `Data Contract And Persisted Data` | 10 | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 10 | |

- Overall: **10** (average of eleven categories). Categories 1, 7 and 11 rise because their findings are resolved. I scored 5 and 6 again, because their sections changed. The others are carried from ARCH-REV-001.

## Classification

`N/A` (Pass).

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- **Suggestion, not a finding:** the Replace question says "Its data and settings are kept". If the folder no longer holds one of its applications, Replace removes that application and its keys, as Reload does today.
- **Unknown:** the cause of the "transition and rollback failed" text (E3, FU-001), and the trigger of the one test failure of round 1 (E13, FU-003).
- **A small slip:** `requirements-doc.md` still names the evidence as E1–E9; it now goes to E13.

## Latest Authoritative Result

- Review Decision: **Pass**
- Material-Premise Gate: Pass
- Score: overall 10 / 10; no category below 10
- Notes: no open finding. Escalation: as the design says, if the check would have to move into the scan, or if a folder install's identity had to change.
