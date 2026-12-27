# Delivery Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | `Release Requested: next beta` (autobyteus-988) | N/A | Blocked before the tag | `release-deployment-report.md`, `release-notes.md`, `evidence/` |
| DR-002 | The user's waiver of the Codex rows, passed on by the Solution Designer | Blocked | Released | the same files |

## Revision Entries

### DR-001: beta v1.5.22-beta.1 blocked by the Codex usage limit

- Delivery round and trigger: first; release request from the Solution Designer on the user's order.
- Triggering input: `release-request-handoff.md`.
- Prior authoritative result: `N/A`.
- Current authoritative result: `Blocked`. The release smoke check exited 1 on the three Codex rows (usage limit,
  resets Jan 2nd, 2027 11:33 PM as Codex names it). Every other pre-tag check passed. Nothing tagged or pushed.
- Docs sync report, handoff summary: not applicable to a release request.
- Release report: `release-deployment-report.md`.
- Integration: `origin/personal` `b1339d12ed`.
- Terminal return: none; delivery is not completed.
- Why recorded: delivery baseline and blocker.
- Next recipient/action: Solution Designer, for the user's choice between a Codex waiver and waiting for quota.
- Remaining blockers, rollback concerns, untested scope: the Codex rows; see the report.

### DR-002: v1.5.22-beta.1 released

- Delivery round and trigger: second; the user waived the Codex rows of the release smoke check (words in the
  report).
- Prior authoritative result: `Blocked` (DR-001).
- Current authoritative result: tag `v1.5.22-beta.1` on `097c173c09`, four workflows succeeded (Desktop on its
  second attempt after a runner was not acquired), published files checked, notes published.
- Integration: `origin/personal` was still `b1339d12ed`, so the other pre-tag results stood.
- Verification: the release guide's checks, with the Codex rows waived.
- Terminal return to the Solution Designer: in the delivery message that follows these records.
- Next recipient/action: Solution Designer.
- Remaining blockers, rollback concerns, untested scope: none blocking; see "Not Tested" and "Rollback Criteria"
  in the report.
