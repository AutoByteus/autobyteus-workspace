# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: Architecture Design Complete (Large, High) | SR-001, SR-002 | N/A | Fail | 9.3; 7 (category 2) | AR-001, AR-002, AR-003, AR-004 |
| ARCH-REV-002 | Round 2: SR-003 revision | SR-003 | Fail | Pass | 9.9; 9 (category 10) | AR-001–AR-004 resolved; AR-005 new (Low) |
| ARCH-REV-003 | Round 3: SR-004 run deletion | SR-004 | Pass | Fail | 9.8; 8 (category 11) | AR-005 resolved; AR-006 new (Medium) |
| ARCH-REV-004 | Round 4: SR-005 record-write check | SR-005 | Fail | Pass | 10; 10 | AR-006 resolved |
| ARCH-REV-005 | Round 5: SR-006 design-path alignment | SR-006 | Pass | Pass | 9.9; 9.5 (categories 1, 6) | AR-007 new (Low), AR-008 new (Low) |

## Revision Entries

### ARCH-REV-001: Baseline review of Computers for applications

- Canonical design review report: `tickets/in-progress/computers-for-applications-752/design-review-report.md`
- Review round and trigger: round 1. Architecture Design Complete from the Solution Designer.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review.md`; none.
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Fail
- What changed in the review result or what baseline was established: the baseline. These were checked against the code and hold:
  - derived ownership through the global run lookup;
  - the URL derivation on both hosts;
  - old backends acknowledging the new families as `missing_handler`;
  - the page route gates;
  - the start-sweep order.

#### Prior Finding Resolution

None

- New or remaining finding IDs:
  - AR-001 (High): removing a `starting` computer has no defined lifecycle, so `ready`/`removed` can be unbalanced.
  - AR-002 (Medium): the older-AutoByteus answer of the SDK list is undefined.
  - AR-003 (Low): close-code placement.
  - AR-004 (Low): name drift and wiring.
- Material classification changes: none.
- Score change: baseline 9.3. Category 2 = 7, category 5 = 8, categories 7 and 10 = 9.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: see the report's Residual Risks.

### ARCH-REV-002: Round 2 passes after SR-003

- Canonical design review report: `tickets/in-progress/computers-for-applications-752/design-review-report.md`
- Review round and trigger: round 2. The Solution Designer sent the SR-003 revision.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review.md` § Round 2; AR-001 to AR-004.
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: Pass
- What changed in the review result:
  - the lifecycle rule is owned by `ComputerManager`;
  - the `list()` error contract is defined;
  - the close codes are placed beside their routes;
  - one name is used, `desktopOf`, and the page routes get the shared viewers and the service.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | Data Contract "Identities, relationships, invariants"; O-8; spine row "UC-007 / UC-006 with a `starting` computer"; file map; step 7 | Ready only by compare-and-set from `starting`, announced in the same serialized step. One removal claim (`starting \| ready → removing`). `removed` iff the claimed state was `ready`, with the persisted state as the only record. A `starting` removal gives no event and keeps its folders; `create` ends with `COMPUTER_REMOVED_WHILE_STARTING` and no second removal. `start_failed` is never announced. Tests are listed |
| AR-002 | Open (Medium) | Resolved | C4 "What `list()` throws"; C3; step 7 | 409 gives `COMPUTERS_NEED_STUDIO`; anything else (network/CORS failure, 403, bad body) gives `COMPUTERS_UNAVAILABLE`; an SDK test covers an unrouted path |
| AR-003 | Open (Low) | Resolved | O-12; removal plan; file map | `src/api/websocket/computer-desktop-closes.ts` |
| AR-004 | Open (Low) | Resolved | DS-002; interface table; file map | `desktopOf` returns `ApplicationComputerDesktop`; `viewers` and `computers` are passed to `registerApplicationPageWebsocketRoutes`; log label `application-computer-desktop` |

- New or remaining finding IDs: AR-005 (Low): Change Scope still says the 739 tool contract is left alone, though SR-003 adds one refusal code.
- Material classification changes: none.
- Score change and the resolved or new findings behind it:
  - Overall 9.3 → 9.9.
  - Category 2: 7 → 10 (AR-001).
  - Category 5: 8 → 10 (AR-002).
  - Category 7: 9 → 10 (AR-003).
  - Category 10: 9 → 9 (AR-004 resolved, AR-005 new).
- Recommended recipient: Solution Designer, for the founder's design approval before implementation.
- Remaining risks or uncertainty: see the report's Residual Risks.

### ARCH-REV-003: Round 3 fails on the in-flight `create` (SR-004)

- Canonical design review report: `tickets/in-progress/computers-for-applications-752/design-review-report.md`
- Review round and trigger: round 3. SR-004 adds run deletion after the base refresh brought autobyteus-80's `agentExecution.delete` (IMP-13).
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review.md` § Round 3; IMP-13.
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: Pass (ARCH-REV-002)
- Current authoritative decision: Fail
- What changed in the review result:
  - Checked and holding:
    - the new step in `deleteRunBinding`, after the run removal and before `deleteBindingLookups`, with a failure keeping the rows and a repeated delete finishing it;
    - `removeBindingComputers` derived from `ownerOf`;
    - `run_deleted` skipped by the relay's allow-list;
    - the wiring order;
    - the dependency graph: madge on `45a8905c9a` with type-only imports finds no cycle through `application-computers/`.
  - Not holding: the walk's claim that a `starting` computer "cannot revive". It does not hold for a `create` that has not yet written its record.
  - This round uses the new 11-category scorecard, and every category was re-scored.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-005 | Open (Low) | Resolved | Change Scope; escalation trigger | `design-spec.md:71` and `:116-117` record `COMPUTER_REMOVED_WHILE_STARTING` as the one additive exception, listed in `computers.md` |

- New or remaining finding IDs: AR-006 (Medium, category 11). A `create` in flight before its record write escapes the delete's listing. The computer then starts with no owner, which is the IMP-13 state. The same window under Stop leaves it running after Stop. This is MP-003, and I missed it at ARCH-REV-002.
- Material classification changes: none.
- Score change:
  - Overall 9.9 (old 10-category scorecard) → 9.8 (11 categories).
  - Category 10 (Removal And Legacy) = 10, with AR-005 resolved.
  - Category 11 (Design Walk) = 8 (AR-006).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: see the report's Residual Risks.

### ARCH-REV-004: Round 4 passes after SR-005

- Canonical design review report: `tickets/in-progress/computers-for-applications-752/design-review-report.md`
- Review round and trigger: round 4. The Solution Designer sent SR-005, answering AR-006 with option (a).
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review.md` § Round 4; AR-006.
- Relevant solution revision IDs: SR-005
- Prior authoritative decision: Fail (ARCH-REV-003)
- Current authoritative decision: Pass
- What changed in the review result:
  - `ComputerManager.create` now checks `isRunActive` in the serialized step that writes the record, refusing with `COMPUTER_RUN_ENDED`.
  - `listComputers` reads through the serialized tail.
  - `isRunActive` is injected from the composition root and backed by `AgentRunManager.hasActiveRun`, so `computers/` gains no import.
  - Checked against the code:
    - `hasActiveRun` is synchronous and false after removal or inactivity;
    - `endBinding` awaits termination before any remover lists;
    - the tail exists (`computer-manager.ts:110, 529-531`);
    - `callerOf` always passes a run id.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-006 | Open (Medium) | Resolved | Lifecycle rule bullets "Record write", "Listing sees every write", "`isRunActive`"; walk rows UC-007/UC-006; Change Scope; file map (manager, refusal, composition); step 7; Risks | The check and the write are in one serialized step, and the listing waits on that step, so a `create` is either written and then listed, or refused. Tests: a `create` held before its record write, with delete and with Stop; a team member; the active-run control |

- New or remaining finding IDs: none.
- Material classification changes: none.
- Score change: overall 9.8 → 10. Category 11: 8 → 10 (AR-006).
- Recommended recipient: Solution Designer, as asked. They release the package to implementation.
- Remaining risks or uncertainty:
  - implementation confirms first that member runs are registered in `AgentRunManager`;
  - a failed run termination in 80's `endBinding` is noted.
- Addendum (same day, after the skill update that adds the secondary-spine attach check): DS-003, DS-004, DS-009 and DS-010 each name their attach point at a node their governing owner runs, and every chain ends at a primary spine. The report's Spine Inventory now has the attach column. The decision and the score are unchanged.

### ARCH-REV-005: Round 5 passes SR-006 with two Lows

- Canonical design review report: `tickets/in-progress/computers-for-applications-752/design-review-report.md`
- Review round and trigger: round 5. SR-006 re-walks the design under the updated skill. It brings two self-found issues: the module cycle `application-orchestration ↔ application-computers`, and the `isRunActive` premise.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review.md` § Round 5; none of mine.
- Relevant solution revision IDs: SR-006
- Prior authoritative decision: Pass (ARCH-REV-004)
- Current authoritative decision: Pass
- What changed in the review result:
  - Correction of ARCH-REV-003 and ARCH-REV-004: both accepted the folder-level mutual import because madge found no file-level cycle. Principle 11 counts module cycles; the SD's finding is right.
  - The module graph was rebuilt (madge 8, type-only imports, collapsed to the top and second-level folders, base and HEAD, with the fix simulated).
  - The asker-owned port removes the direct cycle. `application-computers` still closes cycles through a third module, whose closing edges are pre-existing. No placement in this ticket avoids them, so the design must record them (AR-007).
  - The `isRunActive` premise holds for every runtime kind at `AgentRunManager.finishPublishedAgentRunTermination` (`agent-run-manager.ts:274-282, 218, 247, 327-349`). Team members are confirmed by the implementation's evidence. No per-kind proof is needed (AR-008).
  - Checked and holding: UC-010 to UC-013, ownership overlap pass 2, the contracts table, Principle 13 wiring, the reuse check and the walk.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001–AR-006 | Resolved | Resolved | — | Unchanged by SR-006 |

- New or remaining finding IDs:
  - AR-007 (Low, category 6): record the remaining cycles through a third module and their pre-existing closing edges; change "removed" to "direct cycle removed"; add a follow-up for the pre-existing back edges.
  - AR-008 (Low, category 1): cite the generic termination owner instead of a per-runtime proof deferred to implementation; update Case 22's 752 note.
- Material classification changes: none.
- Score change:
  - Overall 10 → 9.9.
  - Category 1: 10 → 9.5 (AR-008).
  - Category 6: 10 → 9.5 (AR-007; the round-4 score of 10 rested on a file-level check).
- Recommended recipient: Solution Designer, as asked. Both Lows are text.
- Remaining risks or uncertainty:
  - a failed termination in 80's `endBinding` (pre-existing);
  - the module tangle of the server at the base (follow-up).
