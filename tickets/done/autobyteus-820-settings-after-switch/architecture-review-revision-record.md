# Architecture Review Revision Record — autobyteus-820

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete | SR-002 | N/A | Fail (Design Impact) | 9.4; 8 (categories 5, 7, 11) | AR-001..AR-004 |
| ARCH-REV-002 | Round 2 / Revision | SR-003 | Fail (Design Impact) | Pass | 9.95; 9.5 (category 3) | AR-001..AR-004 resolved; AR-005 (Low) new |

## Revision Entries

### ARCH-REV-001 — Initial review (SR-002, with the approved Product UI spec)

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch/tickets/in-progress/autobyteus-820-settings-after-switch/design-review-report.md`
- Review round and trigger: round 1; handoff-architecture-review.md "SR-002 update", commit `6d12c2490e`, base `631ac539d6` (no drift). SR-001 was held before review and never reviewed.
- Triggering role, report path, and finding IDs: Solution Designer; design-spec.md; none prior.
- Relevant solution revision IDs: SR-002.
- Prior authoritative decision: N/A.
- Current authoritative decision: Fail — Design Impact.
- What changed / baseline:
  - Behavior basis confirmed with the Product spec (UXJ-001..004, VIS-001..016).
  - Server path verified: two switch routes, `rowChanged`/`chainOf`/`containerOf`, the committed outcomes, the roots' `rootIdentity`, and the composition order (`startSwitching` after collaboration).
  - The schema has one owner, in agent-presentation-contracts.
  - No new server module edge.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001 (Medium, cat 11): the follow rule fires on any tree change, and the note's subject for a Team/Org run is unstated.
  - AR-002 (Medium, cat 5): pending delegated-row edits (`delegatedLaunchDraftStore`) are not covered.
  - AR-003 (Medium, cat 7): the phone rows' inputs for what can run now and the suggestion are unstated.
  - AR-004 (Low, cat 3): the SR-002 overlay over an SR-001 body.
- Material classification changes: none (Medium / High).
- Score change: baseline 9.4.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: the Org unit's container path (escalation trigger); an exception after commit skips the report.

### ARCH-REV-002 — Revision after ARCH-REV-001

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch/tickets/in-progress/autobyteus-820-settings-after-switch/design-review-report.md`
- Review round and trigger: round 2; handoff (SR-003), commit `2792354efb`, base `631ac539d6` (no drift).
- Triggering role, report path, and finding IDs: Solution Designer; design-spec.md "Review findings resolution (ARCH-REV-001)"; AR-001..AR-004.
- Relevant solution revision IDs: SR-003 (DEC-008, the note wording amended and confirmed by Product).
- Prior authoritative decision: Fail — Design Impact.
- Current authoritative decision: Pass.
- What changed:
  - DS-002 re-reads and compares per scope in both edit owners.
  - The decision table and the DEC-008 note lines are added.
  - The phone rows gain `allowed`/`suggested` through the one composable.
  - The design is one body.
  - The constant moves to the contracts package.

#### Prior Finding Resolution

| Finding | Prior severity | Status | Evidence |
| --- | --- | --- | --- |
| AR-001 | Medium, cat 11 | Resolved | Per-scope compare; no action on an unchanged launch; Team/Org note names the agent (DEC-008) |
| AR-002 | Medium, cat 5 | Resolved | `followRowChanges()` in `delegatedLaunchDraftStore`; mapping; tests |
| AR-003 | Medium, cat 7 | Resolved | `allowed`/`suggested` props; `isMobileRemoteAccessRuntime()` |
| AR-004 | Low, cat 3 | Resolved | One body; handoff at SR-003 |

- New or remaining finding IDs: AR-005 (Low, cat 3: run `followRowChanges` on the held tree's rows after the re-read, not on the revision watch).
- Recurring findings: none.
- Material classification changes: none (Medium / High).
- Score change: 9.4 → 9.95.
- Recommended recipient: Implementation Engineer; informational notice to Solution Designer.
- Remaining risks or uncertainty: the Org unit's container path (escalation trigger, step 0); an exception after a committed switch skips the report.
