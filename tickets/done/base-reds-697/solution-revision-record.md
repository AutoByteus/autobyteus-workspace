# Solution Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| SR-002 | Implementation's Design Impact on I-1 (2026-12-02) | SR-001 | BTR-01 asserts 461's decided behavior (O-10a); never green, not a regression | `solution-revision-record.md` |
| SR-001 | Task autobyteus-697 from `/project_task_manager` (2026-12-02) | N/A | Items I-1…I-7 approved within the direction (I-6 by the PM); design complete, Medium / Low, direct, with a Design Impact stop for any non-small product fix | all |

### SR-002 — I-1 (BTR-01): the probe asserts the decided behavior

- **Trigger:** implementation's Design Impact. BTR-01 has **never been green**:
  - its creating round (461 round 10, 2026-11-14) ended Unclear in the same state;
  - it is red at `d5d4fc7c81` (461's merge), at `cb5e1c80f3` (before 29) and at the head.
- **Decided behavior:** 461's code review (`tickets/done/delegated-copies-outlive-delegator-461/code-review-report.md`, CRR round 10, **O-10a "Reject (base's behavior)"**) says `listWorkspaceRunHistory` leaves out a root its admission refuses (`team-run-history-catalog-service.ts:71-72`, unchanged from base), and the connect's answer is base's, at the one place it can arrive.
- **Decision: option (a).** The probe asserts the decided behavior:
  - the connect's code `TOKEN_USAGE_EXISTING_RUN_RESTORE_MIGRATION_REQUIRED`, with its text, and close 4004 where it arrives;
  - the run list does **not** offer the refused root.

  Cite O-10a in the probe. It is **not a regression**: never green, and decided behavior.
- **Option (b) rejected here:** listing refused roots with their reason is new product behavior, a row without a readable tree for a Team or an Org-to-be. It is not a fix of a red, and nobody has asked for it. It is named in the result as a possible product idea for the founder, not a follow-up.
