# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-001; AC-003 and AC-005 made more exact in SR-003)
- Upstream Investigation Notes: `investigation-notes.md` (E1–E18)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-003, records commit `da38863844`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001–FU-008); `evidence/SD-05-revised.diff`, `SD-04-gate-classification.md`; from round 1 `SD-02`, `SD-03`
- My evidence: `evidence/AR-01-probe-fix.diff`, `evidence/AR-02-scripted-gates.md` (round 1)
- Relevant Solution Revision IDs: SR-001–SR-003
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-003, the Design Impact revision for AR-001 and AR-002
- Prior Review Round Reviewed: ARCH-REV-001 (Fail 9.56, AR-001, AR-002)
- Latest Authoritative Round: 2
- Current-State Evidence Basis:
  - branch on `origin/personal` `5167648835`, current at review time;
  - I applied SD-05 in a throwaway worktree, compared it with the tree I tested in round 1 (SD-01 + AR-01), read every line of the difference, then built it and ran the checks below;
  - S = `autobyteus-server-ts`. All other paths are in this ticket folder.

## Routing Classification Review

- Task size: `Small`. 28 files, +256 / −191, test code only.
- Architectural risk: `Low`.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing user rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (a run without a live gate stays on this computer) | Changed | Pass | The guard works (round 1). It now stays on for all 31 scripted gates | Pass | Confirmed | None |
| UC-002 (the same on an image host) | Changed | Pass | The touched suites pass on this image host | Pass | Confirmed | None |
| UC-003 (live suites unchanged) | Preserved | Pass | An unlisted gate counts as live | Pass | Confirmed | None |
| UC-004 (one call opens the node's own vault) | Changed | Pass | `openOwnVault` is the only e2e helper that opens it | Pass | Confirmed | None |
| UC-005 (the two failing suites) | Changed | Pass | Both pass | Pass | Confirmed | None |

## The Designer's Three Points

Accepted in round 1 and unchanged: the live-run rule, the replaced `fs.existsSync` for the marker path, and `agent-runtime-node-policy.test.ts:37–39` on an image host.

The two suggestions not taken are accepted. A completeness test would need a second list of about 55 live gates, and no code reads the marker through a named import.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-05-revised.diff` | Pass | Pass | Pass | Pass. It applies cleanly and matches the spec | Pass | None |
| `evidence/SD-04-gate-classification.md` | Pass | Pass | Pass. I compared it with every gate read under `tests/e2e`: none is missing | Pass. My runs agree | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass | Pass. FU-008 records the older failures | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | Both faults are facts of the test process | None |
| Decision explicit | Pass | Shared setup; the alternatives are rejected with reasons | None |
| Decision supported | Pass | E1–E18 | None |

## Data Contract Verdict

`N/A`. Nothing stored or exchanged changes.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

`Pass`. Request → suite stub → guard → credential attachment → network. The setup files run in list order, so the guard wraps the credential `fetch`. Its `afterAll` runs last, because Vitest runs these hooks in reverse order.

## Boundary Encapsulation Verdict

`Pass`. Suites reach the guard only through `outsideRequests`.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. `openFixtureKeyrings` is built on `openOwnVault`. `isLoopbackHost` is reused.

## Ownership Overlap Verdict

`Pass`. One e2e helper opens the node's own vault. Three suites still open a vault themselves, for a reason that holds (E8): two use a database that a built server made, which the helper would replace, and one opens it in a child script.

## Dependency Graph Verdict

`Pass`. New edges: `tests/setup` → `tests/helpers` → `test-support`. None goes back. The helper no longer imports the live vault. It imports the key-source switch by the same package path as `src/server-runtime.ts`, so both act on the same module.

## Interface Boundary Verdict

`Pass`.

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

`Pass`. The rule and its installation are in separate files, each with one job.

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

`Pass`. No reference is left to `user-install-node-facts`, `initializeTestKeyrings` or the old refusal. No unused name in the touched files.

## Legacy / Backward-Compatibility Verdict

`Pass`. No compatibility path.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One diff, then the checks in the design | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. Exact diff.

## Design Walk Verdict

`Pass`. My runs on SD-05:
- **AC-001:** shown in round 1. The guard function has not changed since; its unit tests pass.
- **AC-002:** the designer's run on SD-01 (SD-03). It still holds: those runs set no gate, and the setup files are the same. I did not repeat it.
- **AC-003:** the list has 31 gates and agrees with SD-04. `RUN_CODEX_PROVIDER_RESTORE=loopback`: 1 passed. `RUN_CODEX_PEER_BUDGET_E2E` with the AGY gate (RC-03, RC-771H, RC-771I): 3 passed. The MCP and tool-list suites with the AGY gate: 9 passed, 12 skipped. No refused request.
- **AC-004 to AC-006:** every user of the vault helpers, every touched suite and the unit setup tests: 21 files passed, 6 skipped (148 tests passed, 89 skipped).
- **AR-002 workaround:** the three suites that no longer clear the vault selection pass with a dead address in `AUTOBYTEUS_TEST_VAULT`: 14 of 14.
- **AC-007:** no `src/` file and no changed `expect`; the only new ones are in the guard's unit test. The type gate passes at the baseline (production 0, tests 773 in 265). The full unit suite is the designer's run.

## Material Premise Validation

No open finding rests on an assumed scenario.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None open.
- **AR-001 (round 1): `Resolved`.** Every gate under `tests/e2e` is classified and all 31 scripted ones are listed. Six of them are listed from reading only. A mistake there is loud: the suite fails and names the host.
- **AR-002 (round 1): `Resolved`.** One opener. The second one, its live-vault import and three workarounds are gone.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10 / 10** (9 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- **A new scripted gate is unguarded until someone lists it.** Accepted; the comment on the list says so.
- **Mixed runs.** One live gate turns the guard off for every file in the run. That follows from the accepted rule.
- **Not run by me:** the full e2e and unit suites, the live suites, `github-credential-proxy-runtime-shells`, `grok-build-real-versions`, and the six gates listed from reading.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10 / 10 (9 applicable categories)
- Notes: no finding is open. The diff to implement is `evidence/SD-05-revised.diff`.
