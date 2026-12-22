# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-007)
- Upstream Investigation Notes: `investigation-notes.md` (E1–E20)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (steps 6–13, records commit `2fc6dcf36c`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001–FU-007); `evidence/SD-12-increment.diff`, `SD-12-test-files.txt`, `SD-13-remeasure-sr007.log`
- My evidence this round: `evidence/AR-05-dead-branches.txt`, `evidence/AR-06-probe-fix.diff`. Round 3: `AR-03-unread-literal-fields.txt`, `AR-04-probe-fix.diff`
- Relevant Solution Revision IDs: SR-007 (with SR-005 and SR-006 from round 3)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: SR-007, the Design Impact revision for AR-002
- Prior Review Round Reviewed: ARCH-REV-003 (Fail 9.75, AR-002)
- Latest Authoritative Round: 4
- Current-State Evidence Basis:
  - base `origin/personal` `08e2a74b86`, current at review time; steps 1–5 are implemented as `61b9af571e`;
  - SD-12 gives the same tree as SD-09 plus AR-04 (both `4d729a9e4c`), so round 3's checks of SD-09 and AR-04 still hold;
  - my own run this round, in a throwaway worktree: `2fc6dcf36c` + SD-12 + AR-06;
  - S = `autobyteus-server-ts`. All other paths are in this ticket folder.

## Routing Classification Review

- Task size: `Small`. The increment is 19 files, +57 / −95; the whole change is 36 files, +90 / −187.
- Architectural risk: `Low`. Interfaces only shrink.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing user rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (interfaces show only what is used) | Changed | Fail | One branch that never runs stays in a touched file (AR-003) | Pass | Confirmed | AR-003 |
| UC-002 (definitions and skills behave as today) | Passing through | Pass | Emitted JS; 81 suites in round 3, 35 on AR-06 | Pass | Confirmed | None |
| UC-003 (saving a team-local agent) | Preserved | Pass | `readTeamOwnership` stays at the same place in the emitted JS. With the call removed, the new test case fails because the agent file was written; with it, 2 of 2 pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-12-increment.diff` | Pass | Pass | Fail: lacks AR-003's removal | Pass. It applies cleanly | Pass | AR-003 |
| `evidence/SD-13-remeasure-sr007.log` | Pass | Pass | Pass | Pass. Its figures agree with round 3's and with my run on AR-06 | Pass | None |
| `evidence/SD-12-test-files.txt` | Pass | Pass | Pass | Pass. It also holds every suite that names `skill-source-service.ts` | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass | Fail: FU-007 defers dead code of a touched file | Pass | AR-003 |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | Members and exports that nothing reads | None |
| Decision explicit | Pass | DEC-007, DEC-008, DEC-009 | None |
| Decision supported | Fail for FU-007; Pass for the rest | E15–E20 | AR-003 |

- **DEC-007 accepted.** Both services use the same process-wide package definitions, so the second reloads the tests drop were redundant. The tests still check the owner values on the listed agent.
- **DEC-008 accepted.** The early `team.md` read keeps today's behaviour; FU-006 holds the question.
- **DEC-009 accepted.** `kind` is declared by an interface in an untouched file (FU-004).

## Data Contract Verdict

`N/A`. Nothing stored or exchanged changes.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

`N/A`. The runtime paths are unchanged.

## Boundary Encapsulation Verdict

`Pass`. Each module's interface only shrinks.

## Existing Capability / Subsystem Reuse Verdict

`N/A`. No new code.

## Ownership Overlap Verdict

`Pass`. `findAgentSourcePaths` says only where the files are. Who owns an agent is answered once, when it is read. One full-reload method serves production.

## Dependency Graph Verdict

`Pass`. One type-only import goes. `check.mjs --base 08e2a74b86`: pairs 76 / 220 / 254, 0 new; review: no finding.

## Interface Boundary Verdict

`Pass`. No removed member or export has a production user; the gate passes.

## Subsystem / Capability-Area Allocation Verdict

`N/A`.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

`Pass`. No file changes its responsibility.

## Subsystem / Folder / File Placement Verdict

`N/A`.

## Removal / Decommission Completeness Verdict

`Fail` (AR-003). AR-002 is resolved. The rest is complete:
- a comparison of all members of S/src before and after shows nothing orphaned by this change;
- the declared-member hits in touched files agree with E16;
- the unused-name check reports nothing in the touched source and test files (52 in server source elsewhere, FU-002).

## Legacy / Backward-Compatibility Verdict

`Pass`. No alias and no re-export.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One commit on top of `61b9af571e`, then the checks of the design's sequence | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. Exact diff and line-level list.

## Design Walk Verdict

`Pass`. My walk on `42d4911ab9` + SD-09 (round 3), which SR-007 changes only by AR-04:
- **AC-001:** the greps for steps 6–12 are as stated. I did not run the flag tool; SD-13 reports none in the three folders.
- **AC-002:** 6 of 24 files emit identical JS; the rest differ only as AC-002 lists.
- **AC-003:** the gate passes: production 0, tests 773 in 265, baseline unchanged. The server, devkit and Brief Studio builds exit 0. The 81 suites: 73 passed, 7 skipped, 1 failed; in tests, 738 passed, 51 skipped, 2 failed (791). The 2 failures are the known root-only E-002/E-004.
- **AC-004:** the new case and its control, as under UC-003.

## Material Premise Validation

No assumed scenario is involved. AR-003 rests on the two call sites, not on a scenario.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`, Design Impact.

## Findings

### AR-003 (Medium) — a branch of `inspectSkillSource` never runs, and the design defers it

- **Protects:** UC-001 and the whole-file check (DEC-003), under the user's direction to remove unused code. The team's `design-principles.md` (17, No Dead Code) names "branches that can never run" first in its list, and has them removed "in the files and modules a change touches". Only dead code found elsewhere becomes a follow-up.
- **Evidence:**
  - `S/src/skills/services/skill-service.ts:188–196` (with SD-12) handles `layout === "github_repository"` and, in the other branch, every other layout with `tier ?? 3`.
  - Its only callers, `skill-source-service.ts:163` and `:219`, both pass `layout: "github_repository"` and no `tier`. No test calls the method, and its name occurs nowhere else in the repository.
  - Step 13 already edits this method.
- **On the reason for deferring (FU-007):** "it changes the method's contract" is true, but the contract is internal and both callers are in this repository. Nothing a user or another system can reach changes. The Out Of Scope line was added with SR-007 and rests on no decision of the user.
- **Required update:**
  - `inspectSkillSource` takes only `path` and `excludedSourcePath`, calls `inspectGitHubSkillRepository`, then the name check with `layout: "github_repository"`, and returns the inspection. The order stays the same. A name that says GitHub fits it better; AR-06 uses `inspectGitHubSkillSource`.
  - Both callers in `skill-source-service.ts` follow.
  - Remove the Out Of Scope line and FU-007. Add the step. Update In Scope, AC-001, AC-002, E20 and the file counts. Name the dead-branch scan in DEC-003.
- **Tested fix:** `evidence/AR-06-probe-fix.diff` (2 files, +5 / −8) applies after SD-12. The increment becomes 20 files, +61 / −102; the whole change 37 files, +94 / −194, with 25 source files.
  - Gate PASS at the same baseline; pairs 76 / 220 / 254, 0 new, no finding; no unused name in `src/skills`.
  - Of the 35 suites that name these services, 31 passed and 4 are skipped, including the unit suites that import and update a GitHub source. No test file changes.
- **The newly touched file:** I checked all of `skill-source-service.ts`. The only member without a production reader is `resetInstance`, which tests use, as for `SkillService` (autobyteus-135).
- **Is the list complete now?** Two more scans cover the touched files: arguments with one value in every production call, and conditions the types rule out (`evidence/AR-05-dead-branches.txt`). This is the only branch shown to be dead.

AR-001 (round 1) and AR-002 (round 3) are `Resolved`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | N/A | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 8 | AR-003 |
| 11 | Design Walk | 10 | — |

Overall: **9.75 / 10** (8 applicable categories). Category 10 is below the bar of 9.5.

## Classification

`Design Impact`.

## Recommended Recipient

`/solution_designer`.

## Residual Risks

- **My own miss.** In round 3 I traced this very literal as "read" and did not see that its branch never runs.
- **Suggestions, not required.** Neither is dead code:
  - `subject` of a parsed team-local ID has only the value `"agent"` left. It could go in a later round.
  - Four `??` defaults stand on fields the types call non-null (AR-05). Only the types say they are unreachable.
- **Target drift.** If `origin/personal` moves before merge, compare the gate with the baseline of that day and check again for new users of the removed names.
- **Not run by me:** the flag tool, and `github-agent-package-import`, which needs its live gate. Its one-line edit rests on the typecheck.

## Latest Authoritative Result

- Review Decision: `Fail` (Design Impact)
- Material-Premise Gate: `Pass`
- Score: 9.75 / 10; Removal And Legacy 8 (AR-003)
- Notes: AR-002 is resolved exactly as proposed. One branch that never runs remains in the same method; a tested fix is attached.
