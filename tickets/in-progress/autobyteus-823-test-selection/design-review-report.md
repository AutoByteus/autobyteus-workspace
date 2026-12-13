# Design Review Report — autobyteus-823 (test catalog and organized test library)

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-007, Approved)
- Upstream Investigation Notes: `investigation-notes.md` (R1–R16)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001–SR-007)
- Reviewed Design Spec: `design-spec.md` (SR-007, `Ready`)
- Supplemental Task Artifacts Reviewed: `testing-md-proposal.md` (SR-007); `catalog/folder-lines.tsv`, `move-list.tsv`, `helper-moves.tsv`, `assignment.tsv` (at `2da2ce0824`)
- Relevant Solution Revision IDs: SR-005, SR-006, SR-007
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: SR-007 re-review after ARCH-REV-002 (Fail: AR-009, AR-010, AR-011)
- Prior Review Round Reviewed: ARCH-REV-002
- Latest Authoritative Round: 3
- Current-State Evidence Basis:
  - The worktree is at `2da2ce0824`. `origin/personal` is still ahead only by ticket records: `git diff --name-only HEAD..origin/personal` outside `tickets/` is empty.
  - Reviewer verification script (read-only), with `helper-moves.tsv` applied first:
    - 3,498 test files, all assigned;
    - 706 lines, all ending in `/`, 0 nested;
    - 1,151 moves, each one level down with the same name, none overlapping the helper moves;
    - after the moves: 0 uncovered, 0 covered twice, 0 wrong, 0 empty lines, 0 stranded folders.

## ARCH-REV-003 Round Summary

- AR-009 is resolved.
  - The move tool moves `__snapshots__/<file>.snap` with its test (design, "Off-Spine Concerns"; file mapping row for `collaboration-prompt-sections.test.ts.snap`).
  - The after-run runs with `CI=true`, and the snapshot summary must show `added` 0 and `unchecked` 0 (sequence step 7).
  - `caseModulesOf` reads relative `*-cases.mjs` sub-paths, and its callers resolve them against the probe's folder, with a spec case for another folder (file mapping). Step 8 requires the guard to list every imported case module.
  - The reviewed pattern-use search is sequence step 4 and is repeated at each refresh (R16).
  - I checked the `CI=true` premise. No test reads `CI`, and there is no `.only` in any test file, so CI mode changes only snapshot writing.
- AR-010 is resolved (DEC-014). The 4 library modules move to `tests/e2e/helpers/`, which the definition excludes. I verified that every non-import reference is in the reference inventory: `scripts/check-declared-imports.mjs:36` (named), and TESTING.md:74 and 177 under "TESTING.md path mentions".
- AR-011 is resolved. The proposal lists the same 14 keys as `layerOf`: I compared `server-real-release` … `package:<dir>`.
- No new findings. The verdicts below carry from ARCH-REV-002, with the rows ARCH-REV-002 failed now passing for the reasons above.

## Routing Classification Review

- Task size `Large`, architectural risk `High`: confirmed (1,155 moves; gate inputs under DESIGN.md rule 12; team process contract).
- Independent Architecture Review required: `Yes`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`.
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
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-004 | New | Pass | Pass | Pass | Confirmed | — |
| UC-005 | New | Pass | Pass | Pass | Confirmed | — |
| UC-006 | New | Pass | Pass | Pass (AR-010, AR-011 resolved in SR-007) | Confirmed | — |
| UC-007 | Refactored | Pass | Pass | Pass (AR-009 resolved in SR-007) | Confirmed | — |
| UC-008 | Changed | Pass | Pass | Pass (sequence steps 1 and 12) | Confirmed | — |
| UC-009 | Removed upstream | Pass | Pass | N/A | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `testing-md-proposal.md` | Pass | Pass | Pass | Pass (14 keys match `layerOf`, SR-007) | Pass | — |
| `catalog/*.tsv` | Pass | Pass | Pass | Pass (reviewer script) | Pass | — |

## Task Design Health Assessment Verdict

Pass on all four rows: posture, root cause and the refactor decision match the sections.

## Data Contract Verdict

| Record / Message | Fields | Identities/Lifecycle | Flows/Examples | Checked vs Real Data | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `TEST-CATALOG.md` groups and lines (Contract 1) | Pass | Pass (lines never nest; the refusal is reachable for a test in a split or new folder) | Pass (`stores/__tests__/x.spec.ts` example) | Pass (reviewer script) | Pass | Pass |
| Test-file definition (Contract 1 terminology, REQ-002) | Pass (libraries in `helpers/`, DEC-014) | Pass | Pass | Pass | Pass | Pass |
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

`Pass` at ARCH-REV-003. The two UC-007 walks below that failed in ARCH-REV-002 are fixed in SR-007: the snapshot moves with its test and the after-run writes none; `caseModulesOf` resolves sub-paths and the guard must list every case module. My walks (ARCH-REV-002 record):

- **UC-004/005.** The 11 tests from ARCH-REV-001's walk, and every test file at `2da2ce0824`, resolve correctly. A new test in a split folder (`stores/__tests__/`) or a new area folder (`tests/unit/<new>/`) is outside every line and is refused. Pass.
- **UC-001–003.** Each role's record is defined, and API/E2E picks before it reads. Pass.
- **UC-006.** Rows 1–14 checked against the package scripts:
  - `test:unit`'s folder list and `test:integration`'s `.integration.test.ts` filter (`autobyteus-server-ts/package.json:25-26`);
  - `test:starter`;
  - web `electron/**` excluded from the Nuxt config (`autobyteus-web/vitest.config.mts`);
  - the packages' `test` scripts.

  Pass except AR-010 and AR-011.
- **UC-007, a moved snapshot test.** `tests/unit/agent-execution/prompt/collaboration-prompt-sections.test.ts` moves to `prompt/collaboration/`. Its snapshot `prompt/__snapshots__/collaboration-prompt-sections.test.ts.snap` is not a test file, so it is not in the move list. Vitest then finds no snapshot at `prompt/collaboration/__snapshots__/`. Run locally, Vitest writes a new one and the test passes, so the committed assertion is never checked. The comparison of names and statuses sees no difference. (AR-009)
- **UC-007, the phone probe's duplicate-ID guard.**
  - `mobile-shell-probe.mjs` moves to `tests/e2e/phone/`. About 16 of its case modules move to other groups' folders: settings 3, collaboration 2, projects 2, run-history 2, agent-runs, conversation-view, mcp-and-tool-lists, orgs, run-settings, skills, workspaces.
  - Their imports become `from '../settings/…-cases.mjs'`.
  - The guard reads the probe's source text with `caseModulesOf` (`tests/e2e/mobile-shell-case-ids.mjs:16-17`, regex `from '\.\/([\w-]+-cases\.mjs)'`) and joins each name to the probe's own folder (`mobile-shell-probe.mjs:354-356`). It therefore stops seeing those modules. Its spec (`tests/e2e/__tests__/mobile-shell-case-ids.spec.ts:27-30`) does the same.
  - The guard exists because duplicate IDs overwrite results (autobyteus-434 DR-001). After the move it silently checks only the phone cases. The probe still runs and passes, so AC-012 does not catch it, and target equality does not either, because the specifier itself is rewritten correctly. (AR-009)

My miss: both cases already existed under SR-005's moves (catch-all `tests/e2e` and `prompt/` were split then too), and ARCH-REV-001 did not find them.

## Material Premise Validation

`MP-001` (ARCH-REV-001): reachable; resolved by DEC-013.

`MP-002` — a moved test's snapshot is rewritten instead of checked:
- Related approved requirement: REQ-006.
- Relevant use case: UC-007.
- Initiating basis kind: `Operational`.
- Trigger: the planned move of `collaboration-prompt-sections.test.ts` (move list).
- Forward path: `git mv` of the test only → `vitest run` → no snapshot found at the new path → Vitest's local default writes new snapshots → pass.
- Consequence: the committed snapshot is orphaned, and that run asserts nothing. Under CI mode it would fail instead.
- Reachability: `Reachable`.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None open. AR-001 to AR-011 are resolved; see `architecture-review-revision-record.md`, ARCH-REV-002 and ARCH-REV-003.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — (AR-010 resolved) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — (AR-011 resolved) |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — (AR-009 resolved) |

Overall: 10.0 / 10. Pass.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation engineer, then the informational notification to the Solution Designer.

## Residual Risks

- The two server tests that move to the throwing fill (`team-run-token-usage-rollup.test.ts`, `application-run-single-stop.integration.test.ts`) previously got an inert `{}`. AC-008's "results unchanged" verifies this; the E2E helper's 30 users already run with a throwing fill.
- `tests/release/record-released-migration-order.test.ts` gets key `server-unit`, but its own script is `migrations:record-released`. It is gated and harmless.
- The baseline in step 3 runs without `CI=true` and the after-run with it. I verified that no test reads `CI` and that no test file has `.only`, so the two differ only in snapshot writing.
- Open branches meet 1,151 moves; the reference search and the pattern-use search are rerun at each refresh (steps 1, 4, 12).
- Heavy runs take about 2 × 1 h, run serially.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 and MP-002 resolved by SR-006 and SR-007)
- Score: overall 10.0/10; every category 10.
- Notes: task_size `Large`, architectural_risk `High`, SR-007. The implementation starts with design sequence step 1 (refresh) if `personal` has moved past `2da2ce0824` outside `tickets/`.
