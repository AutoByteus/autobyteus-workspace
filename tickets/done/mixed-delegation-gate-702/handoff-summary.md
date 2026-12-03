# Handoff Summary — mixed-delegation-gate-702 (autobyteus-702)

## Summary Meta

- Ticket: `mixed-delegation-gate-702` (Project Task `autobyteus-702`, urgent FU-001 of autobyteus-701, plus 701's FU-005): the live suite `mixed-task-delegation.e2e.test.ts` could never pass, and the document that described it presented it as a working proof.
- Date: `2026-12-03`
- Classification: `task_size: Medium`, `architectural_risk: Low`.
- Route: direct (implementation IR-001, IR-002 → API/E2E API-REV-001 Pass 94.2% → delivery DR-001). Architecture review, source review and test-code review: `Not Applicable`. One revision, SR-002 (DEC-007), changed how UC-002's ability to fail is shown.
- Current Status: `Verified from evidence / finalized on personal; no release` (the commits are in `release-deployment-report.md`).
- Branch: `codex/mixed-delegation-gate-702`, base `origin/personal` @ `f50a80e57e`. Delivery merged `origin/personal` @ `b8dc529f70` (29 commits) as `7b405d5227`, a clean merge with no file changed by both sides. The ticket's commits: `c85c60874a` (the code), `c4c51a81fb` and `221d91f2ed` (implementation documents, IR-001 and IR-002), `40c8ae6bef` (API/E2E).

## Delivery Summary

- **The defect (test code, not the product):** the old suite's Team coordinator delegated to `/${runtime}_worker`, a member of its own Team, which the collaboration contract refuses (CM-1), and it waited for `TASK_EXECUTION_STARTED`, which no server code emits since autobyteus-461. Beyond those two defects it asserted behavior the Collaboration Model replaced (Team-root `taskExecutions` and task-record files, the root-stop cascade, `TEAM_COMMUNICATION_MESSAGE` reply detection, an LM Studio runtime).
- **The change:**
  - `mixed-task-delegation.e2e.test.ts` (rewritten, 154 lines) and a new `mixed-task-delegation-approval-and-team.e2e.test.ts` (225 lines) prove, live, per runtime: the copy replies; it is idle-shut-down one grace period (60 s) after it is quiet; an unrelated run's message by its run ID is refused (`TARGET_AGENT_RUN_NOT_ACTIVE`) and wakes nothing; the delegator's message by run ID wakes it with its conversation; stopping the delegator changes nothing it delegated to, and the restored delegator wakes the copy; a copy waiting for tool approval is not shut down; on Claude also, a delegated Team copy idles out as a whole, wakes through its coordinator, and a grandchild wakes its shut-down delegator.
  - A new helper `tests/e2e/helpers/mixed-delegation-live.ts` (per-runtime gates and launches); the shared `delegated-copy-live-gate.ts` (701's helper) gained Team copies, manual approval, run streams and a delegator made by `startStandaloneAgent`; `typecheck-baseline.json` loses the old suite's entry.
  - `codex_integration.md`'s Validation Notes now describe the new suites (701's FU-005).
  - **No product source changed** (`git diff f50a80e57e c85c60874a -- autobyteus-server-ts/src` is empty).
- **Verdict per runtime (REQ-008): the delegated-copy path works today on Claude, Codex and AutoByteus (DeepSeek `deepseek-v4-flash`).** LM Studio was not run: a run loads `qwen3.6-35b-a3b` into the user's LM Studio, which needs the owner's OK to load it just-in-time and unload it after (DEC-002).
- Docs: `codex_integration.md` updated (`docs-sync-report.md`); one discrepancy found, recorded as FU-002.

## Verification Summary

- Verified from evidence by delivery. No user check is needed: every critical criterion is directly proven. UC-002's ability to fail is accepted under DEC-007 (below).
- Key evidence (under `evidence/`; receipts in the `-receipts/` folders):
  - AC-002..AC-004, AC-008: Claude `API-02-file1-claude.log` (`Tests 2 passed | 4 skipped (6)`): UC-001 offline 60 500 ms after quiet, the unrelated run refused with `TARGET_AGENT_RUN_NOT_ACTIVE`, `wokenByUnrelated: []`, `RECALLED RECALL_CLAUDE_f67cfa24`; UC-004 `changedByStop: []`, offline 60 502 ms, woken. AutoByteus `API-04a-file1-autobyteus.log`: the same on `deepseek-v4-flash` (60 017 and 60 016 ms). Codex (reused, on the committed code): `IMP-07`, offline 60 051 and 60 050 ms, `copyRuntimeKind` `codex_app_server`, model `gpt-6.1-terra`.
  - AC-005: `API-03-file2-claude.log` UC-002: `Write` held 75 139 ms with no status change, reply 983 ms after approval; `API-04b` (AutoByteus): `search_tools` held 75 078 ms; `IMP-10` (Codex): `send_message_to` held 75 030 ms; each with `copyLaunchAutoExecuteTools: false`.
  - AC-006, AC-007: `API-03` UC-003: the first Team shutdown 61 037 ms after quiet with its members 499 ms apart, the second 60 499 ms and 0 apart; the coordinator woke and `RECALLED RECALL_TEAM_b82fa564`; the grandchild's message reached the coordinator's conversation after 5 075 ms.
  - AC-010: the mutation reds `IMP-14` (M-A, the idle shutdown), `IMP-15` (M-B, the refusal: the unrelated send succeeded and woke the copy), `IMP-19` (M-D, the Team shutdown), `IMP-20` (M-E, the stop: `changedByStop: ["offline@6"]`); each diff is in `evidence/`, each was reverted, and no product source is in the ticket's diff.
  - 701's gates: `API-01` reran 701's Claude gate on the changed helper: green (report at 90.5 s, offline 60.6 s after quiet).
- Integrated state (`evidence/delivery/`): both typechecks at baseline (server 965 in 296 files, web 85 in 35 files, no production error), the incoming database-rule unit tests (60 passed), and all four live files (the two suites and 701's two gates) loading and skipped on the merged state. The rerun plan and the reason the live results stand are in `release-deployment-report.md`.
- Final confidence 94.2% (API-REV-001), no category below 90%; just under the 95% target because Codex and the mutation reds are reused. Delivery checked the reuse: `IMP-07` and `IMP-10` are recorded as `= c85c60874a` for the files and paths they exercise, and the code is unchanged since.
- **Accepted unverified risk, `DEC-007`:** UC-002 (a copy waiting for approval is not shut down) has no mutation red, because the rule is held by three owners of different concerns and one mutation stays green. The decision covers exactly that: UC-002 is red on the base (the old suite could not run it), and its failure signal is the copy's `offline` status on `/ws/run-status`, the same read the M-A, M-D and M-E reds used.

## Residual Risks For The User

- **Model compliance:** the cases depend on models making the exact calls asked (`send_message_to` with exact JSON); a failure names the last frames and the copy's timeline.
- **Codex and the mutation reds rest on one implementation run each**, not repeated by API/E2E (a Codex rerun spends the user's ChatGPT quota through the host login).
- **701's AGY gate was not rerun after the helper changed.** API/E2E judged that it needs none, and delivery checked this against the code: its helper calls (`startDelegatedCopy`, `copyStatuses`, `copyTasks`, `readTaskView`) were exercised by the Claude gate (`API-01`) and the new suites; `sendToCopy` now calls `copy.send`, the same function as `delegator.send`, which every green run used; `copyFrames` is `copy.frames`, the array that `send` indexes, and `copyTextFrom` is unchanged. The pair `sendToCopy` + `copyTextFrom` itself ran in no green run after the change.
- **LM Studio is not covered** (DEC-002).
- **The suites start at a 1-minute load of 40 (autobyteus-701 DEC-005)**, above TESTING.md's 20; the headers' wording is FU-002.

## Follow-ups

`follow-ups.md`: FU-001 (under manual approval, Claude allows a run's own Agent Tools without asking while Codex and AutoByteus ask; not urgent) and, from delivery, FU-002 (the new headers carry 701's FU-004 start-load wording). 701's FU-005 (`codex_integration.md`) is resolved by this ticket. The Solution Designer sends them.

## Release

- No release. Not asked for, and RELEASE.md's default is no release; API/E2E recorded "release only on the founder's word". No `release-notes.md`: the change is test code and a document, with no user-visible effect.
