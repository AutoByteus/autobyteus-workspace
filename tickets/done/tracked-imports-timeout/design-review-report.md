# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/tracked-imports-timeout/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/tracked-imports-timeout/investigation-notes.md` (E1–E9)
- Upstream Solution Revision Record: `tickets/in-progress/tracked-imports-timeout/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/tracked-imports-timeout/design-spec.md` (SR-002, commit `d35dd486f4`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (FU-001), `evidence/SD-01-measure.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/tracked-imports-timeout/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-137 (part of Task 98: a test that fails on the base), Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `b2d014b1be`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/tracked-imports-timeout`, HEAD `d35dd486f4` (ticket documents only);
  - my own reproduction in a throwaway worktree (removed): design steps 1–2 applied as written, then committed;
  - a standalone vitest experiment in a temporary directory (removed);
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: one test file gets a constant and one `it` argument. No product code or build input changes.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### Current code (verified)

**The test:** `tracked-imports.test.ts:17`, `runCheck`, is `spawnSync("python3", [SCRIPT, "--only", "tracked-imports"], { cwd, encoding })`, with no child-process timeout.
- Case 1 (`:25–29`) runs it on the repository and asserts that it passes.
- Case 2 is the small temporary-repository control.

**The config:** `S/vitest.config.ts` sets no `testTimeout`, so the 5,000 ms default applies.

**The precedent** (E7): `agent-provider-composition-boundaries.test.ts:9`, `WHOLE_SOURCE_SCAN_TIMEOUT_MS = 30_000`, with a comment giving the reason. It is the only other `…TIMEOUT_MS` constant in `tests/architecture`.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (the repository scan case in `test:unit`) | Changed (its bound only) | Pass | Pass (E1–E4, E9; reproduced) | Pass, apart from AR-001's claim | Confirmed | AR-001 |
| UC-002 (the control case) | Unchanged | Pass | Pass (E8; reproduced, 66–70 ms) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-measure.log` | Pass | Pass (E3, E4, E9) | Pass | Pass | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass (FU-001, urgent, sent) | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | A correct, CPU- and I/O-heavy synchronous scan runs under a default bound meant for small units (E4, E5) | None |
| Decision explicit | Pass | DEC-002, DEC-003 | None |
| Decision supported | Pass, except DEC-003's hang claim | E2–E9 | AR-001 |

## Data Contract Verdict

`N/A`.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `test:unit` → the file → case 1 → `spawnSync(python3 … --only tracked-imports)` → assertions, with vitest's per-test bound | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass (AR-001: what the bound does) |

## Boundary Encapsulation Verdict

`N/A`. No product boundary is involved.

## Existing Capability / Subsystem Reuse Verdict

`Pass`.
- The design reuses E7's pattern.
- A shared constant was rightly rejected: the two bounds size different work.
- `tests/helpers/os-latency-under-load.ts` addresses a different cause.

## Ownership Overlap Verdict

`Pass`.
- The test owns its bound, as TESTING.md rule 12 says.
- The checker owns the scan.
- The bound is local to the file.

### The points to weigh

**DEC-002, a bound rather than a faster scan: holds.**
- The scan is correct, and the case's assertion holds.
- A faster checker would edit `scripts/**`, which is a build input and also runs in the desktop release's metadata job (E6).
- A global `testTimeout` would loosen every other test, and skipping the case would drop the guarantee.

**DEC-003, the value of 60 s: holds as slack for slow scans, but one of its two reasons is wrong** (AR-001).
- The design says the bound "still ends a hang within a minute" (DEC-003), and that "a hang or a scan past 60 s still fails the case" (UC-001).
- The scan runs in `spawnSync`, which blocks the worker's event loop. Vitest's timer cannot fire until the child returns.
- My experiment, run with the workspace's vitest:
  - `spawnSync("sleep", ["8"])` in a case bounded at 2,000 ms ran the full 8,006 ms, then reported "Test timed out in 2000ms".
  - The same call with spawnSync's own `{ timeout: 2000 }` returned after 2,004 ms, with `status null` and signal `SIGTERM`.
- So a scan that finishes after 60 s does fail the case, as AC-004 relies on. A scan that never finishes is never ended by this bound: it would hold the suite until something outside kills it.

## Dependency Graph Verdict

`N/A`.
- No import changes.
- DESIGN.md Rule 12 is not triggered, which I confirmed: a test file with no new workspace-package import is not on TESTING.md's list.

## Interface Boundary Verdict

`N/A`.

## Subsystem / Capability-Area Allocation Verdict

`N/A`.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/tests/architecture/others/tracked-imports.test.ts` | Pass | Pass | N/A | Pass | |

## Subsystem / Folder / File Placement Verdict

`N/A`.

## Removal / Decommission Completeness Verdict

`Pass`. My mechanical check of the one file in the diff: all 20 imported and top-level names are used, and the file exports nothing.

## Legacy / Backward-Compatibility Verdict

`N/A`.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One commit → diff → three runs alone → negative control → the whole unit suite (one heavy run at a time) | Pass | Pass (the 1 ms control is not committed) | Pass | Pass |

## Example Adequacy Verdict

`Pass`. I applied steps 1–2 verbatim, giving a 5 + / 1 − diff.

## Design Walk Verdict

`Pass`, with AR-001. My walk, with my own runs:

**The file alone, 3 times** (load average about 4.5 on this machine):
- Case 1: 1,956, 1,450 and 1,455 ms; it passes every time.
- Case 2: 66–70 ms.

**Negative control:** with the bound set to 1 ms, the result was "Test timed out in 1ms", 1 failed and 1 passed. I then restored the file.

**What the bound covers:** a scan that ends past the bound fails, which is good. A scan that never ends is not ended by the bound (AR-001, as shown above).

**Not repeated:** the whole unit suite. E9's base run (2,367 ms for the case) is the design's own evidence, and AC-003 makes the implementer run it again.

## Material Premise Validation

- **The premise:** a scan that never returns.
- **Status:** no product-supported trigger has been established. The checker reads tracked files and runs regular expressions (E4).
- **Consequence:** I require no hang machinery, and AR-001 is only about the claim. Adding `timeout` to `spawnSync` is optional (see AR-001).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

### AR-001 — Low (writing): the bound does not "end a hang"

- **Protects:** the accuracy of DEC-003 and UC-001's path, which the implementer and the code reviewer rely on.
- **The problem:**
  - DEC-003 ("still ends a hang within a minute") and UC-001 ("a hang or a scan past 60 s still fails the case") claim a property the change does not have.
  - Vitest's per-test timeout cannot interrupt a synchronous `spawnSync`. It reports the timeout only after the child returns.
  - My experiment: with a 2 s bound, the case ran 8 s and then failed. With `spawnSync`'s `timeout`, the child was killed at 2 s.
- **Proportionate response:** the Solution Designer chooses, with no re-review either way.
  - **(a)** Correct the wording in DEC-003 and UC-001: the bound fails a scan that finishes past 60 s; it does not stop a scan that never finishes.
  - **(b)** If a stuck scan should end within the bound, also pass `timeout: REPOSITORY_SCAN_TIMEOUT_MS` to the repository case's `spawnSync`. The child is then killed with `SIGTERM`, `status` is `null`, and `expect(result.status).toBe(0)` fails.
    - This needs `runCheck` to take an optional timeout, and AC-001's "the spawned command is unchanged" to be updated.
    - The case would also keep its vitest bound, so the failure is reported as a failed assertion, not a timeout.
  - (a) alone is sufficient: no supported trigger for a hang is established.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | N/A | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | N/A | — |
| 7 | Interface Boundaries | N/A | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 9.5 | AR-001 (Low, writing) |

Overall: **9.92 / 10** (6 applicable categories). Every category is at least 9.5.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- **A scan that never returns** would block the suite, as it does today. This is not established as reachable; see AR-001 (b).
- **FU-001** (seven app-data-migration order tests, urgent, sent) and **NAS-80** are failures on the base that predate this change.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: 9.92/10 (6 applicable categories); category 11 is at 9.5 (AR-001, Low)
- Notes:
  - DEC-002 and DEC-003's value hold. DEC-003's hang reason does not (AR-001).
  - Reproduced: 3 passes alone (1.5–2.0 s) and the 1 ms negative control. My mechanical check of the touched file is clean.
