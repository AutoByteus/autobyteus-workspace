# Delivery Revision Record — application-configuration-follow-ups (autobyteus-39)

The latest `docs-sync-report.md`, `handoff-summary.md` and `release-deployment-report.md` are authoritative for the current delivery result. This record keeps one entry per delivery round.

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | The code reviewer's `CRR-003` Pass (`api-e2e-test-review-report.md`) after `API-REV-001` Pass (95 %), Round A (REQ-001…REQ-007, AC-001…AC-008), `Medium` / `High`, reviewed route | N/A | **Delivered** (Round A): base of 150 commits merged (two conflicts and a scenario-ID collision resolved), checks rerun on the merged state, evidence opened, docs synced, finalized on `origin/personal` as `14776d702b`, no release. The ticket stays in `tickets/in-progress/` for Rounds B and C. The user's checkout was not updated (stale `.git/index.lock`) | `docs-sync-report.md`, `handoff-summary.md`, `release-deployment-report.md`, `release-notes.md`, `follow-ups.md` (FU-004, FU-005), `TESTING.md`, `docs/isolated-app-instances.md`, `.gitleaks.toml` |

## Revision Entries

### DR-001 — Round A: delivered

- Delivery round and trigger: first delivery round, for Round A. The code reviewer's handoff after `CRR-003` Pass (branch `codex/application-configuration-follow-ups` at `4b037fb427`: product code `cd18cbb897`, `ec280a20fb`, `8bc8a19c1f` with `CRR-002` Pass after `CRR-001` Fail; API/E2E `5246d7c53a`, `API-REV-001` Pass, 95 %). `task_size` `Medium`, `architectural_risk` `High`, route `Reviewed`: the architecture review (`ARCH-REV-001` Pass), the source review and the test-code review all ran.
- Triggering upstream report, verification, or evidence: `api-e2e-execution-coverage-report.md` (`API-REV-001`; cases `API-01`…`API-26`; confidence 95 %), `api-e2e-test-review-report.md` (`CRR-003`), `code-review-report.md` (`CRR-002`), the evidence folder. No evidence decision accepted an unverified risk.
- Prior authoritative result: N/A
- Current authoritative result: `Delivered` (Round A).
- Docs sync report: `Updated` (`docs-sync-report.md`)
- Handoff summary: `Updated`
- Release/publication/deployment report: `Updated`: no release; finalization record
- Integration and post-integration verification: `origin/personal` had moved from `a337db18e7` to `ccf47662c3` (150 commits, among them autobyteus-661's private network and a version bump to `1.5.15-beta.7`). Merged into the ticket branch as `84e2ff83e2`: two textual conflicts (`build-studio-server.ts`, `node_access_model.md`) and one semantic collision (the base took scenario IDs NAS-47…NAS-55, the ticket had used NAS-47…NAS-50), resolved by keeping the base's IDs and renumbering the ticket's four page scenarios to NAS-56…NAS-59. Then: frozen-lockfile install, both typechecks at their baselines, the server rebuilt, 171 unit/node-access/private-network/architecture tests, 21 built-server E2E tests for the page paths and configuration, web guards and `codegen:check`, 54 Electron specs, the browser isolation probe, and (after the push, on the identical tree) 39 node-access and request-origin E2E tests of which the 2 container-limited ones fail as on the base. One web spec fails only on stale, git-ignored build output of API/E2E's desktop build (FU-005). Full table in `release-deployment-report.md`.
- Verification (evidence judgement or user check) and finalization state: evidence judged `Sufficient` by delivery from the evidence files themselves: every critical criterion (AC-001, AC-002, AC-003, AC-004, AC-005, AC-007) is directly proven, in a real Electron as an unprivileged user as well as on the built server and in headless Chromium, with two mutation controls that make the suite fail; AC-006's literal command fails on the base too (FU-002), REQ-006 is proven. Nothing needs the user's check. Finalized: ticket branch pushed (`6e0b74f815`), `--no-ff` merge `14776d702b` pushed to `origin/personal`, record commit follows (ids in `release-deployment-report.md`).
- Deviations from the usual delivery steps, and why:
  - **The ticket is not archived to `tickets/done/`.** Round B (REQ-008) is approved and staged and Round C (REQ-009…REQ-011) waits on Ryan's decisions; the folder stays in `tickets/in-progress/` on `personal` with Round A's documents, as `followups-685` does. The last round archives it.
  - **The ticket worktree and local branch are kept** for the next round. Only the local `finalize/` branch is removed.
  - **The user's checkout was not updated.** Git refused `--ff-only` because of a 0-byte `.git/index.lock` from 2026-11-21 that no process holds. The skill says to leave the checkout untouched when git refuses; delivery did not remove the file.
  - **A `.gitleaks.toml` entry was added** for a confirmed false positive (the RFC 6455 sample nonce in API/E2E's probe), as the guide prescribes; its narrowness was checked.
  - **Delivery edited three documents the ticket's roles own** in the course of docs sync (`TESTING.md`, `docs/isolated-app-instances.md`, `application-bundle-iframe-contract.md`) and renumbered four scenario labels in one test file; each is a documentation or label change recorded in `docs-sync-report.md`.
- Terminal return to the Solution Designer: `Sent`, after the record commit's push and the cleanup.
- Terminal return message/reference: `send_message_to` `/solution_designer`, `Delivery Completed` (`DR-001`)
- Why this baseline or delivery revision was recorded: the first of up to three delivery rounds of this ticket; five follow-ups for the Solution Designer (`follow-ups.md`: FU-001…FU-003 from API/E2E, FU-004 and FU-005 from delivery).
- Next recipient/action: `/solution_designer` (`Delivery Completed` for Round A, by `get_handoff_rules`).
- Remaining blockers, rollback concerns, or untested scope: none blocking. Rollback: revert the finalization merge (`git revert -m 1 14776d702b…`), which reopens the urgent security finding; prefer a fix-forward. Untested: macOS and Windows desktops (Linux arm64 Electron only); a real model's answers; the real-Electron run was not repeated on the merged state because the base changed nothing it exercises (stated in the report); the whole `test:integration` and whole server E2E suites were not rerun on the merged state (the guide has delivery audit rather than redo).
