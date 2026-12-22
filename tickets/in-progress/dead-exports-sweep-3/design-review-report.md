# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-006)
- Upstream Investigation Notes: `investigation-notes.md` (E1–E19)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (steps 6–12, records commit `42d4911ab9`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001–FU-006); `evidence/SD-09-increment.diff`, `SD-09-test-files.txt`, `SD-10-remeasure-sr006.log`, `SD-11-remeasure-merged.log`, `CR-01-dead-members.txt`
- My evidence this round: `evidence/AR-03-unread-literal-fields.txt`, `evidence/AR-04-probe-fix.diff`
- Relevant Solution Revision IDs: SR-005, SR-006
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: SR-005 and SR-006, one Design Impact revision for the code review's CRR-001 CR-001
- Prior Review Round Reviewed: ARCH-REV-002 (Pass 10)
- Latest Authoritative Round: 3
- Current-State Evidence Basis:
  - base `origin/personal` `08e2a74b86`, merged into the branch as `3bc6316e18` and current at review time; steps 1–5 are implemented as `61b9af571e`;
  - my own run in a throwaway worktree: SD-09 applied to `42d4911ab9` and committed, then a frozen install, `prisma generate` and `prepare:shared`;
  - S = `autobyteus-server-ts`. All other paths are in this ticket folder.

## Routing Classification Review

- Task size: `Small`. The increment is 19 files, +54 / −91; the whole change is 36 files, +87 / −183.
- Architectural risk: `Low`. Interfaces only shrink.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing user rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (interfaces show only what is used) | Changed | Fail | One returned field that nothing reads stays (AR-002) | Pass | Confirmed | AR-002 |
| UC-002 (definitions and skills behave as today) | Passing through | Pass | Emitted JS; 81 suites | Pass | Confirmed | None |
| UC-003 (saving a team-local agent) | Preserved | Pass | `readTeamOwnership` stays at the same place in the emitted JS. With the call removed, the new test case fails because the agent file was written; with it, 2 of 2 pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-09-increment.diff` | Pass | Pass | Fail: lacks AR-002's removal | Pass. It applies cleanly | Pass | AR-002 |
| `evidence/SD-10…`, `SD-11…` | Pass | Pass | Fail: neither scan sees a returned literal's fields | Pass. Every figure I re-measured matches | Pass | AR-002 |
| `evidence/SD-09-test-files.txt` | Pass | Pass | Pass | Pass. The 81 cover every importer I find | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | Members and exports that nothing reads | None |
| Decision explicit | Pass | DEC-007, DEC-008, DEC-009 | None |
| Decision supported | Pass, with the gap of AR-002 | E15–E19 | AR-002 |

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

`Fail` (AR-002). The rest is complete:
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

`Pass`. My walk on `42d4911ab9` + SD-09:
- **AC-001:** the greps for steps 6–12 are as stated. I did not run the flag tool on this revision.
- **AC-002:** 6 of 24 files emit identical JS; the rest differ only as AC-002 lists.
- **AC-003:** the gate passes: production 0, tests 773 in 265, baseline unchanged. The server, devkit and Brief Studio builds exit 0. The 81 suites: 73 passed, 7 skipped, 1 failed; in tests, 738 passed, 51 skipped, 2 failed (791). The 2 failures are the known root-only E-002/E-004.
- **AC-004:** the new case and its control, as under UC-003.

## Material Premise Validation

No assumed scenario is involved. AR-002 rests on references, not on a scenario.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`, Design Impact.

## Findings

### AR-002 (Medium) — `inspectSkillSource` returns a field that nothing reads

- **Protects:** REQ-001 and UC-001: "no member of a touched source file is without a production reader, except those E16 lists". E16 does not list this one. DESIGN.md's rule on dead code (principle 17) puts it in this ticket, because `skill-service.ts` is a touched file.
- **Evidence:**
  - `S/src/skills/services/skill-service.ts:193–194` (with SD-09) stores the result of `assertNoIncomingSkillNameConflicts` and returns it as `validation`.
  - The two callers, `skill-source-service.ts:163` and `:219`, read only `records` and `warnings`. No test calls the method.
  - That field is also the only user of the result of `assertNoIncomingSkillNameConflicts`. The other callers (`agent-package-service.ts:401`, `skill-source-service.ts:128`) ignore it, so the return value goes too.
- **Why it was missed:** the member scan sees fields of declared types only. This object's type is inferred. E15 names that limit for `logger.error`, but no scan covered the other inferred literals.
- **Required update:** in `skill-service.ts`:
  - `inspectSkillSource` calls `this.assertNoIncomingSkillNameConflicts(incoming);` at the same place and returns `inspection`;
  - `assertNoIncomingSkillNameConflicts` returns `void`, without `return validation;`. It still throws on a conflict and logs the notices.
  - Fold this into the increment, the step list, AC-001, AC-002 and E16, and name the inferred-literal scan as part of the whole-file check.
- **Tested fix:** `evidence/AR-04-probe-fix.diff` (+3 / −4, one file) applies after SD-09. The increment becomes 19 files, +57 / −95; the whole change 36 files, +90 / −187. The gate passes at the same baseline; of the 35 suites that name these services, 31 passed and 4 are skipped. No test file needs a change: the three stubs that return a value still fit a `void` method.
- **Is the list complete now?** I scanned every object literal and every ignored return value in the 24 touched files (`evidence/AR-03-unread-literal-fields.txt`). This is the only hit without a reader.

AR-001 (round 1) stays `Resolved`.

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
| 10 | Removal And Legacy | 8 | AR-002 |
| 11 | Design Walk | 10 | — |

Overall: **9.75 / 10** (8 applicable categories). Category 10 is below the bar of 9.5.

## Classification

`Design Impact`.

## Recommended Recipient

`/solution_designer`.

## Residual Risks

- **My own miss.** The field was there in rounds 1 and 2, and I passed round 2 without seeing it. I also did not report it with `logger.error`.
- **Target drift.** If `origin/personal` moves before merge, compare the gate with the baseline of that day and check again for new users of the removed names.
- **Not run by me on this revision:** the flag tool, and `github-agent-package-import`, which needs its live gate. Its one-line edit rests on the typecheck.

## Latest Authoritative Result

- Review Decision: `Fail` (Design Impact)
- Material-Premise Gate: `Pass`
- Score: 9.75 / 10; Removal And Legacy 8 (AR-002)
- Notes: everything SR-005 and SR-006 change is sound and reproduces. One dead returned field remains in a touched file; a tested fix is attached.
