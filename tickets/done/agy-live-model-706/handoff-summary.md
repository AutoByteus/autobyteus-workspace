# Handoff Summary — agy-live-model-706 (autobyteus-706)

## Summary Meta

- Ticket: `agy-live-model-706` (Project Task `autobyteus-706`, urgent FU-002 of autobyteus-701). It carries autobyteus-716 and autobyteus-717 (the PM's plan, DEC-007/DEC-008): they close when 706 merges.
- Date: `2026-12-03`
- Classification: `task_size: Medium`, `architectural_risk: Low`.
- Route: direct (implementation IR-001 → API/E2E API-REV-001 `Fail` 85.3% (F-01) → code reviewer failure-origin CRR-001 (`Local Fix` CR-001) → implementation IR-002 (with 716, 717 and SR-006/DEC-009) → API/E2E API-REV-002 `Pass` 94.3% → delivery DR-001). Architecture review, source review and test-code review: `Not Applicable`. (The failure-origin report says the changed test code then gets a post-API/E2E test review; the direct low-risk route has none, and API/E2E's handoff rules sent the Pass to delivery. Delivery follows the classification and does not reclassify.)
- Current Status: `Verified from evidence / finalized on personal after the beta.8 release freeze; no release for this ticket` (the commits are in `release-deployment-report.md`). It is not in beta.8.
- Branch: `codex/agy-live-model-706`, base `origin/personal` @ `ca6f2adb64`; the base had not moved, so delivery made no merge. Code commits: `8323e56037` (the shared model, preflight and launch check), `d6cfc028fa` (the four `AGY_LIVE=1` unit tests), `541993d75e` and `f3300473c8` (716), `c2e01a1a5b`, `a683b7be84` and `5d93e52c86` (717), `8f14c009f1` (the mark on `agy-restore-live`'s last step). Documents: `39a8854b53`, `e2737aa206`, `e1233274a7`, `42d497188f`, `3d547f2253`.

## Delivery Summary

- **The defect (test code, not the product):** Antigravity retired Gemini 3.8 Flash on 2026-11-30; the installed `agy` 1.5.22 no longer offers `gemini-3.8-flash-*`. Live AGY suites that named it were refused (`AGY_MODEL_UNAVAILABLE`), pickers silently took another model, and a delegated copy fell back to the delegator's runtime, so a green live AGY suite could be a pass on another runtime.
- **The change:**
  - A shared helper `tests/e2e/helpers/agy-live-model.ts` (and its unit test, 7 tests): `AGY_LIVE_MODEL` (`gemini-4-hydrogen-medium`, override `AGY_E2E_MODEL` only), `requireOfferedAgyModel` (fails, never skips, before any run when `agy models` does not offer the model) and `expectAgyLaunch` (fails when a run, member or delegated copy is not on `antigravity_cli` with that model, naming its fallback).
  - 24 existing test files moved onto it: 19 e2e suites, 701's `delegated-copy-live-gate.ts` helper and the four `AGY_LIVE=1` unit tests (`agy-image-input-live`, `agy-mcp-team-live`, `agy-production-live`, `agy-restore-live`).
  - A new scripted suite `agy-unoffered-model-user-view.e2e.test.ts` (2 tests) records what a person sees when a model is not offered.
  - Two suites that fail on the base on any offered model got their stale test-side reads fixed (DEC-005, DEC-006): `agy-context-files-live` (the CLI's `read_file` alias, the `CONNECTED` rule) and `agy-background-task-live` (`SEGMENT_CONTENT_BATCH` unpacking).
  - 716: `agy-restore-live` releases the run's Agent Tools session between stop and restore, as the run manager does. 717: `agy-image-input-live` counts the alias `read_file`; `agy-mcp-team-live` writes its evidence outside an archived ticket folder and creates the process `send_message_to` dispatcher.
  - `antigravity_cli_runtime.md` gained one sentence (`docs-sync-report.md`).
  - **No product source changed** (`git diff ca6f2adb64 HEAD -- autobyteus-server-ts/src` is empty).
- **The product question (REQ-005): never silent, and no product change is needed.** A new run on an unoffered model is refused (`AGY_MODEL_UNAVAILABLE`; the app's launch form shows `MODEL_UNAVAILABLE` first); a stopped run whose saved model is retired turns `error` with a message naming the model and keeps its own saved launch; a delegated copy falls back and says so passively (`launch_notes` in the delegator's `delegate_task` result and the copy's Settings row), with no notice in the conversation. The founder's question whether to add a conversation notice for a copy that changed runtime is with the PM and was not built here.
- **A product defect found, not fixed here (autobyteus-718, SR-006/DEC-009):** with agy 1.5.22, restoring a run whose AGY conversation is gone fails with the generic `AGY_STREAM_BEFORE_INIT` and never reaches the lost-session renewal (autobyteus-599). `agy-restore-live`'s last step is its reproduction and stays red with `AGY_LIVE=1` until 718 is fixed.

## Verification Summary

- Verified from evidence by delivery. No user check is needed: every critical criterion is directly proven, or owned by the product Task by decision (`DEC-009`, below).
- Key evidence (under `evidence/`):
  - AC-003 (refused before any run): `API-03-red-retired.log` and `IMP-unit-live-red.log`: "The live AGY model 'gemini-3.8-flash-high' is not offered by the installed agy (offered: gemini-4-carbon-high, …)", no run created.
  - AC-004 (a run or copy on another runtime fails with its fallback): `API-01-unit.log`, `Tests 7 passed (7)` (the helper's comparison), and `API-06c`, where the copy passes `expectAgyLaunch`.
  - AC-005, AC-009, AC-010 (samples, each green twice, once by implementation and once by API/E2E on the final code `5d93e52c86`): `API-06a-context-files.log` (LIVE-CF-001..003, `Tests 3 passed`), `API-06b-background-task.log` (SCN-001, SCN-002 at 342.6 s, Stop; `Tests 3 passed`), `API-06c-701-gate.log` (701's gate on `antigravity_cli` with `gemini-4-hydrogen-medium`: launch to task end 184 635 ms, offline 60 181 ms after the task end, one pid `10003` throughout, `ALIVE`).
  - AC-011 (716): `API-04r2-restore-live.log`: the first failing assertion is at `agy-restore-live.test.ts:99`, the step marked for 718, so every earlier step passed, including the restore that needed 716's session release (round 1's "already active" failure is gone).
  - AC-012 (717): `IMP-717-image-input-green.log` (`Tests 1 passed`, at `8f14c009f1`, after which that file did not change) and `IMP-unit-live-mcp-team-green` (`Tests 2 passed`, at `5d93e52c86`); their reds are recorded before the fixes.
  - AC-002 (no live path still names the retired model): delivery repeated the regrep and classified every file with a hit by its text (109 files): 79 reference the scripted fixture CLI, 19 mention the Gemini API or Vertex (FU-001's class), 1 is the new helper's own unit test, and of the 10 left, which I read, two helpers (`built-studio-roots.ts`, `agy-runtime-error-fixture.ts`) are imported only by scripted-CLI suites, `agent-org-units-conversion-cost` only borrows `until` and launches `codex_app_server`, the package builder's consumers start no run, and the rest are recorded stdout or model ids as strings.
  - Round 1 still holds (unchanged files): the scripted user-view suite 2/2 (`API-02`).
- Integrated state: the base had not moved, so nothing was merged or rerun by delivery; the server typecheck at the final code is `965 in 296 files (baseline 965 in 296)` (`IMP-typecheck-ir002`, at `5d93e52c86`, the last code commit).
- Final confidence 94.3% (API-REV-002), no category below 90%; just under the 95% target because `agy-restore-live` stays red until 718 and some implementation greens are reused. Delivery checked the reuse: `IMP-unit-live-production-green` ran at `8f14c009f1` and `IMP-unit-live-mcp-team-green` at `5d93e52c86`, and no later commit touches those files.
- **Accepted by decision, `DEC-009`:** AC-011 as written ("`agy-restore-live` green") cannot hold until the product defect (autobyteus-718) is fixed. The Solution Designer decided that 706 stays test-only, that the test is not changed to accept `AGY_STREAM_BEFORE_INIT` (which would bless the defect), and that its last step becomes 718's reproduction. The 716 part of AC-011 is proven.

## Residual Risks For The User

- **`agy-restore-live` is red with `AGY_LIVE=1` until autobyteus-718.** It is opt-in (`it.skipIf(AGY_LIVE !== "1")`), so no default run is affected; its comment names 718 and its assertion is unchanged.
- **The live AGY runs add conversations to the user's `agy` history** (about seven in API/E2E's round 2); REQ-006 accepts this.
- **Not rerun in the round:** `agy-production-live`, `agy-mcp-team-live`, `agy-image-input-live` (implementation greens on their final code), and the other live AGY suites (the sample is DEC-003; the rest typecheck and load).
- **Three web probes still pick their own AGY model** (FU-003), and the Gemini API suites' default `gemini-3.8-flash` is unchecked (FU-001).

## Follow-ups

`follow-ups.md`: FU-001 (Gemini API suites' default model, not checked), FU-003 (three web probes pick the first offered AGY model), FU-007 (the product defect, filed as autobyteus-718) and, from delivery, FU-010 (`TESTING.md` has no rule for the live AGY model). FU-002, FU-004, FU-005, FU-006, FU-008 and FU-009 were fixed in this ticket (716 and 717 close when it merges). The Solution Designer sends them.

## Release

- No release. Not asked for, and RELEASE.md's default is no release; API/E2E recorded "release only on the founder's word". No `release-notes.md`: the change is test code and one document sentence, with no user-visible effect.
