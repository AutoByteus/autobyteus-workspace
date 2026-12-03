# API/E2E Test Review Report: autobyteus-19 (codex-relay-https-19)

## Review Meta

- Review Round: 1
- Trigger: API/E2E round 1 Pass (API-REV-001); one durable suite added (commit `fbeaa53461`)
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-002; AC-001..AC-010, DEC-006, DEC-007 per SR-005)
- Investigation Notes Reviewed As Context: not reread (no question needed it)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (DEC-007 / SR-005 as cited by API/E2E)
- Design Spec Reviewed As Context: `design-spec.md` (data contract, launch example)
- Supplemental Task Artifacts Reviewed As Context: `evidence/API-08-12-live-r4/CRD-01.json`, the r3/r4 case rows of the execution report
- Architecture Review Revision Record Reviewed As Context: N/A for this entry point
- Implementation Revision Record Reviewed As Context: IR-001 (source under test unchanged: `git diff --stat ccc09d2282 7b65045185 -- . ':!tickets'` lists only the new suite)
- Original Code Review Report: `code-review-report.md` (CRR-001 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 95.3%
- Prior unresolved test-review findings rechecked: None (first test review)
- Project testing guideline(s) applied: `TESTING.md` (Gates, Clean environment, Node credentials, Live Codex model, Test-only runtime CLI settings, Forcing compaction early, Docker server nodes, Data). Conflicts or discrepancies:
  - "Forcing compaction early" says to run a live compaction only when the user asks. AC-002, which the user approved, requires a live compaction, so the live CRD-02 follows the requirement. The coverage investigation (line 74) records this too. No conflict with this skill.
  - "Docker server nodes" describes mounting the worktree's package read-only over `/opt/autobyteus/server-package`. The suite instead copies it into a derived image of `:beta`, the shape the "Sandbox nodes" paragraph describes. The result is the same server package on the same base image. Recorded as a minor discrepancy in the guideline's wording, not a test defect.
- Supported Product Scenario Basis Confirmed: `Yes` (SCN-001, SCN-002, SCN-003, SCN-005 from the approved requirements; DEC-006 (a) defines the pair)

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts` | Added (635 lines) | AC-001, AC-002, AC-003, AC-004, AC-005 (routing; answers when a vault exists), AC-008/AC-009 live; SCN-001/002/003/005 | One live DEC-006 (a) pair: a built relay node and a relayed Docker node, with cases CRD-01..06 | Gated `RUN_CODEX_RELAY_DOCKER_E2E=1` + image; `describe.skipIf(!READY)`, `beforeAll`/`afterAll` no-ops when not ready |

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

## Findings

None.

## Follow-ups

- Follow-ups this review added: None (FU-003, recorded by API/E2E, is already in `follow-ups.md`)

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts`
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
- Notes: Medium / High. CRR-002. Source under test is unchanged since CRR-001 (`ccc09d2282`). CRD-04 (live answers) has not run yet (DEC-007, FU-002); its branch runs unchanged once a test vault exists.
