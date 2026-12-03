# Requirements Document — autobyteus-725 Round B (722, 724, 723)

## Document Status

- Status `Approved` · SR `SR-001` · Package `small-reds-725-round-b` (Round A: `tickets/done/small-reds-725/`, merged `7e3dbba994`) · Task autobyteus-725 · Requested by `/project_task_manager` (GO for Round B, 2026-12-03, inside the founder's dispatch of 725)
- Owner: Solution Designer · Approved by: Solution Designer within the direction (user informed 2026-12-03) · Sources in `evidence/source/` (695, 721, 706 follow-ups; 695's base log)

## Items, Behavior And Requirements

| ID | Item | Current (evidence) | Requirement |
| --- | --- | --- | --- |
| REQ-B1 | 722 / 695 FU-001 | `tests/e2e/runtime/claude-self-started-turn-lifecycle.e2e.test.ts` fails 4/4 "expected 0 to be greater than 0" (L191): it samples run status only on `SEGMENT_CONTENT`; text arrives as `SEGMENT_CONTENT_BATCH` since autobyteus-461 SR-087 (`evidence/source/695-FU-001-lifecycle-base.txt`) | Read batches as their items (`agentStreamFramesOf`, as `claude-self-turn-input.e2e.test.ts` does); search every other test that reads `SEGMENT_CONTENT` frames without unpacking batches, fix same-cause ones (test code), list each; run the lifecycle suite live green (Claude, load ≤ 40) |
| REQ-B1g | 722 / 695 FU-002 | One live Grok run answered two quickly sent messages in reverse; four later runs kept the order; queue not recorded; Grok's free usage ran out | If Grok usage is available now, rerun 695's Grok in-order case a few times with the input queue recorded on any failure; if not, record "not run: Grok usage" (no waiting for quota) |
| REQ-B2a | 724 / FU-721-01, 02 | 27 cases of `scripts/desktop-package/desktop-trust-provision.test.mjs` and 2 subtests of `scripts/tests/test_desktop_release_clean_image_step.py` (L141) fail on macOS with the default `TMPDIR` (`/var` → `/private/var`); green with a resolved `TMPDIR` | The tests resolve their own temp folders (`realpathSync(mkdtempSync(…))`, Python `os.path.realpath`), so they pass with the default `TMPDIR`; product scripts unchanged (their realpath checks are correct) |
| REQ-B2b | 724 | Unknown whether beta.8's pre-tag checks ran these tests, and with which `TMPDIR` | Answer from RELEASE.md, the release helper and the beta.8 record (`/Users/normy/autobyteus_org/autobyteus-delivery-records/release-v1.5.15-beta.8-autobyteus-719-20261203/`): which of these tests a release runs (pre-tag locally, or in CI on Linux/macOS runners), and whether those runs were valid |
| REQ-B2c | 724 / FU-721-03 | `scripts/tests/windows/launcher-access-code-smoke.ps1:112` (`Get-NetIPConfiguration`, section 4 "--allow-local-network") failed once on the Windows runner: `Exception setting "NetAdapter": Cannot convert the "System.Object[]" value … to type "…CimInstance"` (an array where one adapter was expected); a rerun passed | Find the cause (several adapters or configurations returned on some runners) and make the step handle it deterministically (pick the right adapter, or iterate), not a blind retry; prove on the Windows runner (TESTING.md Rule 11) by the project's sanctioned way: a run of `docker-launcher-windows.yml` for the branch if allowed without pushing to `personal`, otherwise the push-triggered run after the merge, recorded by delivery |
| REQ-B3a | 723 / 706 FU-001 | The native AutoByteus live suites over the Gemini/Vertex API default to `gemini-3.8-flash` (`autobyteus-compaction-cache-reuse-live.e2e.test.ts:72`, `autobyteus-native-output-limit-live.e2e.test.ts:69`, `-recovery-live.e2e.test.ts:89`); unchecked whether the API still offers it | Check the Gemini/Vertex model list cheaply with the test vault's Gemini/Vertex key (read-only; never change the vault; the expired OpenAI key and GitHub token are not needed); if `gemini-3.8-flash` is gone, one shared constant with one env override (as 706), used by the three suites; record the list |
| REQ-B3b | 723 / 706 FU-003 | `autobyteus-web/tests/e2e/agy-actual-solution-designer-skill-org-probe.mjs`, `agy-large-org-launch-health-probe.mjs`, `agy-process-restart-focus-continuation-probe.mjs` read `AGY_E2E_TOOL_MODEL`, prefer the retired `gemini-3.8-flash-low`, else `models[0]` | Use 706's one live AGY model (default and `AGY_E2E_MODEL` override) and its preflight (fail, never skip, when not offered). The web probes are `.mjs` and cannot import the server's TS helper: put the default in ONE place both read (e.g. a small `test-support/agy-live-model.mjs` that `tests/e2e/helpers/agy-live-model.ts` imports too), not a second copy of the string |
| REQ-BX | all | — | A product defect: report at once, stop the round. Rule files (`TESTING.md`, `RELEASE.md`, `DESIGN.md`) unchanged; the `TMPDIR` command proposal drafted as exact wording in `evidence/proposals/` for the one founder question at the end of 725. New base reds: one list in the result |

## Acceptance Criteria

| AC | REQ | Expected |
| --- | --- | --- |
| AC-B1 | REQ-B1 | Lifecycle suite 4/4 live green; every same-cause sampler fixed or listed |
| AC-B1g | REQ-B1g | Runs with queue records, or "not run: Grok usage" |
| AC-B2a | REQ-B2a | `node --test scripts/desktop-package/*.test.mjs` and `python3 -m unittest discover -s scripts/tests -p 'test_desktop_release*.py'` green on macOS with the default `TMPDIR` (and with a resolved one) |
| AC-B2b | REQ-B2b | The answer with its sources |
| AC-B2c | REQ-B2c | The step's cause named; deterministic fix; a passing Windows run named (before or after merge, by the sanctioned way) |
| AC-B3a | REQ-B3a | The model list recorded; the three suites on one constant if needed; typecheck |
| AC-B3b | REQ-B3b | The three probes on the shared default + preflight; a retired-model run fails at the preflight |
| AC-BZ | all | One committed tree; server and web typechecks at baseline; evidence in `evidence/`; nothing of the user's touched; the vault untouched |

## Decisions

| ID | Decision | Owner |
| --- | --- | --- |
| DEC-B1 | Proposals for rule files are drafted in `evidence/proposals/` (exact wording), not committed to this branch; they become their own commits for the founder at 725's end (the PM) | PM / Solution Designer |
| DEC-B3 | B2c's cause is in the product (implementation, 2026-12-03; `evidence/B2/IMP-B2c-product-defect-finding.md`; confirmed by the Solution Designer from `scripts/public/docker/autobyteus-docker.d/powershell/Commands.ps1:117-140`) | B2c leaves Round B: no test-only fix can be deterministic (the cmdlet throws before any selection, and the launcher's own call in the same run returns `127.0.0.1`), and the fix needs product source plus a Windows-runner proof (TESTING.md Rule 11) that needs a pushed branch (the founder's word) or a run after merge, and a `TESTING.md` wording change. It becomes a product follow-up (FU-001) in this round's one list (not a data or security defect, so not sent at once: the Task's constraint). The smoke file stays unchanged. Round B continues with B1, B2a, B2b, B3 | Solution Designer (within the Task's rule) | Decided |
| DEC-B2 | Live: Claude (vault Anthropic key or the suite's own host-login paths as TESTING.md allows), Grok only if usage is available; load ≤ 40; one at a time | Solution Designer |
