# Architecture Review Revision Record: autobyteus-995

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, first review | SR-001, SR-002 | N/A | Fail | 9.1; Design Walk 7 | AR-001 to AR-007 |
| ARCH-REV-002 | Round 2, SR-003 | SR-003 | Fail | Pass | 10; none below 10 | AR-001 to AR-007 resolved |

## Revision Entries

### ARCH-REV-001 — First review of the computer viewer

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 1; the Solution Designer's package SR-002
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; none
- Relevant solution revision IDs: `SR-001`, `SR-002`
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, `Design Impact`
- Baseline established: owners, planned graph (0 new module pairs), the contract's size, the popover and the `Host…` rename hold. Missing or contradicting: Escape after giving back while maximized (AR-001, High), `giveBack()` while only watching on the phone (AR-002), the mode after an end in control (AR-003), the colour around the picture (AR-004), the phone cases that press the removed buttons (AR-005), small file gaps (AR-006, Low), one term (AR-007, Low)

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 to AR-007
- Material classification changes: none (Medium / High confirmed)
- Score change and the findings behind it: first score, 9.1
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: R-001 (real computer, real phone), for API/E2E

### ARCH-REV-002 — The seven findings are resolved

- Canonical design review report: `design-review-report.md`
- Review round and trigger: 2; the Solution Designer's revision SR-003
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; AR-001 to AR-007
- Relevant solution revision IDs: `SR-003`
- Prior authoritative decision: `Fail` (ARCH-REV-001)
- Current authoritative decision: `Pass`
- What changed in the review result: every finding is resolved in the design spec; the affected use cases were walked again and run in Chromium and WebKit

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open, High | Resolved | SR-003 | Keys and presses: maximized and in view, the frame has the focus. Run in both orders, by the button and by `giveBack()`, in both engines |
| AR-002 | Open, Medium | Resolved | SR-003 | The viewer asks only when the last reported mode is `control`; the limit is in the published sentence. Run: the host's viewer stays open |
| AR-003 | Open, Medium | Resolved | SR-003 | Invariant, state table and ownership map: `view` with each screen. Run: "View only" after Try again |
| AR-004 | Open, Medium | Resolved | SR-003 | `openComputerScreen`'s optional `background`; `showComputerScreen` passes none |
| AR-005 | Open, Medium | Resolved | SR-003 | File mapping, removal plan and sequence step 4 list `mobile-applications-986-cases.mjs`, with new facts for AC-005 and AC-006 |
| AR-006 | Open, Low | Resolved | SR-003 | `openComputerScreen` answers `false` without a host line; `novnc.d.ts` and `tsconfig.tests.json` listed |
| AR-007 | Open, Low | Resolved | SR-003 | Terminology: computer viewer, desktop viewer, host's viewer |

- New or remaining finding IDs: none
- Material classification changes: none (Medium / High)
- Score change and the findings behind it: 9.1 to 10; all seven resolved
- Recommended recipient: `/implementation_engineer`; `/solution_designer` for information
- Remaining risks or uncertainty: R-001 (real computer, real phone), for API/E2E
