# Implementation Handoff — autobyteus-661 Stage 2, build slice T-3: the core pairing model and its migration

> The current slice is **T-4**: `implementation-handoff-t4.md`. This file is the T-3 handoff (reviewed, CRR-002 Pass; with API/E2E).

## Upstream Artifact Package

- Requirements: `requirements-doc.md` (Approved, SR-001; UC-001…UC-012, REQ-001…REQ-019, AC-001…AC-013).
- Design: `design-spec.md` (Ready; ARCH-REV-004 Pass), with AR-001…AR-006 folded in; build slices T-1…T-6, all inside this ticket (founder, 2026-11-27).
- Behavior-defining supplements:
  - `pairing-contract.md` (current 2026-11-27, incl. §2 `addresses`, decided during T-3);
  - `use-case-spines.md`;
  - the approved Product package `private-network-661` (it governs the T-6 UI, not this slice).
- Architecture review: `design-review-report.md`, `architecture-review-revision-record.md` (ARCH-REV-004 Pass).
- Solution history: `solution-revision-record.md` (incl. the T-3 address decision (b), 2026-11-27).
- Base: `origin/personal` @ 80420a8bf6. Branch `codex/autobyteus-661-private-network`. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network`.
- Commits: **78d8aca27a** (T-3, CRR-001), then **f31a8818e6** and **b59628b4bf** (the CRR-001 fixes, IR-002). **7f723d717b** between them is T-4 part 1 (the caller socket and the gate), reviewed with T-4, not in this round. Not pushed. The ticket folder (this handoff, the revision record, follow-ups.md, `evidence/t3-two-server/`) is not committed.

## Current Implementation Summary

This slice is T-3 of the design's build split: node keys, the peer record and its migration, `PeerPairing` (with the sandbox spine), one signer, one connector and one verifier for every peer sender, the removals, GraphQL, the route table and the docs. The web is adapted to the new API and the switch is gone from it; the new Manage Nodes sections are T-6. Nothing in this slice depends on Tailscale. The private-network caller (T-4) has its field and checks in place but no producer yet.

**Server (`autobyteus-server-ts/src`)**
- `remote-collaboration/pairing/node-key.ts`, `NodeKey`:
  - one Ed25519 key per node, `<data>/remote-collaboration/node-key.pem` (PKCS#8, 0600);
  - created on first use with an exclusive create, so two starts never make two keys;
  - `publicKey()` (base64 SPKI DER), `sign()` (base64url);
  - `verifyNodeSignature()`, `isNodePublicKey()`.
- `channel/peer-request-signer.ts`, `PeerRequestSigner`: the only producer of peer headers. It signs `from\nto\ntimestamp(ms)\nnonce\nMETHOD\npath-with-query\nsha256(body)`; the nonce is 16 random bytes (base64url).
- `channel/peer-connector.ts`, `PeerConnector`: the only owner of the route to a peer. A record without a `machine` is reached directly at its `address`. A record with a `machine` is `unavailable` until the network relay exists (T-4); it is never reached around the relay. `peerRequestTarget` (the base-path rule) moved here from the HMAC module.
- `channel/node-key-peer-verifier.ts`, `NodeKeyPeerVerifier`: the gate's peer credential kind. It refuses when:
  - there is no record or no key;
  - `to` is not this node;
  - the signature is bad;
  - the timestamp is more than 300 s off, or before this node's start;
  - the nonce was used within twice the window;
  - the private-network caller's machine differs from the record's `machine`.

  An unreadable peers file refuses the request instead of failing it.
- `channel/peer-pairing-client.ts`, `PeerPairingClient`: the sender of the pairing messages: `pair`, `pair-accepted` and `pair-rejected` unsigned; `pair-confirm` and `unpaired` signed. It uses the same signer and connector.
- `pairing/peer-pairing.ts`, `PeerPairing`, the only maker of peer records:
  - **Grants:** one use, 10 minutes, kept as a hash in memory, with `forMachine` and `nameForAsker`.
  - **`pair`:**
    - with a grant: paired at once;
    - with a `requestId`: a pending request, at most 20, one per asking node.
  - **Requests:** Accept (store, `pair-accepted`; roll back when A does not take it), Reject, Cancel.
  - **`pair-accepted` on A:** taken only for an outstanding request. A sends a signed `pair-confirm` to the address it asked, and stores B only when the same node answers.
  - **Unpair:** a signed `unpaired` to the peer, best effort, then the record here is removed.
  - **Addresses (contract §2, decision (b)):** A offers `addresses` in its order (max 8). B asks each address's identity route at once (5 s each) and keeps the first that answers with A's node ID; when none does, it refuses `PAIR_ADDRESS_UNREACHABLE` and leaves the grant unused.
  - **Host-gate refusal:** a `pair` refused by B's Host gate becomes `PEER_HOST_REFUSED` (keeps autobyteus-426 REQ-020).
- `settings/peer-store.ts`, `settings/peer-directory.ts`, `domain/peer-node.ts`:
  - the record `{nodeId, name, publicKey, address, machine, account, relation, sandbox?, addedAt}`;
  - the reader is tolerant, the writer exact;
  - `paired` = has a key;
  - Pair again replaces a row in place and keeps its name;
  - `peerKey()` for the verifier;
  - `changeAddress` only for peers paired by plain address.
- The three senders (`peer-client.ts`, `peer-relay-client.ts`, `peer-run-observation-client.ts`) sign through the signer and route through the connector. `peer-client.ts` went from 533 to 508 lines; `fetchNodeId` takes an optional bound.
- **Migration** `app-data-migrations/migrations/peers-to-node-keys/` (id `20261127_peers_to_node_keys`, registered last), with the frozen released classifier `frozen/released-peers-file.ts`:
  - `baseUrl` → `address`; `peerSecret` dropped; `role:"sandbox"` → `sandbox:true`;
  - current rows kept; a row in neither shape fails the file and leaves it byte-identical;
  - `.env`: the `ENABLE_REMOTE_COLLABORATION` lines are removed byte-exactly;
  - writes are atomic and keep the file modes; no backup (D-3).
- **Routes:** `api/rest/remote.ts` adds `/remote/pair`, `/pair-accepted`, `/pair-rejected`, `/pair-confirm` and `/unpaired`, and removes `/remote/peer-pairing-exchanges`. In `node-route-permissions.ts` the three are exempt and listed before the PEER rule; `pair-confirm` and `unpaired` stay PEER.
- **GraphQL** `api/graphql/types/remote-collaboration-settings.ts`:
  - `PeerNodeGql` has `{address, machine, account, relation, sandbox, paired}`;
  - new: `createPairingGrant`, `pairWithNode`, `acceptPairRequest`, `rejectPairRequest`, `cancelPairRequest`, `unpairPeerNode`, `pendingPairRequests`, `outstandingPairRequests`, all owner-only;
  - removed: `remoteCollaborationCapability`, `setRemoteCollaborationEnabled`, `createPeerInvite`, `acceptPeerInvite`, `removePeerNode`; `changePeerAddress` takes `address`.
- **Sandboxes (AR-001):** `sandboxes/sandbox-pairing.ts` has the sandbox make a grant (`own`, `nameForAsker: "host"`) over its owner GraphQL, then pairs with it marked `sandbox`; the sandbox keeps the first host address that answers it from inside its container. `sandbox-manager.ts` no longer has the switch check, `ENABLE_REMOTE_COLLABORATION` in the container environment, or the `SANDBOX_REMOTE_COLLABORATION_OFF` code; it uses `peer.sandbox`.
- **Composition:** `remote-collaboration-services.ts` builds `NodeKey`, signer, connector, verifier and pairing; `capability` and `addresses` are gone. `node-access/domain/credential-verification.ts`: `PeerSignedRequest.privateNetworkCaller?` (set by T-4).
- **Removed:** `settings/peer-pairing-service.ts`, `settings/peer-address-resolver.ts`, `settings/remote-collaboration-capability.ts`, `channel/peer-request-signature.ts`. The `ENABLE_REMOTE_COLLABORATION` predefined setting is gone, and the switch is gone from `PeerGateway`, `PeerClient`, `PeerRelayClient`, `PeerNodeDiscovery` and the provider-relay forwarder.

**Web (`autobyteus-web`)**
- `graphql/` operations and the regenerated `generated/graphql.ts`; `demo/graphql/unreachable-operations.json` updated.
- `stores/remoteCollaborationStore.ts` (`pair`, `unpair`, `address`); `stores/remoteCollaborationCapabilityStore.ts` removed.
- `services/nodeCollaboration/*`: the `pair` step is a grant there, then Pair here. The `turnOnHere`/`turnOnThere` steps are gone and Unpair replaces remove.
- `stores/nodeListStore.ts`, `nodeRowStatus.ts` and `nodeChangeDialogStore.ts`: no switch and no `offHere`/`offThere` states.
- Components: the This-node card has no toggle; the sandbox label reads `peer.sandbox`; step labels updated.
- Error texts: the switch, invite and address-attempt codes are removed.
- Locale keys (en, zh-CN): 12 unused keys removed; the "share a secret" wording became node keys.

**Docs:**
- `node_access_model.md`: NA-5/6/7/9/10/11/14, the vocabulary, NAS-13/19/20/23/45/46 updated, NAS-47…NAS-52 added;
- `collaboration_model.md` CM-12;
- `docs/modules/remote_collaboration.md` (settings, the new Pairing section, GraphQL, senders, gateway);
- `docs/modules/sandboxes.md`, `docs/modules/credential_proxy.md`;
- `GLOSSARY.md` (Peer, Node key, Pairing grant, Pair again; the invite code and peer secret removed);
- `TESTING.md` (e2e pairing), `autobyteus-web/docs/settings.md`.

## Routing Classification (Mandatory)

- Task size: `Large`. Architectural risk: `High` (security model, persisted data migration, contract change). Unchanged from the design.
- Next recipient: `/code_reviewer`.

## Reviewed Behavior Implementation Trace

| Behavior | Where | Proof |
| --- | --- | --- |
| REQ-006 / AC-004: own nodes pair in one click (grant) | `PeerPairing.pair`/`receivePair`; GraphQL `createPairingGrant` + `pairWithNode`; web connector `pair` step | peer-pairing.test.ts NAS-48; two-server e2e RC-03; pairing-settings-resolver.test.ts; nodeCollaborationConnector.spec.ts |
| REQ-006 / AC-005: Pair → Accept / Reject / Cancel, confirm by signed call | `PeerPairing.accept/reject/cancel/receivePairAccepted/receivePairConfirm` | peer-pairing.test.ts NAS-49/50/51, AC-005 |
| REQ-008 / AC-007: pair by plain address (any address, own or teammate) | the same; `addresses` resolution | peer-pairing.test.ts "contract §2" cases |
| REQ-007 / AC-006: signed requests, NA-9's refusals, machine check | `PeerRequestSigner`, `NodeKeyPeerVerifier` | node-key-peer-verifier.test.ts NAS-20…23/36/47; node-access-model.e2e NAS-20…24/36…38; two-server e2e RC-20 |
| REQ-009 / AC-008: Unpair on both sides | `PeerPairing.unpair/receiveUnpaired` | peer-pairing.test.ts NAS-52; two-server e2e RC-19 |
| REQ-012 / AC-011: after the update, Pair again, switch deleted | migration `20261127_peers_to_node_keys`; `PeerDirectory` | peers-to-node-keys-migration.test.ts (founder-like synthesized data); peer-directory.test.ts NAS-23 |
| D-4: no switch | removals listed above | two-server e2e RC-01/RC-02; LRN-1; unit tests |
| AR-001: sandbox spine under node keys | `SandboxPairing.pair` | sandbox-pairing.test.ts; peer-pairing.test.ts NAS-46 |
| AR-003: one signer / one connector for the three senders | `PeerClient`, `PeerRelayClient`, `openPeerRunObservation` | peer-client.test.ts, peer-run-views-client.test.ts, provider-relay-peer.integration.test.ts, remote-run-observations-route.test.ts |
| AR-006 route table | `node-route-permissions.ts` | node-route-permissions.test.ts; node-access-model.e2e NAS-13 |

## Key Files Or Areas

- New: `src/remote-collaboration/pairing/{node-key,peer-pairing}.ts`, `src/remote-collaboration/channel/{peer-request-signer,peer-connector,node-key-peer-verifier,peer-pairing-client}.ts`, `src/app-data-migrations/migrations/peers-to-node-keys/`, `src/app-data-migrations/frozen/released-peers-file.ts`, `tests/helpers/peer-node-keys.ts`.
- New tests: `tests/unit/remote-collaboration/{peer-pairing,peer-directory,pairing-settings-resolver}.test.ts`, `tests/unit/node-access/node-key-peer-verifier.test.ts`, `tests/app-data-migrations/peers-to-node-keys/`.

## Important Assumptions

- The private-network caller (`PeerSignedRequest.privateNetworkCaller`, `PairCaller`) is always `null` until T-4's listener sets it. Every pair in this slice is by plain address (`machine: null`).
- A record with a `machine` is reached only through the network relay (T-4). Until then the connector says "Private Network is not on".
- The migration does not hold back a capability: a failed conversion refuses peers only, and the rest of the node works (design § Persisted Data).
- The verifier checks the record's `machine` against the caller in both directions:
  - a peer paired on the private network is not taken from a plain address;
  - a peer paired by plain address is not taken from the private network.

  This reads contract §1 ("the caller must be this machine") strictly.

## Known Risks

- `pair` is exempt, so an admitted caller can make this node ask up to 8 addresses of its choosing, at once, with a 5 s bound. Each ask is a GET of the fixed identity route, and only the node ID in the answer is compared. Before, the same probing ran only after a valid invite code. Pending requests are capped at 20.
- A grant given to an app that controls both nodes is a bearer secret for 10 minutes. It travels from the window to A's GraphQL and in A's `pair` body to B, and is never logged (the probe fixture redacts `grant`).
- Over a plain address, a stolen node key works from another computer (the known limit, design § Risks).

## Task Design Health Assessment Implementation Check

- No layer was added beyond the design's inventory. One addition: `channel/peer-pairing-client.ts`, a fourth sender for the pairing messages. It keeps `peer-client.ts` under its former size and uses the same signer and connector (AR-003 holds).
- `peer-client.ts` stays over 500 lines (508; it was 533). It was not grown.

## Legacy / Compatibility Removal Check

- No compatibility path:
  - the runtime reads only the new record shape;
  - an old-shape file is refused, not read;
  - no HMAC fallback;
  - the switch value is not read anywhere.
- Removed GraphQL and REST are gone, not deprecated.
- Kept (still used): `REMOTE_REFUSAL.OFF` and its local text, for a host without a remote channel. These are not the switch.

## Persisted Data Transition Check

- Sealed migration `20261127_peers_to_node_keys`:
  - frozen strict classifier of the released row; idempotent; atomic; modes kept; no backup (secrets retired, D-3);
  - the shape inventory and its fixtures are in the migration test header (with and without `peerSecret`, `role: "sandbox"`, `role: null`, absent role, founder-like 3 peers + switch);
  - registered last; the registry-order tests are updated.
- New file: `node-key.pem` (created on first use).

## Environment Or Dependency Notes

- No new dependency.
- Fresh worktree: `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts prepare:source`. The two-server e2e needs `build` and `test:integration:prepare`.

## Checks Run

| ID | Check | Result |
| --- | --- | --- |
| IMP-01 | Server `pnpm typecheck` | PASS (0 production errors; tests at baseline 972/299) |
| IMP-02 | Web `pnpm typecheck` after `codegen:local` | PASS (0 production errors; tests at baseline 85/35) |
| IMP-03 | Server `pnpm test:unit` (unit, app-data-migrations, architecture) | 1096 files / 9167 tests pass. 15 failures in 2 files were edited during the run (old test names in the log); rerun alone: 5 files / 38 tests pass. Architecture tests pass (node-access-boundaries names NAS-47…52; tracked imports; web generated GraphQL current). |
| IMP-04 | Web `pnpm test:nuxt` | 812/815 files. Failures: 2 specs (switch expectations), fixed, rerun pass (3 files / 14 tests). 1 font-size audit failure that is **pre-existing** on 80420a8bf6 and origin/personal (`NodeRow.vue:39` `text-[11px]`, the 581 sandbox label; class unchanged here). Follow-up for T-6. |
| IMP-05 | Clean-env e2e (`env -i`, temp HOME): node-access-model, node-files, peer-host-refused, provider-relay-peer integration | All pass after one string fix (NAS-37 used `removePeerNode`): node-access-model + peer-host-refused 24/24; node-files and provider-relay-peer pass |
| IMP-06 | Two-server e2e (`pnpm build`, `test:integration:prepare`; clean env, temp HOME; proxies capture every request between the nodes) | **61/61 pass** (770 s). Covers RC-01/02 (no switch, unpaired refused), RC-03 (one-click grant pairing, both hold the other's public key, key file 0600, record keys), RC-19 (Unpair: signed `unpaired` sent; dropped on the link, so one side keeps the record and is refused), RC-20 (every captured request: Ed25519 signature, ms timestamp, 16-byte nonce, receiver; no private key in any request), RC-27 (stopped peer, peer that no longer knows alpha), the gate cases (another node's key, unpaired, wrong receiver), file pieces, delegations, run views and the provider relay. A first run failed RC-27 only: the test made epsilon forget alpha by pairing it at an unreachable address, which decision (b) made moot. epsilon now loses its record in its own test-owned file while stopped. Evidence: `evidence/t3-two-server/` (receipt and the five servers' logs; scanned: no private key, credential or grant). |

| IMP-07 | CRR-001 round (commits f31a8818e6, b59628b4bf) | Server typecheck PASS; 55 files / 377 tests pass (architecture, remote-collaboration, sandboxes, node-access, private-network, migration); web typecheck PASS; connector/API/store specs 21/21. Clean-env e2e (node-access-model 23/23 after the phone check named `forNodeId`; peer-host-refused, node-files pass). Two-server e2e on a fresh build: **61/61** (832 s); evidence `evidence/crr-001-two-server/` (scanned: no private key, credential or grant). |

## Frontend Rendered-Result Check

- Not run for this slice. The web change is a removal (the switch toggle, two states, two dialog steps) plus API plumbing; the new Manage Nodes UI is T-6, which carries the rendered checks against VIS-P*.
- The two Manage Nodes browser probes (`tests/e2e/nodes-docker-address-probe.mjs`, `remote-nodes-page-probe.mjs`) still drive the removed switch. They are rewritten with T-6's page and are not run here.
- The other probes' pairing fixture is ported (grant + Pair) and syntax-checked; they were not run in this slice.

## Downstream Coverage Hints / Suggested Scenarios

- Desktop ↔ local Docker node, one click: B keeps `host.docker.internal:<port>` (decision (b); `nodes-docker-address-probe` ND-01 in T-6).
- Pair → Accept across two real servers over HTTP (the unit test covers it in-process; the two-server e2e covers grant, signing and Unpair).
- The migration on a real released data folder copy (synthesized; never the founder's).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The T-6 rewrite of the two Manage Nodes probes.
- Real-network and Tailscale behavior: T-1/T-4.

## Post-merge semantic review — 2026-11-30

- Classification remains **Large / High**, as in the design. Merge `5b4e3d5c56` incorporates `origin/personal` through `918f75425c`; `2ef65ec167` fixes the demo-operation inventory and equivalent rem typography after the merge. These commits are local, not pushed. GraphQL output was regenerated, not hand-merged. No change to intended Private Network behavior.
- At `2ef65ec167`, full web suite: 836 files / 6,467 tests passed; codegen check passed. Electron: 561 passed, 3 failed in `appUpdateErrorClassifier` (known FU-661-08). Server unit: 9,392 passed, 9 skipped, 2 timed out in `os-file-event-probe`; that file passed 4/4 in an isolated rerun. Server/web typechecks passed at existing test-error baselines with zero production errors; the server build passed. Test details and gates: `merge-semantic-check.md`.
- Rendered check for this round: not rerun. The font conversion is size-equivalent; no intended UI interaction change. Existing T-6 visual checks remain in its handoff. The real-product phase C requires explicit coordination and is not yet run.
- Downstream: short semantic source review of the merge and fix; API/E2E semantic review and any further validation, including restore coverage. No release or deployment is implied.
- Source review: **Pass**, CRR-041, bounded merge semantic review at `2ef65ec167`; see `code-review-report-merge.md`. API/E2E remains pending.
