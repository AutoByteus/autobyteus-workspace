# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved)
- Upstream Investigation Notes: `investigation-notes.md` (E1–E13)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-002, commit `d340d4c8d3`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001–FU-006); `evidence/SD-01` to `SD-05`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: the SR-002 package
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: base `952947ea34`, which is still `origin/personal`. I applied `evidence/SD-01-trial.diff` (74 files, +384/−673) in a scratch worktree and built it. S = `autobyteus-server-ts`. All other paths are in this ticket folder.

## Routing Classification Review

- Task size: `Small`. Architectural risk: `Low`.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing user rule for the improvement rounds. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Every prospective blocking `Design Impact` finding is traceable to a requirement: N/A, no blocking finding.
- Use cases missing from the design: none found.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (interfaces show only what is used) | Changed | Pass | Compiler search for who sets each option of the touched files | Pass | Confirmed | None |
| UC-002 (applications) | Passing through | Pass | Only GraphQL calls `importApplicationPackage`, and its `sourceKind` has one value; suites | Pass | Confirmed | None |
| UC-003 (update checks) | Passing through | Pass | Source diff, emitted JavaScript, suites | Pass | Confirmed | None |
| UC-004 (tool notices) | Passing through | Pass | Source diff; the new retry test catches T01–T03 (SD-05) | Pass | Confirmed | None |
| UC-005 (edited packages, skills, MCP servers, media) | Passing through | Pass | Read of both kind lists and of the media file names; suites | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-trial.diff` | Pass | Pass | Pass | Pass | Pass | None |
| `evidence/SD-02-measure.log` | Pass | Pass | Pass | Pass. My typecheck, cycle and option results are the same | Pass | None |
| `evidence/SD-03-test-files.txt` | Pass | Pass | Pass. No suite that names a touched source file is missing | Pass | Pass | None |
| `evidence/SD-04`, `SD-05` | Pass | Pass | Pass | Pass. My run gives the same totals as SD-04 | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass | FU-003 has one wrong sentence | Pass | AR-001 |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | Code that production does not use | None |
| Decision explicit | Pass | DEC-001–DEC-009 | None |
| Decision supported | Pass | E1–E13 | None |

### The three points you asked about

1. **DEC-006 (the registry's `diagnostics` and `refreshedAt` go): accepted.** `getRegistrySnapshot` has three readers, all in `application-bundle-service.ts`, and they use only `packages`. So nobody ever saw these messages, and removing them changes nothing for the user. One supporting statement is wrong: AR-001.
2. **DEC-007 (`forgetProcessInstance` replaces `resetInstance`): accepted.** The helper throws for a class without `instance`. I made it do nothing: 31 tests in 4 of the 15 suites that use it then failed. So those tests need it, and it does its work.
3. **DEC-004 (the options that stay): accepted.** My own search gives the same options as SD-02. Each one that only tests set is a neighbouring object, as E8 says. The options nobody sets are gone.

## Data Contract Verdict

`N/A`. No file format, GraphQL schema or REST route changes. The label `tool_list_update_notice` (DEC-005) has no reader: a search over the repository outside `tickets` finds none.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

`N/A`. The runtime paths are unchanged.

## Boundary Encapsulation Verdict

`Pass`. Each module's interface only shrinks.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. `AGENT_PACKAGE_DEFINITION_KINDS` and `UPDATE_NOTIFICATION_KINDS` replace the copies in the touched files, in the same order.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem |
| --- | --- | --- | --- | --- |
| Kinds of update notifications | `update-notification.ts` | One list | Yes | None |
| Kinds of definitions a package has | `agent-package-definition-types.ts`; an old copy in `api/rest/definition-avatars.ts:17` | One list | No | AR-002 |
| "What is wrong with an application package" | The catalog's diagnostics | One owner | Yes for a broken application. For a missing or unreadable package folder, no code says anything | AR-001 |

## Dependency Graph Verdict

`Pass`. `check.mjs` against the commit before the change: pairs 75 / 217 / 248, 0 new; review: no finding.

## Interface Boundary Verdict

`Pass`. The typecheck gate passes, so no removed member has a user.

## Subsystem / Capability-Area Allocation Verdict

`N/A`.

## Reusable Owned Structures Verdict

`Pass`.

## Shared Structure Tightness Verdict

`Pass`. The snapshots and option types lose only members nobody uses.

## File Responsibility Mapping Verdict

`Pass`. No file changes its responsibility.

## Subsystem / Folder / File Placement Verdict

`Pass`. The one new file is a test helper, in `S/tests/helpers`.

## Removal / Decommission Completeness Verdict

`Pass`. I ran the searches for unset options, constant arguments, branches that cannot run and unused files on the touched area. Every remaining hit fits E8. No unused name is left in the touched files, in either config.

## Legacy / Backward-Compatibility Verdict

`Pass`. No alias and no re-export.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One commit, then the checks of the design's sequence | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. Exact diff and line-level list.

## Design Walk Verdict

`Pass`. REQ-003 holds: SD-05 shows no fault that only the base's tests catch. I read the faults and their log; I did not repeat them.

### What I ran, all on SD-01

| Check | Result |
| --- | --- |
| Install, build, `pnpm typecheck` | PASS: production 0, tests 711 in 242 (the baseline) |
| Emitted JavaScript of the 34 touched source files | 4 are identical. I read every added line of the other 30, and the whole source diff: only listed removals |
| The 240 suites of SD-03 | 214 files passed, 25 skipped, 1 failed; 1857 tests passed, 179 skipped |
| The 15 suites that use the new helper, with the helper doing nothing | 4 files and 31 tests failed. With the real helper: 13 files passed, 2 skipped |
| The catalog, given a missing package folder, a file in its place, and an empty folder | no diagnostic in any of the three cases (AR-001) |

The one failing suite is `extension-agent-kit-application-runs.e2e.test.ts`. The Computer Engine reports `notAvailableHere` instead of `installed`, which confirms the cause FU-006 suspects. I did not run it on the base; SD-04 says it fails there too.

### Not run by me

The flag tool, the 74 faults of SD-05, the test-catalog check, the secret scan, the 25 suites behind their gates, and anything on macOS or Windows.

## Material Premise Validation

None. No finding rests on an assumed scenario.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Pass**, with two `Low` findings. Both are wrong sentences in the documents. Neither changes what is built.

## Findings

### AR-001 — Nobody reports a missing or unreadable package folder (`Low`, category 1)

- **Where:** `follow-ups.md` FU-003: "The catalog reports a package it cannot read". The Ownership Overlap Check in `design-spec.md` also names the catalog as the one owner of what is wrong with a package.
- **What the code does:** `scanBundleRoot` in `file-application-bundle-provider.ts` returns an empty list when it cannot read the `applications` folder, and adds no diagnostic. I tried a missing folder and a file in its place: 0 applications, 0 diagnostics. The catalog does report a broken application inside a folder it can read, so DEC-006 is right in what it says about that.
- **Why it is only `Low`:** behaviour does not change, because the registry's messages were never shown either. But FU-003 is there to inform the Project Task Manager, and it makes the gap look smaller than it is.
- **Protects:** DEC-006 and REQ-002.
- **Required update:** say in FU-003 that nobody is told when a package folder is missing or unreadable, or when the setting and the registry disagree. In the overlap check, limit the catalog's part to broken applications.

### AR-002 — The kinds of definitions still have a second list (`Low`, category 5)

- **Where:** `design-spec.md`, Ownership Overlap Check: "The kinds of definitions a package has … now have one list each."
- **What the code does:** `S/src/api/rest/definition-avatars.ts:17` lists the same three kinds again, typed as `AgentPackageDefinitionKind`.
- **Why it is only `Low`:** the copy is older than this ticket, harmless, and in a file and folder this round does not touch.
- **Protects:** REQ-001.
- **Required update:** correct the sentence and record the copy in `follow-ups.md`. It fits FU-001. Do not add the file to this change.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-001 |
| 2 | `Data Contract And Persisted Data` | N/A | |
| 3 | `Data-Flow Spines` | N/A | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 9.5 | AR-002 |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 10 | |

- Overall: **9.9** (average of nine categories).
- AR-001 counts in category 1 because the false statement is in a supplement, `follow-ups.md`. The overlap check only repeats part of it.

## Classification

`N/A` (Pass).

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- **Old test gaps:** FU-004.
- **Suggestions, not findings:**
  - `acceptUncheckedFile?` and `replace?` in `ApplicationPackageImportInput` could be required, because the one production caller always sets both. Leaving them out plainly means "no", so they do no harm.
  - `mcp-config-service.integration.test.ts`, `mcp-secrets-in-vault.integration.test.ts` and `mcp-gateway-routes.integration.test.ts` still clear other services by hand with `(X as any).instance = undefined`. They could use the new helper.

## Latest Authoritative Result

- Review Decision: **Pass**
- Material-Premise Gate: Pass
- Score: overall 9.9 / 10; category 1 is 9.5 (AR-001), category 5 is 9.5 (AR-002)
- Notes: Escalation: any difference in emitted JavaScript beyond the listed removals.
