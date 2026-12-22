# Implementation handoff · autobyteus-150 (Round 34) · dead-exports-sweep-3

**State:** design steps 1–14 implemented; ready for independent code review (second round, after CRR-001). Branch `codex/dead-exports-sweep-3`; code commits `61b9af571e` (steps 1–5) and `c43540ed21` (steps 6–14); evidence commit `3d3f3061bf`; base `origin/personal` `08e2a74b86`, merged as `3bc6316e18`. Worktree `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-3`.

`origin/personal` was re-fetched after the checks: `9e5503e2d7`, one commit that only adds autobyteus-910's delivery records under `tickets/`. Not merged; it reaches no check.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: the user's standing rule put this Small/Low design through architecture review (latest: Pass, ARCH-REV-005, 10/10, no open finding) and requires an independent code review before merge (DEC-005).
- Requirements doc: [requirements-doc.md](requirements-doc.md)
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Solution revision record: [solution-revision-record.md](solution-revision-record.md)
- Design spec: [design-spec.md](design-spec.md)
- Supplemental task artifacts: [solution-handoff.md](solution-handoff.md), [SD-04-trial.diff](evidence/SD-04-trial.diff) (steps 1–5), [SD-14-increment.diff](evidence/SD-14-increment.diff) (steps 6–14), [SD-14-test-files.txt](evidence/SD-14-test-files.txt), [SD-15-remeasure-sr008.log](evidence/SD-15-remeasure-sr008.log), [follow-ups.md](follow-ups.md)
- Design review report: [design-review-report.md](design-review-report.md)
- Architecture review revision record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Triggering rework report: [code-review-report.md](code-review-report.md), [code-review-revision-record.md](code-review-revision-record.md) (CRR-001, CR-001)

## Current Implementation Summary

Two source commits; together 37 files, +94/−194 against `08e2a74b86`. No behaviour change is intended.

**Steps 1–5, `61b9af571e`** (23 files, +33/−92; unchanged since CRR-001): 30 `export` keywords dropped; `getLocalTeamIdFromSourcePaths`, `validateFlatTeamDefinition` and a re-export deleted; `SkillService.getSkills` deleted with its test case and doc mention; the parse errors' `filePath` field removed.

**Steps 6–14, `c43540ed21`** (20 files, +61/−102; the same diff as `SD-14-increment.diff` apart from the `index` lines, SHA-256 of both starts `ddc271fd9fc6d967`):

- Removed members that were filled and never read: `localTeamId` on team source paths (orphaned by step 2), `localAgentId`, the seven ownership fields of `AgentSourcePaths`, `normalizedLocalAgentId` in one result, `ownerApplicationId` in the member-resolution types.
- Removed what no production code calls: the Team service's `reloadAgentPackageDefinitions`, both `getDisabledSkills`, one `logger.error`.
- `inspectSkillSource` is now `inspectGitHubSkillSource`: no branch for other layouts, no unread `validation` field; it inspects first, then checks names.
- Saving a team-local agent still calls `readTeamOwnership` before writing, without using the result, with a comment and a new test case (REQ-004).
- Nine test files and two docs follow.

- Implementation cycle: `Rework`
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-005` to `SR-008`
- Related architecture-review revision IDs: `ARCH-REV-003` to `ARCH-REV-005`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E and delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-001`

## Routing Classification

- Task size: `Small`
- Architecture risk: `Low`
- Design classification evidence: design spec, "Task Size And Architectural Risk"
- Classification: `Confirmed`
- Rationale: the change is the designed 37 files. Emitted JavaScript differs only as AC-002 lists (IMP-21); the typecheck is at its baseline (IMP-23); folder pairs are unchanged (IMP-22). No stored data, contract or build input changes.
- Selected route: `Code Review`. The Small/Low handoff rule would go to `/api_e2e_engineer`; the user's standing rule (DEC-005) requires the code review.
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Exports without importers and dead members of the touched files are gone; no new folder pair | `autobyteus-server-ts/src/{agent-definition,agent-team-definition,skills}` and `agent-package-definitions/providers/agent-org-folder-reader.ts` | Done. IMP-20, IMP-22 |
| UC-002 | Runtime behaviour of agent definitions, team definitions and skills unchanged | Same paths; the manual reload runs through `AgentDefinitionService.reloadAgentPackageDefinitions`; skill sources are inspected through `inspectGitHubSkillSource` | Preserved. IMP-21, IMP-26, IMP-27 |
| UC-003 | Saving a team-local agent is the same in every state of `team.md` | `providers/agent-definition-source-paths.ts` → `file-agent-definition-provider.ts` | Preserved. New case passes and fails without the read (IMP-26, IMP-32). The readable and malformed states rest on the designer's probe (AC-004); I did not rerun it |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

All under `autobyteus-server-ts/`:

- `src/agent-definition/providers/agent-definition-source-paths.ts`: the kept `team.md` read and its comment.
- `src/skills/services/skill-service.ts`, `skill-source-service.ts`: the renamed inspection and its two callers.
- `src/agent-team-definition/providers/team-definition-source-paths.ts` and `src/agent-package-definitions/providers/agent-org-folder-reader.ts`: `localTeamId`.
- `tests/unit/agent-definition/team-local-agent-discovery.test.ts`: the REQ-004 case.
- `tests/unit/skills/disabled-skills-store.test.ts`: the same ten cases through `isDisabled` and the stored file.

## Important Assumptions

- No code outside this repository imports these server source modules. The typecheck and greps cover importers inside it.

## Known Risks

- **Target drift.** If `origin/personal` moves again before merge, compare the typecheck gate with that day's baseline and search again for users of the removed names.
- **The `team.md` read looks unused.** The comment and the new case guard it; whether it is worth keeping is FU-006.
- **Whole-object error logs** no longer show a separate `filePath`; the message still carries the path.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: behaviour-preserving removal of dead code.
- Reviewed root-cause classification: not a defect fix; exports nobody imports and members nobody calls or reads.
- Reviewed refactor decision: `Refactor Needed Now` (the removal is the whole change).
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence: IMP-20, IMP-21, IMP-24.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`, on the type-aware scans of the final tree (IMP-20). The member scan's 37 hits are the design's traced ones: all read through an equal type except `resetInstance` on two services and `AgentOrgFolderReader.kind`, each kept for a stated reason (E16, E21).
- Correction to the first handoff: it said the same on the strength of the unused-name check alone, which cannot see write-only members or fields. CR-001 was right.
- Dead code found elsewhere, in `follow-ups.md`: FU-003 (mine, round 1), FU-004 and FU-005 (the designer's). Nothing new this round.
- Shared structures remain tight: `Yes`
- Shared design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Size guardrails: `Yes`. No changed source file grows; the largest has 427 non-empty lines.

## Persisted Data Transition Check

- Approved decision: `Not Affected` (design spec, "Data Contract")
- Follows the decision without a migration or version-specific fallback: `Yes`
- Direct-use, migration and deviation: `N/A` / `None`

## Environment Or Dependency Notes

- The application restarted at 17:09 UTC during the first run of IMP-30. It left no process and no tracked change; the run was repeated in full.
- The server `dist/` was rebuilt from the change (IMP-25). The untracked `dist/` folders in the worktree come from setup and are not committed.

## Test Impact Plan

Written at `582b2954f1` before changing code. S = `autobyteus-server-ts`. Base `origin/personal` `e19bc82c07` (fetched 2026-12-22; no newer commit).

**Change.** Design steps 1–5 (`evidence/SD-04-trial.diff`): 30 `export` keywords, two never-called functions and one re-export, `SkillService.getSkills`, the two parse errors' `filePath` fields. No behaviour change.

**Search.** All 33 removed or un-exported names, searched in every test, spec and `test-support/` file: only `getSkills` is named by a test (`tests/unit/skills/services/skill-service.test.ts`). No test reads a parse error's `filePath`; `md-centric-provider.integration.test.ts` checks `toBeInstanceOf`.

**Picked groups** (`TEST-CATALOG.md`): `agent-definitions`, `teams`, `skills` (changed code), `agent-packages` (reads definitions through the changed providers), `others` (every ticket).

| Decision | Tests | Reason |
| --- | --- | --- |
| Remove one case | `skill-service.test.ts` "returns resolved skills by configured names and skips unknown entries" | It proves only the deleted method. Configured-skill resolution stays covered by the file's `resolveConfigured…` cases. |
| Keep, rerun | The 78 suites of `evidence/SD-06-test-files.txt` (22 groups) | Every suite that imports a changed file directly, from `src` or `dist`. |
| Keep, rerun | `others`: server architecture, unit and integration files; web `others` specs; `autobyteus-ts` and `scripts/` files | Architecture checks read server source. |
| Keep, rerun | `pnpm test:conversation-order`, `pnpm test:native-input-history` | `test-support/conversation-order` imports all 21 changed source files transitively (TESTING.md "Choosing the path"). |
| Add, update | None | No new behaviour. |

Not picked: the other groups. Their code is unchanged, and the change removes no name, runtime value or input that they use. Tests that reach the changed modules only through another module stand on the emitted-JS comparison (nothing they can execute differs) and the typecheck.

**Other checks.** AC-001 greps and the flag tool; AC-002 emitted JS; server and web typecheck; unused-name check on the touched files; `check:module-cycles --ticket`; server build before the suites; test catalog, licensing, artifact hygiene, secrets, web guards.

## Test Impact Plan, round 2 (design steps 6–14)

Written at `f73258c208` before changing code. Base `origin/personal` `08e2a74b86`, already merged (fetched 2026-12-22; no newer commit).

**Change.** `evidence/SD-14-increment.diff`: the remaining dead members and exports, 25 source files in all with round 1. No behaviour change. It also changes nine test files and two docs.

**Search.** Every removed or renamed member, searched in tests, specs and `test-support/`: `getDisabledSkills` (`disabled-skills-store.test.ts`), the Team service's `reloadAgentPackageDefinitions` (five files and one stub), the ownership fields (`team-local-agent-discovery.test.ts`). All are among the nine files the diff updates. No test calls `inspectSkillSource`, `buildApplicationOwnedAgentSourcePaths` or `logger.error` of `skill-service.ts`.

**Picked groups** (`TEST-CATALOG.md`): `agent-definitions`, `teams`, `skills`, `agent-packages` (changed code and tests), `collaboration` and `app-runtime` (one changed test each), `others`.

| Decision | Tests | Reason |
| --- | --- | --- |
| Update (in the diff) | the nine test files | They name removed members (DEC-007). |
| Add (in the diff) | `team-local-agent-discovery.test.ts` "does not write a local agent's files when its team.md cannot be read" | REQ-004, AC-004. Check that it fails without the kept read. |
| Keep, rerun | the 87 suites of `evidence/SD-14-test-files.txt` (22 groups) | All 79 test files that import a changed file directly, and 8 more. |
| Keep, rerun | 8 suites that reach changed files through `agent-package-definitions-test-support.ts` or `skills/github/fixtures.ts` and are not in that list | The change removes real members on those paths, not only types and `export`. |
| Keep, rerun | `others`: server files, web `others` specs; `pnpm test:conversation-order`; both typechecks; repository gates | Every ticket; `conversation-order` imports changed modules transitively; my round-1 web specs run was red and the merged base carries the fix. |
| Still holds | `test:native-input-history` (IMP-10), `scripts/` (IMP-13), `autobyteus-ts` `others` (IMP-14) | Neither the merged base nor this change touches `test-support/`, `scripts/` or `autobyteus-ts`; the harness still cannot load. |

Not picked: the other groups; their code and the names they use are unchanged.

## Checks Run

Current results, 2026-12-22, Linux aarch64, Node 22.23.5, pnpm 10.28.2. "iso" = `env -i`, scratch `HOME`/`TMPDIR`, private network namespace (loopback only). S = `autobyteus-server-ts`. Full logs were in scratch; `evidence/` holds them whole or as excerpts.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-20 | AC-001 greps, flag tool, export, member, literal-field and dead-branch scans | c43540ed21 | iso | 25 touched source files | AC-001 | Pass | [IMP-20](evidence/IMP-20-greps-scans.log) | `round-2 grep problems: 0`; `exports checked: 55` with no hit; 37 member hits; each of the three literal and branch scans `same` as SD-15; `flags in the three folders: 0` |
| IMP-21 | Emitted JS, `08e2a74b86` against head (`emit-cmp.cjs`) | c43540ed21 | iso | 25 source files | AC-002 | Pass | [IMP-21](evidence/IMP-21-emitted-js.log) | 6 `(identical)` of 25 |
| IMP-22 | `pnpm check:module-cycles --ticket` | c43540ed21 | iso | module graph | AC-001 | Pass | [IMP-22](evidence/IMP-22-cycles.log) | pairs 76/220/254; `new reciprocal folder pairs: 0`; `review: no finding` |
| IMP-23 | `pnpm -C S typecheck` | c43540ed21 | iso | S src and tests | AC-003 | Pass | [IMP-23](evidence/IMP-23-server-typecheck.log) | `production errors: 0; test-file errors: 773 in 265 files (baseline 773 in 265 files)` |
| IMP-24 | `tsc` on the build and tests configs with `--noUnusedLocals --noUnusedParameters` | c43540ed21 | iso | S src and tests | AC-003 | Pass | [IMP-24](evidence/IMP-24-unused-names.log) | 52 server-src diagnostics, none in a touched file; `unused-name diagnostics in them: 0` for the 10 changed test files |
| IMP-25 | `pnpm -C S build` | c43540ed21 | iso | server build | AC-003 | Pass | [IMP-25](evidence/IMP-25-server-build.log) | `Sanitized built-module/bootstrap smoke passed` |
| IMP-26 | the 87 suites of `SD-14-test-files.txt`, `--maxWorkers=2` | c43540ed21 | iso, uid 0 | every test importing a changed file | UC-002, UC-003, AC-003, AC-004 | Fail (predates, root only) | [IMP-26](evidence/IMP-26-suites.log) | `1 failed \| 79 passed \| 7 skipped (87)`; `2 failed \| 806 passed \| 51 skipped (859)`; only E-002 and E-004 |
| IMP-27 | 8 suites reaching changed files through two test helpers | c43540ed21 | iso | package definition services, skill sources | UC-002 | Pass | [IMP-27](evidence/IMP-27-suites-through-helpers.log) | `Test Files 8 passed (8)`; `Tests 63 passed (63)` |
| IMP-28 | `others` group, server files (35); control with the changed files at the base | c43540ed21; control: 08e2a74b86 files | iso | architecture checks, e2e helpers | every ticket | Fail (predates) | [IMP-28](evidence/IMP-28-server-others.log), [control](evidence/IMP-28-server-others-base-control.log) | `1 failed \| 34 passed (35)`; only `expected [ 'NAS-86' ]`, also in the control |
| IMP-29 | `pnpm test:conversation-order --maxWorkers=2` | c43540ed21 | iso | changed server modules through the run stream | UC-002 | Pass | [IMP-29](evidence/IMP-29-conversation-order.log) | `Tests 85 passed (85)` |
| IMP-30 | `pnpm -C autobyteus-web typecheck` | c43540ed21 | iso | web, which compiles server src | AC-003 | Pass | [IMP-30](evidence/IMP-30-web-typecheck.log) | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-31 | web `others` specs (6 files) | c43540ed21 | iso | web guards and audits | every ticket | Pass | [IMP-31](evidence/IMP-31-web-others.log) | `Test Files 6 passed (6)`; `Tests 18 passed (18)` |
| IMP-32 | the REQ-004 test file with the kept read replaced by a comment, then restored | c43540ed21 + that mutation | iso | the new case | AC-004 | Pass (the case failed, as it must) | [IMP-32](evidence/IMP-32-read-removed.log) | `× does not write a local agent's files when its team.md cannot be read` |
| IMP-33 | test catalog, licensing, artifact hygiene, secrets (`08e2a74b86..HEAD`), web-boundary, localization-boundary and literals guards | c43540ed21 | iso | repository | every ticket | Pass | [IMP-33](evidence/IMP-33-gates.log) | `3694 test files in 65 groups ... OK`; `secret gate: PASS`; each guard `Passed` |
| IMP-10 (reused) | `pnpm test:native-input-history --maxWorkers=2` | 61b9af571e | iso | harness does not load | every ticket | Fail (predates) | [IMP-10](evidence/IMP-10-native-input-history.log) | `Failed to resolve import "~/services/agentCollaboration/agentRunCollaborationChildHydration"` |
| IMP-13 (reused) | `node --test` on the 8 `scripts/` test files | 61b9af571e | iso | repository scripts | every ticket | Pass | [IMP-13](evidence/IMP-13-scripts.log) | `# pass 116`, `# fail 0` |
| IMP-14 (reused) | `autobyteus-ts` `others` files (2) | 61b9af571e | iso | core test setup | every ticket | Pass | [IMP-14](evidence/IMP-14-ts-others.log) | `Tests 4 passed (4)` |

The other round-1 results (IMP-01 to IMP-09, IMP-11, IMP-12, IMP-15 to 19, on `61b9af571e`) are replaced by the rows above; their evidence files stay.

**The failures, none from this change:**

- IMP-26, E-002/E-004 of `remove-built-in-project-task-manager-startup.e2e.test.ts`: the test blocks a removal with `chmod 0o555`, which root ignores. FU-010 of `tickets/done/application-configuration-follow-ups`; the designer's runs show the same.
- IMP-28, `node-access-boundaries`, scenario NAS-86 named by no test: left so on purpose by autobyteus-910 (FU-910-06, DEC-014 there).
- IMP-10: the harness imports a web module that does not exist on the base. FU-912-06; its rewrite is autobyteus-827.

**Base merged this round:** yes, `08e2a74b86` (merged by the Solution Designer as `3bc6316e18`); last validated before it: `61b9af571e`.

1. Whole-tree checks, rerun: IMP-22, IMP-23, IMP-25, IMP-30, IMP-33.
2. Files of this ticket resolved by hand: none.
3. This ticket's tests whose code the base changed: the base changed none of the 37 files; the suites reran anyway for the new commit (IMP-26, IMP-27).
4. Incoming tests that exercise changed code: every test on the merged tree that imports a changed file directly is in IMP-26.

Stands: IMP-10, IMP-13, IMP-14 (the base changed nothing in `test-support/`, `scripts/` or `autobyteus-ts`).

**Not run, and why:**

- API/E2E validation: downstream.
- The 7 files IMP-26 skipped are live-gated. One of them is a changed test file, `github-agent-package-import.integration.test.ts`: its change (one cleanup line removed) is only type-checked.
- `autobyteus-web/tests/e2e/others/native-video-node.mjs`: a fixture node for the phone video tests; it asserts nothing.
- Test groups not picked (see the Test Impact Plans).

## Frontend Rendered-Result Check

`Not Applicable`: server code, its tests and two server docs; no file under `autobyteus-web` changes.

## Downstream Coverage Hints / Suggested Scenarios

- Review `c43540ed21` against `SD-14-increment.diff`; the places that are more than deletion are the kept `team.md` read and `inspectGitHubSkillSource`.
- Four test stubs of `assertNoIncomingSkillNameConflicts`, in files this ticket does not touch, still return an object. TypeScript accepts that for a `void` method.
- Saving a team-local agent: readable, malformed and unreadable `team.md`. Adding and updating a GitHub skill source, including a name conflict.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E validation is still required after code review, as routed by the Code Reviewer. My runs above are implementation checks, not sign-off.
