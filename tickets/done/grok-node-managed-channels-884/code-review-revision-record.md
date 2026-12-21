# Code Review Revision Record

The latest [code-review-report.md](code-review-report.md) is authoritative.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | [code-review-report.md](code-review-report.md) | Implementation Review, IR-001 | N/A | Pass | CR-001 (`Low`) |
| CRR-002 | [code-review-report.md](code-review-report.md) | API/E2E Failure-Origin Review, API-REV-001 | Pass | Fail, `Local Fix` (implementation) | CR-002 (`High`, new); CR-001 open |
| CRR-003 | [code-review-report.md](code-review-report.md) | Implementation Review, IR-002 | Fail | Pass | CR-001, CR-002 resolved |
| CRR-004 | [code-review-report.md](code-review-report.md) | Implementation Review, IR-003 | Pass | Pass | CR-003, CR-004 (`Low`, new) |
| CRR-005 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) | Test-Code Review, API-REV-003 | N/A | Pass | CR-005 (`Low`, new) |
| CRR-006 | [code-review-report.md](code-review-report.md) | Implementation Review, IR-004 | Pass | Pass | CR-003, CR-004, CR-005 resolved |
| CRR-007 | [api-e2e-test-review-report.md](api-e2e-test-review-report.md) | Test-Code Review, API-REV-004 | Pass | Pass | None |

## Revision Entries

### CRR-001 — `Initial source review of node-managed Grok channels`

- Canonical review report updated: [code-review-report.md](code-review-report.md)
- Review entry point and round: `Implementation Review`, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, [implementation-handoff.md](implementation-handoff.md); none
- Relevant solution revision IDs: SR-001 to SR-004
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: `Pass`, 9.95; category 10 is 9.5
- What changed in the review result and why: first result. UC-001 to UC-009 trace to the approved outcome, AR-007 included. The one new import is the planned one.
- Supported product scenario / material-premise basis changes: none. Five candidates were rejected; the report gives the reasons.

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001 (`Low`)
- Material score or classification changes: none (`Medium`, `High`)
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: real image, real Grok on both lines, RK-001 and the later merge with `personal`

### CRR-002 — `The row can keep the old version after a node takes the new image`

- Canonical review report updated: [code-review-report.md](code-review-report.md)
- Review entry point and round: `API/E2E Failure-Origin Review`, round 2
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md); APIF-001 (cases 05c, 05p)
- Relevant solution revision IDs: SR-003, SR-004
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Pass` (CRR-001)
- Current authoritative result: `Fail`, `Local Fix`
- What changed in the review result and why: a copy change announced during a check is dropped, so the row mixes the old installed version with the new channel. Round 1 did not follow the announcement into the status service's guard.
- Origin, at `25e0ae5271`: a check read the installed version from the old copy; `reconcileCommand` switched and announced; `checkInBackground` returned because the row was checking (`agent-runtime-status-service.ts:230`); the running check then read channel and newest version from the new copy. The guard is older than the ticket, but AC-008 failed on it in the path every existing node takes, so it was `This ticket`. The defect was visible in the source.
- Supported product scenario / material-premise basis changes: UC-004's row is `Contradicted`; its stored copy is still confirmed

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (`Low`) | Open | CRR-001 | `autobyteus-web/docs/settings.md:747` is unchanged |

- New or remaining finding IDs: CR-002 (`High`), CR-001 (`Low`)
- Material score or classification changes: category 1 from 10 to 7; size and risk unchanged
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the exact timing in 05c is not recorded; 05p shows the mechanism

### CRR-003 — `A changed copy now replaces the running check`

- Canonical review report updated: [code-review-report.md](code-review-report.md)
- Review entry point and round: `Implementation Review`, round 3
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, [implementation-handoff.md](implementation-handoff.md); CR-001, CR-002, APIF-001
- Relevant solution revision IDs: SR-003, SR-004
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Fail` (CRR-002)
- Current authoritative result: `Pass`
- What changed in the review result and why: both open findings are resolved in the current code
- Supported product scenario / material-premise basis changes: UC-004 is `Confirmed` again

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-002 | Open (`High`) | Resolved | IR-002, `d5ea0fe881` | `recheckChangedCopy` supersedes the running check through the generation number and keeps its scope; IMP-29 fails before, IMP-30 passes after |
| CR-001 | Open (`Low`) | Resolved | IR-002, `d5ea0fe881` | `autobyteus-web/docs/settings.md:747` names xAI |

- New or remaining finding IDs: none; follow-up FU-003 added
- Material score or classification changes: category 1 from 7 to 10, category 10 from 9.5 to 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the repair on a real image, RK-001 and the later merge with `personal`

### CRR-004 — `One copy in use, and no way back to an older version`

- Canonical review report updated: [code-review-report.md](code-review-report.md)
- Review entry point and round: `Implementation Review`, round 4
- Review scope: `Full Re-Audit`: stored state, installer interface, GraphQL and node start changed
- Triggering role, report path, and finding or case IDs: Implementation Engineer, [implementation-handoff.md](implementation-handoff.md); none
- Relevant solution revision IDs: SR-005 to SR-008
- Relevant architecture-review revision IDs: ARCH-REV-004 to ARCH-REV-006
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001, API-REV-002 (checkpoint)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Pass` (CRR-003, for the earlier scope)
- Current authoritative result: `Pass`, 9.9; category 10 is 9.2
- What changed in the review result and why: the user removed "Use previous version" and support for npm copies (DEC-012, DEC-013). The removal is complete in the running code; a replaced copy and its private Node stay until the next start or install. Two leftovers remain.
- Supported product scenario / material-premise basis changes: UC-003 is `Confirmed removed`; REQ-013's running agent is a new explicit edge scenario

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Resolved | Resolved | IR-002 | `autobyteus-web/docs/settings.md:747` still names xAI |
| CR-002 | Resolved | Resolved | IR-002, IR-003 | `recheckChangedCopy` and the generation number are unchanged; `reconcileCommand` still announces a changed copy; IMP-39 |

- New or remaining finding IDs: CR-003 (`Low`), CR-004 (`Low`)
- Material score or classification changes: category 10 from 10 to 9.2; size and risk unchanged
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: real image, the compiled demo build, RK-001 and the later merge with `personal`

### CRR-005 — `Test code of the real image and real Grok checks`

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md)
- Review entry point and round: `Successful API/E2E Test-Code Review`, round 1
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md); APIF-001 closed (05c-i2, 05s)
- Relevant solution revision IDs: SR-007, SR-008
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A for test code; source review `Pass` (CRR-004)
- Current authoritative result: `Pass`
- What changed in the review result and why: first test-code result. The tests check the row, the launcher, the stored state and the files on a real node.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003 | Open (`Low`) | Open | CRR-004 | No source change since `CRR-004` |
| CR-004 | Open (`Low`) | Open | CRR-004 | The same |

- New or remaining finding IDs: CR-005 (`Low`), CR-003, CR-004; follow-up FU-005
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: both architectures, the published beta, RK-001 and the merge with `personal`

### CRR-006 — `The merge with personal`

- Canonical review report updated: [code-review-report.md](code-review-report.md)
- Review entry point and round: `Implementation Review`, round 5
- Review scope: `Targeted Delta Review`; the ticket's own change is line for line the same after the merge, outside the resolutions
- Triggering role, report path, and finding or case IDs: Implementation Engineer, [implementation-handoff.md](implementation-handoff.md), after Delivery's DR-001
- Relevant solution revision IDs: SR-007 to SR-009
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-003, from before the merge
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: `Pass` (CRR-004)
- Current authoritative result: `Pass`
- What changed in the review result and why: the branch now contains `personal` at `673baca1f7`. The five resolutions keep the sign-in or API key choice and keep "Use previous version" removed.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003 | Open (`Low`) | Resolved | IR-004 | `4ac3a41ebc`, import line |
| CR-004 | Open (`Low`) | Resolved | IR-004 | `4ac3a41ebc`, `computers.md:200` |
| CR-005 | Open (`Low`) | Resolved | IR-004 | `4ac3a41ebc`, `TEST-CATALOG.md:147` |

- New or remaining finding IDs: none
- Material score or classification changes: category 10 from 9.2 to 10; size and risk unchanged
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the executable checks on the merged tree, both architectures, the published beta and RK-001

### CRR-007 — `Vault setup in three runtime suites`

- Canonical review report updated: [api-e2e-test-review-report.md](api-e2e-test-review-report.md)
- Review entry point and round: `Successful API/E2E Test-Code Review`, round 2
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md); 06b, 06b2, 06j, 06j2
- Relevant solution revision IDs: SR-009 to SR-011
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-004
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: `Pass` (CRR-005 for test code, CRR-006 for source)
- Current authoritative result: `Pass`
- What changed in the review result and why: three suites now open an empty vault before the server starts, as a real server does. The merge with 779 made that necessary; no assertion changed.
- Supported product scenario / material-premise basis changes: a running server with a closed vault was checked and rejected as unreachable

#### Prior Finding Resolution

None open before this round.

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: both architectures, the published beta and RK-001
