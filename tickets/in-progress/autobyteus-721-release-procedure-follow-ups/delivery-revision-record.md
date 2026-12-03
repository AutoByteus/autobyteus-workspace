# Delivery Revision Record — autobyteus-721

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | Code reviewer: test-code review `Pass` (CRR-002) after API/E2E round 1 (API-REV-001, 96%); the PM's ruling of 2026-12-03 on what may merge before the founder's yes | N/A | Round 1 delivered: the gate, its tests, the two workflows, TESTING.md's trigger-text row and Case 38 merged to `personal`; AC-008 proven on `personal`; RELEASE.md and TESTING.md's new signing row held for round 2 | `docs-sync-report.md`, `handoff-summary.md`, `release-deployment-report.md` |

## Revision Entries

### DR-001 — Round 1: the signing gate, the two manual Windows checks (RELEASE.md and one TESTING.md row held)

- Delivery round and trigger: first delivery round. The ticket is split by decision: the PM ruled (2026-12-03, through the Solution Designer) that RELEASE.md (`2280db8890`) and TESTING.md's new "Choosing the path" row (`8fdbab7fcc`) wait for the founder's yes (he had not answered); TESTING.md's trigger-text row (`394f4eaf76`) may merge now.
- Triggering upstream report, verification, or evidence: CRR-001 (source) and CRR-002 (test code), both `Pass`; API/E2E `Pass` 96% (`api-e2e-execution-coverage-report.md`, `evidence/api-e2e/`).
- Prior authoritative result: N/A.
- Current authoritative result: see the release/deployment report.
- Docs sync report: `docs-sync-report.md` (no new edits; TESTING.md row and Case 38 delivered; RELEASE.md needs follow-up, held).
- Handoff summary: `handoff-summary.md`.
- Release/publication/deployment report: `release-deployment-report.md` (no release).
- Integration and post-integration verification: base `251999bb7f` → `8e1609ec00` (47 commits, 71 files, all in `autobyteus-server-ts`, none in the ticket's paths) → `c7810e742c` (autobyteus-45, merged during delivery: 7 files, none in the ticket's paths). The five round-one commits were cherry-picked onto `origin/personal` in a separate delivery worktree (clean) and merged `--no-ff` into `finalize/autobyteus-721-round-1` from `c7810e742c` (clean). Rerun plan for both moves, in the report.
- Verification (evidence judgement or user check) and finalization state: evidence judged sufficient for AC-001…006, 010; AC-008 proven by delivery after the merge (report). No user check. No `DEC-*` accepted risk.
- Terminal return to the Solution Designer: `Delivery Completed` for round 1 (the ticket is not closed: round 2 follows). See the result message.
- Terminal return message/reference: the message to the Solution Designer with this report's path; head `59294f2dde` plus the record commit.
- Why this baseline or delivery revision was recorded: round 1 of a two-round delivery.
- Next recipient/action: the Solution Designer verifies and passes the founder's yes for round 2 through the PM; delivery then cherry-picks `2280db8890` and `8fdbab7fcc` onto the new base, reruns what the base reached, merges, archives the ticket to `tickets/done/`, and cleans up the ticket worktree and branch.
- Remaining blockers, rollback concerns, or untested scope:
  - round 2 waits for the founder's yes;
  - the ticket worktree and its branch must stay until round 2 (the held commits exist only there);
  - FU-721-01 and FU-721-02, urgent: base reds (macOS default `TMPDIR`); FU-721-03, not urgent: a Windows runner flake in the Docker launcher smoke;
  - the gate's refusal on a real tag is proven on a scratch commit and by tests only, since no tag was made;
  - rollback: revert the merge commit; the previous gate then returns (it passes on the old witness).
