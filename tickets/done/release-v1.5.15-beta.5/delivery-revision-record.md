# Delivery Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | Solution Designer: `Release Requested`, beta v1.5.15-beta.5, on the Project Task Manager's Task autobyteus-686 and the founder's words of 2026-11-30 ~22:50 CET; gate met 2026-12-01 01:52 CET (replaces a Phase 1/Phase 2 request of 2026-11-30 that was withdrawn before any check ran) | N/A | Released: tag `v1.5.15-beta.5` on `f5fbce68d3`; all four workflows green on attempt 1; 27 of 27 assets, pre-release (Latest stays `v1.5.14`), iOS 1.5.15 (367) on TestFlight, Docker `:beta` moved and `:latest` unchanged, system level 2; the Extensions catalog check passed four times; the live smoke passed 13 of 13 with Claude, Codex and Grok run for real, so no waiver was involved; the one-time migration `20261130_message_sender_marks` recorded as released | `release-deployment-report.md`, `release-notes.md`, `follow-ups.md` |

## Revision Entries

### DR-001 — Release of beta v1.5.15-beta.5

- Delivery round and trigger: first and only delivery round of this release; a release request with no software change (`handoff-release.md`). The withdrawn earlier request (Phase 1, 2026-11-30 evening) produced only a reading record in `autobyteus-delivery-records/release-v1.5.15-beta.5-prep-20261130/`; nothing ran and nothing was pushed.
- Triggering upstream report, verification, or evidence: the request file; RELEASE.md's checks as the verification (no validated package, so docs sync, the handoff summary and Verify From Evidence do not apply). The merged tickets' own delivery records were not re-audited: each was finalized by its own delivery.
- Prior authoritative result: N/A. No `Blocked` was needed: nothing failed and nothing was waived.
- Current authoritative result: released and verified (see the report).
- Docs sync report: Not applicable (a release request). Delivery changed one long-lived document: `tickets/done/usage-limit-fallback-646/release-notes.md` (the Task's correction of the beta.4 statements), recorded in the report.
- Handoff summary: Not applicable (a release request)
- Release/publication/deployment report: `release-deployment-report.md`
- Integration and post-integration verification: the base `origin/personal` @ `8f293d0440` did not move from the start of delivery to the push (fetched at the start, before the smoke, before the cut and before the push); the ticket branch was current. The checks before tagging ran on that state (signing witness, Extensions catalog ×4, licensing, hygiene, secrets over 225 commits, system level, iOS icon and demo gates, a live smoke 13/13 under `env -i`).
- Verification (evidence judgement or user check) and finalization state: RELEASE.md's checks passed in full; no waiver. The founder's own checks after the release are listed in the report and the terminal message; they are not gates. The one-line notice to the Project Task Manager before the tag push was sent as the Task asked.
- Terminal return to the Solution Designer: `Sent` after the record commit, the founder's checkout update, the cleanup and the record copy.
- Terminal return message/reference: `send_message_to` the Solution Designer, Delivery Completed, 2026-12-01.
- Why this baseline or delivery revision was recorded: the release record.
- Next recipient/action: the Solution Designer verifies the package and returns the result to the Project Task Manager; the founder does his checks (desktop update and conversion of his stored runs, a real usage-limit switch).
- Remaining blockers, rollback concerns, or untested scope: none blocking. **Rollback concern:** the release carries an irreversible migration (see the report's Rollback Criteria). Untested: the packaged beta on the founder's machine and nodes; a real usage-limit switch. Finalization state, the founder's checkout, the cleanup and the record copy are recorded in the terminal message.
