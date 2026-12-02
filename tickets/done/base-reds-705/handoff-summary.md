# Handoff Summary — autobyteus-705 (base-reds-705)

## Summary Meta

- Ticket: `base-reds-705` (Project Task `autobyteus-705`, requested by `/project_task_manager`): the three whole-probe failures autobyteus-697 found and sent as urgent (DLP-006, SIR-002 and G5-001 of `delegated-launch-defaults-probe.mjs`). Each is traced to the commit that turned it red and decided: one **product defect** and two **probe defects**.
- Date: `2026-12-02`
- Classification: `task_size: Medium`, `architectural_risk: Low`; route: direct low-risk (no architecture, source or test-code review; the review documents are `N/A — not applicable`). API/E2E `API-REV-001` `Pass`, confidence 96 %. SR-002 (the product fix) was reported to the PM at once and accepted.
- Current Status: `Verified from evidence; the merge's rerun plan run; archived; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: `codex/base-reds-705` from `origin/personal` `f63dbee98d`. Commits: designs `b88368288d`, `b91cd59aaa` (SR-002), `f9109573e6`, `5e389e641f`; implementation `5f7b4203a9`; API/E2E's `75856940be` and `e4350c47b1`. `origin/personal` had moved to `f50a80e57e` (autobyteus-701 and the application SDK publishing, 51 files, none in common with the ticket's three); delivery merged it into a delivery branch (`7cb870756e`, clean) and ran the rerun plan on that committed tree in its own checkout.
- Delivery rounds: `DR-001` (`delivery-revision-record.md`).

## Delivery Summary

- **SIR-002, a product defect: removing a setting did not restore the user's `.env`** (`autobyteus-server-ts/src/config/environment-assignment-lines.ts`, the one shared writer behind `AppConfig`'s set and delete, its cleanup of retired location settings and the speech-model migration).
  - Adding a setting to a file with no final line ending and then removing it left the ending the add had introduced. The asymmetry dates from `33f632054c` (2026-08-09). It showed in the probe from autobyteus-623's `1b7be45124` (the server drops `DB_TYPE`/`DATABASE_URL` lines at start-up, so SIR-002's retired key became the file's unterminated last line): green at `5a59c9a09d`, red at `1b7be45124`.
  - SR-002: append and removal are now exact inverses. A file that ends with a line ending gets the new line with one; a file that does not gets an ending before the line and none after it, as before; removing an unterminated last line takes back the ending before it. Every other line and its ending stays as written. A red spec came first: 7 of 17 fail on the base helper, 17 of 17 pass.
- **DLP-006, a probe defect from autobyteus-461's own-run layout.** Green at `1e8b6e5d0a`, red from `d5d4fc7c81` (461's merge; there it stops earlier) and, with this cause, at `914eb36577` and on the base. Since 461 a delegated copy's tree is its own file where a member's `launchConfiguration` is required (since `a7bd0548d0`); the probe's "pre-change" stripping deleted it, so the restarted server reported each copy's file unreadable and Settings had no rows. The stripped member now carries its Team's launch, as an upgrade gives it. No assertion changed.
- **G5-001, a probe defect since the case was added** (`c0770ea7b0`; red at the first `personal` commit with it, `914eb36577`). It passes alone, and fails after any case that starts a Home Team run from the UI: the Team is then listed once per workspace, and the probe's `openTeamRun` expanded only the first row. It now expands every collapsed row.
- DLP-006 and G5-001 share no cause. The probe is green alone, in its failing order and whole (32 of 32).
- Docs synced (`docs-sync-report.md`): `autobyteus-server-ts/docs/PROJECT_OVERVIEW.md` ("Configuration Model") says what the `.env` writer guarantees; no project rule file changed (PM rule).

## Verification Summary

- Verified from evidence by delivery. Every acceptance criterion (AC-001 to AC-004) is proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 96 % (the 95 % default target met; no category below 90 %).
- What I opened or ran myself, and what it showed (`evidence/delivery/`, `DEL-L01` to `DEL-L04`):
  - **AC-002 and AC-004** (REQ-002): the spec passes 17 of 17 and fails 7 of 17 with the base helper put back (API/E2E). On a real built server, through the settings API (`updateServerSetting`, then `deleteServerSetting`), on four `.env` shapes (LF and CRLF, with and without a final ending, each with a comment, an `export` line, a quoted value and a blank line), the fix gives the original bytes back in all four (133, 134, 139 and 141 bytes) with every other line identical; a build with the base helper grows both no-final-ending shapes (133→134 and 139→141) and writes the new line without an ending on the files that had one (`API-002-env-roundtrip/fix.json` and `base-helper.json`, which I read). I read the helper and traced its edge cases by hand; the one reading to note is below.
  - **AC-001**: I read the probe diff: setup only, no assertion changed. I checked the commits in git and read the implementation's bisect: DLP-006 `Pass` at `1e8b6e5d0a`, `Fail` at `d5d4fc7c81` and `914eb36577` (rows `[]`, "missing required field(s): launchConfiguration"); G5-001 `Fail` at `914eb36577`; SIR-002 `Pass` at `5a59c9a09d`, `Fail` at `1b7be45124`. The three cases pass alone and in the failing pair, and the whole probe is `Summary: {"pass": 32, "fail": 0}`. I opened the G5-001 failure picture (the Home Team listed under Temp Workspace, expanded, and again under `workspace`, collapsed). The probe's whole run started after the last edit of every changed file and before the commit (file times against logs), so it ran on the final content.
  - **AC-003**: every run under `env -i` with test data, no Docker command; one heavy run at a time; API/E2E's start loads were 18 to 47, the implementer's narrow runs 15 to 171 (one SIR-002 attempt at 107 to 162 timed out at the backend's health wait and was rerun).
- **The merge's rerun plan** (TESTING.md "Rerun by impact", RELEASE.md's audit rule; the table is in `release-deployment-report.md`): both typechecks at their baselines (the server's moved from 969 to 967 with the base's own change), and the ticket's own unit spec with the helper's users' tests (9 files, 119 passed, 1 skipped). The whole probe was not rerun: the base touched neither it, its fixtures nor any server source, and its lockfile change is the application devkit's alone. Everything else stands with API/E2E's results: the whole server unit suite `9573 passed`, integration `550 passed`, and the whole E2E, whose failures are not this ticket's.
- **Pipelines my pushes triggered:** the push of `personal` triggered none; the push of the ticket branch started the `Application SDK Release` workflow's `verify` job (the merged base changed those packages), which passed (run `46984961652`; `publish` is tag-only and was skipped; `evidence/delivery/DEL-L05-application-sdk-verify-run.txt`).
- Not tested here: the Server Settings page itself (the check drove the settings API the page calls); the probe and the whole suites on the merged tree (the plan reaches neither); the other writers of user-owned files (FU-001).
- One reading the design accepted: a user's own last line, with no ending, removed through this helper also takes the previous line's ending with it, because the helper cannot tell it from a line the app appended. This is the append's inverse (SR-002).

## Residual Risks For The User

- A `.env` that already ends with a line ending now keeps one after a new setting is appended (before, the new line had none). A tool that compares the file byte for byte would see the difference; nothing the app reads changes.
- The sealed, released migration `peers-to-node-keys` (v1.5.15-beta.7) removes `ENABLE_REMOTE_COLLABORATION` with the pattern this ticket fixed: when that line was the file's last and had no ending, the ending before it stayed, so such a file now ends with a line ending it did not have. The PM accepted it as released; it stays, and `release-notes.md` says so.
- Reverting the finalization merge restores the old writer and the two probe defects; nothing stored changes.

## Follow-ups

`follow-ups.md`: **FU-001** (not urgent; open; the Solution Designer's to send): `mcps.json`'s writes rewrite the whole file and drop the user's other top-level keys, normalize every other server's entry and keep only the fields the app knows of an updated one; the sealed migration's effect, recorded as accepted. **FU-002** (urgent): `mcp-http-auth-agent-tool-call` and `mcp-runtime-tool-matrix` fail with `SECRET_VAULT_UNAVAILABLE` on the base `f63dbee98d` too (they passed on `9a77fba5bc`); marked **sent** to `/project_task_manager` (2026-12-02, at once) and placed in autobyteus-707, so it is not open for delivery. Delivery adds none. Also known and not this ticket's: `episodic-catalog` EC-06 (autobyteus-696's FU-003, urgent, with the PM).

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope) and `RELEASE.md` makes none the default. The fix is user-visible (the user's `.env`), so `release-notes.md` is written for the release that carries it, with the line the Solution Designer and the PM asked for about the released migration.
