# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved, SR-001)
- Upstream Investigation Notes: `investigation-notes.md` (E1–E9)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-002, commit `743b98f541`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001); `evidence/SD-01` to `SD-05`
- My evidence: `evidence/AR-01-probe-fix.diff`, on top of SD-01
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: the SR-002 package
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: base `9e355bd872`. I applied SD-01 in a scratch worktree and built it. `origin/personal` is now `9ed7d842ee`; SD-01 merges into it without a conflict. S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`. Architectural risk: `Low`.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the user's standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Every blocking `Design Impact` finding is traceable to a requirement: Yes (REQ-004, REQ-005).
- Use cases missing from the design: Remove after the node was restarted without the folder, a path of UC-005 (AR-002).

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (install again) | Changed | Pass | Dialog, command service; ALL-162-01 on a built server | Pass | Confirmed | None |
| UC-002 (broken folder) | Changed | Pass | `validatePackageRoot` runs before anything changes; ALL-162-01 | Pass | Confirmed | None |
| UC-003 (Reload, folder gone) | Changed | Pass | ALL-162-02; my probe, also after a restart | Pass | Confirmed | None |
| UC-004 (reload of one application) | Changed | Fail | My probe: 500 when `applications/` is missing | Pass | Confirmed | AR-001, AR-003 |
| UC-005 (Remove, folder gone) | Passing through | Fail | My probe: after a restart the key stays | Pass | Confirmed | AR-002 |
| UC-006 (application taken out) | Passing through | Pass | API-31 | Pass | Confirmed | None |
| UC-007 (other installs) | Passing through | Pass | Existing suites | Pass | Confirmed | None |
| UC-008 (container suite) | Changed | Pass | 4 of 4 in this container | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-trial.diff` | Pass | Pass | Pass | Pass | Pass | See findings |
| `evidence/SD-02` to `SD-05` | Pass | Pass | Pass | Pass. My typecheck and cycle totals are the same | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec, "Current State And Health" | None |
| Root cause explicit | Pass | Two owners were never asked (E1, E2) | None |
| Decision explicit | Pass | DEC-001–DEC-007 | None |
| Decision supported | Fail for one sentence of DEC-005 | See AR-002 | AR-002 |

### The three points you asked about

1. **DEC-001 and DEC-002 (ask, then replace): accepted.** This gives Ryan what he asked for, and it is the rule AutoByteus already has for a package file. Without an answer nothing changes, which also meets the Task's text.
2. **DEC-005 (Reload keeps the keys when the folder is gone): the decision is accepted.** Its reason holds only until the node restarts: AR-002.
3. **The check sits in `ApplicationCatalogTransitionService`: accepted.** Both reloads pass there, and it runs before anything is stopped. In the scan, one missing folder would stop the other packages.

## Data Contract Verdict

`Pass`. The code `APPLICATION_ALREADY_INSTALLED` and its fields exist. The new sender fills them as described. The REST status is AR-001.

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

## Dependency Graph Verdict

`Pass`. `check.mjs` on SD-01: pairs 75 / 217 / 248, 0 new; review: no finding. The one new edge exists between folders that already import each other.

## Interface Boundary Verdict

`Fail`. `POST …/backend/reload` does not keep its contract row: AR-001.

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

`Fail`. The walk of UC-005 cites API-31, which removes the package without a restart: AR-002.

### What I ran

| Check | On | Result |
| --- | --- | --- |
| Install, build | SD-01 | exit 0 |
| Probe on a built server: `applications/` missing; restart without the folder; Reload; folder back; Remove after a restart | SD-01 | AR-001, AR-002 and the last point of AR-003. The rest is as designed: nothing is lost, and Reload works when the folder is back |
| The path check as a user who is not root | SD-01 with my first fix | "AutoByteus is not allowed to read <path>", for the folder and for `applications/` |
| `pnpm typecheck` | SD-01 with my fix | PASS: production 0, tests 711 in 242 |
| 213 server test files: application units, integration, E2E, architecture, container suite | SD-01 with my fix | 208 passed, 4 skipped, 1 failed (below) |
| Web: `components/applications`, `stores/__tests__/app-catalog` | SD-01 with my fix | 30 files, 282 tests passed |

The one failure is `application-update-reaches-agents.e2e.test.ts` (AC-001, AC-002): after a restart a conversation was `ORPHANED`, not `ATTACHED`. The file passed in the full run just before, with an earlier form of my fix, and in three repeats afterwards. It updates packages and never removes one, so my fix does not touch its path. I do not know the cause, and I did not run it on the base.

### Not run by me

The dialog in a browser, the nine faults of SD-05, the secret scan, the old tests on the base, and anything on macOS or Windows.

## Material Premise Validation

| Premise | Trigger | Traced to | Result |
| --- | --- | --- | --- |
| The node restarts while a package folder is gone, and the user then removes the package | The user moves or deletes the folder, the app or computer is restarted, the card's Remove is pressed | Startup builds the catalog without the applications; `remove` finds none in the live catalog, so none counts as gone | `Reachable`, reproduced |
| `backend/reload` is called for an application whose package folder is gone | A documented REST route, an owner action | `reloadAndReenter` | `Reachable` by a direct call only. The devkit does not get there: AR-003 |

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Fail** (`Design Impact`): two `Medium` findings and one `Low`. The approach is right, and both fixes are small. `evidence/AR-01-probe-fix.diff` has them with tests.

## Findings

### AR-001 — A reload over REST answers 500 when `applications/` is missing (`Medium`, category 7)

- **Contract:** the design says `backend/reload` answers 409 `{ detail, code }` when the folder is gone or unreadable. REQ-004 covers every folder that cannot be read, and UC-003 names a missing `applications/`.
- **What happens:** the answer is 500 without a `code`. `validateApplicationPackageRoot` throws a plain `Error`, and the new mapping knows only `ApplicationPackageError`. Nothing is lost, and the text is right. GraphQL is fine, because it treats every error as a refusal.
- **Protects:** REQ-004, AC-006, AC-007.
- **Required update:** throw `ApplicationPackageError` with `APPLICATION_PACKAGE_REFUSED` there, and test the route for this case. Add `S/docs/modules/application_backend_api_gateway.md` to "Docs": it describes this route and does not name the 409.

### AR-002 — Remove leaves the saved keys behind after a restart without the folder (`Medium`, category 11)

- **Requirement:** REQ-005 says Remove works without the folder and takes the keys. DEC-005 rests on it: "so none is left behind".
- **What happens:** I moved the folder, restarted the node and removed the package. Remove answered "ok", and the key was still in the vault. After the restart the catalog no longer lists the application, so the transition does not see it as gone. The package is then no longer in the list, so the user cannot remove the key there.
- **Why it belongs here:** Remove already did this before the change, which does not touch that code. But until now Reload deleted the keys in this situation. With DEC-005 Remove is the only way left.
- **Cause:** "gone" is computed from the live catalog alone. The storage owner also knows the applications of a package that the catalog does not list.
- **Protects:** REQ-005, AC-008, DEC-005.
- **Required update:** for a removal, the transition also counts the package's stored applications as gone. It asks `ApplicationStorageLifecycleService`, which owns the list of known applications, for those of this package. Add the restart to AC-008 and to the walk of UC-005.
- **Note on my fix:** it adds one import, `application-storage/services → application-bundles/utils`. No new pair arises, but `check.mjs` lists it as a new edge inside the existing cyclic group, which needs a recorded disposition. A home without that edge is fine too.
- **Not part of this:** autobyteus-39 FU-007, an application that disappears from its package while the node is stopped and is never removed.

### AR-003 — UC-004 names a caller that does not get there (`Low`, category 1)

- **Where:** `requirements-doc.md`, UC-004: "A developer's devkit reloads one application … whose package folder is gone."
- **What the code does:** the devkit writes the package folder first, then reloads the package through GraphQL, and only then calls `backend/reload`. A direct call of the documented route is the real trigger. The check there is still right.
- **Also:** after a restart without the folder, the catalog no longer lists the application, and the route answers 200 with `QUARANTINED`, as before. Nothing is lost.
- **Required update:** correct the actor, and limit the contract row to an application the catalog lists.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-003 |
| 2 | `Data Contract And Persisted Data` | 10 | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 8 | AR-001 |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 8 | AR-002 |

- Overall: **9.6** (average of eleven categories). Categories 7 and 11 are below the bar of 9.5.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- **Suggestion, not a finding:** the Replace question says "Its data and settings are kept". If the folder no longer holds one of its applications, Replace removes that application and its keys, as Reload does today.
- **Unknown:** the cause of the "transition and rollback failed" text (E3, FU-001), and of the one intermittent test failure above.

## Latest Authoritative Result

- Review Decision: **Fail**
- Material-Premise Gate: Pass
- Score: overall 9.6 / 10; category 1 is 9.5 (AR-003), category 7 is 8 (AR-001), category 11 is 8 (AR-002)
- Notes: next round, I compare the new SD-01 with SD-01 plus AR-01 first.
