# Handoff Summary — runtime-switch-delegated-restore (autobyteus-workspace-11)

## Summary Meta

- Ticket: `runtime-switch-delegated-restore` (Project Task `autobyteus-workspace-11`, requested by `/project_task_manager`).
- Date: `2026-12-03`
- Classification: `task_size: Medium`, `architectural_risk: Low`.
- Route: direct (Solution Designer SR-002 → implementation IR-001 → API/E2E API-REV-001 `Pass` 97.5 % → delivery DR-001). Architecture review, source review and test-code review: `Not Applicable`. Delivery does not reclassify.
- Current Status: ``Verified from evidence and finalized on personal as merge 4a1cb5ff66; no release`` (the commits are in `release-deployment-report.md`).
- Branch: `codex/runtime-switch-delegated-restore`, base `origin/personal` @ `4a8c53c0f4`. The base had moved by 16 commits (autobyteus-710 and autobyteus-725), so delivery merged it (`446166a202`, clean, no overlap outside `tickets/`) and reran the checks that reach the meeting point.

## Delivery Summary

- **The problem.** The user typed "Continue" on a stopped delegated `/data_engineer` run and got "The delegated Agent at '/data_engineer' cannot be restored: it has no saved conversation to continue. Start a new delegation for this work." The run's runtime had been switched from Codex to Claude, and the switch looked like the cause.
- **The cause (not the switch).** Nothing was lost in the switch. Both runs' Codex sessions failed their first turn with `usage_limit_exceeded` and never replied, so the only thing a run held was its work packet (the Task). Since autobyteus-677 (2026-11-30) that packet is stored as a `system_task_notification` from `system.task_delegation`, and two readers had not followed: the restore guard counted only `user` and `assistant` records (so every delegated run that stopped before its first reply was refused, switched or not: 9 of 241 local runs), and the Work Journal wrote the packet as `Notice:` (not work), so a runtime hand-over named no file to read for the Task.
- **The fix (production code, 4 files, 21 lines added and 6 removed, comments included):**
  - the guard (`agent-conversation-activity-inspector.ts`) counts a `system_task_notification` from `TASK_DELEGATION_NOTICE_SENDER_ID` as saved conversation; other notices still do not;
  - the journal (`non-tool-record-lines.ts`) writes the packet as `New task:`, the reader (`journal-entry-reader.ts`) maps it to a request, and `WORK_JOURNAL_RENDERER_REVISION` goes 5 → 6 (the existing revision mechanism rebuilds changed journals in the background; no migration).
  - the refusal text, the UI, the planner and the lifecycle service are unchanged: they receive the right input now.
- **Tests added:** 5 unit files and the built-server E2E case RS-10 with a scripted CLI that fails its first turn (`agy-failure-cli.mjs`, `AGY_FAKE_NO_REPLY_FIRST_TURN_MARKER`).
- **Docs:** `agent_memory.md`, `agent_work_journal.md`, `GLOSSARY.md` (implementation), `docs/design-cases.md` Case 35 (Solution Designer); delivery added one sentence in `agent_orgs.md` and a `TESTING.md` correction (the whole-suite E2E command runs under `env -i`). See `docs-sync-report.md`.
- **The user's two real runs** (`data_engineer_c79da3…`, `data_engineer_a490c7…`): no repair was written or needed (DEC-005). They continue on the next "Continue".

## Verification Summary

- Verified from evidence by delivery. No user check is needed: every critical criterion (AC-001…AC-007) is directly proven, no criterion is accepted as unverified risk, and there is no `DEC-*` with untested scope.
- Evidence delivery opened: `IMP-06` (RS-01…RS-10 `10 passed`, RS-10 named in its AC-003/005/007 line), `IMP-07` (the five changed unit files `73 passed`), both `API-08` logs (the real runs: `Tests 1 passed`, mtime unchanged), `API-09` (whole server E2E suite `140 passed | 187 skipped` files, `646 passed | 892 skipped` tests; attempt 1's three failures were API/E2E's missing `env -i`, shown by the isolated rerun `3 passed`), the head of `API-10`; and the diffs of the four production files and of RS-10's assertions (real `delegate_task`, a real process restart, the real hand-over text naming `work_journal_000001.md`, the journal file reading `New task:` and not `Notice:`).
- **Integrated-state rerun by delivery** on `446166a202` (`evidence/DEL-01…DEL-07`): server typecheck PASS (production errors 0; test-file errors 965 = baseline), web typecheck PASS (85 = baseline); the five changed unit files plus five incoming files that touch the journal or system notices: `10 files, 123 tests passed`; whole folders `tests/agent-work-journal`, `tests/unit/agent-memory`, `tests/unit/agent-collaboration`: `113 files, 1064 tests passed`; fresh server build; built-server E2E RS-01…RS-10 on that build: `10 passed` (a first attempt without the fixture-CLI gate **skipped** all ten and is not evidence; the rerun with the file header's command ran them); and **AC-007 on the merged base** with the real runs: both `present`, not refused, `sha256` and `mtime` of the real run files identical before and after.
- Final confidence 97.5 % (API-REV-001), no category below 97 %, over the 95 % target.
- Accepted unverified risks (`DEC-*`): none.

## Residual Risks For The User

- **No real provider was called.** A real Codex or Claude usage-limit failure was not reproduced: the scripted CLI fails the first turn the way the user's run did. The design treats a need for a real provider as an escalation trigger (it did not fire). The user's own next "Continue" on the two real runs is the first real use; if it still refuses, send the run id.
- **The first memory-search catch-up after the update rewrites every journal** (renderer revision 6). It is the documented mechanism, one background pass, no migration (R-1); it was not re-measured.
- **RS-10 covers one switch hop** (external runtime → native). A switch back is not covered by this ticket's case; REQ-003 does not need it.

## Follow-ups

`follow-ups.md`: FU-001 (a red test on the base) was fixed on the base by autobyteus-725 Round A; delivery's rerun shows it green, so it needs no sending. FU-002 (new, from delivery): `RELEASE.md` names a main-checkout path that no longer exists (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`); not urgent. The Solution Designer sends follow-ups.

## Release

- No release. The user did not ask for one, and `RELEASE.md`'s default is "No release. Finalize only. The change ships with the next release." Available: a beta or stable from `personal`. `release-notes.md` is written for the next stable release's notes.
