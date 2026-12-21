# API/E2E Test Review Report

## Review Meta

- Review Round: 1
- Trigger: API-REV-003, Pass
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md), SR-007
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md), SR-008
- Supplemental Task Artifacts Reviewed As Context: `evidence/API-R3.txt`, `evidence/API-R3-node.txt`, `evidence/IMP-44.txt`, `evidence/IMP-50.txt`
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md), ARCH-REV-006
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md), IR-003
- Original Code Review Report: [code-review-report.md](code-review-report.md), `CRR-004`
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-005`
- Coverage Investigation: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Execution Coverage Report: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- API/E2E Revision Record Reviewed As Context: [api-e2e-revision-record.md](api-e2e-revision-record.md)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: Pass at `5952c3f077`; evidence in `6759bb4f6a`
- Final Validation Confidence: 96.1%
- Prior unresolved test-review findings rechecked: none
- Project testing guideline(s) applied: `TESTING.md`, `TEST-CATALOG.md`; no conflict. One stale phrase in the catalog is CR-005
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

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

## Proportional Test-Code Checks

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

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-005 (`Low`, does not block) | `TEST-CATALOG.md:145`, group runtime-management | The group still lists "going back" among what its tests prove. REQ-012 removed it, and no such test is left. My search in `CRR-004` did not include this file | Delete "going back, " | Implementation, together with CR-003 and CR-004, before the merge |

## Follow-ups

- Follow-ups this review added: FU-005, the container suite's default image

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: all in the table above
- Unresolved finding IDs: CR-005; CR-003 and CR-004 from the source review. All are `Low` text or import cleanups
- Recommended Recipient: `/delivery_engineer`
- Notes: I reran nothing. 06d fails on one test title (NAS-80) that this ticket did not touch; it is corrected in `origin/personal` and must pass after the integration. No merge, release or deployment is authorized by this review.
