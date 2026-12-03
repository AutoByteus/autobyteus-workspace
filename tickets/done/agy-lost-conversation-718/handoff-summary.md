# Handoff Summary — agy-lost-conversation-718 (autobyteus-718)

## Summary Meta

- Ticket: `agy-lost-conversation-718` (Project Task `autobyteus-718`, urgent FU-007 of autobyteus-706): a product defect.
- Date: `2026-12-03`
- Classification: `task_size: Small`, `architectural_risk: Low`.
- Route: direct (implementation IR-001 → API/E2E API-REV-001 `Pass` 95.3% → delivery DR-001). Architecture review, source review and test-code review: `Not Applicable`.
- Current Status: `Verified from evidence / finalized on personal after autobyteus-706 and the beta.8 release freeze; no release for this ticket` (the commits are in `release-deployment-report.md`). It is not in beta.8.
- Branch: `codex/agy-lost-conversation-718`, on 706's held branch (`156d677c8e`). Commits: `849850edb1` (red-first tests), `9402a94e93` (the fix), `a8deb3315d` (documents), `5985753ba0` (API/E2E), then delivery's base refreshes `4ada3c8a8c` (`origin/personal` @ `0aa999bdc2`) and `bd0bcdc674` (`76205fcfb3`, with 706 merged).

## Delivery Summary

- **The defect (product):** with the installed `agy` 1.5.22, restoring an Antigravity run whose CLI conversation is gone failed with the generic `AGY_STREAM_BEFORE_INIT`. The CLI now answers `--conversation <unknown id>` before `init` with a `result` ERROR naming it, then exits 1, so the lost-session renewal (autobyteus-599) never started. It has the older CLI's answer (a stderr warning and a new conversation) as before.
- **The fix (product source, three files):** the stream process turns a `result` that comes before `init` into `AgyStartupRefusedError` with the CLI's status and reason; the backend factory, which knows the restored ID, maps exactly `conversation "<restored id>" not found` to `SavedRuntimeSessionMissingError`, so the renewal runs. The 1.5.14 branch is kept (DEC-001: an external CLI's behavior; users and Docker nodes may run either). Any other pre-`init` event stays `AGY_STREAM_BEFORE_INIT`; a not-found for another ID stays a failure.
- **What a person sees:** before, the message was refused and the run turned `error` with a generic code; now the run continues in a fresh session behind the usual "earlier session was no longer available" note, for a single agent and a Team member.
- Docs: `agent_execution.md` and `antigravity_cli_runtime.md` (`docs-sync-report.md`). Release note: `release-notes.md`.
- **It resolves 706's accepted red:** `agy-restore-live`'s last step, red with `AGY_STREAM_BEFORE_INIT` under 706's DEC-009, is green with this fix.

## Verification Summary

- Verified from evidence by delivery. No user check is needed: every critical criterion is directly proven.
- Key evidence (under `evidence/`):
  - Red first (AC-001..005): `IMP-01` (the unit cases: the 1.5.22 refusal gave `AgyStartupRefusedError` where a missing session was expected, and the pre-`init` result gave `AGY_STREAM_BEFORE_INIT`) and `IMP-03` (scripted built server on the red-first build: LS-04 and LS-05 fail; LS-01..03 pass).
  - `API-01-unit.log`: `Tests 56 passed (56)` (stream process and factory).
  - `API-02-scripted-LS.log`: LS-01..05 all pass, `Tests 5 passed`; LS-04 and LS-05 are agy 1.5.22's refusal for a standalone run and a Team member, with the marker, the hand-over notice first and a restart resume; the fixture's `gone:<id>` copies the measured CLI answer.
  - `API-03-restore-live.log` (real `agy`): `Tests 1 passed`; the receipt records `SavedRuntimeSessionMissingError` for the unknown ID, caused by `AGY_STARTUP_REFUSED: conversation "…" not found`.
  - `API-04-LC-04.log` (real `agy`, built server): LC-04 passes: the conversation agy no longer has continues in a new conversation with the line and the notice.
  - Code: delivery read the product diff: only a pre-`init` `result` changes class, and only the exact reason for the restored ID becomes a missing session.
- Integrated state (`evidence/delivery/`): both typechecks at baseline on `4ada3c8a8c` (server 965 in 296 files, web 85 in 35 files, no production error). The only new base change is the beta.8 version field in `autobyteus-web/package.json`.
- Final confidence 95.3% (API-REV-001), above the 95% target; no category below 95%.
- Accepted unverified risks (`DEC-*`): none.

## Residual Risks For The User

- **A refusal reason is matched as text** (`conversation "<id>" not found`): if a later `agy` words it differently, the run fails with the CLI's own reason again and does not renew (it never renews wrongly).
- **The live runs added about three conversations to the user's `agy` history**; the user's agy folder was not touched.
- **Not rerun by API/E2E:** the typecheck, the 417 AGY unit tests and the drift probes (implementation's results, on unchanged code).
- **Not in beta.8.** The change ships with the next release the founder asks for.

## Follow-ups

`follow-ups.md`: FU-001 (an e2e-helper test timed out once under a parallel run; not urgent). The Solution Designer sends it.

## Release

- No release for this ticket. Not asked for, and RELEASE.md's default is no release; API/E2E recorded "release only on the founder's word". `release-notes.md` holds the user-facing note for whichever release includes the change.
