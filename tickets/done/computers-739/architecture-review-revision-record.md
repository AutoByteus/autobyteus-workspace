# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: Architecture Design Complete (Large, High) | SR-006, SR-007, SR-008 | N/A | Fail | 9.2; 7 (categories 1, 2) | AR-001, AR-002, AR-003, AR-004, AR-005 |
| ARCH-REV-002 | Round 2: SR-009 revision | SR-009 | Fail | Pass | 9.9; 9 (category 1) | AR-001–AR-005 resolved; AR-006 new (Low) |

## Revision Entries

### ARCH-REV-001: Baseline review of the Computers design

- Canonical design review report: `tickets/in-progress/computers-739/design-review-report.md`
- Review round and trigger: round 1. The Solution Designer sent the design after the SR-008 spine validation.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review.md`; none.
- Relevant solution revision IDs: SR-006, SR-007, SR-008
- Prior authoritative decision: N/A
- Current authoritative decision: Fail
- What changed in the review result or what baseline was established: the baseline. These were checked against the code and hold:
  - the desktop-streams generalization and the preserved `/ws/node-desktop` route contract;
  - the owner-only routes;
  - the shipped `system-level.json`, with its path resolution and packaging;
  - the sealed Docker caller;
  - the migration's ordering before services;
  - the release order.

#### Prior Finding Resolution

None

- New or remaining finding IDs:
  - AR-001 (High, Requirement Gap): idle "use" omits delegated work on a computer with AutoByteus.
  - AR-002 (High): the migration's retry depends on an unstated status mapping, and its Docker calls are unbounded.
  - AR-003 (Low): the node-desktop test claim.
  - AR-004 (Low): the "Kept" list versus an exact gate.
  - AR-005 (Low): a stale citation.
- Material classification changes: none.
- Score change and the resolved or new findings behind it: baseline 9.2. Category 1 = 7 (AR-001), category 2 = 7 (AR-002), category 9 = 9 (AR-004), category 10 = 9 (AR-003).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: see the report's Residual Risks.

### ARCH-REV-002: Round 2 passes after SR-009

- Canonical design review report: `tickets/in-progress/computers-739/design-review-report.md`
- Review round and trigger: round 2. The Solution Designer sent the SR-009 revision answering ARCH-REV-001.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review.md` § Round 2; AR-001 to AR-005.
- Relevant solution revision IDs: SR-009
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: Pass
- What changed in the review result:
  - "Use" now includes signed requests from a computer's node (DS-009).
  - The migration's outcomes, status mapping and Docker timeouts are stated.
  - The test and log-label plan is explicit.
  - The rename inventory has a complete "Kept" list of meanings (K1–K8).
  - The citation is fixed.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High, Requirement Gap) | Resolved | SR-009; REQ-005, AC-004, DEC-011; contract §1.4, §3.1; DS-009 | Relay calls and peer messages from the computer's node are signed and admitted by the gate (`node-access-plugin.ts:59,95`), carrying `caller.nodeId` (`remote.ts:93-96`). The hook is a child-scope `preHandler`, fire-and-forget and throttled. Unit tests and a live E2E are listed |
| AR-002 | Open (High) | Resolved | SR-009 Migration Plan | Retryable failure gives `FAILED`, re-run per `app-data-migration-runner.ts:87`. Final failure gives `SUCCEEDED_WITH_WARNINGS`. `ENOENT` gives `SKIPPED`. Timeouts are 20 s and 60 s. Fixtures cover Docker down then up, a hang, an existing target and an unparsable file |
| AR-003 | Open (Low) | Resolved | Step 4 | Route tests are unchanged; the registry and stream tests are named; `logLabel` keeps the node's lines exact |
| AR-004 | Open (Low) | Resolved | rename-inventory K1–K8; step 8 | Complete list of meanings with path patterns; the classified hit list is recorded as evidence |
| AR-005 | Open (Low) | Resolved | UC-002 row | `RightSideTabs.vue:137`, `activeContextStore.ts:153-154` |

- New or remaining finding IDs: AR-006 (Low): stale `remote.ts` line citations in the UC-004 row.
- Material classification changes: AR-001's Requirement Gap closed by the requirement revision at SR-009.
- Score change and the resolved or new findings behind it:
  - Overall 9.2 → 9.9.
  - Category 1: 7 → 9 (AR-001 resolved, AR-006 new).
  - Category 2: 7 → 10 (AR-002).
  - Category 9: 9 → 10 (AR-004).
  - Category 10: 9 → 10 (AR-003).
- Recommended recipient: Implementation Engineer; the Solution Designer is informed.
- Remaining risks or uncertainty: a silent 30-minute delegated step; `ENOENT` versus PATH in the packaged app (see the report).
