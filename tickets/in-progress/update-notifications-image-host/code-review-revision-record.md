# Code Review Revision Record — autobyteus-149 `update-notifications-image-host`

| CRR | Report | Entry point and trigger | Prior result | Result | Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (Full Review), user's standing rule; IR-001 | — | `Pass`, 10/10 | none |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (Targeted Delta Review), DR-001 Design Impact → SR-005/006; IR-002 | `Pass` (CRR-001) | `Pass`, 10/10 | none |

### CRR-001: Update-pass e2e suites pinned to a user-install node, and the runtime suite's tick waits for in-flight checks; Pass

- Canonical review report: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`, `61c1561f6d..92b5e2971b` outside this ticket's folder (`d479bdce43`, `285178c96a`; 4 test files, +47)
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: SR-001 through SR-004
- Relevant architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: none
- Current authoritative result: `Pass`, 10/10
- What the review found:
  - The helper overrides all 4 exports that read the host through the private `nodeFacts()`. No internal call goes around the pin. The rules and the desktop flag stay real.
  - Image-node defaults keep their unit coverage, and the AC-004 mutation reproduces the base failures.
  - `runChange` marks the operation finished and starts the re-check, which sets `checking`, in one synchronous block, so the CHECKING wait has no gap.
  - C-1 (the sign-in read can outlive CHECKING; nothing reads `accountState`), C-2 and C-3 rejected.
- New or remaining finding IDs: none
- Recommended recipient: `/api_e2e_engineer` (primary); `/implementation_engineer` (informational)

### CRR-002: The runtime suite opens its own empty vault on the integrated base; Pass

- Canonical review report: `code-review-report.md` (CRR-002 section)
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`, `abaf056b48` (+12 lines in one suite) after merge `4414cd4cd7` of origin/personal `37759a4616`; cumulative 4 files, +59
- Triggering role, report path, and finding or case IDs: Delivery DR-001 (Design Impact, `release-deployment-report.md`), resolved by SR-005/006; Implementation Engineer, `implementation-handoff.md` (IR-002)
- Relevant solution revision IDs: SR-001 through SR-006
- Relevant architecture-review revision IDs: ARCH-REV-001 through ARCH-REV-003
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: API-REV-001 (predates the integration)
- Relevant delivery revision IDs: DR-001
- Prior authoritative result: `Pass` (CRR-001)
- Current authoritative result: `Pass`, 10/10
- What the review found:
  - The merge carries IR-001's code byte-identically.
  - The base changed neither the policy nor the harness helpers. In the status service it only added `readAuth`, so the pin and the clock-ordering conclusions stand.
  - The vault fixture follows the sibling suites' convention and order. It opens before fake timers and the server start, and tears down in inverse order after the server closes.
  - IMP-13, IMP-15 and IMP-16 show the cause reproduced, then fixed, and the pin still in force.
  - C-4: the duplicated setup is already FU-005, and DR-001 reinforces it. C-5 rejected.
- New or remaining finding IDs: none
- Recommended recipient: `/api_e2e_engineer` (primary); `/implementation_engineer` (informational)
