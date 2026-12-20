# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/dead-exports-sweep-1/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/dead-exports-sweep-1/investigation-notes.md` (E1–E12)
- Upstream Solution Revision Record: `tickets/in-progress/dead-exports-sweep-1/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/dead-exports-sweep-1/design-spec.md` (SR-002, commit `cbe76fe981`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (FU-001, FU-002), `evidence/SD-01-measure.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/dead-exports-sweep-1/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-141 (Round 31 of Task 98, dead-exports sweep part 1), Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `4452aedf72`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-1`, HEAD `cbe76fe981` (ticket documents only);
  - my own reproduction in a throwaway worktree (removed): design steps 1–3 applied by declaration name, not by line number, then committed;
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`. 17 files edited and 1 deleted: 28 insertions and 61 deletions.
- Architectural risk: `Low`. No behaviour changes, nothing is stored, and no build input changes.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### Current code (verified)

**The confirmed lists cover 28 names:**
- node-access: 13 (Round 27 FU-003);
- memory-sync/hub: 2, plus the dead file (Round 28 FU-002);
- mcp-gateway: 9, plus 3 dead functions (Round 29 FU-001, 16 items after its SR-004);
- compositions: 4.

**The 28 exports.** On the candidate, each name occurs in its own file only. No test and nothing outside S imports any of them. autobyteus-web declares its own `AccessCodeFields` and `CreatedAccessCode`; those are not imports.

**The 3 `static resetInstance()` methods.** Each was called only by its `reset…ForTests` function (E5). The classes keep `private static instance` and `getInstance()`.

**The dead file.** `memory-sync/hub/imported-memory-explorer-adapter.ts` has no importer. It holds memory-sync's only imports of agent-memory (E6).

**References.** The removed functions and the deleted file are named nowhere else in the repository, outside `tickets/` and `test-results/`.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (module-cycle check) | Changed | Pass | Pass (E6; reproduced) | Pass | Confirmed | AR-001 (the grep's wording) |
| UC-002 (node access, MCP gateway, memory hub info, compositions) | Passing through | Pass | Pass (E8, E10; reproduced) | Pass | Confirmed | AR-002 (the test list) |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-measure.log` | Pass | Pass (E1–E11) | The test files are not listed (AR-002) | Pass. My rebuild has the same changed lines (blank lines aside), the same cycle check and the same emitted JS | Pass | AR-002 |
| `follow-ups.md` | Pass | Pass | Pass (FU-001, FU-002) | Pass | Pass | None (see Residual Risks on FU-001's urgency) |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | Exports and test hooks left after their users went (Principle 17, DESIGN.md rule 11) | None |
| Decision explicit | Pass | DEC-001 to DEC-005 | None |
| Decision supported | Pass | E1–E12, SD-01 | None |

## Data Contract Verdict

`N/A`. No data contract changes.

## Persisted-Data Transition Verdict

`N/A`. No stored data is affected.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-002: callers → the `get…()` singletons and exported functions of the 4 modules → unchanged bodies | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| UC-001: `check.mjs --ticket` on the committed tree | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`Pass`. Each module's public surface shrinks to what other modules use.

Several unexported types remain in the signatures of exported functions:
- `formatAccessCode` and `readAccessCode` (`AccessCodeFields`);
- `normalizeClientAddress`;
- `heldBackRefusal`;
- `requestAccessCodeParts`;
- `localControlSocketPath`;
- `getMemoryHubConnectionInfoService`;
- `composeTaskSide`;
- `RestartResume`.

This is the precedent of Rounds 27–29 (e.g. Round 29 SR-004). No caller names those types, and declaration emit keeps them as local aliases.

## Existing Capability / Subsystem Reuse Verdict

`N/A`. No code is added.

## Ownership Overlap Verdict

`N/A`. No responsibility moves.

## Dependency Graph Verdict

`Pass`.

My reproduction of `check.mjs --ticket` matches SD-01:
- server files go from 2397 to 2396;
- depth 1 goes from 77 to 76, depth 2 from 221 to 220, and depth 3 from 255 to 254;
- `agent-memory <-> memory-sync` is gone at depth 1, and `agent-memory/services <-> memory-sync/hub` at depths 2 and 3;
- there are 0 new pairs, and "review: no finding".

No edge is added. Rule 12 is not triggered.

## Interface Boundary Verdict

`Pass`.
- **Exported signatures:** no exported function's signature changes.
- **The singletons:** they keep `getInstance()`.
- **`MemoryHubConnectionInfoService`:** its class export goes. `getMemoryHubConnectionInfoService()` and `resetMemoryHubConnectionInfoServiceForTests()` remain the module's interface.

## Subsystem / Capability-Area Allocation Verdict

`N/A`.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

`Pass`. Every file keeps its responsibility, and one dead file is deleted.

## Subsystem / Folder / File Placement Verdict

`N/A`.

## Removal / Decommission Completeness Verdict

`Pass`, with AR-001.

**My mechanical check after the cut** covered every export of the 17 modified files. No export lacks an outside user except E9's list:
- `MCP_GATEWAY_EXECUTION_SCOPE_ID`, `ACCESS_CODE_PREFIX`, `localControlSocketPath` and `LAUNCH_CREDENTIAL_ID` are production values used in their own files that tests assert against. Keeping them follows my standing classification: an export of live code read only by tests stays.
- `resetMemoryHubConnectionInfoServiceForTests` is the one `…ForTests` hook. It belongs to Round 27 FU-002's 37-hook pattern decision (DEC-003).

`--noUnusedLocals` is clean for the touched files.

**DEC-002 is right.** Keeping `resetInstance()` after deleting its only callers would leave dead code in a touched file.

**AC-001's first grep cannot pass as written** (AR-001).

## Legacy / Backward-Compatibility Verdict

`Pass`. There is no re-export or replacement, and the rejection log is complete.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One commit → cycle check → greps → typecheck → declaration emit → emitted JS → the AC-003 tests (the node-access e2e on base too, on a container host) | Pass | Pass | Pass | Pass. AR-002 is the test list |

## Example Adequacy Verdict

`Pass`. Steps 1–3 applied by name, with each match asserted unique: 18 files, 28 + / 61 −, equal to SD-01.

## Design Walk Verdict

`Pass`, with AR-002. My walk, with my own runs:

- **AC-001:**
  - All 28 declarations remain, each in its own file.
  - The deleted file is gone.
  - The `reset…ForTests` and `resetInstance` grep over mcp-gateway is empty.
  - The cycle check gives the results above.
- **AC-002:** with `ts.transpileModule` (ESNext, no comments):
  - 7 files are identical (the type-only edits);
  - otherwise only `export` is dropped from 6 constants and from `MemoryHubConnectionInfoService`, and the 3 functions and 3 methods are removed;
  - declaration emit exits 0.
- **AC-003:**
  - Build typecheck 0.
  - The test typecheck has 845 errors before and after, with an identical set.
  - My test set ran 21 test files importing a touched file (`git grep` finds 22 files; one is the helper `tests/helpers/node-access-test-gate.ts`) plus the 4 named e2e: 25 files, 272 passed and 2 failed. SD-01 reports 26 files and 280 passed, but neither E10 nor SD-01 lists the files (AR-002).
  - The 2 failures are `node-access-model.e2e` NAS-07/NAS-11 and NAS-29. They fail identically on the base in my run, and this host has `/.dockerenv`. E11's cause (NA-4 admits every arrival in a container) holds.
  - 5 more e2e files import touched files: the Docker, live and agy-gated ones. They import only `readAccessCode` and `MCP_GATEWAY_EXECUTION_SCOPE_ID`, which are unchanged, and the test typecheck covers them.
  - `tests/architecture`: 85 passed and 1 failed. The failure is NAS-80, which predates this change (owned by autobyteus-827).

## Material Premise Validation

No assumed scenario is involved.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

### AR-001 — Low (writing): AC-001's export grep cannot come back empty

- **Protects:** AC-001's check of REQ-001.
- **The problem:** `git grep -nE "^export .*\b<name>\b" -- S/src` also matches exported declarations that use the name in their signature. After the cut it still matches for 8 names:
  - `AccessCodeFields` (`access-code.ts:20`, `:26`);
  - `NormalizedClientAddress` (`client-address.ts:23`);
  - `HeldBackRefusalCode` (`node-access-refusal.ts:38`);
  - `AccessCodeParts` (`local-control-socket.ts:114`);
  - `LocalControlSocketPath` (`:34`);
  - `MemoryHubConnectionInfoService` (`memory-hub-connection-info-service.ts:54`);
  - `TaskSide` (`collaboration-composition.ts:143`);
  - `RunningRunsRestart` (`restart-resume-composition.ts:24`).
- **Proportionate response:** match the declaration itself, for example `git grep -nE "^export (declare )?(const|let|type|interface|class|function|enum) <name>\b" -- S/src`. That grep is empty for all 28 on my rebuild. No re-review is needed.

### AR-002 — Low (writing): AC-003's 26 test files are given only as a count

- **Protects:** AC-003's reproducibility.
- **The problem:**
  - E10 says "every unit, integration and architecture test file importing a touched file (22) plus 4 e2e", and SD-01 prints only totals (26 files, 280 passed).
  - `git grep` for imports of the touched files finds 22 files, one of which is a helper (`tests/helpers/node-access-test-gate.ts`). With the 4 e2e that is 25 test files, and my run passed 272, not 280.
  - The implementer cannot reproduce the set or tell a missing file from a counting difference.
- **Proportionate response:**
  - list the test files by path in E10 and AC-003, as Round 29's E9 did;
  - note that the 5 gated e2e files importing `access-code.ts` or `mcp-gateway-tool-executor.ts` are covered by the typecheck.
  - No re-review is needed.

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
| 10 | Removal And Legacy | 9.5 | AR-001 (Low, writing) |
| 11 | Design Walk | 9.5 | AR-002 (Low, writing) |

Overall: **9.89 / 10** (9 applicable categories). Every category is at least 9.5.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- **FU-001's urgency.** `node-access-model.e2e`, the node-access contract's end-to-end suite, cannot pass on a container host, and this team's hosts are containers. Two of its scenarios are therefore red on every run here, so a real regression in network refusal could go unnoticed. The Solution Designer may want to mark it urgent; that is not required by this review.
- **FU-002:** the stale doc comment in `runs-in-container.ts`.
- **Base failures:** NAS-80 predates this change.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: 9.89/10 (9 applicable categories); categories 10 and 11 are at 9.5 (AR-001, AR-002, both Low, writing)
- Notes:
  - My rebuild by declaration name equals SD-01: the changed lines, the cycle check (76/220/254, one pair gone at 3 depths) and the emitted JS.
  - The touched files are clean apart from E9's kept items.
  - The 2 node-access e2e failures are reproduced on the base on this container host.
