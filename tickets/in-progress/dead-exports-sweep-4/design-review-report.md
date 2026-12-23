# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-001)
- Upstream Investigation Notes: `investigation-notes.md` (E1–E14)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-002, records commit `bb837c79e5`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001–FU-003); `evidence/SD-01` to `SD-06`
- My evidence: `evidence/AR-01-probe-fix.diff` (applies after SD-01; 2 files, +40 / −42)
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete (Task autobyteus-152)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - `origin/personal` has moved to `989c02b4ef` since: two commits that change only `TESTING.md` and another ticket's record;
  - I applied SD-01 to `bb837c79e5` in a throwaway worktree, installed and built it, and ran the checks there. It applies cleanly: 27 files, +135 / −174;
  - S = `autobyteus-server-ts`, P = `S/src/agent-package-definitions`. All other paths are in this ticket folder.

## Routing Classification Review

- Task size: `Small`. 19 source files and 8 test files.
- Architectural risk: `Low`. Interfaces only shrink.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing user rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (interfaces show only what is used) | Changed | Three options only tests set remain | My scans | Pass | Confirmed | AR-001 |
| UC-002 (loading, reloading and reading definitions) | Passing through | Pass | Emitted JS; 45 suites | Pass | Confirmed | None |
| UC-003 (a file or folder changes on disk) | Passing through | Pass | Emitted JS; faults put into the watcher | Pass | Confirmed | None |
| UC-004 (a broken AgentOrg is refused or listed) | Passing through | Pass | Emitted JS; SD-06 | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-trial.diff` | Pass | Pass | Pass | Pass. It matches the spec | Pass | Changes with AR-001 |
| `evidence/SD-02` to `SD-04`, `SD-06` | Pass | Pass | Pass | Pass. My typecheck, cycle, emitted-JS and suite figures are the same | Pass | None |
| `evidence/SD-05-mutants.log` | Pass | Pass | Pass | Pass. I repeated M1, M4 and M6 with the new tests: same results | Pass | None |
| `follow-ups.md` | Pass | Pass | Two rows missing (AR-002) | Pass | Pass | AR-002 |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | Code that production does not use | None |
| Decision explicit | Pass | DEC-001–DEC-007 | None |
| Decision supported | Pass, except part of DEC-005 | AR-001 | AR-001 |

- **DEC-002 accepted.** The 9 TEST-ONLY exports name things production runs.
- **DEC-003 accepted.** The changed tests check the same things through what production uses.
- **DEC-004 accepted.** The client gets `code`.
- **DEC-005 accepted for `createWatcher`, `createParentFolderWatch` and `logger`.** They stand for the operating system's events and the console. Not accepted for the reloader's other three options (AR-001).

## Data Contract Verdict

`N/A`. Nothing stored or exchanged changes.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

`N/A`. The runtime paths are unchanged.

## Boundary Encapsulation Verdict

`Pass`. Each module's interface only shrinks.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. The tests wait through `syncPackageFolders`, which already runs after all queued work, also after `close()`.

## Ownership Overlap Verdict

`Pass`. One service method for the full reload remains. The two copies of the folder-name rule are recorded (FU-002).

## Dependency Graph Verdict

`Pass`. `check.mjs --base bb837c79e5`: pairs 76 / 220 / 254, 0 new; review: no finding.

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

`Fail`. AR-001. The rest is complete: I scanned members, literal fields, constant arguments and impossible conditions of the 19 source files, and every other hit is ruled on in E9. No unused name in the 27 files.

## Legacy / Backward-Compatibility Verdict

`Pass`. No alias and no re-export.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One commit, then the checks of the design's sequence | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. Exact diff and line-level list.

## Design Walk Verdict

`Pass`. My runs:
- **AC-001:** the greps are as stated. I read the flag tool's result in SD-02 and did not run the tool.
- **AC-002:** 4 of 19 files emit identical JavaScript. The others differ only by dropped `export` keywords and the listed removals. The watcher keeps its own `ready` and `error` listeners.
- **AC-003:** the gate passes: production 0, tests 773 in 265, baseline unchanged, with SD-01 and again with AR-01. The 45 suites, with SD-01 plus AR-01 and the server rebuilt: 45 files, 437 passed, 4 skipped, 0 failed.
- **AC-004, the tests you asked me to look at hardest:**

| Fault put into the watcher | Result with the new tests |
| --- | --- |
| M1: an UNAVAILABLE watch keeps its catch-up | the expected unit case fails |
| Events are handled after the watch stopped | the process-exit case fails |
| Catch-up delay 250 ms instead of 300 | 2 unit cases fail |
| M4: no catch-up at all | the integration suite passes (14), so real file events are what it covers |
| M6: watches opened without `chokidar.watch` | 13 integration cases fail |

The integration suite passed in 5 of 5 further runs.

## Material Premise Validation

No finding rests on an assumed scenario. Both are about code structure.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`, one Medium finding. A tested fix is attached.

## Findings

### AR-001 · Medium · Three options of the reloader exist only for its tests

- **Protects:** UC-001, REQ-001, AC-001; DESIGN.md rule 11 ("Production code keeps no … parameter … that only tests read"; "A test depends on it" is never a reason).
- **Where:** `P/services/agent-package-definition-reloader.ts`: `settleQuietMs`, `settleCapMs`, `isRootPresent`, with the three fields and the `Math.max` that serve them.
- **What is wrong:** production builds the reloader in one place and, after SD-01, sets none of the three. Only `agent-package-definition-reloader.test.ts` does. DEC-005 keeps them because its tests need values the default cannot give. They do not:
  - every case with a fake clock passes 1000 and 3000, which are the production values;
  - the other cases pass 60 s so that nothing settles by itself. A fake clock gives the same, and it is the reason `catchUpDelayMs` goes;
  - "the folder is missing" is a folder that is really removed. The default looks at the disk.
- **Required update:** take over `evidence/AR-01-probe-fix.diff`, or do the same another way; correct DEC-005, Intended Change 6 and E9.
- **Tested:** 17 of 17 cases pass, 15 times in a row. Six faults put into the reloader:

| Fault | Tests of SD-01 | Tests of AR-01 |
| --- | --- | --- |
| Quiet period halved | 1 fails | the same 1 fails |
| Quiet period doubled | 1 fails | the same 1 fails |
| No re-read after an early read | 1 fails | the same 1 fails |
| A missing folder counts as present | 1 fails | the same 1 fails |
| No cap on the quiet period | not caught | not caught |
| The real folder check itself is wrong | not run: these tests replace that check | 1 fails |

  With AR-01 the whole change is 27 files, +173 / −214.

### AR-002 · Low · Two leftovers of the same kind outside the two folders are not recorded

- **Protects:** REQ-001's basis (the sweep records what it leaves), design-principles.md 17.
- **What is missing in `follow-ups.md`:**
  - `composeAgentPackageDefinitionFeed` takes `createParentFolderWatch` (`S/src/compositions/agent-package-definition-feed-composition.ts:31, 39`). No source and no test sets it. E9 only says that the watcher's factories "may be `undefined`".
  - `settleQuietMs` and `settleCapMs` of `createSkillUpdateNotices` and `SkillFolderWatcher` (`S/src/skill-update-notices/`). Only two test files set them (150 and 600). Whether real file watching needs the shorter times there is for that ticket to decide.
- **Required update:** add them to `follow-ups.md`. The first is two lines, so removing it here is fine too.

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
| 10 | Removal And Legacy | 8 | AR-001, AR-002 |
| 11 | Design Walk | 10 | — |

Overall: **9.75 / 10** (8 applicable categories). Every category needs at least 9.5 to pass.

## Classification

`Design Impact`.

## Recommended Recipient

`/solution_designer`.

## Residual Risks

- **Suggestion, not required:** no test catches a missing cap on the reloader's quiet period, before or after this change. "caps the settle window for a continuous burst" reads at the end, and that read applies everything by itself. Checking `published` before that read makes it catch the fault (I tried it). Do not wait with `vi.waitFor` there: it moves the fake clock and hides the fault again. It is an old gap, so a follow-up is fine.
- **FU-003** is rightly outside this ticket: it is an existing bug in a file this round does not touch.
- **Not run by me:** the flag tool, M2 and M3 exactly as SD-05 words them, SD-06's probe, and the 4 cases that root skips. For these I rely on the designer's logs.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: 9.75 / 10 (8 applicable categories; Removal And Legacy 8)
- Notes: AR-01 is a complete, tested fix for AR-001. AR-002 is a record only.
