# API/E2E Test Review Report

## Review Meta

- Review Round: 2 (round 1: CRR-002 `Fail`, TR-001)
- Trigger: API/E2E round 2 `Pass` (API-REV-002) from `/api_e2e_engineer`, commit `480a142e40`; code under test still `4f386fb71d`; only this test file changed (`git diff --stat 3c05fa1a95 480a142e40 -- . ':!tickets'`)
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-002; SR-004 as recorded by the solution designer)
- Investigation Notes Reviewed As Context: through the design spec's citations
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: evidence `API-01..API-09` named in the handoff (receipts and logs)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-001)
- Original Code Review Report: `code-review-report.md` (CRR-001 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001, API-REV-002)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: `Pass`, final confidence 95.2%
- Final Validation Confidence: 95.2%
- Prior unresolved test-review findings rechecked: TR-001 — Resolved (see Findings)
- Project testing guideline(s) applied: root `TESTING.md` (Environments, credentials and data: Gates, Test vault "A missing key is never a pass", built-server rule). No conflict with the skill's rules.
- Supported Product Scenario Basis Confirmed: `Yes` (S-1..S-5 of `code-review-report.md`; AC-001/002/003/006/007/008)

## Changed Durable Test Scope

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts` | Added (535 lines) | UC-001..UC-004, UC-009; AC-001, AC-002, AC-003 (live), AC-006, AC-007, AC-008; REQ-004..REQ-007 | Pinned media and the reasoning-refusal recovery on the built server: one ungated scripted-provider case, two live Anthropic cases | Only durable test file changed since `4f386fb71d` (`git diff --stat 4f386fb71d 3c05fa1a95 -- . ':!tickets'`) |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Header lists each case with its AC/UC IDs and gates; two `describe`s, one per gate (built only / built + live); case names state the outcome |
| Assertions prove approved requirements | Pass | 001 asserts the exact per-request panel sequence `[[],[],[0],[0],[0,1],[0,1],[0,1,2]]`, file names = content hashes with the first bytes, no snapshot string naming `screen.png`, the real `LocalMemoryExportScanner` lists the snapshot and none of the media folder, the restored run's request `[0,1,2]`, deletion removes the folder. 003 asserts exactly one 400 with "bound to a different conversation" carrying kept thinking, a 200 resend with 0 thinking blocks, one turn, no ERROR, one `LlmPhase.reasoningRefused` trace, old string unchanged, only the new image pinned. Mutation controls M1/M2/M3 turn them red for the right reason (API-01/02/03 control logs) |
| Fixtures, setup, helpers reuse meaningful repetition | Pass | Reuses `startBuiltTestServer`, `removeOwnedTestRuntime`, `executeGraphql`, `sendE2eSendMessageCommand`, `agentStreamFramesOf`, the existing `provider-call-recorder.mjs`; local helpers (`turn`, `until`, `imagesOf`, `findRunFolder`) are shared by the three cases. Exception: the vault-key check, see TR-001 |
| Test isolation and determinism | Pass | Runtime roots per pid + time, removed in `afterAll`; every started server kept in `started` and stopped; scripted endpoint closed with `closeAllConnections`; sockets terminated; every wait is a bounded poll (`until`), no fixed sleep; the BUILT skip is an environment check (`existsSync(dist/app.js)`, the pattern of `autobyteus-native-long-turn-live-built-server.e2e.test.ts:66`), not an operation that can fail by chance; live outcome skips (no kept thinking) are explicit and named, never passes |
| Large files remain coherent | Pass | 535 lines, one surface (pinned media and its recovery on the built server); the PNG/font builder is local data generation |
| No stale, duplicated, disabled-without-reason tests | Pass | No `.only/.todo`; `context.skip` calls carry their reason |
| Coverage agrees with investigation and evidence | Pass | Matches the execution report's case table and receipts (API-01 run6, API-02, API-03) |
| Test callers exercise an independently established scenario | Pass | Computer-use overwrite (founder's run, probe run3) and the real Anthropic 400 |
| Each test enters through the real trigger without unreal setup | Pass | GraphQL + `/ws/agent` as the app does; the scripted model is the custom-provider surface a user configures (DEC-007). 003 rewrites the snapshot to the shape the base code writes (image string = workspace path, no media folder); that is the pre-upgrade state REQ-007/AC-008 name, documented in the header, not a state real use cannot produce |
| Project rule: a missing key is reported as a skip with its reason (TESTING.md, Test vault) | Pass | Round 2: `initializeLiveServerVault` in `beforeAll`, `requireLiveCapability(context, "provider.anthropic.api-key")` in `beforeEach`, `closeLiveServerVault` in `afterAll` (the prompt-caching sibling's pattern). API-10a: keyless vault → 002/003 skipped with `missing capability provider.anthropic.api-key (test vault <dir>)…`, no server started; API-10b: `AUTOBYTEUS_LIVE_STRICT=1` → `LIVE_PROVIDER_UNAVAILABLE` failures |
| Round 2 change to PM102-E2E-003's assertions (not requested) | Pass | Count assertions (`exactly one refusal`, `only the new image is pinned`) replaced by per-refusal ones, after one live run with two refusals (`messages.8`, `messages.10`) and one where the model read a third image (API-10 FAIL logs, probes summary). Judged as a change to what the case proves: each refusal must carry the real binding wording and kept thinking, must follow a real change of the old-path image between the request before and the refused one (a spontaneous refusal, or old thinking coming back after a strip that did not persist, fails this), and must be followed by request `index + 1` with 0 thinking blocks and status 200 (so a refused resend fails); traces = refusals; pinned files = the distinct post-upgrade images, panel 2 included; old string unchanged, one turn, no ERROR. These follow AC-003 ("a second binding refusal in the same call: the turn fails" is still caught by the resend check) and REQ-007 (the unmigrated old path is refused again on each new overwrite: the design's own prediction). Not vacuous: the `before`/refused first-image comparison fails when either has no image (-1 vs -1); control M3 on the hardened case is red for the right reason (`API-10-control-M3-hardened.log`); 6/6 alone and 3/3 whole file green (API-10d). The two-refusal run's exact cause is unproven (no receipts), recorded as such in the execution report |

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TR-001 (Resolved in round 2, CRR-003) | `autobyteus-pinned-media-built-server.e2e.test.ts`, PM102-E2E-002 and -003 (live describe, `:394-534`) | The header says the live cases need `provider.anthropic.api-key` in the test vault and that "a missing key is reported as a skip, never a pass" (`:36-37`), and TESTING.md requires the same: "A missing key is never a pass. It is reported as a skip with its reason (`missing capability <secret id> (test vault <dir>)`) … `AUTOBYTEUS_LIVE_STRICT=1` turns them into failures". The code gates only on `RUN_NATIVE_PINNED_MEDIA_LIVE_E2E=1`, a built server and a non-empty `AUTOBYTEUS_TEST_VAULT` (`:71`); nothing checks the key. With the gate set and a vault that does not hold the Anthropic key, the run proceeds to the first request and fails on the "no error" assertion: a red suite that reads like a product failure, with no `missing capability` reason, and `AUTOBYTEUS_LIVE_STRICT` has no effect. The sibling live suites use the shared helper: `autobyteus-anthropic-prompt-caching-live.e2e.test.ts:408,460,486` (`initializeLiveServerVault` / `requireLiveCapability(context, "provider.anthropic.api-key")` / `closeLiveServerVault`), `autobyteus-claude-5-5-live.e2e.test.ts:188` | At the start of each live case call `await requireLiveCapability(context, "provider.anthropic.api-key")` from `test-support/test-vault/live-server-vault.ts`, with the vault initialized and closed around the describe as the prompt-caching suite does. Then check the header sentence is true: run the file once with the gate and a vault without the key, and record the skip reason. No other change | `Local Fix`, `api_e2e_engineer` |

## Follow-ups

- Follow-ups this review added: None.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts` (round 1 whole file; round 2 diff `3c05fa1a95..480a142e40`)
- Unresolved finding IDs: none (TR-001 resolved)
- Recommended Recipient: `/delivery_engineer`
- Notes: round 2 was judged from the diff and API-10a..e; nothing rerun by this review. The source review's CR-001 (Low, docs wording on the discard path: `agent_memory_design.md:663`, `memory-manager.ts:507`) is still open and passed with; delivery's docs sync can close it. Header nit, not a finding: the 003 paragraph now says twice that the old message names the original path.
