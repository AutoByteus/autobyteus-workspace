# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/agent-runtime-node-installs-tests/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/agent-runtime-node-installs-tests/investigation-notes.md` (E1–E5)
- Upstream Solution Revision Record: `tickets/in-progress/agent-runtime-node-installs-tests/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/agent-runtime-node-installs-tests/design-spec.md` (SR-002, commit `4cdb091ce5`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `evidence/SD-01-harness-path-feasibility.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/agent-runtime-node-installs-tests/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-108 (Task 98 Round 13, urgent), Small/Low, reviewed under the standing user rule DEC-004.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `e6a31694c9`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests`, HEAD `4cdb091ce5` (ticket documents only);
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: one test-support file and one line of substance, with no src, build, gate or data change.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by DEC-004. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood:
  - REQ-001: the harness's `startPath` lists only test-owned folders, with no src change and no changed assertion.
  - REQ-002: the real lookup keeps its own tests.
- Relevant existing behavior confirmed at the cited lines:
  - `node-installs-fixtures.ts:78` passes `startPath: [imageBin, "/usr/bin", "/bin"].join(path.delimiter)`.
  - `src/…/agent-runtime-node-installs.ts:96` records `findCommandOnPath(command, startPath, binDir)` as an image copy for each catalog command.
  - `git grep startPath -- src tests` finds no other use. The two src hits are the dependency type at `:32` and production's `prepare-agent-runtime-node-installs.ts:18–32` (from `process.env.PATH`). So the harness's PATH reaches only this lookup.
  - The harness's fake programs and fake Node run with an absolute `/bin/sh` (`:22`, `:31`), so nothing in the harness needs a system folder on `startPath`.
  - SD-01 records the machine fact: `codex`, `claude` and `grok` are in `/usr/bin` and `/bin`.
  - The fixtures have two users. `agent-runtime-node-installs.test.ts` uses `harness`. `node-installs-files.test.ts:16` imports only `fakeNodeTarball` and `script`, so the harness change cannot affect it.
  - The real lookup keeps its tests:
    - `node-installs-files.test.ts:87–96` tests `findCommandOnPath` across several folders, excluding the store's `bin`;
    - `tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts` (gated) exists;
    - the policy test pins the production PATH order.
- Scope guardrail confirmed:
  - in scope: the fixtures file;
  - out of scope: src, the policy test (its `/usr/bin` strings are compared values, not searched folders), Tasks 109–112 and rule files.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none raised).
- Remaining material ambiguity: none.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (AutoByteus image / build container) | Changed | Pass | Pass (E1, E2; SD-01 14 failed → 26 passed) | Pass | Confirmed | None |
| UC-002 (ordinary machine) | Preserved | Pass. The harness no longer reads any machine folder. | Pass | Pass | Confirmed | None |
| UC-003 (real lookup) | Preserved | Pass | Pass (`:87–96`; e2e; policy) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-harness-path-feasibility.log` | Pass | Pass (E1, E5) | Pass. It records the machine's runtimes, the base run, the run with the change, the other fixture user and the restore. | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | The harness gave the store's image-copy lookup real machine folders. | None |
| Decision explicit | Pass | DEC-002, DEC-003 | None |
| Decision supported | Pass | E2–E5 | None |

## Data Contract Verdict

`N/A`. The change is test-only.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001: harness → store `open()` → `findCommandOnPath` over test-owned folders → state | Pass | Pass | N/A | Pass | Pass. The harness owns every folder the store searches. | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The `startPath` dependency of `AgentRuntimeNodeInstalls` | Pass | Pass | Pass | Pass | The fix sits at the injected input, the one place the machine fact enters. The store's real lookup still runs, unlike with a `findCommandOnPath` mock. |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A test-owned start PATH | Pass (the harness is the only test that sets `startPath`) | Pass | N/A | Pass | |
| A real-lookup test | Pass (`:87–96`, e2e) | Pass (DEC-003) | N/A | Pass | |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| The real multi-folder lookup assertion | `node-installs-files.test.ts:87–96` | The only owner (DEC-003) | Pass. The lookup rule is `findCommandOnPath`'s, and its own test owns it. A store-level copy would test it twice. | None |

**DEC-002 holds.** The point of the fix is right: the harness's `startPath` is the only machine input on this spine. Keeping a second, empty, test-owned folder costs one `mkdir`. It keeps `startPath` a delimited list, as in production, and gives the stand-in a name a reader understands ("the system folders"). Its testing value is small, because it is empty; the real multi-folder search is tested at `:87–96`. It causes no problem, so I accept it as designed.

**DEC-003 holds.**

## Dependency Graph Verdict

`N/A`. The change is test-only. The module-cycle checker's server scope is `autobyteus-server-ts/src`, and the change adds no src import, so AC-004's 0 new pairs follows.

The design's note "run the cycle check before the unit suite, or with scratch folders removed" is a sensible precaution. The checker reads committed trees only.

Rule 12 is not triggered: `Pass`.

## Interface Boundary Verdict

`N/A`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Reuse/Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/tests/unit/runtime-management/agent-runtime-installs` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `node-installs-fixtures.ts` | Pass | Pass | N/A | Pass | Its header (`:13–17`) already says "image copies are shell scripts on a fake start PATH". The change makes that true. |

## Subsystem / Folder / File Placement Verdict

`N/A`.

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `/usr/bin` and `/bin` on the harness PATH | Pass | Pass (`systemBin`) | Pass | Pass | |

## Legacy / Backward-Compatibility Verdict

`N/A`.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Harness → file run, base run and mutation → AC-002 probe → fixture users, policy test, suite comparison and cycle check | Pass | Pass (none) | Pass. `systemBin` lives under `root`, which `cleanup` removes. | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The harness change | Yes | Pass | Pass (`imageBin` alone, a skip, a mock) | Pass | |

## Design Walk Verdict

`Pass`. My walk:
- **AutoByteus image:** `open()` searches `image-bin`, where only the case's copies are, and the empty `system-bin`. The machine's codex, claude and grok are never seen, so the state holds only what the case made. The 14 cases pass, and the other 12 are unaffected (SD-01: 26/26).
- **Ordinary machine:** the run is identical.
- **Real lookup:** `:87–96` and the e2e are unchanged.
- **Production:** `prepare-…:18` still passes `process.env.PATH`.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A (test-only) | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 (no graph effect; verified by scope) | — |
| 7 | Interface Boundaries | N/A | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10.0 / 10** (8 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge (DEC-004). An informational note goes to `/solution_designer`.

## Residual Risks

- None material.
- Suggestion only: the empty `system-bin` adds shape, not coverage. If a later case needs to show that an image copy in a later PATH folder is found, it can put one there.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; no category below 10
- Notes: DEC-002 (fix at the harness's `startPath`; the second test-owned folder is acceptable) and DEC-003 are sound.
