# API/E2E Test Review Report — autobyteus-732

## Review Meta

- Review Round: 2 (recheck of AT-01, AT-02; round 1 was CRR-007)
- Trigger: API/E2E round 3 Pass (API-REV-003), run `api_e2e_engineer_1a46fb173c1749668451f658826f81ef`; branch `codex/autobyteus-732-api-e2e-r3` @ `8c3ff0bfca` (fast-forwards ticket head `47ec00244b`)
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-002)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as needed)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (through SR-011)
- Design Spec Reviewed As Context: `design-spec.md` (through SR-011)
- Supplemental Task Artifacts Reviewed As Context: `evidence/api-e2e/round-1…3/` (results and logs read where an assertion needed them)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (through ARCH-REV-009)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-001…IR-004)
- Original Code Review Report: `code-review-report.md` (CRR-006, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-008`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001…003)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass (round 3)
- Final Validation Confidence: 95% (API/E2E's)
- Prior unresolved test-review findings rechecked: AT-01, AT-02 (round 1, CRR-007), against `codex/autobyteus-732-api-e2e-r4` @ `f4863b4852` (test-only, on top of `8c3ff0bfca`; product code still `aef781e599`)
- Project testing guideline applied: `TESTING.md`, in particular Browser probes ("Probes fail on browser errors"), Rule 9 (find the cause) and Rule 12 (wait for what the assertion reads). No conflict with the skill.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

The scope is API/E2E's commits `455fb30172`, `cd6eb53918` and `8c3ff0bfca`. The implementation's own test changes were reviewed in CRR-001…CRR-006. The ticket evidence (`round-*/probes/*`, including `electron-journey.mjs`) is not durable test code.

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-run-control.e2e.test.ts` | Added (r1), Updated (r2: hard `request`) | AC-003, AC-005, AC-009, AC-011, REQ-011, SR-007 | Run control journey ARC-01…06 on the built server | Ordered journey cases share state, as the header states; acceptable for one journey |
| `autobyteus-server-ts/tests/e2e/applications/application-removed-never-started-restart.e2e.test.ts` | Added (r2) | AF-002, REQ-013 | Removal of a never-opened app, then restart | Red on the broken build, green on the fix (evidence r2, r3) |
| `autobyteus-server-ts/tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts` | Added (r2), gated | AC-010, REQ-012/013, C-08 | Upgrade of base-written data (UP-01), failed rename (UP-02) | See AT-02 |
| `autobyteus-server-ts/tests/e2e/runtime/agent-runtimes-running-agents.e2e.test.ts` | Updated (r2) | SR-007 | RA-04 now asserts the studio stop hands an app run to its host | Stale assertion of pre-SR-007 behavior replaced; checks the count drops to 0 |
| `autobyteus-server-ts/tests/setup/prisma-env.ts` | Updated (r2) | record A capability | In-process tests start with application storage ready, like the other capabilities there | A test of the held state sets it pending itself |
| `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs`, `.d.mts` | Updated (r1: opt-in `job`) | AC-005, AC-008 | Worker pid, start time and ticks for "same or new worker" | Opt-in; the default package is unchanged |
| `autobyteus-web/tests/e2e/application-full-mode-probe.mjs` + `package.json` script | Added (r2) | AC-001…AC-007, AC-011, REQ-009 | Browser journey FM-01…FM-11 | See AT-01 |
| `autobyteus-web/tests/e2e/application-configuration-probe.mjs` | Updated (r2) | REQ-009, DEC-012 | Selectors and steps for the new application page and Configure panel; a required secret has no Remove | Coverage of "remove a secret" replaced by "no Remove for a required secret", as the founder's round 3 decided |
| `autobyteus-web/tests/e2e/application-page-isolation-probe.mjs`, `application-listing-probe.mjs` | Updated (r2) | REQ-009 | Selector updates only | — |
| `autobyteus-web/tests/e2e/workspace-responsive-probe.mjs` | Updated (r2, r3) | REQ-001/002 at narrow widths | Entered-app boundary; r3 leaves through the drawer when the strip is `open-drawer` | r3 fixes the probe's own stale step (700 px strip opens the drawer, as before this ticket) |
| `autobyteus-web/tests/e2e/application-setup-header-probe.mjs` + script | Removed (r2) | REQ-009 | The autobyteus-39 setup header it tested no longer exists | The new page's header (Enter, reason, chip, Stop) is covered by FM-01/FM-08/FM-11 and the configuration probe |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Case IDs (ARC, UP, FM) map to ACs in each header; the headers give the boundary, prerequisites and run command |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Product outcomes are asserted: folder names, feed payloads, status words, the 409 code, worker pid and ticks, same frame and load, wording, default folder |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Shared `test-runtime-bootstrap`, `probe-node-access`, the configuration fixture with opt-in options |
| Test isolation and determinism are appropriate for the exercised boundary | Pass (round 2; round 1 Fail) | AT-02: a fixed 3 s wait stands in for "the base runs' turns finished" (Rule 12), and UP-02 needs macOS `chflags` without saying so or skipping elsewhere |
| Large files remain coherent and navigable | Pass | The 460-, 414- and 488-line files each cover one journey |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | RA-04's stale assertion updated; the header probe removed with its reason; no skipped cases beyond the documented gate |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | The report's "Durable Coverage Changed" list matches the commits |
| Test callers and fixtures exercise an independently established supported scenario | Pass | Every case maps to an approved AC or to AF-002's user path |
| Each test enters through its scenario's real trigger and follows the real actor's steps | Pass (with AT-01) | Real built node, page queries under the page path, GraphQL and REST as the window sends them, a real browser. AT-01 is about the probe's own init script producing page errors, not about the trigger |
| Probes fail on browser errors (TESTING.md) | Pass (round 2; round 1 Fail) | AT-01 resolved |

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| AT-01 (Medium) | `autobyteus-web/tests/e2e/application-full-mode-probe.mjs`, all cases | The probe computes `unexpectedBrowserErrors` (`:1227-1229` of the r2 diff) but sets `result = 'Pass'` regardless. The round-2 `result.json` is "Pass" with 4 unexpected `pageerror: Failed to read the 'localStorage' property from 'Window': The document is sandboxed…`. **Cause:** the probe's own `context.addInitScript(() => { if (!localStorage.getItem(...)) ... })` (and the zh-CN context's) runs in every frame, including the app's sandboxed iframe, where `localStorage` throws. The frontend SDK does not touch `localStorage`. So the errors come from the test, and the coverage report's "the page has no storage, by design" names the symptom, not the cause. TESTING.md: "Probes fail on browser errors". Its peers assert this (`extensions-page-probe`, `internal-agents-probe`, …) | Make the init scripts touch storage only in the top window (`if (window !== window.top) return;`, or try/catch), so the iframe raises nothing. Then fail the probe when `unexpectedBrowserErrors` is non-empty, keeping only allowlist entries with a stated cause (the 409 after Stop is expected). Rerun the probe once and record the run | Local Fix / `api_e2e_engineer` |
| AT-02 (Low) | `autobyteus-server-ts/tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts`, `beforeAll` and UP-02 | (1) `await wait(3000); // the scripted turns finish ("OK")` before the base node stops. Rule 12 asks for an `until` on what the next step depends on, because under load (seen in this ticket's runs) the base node can stop mid-turn and leave a different starting state. (2) UP-02 locks the folder with `chflags uchg` (macOS only) and the header doesn't say so; when enabled on Linux it fails rather than skipping | (1) Replace the sleep with a bounded, labelled `until` on the base node's own record that both runs' turns ended (for example the run history's active state, or the bindings no longer working), whichever the base build exposes. (2) Mark UP-02 `it.skipIf(process.platform !== "darwin")`, or use a platform-neutral way to make the rename fail, and say so in the header. Rerun the gated file once | Local Fix / `api_e2e_engineer` |

Observations, not findings:

- The removed-never-started test judges the start by "listed before the process exits". It was red on the broken build (round-2 log) and green on the fix, so it discriminates. Keep as is.
- ARC-04's `sleep(1500)` before asserting that page traffic did not start the app is a bounded absence check. Acceptable.

## Round 2 Recheck (CRR-008)

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| AT-01 | Open | Resolved | The en and zh-CN init scripts touch `localStorage` only when `window === window.top`. All three windows report console and page errors through one `watchErrors`. The probe now `assert`s that `unexpectedBrowserErrors` is empty; the only allowed entries are the 409 after Stop and favicon loads, each with its cause in a comment. Warm-up errors are kept apart: only the cold dev server's re-optimization signature (504 "Outdated Optimize Dep" and the failed `/_nuxt/` dynamic import, the TESTING.md harness effect) is accepted there, and anything else fails. Run 1 (before the warm-up split) failed on exactly that warm-up signature, which shows the check bites. Run 2 passed FM-01…FM-11 with `warmupBrowserErrors`, `browserErrors` and `unexpectedBrowserErrors` all `[]`, and no `localStorage` errors (`evidence/api-e2e/round-4/at01-run2/result.json`). |
| AT-02 | Open | Resolved | The 3 s sleep is replaced by a bounded (120 s), labelled `until` on the base node's own record that each first turn ended: an `assistant` trace in the run's members' `raw_traces_active.jsonl`. The run history cannot tell, because an app's members read `offline` there, as the failed first attempt shows (`round-4/at02/API-12-status-wait-attempt.txt`). The file's two other fixed sleeps became `until`s: Agent activity Done for the new run, and the applications listed after recovery on the second start. UP-02 is `it.skipIf(process.platform !== "darwin")`, and the header says it is macOS only. Rerun: 2/2 pass, `base.answeredTracesAtStop: [1, 1]`, `UP-01.secondStartSame: true` (`round-4/at02/API-12.log`). The typecheck is at baseline. |

- Reading the base node's trace file couples the test to the memory layout. That is acceptable here: it is the base build's own record of the turn's end, the only one it exposes for app runs, and the comment says why.

## Follow-ups

- Follow-ups this review added: None. FU-732-03…05 are already recorded.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the 12 listed above; round 2 rechecked `application-full-mode-probe.mjs` and `application-short-folders-upgrade.e2e.test.ts` at `f4863b4852`
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes:
  - The API/E2E branches (`codex/autobyteus-732-api-e2e-r3` @ `8c3ff0bfca` and `-r4` @ `f4863b4852`) are not yet in the ticket head `47ec00244b`. `f4863b4852` fast-forwards on top of `8c3ff0bfca`.
  - This review's documents (`code-review-report.md`, `code-review-revision-record.md`, this report) are uncommitted in the ticket worktree.
