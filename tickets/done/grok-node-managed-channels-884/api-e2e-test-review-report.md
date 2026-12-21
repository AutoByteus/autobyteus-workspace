# API/E2E Test Review Report

## Review Meta

- Review Round: 2
- Trigger: API-REV-004, Pass on the merged code
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md), SR-011
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md), SR-008
- Supplemental Task Artifacts Reviewed As Context: `evidence/API-R4.txt`; round 1: `evidence/API-R3.txt`, `evidence/API-R3-node.txt`, `evidence/IMP-44.txt`, `evidence/IMP-50.txt`
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md), ARCH-REV-006
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md), IR-004
- Original Code Review Report: [code-review-report.md](code-review-report.md), `CRR-006`
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-007`
- Coverage Investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Execution Coverage Report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- API/E2E Revision Record Reviewed As Context: [api-e2e-revision-record.md](api-e2e-revision-record.md)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: Pass on the product code of `497ec9be6a`; evidence in `3dd040bf5f`
- Final Validation Confidence: 96.4%
- Prior unresolved test-review findings rechecked: CR-005, resolved in `4ac3a41ebc`
- Project testing guideline(s) applied: `TESTING.md`, `TEST-CATALOG.md`; no conflict
- Supported Product Scenario Basis Confirmed: `Yes`

## Round 2: The Fixture Repair After The Merge

Commit `45af15e904` changes three files in `autobyteus-server-ts/tests/e2e/runtime/runtime-management/`: `agent-runtimes-graphql`, `agent-runtimes-running-agents` and `agent-runtimes-sign-in-before-check`. Nothing else outside the ticket folder changed since `CRR-006`.

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| The cause is right | Pass | 779 made every runtime row read the sign-in or API key choice, which needs the node's vault. These three suites start the server inside the test and skipped that step, so the rows failed with `SECRET_VAULT_UNAVAILABLE` (06b 17 of 18 failed, 06j 2 of 4) |
| It hides no product fault | Pass | A real server opens its vault before it accepts requests, and stops when it can't (`server-runtime.ts:172-180`). A server with a closed vault is not a supported state |
| Assertions unchanged | Pass | The change only opens and closes the vault. No expectation, wait or time limit changed; 06b2 18 of 18 and 06j2 4 of 4 pass |
| Reuse | Pass | `openFixtureKeyrings`, the helper that five other suites and the real Grok suite use |
| Isolation | Pass | An empty vault in the test's own data folder; the helper refuses a shared test vault. It closes after the server. `running-agents` now also waits for its fake programs to be removed |
| Other suites with the same gap | None found | Every other suite that starts the server in the test and reads these rows opens a vault. `update-notifications-live` opens none, but reads no row |
| Folder, name, catalog, types | Pass | No file added or moved. 06cat: 3,667 files; 06type at the baseline |

## Changed Durable Test Scope (Round 1)

Reviewed as one difference, `150b52b217..HEAD`: commits `1c458d10e1`, `89f667a243`, `7688ec0424`, `39c5859a9d`, `9a8fb125bc`. Paths are under `autobyteus-server-ts/tests` unless noted.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts` | Updated | UC-002, UC-004, UC-009; AC-002 to AC-005, AC-007, AC-008, AC-012, AC-016 | A real image node installs, updates, switches and restarts | NI-03 removed; NI-07, NI-08, NI-09 added |
| `e2e/helpers/grok-node-installs.ts` | Added | The same | Grok steps of that suite | No npm fixture |
| `e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts` | Updated | UC-007, AC-010 | Compaction trigger on real 1.x and 2.x | |
| `e2e/helpers/grok-provider-turns.ts` | Updated | UC-006, AC-009, DEC-005 | Failed prompt of Grok's own, alone and with a waiting message | Runs on both versions |
| `support/grok-local-model.ts` | Updated | AC-009, AC-010 | Stand-in model: HTTP 400, input size, default answer | |
| `support/docker-node-system-level.ts` | Added | DEC-004 | Level file for package tests on an older image | |
| `e2e/runtime/runtime-management/agent-runtimes-graphql.e2e.test.ts` | Updated | UC-008 | AR-04 waits for the re-check that follows a failed update | Baseline timing fix; expected results unchanged |
| `e2e/restart-resume/running-runs-docker-node`, `e2e/integrations/github-private-repository-docker-node`, `e2e/credential-proxy/codex-login-token-relay-docker` | Updated | DEC-004 | Mount the level file | Only that |
| `e2e/computers/computer-live.e2e.test.ts`, root `TESTING.md` | Updated | DEC-004 | How to use the level file, and when not to | Text only |

- No durable test file changed: `No`
- `e2e/helpers/agent-runtimes-e2e-harness.ts` changed only a type and belongs to the implementation (IR-001).

## Proportional Test-Code Checks (Round 1)

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | The header of the container suite says what each NI case proves and how to start NI-08 and NI-09 |
| Assertions prove approved requirements instead of incidental implementation details | Pass | Row, launcher output, `state.json`, folders and home files are compared. NI-02, NI-04 and NI-06 require the exact stored state, so a kept "previous" would fail them |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | One level helper for four suites; one Grok helper; the existing local model is extended |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Own container and volumes, throwaway keys. NI-02 holds Claude's download open to prove parallel installs. The failing prompt waits for a gate, not for a sleep. Settled rows are awaited |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | NI-03, both rollback paths and the npm store are gone |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | 04a 6 of 6, 04b 1 of 1, 05a 1 of 1, 03f 55 of 55, 06b and 06k pass. Three suites that got only the level mount or text were not run, because they need accounts or a live engine; the report says so. IMP-50 covers the catalog and IMP-44 the types after the last test change |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | Every case maps to a use case |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | GraphQL as the app uses it, the real update pass, a container restart, real vendor installers. The broken Codex copy stands for a version that does not start. The level mount is limited to package behavior; the image checks (05a, 05c-i2) use none |

The recreated container of AC-006 and the released state file were checked once with temporary scripts. That is what the requirements ask for: no durable test for the old copy. The durable proof of both rules is in the unit tests.

## Findings

None open. CR-005 (`Low`, the catalog's "going back") is resolved in `4ac3a41ebc`.

## Follow-ups

- Follow-ups this review added: none in round 2; FU-005 in round 1

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the three files of round 2; round 1's table stands
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes: I reran nothing. The NAS-83 to NAS-89 name check still fails, here and on `personal` (FU-006). No merge, release or deployment is authorized by this review.
