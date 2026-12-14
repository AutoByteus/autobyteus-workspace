# Design Review Report — autobyteus-823 (test catalog and organized test library)

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-011, Approved; AC-004's case proof is a run)
- Upstream Investigation Notes: `investigation-notes.md` (R1–R19; R19 extended at SR-011 with the gates)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001–SR-011)
- Reviewed Design Spec: `design-spec.md` (SR-011, `Ready`; "SR-010 delta" → "The run declaration")
- Supplemental Task Artifacts Reviewed: `handoff-sr-010.md` (SR-011 section); `testing-md-proposal.md` (SR-011); `code-review-report.md` (CRR-003)
- Relevant Solution Revision IDs: SR-005 to SR-011
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-007`
- Current Review Round: 7
- Trigger: SR-011 re-review after ARCH-REV-006 (Fail: AR-014)
- Prior Review Round Reviewed: ARCH-REV-006
- Latest Authoritative Round: 7
- Current-State Evidence Basis:
  - The worktree is at `843d3ec180`, and `origin/personal` has no test or catalog changes.
  - I checked each declared argument against its probe's own parser:
    - `turn-failure-desktop-probe.mjs:48-53` reads `--settings=<v>` (an `=` form), and `switch-settings-cases.mjs:286` accepts `all`;
    - `projects-feature-probe.mjs:41` reads `--voice-input`;
    - `delegated-launch-defaults-probe.mjs:135, 145` reads `--cases <ids>` with a space;
    - `stopped-delegator-views-probe.mjs:58-68` and `project-manager-ux-probe.mjs:34-44` read `--cases` in both forms.
  - The phone probe registers its 38 case modules without any gate, so `web-phone-case` needs no run line.
  - `files.mjs:46` prints the key as a heading line, so a key that contains spaces does not break the output.

## ARCH-REV-007 Round Summary

- **AR-014 is resolved.** Each non-phone case module declares `// test-catalog-run: <arguments>`, and `runnersIn` reads it. Row 9's key is `web-probe-case:<probe> <arguments>`, and its command is exactly `node <probe> <arguments>`. The `test:e2e:<name>` alternative is gone.
- `check:test-catalog` refuses a non-phone case module with zero or two run lines. AC-004's case proof is now a run (the module's case ids appear as run), or a gate that has been read and that the declared arguments satisfy.
- All 13 declared values are listed and agree with the gates I read in ARCH-REV-006. R19 records the gates with their lines, and the proposal and AC-004 match.
- No new findings.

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
| UC-006 | New | Pass | Pass | Pass (AR-014 resolved in SR-011) | Confirmed | — |
| UC-007 | Refactored | Pass | Pass | Pass (AR-009 resolved in SR-007) | Confirmed | — |
| UC-008 | Changed | Pass | Pass | Pass (sequence steps 1 and 12) | Confirmed | — |
| UC-009 | Removed upstream | Pass | Pass | N/A | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `testing-md-proposal.md` | Pass | Pass | Pass (`web-probe-case:<probe> <arguments>`, SR-011) | Pass (20 keys match `layerOf` in order) | Pass | — |
| `requirements-doc.md` DEC-015 | Pass | Pass | Pass (Android, SR-009) | Pass (`node-test`, row 1) | Pass | — |
| `catalog/*.tsv` | Pass | Pass | Pass | Pass (reviewer script) | Pass | — |

## Task Design Health Assessment Verdict

Pass on all four rows: posture, root cause and the refactor decision match the sections.

## Data Contract Verdict

| Record / Message | Fields | Identities/Lifecycle | Flows/Examples | Checked vs Real Data | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `TEST-CATALOG.md` groups and lines (Contract 1) | Pass | Pass (lines never nest; the refusal is reachable for a test in a split or new folder) | Pass (`stores/__tests__/x.spec.ts` example) | Pass (reviewer script) | Pass | Pass |
| Test-file definition (Contract 1 terminology, REQ-002; DEC-015) | Pass (Android kind, SR-009) | Pass | Pass | Pass (3,573 files, 0 uncovered; marker search) | Pass | Pass |
| Layer key names (`layerOf`, DEC-015, DEC-016, proposal) | Pass | Pass | Pass | Pass (20 keys, same names and order) | Pass | Pass |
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
| `parseCatalog`, `isTestFile`, `listTestFiles`, `resolve`, `layerOf(path, runners)`, `runnersIn` (with the run line) | Pass. Every key's command runs its files (DEC-016; AR-014 resolved) |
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

`Pass`. Every walk from earlier rounds still holds. The ARCH-REV-006 walks, repeated with SR-011:

- **`settings/switch-settings-cases.mjs`.** It declares `--settings=all`, so the key is `web-probe-case:autobyteus-web/tests/e2e/agent-runs/turn-failure-desktop-probe.mjs --settings=all` and the command is `node <probe> --settings=all`. The probe's `arg` matches `--settings=` (`:49`), `settings` is `all`, the gate at `:242` is true, and the module loads at `:245`. Pass.
- **`projects/projects-voice-cases.mjs`.** It declares `--voice-input`, so the command is `node <probe> --voice-input`. `voiceInput` is true (`:41`), so the code at `:816` runs. Pass.
- **`settings/settings-saved-model-refresh-cases.mjs`.** It declares `--cases SSR-…`. `onlyCases` contains SSR ids, so the module registers (`:1720`). The other unconditional modules are filtered out by `onlyCases`, so each module runs alone. Pass.
- **A new desktop case module without a run line.** `check:test-catalog` refuses it with exit 1. Pass.
- **A run line that is wrong but present.** The check passes it. AC-004's run proof catches it in this ticket; later, it is the author's to keep (residual risk).

## Material Premise Validation

`MP-001` to `MP-004` are resolved. MP-004 (an import was taken as a run) is replaced by a declared run, enforced as present by the check, and proven by an actual run in AC-004.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None open. AR-001 to AR-014 are resolved; see `architecture-review-revision-record.md`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — (AR-014 resolved) |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 10.0 / 10. Pass.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation engineer, for the SR-010/SR-011 delta plus CR-005 to CR-007. Then source review and API/E2E again, and the informational notification to the Solution Designer.

## Residual Risks

- **The run line's truth.** After this ticket, nothing checks that the declared arguments still run the module; the check enforces only that the line is present. A probe that renames a flag would silently drop the module's cases. The declaration states this as the author's responsibility, which is proportionate for 13 modules.
- **FU-010.** The phone probe passes silently on an unknown case id. That is older than this ticket.
- **Row 20.** It relies on exact path text in scripts; AC-004's per-key comparison is the check.
- **Earlier residuals still hold.** No CI runs the node-test, iOS or Android tests; `android-device` runs the whole set; the throwing fill; open branches meet the moves.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 to MP-004 resolved)
- Score: overall 10.0/10; every category 10.
- Notes: task_size `Large`, architectural_risk `High`, SR-011. Implementation applies the "SR-010 delta" (with the run declaration) and CR-005 to CR-007 on the branch at `843d3ec180`. The engineer reads each module's case ids from the probe and the module.
