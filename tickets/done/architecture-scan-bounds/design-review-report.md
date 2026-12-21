# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/architecture-scan-bounds/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/architecture-scan-bounds/investigation-notes.md` (E1–E10)
- Upstream Solution Revision Record: `tickets/in-progress/architecture-scan-bounds/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/architecture-scan-bounds/design-spec.md` (SR-004, records commit `26a3b2d4eb`; SR-002 in round 1, SR-003 in round 2)
- Supplemental Task Artifacts Reviewed:
  - `solution-handoff.md`;
  - `follow-ups.md` (FU-001, FU-002);
  - `testing-md-proposal.md`, read for context only: it goes to the user through the Project Task Manager;
  - `evidence/SD-00-trial.diff`, `SD-01-classify.tsv`, `SD-02-durations.md`, `SD-M6-trial-1s.log`, `SD-M7-base-1s.log`.
- My evidence, added to `evidence/`:
  - `AR-01-dead-declarations.diff`: the removal behind AR-001, on top of SD-00;
  - `AR-02-files-read-per-case.txt`: the files each architecture case reads.
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003, SR-004
- Architecture Review Revision Record: `tickets/in-progress/architecture-scan-bounds/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: the Design Impact revision SR-004, for the Implementation Engineer's IR-001 DI-001 (`evidence/IMP-04-typecheck.excerpt.log`): the server typecheck gate fails on a lower count until `typecheck-baseline.json` is shrunk. Small/Low. Implementation's tests commit `6f0988be1b` waits on this.
- Prior Review Round Reviewed: 2 (ARCH-REV-002, Pass 10)
- Latest Authoritative Round: 3
- Current-State Evidence Basis:
  - base `origin/personal` `2e9eb4e7d2`;
  - my own runs in a throwaway worktree (removed afterwards) on this container host (10 CPUs, load average about 2.6), one heavy job at a time. I applied SD-00 with `git apply`, then the helper text of design step 1;
  - S = `autobyteus-server-ts`; APC = `agent-provider-composition-boundaries.test.ts`; AFB = `application-framework-boundaries.test.ts`.

## Routing Classification Review

- Task size: `Small`. 10 test files, 44 + / 35 − (SD-00).
- Architectural risk: `Low`. Tests only: one new constant and no production change.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none. With SR-004 the change is 10 test files (44 + / 423 −) plus 2 lines dropped from `typecheck-baseline.json`, still Small/Low.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### Current code (verified)

**The timeout.**
- `S/vitest.config.ts` sets no `testTimeout`, so vitest's default of 5 s applies (E2).
- vitest 4.1.12's `withTimeout` (`@vitest/runner` `chunk-artifact.js:2261`) also fails a synchronous case that returns after its limit ("took too long in microtask", `:2288–2291`).
- So a per-case bound applies to these synchronous scans, and raising it is the right lever.

**The 27 whole-tree cases.** I checked the classification by running the cases, not by reading the code.
- A probe setup file counted, per case, the files read, the folders walked and the child processes spawned (`evidence/AR-02-files-read-per-case.txt`).
- Exactly the 27 cases the design lists walk a whole root: S `src`, S `tests`, the web app, the applications, or the repository through `tracked-imports`' Python check. They read 2,384 to 9,680 files each; the cases that filter early (APC :507, the three application-computers cases) still walk S `src` (536 folders).
- Every other case walks a subfolder (at most 801 files: projects-boundaries' "apart" case over five `src` subfolders), builds a fixture under `/tmp`, reads named files, or spawns codegen.
- So the design's set is complete, and it is drawn by the kind of work, not by duration, as UC-002 needs.

**The existing bounds (E3).** On base, the 27 cases carry four local forms on 6 cases:
- APC's `WHOLE_SOURCE_SCAN_TIMEOUT_MS` (3 cases);
- AFB's bare `30_000` (:1736) and bare `15_000` (:2818);
- tracked-imports' `REPOSITORY_SCAN_TIMEOUT_MS` (1 case).

The other 21 have no bound. Round 2: the Current-State Read now says so (AR-003 resolved).

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (a loaded full run does not time out on whole-tree work) | Flaky under load | Pass | Pass (E1, E5–E9; my 1 s runs) | Pass | Confirmed | None |
| UC-002 (a new whole-tree case imports the one bound) | Changed | Pass | Pass (E3; the AC-001 grep on my build) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-00-trial.diff` | Pass | Pass | Pass | Pass. It applies cleanly, 10 files, 44 + / 35 − | Pass | None |
| `evidence/SD-01-classify.tsv` | Pass | Pass (E4) | Pass (round 2). E4 now says SD-01 has no root column, that the roots were read from the code, and that AFB :2305 and :2536 are not walks; it cites AR-02 for the 27 | Pass. My probe agrees | Pass | None |
| `evidence/SD-02-durations.md` | Pass | Pass | Pass | Pass. My durations are within its spread | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | None |
| `testing-md-proposal.md` | Pass | Pass | Pass | Pass. Not applied (AC-005) | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | Growing synchronous work under the 5 s default, with four local workarounds (E1–E3) | None |
| Decision explicit | Pass | One named bound now; a shared scan is a follow-up (E8, FU-001) | None |
| Decision supported | Pass | E8: the first case still pays the full scan, so a bound is needed either way | None |

## Data Contract Verdict

`N/A`. No stored or exchanged data.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001: vitest runs a whole-tree case → `withTimeout(body, WHOLE_TREE_SCAN_TIMEOUT_MS)` → the synchronous scan returns → under 60 s it passes or fails on its assertions; over 60 s it fails as timed out. A case that never returns is not interrupted at any bound (E13) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| UC-002: a new whole-tree case → imports `WHOLE_TREE_SCAN_TIMEOUT_MS` from `tests/helpers/whole-tree-scan-timeout.ts` → passes it as the third argument of `it()` | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`N/A`. No boundary changes: one exported number.

## Existing Capability / Subsystem Reuse Verdict

`Pass`.
- `S/tests/helpers/` is the shared helper folder of the server's tests (536 test files import from it).
- It already holds a file of named, load-dependent vitest limits: `os-latency-under-load.ts`, which TESTING.md cites.
- On base no architecture test imports from `tests/helpers/`; the design now says these 9 are the first (AR-003 resolved). The new edge is a test file importing a leaf, which is normal for tests.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| The bound of a synchronous whole-tree scan | `S/tests/helpers/whole-tree-scan-timeout.ts` (new); it replaces APC's and tracked-imports' local constants and AFB's two bare numbers | One owner | Pass. `git grep "TIMEOUT_MS\s*="` across S `tests` finds no other holder | None |
| Near neighbour: `os-latency-under-load.ts` (OS file-event and server-start latency) | `S/tests/helpers/os-latency-under-load.ts:1–12` | Separate owners (named in round 2) | Pass. Separate owners: that file is for the operating system's latency ("Only the tests that wait for such latency use these"), while this is CPU work that grows with the repository. A change to the fseventsd measurements would touch only that file | None |

## Dependency Graph Verdict

`Pass`.
- New edges: 9 files in `S/tests/architecture/others/` import `S/tests/helpers/whole-tree-scan-timeout.ts`.
- The helper imports nothing, so no cycle is possible. No source import changes, and the module-cycle checker covers source only.
- The relative path `../../helpers/whole-tree-scan-timeout.js` resolves; the typecheck shows it.

## Interface Boundary Verdict

`N/A`.

## Subsystem / Capability-Area Allocation Verdict

`Pass`. Test-only code stays under S `tests`.

## Reusable Owned Structures Verdict

`Pass`. One constant, defined once and used by 9 files (`git grep -lw` finds 10 files: the helper and the 9).

## Shared Structure Tightness Verdict

`Pass`. One number, with a doc comment that names the work it bounds and its measurements.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/tests/helpers/whole-tree-scan-timeout.ts` (new) | Pass | Pass | N/A | Pass | |
| 9 architecture test files | Pass | Pass | Pass (round 2: APC and AFB lose their 30 uncalled declarations) | Pass | |

## Subsystem / Folder / File Placement Verdict

`Pass`. See the Reuse verdict above.

## Removal / Decommission Completeness Verdict

`Pass` (round 2). In round 1 this failed (AR-001, AR-002); the record of that round follows.

- **Round 3 (SR-004): the typecheck baseline.**
  - The server gate (`pnpm -C S typecheck` = `node ./scripts/typecheck.mjs` with `pnpm prepare:source` first; `scripts/typecheck-gate/run-typecheck-gate.mjs:121–139`) fails when a test file's count goes down, until `--update-baseline` shrinks the file; the update refuses growth (TESTING.md:42).
  - **My miss in rounds 1–2.** I checked with raw `tsc` and compared error sets, not with the project's gate, so I did not see that the removal needs the baseline shrink. Implementation's DI-001 caught it.
  - On `26a3b2d4eb` (tests as in implementation's `6f0988be1b`: 10 files, 44 + / 423 −, the same as my round-2 build), with a frozen install in a fresh worktree:
    - `pnpm typecheck` exits 1: APC 0 (baseline 4), AFB 0 (baseline 1), 840 in 272 against 845 in 274;
    - `pnpm typecheck:update-baseline` exits 0, and its diff drops exactly the two lines `typecheck-baseline.json:24–25` (APC 4, AFB 1), nothing else;
    - `pnpm typecheck` then exits 0: PASS, 840 in 272 against 840 in 272.
  - A baseline that only shrinks is a build input that needs only the typecheck gate on a fresh clone (TESTING.md:354–356); the design makes that AC-006. I ran the server half above. The web typecheck reads none of these files and is implementation's AC-006 run.
- **Round 2 (SR-003).** Design step 3 and REQ-005 remove the 30 declarations by name, with `evidence/AR-01-dead-declarations.diff`, and step 2 removes the AFB :1735 comment. I applied SD-00, the helper text, the comment removal and AR-01, then removed the one double blank line in AFB (APC had none, as the design says). Result: 10 files, 44 + / 423 −.
  - `tsc --noUnusedLocals --noUnusedParameters`: nothing in the 10 files.
  - The only added lines are the 27 bounds, the 9 imports and the helper.

- **What the design removes.** The two local constants with their comments, and the two bare numbers. AC-001 on my build shows exactly 27 `}, WHOLE_TREE_SCAN_TIMEOUT_MS);` lines and 9 imports. The only other bounds are `server-package-contents` `120_000`, `web-generated-graphql-current` `180_000` and the fixture case AFB :2285 `30_000`.
- **The whole-file check of the 10 touched files** (`tsc --noUnusedLocals --noUnusedParameters`, then a fixed-point removal, plus an AST scan for write-only properties):
  - **APC:** 22 declarations nothing calls, 268 lines.
    - Round 1 (15 declarations): `AGENT_MANAGER_TESTS`, `AGENT_RUN_TESTS`, `ROOT_TEAM_RUN_TESTS`, `AGENT_RUN_SERVICE_TESTS`, `MIXED_MANAGER_TESTS`, `MIXED_BACKEND_FACTORY_TESTS`, `MIXED_HANDLE_TESTS`, `AGENT_TEAM_MANAGER_CONSTRUCTION_TESTS`, `AGENT_TEAM_MANAGER_INITIALIZATION_TESTS`, `requiredTeamBackendFactoryInitializer`, `agentTeamManagerOccurrences`, `validateSyntheticDeactivator`, `validateSyntheticFactoryOptions`, `validateSyntheticTeamManagerOptions`, `validateSyntheticAgentManagerOptions`.
    - Then unused once those are gone (7): `AGENT_MANAGER_FIELDS`, `AGENT_TEAM_MANAGER_FIELDS`, `hasExplicitObjectProperties`, `requiredDeactivatorInitializer`, `requiredFactoryCallbackInitializer`, `isExplicitFactoryCallback`, `agentTeamManagerOccurrencesFromSource`.
  - **AFB:** 8 declarations, 118 lines.
    - Round 1 (4): `sr013NewOccurrences`, `sr013BuilderCalls`, `sr013OccurrencePaths`, `sr013RequiredObjectProperty`.
    - Then (4): `Sr013AstOccurrence`, `sr013SourceFiles`, `sr013RelativePath`, `sr013UnwrapExpression`.
  - The other 8 files are clean, and no file has a write-only property.
  - The last callers went in `37d05c7f71` ("feat: add flat agent organizations", 2026-09-01), so these helpers have guarded nothing since then.
  - `sr013RequiredObjectProperty` holds 3 `expect` calls. No case calls it, so removing it removes no assertion that runs.
- **With the removal** (`evidence/AR-01-dead-declarations.diff`, 2 files, 386 −):
  - build typecheck 0;
  - test typecheck 840 errors in 272 files, down from 845 in 274. The 5 errors that go were all inside the dead code; the remaining set is otherwise identical;
  - APC and AFB: 39 / 39 tests pass.
- **A stale comment** (AR-002). AFB :1735 on base says "Scans the whole source tree: well under a second alone, but slower under full-suite load (baseline timing fix)". It is the reason for the bare `30_000` the design replaces. Its fact is wrong: 2.8 s alone in M2, 2.0 s in my run. The helper's doc comment now carries the reason. The design deletes the matching comments of the two constants, but keeps this one.

## Legacy / Backward-Compatibility Verdict

`Pass`. No alias and no re-export of the old names.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Helper → `git apply` SD-00 → replace the helper text → typecheck → the 1 s run → full `test:unit` alone | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. Exact helper text and exact diff.

## Design Walk Verdict

`Pass`. Round 2: AC-002 now checks only the change, and the base count is recorded as one run's contrast (AR-003 resolved). My walk, one heavy job at a time:

- **AC-001:** as under Removal: exactly the expected lines.
- **AC-002:** `vitest run tests/architecture --testTimeout=1000 --maxWorkers=1`.
  - **Change:** 85 / 86 pass, and the only failure is NAS-80.
  - **Base**, two runs:
    - first run: only NAS-80 failed, with no timeout;
    - second run, with the JSON reporter: NAS-80 failed, and AFB :2573 timed out at 1,040 ms. The cases over 1 s were APC :569 (3,160 ms), web codegen (2,602 ms), APC :584 and :635, AFB :1736 and tracked-imports, all of which already have a bound on base.
  - So the base count at 1 s depends on the run. The design's "times out 6" (M7) is one run's count, not a reproducible expectation. The check on the change, which AC-002 decides, is sound.
- **AC-004:** build typecheck 0; the test typecheck has 845 errors in 274 files before and after, with an identical set.
- **Round 2, the final change (SR-003):**
  - AC-001: 27 bounds and 9 imports; the only other bounds are the three expected ones.
  - AC-002: 85 / 86 pass at 1 s; only NAS-80 fails (load average 3.2).
  - AC-004: build typecheck 0; tests 840 in 272. Exactly the 5 expected errors go (4 in APC, 1 in AFB), and none is new.
- **AC-003** (full `test:unit`, about 20 minutes): not rerun. The design's M5 shows only the 8 known failures. It is implementation's check.

## Material Premise Validation

No assumed scenario is involved. The loaded round is real (E1, three earlier tickets).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (round 3).

## Findings

Round 3: implementation's DI-001 is resolved by SR-004 and verified. AR-001 to AR-003 stay resolved (round 2). One new Low:

### AR-004 · Low · recording · Use Cases And Behavior Basis

- **Problem.** SR-004 corrects the hang claim in the design (E13), but two earlier statements still make it:
  - `investigation-notes.md` E7, line 42: "still ends a real hang within a minute";
  - `solution-handoff.md` line 30: "A real hang now fails after 60 s, not 5 s".
- **Required action.** Reword both as in the design: a slow scan that finishes fails after 60 s, and a case that never returns is not interrupted at any bound. This does not change the implementation.

The round-1 text follows for the record.

### AR-001 · Medium · Design Impact · Removal And Legacy

- **Problem.** Two of the touched files keep 30 declarations nothing calls: 22 in APC and 8 in AFB, 386 lines in all (listed under Removal). The design touches both files and says nothing about them.
- **Basis.** The user's standing direction: unused code is redundant and is removed, and a touched file is checked as a whole file (applied in autobyteus-133, -139 and -146). This protects the Change Scope of UC-001 and UC-002: the two files this change edits.
- **Evidence.** `evidence/AR-01-dead-declarations.diff`. With it, typecheck 0 / 840 in 272 (5 baseline errors go with the dead code), and APC and AFB 39 / 39 pass.
- **Required action:**
  - The design removes these 30 declarations, with their leading comments, and lists them. The diff is a starting point and was made with a fixed-point script, so the blank lines around it need tidying.
  - REQ-004 and AC-004 allow the removal of uncalled declarations: no assertion that runs changes, since the 3 `expect` calls in `sr013RequiredObjectProperty` are never called.
  - The AC-004 baseline becomes 840 in 272.
  - This needs no new product behavior; the Solution Designer approves it within the standing direction.

### AR-002 · Low · Design Impact (wording) · Removal And Legacy

- **Problem.** The comment at AFB :1735 (base) explains the bare `30_000` the design replaces, and states a wrong fact ("well under a second alone"; it is 2–2.8 s).
- **Required action.** Remove it, as the comments of the two constants are removed.

### AR-003 · Low · recording · Use Cases And Behavior Basis, Design Walk

- **Current-State Read.** Say that 21 cases have no bound and 6 carry four local forms. E3 already says four.
- **SD-01.** It has no root column, although E4 says it records the root. It marks AFB :2305 and :2536 `WALK`, but they read named files or in-memory sources, and they are in neither of the design's lists. Add the roots, or cite `AR-02-files-read-per-case.txt`.
- **The reuse claim.** "imported by architecture tests the same way" does not hold: no architecture test imports `tests/helpers/` on base.
- **AC-002.** It states the base result ("times out 6 cases") as a fact. My two base runs gave 0 and 1. Record it as one run's count, or drop it from the check.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-004 (Low, recording) |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | N/A | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | N/A | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **9.94 / 10** (8 applicable categories); lowest 9.5. Round 1 was 9.63 (lowest 8); round 2 was 10.

## Classification

N/A (Pass). Round 1 was `Design Impact`.

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- **A slow scan that finishes after 60 s fails; before, it failed after 5 s.** A case that never returns is not interrupted at any bound (E13). Accepted in the design.
- **One host.** The 60 s margin (more than 3 times the worst 18 s) holds unless a machine is much slower.
- **Base failures, recorded only:** NAS-80, plus the seven migration-order tests in the full run (Mac autobyteus-827).

## Latest Authoritative Result

- Review Decision: `Pass` (round 3)
- Material-Premise Gate: `Pass`
- Score: 9.94 / 10 (8 applicable categories); lowest 9.5 (AR-004, Low)
- Notes:
  - Round 3: SR-004 resolves implementation's DI-001. On `26a3b2d4eb`, the gate fails before the shrink, `typecheck:update-baseline` drops exactly APC 4 and AFB 1, and the gate then passes (840 in 272). AR-004 (Low): two stale hang statements in the investigation and handoff. My rounds 1–2 checked with raw `tsc` instead of the project's gate.
  - Round 2: SR-003 resolves AR-001–AR-003. On the final change, the typecheck is 0 and 840 in 272 (exactly the 5 expected errors go), the unused-name check is clean, AC-001 is exact, and AC-002 passes.
  - The bound itself is sound. My probe confirms the 27 cases, AC-001 and AC-002 hold on the change, and the typecheck is at its baseline.
  - The fail is the whole-file check: APC and AFB keep 30 uncalled declarations (386 lines), which the design should remove.
