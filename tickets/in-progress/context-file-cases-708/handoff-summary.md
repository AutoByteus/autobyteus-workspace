# Handoff Summary — autobyteus-708 (context-file-cases-708), Round 1

## Summary Meta

- Ticket: `context-file-cases-708` (Project Task `autobyteus-708`, requested by `/project_task_manager`): the two context-file cases of the gated E2E (`RUN_CONTEXT_FILE_PROCESS_E2E=1`) that autobyteus-707 found red on the base, and FU-707-03. This summary covers **Round 1**. The ticket **splits** (SR-002): case 2 is a product data defect, which Round 2 fixes (Large / High, architecture review, the founder decides at merge time). The ticket stays in `tickets/in-progress/` until Round 2's delivery.
- Date: `2026-12-03`
- Classification (Round 1): `task_size: Small–Medium`, `architectural_risk: Low`; route: direct low-risk (no architecture, source or test-code review; the review documents of Round 1 are `N/A — not applicable`). API/E2E `API-REV-001` `Pass` (95 %), with AC-001 `Next Round`.
- Current Status: `Round 1 verified from evidence; finalized on personal; no release; ticket not archived (Round 2 remains)` (the finalization record is in `release-deployment-report.md`).
- Branch: Round 1 is four commits of `codex/context-file-cases-708`: `763d618fad` (SR-001), `ce66b5f5f3` (SR-002), `91019ace0d` (IR-001) and API/E2E's `d911dfdaf0`, applied to a delivery branch cut from `origin/personal` `b8dc529f70` (unmoved) as `2602a6c26b`, `b69a848afb`, `b1af849640`, `d92e73f865`. Left on the ticket branch for Round 2: the proposal `b4d2c6bb68`, `51b294c049` (SR-003), `b416176c4f` (SR-004), `e56d372ecc` (SR-005, landed while delivery was assembling) and the architecture reviewer's two untracked documents.
- Delivery rounds: `DR-001` (Round 1; `delivery-revision-record.md`).

## Delivery Summary

- **Case 1** (`converts a copied retained duplicate-address package before admission and preserves bytes, history and inert released residue across restart`): repaired, with every conversion and serving assertion kept. Who was right: the product, twice. It turned red at autobyteus-469's merge `1ee1ea61cf` (2026-11-11): since 469 a Team's tree holds only open Tasks' runs, so the Team route no longer serves a retained task's files. Autobyteus-461's merge `d5d4fc7c81` (2026-11-17, migration `20261111_delegated_runs_own_runs_v1`) then took `taskExecutions` out of Team trees, which the case's setup pushed to. The case now stages the stopped copy as a release before those migrations, waits for the restart's "Running runs after the restart:" line (the copy's run was running when its original stopped, so the start brings it back and writes one `system_instruction` row), compares the original trace rows exactly and allows exactly that one row after them, and serves the retained task from its own run's route.
- **Case 2** (`resumes an eligible interrupted old/current corpus without a journal or overwriting later current writes`): **left red, unmarked, as a documented product defect** (decided by the Solution Designer, SR-002). On the base the injected crash never fired, because migration `20260926_team_context_file_execution_locators_v1` skips the Team package the current server writes ("rootTeam is missing required field(s): taskExecutions"). With the case staged in the released shape the crash fires and the resume half shows the defect: an upgrade interrupted during `20260926` and restarted within its lease runs the later `20261111` first, which reshapes the Team tree; `20260926`'s resume then skips the package, so the trace files it had not reached keep old `/members/%2Fworker/` locators and their attached files are unreachable (bytes kept). It was green at `1e8b6e5d0a` (2026-11-15) and is red since 461's merge. Reported urgent at once; it is Round 2.
- **FU-707-03:** the token-usage E2E's `.env` no longer carries `DB_TYPE` or `DATABASE_URL`; 3 of 3 pass.
- **Delivery's one edit to the ticket's evidence:** seven implementation logs were named after full test titles and their paths exceeded RELEASE.md's 200-character limit (the longest was 234), so the artifact-hygiene check failed. Delivery shortened the file names (`evidence/delivery/evidence-renames.txt`); the contents are as written.
- Docs synced (`docs-sync-report.md`): none for Round 1; the pipeline doc states the intended rule that Round 2 makes true again, and Round 2 updates it.

## Verification Summary

- Verified from evidence by delivery. Round 1's acceptance criteria are proven (AC-002 to AC-005); AC-001 is `Next Round` and is Round 2's, which API/E2E, the Solution Designer's split and this summary record. Nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 95 % for Round 1 (the 95 % default target met; no category below 90 %).
- What I opened or ran myself, and what it showed (`evidence/delivery/DEL-N01-audit.txt`):
  - **AC-002** (case 1): API/E2E's gated run on the validated code, in its own checkout, built server, `env -i`: `Tests 1 failed | 5 passed (6)`, with case 1 and the four others passing. I read the whole code diff against that claim: every conversion and serving assertion is kept; the changes are the staging, the wait, the one allowed extra row and the own-run route (which exists in `api/rest/context-files.ts`).
  - **AC-001's state** (case 2): the failure is the accepted defect, not something else: the expected route `/agent-runs/<worker>/context-files/…` against the received `/members/%2Fworker/context-files/…`, after the case's own `rejects.toThrow("SIGKILL")` passed (so the injected crash fired). The defect's records and traces are in `IMP-04` (`20260926` `SUCCEEDED_WITH_WARNINGS`, 2 attempts, "migrated 0; skipped 1"; `20261111` `SUCCEEDED`; `raw_traces_000001.jsonl` still `/members/%2Fworker/…`).
  - **AC-003**: the token-usage E2E `Tests 3 passed (3)`; its `.env` holds only `AUTOBYTEUS_SERVER_HOST` and `APP_ENV`.
  - **AC-004**: the bisect logs: case 1 `Pass` at `ec2380485c` and `bff4faa6f6`, `Fail` at `827f1e68dc` and `1ee1ea61cf`; case 2 `Pass` at `1e8b6e5d0a` and `Fail` on the base; each case's decision is said plainly above.
  - **AC-005**: `env -i`, test data only, no Docker; API/E2E's narrow runs started at loads of 39 to 50, one heavy run at a time; the implementer's at 25 to 72.
  - The server typecheck at baseline (`967 in 297`) and the web guards pass (API/E2E).
- Delivery's own checks that run code: none. The base did not move and the delivery tree's code is identical to the validated commit's, so the plan is `Not needed — already current`.
- Not tested here: case 2 green (Round 2); the gated file's other process test, `context-file-startup-recovery`, which Round 1 does not touch; the whole server suites (no product source changed).

## Residual Risks For The User

- **The product defect case 2 documents stays on `personal` until Round 2 is delivered.** It affects an install that upgrades from a release before 2026-09-26 and is interrupted during that one migration and restarted within its 15-minute lease; its attached files are then unreachable (bytes kept). Round 1 does not change the product.
- **With the gate on, the gated file is red on `personal`** (`1 failed | 5 passed`): case 2, deliberately. The gate is opt-in (`RUN_CONTEXT_FILE_PROCESS_E2E=1`) and no workflow or script sets it, so no default run shows it.
- Reverting the finalization merge restores both cases' old text (red at their own drift) and the token-usage `.env` lines.

## Follow-ups

**FU-001** (new, from delivery; not urgent; open; the Solution Designer's to send): the gated test names each kept server log after the case's full title, which made 7 of Round 1's evidence paths longer than 200 characters (delivery shortened them); Round 2's evidence needs short names. The product defect case 2 documents is Round 2 itself, reported urgent at once by the implementation; FU-707-01 and FU-707-03 (autobyteus-707's, `source-707-follow-ups.md`) are answered by Round 1 (case 1) and Round 2 (case 2).

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope) and `RELEASE.md` makes none the default. Test code only: no `release-notes.md`.
