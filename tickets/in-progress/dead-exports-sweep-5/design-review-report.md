# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved, SR-001)
- Upstream Investigation Notes: `investigation-notes.md` (E1–E13)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-002, commit `f4c304b124`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001–FU-004); `evidence/SD-01` to `SD-05`
- My evidence: `evidence/AR-01-probe-fix.diff` (applies after SD-01)
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: the SR-002 package from `/solution_designer`
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `f32d3d37a1`. I applied SD-01 to `f4c304b124` in a throwaway worktree, installed and built it, and ran the checks there. It applies cleanly: 54 files, +379 / −600.
  - S = `autobyteus-server-ts`. All other paths are in this ticket folder.

## Routing Classification Review

- Task size: `Small`. Architectural risk: `Low`.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing user rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Every prospective blocking `Design Impact` finding is traceable to a requirement: Yes (REQ-001, REQ-003).
- Use cases missing from the design: none found.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (interfaces show only what is used) | Changed | Fail: one option without any user stays | Compiler search over source and tests | Pass | Needs Correction | AR-001 |
| UC-002 (agent packages) | Passing through | Pass | Source diff; suites; faults M01–M03 | Pass | Confirmed | None |
| UC-003 (saving and listing definitions) | Passing through | Pass | All four `commit` callers pass `expectedRevision` | Pass | Confirmed | None |
| UC-004 (skill update notices) | Passing through | Pass for behaviour; its check gets weaker | Faults A1 and M08 | Pass | Confirmed | AR-002 |
| UC-005 (agent folders) | Passing through | Pass | Read of both rules | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-trial.diff` | Pass | Pass | Pass | Pass | Pass | None |
| `evidence/SD-02-measure.log` | Pass | Pass | Pass | Pass. My typecheck and cycle figures are the same | Pass | None |
| `evidence/SD-03-test-files.txt` | Pass | Pass | Fail | Fail: E10 describes it as wider than it is | Pass | AR-003 |
| `evidence/SD-04`, `SD-05` | Pass | Pass | SD-05 lacks a fault for repeated retries (AR-002) | Pass. I repeated M01–M03 with the same results | Pass | None beyond AR-002 |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | Code that production does not use | None |
| Decision explicit | Pass | DEC-001–DEC-008 | None |
| Decision supported | Pass | E1–E13, apart from AR-001 | None beyond AR-001 |

### The three points you asked about

1. **DEC-003 and DEC-004: accepted**, apart from AR-001. Times, clocks, platform and command options go. What stands for file events, the console or a neighbouring object stays.
2. **The archive extraction: accepted.** By reading, the commands, their order and their arguments are those of the base. `tar` follows `tar.exe` only on `ENOENT`; any other failure ends the installation. I repeated M01, M02 and M03: the installer's tests fail for each. Nobody has run it on Windows, as the design says.
3. **DEC-005: accepted.** A search over the whole repository, tickets aside, finds no reader of `skill_update_notice`. Some code copies metadata without looking at the keys; I found none that asks for this one.

## Data Contract Verdict

`N/A`. No stored or exchanged shape changes.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

`N/A`. The runtime paths are unchanged.

## Boundary Encapsulation Verdict

`Pass`. Each module's interface only shrinks.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. `AgentFolderReader` uses the existing rule in `definition-folder-presence.ts`.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem |
| --- | --- | --- | --- | --- |
| "A folder name can be a definition folder" | `definition-folder-presence.ts`; the copy in `agent-folder-reader.ts` goes | One owner | Pass | None |

## Dependency Graph Verdict

`Pass`. `check.mjs` against the commit before the change, with SD-01 alone and with my fix: pairs 75 / 217 / 248, 0 new; review: no finding.

## Interface Boundary Verdict

`Pass`. The typecheck gate passes, so no removed member has a user. The option of AR-001 is counted under removal.

## Subsystem / Capability-Area Allocation Verdict

`N/A`.

## Reusable Owned Structures Verdict

`Pass`. One folder-name rule instead of two.

## Shared Structure Tightness Verdict

`Pass`. The admission types lose only fields nobody reads.

## File Responsibility Mapping Verdict

`Pass`. No file changes its responsibility.

## Subsystem / Folder / File Placement Verdict

`N/A`.

## Removal / Decommission Completeness Verdict

`Fail` (AR-001). I asked the compiler who sets each optional member of the touched source files, tests included. `packageFolderWatchStatus` is the only real option that nobody sets. No unused name is left in the touched files, in either config.

## Legacy / Backward-Compatibility Verdict

`Pass`. No alias and no re-export.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One commit, then the checks of the design's sequence | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. Exact diff and line-level list.

## Design Walk Verdict

`Fail` (AR-002): REQ-003 does not hold for the retries of UC-004.

### What I ran

| Check | On | Result |
| --- | --- | --- |
| `pnpm typecheck` | SD-01, and SD-01 with my fix | PASS both times: production 0, tests 711 in 242 |
| Unused names in the touched files, both configs | SD-01 | none |
| Emitted JavaScript | SD-01 | 2 of the 24 source files are identical. I read the differences of 7 others: only listed removals. For the rest I read the source diff |
| The 143 suites of SD-03 | SD-01 with my fix, rebuilt | 139 files passed, 4 skipped; 1035 tests passed, 34 skipped |
| 24 more suites (AR-003) | SD-01 with my fix, rebuilt | 23 files passed, 1 skipped; 114 tests passed, 3 skipped |

I did not run the 143 suites on SD-01 alone; SD-04 records that run.

### Faults, with the tests of the base and of SD-01

| Fault put into the code | Base's tests | SD-01's tests |
| --- | --- | --- |
| A1: the missing memory folder is retried only once | caught | **not caught** (AR-002) |
| A2: a pending retry is not cancelled when the run is released | not caught | not caught (old gap) |
| A3: a registry row without an update state reads `UP_TO_DATE` | caught | caught |
| A5: creating a definition over an existing folder is accepted | not caught | not caught (old gap) |
| A7: the text for the state `UNKNOWN` is changed | caught | caught |

### Not run by me

The live GitHub import, the flag tool, faults M04–M16, the test-catalog check, the secret scan, and anything on macOS or Windows.

## Material Premise Validation

None. AR-001 and AR-003 rest on code structure and a list. For AR-002 the scenario is approved behaviour: UC-004 names the retries after 1, 5, 15 and 60 s.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Fail** — Design Impact.

## Findings

### AR-001 — An option that nobody sets stays

- Type: Design Impact. Severity: **Medium**. Category: 10, Removal And Legacy.
- Protects: REQ-001, AC-001, UC-001. Scope: Within Approved Scope. Changes approved behavior: No.
- **Problem:** `packageFolderWatchStatus` of `AgentPackageService` (`S/src/agent-packages/services/agent-package-service.ts:76` after SD-01) is set by neither production nor a test. The option, its type and its field are dead code in a touched file.
- **Evidence:** the compiler search and `git grep` find no setter, and the history shows no test that ever named it. E8 keeps it under "the service's `dependencies` (DEC-004)", as a neighbouring object. It is a function no caller replaces. The design removes the watcher's `logger` for this very reason: "nobody sets it" (E6).
- **Required update:** remove the option, its type and its field. The class asks the process's folder watcher itself, through a private method. Correct E6, E8 and step 1 of Intended Change.
- **Proportionate because:** 4 lines added and 6 removed in one file. It is in `evidence/AR-01-probe-fix.diff` and tested.

### AR-002 — The changed test no longer checks that the retry repeats

- Type: Design Impact. Severity: **Medium**. Category: 11, Design Walk.
- Protects: REQ-003, UC-004. Scope: Within Approved Scope. Changes approved behavior: No.
- **Problem:** if the tracker stopped after its first retry, an agent whose memory folder appears later would never get its seen versions recorded, and no test would notice. The base's tests do notice.
- **Evidence:** the case "DR-001: a record waits for the runtime to create the memory folder…". With the old delay of 20 ms, several attempts failed before the folder appeared. With the real first delay of 1 s, the folder is already there at the first retry. Fault A1 above shows it. SD-05 has no fault for it; M08 changes only the first delay.
- **Required update:** let the case go through all four delays with a fake clock before the folder appears, and add the fault to SD-05.
- **Proportionate because:** one test case, no production code. My version is in `evidence/AR-01-probe-fix.diff`. It passed 10 of 10 repeats and fails for each of four faults: only one retry, a first retry after 10 s, a second after 6 s, and no retry after the last listed delay. The diff also removes two checks in AC-008 that SD-01 turned into exact duplicates.

### AR-003 — The suite list is shorter than E10 says

- Type: record. Severity: **Low**. Category: 1, Use Cases And Behavior Basis (supplements).
- Protects: AC-003. Scope: Within Approved Scope. Changes approved behavior: No.
- **Problem:** E10 says SD-03 holds the suites that import a touched module or are edited. It misses 7 suites that name a touched file, and 18 e2e suites that use an edited test helper.
- **Evidence:** I ran 24 of the 25 with my fix: 23 files pass and `tests/e2e/runtime/running-agent-updates/agy-skill-update-notice-roots.e2e.test.ts` skips. The 25th is the live GitHub import, which you ran separately. So nothing is broken.
- **The 7:**
  - `tests/e2e/node-access/phone-owner-boundary.e2e.test.ts`
  - `tests/integration/agent-definition/agent-packages/github-agent-package-import.integration.test.ts` (the live import)
  - `tests/integration/application-backend/brief-package-team-prompt.integration.test.ts`
  - `tests/integration/application-backend/standalone-package-portable-defaults.integration.test.ts`
  - `tests/unit/agent-execution/agent-runs/platform-notice-identity.test.ts`
  - `tests/unit/agent-execution/agent-runs/process-run-supervisor-ownership.test.ts`
  - `tests/unit/agent-memory/runtime-memory-system-task-notification.test.ts`
- **The 18:** from S, `git grep -lE "helpers/(github-head-read-stub|studio-application-api-services|tracked-skill-run)" -- tests`, less those already in SD-03.
- **Required update:** add them to SD-03, or let E10 say what the list really holds.

Recommended recipient for all three: `/solution_designer`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-003 |
| 2 | `Data Contract And Persisted Data` | N/A | |
| 3 | `Data-Flow Spines` | N/A | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | **8** | AR-001 |
| 11 | `Design Walk` | **8** | AR-002 |

- Overall: **9.5** (average of nine categories). Categories 10 and 11 are below the bar of 9.5.

## Classification

`Design Impact`.

## Recommended Recipient

`/solution_designer`

## Residual Risks

- **macOS, not tested:** the case "notices a SKILL.md edit end to end" used to wait 700 ms before its edit. SD-01 writes as soon as chokidar reports `ready`. `S/docs/modules/agent_package_definitions.md` records that on macOS directory events can still be lost for about 60 ms after that. This case edits an existing file, which chokidar watches on its own, so it should be safe. If it ever fails on a Mac, look here first.
- **Old test gaps, for a follow-up if you want one:** faults A2 and A5.
- **Suggestion:** the class comment of `RunSkillTracker` now stands above `type RunWrites`. Moving it to the class costs nothing in a file you edit anyway.

## Latest Authoritative Result

- Review Decision: **Fail** (Design Impact)
- Material-Premise Gate: Pass
- Score: overall 9.5 / 10; category 1: 9.5 (AR-003); category 10: 8 (AR-001); category 11: 8 (AR-002)
- Notes: the approach is right, and AR-01 with SD-01 passes every check I ran. If the next SD-01 is SD-01 plus AR-01, the second round is short.
