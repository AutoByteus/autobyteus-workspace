# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, round 2 (Pass) | AR-003 (Low, wording) | `Initial Baseline` | SR-010, ARCH-REV-002 | Ready for source review |

## Revision Entries

### IR-001 — Accounts on the phone, and what a failed turn says about accounts

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md`, round 2.
- Triggering finding IDs: `N/A` (AR-003 fixed in passing)
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented as designed; size Medium, risk High confirmed.
- Related solution revision IDs: `SR-010`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review, API/E2E and delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation handoff.
- Approved behavior or requirement IDs affected: UC-001, 002, 004 to 008; REQ-001 to 008; AC-001 to AC-010.
- Implementation delta: the phone's Accounts screen and `useMobileAccounts`; one menu on the run list; both failed-turn cards;
  `AgentRuntime.accountChangeInProgress` with `key` resolved on request; demo operations list; documents; probe cases.
- Changed files or areas: `git diff e19bc82c07..HEAD` on `codex/phone-account-switch-902`; key files are listed in
  `implementation-handoff.md`.
- Local validation and result: `implementation-handoff.md`, Checks Run.
- Next recipient or routing: source review (Medium / High).
- Remaining limitations or risks: no real vendor account used; iOS UI test not run; app shells not run on a device.
  Two checks fail for reasons outside this change (`implementation-handoff.md`, "Red on the base").
  `origin/personal` moved to `08e2a74b86` during the round; not merged.
