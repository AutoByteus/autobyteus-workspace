# Coverage investigation · autobyteus-136 / Task 98 Round 28
2026-12-20 · Small / Low · 160544bea6 → e6e2ca9a7a move → 3198f11ab7 cleanup → review a865ced539. S = autobyteus-server-ts.

## Independent Group Pick
Recorded before opening the implementation handoff. Root AGENTS.md, TESTING.md, S/AGENTS.md and TEST-CATALOG.md unchanged since Round 27. Compared both diffs and approved E9. Searched across layers for changed helper paths, removed exports and hook, URL error and admission behavior. Ran pnpm test-catalog:files for groups below.
- **node-access / remote-access**: keep E9 migrated ip-address-ranges and url-normalization tests (only imports change), server-address-candidate-service, network-interface-classifier, node-network-service, client-facing-url-resolver, paired-phone-host, pairing-auth-service, pairing-url-policy, remote-access-host-gate, vpn-facts. Include listen-address. Keep phone-access-running-routes (QR and LAN policy, enrollment, network settings). Add scratch compiled REST checks specifically for invalid URL code/message at the simplified catch; verify valid normalization and endpoint suffixes. No permanent duplicate needed for this ownership refactor.
- **memory-sync / computers**: memory-sync-api real GraphQL/REST local hub, node-desktop-routes owner/phone streams and revocation. No actual desktop, provider or external account needed. **phone** client behavior unchanged.
- **remote-collaboration / migrations**: keep peer-pairing, peer-directory, peers-to-node-keys regression for normalized addresses. Include built pairing-requests-real-servers for actual peer HTTP round trips and directory state.
- **others**: per-commit output, graph, exports, typecheck, architecture evidence, conversation-order and web guard coverage. All other groups unaffected: no route, storage, schema, policy, UI or shared setup change.

## Union and environment
SR-001–003, E1–17, ARCH-REV-001, IR-001, CRR-001. AR-001 resolved in records as FU-002. No behavioral supplement, earlier API round or merge. Include implementation's tracked-imports evidence and additional listen-address cases, per-commit diagnostics and invariant coverage. Reuse unchanged product outputs per policy, not SD-01 or architecture trials. No legacy or persistence transition. No permanent assertions removed.
Root and S manifests, suite setup and compiled route: one worker, serial commands, env -i, scratch HOME/TMPDIR, offline Corepack, private network namespace with only loopback. Fresh app data per test, fake RFB endpoint and test credentials. Peer test uses three test-owned child processes of built dist/app.js with individual data directories and loopback ports. No user nodes, data or live providers. Keep filtered evidence, remove scratch.
| ID | Trace | Plan |
|---|---|---|
| API-01 | UC-001–003 REQ-001–004 AC-001–003 | Reconcile IMP-01–10: two-stage output, builds, gate and test evidence. Record FU-003 separately, no timeout changes. |
| API-02 | UC-002/003 REQ-002/004 AC-003 | E9 remaining 3 ungated Vitest routes, verify exact inventory vs both non-E2E results. |
| API-03 | UC-002/003 REQ-002/003 AC-002/003 | Supplement IMP-04d direct checks with Fastify injection into built pairing endpoint; invalid and valid inputs, compare normalized endpoint paths. |
| API-04 | UC-003 REQ-002/003 AC-003 | Vitest peer pairing across built test nodes. |
| API-05 | UC-001 REQ-001/004 AC-001/003 | Ticket graph and replaced edges, localization guard and audit; reuse IMP-09b web boundary. |
