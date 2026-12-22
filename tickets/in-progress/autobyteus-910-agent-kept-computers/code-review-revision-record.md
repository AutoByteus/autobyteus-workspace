# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001) | N/A | Pass | CR-001 |
| CRR-002 | `code-review-report.md` | API/E2E Failure-Origin Review, round 2 (API-REV-001) | Pass | Fail | CR-002, CR-001 |
| CRR-003 | `code-review-report.md` | Implementation Review, round 3 (IR-002) | Fail | Pass | CR-001, CR-002, CR-003 |
| CRR-004 | `api-e2e-test-review-report.md` | Test-code review, round 1 (API-REV-002) | N/A (first test-code review) | Pass | CR-003 (still open) |

## Revision Entries

### CRR-001 — Initial source review of the computers that stay

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`
- Relevant solution revision IDs: SR-001 to SR-011
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Pass, overall 10.0 (mean 9.95), category 10 at 9.5
- What changed in the review result and why: first result. Every use case, spine and refusal was traced in the code at `c26532ce44`.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001 (`Low`, open)
- Material score or classification changes: N/A
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: the real-engine case (AC-001, AC-002) is not yet written or run

### CRR-002 — A stop loses a fresh sign-in: Design Impact

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 2
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`, API-02 and API-04 (MKC-02, MKC-04), API-13
- Relevant solution revision IDs: SR-011, SR-012
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-001)
- Current authoritative result: Fail, `Design Impact`
- What changed in the review result and why: on the real engine a sign-in made seconds before a stop is lost, so AC-001 fails. The code follows the design; the design assumed that the existing Stop keeps logins. Category 1 goes from 10 to 7.
- Supported product scenario / material-premise basis changes: UC-002 and UC-006 are contradicted for a fresh sign-in

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (`Low`) | Open | IR-001 | Both comments are unchanged at `1b0527f031` |

- New or remaining finding IDs: CR-002 (`High`), CR-001 (`Low`)
- Material score or classification changes: overall 9.7; category 1 at 7
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: why Chromium loses the sign-in with AppArmor off is not known; Restart now and the engine turning off were read, not run

### CRR-003 — A stop closes the browser first

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review` (`e5dec70f34`)
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`; CR-002, CR-001
- Relevant solution revision IDs: SR-013
- Relevant architecture-review revision IDs: ARCH-REV-006; ARCH-REV-003 stands for DS-001 to DS-004
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-002)
- Current authoritative result: Pass, overall 10.0 (mean 9.95), category 10 at 9.5
- What changed in the review result and why: every Stop of a running computer that stays now closes its browser and waits for it to end before `docker stop`. Category 1 goes from 7 back to 10.
- Supported product scenario / material-premise basis changes: UC-002 and UC-006 are confirmed in the code again; DEC-017 leaves the engine's own stops out

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-002 | Open (`High`) | Resolved in the code; the real-engine proof is API/E2E's | SR-013, ARCH-REV-006, IR-002 | `computer-kept.ts:255-262`, `computer-browser-close.ts`; the script equals the one measured in `evidence/DES-01-close-browser-before-stop/` |
| CR-001 | Open (`Low`) | Resolved | IR-002 | `managedComputersStore.ts:32-33`, `studio-application-computer-service.ts:30` |

- New or remaining finding IDs: CR-003 (`Low`)
- Material score or classification changes: category 1 from 7 to 10; category 10 stays 9.5, now for CR-003
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: MKC-01 to MKC-04 have to run again on a real Computer Engine

### CRR-004 — The real-engine tests pass review

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: test-code review after API/E2E, round 1
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`, MKC-01 to MKC-07
- Relevant solution revision IDs: SR-013
- Relevant architecture-review revision IDs: ARCH-REV-003, ARCH-REV-006
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: API-REV-001, API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A for test code; the source review is CRR-003, Pass
- Current authoritative result: Pass
- What changed in the review result and why: first review of the three changed e2e files. No finding.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-002 | Resolved in the code | Resolved and proven on the real engine | API-REV-002 | MKC-02, MKC-04, MKC-05 and MKC-07 keep the login; MKC-05 loses it with the closing switched off |
| CR-003 | Open (`Low`) | Open | - | The file list in `docs/modules/computers.md` is unchanged at `ef6de862e8` |

- New or remaining finding IDs: CR-003 (`Low`)
- Material score or classification changes: None
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: SKL-01 to SKL-12 were not run again after the stop changed
