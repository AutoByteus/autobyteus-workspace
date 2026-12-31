# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, IR-001 | N/A | Fail | CR-001 |
| CRR-002 | `code-review-report.md` | Implementation Review, IR-002 | Fail | Fail | CR-001 resolved, CR-002 new |
| CRR-003 | `code-review-report.md` | Implementation Review, IR-003 | Fail | Fail | CR-002 resolved, CR-003 new |

## Revision Entries

### CRR-001 — `mktemp` on the Mac misses the instance's own temporary folder

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review` of `7ef7b6757b..9254f2c3cc` outside `tickets/`
- Triggering role and report: `/implementation_engineer`, `implementation-handoff.md`
- Relevant revision IDs: `SR-005`, `SR-006`; `ARCH-REV-003`; `IR-001`; API/E2E and delivery `N/A`
- Prior authoritative result: `N/A`
- Current authoritative result: `Fail`, 9.7/10, category 1 at 7
- What changed and why: initial result. REQ-006 is not met on the Mac for `mktemp` without a template; measured in the real sandbox
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001 (High)
- Material score or classification changes: `N/A`; `Medium` / `High` confirmed
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: real runtimes, R-1, R-2, Windows and an installed app are not tried yet

### CRR-002 — the `mktemp` stand-in fails on macOS 12 and 13

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review` of `71505af026..af02bc57a0`
- Triggering role and report: `/implementation_engineer`, `implementation-handoff.md`, IR-002
- Relevant revision IDs: `SR-005`; `ARCH-REV-003`; `IR-002`; API/E2E and delivery `N/A`
- Prior authoritative result: `Fail` (`CRR-001`)
- Current authoritative result: `Fail`, 9.7/10, category 1 at 7
- What changed and why: the fix leads `mktemp` to the own folder with an option that only macOS 14 and later have; the app runs from macOS 12
- Supported product scenario / material-premise basis changes: S-1 also counts for macOS 12 and 13, the app's declared minimum

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (High) | Resolved; the fix introduced CR-002 | `IR-002`, `af02bc57a0` | IMP-41, 42, 44, 45; own trial of 19 forms on macOS 26.7: all without a template lead to `TMPDIR`, a caller's `-p`, `--tmpdir=` or template stays |

- New or remaining finding IDs: CR-002 (High)
- Material score or classification changes: none; `Medium` / `High` confirmed
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: as in CRR-001; all Mac checks ran on macOS 26 only

### CRR-003 — login shells on macOS 12 and 13 miss the instance's commands

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 3
- Review scope: `Targeted Delta Review` of `df423d42c0..e181f71074`
- Triggering role and report: `/implementation_engineer`, `implementation-handoff.md`, IR-003
- Relevant revision IDs: `SR-005`; `ARCH-REV-003`; `IR-003`; API/E2E and delivery `N/A`
- Prior authoritative result: `Fail` (`CRR-002`)
- Current authoritative result: `Fail`, 9.7/10, category 1 at 7
- What changed and why: the `mktemp` fix is right. The implementation engineer found that the design's way into login shells needs macOS 14; an approved criterion is not met on two supported releases
- Supported product scenario / material-premise basis changes: the design's premise P-4 holds from macOS 14 only

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-002 | Open (High) | Resolved | `IR-003`, `e181f71074` | IMP-50, 52; own trial of 23 forms with the `mktemp` of macOS 12.4 and of this Mac: calls without a template lead to `TMPDIR` with both. Long options and `-p` stay refused by the old program, as without the stand-in |

- New or remaining finding IDs: CR-003 (High)
- Material score or classification changes: from `Local Fix` to `Design Impact`; `Medium` / `High` confirmed
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: no check ran on a real macOS 12 to 15; the lead in CR-003 was tried on this Mac only
