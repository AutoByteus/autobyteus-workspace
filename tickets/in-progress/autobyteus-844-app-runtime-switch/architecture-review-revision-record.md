# Architecture Review Revision Record — autobyteus-844

The latest `design-review-report.md` is authoritative. This record keeps one entry per review round.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, the Solution Designer's handoff at `110b4635ce` | SR-002, SR-003 | N/A | Fail (Design Impact) | 9.5; 8 (categories 6, 8, 11) | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | Round 2, SR-004 at `fe3fe671e7` | SR-004 | Fail (Design Impact) | Pass | 10; 10 | AR-001, AR-002, AR-003 (resolved) |
| ARCH-REV-003 | Round 3, SR-006 (DI-1 from implementation) at `21a2826091` | SR-006 | Pass | Pass | 10.0 (9.95); 9.5 (category 7) | L-1 (Low) |

## Revision Entries

### ARCH-REV-001 — baseline: contract and sequence hold; one cycle, one default-continue gap, one unstated shared shape

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-844-app-runtime-switch/tickets/in-progress/autobyteus-844-app-runtime-switch/design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's handoff (`architecture-review-handoff.md`)
- Triggering role, report path, and finding IDs: Solution Designer; N/A
- Relevant solution revision IDs: SR-002 (requirements), SR-003 (design)
- Prior authoritative decision: N/A
- Current authoritative decision: Fail, Design Impact
- Baseline established:
  - Verified against the code and the prototype:
    - contracts A–E;
    - v1 frozen for installed apps, and an old server ignoring `version`;
    - the two-call sequence (R-12, the open-failure check, one claim; AC-005 across devices);
    - the `AgentNoticeTarget` split and `notice: null` (only two implementers);
    - page-token access.
  - An import graph of the server at `110b4635ce`, checked at depths 1–3.

#### Prior Finding Resolution

None.

- New finding IDs:
  - AR-001: the options service in `available-agent-runtimes` importing model-routing closes a cycle;
  - AR-002: an app with its own `send` and no `continueTurn` gets the default continue, against REQ-006;
  - AR-003: the moved `switchableModels` has no stated input/output shape in the shared package.
- Material classification changes: N/A
- Score: categories 6, 8 and 11 = 8; all others 10.
- Recommended recipient: `/solution_designer`
- Remaining risks:
  - the Team end state after a header switch, to state in the walk;
  - the `resetsAt` cost, to measure;
  - the Team path, proved by code read only;
  - 771 unmerged.

### ARCH-REV-002 — Pass: all three round-1 findings resolved in SR-004

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-844-app-runtime-switch/tickets/in-progress/autobyteus-844-app-runtime-switch/design-review-report.md`
- Review round and trigger: round 2, SR-004 (handoff round 2 section), head `fe3fe671e7`, documents only; base unchanged (`9d476b17dd`), so the import graph is reused
- Triggering role, report path, and finding IDs: Solution Designer; this report; AR-001, AR-002, AR-003
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: Fail (Design Impact)
- Current authoritative decision: Pass
- What changed: the options service was moved to `model-routing`; contract E gained the `switchingOffered` rule; the shared rule's shape is stated; the Team end state is in the walk; the `resetsAt` measurement is under Risks. No requirement changed.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium, category 6) | Resolved | SR-004; design spec DS-002, Dependency Rules, file map | The options service is at `model-routing/services/conversation-switch-options.ts`. Its imports go to `available-agent-runtimes` and `llm-management` (existing directions) and to the `agent-presentation-contracts` package (already imported in `model-router.ts:10`). Its callers, `api/rest` and `application-orchestration/services`, have no reverse edge at depths 1–3. The back edge is listed as Forbidden. |
| AR-002 | Open (Medium, category 11) | Resolved | SR-004; contract E "When the panel offers switching"; walk row | `switchingOffered` = version 2 AND (no custom `send` OR `continueTurn`). Otherwise the card keeps today's "Try again" display and the header has no switch. SDK component tests cover all four cases. |
| AR-003 | Open (Medium, category 8) | Resolved | SR-004; Reusable Owned Structures and Shared Structure Tightness checks | `switchableModels(reading: RuntimeModelsReading, exclude \| null): SwitchableModel[]`, owned by the shared package. Both report types (server `available-agent-runtimes-report.ts:15-70`, web `types/availableAgentRuntimes.ts:23-58`) satisfy it structurally, with type tests on each side. Neutral output rows are mapped by each side. The header uses `exclude: null`. |

- New or remaining finding IDs: none
- Material classification changes: N/A
- Score change: categories 6, 8 and 11 rose from 8 to 10 (AR-001, AR-003 and AR-002 resolved); overall 9.5 → 10.
- Recommended recipient: `/implementation_engineer`
- Remaining risks:
  - the `resetsAt` cost, to measure in the e2e;
  - the Team path, proved in the built-server e2e;
  - 771 unmerged;
  - the Product Team's drawing, pending;
  - the Risks section repeats the `resetsAt` bullet (wording only).

### ARCH-REV-003 — Pass: the app's switch re-edits a pending switch (SR-006)

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-844-app-runtime-switch/tickets/in-progress/autobyteus-844-app-runtime-switch/design-review-report.md`
- Review round and trigger: round 3, SR-006 only; DI-1 from the implementation engineer (a second switch before the next message refused while the first is pending)
- Triggering role, report path, and finding IDs: Solution Designer (from implementation DI-1); handoff "Round 3"
- Relevant solution revision IDs: SR-006 (SR-005 has no design change)
- Prior authoritative decision: Pass (ARCH-REV-002)
- Current authoritative decision: Pass
- What changed:
  - Verified the cause: R-12 refuses while pending, in `StandaloneInPlaceRuntimeSwitch.plan` and `memberStillOn`.
  - Verified the re-edit reuses `applyRuntimeSelection`, `selectionContextFor` and `continuationFor`: back is `same_session`, a third model is `hand_over` keeping the first `from`, Thinking only keeps the pending switch, and a person's edit drops the cause.
  - The guard keeps two-device protection.
  - The `"refuse" | "re_edit"` option is the right owner: the default keeps R-12 for the main product's card and Model Routing.
  - On the Team path, a stopped member's quiet stop is immediate. One Low, L-1: the option must reach both member checks.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001..AR-003 | Resolved (ARCH-REV-002) | Resolved | SR-004 | unchanged by SR-006 |

- New or remaining finding IDs: L-1 (Low, category 7; fixed in passing by implementation)
- Material classification changes: N/A
- Score change: category 7 went from 10 to 9.5 (L-1); overall 10.0 (9.95 average)
- Recommended recipient: `/implementation_engineer`
- Remaining risks:
  - a header switch on a prepared, never-started run (`no_session` → `same_session` throws on a runtime change; today's shared behavior; test it);
  - the member's events after a second switch (e2e);
  - the earlier notes (`resetsAt`, Team e2e, 771).
