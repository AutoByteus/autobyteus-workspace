# API/E2E Test Review Report — autobyteus-22

## Review Meta

- Review Round: `1`
- Trigger: `/api_e2e_engineer`, API/E2E round 2 (API-REV-002) is a Pass at `e59cd3e6b5`; documents and evidence at `b39e841975`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004: AC-A1, AC-A2, AC-B1, AC-B3, AC-B5, QR-002; DEC-008, DEC-011)
- Investigation Notes Reviewed As Context: through the design spec
- Solution Revision Record Reviewed As Context: SR-001..SR-004
- Design Spec Reviewed As Context: `design-spec.md` (SR-004)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-005..FU-009 noted)
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-004
- Implementation Revision Record Reviewed As Context: IR-002
- Original Code Review Report: `code-review-report.md` (CRR-003, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-002)
- API/E2E Result: Pass
- Final Validation Confidence: 93%, as API/E2E reports. Its limits are decided items: DEC-012 (same-node fallback note, an Accepted Unverified Risk) and the AC-D2a Tailscale form, which only the user can check.
- Prior unresolved test-review findings rechecked: none (first test review)
- Project testing guideline(s) applied: `TESTING.md`, in particular Rule 12 (assert what the product defines; wait for what the assertion reads) and the quiet-window rule for proving that an event does not happen. Conflicts or discrepancies: none.
- Supported Product Scenario Basis Confirmed: `Yes` (SCN-A1, SCN-B1)

## Changed Durable Test Scope

`git diff 162e9680ea e59cd3e6b5 -- <path>`. These are the round-1 changes from `4caada6c88`, plus SR-004's renaming to glossary names. No test changed in round 2. `remote-delegation-two-server.e2e.test.ts` is unchanged (CON-007); its RC-34 instrumentation exists only as evidence.

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/grok-build-runtime-replay.e2e.test.ts` | Updated (AC-012 case) | SCN-B1; AC-B3, AC-B5 (DEC-008) | Grok Build runtime over GraphQL/WebSocket against a recorded ACP replay | Expects the shared text plus "(Grok Build said: …)" and no error code. Uses `toContain` because `createAgentRun` puts the error's class name in front (recorded as FU-005) |
| `autobyteus-server-ts/tests/e2e/server-settings/server-settings-graphql.e2e.test.ts` | Updated (one case added) | SCN-A1; AC-A1, AC-A2 | Server settings over GraphQL | Save, list, `.env` contents; bad values refused with nothing changed; near-miss secret names refused and unlisted; env restored in `finally` |
| `autobyteus-server-ts/tests/e2e/runtime/codex-not-signed-in.e2e.test.ts` | Added; gated by `RUN_CODEX_E2E=1` and the `codex` binary | SCN-B1; AC-B1, AC-B5, REQ-B3, QR-002 | A live Codex App Server with an empty `CODEX_HOME`, through the real server, backend, run stream and agent WebSocket | Two turns on one run: one terminal `RUNTIME_NOT_SIGNED_IN` per turn, `details` contains 401, no Reconnecting/`CODEX_TURN_FAILED`/`CODEX_THREAD_STATUS_FAILED`, no sign-in URL or code, the status ends in error, the second send is accepted |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Each case names its ACs; the Codex file's header gives purpose, prerequisites, gate and command |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Exact user-facing texts (shared text in glossary names, the relay messages), the wire `ERROR` payload fields, `.env` contents and the listing. The Codex 12 s bound asserts QR-002 ("within a few seconds", against Codex's ~19 s of retries); it is a product requirement, not an incidental timing |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Reuses `startStudioE2eRuntimeServer`, `buildE2eClientCommandIds`, the recorded Grok handshake fixture, the settings file's `execGraphql` and `initializeOwnedSettingsConfig` |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Settings: env keys saved and restored. Codex: its own temporary data dir and `CODEX_HOME`, both restored or removed in `afterAll`; positive waits are bounded `until` polls. The 25 s quiet window proves that no late Codex error or retry notice arrives, which TESTING.md allows ("keeps its own short quiet window"); it is tied to Codex's ~19 s retry span and explained in the file. It is a live, gated test, so the cost is acceptable |
| Large files remain coherent and navigable | Pass | The two added or updated cases sit in their existing surface files; the new file has one case |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | The old Grok expectation is replaced, not kept; the gate's reason is stated |
| Coverage agrees with the coverage investigation and execution evidence | Pass | API-02, API-03 and API-04 rows (round 1 and the round-2 reruns with glossary names) |
| Callers and fixtures exercise an independently established supported scenario | Pass | SCN-A1 and SCN-B1 come from the requirements. The Grok replay uses the recorded real Grok answer when signed out (SD-B4 / AC-012 wire) |
| Each test enters through the scenario's real trigger without unreal setup | Pass | GraphQL `updateServerSetting`/`getServerSettings`; GraphQL `createAgentRun`; WebSocket `SEND_MESSAGE` to a real signed-out Codex App Server. An empty `CODEX_HOME` is exactly a node without a Codex login |

## Findings

None.

## Follow-ups

- Follow-ups this review added: None. FU-005..FU-009 were recorded by API/E2E; I checked them and they are outside this review.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the three above
- Unresolved finding IDs: none
- Recommended Recipient: `delivery_engineer`
- Notes:
  - The visible text changes (B error texts in glossary names, the D.1 hint) need release-note lines in the merge plan (CON-004).
  - The merge hold (CON-005) stands. D.3 still waits for DEC-005.
  - API/E2E observed that the user's containers `autobyteus-server-0/1` were recreated by another actor during API-18 (evidence `API-r2-final-cleanup.log`). Delivery should know this before touching Docker.
