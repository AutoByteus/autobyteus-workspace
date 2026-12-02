# Architecture Review Revision Record — autobyteus-623

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (Medium / High), 2026-12-02 | SR-001 | N/A | Fail (Design Impact) | AR-001 |
| ARCH-REV-002 | Round 2 / SR-002, 2026-12-02 | SR-001, SR-002 | Fail | Pass | AR-001 resolved |

## Revision Entries

### ARCH-REV-001 — Initial review

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation/tickets/in-progress/autobyteus-623-test-data-isolation/design-review-report.md`
- Review round and trigger: round 1; `handoff.md`.
- Triggering role, report path, and finding IDs: Solution Designer; N/A.
- Relevant solution revision IDs: SR-001.
- Prior authoritative decision: N/A. Current: `Fail`, Design Impact.
- Baseline established, kept as rulings unless new evidence appears:
  - DEC-001: the guard in `AppConfig.initialize()`, after the SQLite and memory paths and before the logger, keyed on "data directory outside, root inside", with the account home from `os.userInfo()`. Verified against the startup order, the migrations and the Docker user.
  - The baseline-only Electron main environment.
  - Secret-store isolation in the e2e profile, with its fallback.
  - The three-package copy of the folder rule, as a recorded deviation.

#### Prior Finding Resolution

None.

- New finding IDs: AR-001 (the class strip reaches `tests/real-release`; the Voice Input real-release opt-in would be silently skipped).
- Material classification changes: none (Medium / High).
- Recommended recipient: `/solution_designer`.
- Remaining risks:
  - no account record;
  - the sibling `.autobyteus-test`;
  - the account-home app paths in `main.ts`;
  - `appendSwitch` timing;
  - hand-run package roots (FU-623-01).

### ARCH-REV-002 — Round 2: AR-001 resolved; Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-623-test-data-isolation/tickets/in-progress/autobyteus-623-test-data-isolation/design-review-report.md`
- Review round and trigger: round 2; Solution Designer message (SR-002).
- Prior authoritative decision: Fail. Current: Pass.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open | Resolved | SR-002; design-spec DS-2; REQ-001; AC-001 | `TEST_KNOBS` keeps `AUTOBYTEUS_VOICE_INPUT_REAL_E2E`, the catalog overrides and `AUTOBYTEUS_LIVE_STRICT`; the folder list is explicit; AC-001 covers `tests/real-release`; my own audit of the covered folders and test-support found no other caller input |

- New finding IDs: none.
- Recommended recipient: `/implementation_engineer`; `/solution_designer` informational.
