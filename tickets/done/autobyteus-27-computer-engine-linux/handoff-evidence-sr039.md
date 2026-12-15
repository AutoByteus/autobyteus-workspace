# autobyteus-27 · DEC-038 · RLY-06 restart stage: the test host came back on another port (SR-039)

- **Classification:** Evidence Decision. Decided by the Solution Designer within the founder's direction (low risk). Requirements and design are unchanged.
- **Asked by:** /api_e2e_engineer. In attempt 2 (W d63fe6cdb8), RLY-01…05 passed, including RLY-02's five creations. RLY-06 stages 1 ("first start") and 2 ("after stop and start") passed with real relayed replies. Stage 3 ("after the node's restart") produced `turn {completed: true, errors: [], replied: false, upstream: [], relay: []}`, while pairing was intact.

## Cause (established by reading the code and the run's own logs)

1. **The host changed port across the restart.** rly-node-output-1.log:11/179 listens on `127.0.0.1:35393`; rly-node-output-2.log:12/102 listens on `127.0.0.1:35371`. `EngineTestNode.start` (tests/e2e/computers/helpers/engine-test-node.ts:95–109) passes no `port`, and `startBuiltTestServer` then reserves a new one (test-support/live-e2e/test-runtime-bootstrap.mjs:314, `options.port ?? await reserveLoopbackPort()`).
2. **A kept computer pairs only on its first start.** computer-kept.ts:331–336 runs `connect` + `pair` only while `record.node.nodeId === null`. On later starts, the computer's node keeps the host peer it saved at the first pairing, including the address it reached the host at (port 35393). Nothing in a later start re-pairs or moves that address. `followAddress` (:327) handles only the computer's own port moving.
3. **So the relayed call went to a port nobody listens on.** `ProviderRelayPeerForwarder` (credential-proxy/provider-relays/provider-relay-peer-forwarder.ts:90–102) sends through the peer relay client to the stored host address and gets `unreachable`, which becomes `RELAY_PEER_UNREACHABLE`. The host's relay never saw the call (`relay: []`), and the scripted provider saw nothing (`upstream: []`). The relay seam was applied in both host processes (one `RELAY_SEAM_APPLIED` line in each log), so the seam is not the cause.
4. **The product's restart keeps the port.** The desktop app always serves on `PRODUCTION_EMBEDDED_SERVER_PORT = 29695` (autobyteus-web/shared/embeddedServerClientEndpoint.ts:2). electron/main.ts:48 asserts it is free; it does not move it. A server deployment keeps its configured port. AC-011's "node's restart" is therefore a restart at the same address, which is what the test header already says: "it stays paired, with the same node ID and address" (relay test :23).

The restart stage tested a scenario the product does not produce. It is a harness defect, not a product finding and not caused by SR-036/037.

Not established: whether the user would see the relay-unreachable refusal in that turn. Only non-diagnostic ERROR frames were counted, and the frames were not kept. Recorded in FU-27-12, not proven either way.

## Decision DEC-038

1. **Fix the harness (API/E2E owns the test).** RLY-06's restart brings the host back on its previous port, as the desktop app does. Pass the earlier port to `startBuiltTestServer` on that restart, as an opt-in for RLY-06 or by `EngineTestNode` remembering its port; API/E2E chooses. If the other restart cases (computer-engine-live :518, shared-kept :689/796/817/827) would change behaviour, keep it opt-in so their recorded results stay valid. Assert in RLY-06 that the restarted host's URL equals the first one, so a port change cannot pass silently again.
2. **Rerun from RLY-06:** RLY-06, then RLY-07 and item 5's remaining paired-computer parts. RLY-01…05 from attempt 2 stand and are reused. The standing rules apply: stop on any new unexplained result.
3. The test change goes through the normal proportionate code review of API/E2E test code after your round.

## Records

- investigation-notes L54; requirements-doc DEC-038; solution-revision-record SR-039.
- follow-ups FU-27-12 (Low, not urgent; sent at ticket exit): a kept computer keeps the host address from its first pairing. If the host's port or address changes later (a configured server port changed, or a host whose LAN IP changes when the computer reached it by LAN IP), relayed turns and peer calls go to the old address until the computer is deleted and created again. Also unknown: whether such a refusal reaches the user.
