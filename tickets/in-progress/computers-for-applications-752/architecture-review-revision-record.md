# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: Architecture Design Complete (Large, High) | SR-001, SR-002 | N/A | Fail | 9.3; 7 (category 2) | AR-001, AR-002, AR-003, AR-004 |
| ARCH-REV-002 | Round 2: SR-003 revision | SR-003 | Fail | Pass | 9.9; 9 (category 10) | AR-001–AR-004 resolved; AR-005 new (Low) |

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
