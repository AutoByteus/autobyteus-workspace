# API/E2E Test-Code Review — autobyteus-737, round 2 (API-REV-002)

## Review Round Meta

- Entry point: test-code review after API/E2E passed (API-REV-002, Pass, 95%). Large / High.
- Commit: `d9a1e01bc4` (local, not pushed), on `c674576c49`. The only durable test change is `autobyteus-server-ts/tests/e2e/private-network/private-network-two-server.e2e.test.ts` (+77). The rest of the commit is reports, evidence and probe scripts under the ticket folder.

## Durable test change

| Item | Result |
| --- | --- |
| `switchProvider(node, from, to)` | **Correct.** It installs the target when needed, turns one provider off and the other on (the server allows one on per role), and waits for `enabled && ready`. |
| PN-09, NAS-47 by provider (AC-014, REQ-013) | **Correct, and the variable is isolated.** Both stand-ins share one server part and the node's one stand-in file (`private-network-test-network.ts` L52–67, L81), so the caller line (machine-a) is identical either way. Only the provider that B's listener stamps differs. So the `401 NODE_CREDENTIAL_INVALID` proves the provider check, not a machine mismatch. The test first asserts `200` through the same path, and asserts `200` again after switching back. It also asserts that both records keep `pn-standin`. |
| PN-10, "`<name>` is not on" (AC-017, REQ-016) | **Correct.** The scripted agent's `delegate_task` answer contains "Network Stand-in is not on", which is the catalog name for the route's provider, as the connector resolves it. `relayA.asked` is unchanged, which proves the connector refuses before the relay. Availability is `PEER_UNREACHABLE`. With the provider on again, B is reached. It reads the run's own stream with the shared `agentStreamFramesOf`/`waitConnected` helpers, the current frame shape after 688. It is gated like PN-08 (`agy`). |
| Header case list | Updated for PN-09 and PN-10. |

## Evidence checked

- `r2-two-server.log`: 9 of 10 pass. The failure is PN-08's `getRunProjection` ("Cannot query field"). The base `8f0de7ddeb` file has the same call, so it is a base red and correctly not this ticket's (FU-737-02).
  - A note for the follow-up: the sibling suites read history through the alias `getRunProjection: agentRunHistoryPage(agentRunId: …) { conversation: frames }` with `historyEntriesOfFrames`. PN-08 was missed by that sweep, and the same alias is the likely fix.
  - PN-10's "reached" step keeps the delegation through the relays covered meanwhile.
- `released-shape-probe.json`: both migrations `SUCCEEDED`. The extension is listed as `private-network-tailscale`, installed 1.0.0, on, ready, with an update available, and `state/` is byte-identical. After the 1.1.0 update, `autobyteus-tailscale` 0.2.0 is installed and `state/` is kept. This covers AC-012, AC-016 and design checklist item 9.
- The browser probe: the six cases pass. The overall "Fail" comes from page errors in the stand-in desktop shell (`nodeStore.ts:203`), which 737 does not touch.
- Your note on `#network-providers` agrees with my CRR-001 hold: there is no scroll, and the group is in view at 1440×900. It is not a blocker.

## Nits (no action required)

- `switchProvider` calls `extension(node, to)` twice in its first condition. One read would do.
- PN-09 and PN-10 remove `pn-standin-two` only on success. A mid-test failure leaves the second provider on, so later cases fail for that reason too. A `try/finally` would keep a failure local.

## Findings

None.

## Latest Authoritative Result

- **Pass** (CRR-002). Next: `/delivery_engineer`.
- **Open for delivery:**
  - the held RELEASE.md (DEC-737-12);
  - the repository rename, the program and extension releases and the catalog run, in the order app → catalog (DEC-737-13);
  - the renamed Windows hand-over workflow's pull request run;
  - the real-tailnet update on the founder's nodes;
  - FU-737-02 to send with the ticket's result.
