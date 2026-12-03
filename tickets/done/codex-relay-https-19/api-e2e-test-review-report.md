# API/E2E Test Review Report: autobyteus-19 (codex-relay-https-19)

## Review Meta

- Review Round: 3 (round 1: CRR-002 Pass on `fbeaa53461`; round 2: CRR-003 Pass on IR-002 `1435d16b90`)
- Trigger: round 3: API/E2E round 2 Pass (API-REV-002, reports in `176d78a384`), gated suite r5 CRD-01..06 on the merged state at `1435d16b90`, no durable test change. Round 2: DR-001 Local Fix IR-002 (commit `1435d16b90` on delivery's `b998eabb22`, merge `bc23191b1a` of origin/personal @ `8e1609ec00`): the suite follows autobyteus-623's test-runtime API. Round 1: API/E2E round 1 Pass (API-REV-001), one durable suite added (commit `fbeaa53461`)
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-002; AC-001..AC-010, DEC-006, DEC-007 per SR-005)
- Investigation Notes Reviewed As Context: not reread (no question needed it)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (DEC-007 / SR-005 as cited by API/E2E)
- Design Spec Reviewed As Context: `design-spec.md` (data contract, launch example)
- Supplemental Task Artifacts Reviewed As Context: `evidence/API-08-12-live-r4/CRD-01.json`, the r3/r4 case rows of the execution report
- Architecture Review Revision Record Reviewed As Context: N/A for this entry point
- Implementation Revision Record Reviewed As Context: IR-001 (source under test unchanged: `git diff --stat ccc09d2282 7b65045185 -- . ':!tickets'` lists only the new suite)
- Original Code Review Report: `code-review-report.md` (CRR-001 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 95.3%
- Prior unresolved test-review findings rechecked: None open (CRR-002 had none)
- Delivery Revision Record Reviewed As Context (round 2): DR-001 `Blocked` (TS2353 `databaseUrlOverride`, TS2554 two-argument `removeOwnedTestRuntime` after the base merge)
- Project testing guideline(s) applied: `TESTING.md` (Gates, Clean environment, Node credentials, Live Codex model, Test-only runtime CLI settings, Forcing compaction early, Docker server nodes, Data). Conflicts or discrepancies:
  - "Forcing compaction early" says to run a live compaction only when the user asks. AC-002, which the user approved, requires a live compaction, so the live CRD-02 follows the requirement. The coverage investigation (line 74) records this too. No conflict with this skill.
  - "Docker server nodes" describes mounting the worktree's package read-only over `/opt/autobyteus/server-package`. The suite instead copies it into a derived image of `:beta`, the shape the "Sandbox nodes" paragraph describes. The result is the same server package on the same base image. Recorded as a minor discrepancy in the guideline's wording, not a test defect.
- Supported Product Scenario Basis Confirmed: `Yes` (SCN-001, SCN-002, SCN-003, SCN-005 from the approved requirements; DEC-006 (a) defines the pair)

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts` | Added (635 lines, round 1); Updated (round 2, IR-002: 3 lines) | AC-001, AC-002, AC-003, AC-004, AC-005 (routing; answers when a vault exists), AC-008/AC-009 live; SCN-001/002/003/005 | One live DEC-006 (a) pair: a built relay node and a relayed Docker node, with cases CRD-01..06 | Gated `RUN_CODEX_RELAY_DOCKER_E2E=1` + image; `describe.skipIf(!READY)`, `beforeAll`/`afterAll` no-ops when not ready |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | The header lists purpose, pair setup, each case with its AC/SCN IDs, the gate, the build recipe, the cost and the command (TESTING.md asks for exactly this). Test names CRD-01..06 state the outcome |
| Assertions prove approved requirements instead of incidental details | Pass | CRD-01 checks: SIGNED_OUT → SIGNED_IN on C1 alone (AC-008/REQ-002); the answer text; relay-node activity all `openai/loginToken` 200 with `POST …/codex/responses`, no `ps/` and no WebSocket GET (AC-001/AC-009/D-4). In the container: every `auth.json`, including the volumes, holds none of the login's values; the placeholder fields match the design's data contract; modes 700/600; no `OPENAI_API_KEY`/`CODEX_API_KEY` in any process; app-server args are loopback HTTP with `supports_websockets=false`; no added key or certificate file; value scans of files, processes and logs on both nodes (QR-001/QR-003). CRD-02: a shell tool success with its output, `COMPACTION_STATUS` `compacted`, an answer after it, all relay lines 200 (AC-002). CRD-03: the exact refusal texts in the run's errors, refusal codes and no 200 in activity (AC-003). CRD-06: login content hash and mtime unchanged (AC-004). Recall after compaction is recorded, not asserted; that is right, since AC-002 asks for a turn after compaction and recall depends on the model |
| Fixtures, setup, helpers reuse meaningful repetition | Pass | Reuses `startBuiltTestServer`/`removeOwnedTestRuntime`, `attachOwnerCredential`, `pairNodes`, `agentStreamFramesOf`, `sendE2eSendMessageCommand`, `capturedTestVaultSetting`. Local `until`/`freePort`/`graphqlAt` follow the codebase's existing per-suite pattern (several e2e helpers define their own `until`); `turn`, `activity`, `scanCommand` are factored once and used by every case |
| Isolation and determinism fit the boundary | Pass | Unique container name, runtime root, database, ports and throwaway HOME/CODEX_HOME; fresh anonymous volumes; container bound to 127.0.0.1. `afterAll` removes the container with its volumes, the forwarder, the relay node and its data, and the temp folder, and zero-fills the in-memory needles. CRD-03's `finally` restores C2 and the symlink. The cases share one run in order (CRD-02/03 need CRD-01's run) and say so with explicit `expect(codexRunId)` guards, which is proportionate for a costly live pair. A ChatGPT usage limit still fails, labelled `ENVIRONMENT` rather than masked |
| Large file coherent and navigable | Pass | One pair and one surface; sections (needles, nodes, helpers, cases) in order |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests | Pass | CRD-04 and CRD-05 are one test whose branch depends on the vault, with the reason in the header and the evidence name. Nothing is disabled |
| Coverage agrees with the coverage investigation and execution evidence | Pass | API-08..12 map to CRD-01..06; r4 evidence (`CRD-01.json`) matches the assertions (states, `RELAY19-DOCKER-OK`, one placeholder `auth.json`, empty hits, 155 MB scanned). CRD-02/03 stand from r3: between r3 and r4 only CRD-01's file search and CRD-05's assertions changed, so reuse is consistent with `reusing-test-results.md` |
| Test callers exercise an independently established scenario | Pass | Every case comes from an approved SCN/AC; the pair is DEC-006 (a), approved by the user |
| Each test enters through the real trigger with the real actor's steps | Pass | Owner edits the node's `.env` and restarts (docker-8001's real C1 path; the settings page refuses these names, pre-existing, FU-003). Access code exchanged as the desktop app does; one-click pairing; runs created and driven through GraphQL and the agent WebSocket. Login "missing" = the relay node's `auth.json` gone (what Codex sign-out produces), done on a throwaway `CODEX_HOME` symlink per TESTING.md "Test-only runtime CLI settings", so the user's login is never touched. The docker0 → 127.0.0.1 forwarder only reproduces on Linux what Docker Desktop's `host.docker.internal` does; it is documented in the header and the investigation. `model_auto_compact_token_limit` through `CODEX_APP_SERVER_ARGS` is the guideline's compaction lever |

## Round 2 Delta (IR-002)

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| The change matches the merged base's test-runtime API | Pass | `test-runtime-bootstrap.d.mts` on `bc23191b1a`: `startBuiltTestServer` has no `databaseUrlOverride`; `removeOwnedTestRuntime(runtimeRoot)` takes one argument and removes the database with the runtime; the database is always `<runtimeRoot>/db/test.db` (`testRuntimeDatabase`) |
| No remaining dependence on the retired location settings | Pass | Suite grep: no `DATABASE_URL`, `databaseUrl`, `.database`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR` |
| The C2 `.env` line still survives relay restarts (CRD-03) | Pass | `materializeTestRuntime` keeps lines that are neither fixed nor retired (`test-runtime-bootstrap.mjs:228`); `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS` is neither |
| The new account-data-folder guard accepts the suite's paths | Pass | `builtTestServerPaths` checks the runtime root (under `tests/.tmp`) and `AUTOBYTEUS_TEMP_WORKSPACE_DIR` (not set); the throwaway HOME/CODEX_HOME sit under `os.tmpdir()` |
| Cases, assertions and isolation unchanged | Pass | Only the constant, the start option, the cleanup call and one header phrase changed; isolation improves slightly (the database now lives in the suite's own runtime root and is removed with it) |
| Compiles on the merged base | Pass (reused) | IMP-09: `test-file errors: 965 in 296 files (baseline 965 in 296 files)`, no suite line; IMP-10 API-13 73/73 |

The gated CRD-01..06 rerun on the merged state is still owed by API/E2E (delivery's plan); this review does not replace it.

## Round 3 (API-REV-002)

- Durable test files changed by API/E2E this round: none (`git diff --stat 1435d16b90 176d78a384 -- . ':!tickets'` is empty). The suite's only change since CRR-002 is IR-002's three lines, reviewed in CRR-003.
- Execution evidence agrees with the reviewed assertions: `API-08-12-live-r5.log` runs all five tests in one run (no `-t`), `Tests 5 passed (5)`, `EXIT 0`; `CRD-06.json` `unchanged: true` over 35 relayed calls.
- Result for this round's durable test-code change: `Not Applicable` (nothing changed), so the package passes on to delivery.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None (FU-003, recorded by API/E2E, is already in `follow-ups.md`)

## Latest Authoritative Result

- Result: `Pass` (round 3: no durable test changed this API/E2E round, `Not Applicable` for the delta; the reviewed suite stands)
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts`
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer` (round 3; round 2 had sent the fix to `/api_e2e_engineer` for the gated rerun, now done)
- Notes: Round 3 (CRR-004): no durable test change in API-REV-002; r5 passed on the merged state; on to delivery. Round 2 (CRR-003): IR-002's 3-line update to the suite passes; next is API/E2E's gated rerun of CRD-01..06 on the merged state, then this review and delivery. Round 1: Medium / High. CRR-002. Source under test is unchanged since CRR-001 (`ccc09d2282`). CRD-04 (live answers) has not run yet (DEC-007, FU-002); its branch runs unchanged once a test vault exists.
