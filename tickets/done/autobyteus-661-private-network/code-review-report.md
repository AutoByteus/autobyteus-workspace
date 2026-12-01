# Code Review Report — autobyteus-661 build slice T-3 (node keys, one pairing model, migration)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-001; REQ-006…REQ-012, AC-004…AC-011)
- Investigation Notes Reviewed As Context: cited lines only
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (incl. T-3 decision (b), 2026-11-27)
- Design Spec Reviewed As Context: `design-spec.md` (Ready; AR-001…AR-006)
- Supplemental Task Artifacts Reviewed As Context: `pairing-contract.md` (§1, §2, §3, §5; History), `use-case-spines.md`
- Relevant Solution Revision IDs: SR-001 (+ T-3 decision (b))
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-004 Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-004
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-001)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review` (round 2); round 1 was a `Full Review` of slice T-3
- Review Scope Evidence: `git diff f31a8818e6~1 b59628b4bf` touches only the CR-001 and CR-002 paths: grants, `receivePair`, `savePairedPeer`, `pair` address search, the GraphQL grant and pair arguments, the sandbox grant, the web connector, API and store, the e2e pairing helpers, and the NA-6, NA-9 and NAS-53 docs. No other spine, owner or data shape changed. Round 1's other checks carry forward.
- Trigger: implementation handoff IR-002 (CRR-001 decisions by the Solution Designer, contract §1/§2/§3 updated)
- Commits reviewed: round 1 **78d8aca27a**; round 2 **f31a8818e6** and **b59628b4bf**. **7f723d717b** (T-4 part 1: caller socket and gate, also `api/rest/remote.ts`, `node-access-gate.ts`, `network-admission*`, `build-studio-server.ts`) sits between them on the branch. It is **not reviewed here**; its review comes with T-4. Round 1 commit 78d8aca27a (base `origin/personal` @ 80420a8bf6). The worktree also holds uncommitted T-4 work (`src/private-network/`, the gate, admission). It is not part of this review; every file was read from the commit.

## Routing Classification Review

- Task size `Large`, architectural risk `High` (security model, persisted-data migration, contract change). Confirmed.
- Selected route: `Implementation Review`; independent review required: `Yes`.

## Review Scope

- Server:
  - `pairing/{node-key,peer-pairing}.ts`;
  - `channel/{peer-request-signer,peer-connector,node-key-peer-verifier,peer-pairing-client,peer-client,peer-relay-client,peer-run-observation-client}.ts`;
  - `settings/{peer-store,peer-directory}.ts`, `domain/peer-node.ts`, `remote-collaboration-services.ts`;
  - the migration, its frozen classifier and registry entry, and the startup handling of a failed migration (`server-runtime.ts:172-190`);
  - `api/rest/remote.ts`, `node-route-permissions.ts`, `credential-verification.ts`, the GraphQL resolver;
  - `sandboxes/{sandbox-pairing,sandbox-manager}.ts`;
  - removals of the switch, invites, HMAC and the address resolver.
- Web: `nodeCollaborationConnector`, `nodeCollaborationApi`, `windowNodeCollaborationConnector`, `remoteCollaborationStore`, and the leftover search.
- Released `peers.json` writers checked: `4c07f5b268` (autobyteus-191), `a20632f9af` (437), `aba07b35e3` (581).
- Exclusions:
  - the T-6 UI;
  - T-4 (listener and caller);
  - the two Manage Nodes probes (FU-661-02);
  - docs, beyond a consistency check of NA-6, NA-9 and NAS-47…52.
  - I reran no checks: the IMP checks ran on the reviewed commit.

## Upstream Behavior And Production-Path Basis Confirmation

- Behavior-basis status: `Confirmed`. Two gaps are found where the approved basis does not define the behavior, CR-001 and CR-002.

| Behavior | Status | Implementation Path Evidence |
| --- | --- | --- |
| REQ-006/AC-004: own nodes, one click | Confirmed, but the A→B address is unresolved (CR-002) | Window → B `createPairingGrant` → A `pairWithNode(address = window's address for B)` → `PeerPairing.pair` → B `receivePair` (grant, address probe) → both records |
| REQ-006/AC-005, REQ-008/AC-007: Pair → Accept / Reject / Cancel | Confirmed; replacing an existing keyed record is undefined (CR-001) | `receivePair` (pending) → `accept` (save, `pair-accepted`, roll back) → A `receivePairAccepted` → signed `pair-confirm` → save |
| REQ-007/AC-006: signed requests | Confirmed | `PeerRequestSigner` → `PeerConnector` → three senders; `NodeKeyPeerVerifier` checks the record key, `to`, ±300 s, not before start, nonce memory 2× window, and the machine both ways. The gate's body-hash check is unchanged. |
| REQ-009/AC-008: Unpair | Confirmed | `unpair`: signed `unpaired`, best effort, then remove; `receiveUnpaired` removes the signing peer |
| REQ-012/AC-011: after the update | Confirmed | Migration; rows without a key → "Pair again"; verifier refuses |
| D-4: no switch | Confirmed | No `ENABLE_REMOTE_COLLABORATION`, `REMOTE_COLLABORATION_OFF`, invite or `peerSecret` left in the server or web source |
| AR-001: sandboxes | Confirmed | `SandboxPairing.pair`: grant on the sandbox, then `pair` with `sandbox: true`. Migrated sandbox rows are removed by the start sweep (`sandbox-manager.ts:183-191`), so none need re-pairing. |
| AR-006: route table | Confirmed | `pair`, `pair-accepted` and `pair-rejected` are exempt; `pair-confirm` and `unpaired` stay PEER |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related | Kind | Actor | Goal | Entry | Shape | Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | REQ-006, AC-004 | User | Owner | Pair two of their own nodes in one click | Manage Nodes connect (connector `pair` step) in the window of a controlled node | Normal | above | Both paired | REQ-006 "one model on every connection" | Supported Normal | Use |
| S-2 | REQ-008, AC-005/007 | User | Another node's owner | Pair → Accept | `/rest/remote/pair` (exempt) | Normal | above | Pending, then Accept | contract §3 case 2 | Supported Normal | Use |
| S-3 | NA-6, NA-9, contract §3/§5 | Contract | Any admitted caller | Ask to pair with any claimed `nodeId` and key | exempt `pair` | Explicit Edge (node access model: "A node ID alone proves nothing") | `receivePair` → pending → owner Accept → `savePairedPeer` | Record of that `nodeId` replaced | `peer-directory.ts` `savePairedPeer` / `assertPairable` | Supported Explicit Edge | Use |
| S-4 | contract History (Leave) | User | Owner | Pair again after a node got a new machine (same node key) | Pair | Normal | same | Record updated | contract History 2026-11-26 | Supported Normal | Use |
| S-X1 | — | Network | — | The `pair-accepted` reply lost after A stored B | — | — | `accept` rollback | B removes A; A keeps B | — | Contrived (infrastructure failure, P6) | Reject |

### Candidate Finding And Mechanism Gate

| ID | Observation | Scenario / Contract | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | A pair (pending + Accept, or a grant) for a `nodeId` this node already holds **with a public key** replaces that record's key. The base guard `PEER_ALREADY_REGISTERED` ("Remove it first to pair again") was removed, and `assertPairable` now refuses only this node itself. | S-3, S-4; NA-9; contract §1 (one record per `nodeId`; Pair again defined for rows without a key and for a machine change, which keeps the same key) | Any admitted caller sends `pair` claiming a paired peer's `nodeId` with its own key | The owner sees "<name> at <address> wants to pair", with nothing saying it replaces the paired node X or that the key differs. `PendingPairRequestGql` has no such field. On Accept, the impostor's key replaces X's: it can act as peer X, and the real X is refused. The grant path replaces the same way, since a grant is not bound to a `nodeId`. | `peer-directory.ts` `savePairedPeer` (diff: guard removed), `assertPairable`; `peer-pairing.ts:178,197,228`; tests cover only replacing a row without a key (`peer-pairing.test.ts:166`, `peer-directory.test.ts:56`) | Promote → CR-001 | Requirement Gap | Replacing a peer's key is a security policy the contract does not state; the old code refused it. |
| C-02 | One-click pairing sends A's `pair` to the **window's** address for B (`plan.target.windowAddress`). The removed `PeerAddressResolver` let A find B among B's own address candidates (base `peer-pairing-service.ts:110`). | S-1 | Owner pairs from the window of a node that cannot reach B at the address the desktop uses | (1) Window bound to a remote node R pairing with this computer's node at `127.0.0.1:<port>`: R sends `pair` to its own loopback and fails, where the base resolver reached it over LAN or Tailscale. (2) Two Docker nodes on this desktop, both published on `127.0.0.1`: each container's loopback is itself, so pairing fails from either window; base reached the other container through its candidates. Decision (b) solved only B→A. | `nodeCollaborationConnector.ts` `pair` step; base `peer-address-resolver.ts`; nodes-docker-address-probe ND-01 covers only the desk window | Promote → CR-002 | Design Impact | The design removed the resolver ("the address now lives in the record") without a source for A→B when the window's address does not work from A. |
| C-03 | Exempt `pair` makes B probe up to 8 addresses chosen by the asker (5 s each) before any owner consent | NA-6 | Admitted caller | Fixed path GET; only the node ID compared; about 8× outbound requests per call; timing can reveal open ports on B's network | handoff Known Risks | Reject as finding | — | Bounded and recorded by implementation; it comes from decision (b). Residual risk for the Solution Designer. |
| C-04 | `accept` rolls back by removing the record when `pair-accepted` fails, even if A stored B (lost reply) | S-X1 | — | — | — | Reject | — | Infrastructure failure, out of scope by default. |
| C-05 | Verifier checks the machine both ways (a plain-address record refuses a private-network caller) | contract §5, NAS-47 | T-4 | No producer yet | `node-key-peer-verifier.ts:90` | Reject | — | Strict reading of the contract, recorded in the handoff and NAS-47. Consistent with the connector routing by `machine`. |
| C-06 | Migration: a row in neither shape leaves `peers.json` unconverted. If the `.env` step succeeded, the status is `SUCCEEDED_WITH_WARNINGS` and it does not run again. | Data Migration Guideline | Hand-edited or corrupt file | Peers refused; the rest works | `server-runtime.ts:172-181` warns only | Reject | — | Every released writer (`4c07f5b268`, `a20632f9af`, `aba07b35e3`) writes rows the frozen classifier accepts, including the trimmed-string and ms-timestamp rules. Other shapes come only from tampering (P6). |
| C-07 | `peer-client.ts` stays over the size budget | — | — | 468 effective lines (493 before) | count | Reject | — | Effective lines are under 500, and the change shrank the file. |

## Structural / Design Checks

| Check | Result | Evidence | Action |
| --- | --- | --- | --- |
| Design health preserved | Pass | One signer, one connector, one verifier, one record writer (`PeerPairing` → `PeerDirectory`) | — |
| Matches supplements | Pass (round 2) | Contract §5 holds: the signed text, headers, refusals and nonce memory match. Contract §1 "Pair again" does not cover replacing a key (CR-001). §3 case 1 has no source for A's address of B (CR-002). | CR-001, CR-002 |
| Spine clarity | Pass | DS-4, DS-5 and DS-6 are traceable; senders → signer → connector → gate → verifier | — |
| Ownership / boundaries | Pass | `PeerPairing` is the only maker of records. Routes are thin (`api/rest/remote.ts` `pairing(...)`). The verifier reaches peers only through `peerKey`. | — |
| Off-spine concerns | Pass | Probing sits behind `probe.fetchNodeId`; the pairing client is the only HTTP sender of pairing messages | — |
| Capability reuse | Pass | Reuses `generateOneTimeCode`/`hashSecret`, the address candidate service and the transport-failure classifier | — |
| Reusable / tight structures | Pass | `StoredPeer` vs `PeerNode`: the key never leaves the directory. `PeerVerificationKey` is narrow. | — |
| Repeated coordination | Pass | The base-path rule is in one place (`peerRequestTarget`) | — |
| Empty indirection | Pass | `PeerConnector` owns the route decision and the base-path rule, with a real second kind coming in T-4. `PeerPairingClient` keeps `peer-client.ts` within budget and adds unsigned sends. | — |
| SoC / file responsibility | Pass | New files are one concern each | — |
| Dependency direction | Pass | The verifier imports the signer's text builder (one signed-text owner); no cycles | — |
| Visible dependencies (P16) | Pass | Everything is built in `composeRemoteCollaboration` and passed in. The resolver's `getProcessRemoteCollaboration()` lookup predates this change. | — |
| Authoritative boundary | Pass | Sandbox pairing goes through `PeerPairing.pair`, not the directory | — |
| File placement | Pass | `pairing/`, `channel/`, `settings/` | — |
| Layout | Pass | — | — |
| Interface clarity | Pass | Separate mutations per action; ids explicit | — |
| Naming / vocabulary | Pass | `address` replaces `baseUrl`; `relation` and `sandbox`; GLOSSARY updated | — |
| Duplication | Pass | — | — |
| Patch-on-patch | Pass | — | — |
| Dead code | Pass | Switch, invite, HMAC and resolver removed; `loopbackInContainer` moved to its remaining user | — |
| Tests aligned | Pass, with a gap | Pairing, verifier, migration and route tests are named by NAS/AC. No test covers replacing a keyed record (CR-001). | Add with CR-001 |
| Fixtures / helpers | Pass | `tests/helpers/peer-node-keys.ts` | — |
| No stale tests | Pass | Switch and invite tests removed. The Manage Nodes probes are FU-661-02 (T-6). | — |
| API/E2E readiness | Pass, after CR-001/CR-002 | Two-server e2e 61/61; Pair → Accept across real servers still open | — |

## Source File Size And Structure Audit

| File | Before | After | >500 | Delta | Classification |
| --- | --- | --- | --- | --- | --- |
| `server-settings-service.ts` | 483 | 478 | Pass | −5 | Pass |
| `channel/peer-client.ts` | 493 | 468 | Pass | −25 | Pass |
| `channel/peer-gateway.ts` | 409 | 406 | Pass | −3 | Pass |
| `pairing/peer-pairing.ts` | 0 | 345 | Pass | new | one owner (pairing) |
| `sandboxes/sandbox-manager.ts` | 329 | 323 | Pass | −6 | Pass |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No compatibility mechanisms | Pass | Old-shape rows are refused, never read; no HMAC fallback |
| No legacy retention | Pass | — |
| Dead code removed | Pass | — |
| Persisted-data decision followed | Pass | Sealed migration with a frozen classifier, atomic writes, modes kept, no backup (D-3); `.env` line edit is byte-exact (CRLF/CR/LF, `export`, last line without newline) |
| No dual reads/writes | Pass | — |
| Transition mechanics match design | Pass | Registered last; a failure warns and startup continues (`server-runtime.ts:176-181`) |

## Docs-Impact Verdict

- Docs impact: `Yes`. NA-6, NA-9 and NAS-47…52, the collaboration model, the module docs and GLOSSARY are updated consistently with the code.
- CR-001 and CR-002 will each need a contract or NA line once decided: a key change on re-pairing, and A's address of B in case 1.

## Review Scorecard

- Overall: 9.38 / 10 (average; not the decision rule)

| # | Category | Score | Why | Weak | Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine | 9.4 | DS-4…DS-6 are clear; A→B address source defined (CR-002) | — | — |
| 2 | Ownership & Boundaries | 9.4 | One signer, connector, verifier and record maker | — | — |
| 3 | API / Interface | 9.3 | Explicit mutations and messages; the grant is bound to its node and answers B's addresses | — | — |
| 4 | SoC & Placement | 9.3 | One concern per file | — | — |
| 5 | Shared-Structure Tightness | 9.3 | Narrow key view; the key never leaves the directory | — | — |
| 6 | Naming | 9.3 | `address`, `relation`, `sandbox`, node key | — | — |
| 7 | API/E2E Readiness | 9.2 | 61/61 two-server run; strong unit coverage | Pair → Accept across real servers not yet run | API/E2E |
| 8 | Runtime Correctness & Behavioral Fidelity | 9.3 | Signing, nonce, window, migration and sandbox are correct; key takeover refused (CR-001); A finds B's address (CR-002) | The address search waits for all probes (≤ 5 s) | — |
| 9 | No Legacy | 9.5 | Clean cut | — | — |
| 10 | Cleanup | 9.4 | Complete removals | — | — |

## Findings

No open findings. Both are resolved in IR-002 and checked against the Solution Designer's decision (contract §1 key rule, grant `forNodeId`, grant answer `addresses`; solution-revision-record 2026-11-27).

- **CR-001: resolved (option a).**
  - `createGrant` requires `forNodeId`, and `receivePair` refuses a grant presented by another node (403 `PAIRING_GRANT_INVALID`).
  - `receivePair` refuses a different key for a `nodeId` held with a key (409 `PEER_KEY_CONFLICT`). It does so before probing and before any pending request, with or without a grant.
  - `PeerDirectory.savePairedPeer` refuses the same, so Accept, A's own save, `pair-accepted` and sandboxes cannot replace a key either. The same key renews the record, and a row without a key takes one (Pair again).
  - The sandbox grant names the host.
  - Tests: NAS-53 in `peer-pairing.test.ts` and `peer-directory.test.ts`. Docs: NA-9 key rule, NAS-53.
- **CR-002: resolved.**
  - The grant's answer carries B's ordered `addresses`.
  - `pair` with a `nodeId` asks the window's address and then those, all at once with 5 s each, and uses the first that answers as B. When none does: `PEER_UNREACHABLE`, nothing sent.
  - The connector passes `forNodeId` (`plan.here.nodeId`) and the addresses, and both e2e helpers do too.
  - Test: "CR-002 one click…". Doc: NA-6 states the probing bound.
- **Round-2 observations (not findings):**
  - With a `nodeId`, the address search swallows a Host-gate refusal into `PEER_UNREACHABLE`. The window's own address passes B's Host gate (the window already uses it), and B's listed addresses are its own, so the `PEER_HOST_REFUSED` wording (426 REQ-020) is not reachable in practice there. The typed-address path keeps it.
  - `answeringAddress` waits for every probe (≤ 5 s) rather than returning as soon as earlier ones settle. Bounded; noted for T-6 UX.

## Follow-ups

- Follow-ups this review added: None. FU-661-01 and FU-661-02 are already recorded by implementation and correctly scoped.

## Classification

- None: the review passes. Round 1's CR-001 (Requirement Gap) and CR-002 (Design Impact) were decided upstream and implemented.

## Recommended Recipient

- `/api_e2e_engineer` for T-3; `/implementation_engineer` gets an informational notice.

## Residual Risks

- The exempt `pair` probes up to 8 addresses the asker chooses before any consent (C-03). It is bounded; the Solution Designer may want this recorded in NA-6 or the design Risks.
- Over a plain address, a stolen node key works from another computer (known limit, design Risks).
- The grant is a 10-minute bearer secret on plain HTTP between the window and B and from A to B, and it is not bound to a `nodeId`. CR-001's decision should cover the grant path too.
- The verifier's machine check has no producer until T-4.

## Latest Authoritative Result

- Review Decision: `Pass` (round 2, Targeted Delta Review)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.38 average; every category 9.2–9.5.
- Recommended Recipient: `/api_e2e_engineer`
- Notes:
  - Not reviewed here: the branch head includes 7f723d717b (T-4 part 1). Executable checks at b59628b4bf therefore run that unreviewed code too; its review comes with T-4.
  - Still open for API/E2E: Pair → Accept across two real servers, one-click pairing from a window bound to a remote node or between two Docker nodes (CR-002 scenarios), NAS-53 over HTTP, and the T-6 rewrite of the Manage Nodes probes (FU-661-02).
