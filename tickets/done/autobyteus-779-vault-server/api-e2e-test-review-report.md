# API/E2E Test Review Report

A proportional review of the durable tests changed after the successful API/E2E result. It does not repeat the source review or the runs.

## Review Meta

- Review Round: 3 (after the DR-001 merge; no durable test file changed in this round)
- Trigger: `/api_e2e_engineer`, API-REV-007 Pass (beta scope), evidence `4d8b4d0b97` on `d700965e0d`. Round 2: API-REV-006, fix `4f47aebf99`
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-036)
- Design Spec Reviewed As Context: `design-spec.md` (C8, C9, C11, C13)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-006 to FU-008), `evidence/api-e2e/API-03f-r4.log`, `API-05k.log`
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-008
- Implementation Revision Record Reviewed As Context: IR-007
- Original Code Review Report: `code-review-report.md` (CRR-008, Pass 10)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-012`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-007)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): `delivery-revision-record.md` (DR-001)
- API/E2E Result: Pass, beta scope
- Final Validation Confidence: 96%, as reported
- Prior unresolved test-review findings rechecked: TR-001, TR-002, TR-003, TR-004, all resolved
- Project testing guideline(s) applied: `TESTING.md`, `TEST-CATALOG.md`. `TESTING.md` § Test vault now describes the sharing node; no discrepancy left there
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Eight commits, `893692109b` to `988b5fd221`: 80 paths, 7 added, 72 updated, 1 removed. The exact list is in the execution report, § Durable Coverage Changed In The Codebase. `S` = `autobyteus-server-ts/tests/e2e`.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `S/helpers/{key-vault,test-keyrings,live-test-home,anthropic-stream}.ts` | Added | shared setup | sharing node, own database per suite, access file for a private HOME, scripted reply | clean up in `finally`; failures never print bodies |
| `S/secret-management/node-access/shared-node-outage` | Added | AC-006 to 008 | one outage journey with the real 60 s limit | good |
| `S/applications/app-pages/application-agent-key-problem` | Added | C11, SR-035 | agent and team member, refused and missing, first, later, Continue, reopen | good; every application response is checked for private text |
| `S/runtime/runtime-management/key-vault-runtime-tool` | Added | AC-015 | real tool receipt per chosen runtime, no-key reasons | opt-in, one runtime at a time |
| `S/secret-management/node-access/test-vault-selection` | Updated (rewritten) | AC-002, 003, 005, 007, 013 | fixed test address; node's own choice, revocation | replaces the folder cases |
| `S/secret-management/node-access/test-vault-editing` | Removed | C8 | folder editing | correct: the feature is gone, and the refusals are covered by the selection test |
| `S/llm-management/qwen-*`, `S/secret-management/node-access/{provider-secret-lifecycle,server-restart,environment-key-source}*` | Updated | AC-001, 002, 013 | the same journeys through `/rest/vault` | the dropped steps belong to the removed `.env` pair save |
| `S/runtime/autobyteus-runtime/*stored-config-resume`, `S/runtime/deepseek-runtime/*scripted-provider` | Updated | AC-002, 004 | a run keeps its key; Continue and restore take the new one | good |
| `S/runtime/grok-runtime/grok-build-real-versions` | Updated | AC-015, 016 | real auth choice instead of a spy | the guard against a real vault works again (API-08k2) |
| `S/tool-management/mcp-secrets-in-vault`, `S/runtime/mcp-and-tool-lists/mcp-run-session-cleanup` | Updated | AC-019 | next gateway use; scope import | red in round 3, unchanged and green in round 4 |
| `S/applications/app-config/*`, `tests/fixtures/application-configuration/*` | Updated | AC-019 | Others save, local application secrets | good |
| `test-support/live-e2e/*` | Updated | AC-015 | relay client, test owner for the worker | the owner credential is removed from the environment once read |
| Web probes and `AgentPackagesManager.spec.ts` | Updated | AC-001, 020 | Key Vault writes; import box located by its label | see TR-003 |
| About 50 live suites | Updated | C8, C9 | new address, `AUTOBYTEUS_CLAUDE_AUTH`, access file | see TR-001 to TR-004 |

Round 2 changed 31 test and support paths and `TESTING.md`; 91 paths over both rounds. New: `test-support/test-vault/install-test-vault-access.{mjs,d.mts}`, one checked installer for the suites and the browser probes.

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | new files sit in their catalog groups; catalog check OK (API-05k) |
| Assertions prove approved requirements instead of incidental implementation details | Pass | key order, exact owner and application text, provider call counts, tool receipt on disk |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | four small helpers replace copied setup |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | private-HOME suites install a checked copy of the access file (0600, never over an existing file) before the reader starts (TR-003) |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | the old setting name is left only in the migration and its test |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | the live Claude tests that were missed are updated (TR-002). `agent-packages` is outside the group pick, but its reason is recorded (investigation, 07h); the `composer` change is one comment |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | GraphQL, `/rest/vault`, WebSocket, browser controls |

## Findings

**Round 3: `Not Applicable`, no test code to review.** From `270bf036a7` (CRR-010) to `4d8b4d0b97`, none of the 91 reviewed paths changed, nor `TESTING.md`; checked with `git diff` against the paths of the nine test commits. API-REV-007 adds only ticket documents. Its reuse of the earlier results agrees with the merge I reviewed in CRR-011: only type visibility changed in the credential proxy, and IMP-39 to IMP-43 cover the merged code. The Pass of round 2 therefore still holds.

**Round 2: no open finding.** Each correction was read in the diff and compared with the setup evidence API-09.

| Finding ID | Status | Verification |
| --- | --- | --- |
| TR-001 | Resolved | the three saves, the title and the records use `sign-in`; API-09a saved it three times through a real server |
| TR-002 | Resolved | `live-claude-home` starts its own credential proxy and gives the relay to the session manager and the backend factory; the SDK suite requests a grant for each session and releases it on failure and close. API-09b: model list and session get separate passes, a loopback address and no provider key. Only gated cases read the new home value, so ungated cases are unaffected |
| TR-003 | Resolved | the two suites that change HOME early keep the caller's path; RR-09 passes the address unchanged; both phone cases go through `serverAt`; the model-list probe removes its copy even with `--keep`. API-09c: refused without the file, read over HTTPS with it, copy removed |
| TR-004 | Resolved | `TESTING.md` § Test vault rewritten with a working private-HOME recipe (API-09f); the headers point to it |

API-09d, e and g: 0 production type errors, test counts at the baseline, 3665 catalogued tests, hygiene clean.

Two small notes, no action needed now: `turn-failure-continue-built-server` and `usage-limit-switch-built-server` print only their run without credentials; for their optional live case the general rule in `TESTING.md` applies. The full live scenarios of these suites remain Not Tested, as recorded.

**For delivery's documentation sync:** the old setting, folder or edit flag is still in `autobyteus-server-ts/README.md` (65, 616, 619), `autobyteus-server-ts/docs/modules/{secret_management,llm_management}.md`, `autobyteus-web/docs/electron_packaging.md` (1386, 1434), `docs/isolated-app-instances.md` and `skills/autobyteus-isolated-app/SKILL.md` (45). The design plans these updates.

### Round 1 findings (history)

The proven results of API-REV-005 stand: none of the suites below is counted as run in its report ("API-08 dependent gates": Not Tested). The problem is that this ticket changed the setting and the test vault under them, and they now stop during setup or at a settings save, before their first check. The next person who opens one of these gates would get a failure that says nothing about the product.

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TR-001 | `S/runtime/claude-runtime/claude-prompt-cache-ttl-live.e2e.test.ts` lines 385, 400, 415 (CPC-E2E-004 to 006) | The key was renamed to `AUTOBYTEUS_CLAUDE_AUTH`, but the cases still save `"cli"`. `normalizeRuntimeAuthForPersistence` accepts only `sign-in` and `api-key`, so `saveSetting` fails. The file header already says `sign-in` | Save `"sign-in"`; correct the recorded `authMode` and the "cli mode" title | Local Fix / `api_e2e_engineer` |
| TR-002 | `autobyteus-server-ts/tests/helpers/live-claude-home.ts` lines 20, 26, 40; `tests/integration/runtime-management/claude/client/claude-sdk-client.integration.test.ts` line 278 | They still set `CLAUDE_AGENT_SDK_AUTH_MODE`, which only the migration reads now. Three gated Claude integration suites use the helper; they would start in sign-in mode with an empty home. The helper also has the problem of TR-003 | Use `AUTOBYTEUS_CLAUDE_AUTH`; check that a client built directly in these suites really gets the relay, as `createApiKeyClaudeClient` in the live harness now does | Local Fix / `api_e2e_engineer` |
| TR-003 | Live suites that switch to a private HOME without installing the access file: `live-claude-home.ts`; `S/computers/computer-desktop-live` (line 99, then 228); `S/projects/collaboration/delegated-run-outlives-delegator-live` (32, then 53); `S/restart-resume/restart-reminder-built-server` RR-09 (841). Web: `phone/mobile-conversation-order-live-cases.mjs` (41), `phone/mobile-activity-details-cases.mjs` MSP-98 (317), `llm-providers/model-list-journeys-probe.mjs --cli real` (762) | The access key is read from `~/.autobyteus-test/vault-access-key` of the current HOME. Proof with synthetic values on the built code: accepted in the caller's home, `TEST_VAULT_ACCESS_KEY_INVALID` once HOME is the suite's own. RR-09 also calls `path.resolve` on the address, giving `<cwd>/https:/127.0.0.1:…`, which is refused as an address | Install the file with `prepareLiveHome` (capture the caller's file before HOME changes where it changes in the same process); give the web probes the same step; pass RR-09's address unchanged. Check for other cases with a search for a private HOME together with the test vault | Local Fix / `api_e2e_engineer` |
| TR-004 | Run instructions. At least nine live suites' headers give a command with an empty temporary HOME and the new address, for example `autobyteus-claude-5-5-live`, `autobyteus-background-task-live`, `blocked-router-live`. Three `autobyteus-ts/tests/integration/agent/*-live.test.ts` headers still name `~/.autobyteus-test/vault`. `TESTING.md` lines 702 to 753 describe the folder, `pnpm test-vault setup` and `--edit-test-vault`, and name the deleted `test-vault-editing` test. Three suite headers still say "synthetic test vault" (`stored-config-resume`, `stored-config-edit-launch`, `native-tool-search`) | As TR-003: such a command stops with `TEST_VAULT_ACCESS_KEY_INVALID`, because the new HOME has no access file | Rewrite `TESTING.md` § Test vault once (address, access file, what to do with a temporary HOME) and let the headers point to it; correct the old names. `AGENTS.md` and the isolated-app documents stay with delivery's documentation sync | Local Fix / `api_e2e_engineer` (owner of `TESTING.md`) |

**Checking the fix needs no real key or provider call.** A synthetic access file and `startSharingFixture` show that each setup opens its vault; the settings save of TR-001 can be checked against a local server. DEC-042 to DEC-045 stay as they are.

No product defect was found, and no assertion was weakened to pass.

**Commands run for this review:** one Node script against the built `autobyteus-ts/dist/secrets/{test-shared-vault,shared-vault-https}.js`, with an empty environment and invented values, removed afterwards. Everything else is from the diff and the existing evidence.

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: `Pass` (round 2, still valid; round 3 `Not Applicable`)
- Changed durable test paths reviewed: 91 over rounds 1 and 2, none in round 3
- Unresolved finding IDs: None
- Recommended Recipient: `delivery_engineer`
- Notes: the accepted beta risks (FU-006, FU-007, FU-008) are unchanged. This pass is not a release approval; no test was run in rounds 2 and 3.
