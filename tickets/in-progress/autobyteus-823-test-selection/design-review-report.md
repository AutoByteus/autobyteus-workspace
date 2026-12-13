# Design Review Report — autobyteus-823 (test catalog and organized test library)

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-009, Approved; DEC-015)
- Upstream Investigation Notes: `investigation-notes.md` (R1–R18)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001–SR-009)
- Reviewed Design Spec: `design-spec.md` (SR-009, `Ready`; "SR-008 delta" with Android added; `layerOf` 18 rows)
- Supplemental Task Artifacts Reviewed: `testing-md-proposal.md` (SR-009); `handoff-sr-008.md` (SR-009 section); `code-review-report.md` (CRR-001); `TEST-CATALOG.md` on the branch
- Relevant Solution Revision IDs: SR-005 to SR-009
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: 5
- Trigger: SR-009 re-review after ARCH-REV-004 (Fail: AR-012, AR-013)
- Prior Review Round Reviewed: ARCH-REV-004
- Latest Authoritative Round: 5
- Current-State Evidence Basis:
  - The worktree is at `3598dd15a9`, and `origin/personal` is still ahead only by release notes and a version bump.
  - Reviewer script over `git ls-files`, using the SR-009 definition, the branch's catalog lines and the 8 new lines:
    - 3,573 test files, 0 uncovered;
    - 0 nested pairs; none of the 8 lines already exists.
  - The 2 Android lines hold every `*Test.kt` in `autobyteus-android`. `autobyteus-android` has no `package.json`. The helpers `TinyHttpServer.kt` and `RangeFileServer.kt` are outside the pattern.

## ARCH-REV-005 Round Summary

- **AR-012 is resolved.** The Android kind is applied everywhere it is needed:
  - REQ-002, AC-004 and DEC-015;
  - the design's Terminology and SR-008 delta (`isTestFile` regex, `layerOf` rows 15–16 ahead of `ios` and `package:`);
  - `catalog.test.mjs` cases for both source sets and both helpers;
  - group `android-app` with two lines;
  - AC-001 at 65 groups;
  - the two keys in proposal section 2.

  R18 adopted the framework-marker search, and its result agrees with mine: no other kind is missing.
- **AR-013 is resolved.** DEC-015 now names `node-test`, the first `layerOf` row. The 18 keys are the same in `layerOf` and in the proposal, in the same order.
- No new findings. Everything ARCH-REV-003 passed (SR-007) and ARCH-REV-004 verified (the iOS targets, the type-test compile, the 6 SR-008 lines) is unchanged.

## Routing Classification Review

- Task size `Large`, architectural risk `High`: confirmed (1,155 moves; gate inputs under DESIGN.md rule 12; team process contract).
- Independent Architecture Review required: `Yes`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. REQ-002's completeness holds for every test kind found by framework marker (R18; reviewer search).
- Approved intent: unchanged from ARCH-REV-001, plus three decisions:
  - DEC-011: the founder's `de78c96233` TESTING.md governs, and the catalog is the map of its steps 2–3.
  - DEC-012: probes are proved mechanically; AC-006 is narrowed and AC-012 added.
  - DEC-013: lines never nest.
- AR-002 is settled within the Solution Designer's authority. The founder's own newer rule governs unchanged, and DEC-011 records his autobyteus-820 DEC-010 words. The proposal now only adds to TESTING.md. I checked it against TESTING.md on `2da2ce0824`: no rule of steps 1–4 or of "Expand only for a stated reason" changes.
- Statements about existing code, opened at their cited lines:
  - `studio-application-api-services.ts:19-45`, E2E helper `:28-98`, the 8 construction sites, `runViewChildren` absent from the source type: hold.
  - Role template lines (handoff `:95-105`, api-e2e inventory `:99-113`, code-review structural checks `:149`): hold.
  - Change-sequence step 2 ("the files outside the lines are the move list"): holds. A source folder of a move cannot be under a line, because a line's subtree is one group.
  - "Every move goes one level down": holds (reviewer script).

| UC ID | UC Status | Alignment | Trigger / Evidence | Spines / Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass (AR-012 resolved in SR-009) | Pass | Pass | Confirmed | — |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-004 | New | Pass | Pass | Pass | Confirmed | — |
| UC-005 | New | Pass (AR-012 resolved in SR-009) | Pass | Pass | Confirmed | — |
| UC-006 | New | Pass | Pass | Pass (AR-010, AR-011 resolved in SR-007) | Confirmed | — |
| UC-007 | Refactored | Pass | Pass | Pass (AR-009 resolved in SR-007) | Confirmed | — |
| UC-008 | Changed | Pass | Pass | Pass (sequence steps 1 and 12) | Confirmed | — |
| UC-009 | Removed upstream | Pass | Pass | N/A | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `testing-md-proposal.md` | Pass | Pass | Pass (both Android keys) | Pass (18 keys match `layerOf` in order, SR-009) | Pass | — |
| `requirements-doc.md` DEC-015 | Pass | Pass | Pass (Android, SR-009) | Pass (`node-test`, row 1) | Pass | — |
| `catalog/*.tsv` | Pass | Pass | Pass | Pass (reviewer script) | Pass | — |

## Task Design Health Assessment Verdict

Pass on all four rows: posture, root cause and the refactor decision match the sections.

## Data Contract Verdict

| Record / Message | Fields | Identities/Lifecycle | Flows/Examples | Checked vs Real Data | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `TEST-CATALOG.md` groups and lines (Contract 1) | Pass | Pass (lines never nest; the refusal is reachable for a test in a split or new folder) | Pass (`stores/__tests__/x.spec.ts` example) | Pass (reviewer script) | Pass | Pass |
| Test-file definition (Contract 1 terminology, REQ-002; DEC-015) | Pass (Android kind, SR-009) | Pass | Pass | Pass (3,573 files, 0 uncovered; marker search) | Pass | Pass |
| Layer key names (`layerOf`, DEC-015, proposal) | Pass | Pass | Pass | Pass (18 keys, same names and order) | Pass | Pass |
| Test plan record (Contract 2) | Pass | Pass (written by, when, read by) | Pass | N/A | Pass (one shape; validity words reused) | Pass |

## Persisted-Data Transition Verdict

N/A — no application data.

## Spine Inventory Verdict

DS-001 to DS-006 pass on every column. DS-005 is new and is a primary spine for UC-008. DS-006 is attached at DS-002 and DS-003 at "resolve".

## Boundary Encapsulation Verdict

`catalog.mjs`: Pass. `studio-services.ts`: Pass. The container's own unit test stays direct, which is correct because it tests the container.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision | Verdict |
| --- | --- | --- | --- |
| Catalog tool | Pass | Create | Pass |
| Services builder | Pass (E2E helper found and folded in) | Extend into one owner | Pass |
| Plan record | Pass | Extend the three templates | Pass |
| Whole-suite rule | Pass | Reuse `de78c96233` unchanged | Pass |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| Group of a test file | `catalog.mjs` | One | Pass | — |
| Service names, throwing fill | `studio-services.ts` | One | Pass | the typed `Record<keyof …, true>` makes drift fail the typecheck |
| Test-selection procedure | TESTING.md (`de78c96233`) | One | Pass | — |
| Plan shape | Contract 2 | One | Pass | — |
| Layer key → command | `layerOf` decides the key; TESTING.md the command | Separate owners | Pass — reason holds: a command change and a new layer folder each touch one owner. The two must still use the same key names (AR-011) | — |

## Dependency Graph Verdict

The planned graph is explicit: `Pass`. The new edge `tests/e2e/helpers/studio-application-api-services.ts → tests/helpers/studio-services.ts` is one-way; `tests/helpers/` imports nothing from `tests/e2e/helpers/` (git grep, ARCH-REV-001). The edge `studio-services.ts → src/api/graphql/studio-application-api-services.ts` already exists through `studio-reads.ts`. `check:module-cycles` excludes `tests/` and `scripts/` (`scripts/module-cycles/source-index.mjs:15-19`). All six common breaks: No / Pass.

## Interface Boundary Verdict

| Interface | Verdict |
| --- | --- |
| `parseCatalog`, `isTestFile`, `listTestFiles`, `resolve`, `layerOf` | Pass |
| CLI `check:test-catalog` (0/1/2, parse problems → 1) | Pass |
| CLI `test-catalog:files` | Pass |

Empty indirection: `N/A`.

## Subsystem Allocation / Reusable Structures / Tightness / File Mapping / Placement Verdicts

Pass on all of these:
- `scripts/test-catalog/` is under `others` (AR-008 resolved).
- `studio-services.ts` replaces `studio-reads.ts`, so one file holds one owner.
- The three templates are in the mapping.
- Moves stay inside their layer folders.

Derived consumers of the catalog are listed. Vocabulary: Pass.

## Removal / Decommission Completeness Verdict

Pass. The plan removes `studio-reads.ts`, the E2E helper's list and fill, `runViewChildren` in the list and in 4 tests, the 6 hand-built Proxies, and the old paths. Each has its replacement.

## Legacy / Backward-Compatibility Verdict

Pass. No aliases, no `rt-*` ids, no re-export of `studio-reads.ts`.

## Change / Refactor Safety Verdict

| Area | Verdict |
| --- | --- |
| Refresh (steps 1, 12) | Pass |
| Moves with target-equality rewrite, snapshot companions, pattern-use search (step 4) | Pass |
| Before/after comparison (AC-006, normalized by the rewrite log, `CI=true`, snapshot `added`/`unchecked` 0) | Pass |

## Example Adequacy Verdict

Pass.

## Design Walk Verdict

`Pass`. The SR-007 walks passed at ARCH-REV-003, and the SR-008 walks (iOS, type test, node-test) at ARCH-REV-004. Both are unchanged. New walk:

- **UC-005, an Android test.** `autobyteus-android/app/src/test/java/org/autobyteus/mobile/media/<X>Test.kt`:
  - `isTestFile` accepts it, and the line `autobyteus-android/app/src/test/` resolves it to `android-app`;
  - `layerOf` row 15 gives `android-unit`, which runs `./gradlew :app:testDebugUnitTest --tests <class>` in `autobyteus-android` (README:107);
  - a new `*Test.kt` in a new `app/src/<set>/` source set is outside both lines and is refused;
  - `TinyHttpServer.kt` is not a test.

  The `androidTest` counterpart gets row 16, `android-device` (README:115). Pass.

## Material Premise Validation

`MP-001`, `MP-002` and `MP-003` are resolved. For MP-003, the claim that every test kind is in the definition now holds: R18 and my own framework-marker search agree, with 3,573 files and 0 uncovered.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None open. AR-001 to AR-013 are resolved; see `architecture-review-revision-record.md`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — (AR-012 resolved) |
| 2 | Data Contract And Persisted Data | 10 | — (AR-013 resolved) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 10.0 / 10. Pass.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation engineer, for the SR-008/SR-009 delta plus CR-002 and CR-003. Then code review again, and the informational notification to the Solution Designer.

## Residual Risks

- Nothing in CI runs the `node-test` files (FU-009), the iOS tests or the Android tests. Each key names a command that someone runs by hand. `android-device` runs the whole instrumented set, because the design does not filter it to one class. That is acceptable for 9 files.
- `android-unit`'s `--tests <class>` needs a class name or pattern, not a path. The key's consumer derives the class from the file name.
- The residual risks from ARCH-REV-003 still hold: the throwing fill for two former `studio-reads` users; the `tests/release` key; baseline and after-run differ in `CI`; open branches meet the moves.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 to MP-003 resolved)
- Score: overall 10.0/10; every category 10.
- Notes: task_size `Large`, architectural_risk `High`, SR-009. Implementation applies the "SR-008 delta" (with Android) and CR-002/CR-003 on the existing branch, then returns to code review.
