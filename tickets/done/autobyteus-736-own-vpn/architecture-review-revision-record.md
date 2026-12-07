# Architecture Review Revision Record — autobyteus-736

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (Large / High), 2026-12-07 | SR-001 | N/A | Fail (Design Impact) | 9.4; 7 (categories 1, 2) | AR-001, AR-002 |
| ARCH-REV-002 | Round 2 / SR-002, 2026-12-07 | SR-001, SR-002 | Fail | Pass | 10; 10 | AR-001, AR-002 resolved |

## Revision Entries

### ARCH-REV-001 — Initial review

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-736-own-vpn/tickets/in-progress/autobyteus-736-own-vpn/design-review-report.md`
- Review round and trigger: round 1; `handoff.md`.
- Relevant solution revision IDs: SR-001.
- Prior authoritative decision: N/A. Current: `Fail`, Design Impact.
- Baseline established, kept as rulings:
  - contract v2 (consistent with 737's DEC-737-13, because a routed provider needs a newer core);
  - the accepted-ranges rule (private only; routes for /32; the full tunnel as private ranges minus subnets routed through other interfaces);
  - the ownership split (core owns the facts, admission and discovery; the extension owns the choice and status);
  - C-3, C-4;
  - no migration.

#### Prior Finding Resolution

None.

- New finding IDs:
  - AR-001 (High): C-2's `status` lacks the stored choice, so C-5's `vpnOff`, `vpnChanged` and `previous` (UIS-002) have no source.
  - AR-002 (High): a switch to an overlay provider that is not ready (not signed in, or expired) can leave a remote node unreachable; the rollback covers only an enable error.
- Material classification changes: none (Large / High).
- Score change and the resolved or new findings behind it: baseline 9.4. Categories 1 and 2 at 7.
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty:
  - C-4 should restrict provider-alone rows to routed providers;
  - Windows route reading is unproven;
  - a 30-second facts refresh after a VPN disconnects.

### ARCH-REV-002 — Round 2: Pass

- Prior: Fail. Current: Pass.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | SR-002; design C-2, C-2a | `status.chosen`; `vpnOverview()` as one owner with ordered rules; every UIS-002 state walked with examples, `previous` included |
| AR-002 | Open (High) | Resolved | SR-002; design C-6 | The routed admission hold; a 60 s wait for `joined`; rollback with the kept choice; `lastSwitch`; `targetReady`; three tests including a never-joining overlay |

- Score change: 9.4 → 10.
- Remaining note: a restart during the 60 s wait loses the in-memory hold (an interrupted execution, outside the supported scenarios).
- Recommended recipient: `/implementation_engineer`; `/solution_designer` informational.
