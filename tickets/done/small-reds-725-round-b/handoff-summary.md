# Handoff Summary — small-reds-725-round-b (autobyteus-725, Round B)

## Summary Meta

- Ticket: `small-reds-725-round-b` (Project Task `autobyteus-725`, Round B). It carries autobyteus-722 (B1), 724 (B2) and 723 (B3). Round A is `tickets/done/small-reds-725/`. Round C (RC-12, the Team idle schedule) is a separate package the Solution Designer writes.
- Date: `2026-12-03`
- Classification: `task_size: Medium`, `architectural_risk: Low`.
- Route: direct (implementation IR-001 → API/E2E API-REV-001 `Pass` 92.8% → delivery DR-001). Architecture review, source review and test-code review: `Not Applicable`.
- Current Status: `Verified from evidence / finalized on personal; no release` (the commits are in `release-deployment-report.md`).
- Branch: `codex/small-reds-725-round-b`, base `origin/personal` @ `5838dae16b`; the base had not moved since the implementation's rebase, so delivery made no merge. Commits: `ec86f0a7e3` (Round B), `a8862bf7fc` (API/E2E).

## Delivery Summary

- **Test code and test support only: 24 files, no product source** (`git diff 5838dae16b HEAD` outside `tickets/` holds no `src`, `scripts/public` or product file).
- **B1 (722): same-cause readers.** Content leaves the agent and Team streams only as `SEGMENT_CONTENT_BATCH` (autobyteus-461 SR-087), and 16 server e2e files read the wire for `SEGMENT_CONTENT` without unpacking a batch. The Claude lifecycle suite (`claude-self-started-turn-lifecycle`, red 4/4 on the base) now samples each batch's items through `agentStreamFramesOf`, and the other 15 files got the same fix, with their full list in the implementation handoff. The Org reader of `agy-runtime-stop-recovery-live` also unpacks an `agent_presentation_batch`. No assertion changed.
- **B1g (695 FU-002), the Grok in-order case: not run.** Grok's free usage was exhausted (429 `subscription:free-usage-exhausted`); the AC allows it, and no one waited for quota.
- **B2a (724): macOS temp folders.** The default `TMPDIR` (`/var/folders/…`) is a symlink to `/private/var/…`, and the product compares real paths. 27 cases of `desktop-trust-provision.test.mjs` and 2 subtests of `test_desktop_release_clean_image_step.py` failed on macOS. Each now resolves its own temp folder when it creates it. Product scripts are unchanged: their real-path check is correct.
- **B2b (724): which of these tests a release runs.** Beta.8's pre-tag checks ran neither file. In CI the Node tests run on the two Linux jobs only, where the red cannot occur; **no pipeline and no pre-tag check runs the Python test** (FU-003).
- **B3a (723): the Gemini API suites.** `gemini-3.8-flash` is still offered (AI Studio lists it; Vertex Express accepts it and answers 404 for a made-up name), so the three native suites keep their constants.
- **B3b (723): one live AGY model for the web probes too.** The three web probes read `AGY_E2E_TOOL_MODEL`, preferred the retired `gemini-3.8-flash-low` and otherwise took the first model offered. A shared module `test-support/live-e2e/agy-live-model.mjs` (with a `.d.mts`) now holds the default (`gemini-4-hydrogen-medium`), the override (`AGY_E2E_MODEL` only), the catalog query and the preflight; the server helper re-exports it with an unchanged API, and the probes fail at the preflight when the model is not offered. The probes had also been red since autobyteus-623: they wrote `server-data/.env` before creating the folder and pre-migrated without `DATABASE_URL`. Both are fixed.
- **B2c (724, the Windows smoke step) left the round** (DEC-B3): the cause is product code in the public launcher, so it is FU-001.
- Docs: none changed (`docs-sync-report.md`); the `TMPDIR` wording is a proposal in `evidence/proposals/` (DEC-B1).

## Verification Summary

- Verified from evidence by delivery. No user check is needed: every critical criterion is directly proven. Delivery opened the logs, read the diffs of the reader changes and the removed lines, checked the B2b answer against the workflows, and ran its own checks on the committed tree (below).
- Key evidence (under `evidence/`):
  - AC-B1: `B1/IMP-B1-01` (the live Claude lifecycle suite `4 passed`: both CLIs, idle and loaded, load 36), `B1/IMP-B1-03` (all 16 changed files load: 16 files, 90 gated skips), `B1/IMP-B1-04` (the native background transport suite 9/9, scripted).
  - AC-B2a: `B2/IMP-B2a-*` and API/E2E's independent `api/API-01` (`84/84` node tests and `24` Python tests under the default `TMPDIR`; 27 and 2 red before), and delivery's own run on the committed tree.
  - AC-B2b: `B2/IMP-B2b-beta8-pretag-answer.md`, with `RELEASE.md` and the workflows: delivery confirmed the Node tests at `release-desktop.yml:420` and `:539` (the `ubuntu-22.04` and `ubuntu-24.04-arm` jobs) and no workflow match for the Python test.
  - AC-B3a: `B3/IMP-B3a-02`, `-03` (the AI Studio list with `gemini-3.8-flash`; Vertex `countTokens` ok for it and 404 for the control); only IDs and statuses are logged, never the key.
  - AC-B3b: `B3/IMP-B3b-01` (the helper's unit test 7/7), `IMP-B3b-02` (the probe's base red: ENOENT before the preflight), `IMP-B3b-03` (a probe run with the retired `gemini-3.8-flash-low` fails at the preflight, naming the offered models; no AGY turn ran).
- Delivery's own checks on the committed tree (`evidence/delivery/`): the server typecheck `965 in 296 files (baseline 965 in 296)` and the **web typecheck `85 in 35 files (baseline 85 in 35)`**, which API/E2E had not run; `guard:web-boundary`, `guard:localization-boundary` and `audit:localization-literals`, all pass; the release-script tests `84/84` and `24 OK` under the default `TMPDIR`; the shared module loads with its seven exports, default `gemini-4-hydrogen-medium`, and its preflight fails when the model is not offered.
- Final confidence 92.8% (API-REV-001), no category below 90%, under the 95% target because most B1 files ran only as loads and the web probes only to their preflight. Delivery accepts it: the changes are mechanical, no assertion was removed (the only deleted lines that look like assertions are the probes' old model-pick lines), and the shared unpacking keeps the old filter.
- Accepted unverified risks (`DEC-*`): none. AC-B2c is out of the round by decision (DEC-B3), not an accepted risk.

## Residual Risks For The User

- **Most of the 16 B1 files ran only as loads (90 gated skips).** They need live runtimes; only the lifecycle suite and the native transport ran for real. A later live run of any of them may show a red unrelated to the reader.
- **The three web probes were run only to their preflight.** Past it they need real AGY turns in 14- and 18-member Orgs on the host login, in the user's `agy` history.
- **The Grok in-order case was not run** (usage); 695's one reverse-order report is still unexplained.
- **The implementation's runs came before its rebase onto `5838dae16b`.** Delivery checked what the rebase brought in (work-journal and activity-inspector source, a fixture-CLI option, the base's own tests): none of Round B's files calls it, no incoming test imports the AGY helper, and the typechecks after the rebase are at baseline.
- **Two live suites are red on the base for reasons outside this round:** `skill-update-notice-live` (FU-002) and the Windows launcher defect (FU-001).
- **The vault's OpenAI key and GitHub token are expired** (a founder-only renewal); nothing in Round B needed them.

## Follow-ups

`follow-ups.md`: **FU-001** (urgent, product: the Windows launcher silently gives an access code for `127.0.0.1` when `Get-NetIPConfiguration` throws, and the same throw makes the Windows smoke step red), **FU-002** (urgent, a stale test: `skill-update-notice-live.e2e.test.ts` L200 and L341 expect the pre-autobyteus-320 notice wording; red on the base) and, from delivery, **FU-003** (the Python release-script test runs in no pipeline; not urgent). The Solution Designer sends them; the first two were not yet marked sent.

## Release

- No release. Not asked for, and RELEASE.md's default is no release; API/E2E recorded "release only on the founder's word". No `release-notes.md`: the change is test code, with no user-visible effect.
