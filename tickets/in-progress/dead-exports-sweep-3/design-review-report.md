# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/dead-exports-sweep-3/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/dead-exports-sweep-3/investigation-notes.md` (E1–E11)
- Upstream Solution Revision Record: `tickets/in-progress/dead-exports-sweep-3/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/dead-exports-sweep-3/design-spec.md` (SR-002, records commit `3f763e187e`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001, FU-002); `evidence/SD-00-trial.diff`, `SD-01-measure.log`, `SD-02-test-files.txt`, `SD-03-unused-diagnostics.txt`
- My evidence: `evidence/AR-01-dead-members.txt`, `evidence/AR-02-probe-fix.diff`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/dead-exports-sweep-3/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-150 (Task 98, Round 34), Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `673baca1f7` (still current at review time);
  - my own runs in a throwaway worktree, removed afterwards: SD-00 applied with `git apply` and committed, then a frozen install, `prisma generate` and `prepare:shared`;
  - one heavy job at a time; load average about 2–3.3;
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`. 21 source files, +30 / −49.
- Architectural risk: `Low`. Interfaces only shrink. Emitted JS loses only `export` keywords and code nothing calls.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none. The fix for AR-001 keeps it Small/Low.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### Current code (verified)

- **The 30 dropped exports.** For each name:
  - the declaration-form grep of AC-001 is empty;
  - the declaration is found once, in its file;
  - `git grep -lw` across the repository (tickets excluded) finds only its own file. The exceptions are `ParsedTeamLocalDefinitionId` and `SKILL_NAME_CONFLICT_CODE`, which `autobyteus-web` declares as its own (E3).
- **The deletions.** `git grep -nw` for `getLocalTeamIdFromSourcePaths` and `validateFlatTeamDefinition` is empty.
  - `git log -S` shows one commit for each, the one that added it (`c0fd64e68b`, `37d05c7f71`). Neither has ever had a caller.
  - `FlatTeamDefinitionLookup` is still imported by the validator from the resolver, for `assertValidFlatTeamDefinition`. That function's 3 importers are unchanged.
- **Line citations.** All 30 lines of step 1 and both deletion ranges of step 2 match the base.
- **Every remaining export of the 21 files** has a user in S `src` outside its file. There are no `export *` or `export {}` lists, and no `…ForTests` hooks.
- **Class members of the 21 files (AR-001).** The design checked exports, unused locals and private members only. My scans of all members (`evidence/AR-01-dead-members.txt`) find three that nothing in production reads:
  - `SkillService.getSkills` (`skills/services/skill-service.ts:233–254`). No caller in `src` since `716a570374` (2026-05-31). Only `tests/unit/skills/services/skill-service.test.ts:195–202` and `S/docs/modules/skills.md:225` name it.
  - `AgentMdParseError.filePath` (`agent-definition/utils/agent-md-parser.ts:10`) and `TeamMdParseError.filePath` (`agent-team-definition/utils/team-md-parser.ts:9`). Both are public readonly fields that are set and never read. Each message already contains the path. Callers read only `instanceof` and `message`.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (interfaces show only what is used) | Changed | Fail: three dead members stay in touched files | E2–E7; AR-001 | Pass | Confirmed | AR-001 |
| UC-002 (definitions and skills behave as today) | Passing through | Pass | Emitted JS; 76 suites | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-00-trial.diff` | Pass | Pass | Pass | Pass. It applies cleanly: 21 files, +30 / −49 | Pass | None |
| `evidence/SD-01-measure.log` | Pass | Pass | Fail. The whole-file check (E6) covers private members only | Pass. Every other figure matches my run | Pass | AR-001 |
| `evidence/SD-02-test-files.txt` | Pass | Pass | Pass. 75 suites import a touched module's source and 1 imports its `dist` build | Pass | Pass | None |
| `evidence/SD-03-unused-diagnostics.txt` | Pass | Pass | Pass | Pass. Same 60 diagnostics as my run | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | Exports with no importer; functions never called | None |
| Decision explicit | Pass | DEC-002–DEC-004 | None |
| Decision supported | Fail | DEC-003 ("nothing more to remove") rests on a check that skipped public members | AR-001 |

## Data Contract Verdict

`N/A`. Nothing stored or exchanged changes.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

`N/A`. The runtime paths are unchanged.

## Boundary Encapsulation Verdict

`Pass`. Each module's public interface only shrinks, to what other modules use.

## Existing Capability / Subsystem Reuse Verdict

`N/A`. No new code.

## Ownership Overlap Verdict

`Pass`. With `validateFlatTeamDefinition` gone, `assertValidFlatTeamDefinition` is the only flat-team validation entry. With `getLocalTeamIdFromSourcePaths` gone, the local id is read only as the field of the source paths.

## Dependency Graph Verdict

`Pass`. No import statement changes. The only removed `export … from` is a type re-export. `check.mjs --base 673baca1f7` on my committed trial:
- pairs 76 / 220 / 254;
- 0 new pairs, 0 removed;
- review: no finding.

## Interface Boundary Verdict

`Pass`. Every dropped export has no importer: the typecheck gate passes, and my name check finds none.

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

`Fail` (AR-001). On the trial:
- `--noUnusedLocals --noUnusedParameters`: 60 in all, none in the touched files; the same set as SD-03.
- Every remaining export has a user.
- Three dead members remain in touched files (above). The team rule puts dead code in touched files in this ticket (ticket-scope.md, Principle 17). DESIGN.md rule 11 says production code keeps no method that only tests read.

## Legacy / Backward-Compatibility Verdict

`Pass`. No alias and no re-export. The rejection log covers both deletions.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One commit from `git apply SD-00`, then the cycle check, greps, the gate, the unused-name check, emitted JS and the suites | Pass | Pass | Fail (AR-001) | Fail |

## Example Adequacy Verdict

`Pass`. Exact diff and line-level list.

## Design Walk Verdict

`Pass` for what the design changes. My walk on the trial:
- **AC-001:** all greps as stated; cycles as above.
- **AC-002:** `ts.transpileModule` (ESNext, ES2022, comments removed), base against trial:
  - 12 of 21 files identical;
  - 7 files differ only by a dropped `export`;
  - `team-definition-source-paths` loses the one line of `getLocalTeamIdFromSourcePaths`;
  - the validator loses the 10 lines of `validateFlatTeamDefinition`. Nothing is added.
- **AC-003:**
  - the gate `pnpm typecheck` passes: production 0; tests 840 in 272 against the baseline of 840 in 272. `typecheck-baseline.json` is unchanged.
  - Built first (server, devkit, offline reinstall, Brief Studio). Then the 76 suites with `--maxWorkers=2`: 69 passed, 6 skipped and 1 failed. In tests: 712 passed, 48 skipped and 2 failed (762). The 2 failures are the known root-only E-002/E-004, exactly as SD-01.

The walk of the whole-file check is where AR-001 sits.

## Material Premise Validation

No assumed scenario is involved. AR-001 rests on code facts: no reader in `src` or `tests` (`git grep`), and the last caller's removal in `716a570374`.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. Classification: `Design Impact`.

## Findings

### AR-001 (Medium, Design Impact): three dead members stay in touched files

- **Protects:** UC-001, REQ-001 and REQ-003 (whole-file check), DEC-003, DESIGN.md rule 11, Principle 17.
- **Problem:** the design's whole-file check (E6, Legacy Removal Policy: "no member is write-only") scanned private members only. Three members of touched files have no production reader:
  1. `SkillService.getSkills` (`S/src/skills/services/skill-service.ts:233–254`). `716a570374` removed its last two callers. Only one unit test case reads it, and rule 11 forbids keeping it for that test.
  2. `AgentMdParseError.filePath` (`agent-md-parser.ts:10`), set at `:34`, `:43` and `:74`.
  3. `TeamMdParseError.filePath` (`team-md-parser.ts:9`), set at `:33`, `:42` and `:72`.

  The parsers' own `filePath` parameter is used for the message and stays.
- **Evidence:** `evidence/AR-01-dead-members.txt`.
- **Proportionate response:** add the three removals to the change, as `evidence/AR-02-probe-fix.diff` shows (4 files, +2 / −42 on top of SD-00):
  - delete `getSkills` and its test case at `skill-service.test.ts:195–202`;
  - drop `public readonly filePath?: string` from both constructors, and the 6 `filePath` second arguments;
  - drop `getSkills` from `S/docs/modules/skills.md:225`.

  On my probe:
  - the gate PASS at 840 in 272, with no baseline change;
  - unused check clean;
  - the 30 suites that name these files: 27 passed, 3 skipped, 0 failed.

  Then update:
  - the requirements' In Scope, REQ-001, AC-001, AC-002 and AC-003's "No test file changes": one test case is deleted. The Task text's "no test change" was written on the premise that nothing more needed removal; rule 11 says the test goes with the method;
  - E6 and DEC-003;
  - the design's Intended Change, Change Scope and Removal Plan.

  Emitted JS of `agent-md-parser.ts` and `team-md-parser.ts` then differs from the base: the field assignment and the second argument go. AC-002 needs that stated.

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
| 10 | Removal And Legacy | 8 | AR-001 |
| 11 | Design Walk | 10 | — |

Overall: **9.75 / 10** (8 applicable categories). Category 10 is below the 9.5 bar, so the review fails.

## Classification

`Design Impact`. The correction is removal under the team's standing dead-code rule, with no new product behavior. The Solution Designer updates the requirements' scope within the Task 98 direction. It decides whether the Task text's "no test change" needs the delegating agent's acknowledgement.

## Recommended Recipient

`/solution_designer`.

## Residual Risks

- **`ApplicationOwnedAgentConfigParseError` and `AgentTeamDefinitionConfigParseError` are no longer exported.** No other file names them, so no `instanceof` check elsewhere depends on them. Their messages and names are unchanged.
- **The removed `filePath` fields.** A console or inspect dump of these errors no longer shows a separate `filePath` property. The message still carries the path, and no code reads the field.

## Latest Authoritative Result

- Review Decision: `Fail` (Design Impact)
- Material-Premise Gate: `Pass`
- Score: 9.75 / 10; Removal And Legacy 8 (AR-001)
- Notes: everything the design changes reproduces exactly on `673baca1f7` + SD-00:
  - the greps;
  - cycles 76/220/254 with no finding;
  - emitted JS;
  - the gate at the baseline;
  - the 76 suites, as SD-01.

  The only gap is the three dead members of AR-001. My probe of their removal passes the gate and its suites.
