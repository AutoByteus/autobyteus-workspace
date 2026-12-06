# Architecture Review Revision Record — autobyteus-737

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / SR-003 Architecture Design Complete (Large / High), 2026-12-06 | SR-003 | N/A | Fail (Design Impact) | 9.7; 8 (category 1) | AR-001, AR-002 |
| ARCH-REV-002 | Round 2 / SR-004, 2026-12-06 | SR-003, SR-004 | Fail | Pass | 10; 10 | AR-001, AR-002 resolved |

## Revision Entries

### ARCH-REV-001 — Initial review of SR-003

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-737-extension-names/tickets/in-progress/autobyteus-737-extension-names/design-review-report.md`
- Review round and trigger: round 1; the SR-003 handoff. SR-001 was routed directly.
- Relevant solution revision IDs: SR-003.
- Prior authoritative decision: N/A. Current: `Fail`, Design Impact.
- Baseline established, kept as rulings:
  - the SR-003 data contract and its consistency check;
  - both migrations: the Data Migration Guideline checklist, not required on startup, the order and retry, the classification of earlier migrations;
  - per-row exclusion of an unmigrated machine row;
  - the caller's provider stamped by the node;
  - admission by provider + machine;
  - the installed-only card and the providers group;
  - the program rename by repository rename;
  - DEC-737-11.

  Verified: the released 1.0.0 server part derives its paths from `ctx.dir` at runtime, so the folder rename is safe.

#### Prior Finding Resolution

None.

- New finding IDs:
  - AR-001 (Medium): the older-app-with-new-catalog window offers a duplicate Tailscale extension; switching re-joins as a new machine.
  - AR-002 (Low): stale SR-001 statements about the id.
- Material classification changes: none (Large / High).
- Score change and the resolved or new findings behind it: baseline 9.7. Category 1 at 8 (AR-001); category 10 at 9 (AR-002).
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty: a real tailnet across the update (founder's nodes); DEC-737-12 pending.

### ARCH-REV-002 — Round 2: Pass

- Prior: Fail. Current: Pass.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium) | Resolved | SR-004; DEC-737-13; design "SR-004 Release Order Across Versions"; delivery step 4 | Both windows traced on the manager's code; app first, catalog in the same session; nodes updated promptly; the release-note line; alternatives rejected with reasons |
| AR-002 | Open (Low) | Resolved | SR-004 | Superseded notes at design-spec `:354`, `:364`, `:621` |

- Score change: 9.7 → 10.
- Recommended recipient: `/implementation_engineer`; `/solution_designer` informational.
