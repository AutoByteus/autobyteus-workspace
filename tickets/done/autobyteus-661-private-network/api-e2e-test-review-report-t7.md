# API/E2E Test Review Report — autobyteus-661 slice T-7 (the access code)

## Review Meta

- Review Round: 1
- Trigger: API/E2E API-REV-007 Pass (93%), with CRR-015 and CRR-016 folded in.
  - Evidence commits: 025024419c (node, CLI, desktop, Docker test image) and 17cb3dc5b8 (launcher).
  - Windows (TESTING Rule 11): runs 46385497999 and 46390392083, green.
- Durable test change: commit a20ec0fe2d (local, not pushed). Docs and evidence in 8291403f72 (`tickets/` only).
- Context: `code-review-report-t7.md` (CRR-014…016 Pass); T-3's Unpair (`unpaired`, NAS-52)
- Current Code Review Revision ID: `CRR-017`
- Project testing guideline(s) applied: `TESTING.md`, including the new Rule 11 (Windows runs named in the report: they are). No conflict.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

| Durable Test Path | Change | Scenario | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/sandboxes/sandbox-live.e2e.test.ts` (SBX-05) | Updated | AC-003 of autobyteus-581: a host unpairs a running sandbox, and its next call is refused before any provider call | Stale since T-3 (gated test, not run then). The refusal now comes from the sandbox, which no longer holds the host as a peer after the signed `unpaired`. |

The probes in `probes/api-e2e-t7/` are evidence, not durable tests.

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Assertion proves the requirement | Pass | It now expects `RELAY_PEER_UNAVAILABLE` with "is not a paired peer of this node", the product's own refusal text (`provider-relay-peer-forwarder.ts:100`). Still asserted: no relayed (C5) line after Unpair (`activity().length` unchanged), destroy cleans up, no container left. The requirement, "refused before any provider call", is still proven. |
| Not weakened to pass a wrong result | Pass | The changed expectation follows the approved T-3 behavior (NAS-52: Unpair is told to the other node). It is more specific than before (code plus message), and the assertion message carries the errors. |
| Names and header | Pass | The header line explains the T-3 cause |
| Real trigger | Pass | The host's real `unpairPeerNode`, then a real turn on the sandbox |
| Stale tests | Pass | The stale expectation is removed, not kept beside the new one |

## Findings

None.

## Follow-ups

- None added. API/E2E's O-T7-1 (a node started on one LAN IP cannot be set up through that address until its network is allowed: NA-3, not T-7) and O-T7-2 (`new-container`'s "Next step" line before the code) are in their report for the Solution Designer. The two vault keys to renew (GitHub test token, OpenAI) are the founder's.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: `autobyteus-server-ts/tests/e2e/sandboxes/sandbox-live.e2e.test.ts` (a20ec0fe2d)
- Unresolved finding IDs: none
- Recommended Recipient: `/delivery_engineer`
- Notes:
  - a20ec0fe2d and 8291403f72 are local only.
  - The T-6 commits on the branch are not part of T-7's evidence or review.
