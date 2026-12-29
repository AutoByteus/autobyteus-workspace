# Code Review Revision Record — chat-answer-images-1002

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | API/E2E failure-origin review / API-REV-001 | N/A | `Fail`: `Design Impact` | CR-1, CR-2 |
| CRR-002 | `code-review-report.md` | API/E2E failure-origin review / API-REV-002 | `Fail`: `Design Impact` | `Fail`: `Design Impact` | CR-3 (new); CR-1, CR-2 resolved |

## Revision Entries

### CRR-001 — Baseline: both feed failures come from the design's follow rule

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 1
- Review scope: `N/A`
- Triggering role, report path, and case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`; API-06, API-07, API-10
- Relevant revision IDs: SR-001, SR-002, IR-001, API-REV-001; `ARCH-REV-*`: N/A; `DR-*`: N/A
- Prior authoritative result: N/A
- Current authoritative result: `Fail`, `Design Impact`
- What changed in the review result and why: first result. API/E2E's classification is confirmed. CR-1 is wider than
  reported: a reader who scrolls down inside an opened section still counts as following (design rule 2).
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-1, CR-2
- Material score or classification changes: None; `Medium` / `Low` kept
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: no real iPhone; the other openable parts of a message are read, not run

### CRR-002 — A touch on text being written leaves pictures waiting

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 2
- Review scope: `N/A`
- Triggering role, report path, and case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`; API-16
- Relevant revision IDs: SR-003, IR-002, API-REV-002; `ARCH-REV-*`: N/A; `DR-*`: N/A
- Prior authoritative result: `Fail`, `Design Impact` (CRR-001)
- Current authoritative result: `Fail`, `Design Impact`
- What changed in the review result and why: both earlier findings are fixed. The new wait for "the finger is up" rests on
  the feed's `activeTouch`, which misses the lift when the touched text has been replaced.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-1 | Open | Resolved | SR-003, IR-002, API-REV-002 | `useLatestEdgeFollow.ts` is gone and the feed's follow rule is the base's (diff). Tapped header 0 px: `API-06-r2-phone-thinking.txt`, `API-09-r2-desktop-other-node.txt` |
| CR-2 | Open | Resolved | SR-003, IR-002, API-REV-002 | Read line at most 0.5 px off in any frame, Chromium and WebKit: `API-07-r2-phone-reader-position.txt` |

- New or remaining finding IDs: CR-3
- Material score or classification changes: None; `Medium` / `Low` kept
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: no real model's pace, no real phone; the picture above a reader (C-5) is read, not run
