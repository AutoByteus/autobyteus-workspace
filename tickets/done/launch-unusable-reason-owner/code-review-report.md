# Code Review Report — autobyteus-118 / Task 98 Round 21 `launch-unusable-reason-owner`

## CRR-002: API/E2E Failure-Origin Review of API-REV-001 (latest authoritative result)

### Review Meta And Failure Context

- **Entry point:** `API/E2E Failure-Origin Review`. There is no scorecard. The implementation result, CRR-001 Pass 10/10, still stands.
- **Trigger:** API-REV-001 Fail (80.83%), AC-004 marked "Not Proven". The evidence is at `3863e51ed7`.
- **Failing case, API-06:**
  - Run against the built Studio of candidate `890ff292bb`, isolated, with the scripted AGY CLI. The command was `RUN_AGY_FAILURE_E2E=1 … vitest run tests/e2e/projects/collaboration/collaboration-contract-stories.e2e.test.ts --maxWorkers=1`.
  - §5.1 S1 and §5.2 U3 stop at `result[0].launches: not in the contract (… chosen_by agent_default)`. §5.3 passes.
- **Control, API-09:** the base `95ab764bdb` was built independently with the same dependencies, gate and single worker. The same two stories fail. Comparing the receipts, the unexpected state and difference are the same in both builds (`API-09-origin.log`: "Same unexpected state and difference: True", for both 5.1 and 5.2).
- **Read for this review:**
  - Documents: `api-e2e-execution-coverage-report.md`, `api-e2e-coverage-investigation.md`, `investigation-notes.md` E7/E8, and AC-004 in `requirements-doc.md:78`.
  - Evidence: `API-06-gated.log`, `API-09-base.log` and `API-09-origin.log`.
  - Code:
    - in the test file: lines 215–230 (its known-difference list) and line 306, where it stops at the first unexpected difference
    - commit `ad23a1cde5` (2026-12-12)
    - the base's result contract (`task-delegation-result-contract.ts:31, :42`) and serializer (`task-delegation-tool-serialization.ts:35`)

### Origin

- **The failing scenario is approved behavior.** Since `ad23a1cde5` ("… expose launches and team details"), a successful new delegation's result carries `launches`. That commit added it to the result schema and the serializer, and unit tests expect it (`task-delegation.test.ts:185, :195`). That commit did not update the contract story fixture (`contract-states.json`, S1/U3 result keys), and the test's known-difference list has no entry for `launches`. The fixture drifted from the product: the product is right and the test data is stale.
- **This change cannot cause it.** The ticket changes only types. The emitted JS is byte-identical, apart from the removed dead constant `CONFIGURED_LAUNCH_LAYERS` (IMP-18), which has no reader. Neither the serializer nor the contract changed. The base fails the same way.
- **AC-004 is not blocked.** AC-004 asks that the test files naming the launch check or the launch configuration source pass, and that "a file skipped by its own gate stays skipped". The design's measurement (E7) names exactly this file as the one skipped by its own gate (`:35`). The file mentions `launch-usability-check.ts` only inside a known-difference reason string (`:224`). With the gate off it stays skipped. The other files named and the typecheck pass (IMP-03/04, IMP-15, API-07). So AC-004 holds as written, and enabling the gate went beyond what it requires. The gated run is still useful: it exposed a real pre-existing problem.
- **Was this a review gap?** No. CRR-001 ran no E2E, and nothing in the diff touches the delegation result. A failure that exists on the base and comes from a fixture outside the Change Scope could not reasonably have been caught by reviewing this change.

### Classification And Routing

- **Classification:** a pre-existing problem unrelated to this change, recorded as **FU-001** in `follow-ups.md`.
  - **Urgent: Yes.** The collaboration contract's acceptance test stops at S1 and U3 whenever it is enabled, so S2–S27 and U4–U11 go unchecked while the Task 98 rounds keep changing collaboration modules.
  - The Solution Designer sends follow-ups. An urgent one goes out at once.
- **Owner:** API/E2E. It records API-06 and API-09 as out of scope under FU-001, with AC-004 proven by its own gate clause and the passing named files, and then completes its result. No source or test change is needed for this ticket.
- **Findings:** none. The CRR-001 score and findings are unchanged.

## CRR-001: Implementation Review of IR-001 / IR-002 (prior result; still valid for the source)

### Review Round Meta

- **Review Entry Point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `95ab764bdb..c69103ceff` outside `tickets/`: three server files, +17 −12. The work is in two commits:
  - `b94d7beae3`, the type-only change
  - `4c3f8e80a1`, which deletes one dead constant (SR-003, DI-001)
- **Trigger:** the user's standing review rule requires independent code review before API/E2E. The handoff cites it as DEC-005; elsewhere in this series it is DEC-004. The user chose this review; it is not a reclassification.
- **Reviewed:**
  - Documents: `requirements-doc.md` (REQ-003, DEC-003, DEC-006), `design-spec.md` (SR-002, SR-003), `design-review-report.md` (ARCH-REV-001, ARCH-REV-002 Pass) and `implementation-handoff.md` (IR-001, IR-002).
  - Evidence:
    - IMP-03/04 (affected cases)
    - IMP-10 (layer readers)
    - IMP-12 (cycles and cyclic groups)
    - IMP-13 (union equality, with a negative control)
    - IMP-14 (stored records)
    - IMP-18 (final emit)
  - Code:
    - all three diffs
    - every `CONFIGURED_LAUNCH_LAYERS` match at base and HEAD
    - every importer of the new leaf
    - every `agent-collaboration` import under `launch-preferences`, and the existing `agent-collaboration → launch-preferences` importers
- **Classification:** Small / Low. Confirmed.

### Use Cases And Behavior Basis

- **The owner.** The new `launch-preferences/launch-unusable-reason.ts` has no imports. It defines the six reasons why the launch check can find a candidate unusable.
  - `LaunchVerdict`'s `usable: false` reason now uses this type instead of the eight-value collaboration union. This narrows the type correctly: the check never produced `router_not_active` or `router_failed`, and the build confirms that.
  - `LaunchConfigurationFallbackReason` in `agent-collaboration/domain` is now `LaunchUnusableReason | "router_not_active" | "router_failed"`. Each reason has one owner: the launch check owns its six, and the Model Router owns its two.
- **The values are unchanged.**
  - IMP-13 compiles a union-equality probe: both base and candidate have exactly eight fallback values, and the unusable set has exactly six. Its negative control fails with exactly one TS2322, which shows the probe can catch a difference.
  - The runtime list `LAUNCH_CONFIGURATION_FALLBACK_REASONS`, the schema and the frozen copies are unchanged.
- **The dead constant.** `CONFIGURED_LAUNCH_LAYERS` in the current file has no reader.
  - The two migration schemas that name it import the frozen copy (`frozen/server/agent-collaboration/domain/launch-configuration-source.ts:35`), and that copy stays. `git grep` at HEAD finds only frozen declarations and their readers.
  - Design Principle 17 calls for removing it. It is deleted in its own commit, as SR-003 asked.
  - The final domain output is the base minus exactly that statement (783 → 708 bytes). Every other emitted file is byte-identical, and so is the type-only commit (IMP-18).
- **Direction.** `launch-preferences` no longer imports anything from `agent-collaboration` (`grep` finds nothing). `agent-collaboration` already depended on `launch-preferences` from five files: four under `collaborators/` and one under `runtime-choice/`. The new type-only import points the same way.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | IMP-12 lists two review entries: a new edge `agent-collaboration/domain → launch-preferences` inside the existing cyclic group (243 members at depth 2, 276 at depth 3) | Reject (accepted per DEC-003, independently checked) | The edge is type-only and points to a file with no imports, so no file-level cycle can pass through it. It points the same way as the five existing `agent-collaboration → launch-preferences` dependencies. The group's members are unchanged and no group grows. The requirements (REQ-003, DEC-003) state this disposition |
| C-2 | `LaunchVerdict`'s reason type is now narrower (six values instead of eight) | Reject | This states the check's real outputs. Six values fit into the eight-value union, so every consumer still compiles |
| C-3 | Deleting `CONFIGURED_LAUNCH_LAYERS` | Reject | It is dead code in a touched file (DEC-006, SR-003), with no current reader. ARCH-REV-002 reviewed it, and it is isolated in its own commit |

### Structural Checks

- **Runtime correctness (category 1):** Pass.
  - The emitted output is identical except for the one deleted statement.
  - IMP-03/04: 97 distinct checks pass, including every reason.
  - IMP-14: the 4 stored-record cases were rechecked after the deletion.
- **Data contract (category 2):** Pass. The eight-value fallback contract and its runtime list are unchanged.
- **Spines (category 3):** Pass. Unchanged.
- **Ownership (category 4):** Pass. The launch check owns its unusable reasons, and collaboration builds its fallback reason from them plus the router's two.
- **Dependencies (category 5, Principle 11):** Pass.
  - IMP-12 (`--ticket`, exit 0): `agent-collaboration <-> launch-preferences` is gone at depth 1. Server pairs go from 73 to 72 and the totals from 87 to 86.
  - Depths 2 and 3 stay at 224/258. There are 0 new pairs, and no cyclic group grows.
  - The two review entries have their disposition (C-1).
- **Interfaces, files, naming (categories 6–8):** Pass. The leaf's name and doc comment say what it holds and how it relates to the fallback reason.
- **Legacy and cleanup (categories 9–10):** Pass. The dead constant is removed, and nothing is re-exported.
- **Tests and readiness (category 11):** Pass.
  - The server and web production builds have 0 errors.
  - The test typechecks are at baseline: server 848 errors in 275 files, web 85 in 35.
  - The catalog, licensing, artifact and secret checks pass.

Source size: three files changed, +17 −12. The new leaf is 11 lines.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
