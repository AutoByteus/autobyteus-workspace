# API/E2E Test Review Report — autobyteus-661 slice T-4

T-3's test review stays in `api-e2e-test-review-report.md` (CRR-003). This file is slice T-4's.

## Review Meta

- Review Round: 2 (re-review of T4-TR-001)
- Trigger: round 1 was API-REV-002 (3440fec6a6); round 2 is API-REV-003, the fix in 92bcda93b6 (documents in 0fffb7cabf)
- Requirements / design / contract as context: REQ-003…REQ-005, REQ-018, AC-003; DS-2, DS-3, DS-6; contract §1, §2, §3, §4, §5; NAS-47, NAS-54
- Original Code Review Report: `code-review-report-t4.md` (CRR-005 Pass)
- Code Review Revision Record: `code-review-revision-record.md`; Current Revision ID: `CRR-007`
- Coverage Investigation / Execution Report: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`; API/E2E Revision Record: `api-e2e-revision-record.md` (API-REV-002)
- API/E2E Result: Pass; confidence 95%
- Prior unresolved test-review findings rechecked: none
- Project testing guideline(s) applied: `TESTING.md` (built-server e2e, test-owned data and ports, gated live checks), plus the project's own convention in `tests/integration/private-network/local-network-mdns.integration.test.ts`. That test is gated, and it uses the test-only type `_autobyteus-test._tcp`, "so no AutoByteus node is announced on the network". No conflict with this skill.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

Commit 00b867adf5 holds only ticket reports and evidence; it is not reviewed as durable test code.

| Durable Test Path | Change | Related Scenario / Requirement | Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/private-network/private-network-two-server.e2e.test.ts` | Added | PN-01…PN-08: contract §1 `provides`, NAS-54, AC-003/REQ-005, §3 cases 1 and 2 over the private network, NAS-47, DS-6 | Private Network between two built servers with a stand-in program (extension + relay) | 468 lines, one surface, cases in order |
| `autobyteus-server-ts/tests/helpers/fake-network-relay.ts` | Updated | DS-6 | `closeTunnels()`, so a step can prove it opens its own tunnel | 3 lines |

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names | Pass | PN-01…08 are named by contract, NAS and AC IDs; the header explains the stand-ins and the test network |
| Assertions prove requirements | Pass | `ctx.privateNetwork` equals the node's real socket and port. The second provider stays Off and is refused On. The relay route gives 200/`no-store`, phone 403 (a real phone credential), 401, 502 and 409. Info gives Fastify's exact 404 unless visible on that network. Found reports mine vs someone else's, leaves out the machine without a node, and never asks offline machines or itself. Records keep machine, private address and account. NAS-47: refused from another machine, taken from machine-a, refused on the TCP port. Pair → Accept keeps the machines. Each sender's tunnel opens through the right relay. |
| Fixtures and helpers reuse | Pass | `buildTestPackage`, `startFakeNetworkRelay`, `PeerRequestSigner` and the launch-credential helper; the signed test catalog follows the 516 pattern |
| Isolation and determinism | Pass (round 2; round 1: Fail, T4-TR-001) | PN-03 (lines 333–341) allows B's local network and turns on "Visible on my local network". B is a real server, so its real `LocalNetworkAnnouncer` then publishes `_autobyteus._tcp`, the **production** type, with this computer's name on the developer's or CI machine's real LAN until line 341 turns it off. Any AutoByteus node browsing that LAN (the founder's, with its Nodes tab open) can list this test node under "Found on your local network". The test is ungated and part of the whole server E2E suite (API-T4-03). This contradicts the project's own gated mDNS test, which avoids announcing a real AutoByteus node. |
| Large file coherent | Pass | One surface; the in-order cases are stated |
| No stale, disabled or compatibility-only tests | Pass | PN-08 is gated on the scripted AGY runtime, as the two-server suite is |
| Coverage agrees with evidence | Pass | Gated 8/8; ungated 7 plus 1 skipped; whole E2E suite 587 |
| Fixtures exercise established scenarios | Pass | The stand-in extension and relay play the program that T-2 will provide (the design's stand-in direction for T-4). Everything on the node side is the product. |
| Real trigger, no unreal setup | Pass | Owners act through GraphQL and REST; peers arrive through the caller socket with the caller line, as the program will deliver them |

## Findings

No open findings.

- **T4-TR-001: resolved** (92bcda93b6, option (a)).
  - PN-03 no longer allows B's local network or turns on "Visible on my local network", so no test makes a real server announce `_autobyteus._tcp`.
  - Kept: the `LOCAL_NETWORK_NOT_ALLOWED` refusal, plus a check that `nodeVisibility.localNetwork` stays false.
  - "Visible off: gone at the next look" now uses the private switch; info is Fastify's exact 404 again over the private network and on B's TCP port.
  - The header and a comment state why, and point to `node-info.test.ts` and the gated mDNS test.
  - No remaining `localNetwork: true` that succeeds, and no local-network allow, in `tests/e2e`.
  - Rerun: gated 8/8; ungated 7 passed and PN-08 skipped; typecheck at baseline.

Non-blocking note kept from round 1: PN-06 shows "never reached directly" by the relay not being asked; the unit connector test covers the no-direct rule.

## Follow-ups

- Follow-ups this review added: none. API/E2E's observation (the Nodes API's `unreachableReason` is null for "Private Network is off" on a private-network peer) is for T-6's Manage Nodes design. It is in their report for the Solution Designer.

## Latest Authoritative Result

- Result: `Pass` (round 2)
- Changed durable test paths reviewed: `tests/e2e/private-network/private-network-two-server.e2e.test.ts` (3440fec6a6, 92bcda93b6); `tests/helpers/fake-network-relay.ts` (3440fec6a6)
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes: slices T-1, T-2, T-5 and T-6 are still to come inside 661; delivery for this slice follows the Solution Designer's plan for the whole ticket.
