# API/E2E Test Review Report — autobyteus-661 slice T-3

## Review Meta

- Review Round: 1
- Trigger: API/E2E round 1 (API-REV-001) Pass. One durable test file was added in 39d52539b7.
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-006, REQ-008, AC-005, AC-007)
- Investigation Notes Reviewed As Context: N/A
- Solution Revision Record Reviewed As Context: CRR-001 decisions (2026-11-27)
- Design Spec Reviewed As Context: `design-spec.md` (DS-4, DS-5)
- Supplemental Task Artifacts Reviewed As Context: `pairing-contract.md` §1 key rule, §2, §3; `node_access_model.md` NAS-49…NAS-53
- Architecture Review Revision Record Reviewed As Context: N/A
- Implementation Revision Record Reviewed As Context: IR-002
- Original Code Review Report: `code-review-report.md` (CRR-002 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001)
- API/E2E Result: Pass, run at b59628b4bf. That commit includes 7f723d717b, T-4 part 1, which is not yet code-reviewed. The new file also passes 5/5 at a40c8b4766.
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: none
- Project testing guideline(s) applied: `TESTING.md` (built-server e2e, test-owned data roots and ports, the launch credential helper, Rule 9). No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Commit 048f6bb1f1 holds only ticket reports, evidence and temporary probes under `tickets/`. It was not reviewed as durable test code.

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/remote-collaboration/pairing-requests-real-servers.e2e.test.ts` | Added | AC-005, AC-007, NAS-49, NAS-50, NAS-53; contract §1 key rule, §3 case 2 | Pairing by request, and the key rule, across three built servers over HTTP | 5 cases in order on the same three nodes |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names | Pass, one label slip | PRQ-01…05 are named by AC and NAS, and the header lists every case. PRQ-03 (Cancel, then the later Accept refused as withdrawn) is labelled NAS-51, but in `node_access_model.md` NAS-50 is the withdrawn-request scenario and NAS-51 is the forged acceptance. The same slip is in the header's "NAS-49…NAS-51". It does not affect what the test proves (see note). |
| Assertions prove requirements | Pass | Nothing is stored until Accept. Both sides hold `teammate` with the **other node's actual key**, read from its `node-key.pem` and checked against its own key. Signed requests work both ways (`peerNodeAvailability`). Reject gives `declined` and nothing stored. Cancel: the Accept is refused and B's record is rolled back. NAS-53: 409 `PEER_KEY_CONFLICT` with and without a grant, record unchanged, no pending request. A grant from another node is refused 403, raw and through Pair. The same key renews the record once, and a second use is refused. |
| Fixtures and helpers reuse repetition | Pass | `gql`, `peers`, `pending`, `outstanding`, `availability`, `storedRecord`, `rawPair`, `nodePublicKey` and `foreignKey` are used across cases. Launch follows the suite's built-server pattern and `builtServerLaunchEnvironment`. |
| Isolation and determinism | Pass | Test-owned temporary root, free loopback ports and a minimal environment. Teardown stops the servers and removes the root. The cases share the nodes on purpose and state that they run in order (it costs one 3-server start); each case's preconditions follow from the previous one's asserted end state. |
| Large file coherent | Pass | 242 lines, one surface |
| No stale, disabled or compatibility-only tests | Pass | — |
| Coverage agrees with investigation and evidence | Pass | API-01/02 log: 5/5 (run 1 failed only on its own name expectation, which was fixed to the documented "keeps its name") |
| Fixtures exercise an established scenario | Pass | The NAS-53 impostor is a raw `POST /rest/remote/pair`, which any admitted caller can send (the route is exempt, NA-6). That is the governing contract, not a test-only path. |
| Real trigger, no unreal setup | Pass | Owners act through their GraphQL (the Nodes page's API), and the impostor through the exempt route. Reading `node-key.pem` and `peers.json` only checks results after the real actions; it sets nothing up. |

## Findings

None that need a fix round.

- Note for delivery or the next test change: in the PRQ-03 title and the header, NAS-51 should read NAS-50 (the withdrawn-request scenario). It is a label correction only.

## Follow-ups

- Follow-ups this review added: None.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/remote-collaboration/pairing-requests-real-servers.e2e.test.ts`
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes:
  - Every check ran with 7f723d717b (T-4 part 1), which is not yet code-reviewed; its review comes with T-4.
  - Build slices T-1, T-2 and T-4…T-6 are still to come inside this ticket: delivery for 661 is per the Solution Designer's plan for the slices.
