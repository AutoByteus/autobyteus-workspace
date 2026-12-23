# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-001)
- Upstream Investigation Notes: `investigation-notes.md` (E1–E16)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-002, records commit `10703f6d78`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001–FU-007); `evidence/SD-01-trial.diff`, `SD-02-base-outside-requests.md`, `SD-03-trial-results.md`
- My evidence: `evidence/AR-01-probe-fix.diff` (both fixes, applies after SD-01); `evidence/AR-02-scripted-gates.md`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete (Task autobyteus-151)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - head `10703f6d78` on `origin/personal` `5167648835`, current at review time;
  - I applied SD-01 in a throwaway worktree, installed and built it, and ran the checks there. It applies cleanly: 24 files, +210 / −159;
  - S = `autobyteus-server-ts`. All other paths are in this ticket folder.

## Routing Classification Review

- Task size: `Small`. No production file.
- Architectural risk: `Low`.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing user rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (a run without a live gate stays on this computer) | Changed | **Fail** | The guard itself works (AC-001 below). It is off for scripted suites whose gate is not listed (`AR-02`) | Pass | Finding | AR-001 |
| UC-002 (the same on an image host) | Changed | Pass | The touched suites pass on this image host | Pass | Confirmed | None |
| UC-003 (live suites unchanged) | Preserved | Pass | The guard is not installed; an unlisted gate counts as live | Pass | Confirmed | None |
| UC-004 (one call opens the node's own vault) | Changed | **Fail** | Two helpers in one file do it | Pass | Finding | AR-002 |
| UC-005 (the two failing suites) | Changed | Pass | Both pass | Pass | Confirmed | None |

## The Designer's Three Points

1. **The live-run rule.** The rule is accepted: a gate that nobody listed counts as live, so a live suite cannot break. The list is not complete (AR-001).
2. **Replacing `fs.existsSync` for the marker path.** Accepted. The only reader, `agent-runtime-node-policy.ts`, calls it on the default `fs` import, so it sees the change. It also works as a preload: `runtime-account-switch-restart-built-server` passes.
3. **`agent-runtime-node-policy.test.ts:37–39` no longer sees the real marker on an image host.** Accepted. The image rules stay covered with facts passed in, and the container suite reads the real marker.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-trial.diff` | Pass | Pass | Pass | Pass. It applies cleanly and matches the spec | Pass | Changes with the findings |
| `evidence/SD-02`, `SD-03` | Pass | Pass | Pass | Pass. My runs of the touched suites agree | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass | Pass. No objection to FU-003–FU-007 staying outside | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | Both faults are facts of the test process | None |
| Decision explicit | Pass | Shared setup; three alternatives rejected with reasons | None |
| Decision supported | Pass, except the reason for keeping `openFixtureKeyrings` | AR-002 | AR-002 |

## Data Contract Verdict

`N/A`. Nothing stored or exchanged changes.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

`Pass`. Request → suite stub → guard → credential attachment → network. The setup files run in list order, so the guard wraps the credential `fetch`. Its `afterAll` runs last, because Vitest runs these hooks in reverse order.

## Boundary Encapsulation Verdict

`Pass`. Suites reach the guard only through `outsideRequests`.

## Existing Capability / Subsystem Reuse Verdict

`Fail`, with AR-002. `isLoopbackHost` is reused correctly.

## Ownership Overlap Verdict

`Fail` (AR-002). Opening the node's own vault has two owners.

## Dependency Graph Verdict

`Pass`. New edges: `tests/setup` → `tests/helpers` → `test-support`. None goes back. No production edge.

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

`Pass`. `user-install-node-facts` has no user outside `tickets/`. No unused name in the touched files.

## Legacy / Backward-Compatibility Verdict

`Pass`. No compatibility path.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One diff, then the checks in the design | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. Exact diff.

## Design Walk Verdict

`Pass` as a method; its gate step covered two gates only (AR-001). My walk, on SD-01 with both fixes unless stated:
- **AC-001:** on SD-01, with the Grok answer removed, `agent-runtimes-graphql` gave 14 passed and 1 failed, and the file error named `https://x.ai/cli/unified/latest`. I put the answer back. The guard's unit tests pass.
- **AC-002:** not run by me as a whole. The designer's run is SD-03.
- **AC-003:** the scripted runs are in `AR-02`: no refused request, and every failure also occurs on base.
- **AC-004 to AC-006:** the vault users, the touched suites, the unit setup tests and the updates and runtime-installs tests: 31 files passed, 6 skipped (250 tests passed, 90 skipped). They include both repaired suites. The two scripted MCP suites with the AGY gate: 3 passed, 11 skipped.
- **AC-007:** the type gate passes at the baseline (production 0, tests 773 in 265). The full unit suite is the designer's run.

## Material Premise Validation

| Premise | Trigger | Path | Result |
| --- | --- | --- | --- |
| A scripted suite runs with the guard off (AR-001) | Someone sets the gate its header asks for, for example `RUN_BACKGROUND_TASK_STATUS_E2E=1` | `isLiveRun` finds a `RUN_*` gate that is not listed → the setup returns without installing the guard | `Reachable` |
| `openFixtureKeyrings` ends on something other than the node's own vault (the design's reason to keep it) | A live vault is selected | It throws "must use only its own synthetic keys" | `Not Reachable` |

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`, Design Impact.

## Findings

### AR-001 — The list of scripted gates is incomplete, so many scripted suites run unguarded

- Severity: `Medium`. Category 1. Protects REQ-003, UC-001.
- **Problem.** REQ-003 says that gates of suites scripted on this computer stay guarded. The design says there are two such gates. There are at least 18 more: their suites are scripted, need no credentials, and ran with the guard on without one refused request (`AR-02`). With SD-01, setting any of them turns the guard off for the whole run. Several of these suites run the server inside the test process, which is where the guard matters: background-task status, platform-notice identity, and the history-list and activation timings.
- **Cause.** The list was made from the two gates this ticket touched, not from the gates in `tests/e2e`.
- **Required update.** Classify every `RUN_*` gate under `tests/e2e` and list all scripted ones. `AR-01` lists the 20 that are proven. Nine more are scripted by their headers and a few need a decision; `AR-02` names them. Record the reason for each one left as live.
- **Suggested, not required.** A unit test that fails when a gate in `tests/e2e` is in neither list. Without it, the next scripted gate silently turns the guard off again.

### AR-002 — Two helpers in one file open the node's own vault

- Severity: `Medium`. Category 5. Protects REQ-005, UC-004 and the desired outcome "The vault setup is stated once" (one owner per fact, principle 10 of the team's design principles).
- **Problem.** `openOwnVault` repeats nearly the whole body of `openFixtureKeyrings`, directly below it. The design keeps both because the older one "uses the live vault selection and refuses the shared test vault, a different promise". It is not different: the older helper throws whenever a live vault is selected, so when it succeeds it has always opened the node's own vault. `openOwnVault` never reads the selection, which is the stronger promise. `available-agent-runtimes-graphql` already calls `openOwnVault` and then `initializeTestKeyrings`, which is the same thing again.
- **Cause.** The new helper was written beside the old one instead of underneath it.
- **Required update.** `openFixtureKeyrings` becomes `openOwnVault()` plus `initializeTestKeyrings()`, and closes when that fails. The live-vault import goes. `openOwnVault` must also call `disableEnvironmentProviderApiKeySource()`, as `src/server-runtime.ts:54` does: the live-vault path did this for the older helper, and REQ-005 says "as server startup does". `AR-01` has this change; the vault users pass with it.
- **Check at the same time.** The comment at `grok-build-real-versions.e2e.test.ts:235`, and the `captureTestVaultSelection` workaround in `autobyteus-anthropic-stored-config-resume.e2e.test.ts`. Both describe the old refusal.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 8 | AR-001 |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 8 | AR-002 |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **9.56 / 10** (9 applicable categories). Every category needs at least 9.5 to pass.

## Classification

`Design Impact`. No requirement changes.

## Recommended Recipient

`/solution_designer`.

## Residual Risks

- **The marker change and named imports.** `import { existsSync } from "node:fs"` would not see the replaced function. No code reads the marker that way today. Calling `syncBuiltinESMExports()` after the replacement would close this. A suggestion.
- **Mixed runs.** One live gate turns the guard off for every file in the run. That follows from the accepted rule.
- **Older failures.** 12 tests behind scripted gates fail on this image host, on base as well (`AR-02`). They are not this ticket's work; a line in `follow-ups.md` would keep them from being lost.
- **Not run by me:** the full e2e and unit suites, the live suites, and `github-credential-proxy-runtime-shells`.

## Latest Authoritative Result

- Review Decision: `Fail` (Design Impact)
- Material-Premise Gate: `Pass`
- Score: 9.56 / 10 (categories 1 and 5 at 8)
- Notes: if the revision is SD-01 plus `AR-01` plus the remaining gates classified, the next round needs to check only that difference and the records.
