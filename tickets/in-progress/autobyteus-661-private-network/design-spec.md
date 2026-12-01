# Design Spec — autobyteus-661, Stage 2: Private Network (Tailscale first) and local-network discovery

## Solution And Approval Basis

- Solution revision: SR-001 (requirements approved; D-1…D-6).
- Requirements: `requirements-doc.md`, approved 2026-11-26/27 under the founder's rule ("validate each use case based on your data flow spine; if it works, it's approved"); UC-001…UC-012, REQ-001…REQ-019.
- Behavior-defining supplements:
  - [pairing-contract.md](pairing-contract.md) (current 2026-11-27);
  - [use-case-spines.md](use-case-spines.md) (the walk);
  - the Product package private-network-661, approved and final: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/private-network-661/ui-ux-spec.md` with VIS-P1…P6, N, L (DC-091…DC-106); the Manage Nodes and card UI in T-6 follow it;
  - Stage 1's extension contract (`tickets/done/autobyteus-516-extensions/extension-contract.md`).
- User approval of the design: **obtained under the founder's standing rule** (ARCH-REV-001 revisions within the same direction; no behavior change) (2026-11-27: "Always start with the contract and validate each use case based on your data flow spine. If it works, then it's one approved."). The contract was updated first, UC-001…UC-012 were walked (use-case-spines.md) and the premises checked. The parts that rest on real Tailscale and Electron stay provisional until PoC 2a (T-1). Next: independent architecture review (Large/High).
- Design status: `Ready`.
- Authorities read: `references/architecture-design.md`, `design-principles.md` (incl. 16, 17), `DESIGN.md` (rules 7, 9, 10, 13), `node_access_model.md`, `data_migration_guideline.md` (§§2–4, 6, 7).
- Base: `origin/personal` @ 80420a8bf6 (fast-forwarded 2026-11-27 after ARCH-REV-001; includes autobyteus-581 sandboxes and the provider relay).

## Current-State Read

- **Pairing today.**
  - `peers.json` holds a shared secret per pair (`remote-collaboration/settings/peer-store.ts:11-58`), made by an invite text `abpi_` and an exchange (`peer-pairing-service.ts`).
  - Every peer request is HMAC-signed (`channel/peer-request-signature.ts:17-40`) and checked by the gate's `PeerRequestVerifier` slot (`node-access/domain/credential-verification.ts`, `api/security/node-access-gate.ts:43`) on the PEER routes `/rest/remote/*` (`node-route-permissions.ts:85`, `api/rest/remote.ts`).
  - The switch `ENABLE_REMOTE_COLLABORATION` gates five owners (`remote-collaboration-capability.ts`; callers listed in investigation-notes.md).
- **Admission.** Loopback, confirmed Tailscale addresses of this computer, an allowed local network, configured networks or a container (`node-access/services/network-admission.ts:81-92`). Only admission treats loopback specially. Every request still needs a credential (owner `own_`, phone `mra_`, memory sync, peer signature).
- **Extensions (Stage 1).**
  - The Extension Manager runs server parts in-process.
  - The contract has `offeredOn: every-node`, an optional `start`, actions, and a page bridge.
  - The server part has no access to node internals (contract §4).
- **The desktop.**
  - It attaches credentials by request origin (`electron/nodeAccess/nodeCredentialAttacher.ts:30-42`).
  - It has no proxy for private addresses.
- **Docker nodes** are published on 127.0.0.1 or the host's Tailscale address (NA-4).

## Task Size And Architectural Risk

- Task size: `Large`. A new program (new repository), a new extension, core changes in node access (a new identity source, a new peer verifier), the pairing model and its migration, the desktop relay, local discovery, and the Nodes UI.
- Architectural risk: `High`. Security model (who a caller is, pairing), persisted data (sealed migration), a contract addition (Stage 1 §1/§4 optional fields), concurrency of a long-running program, desktop networking.
- Escalation trigger: any proof in PoC 2a that fails (sign-in, relay in Electron, shared machines, mDNS across computers) returns to the Solution Designer before the dependent build Task starts.

## Data Contract

[pairing-contract.md](pairing-contract.md) is authoritative: records §1, messages §2, pairing §3, discovery §4/§4b, signed requests §5, access code §6. It is validated by PP, AP, NP, APP and DS (use-case-spines.md). This design adds two AutoByteus-internal shapes and two optional Stage-1 contract fields.

| Shape | Where | Fields | Written by | Read by |
| --- | --- | --- | --- | --- |
| `extension.json` optional `provides` | Stage 1 contract §1 (optional field, contract version unchanged) | `"private-network"` | the extension's author | Extension Manager: at most one enabled extension per role on a node; the Nodes core finds the role's provider |
| Extension page bridge optional `{ openUrl }` (added 2026-11-30, T-5) | Stage 1 contract §5 (optional page → app message, no reply, contract version unchanged) | `"https://…"` | an extension page (e.g. Private Network's "Sign in with Tailscale") | the app's frame bridge: opens it in the system browser (desktop: `shell.openExternal`; browser window: `window.open(…, 'noopener')`); `https:` only; only from an installed extension's own frame; at most one per extension per 3 s; the URL is never logged |
| Server part context optional `privateNetwork` | Stage 1 contract §4 (optional ctx field, only for `provides: private-network`) | `{ callerSocketPath, nodePort }` | Extension Manager | the network program (via the server part): where to hand over private-network connections |
| Role actions of `private-network` | the extension's actions (Stage 1 §4) | `status() → { state: notJoined\|waitingApproval\|joined\|expired\|signedOut\|unreachable, machine?: {name, ip, id, account}, message }`; `machines() → [{ name, ip, id, account, sharedBy?, online }]`; `relay() → { port, credential }`; `signIn() → { loginUrl }`; `useAuthKey({key})`; `leave()` | the extension | Nodes core (status, Found, pairing), Electron (relay), the card page |
| Caller preamble on the caller socket | macOS/Linux: Unix socket `<data>/private-network/caller.sock` (mode 0600); Windows: named pipe `\\.\pipe\autobyteus-private-network-<random per start>` (current user); created by the node | first line `AUTOBYTEUS-CALLER {"machine":"…","account":"…"|null,"ip":"100.x"}\n`, then the HTTP bytes | the network program | node: `PrivateNetworkListener` |
| Peer record (§1) | `<data>/remote-collaboration/peers.json` | `{ nodeId, name, publicKey, address, machine, account, relation, sandbox, addedAt }` (the new shape; `baseUrl` → `address`; `peerSecret` gone; released `role: "sandbox"` → `sandbox: true`) | Pairing | verifier, Nodes, peer client |
| Node key | `<data>/remote-collaboration/node-key.pem` (0600) | Ed25519 PKCS#8 | `NodeKey`, created once | verifier (own public key sent at pairing), peer client (signing) |
| Settings | `<data>/.env` | `PRIVATE_NETWORK_VISIBLE`, `LOCAL_NETWORK_VISIBLE` (booleans, absent = false); `ENABLE_REMOTE_COLLABORATION` deleted | owner switches | discovery responders |

Validation: use-case-spines.md walks UC-001…UC-012, every field has a reader, and the probes are cited there. Contract changes from the validation: `address`, `requestId`, `/rest/remote/pair-confirm`, `visibleOnLocalNetwork`, the dedupe and allow rules (F-5).

## Persisted Data / State Transition Decision

- `peers.json`: `Migration Required`, and narrow.
  - Rows: `baseUrl` → `address` (rename: the field now means "where this node reaches the peer" for both networks, Principle 15). `peerSecret` dropped (D-3). New fields absent → the row is "paired before the update" (no `publicKey`).
  - A sealed app-data migration `20261201_peers_to_node_keys`. It reads a frozen copy of the released shape, writes the new shape atomically (temp + rename), and is idempotent (a row with `address` and no `peerSecret` is current). Synthesized fixtures: rows with and without `peerSecret`, with `role: "sandbox"`, with `role` absent and with `role: null` (the shapes written since autobyteus-437 and autobyteus-581).
- `.env`: remove `ENABLE_REMOTE_COLLABORATION` (D-4), in the same migration. Other lines are byte-identical.
- Current runtime: reads only the new shape. A row without `publicKey` is shown "Pair again" and refused by the verifier (no compatibility path).
- Data Migration Guideline §2:
  - need: a meaning change (secret → key) and a name change;
  - availability: no lockout (the file is small; failure → warning, the old file is kept, peers refused, the rest works);
  - fixtures: as above;
  - no backup: the founder accepted re-pairing.

## Data-Flow Spine Inventory

| ID | Scope | Start → End | Owner |
| --- | --- | --- | --- |
| DS-1 | Primary | Card Install / On → program joined → status on card | Private Network extension (server part + program) |
| DS-2 | Primary | Tailscale connection to the node → caller socket → gate (identity + caller) → route | `PrivateNetworkListener` → `NodeAccessGate` |
| DS-3 | Primary | Nodes "Found" → role `machines()` → `POST /rest/remote/info` through the network relay → list; local: mDNS browse | `FoundNodes` |
| DS-4 | Primary | Pair (own; also the host pairing its sandbox) → grant on B → A `POST /rest/remote/pair` → both records | `PeerPairing` |
| DS-5 | Primary | Pair (other) → pending → Accept → `/rest/remote/pair-accepted` → `/rest/remote/pair-confirm` | `PeerPairing` |
| DS-6 | Primary | Peer request (delegation, messages) → node-key signature → relay (private address) or direct → receiver verifier | `PeerClient` / `NodeKeyPeerVerifier` |
| DS-7 | Primary | Desktop window → private address → Electron PAC → embedded node's relay (credential via login) → node | Electron `PrivateNetworkProxy` |
| DS-8 | Primary | Local discovery: switch → mDNS announce; browse → Found on your local network | `LocalNetworkAnnouncer` / `LocalNetworkBrowser` |
| DS-9 | Bounded | Node start → migration → extension `start` → program reuses state | app-data migrations / Extension Manager |

## Primary Spines

- DS-2: `Tailscale peer → network program (tsnet listener :8000 on 100.x) → caller socket (Unix socket or Windows named pipe) + preamble → PrivateNetworkListener (marks the socket: {caller}) → node HTTP server → NodeAccessGate (admits private-network connections; credential as always; exposes caller) → route`.
- DS-6: `Agent tool / delegation / provider relay / run view → PeerGateway → the sender (PeerClient, PeerRelayClient, PeerRunObservationClient) → PeerRequestSigner (Ed25519 over from, to, timestamp, nonce, method, path, body hash) → PeerConnector (direct to record.address, or a CONNECT tunnel through the network relay when the record has a machine) → peer node → gate → NodeKeyPeerVerifier (record with publicKey, to = this node, ±300 s, not before start, nonce once, signature, caller machine = record.machine on the private network) → /rest/remote/* or /ws/peer-run handler`.
- DS-7: `Any request of a desktop window to http(s)/ws(s)://100.x:port (page loads, fetch, WebSocket) → Electron session PAC (installed only while the embedded node's Private Network is joined; lists exactly the private addresses of its machine list, refreshed on change) → listed address: PROXY 127.0.0.1:relayPort; any other address, incl. other 100.64/10 reached through the computer's own Tailscale: DIRECT → login event (isProxy) → relay credential → program relay (absolute-form requests for http://, CONNECT for TLS and WebSocket) → node`. Off, expired, signed out or removed: the PAC is removed (all DIRECT).

## Ownership Map

- **AutoByteus Network program** (Go repository `AutoByteus/autobyteus-network`, tsnet; built with `ts_omit_logtail`: nothing is uploaded to Tailscale's log service; the network relay serves CONNECT and absolute-form `http://` requests, the form Chromium uses behind a PAC): the tailnet membership, sign-in, machine list, the inbound listener (it hands connections to `caller.sock` with the preamble), the outbound relay (HTTP CONNECT, per-start credential), status JSON. Its interface is stdin/stdout JSON lines to its server part. Releases are signed with checksums, like the voice runtime.
- **Private Network extension** (in `autobyteus-extensions/private-network/`): downloads the program; `start` runs it with `ctx.privateNetwork`; role actions; its page (sign-in, states, machines, Leave). Stores only in `ctx.dir`.
- **Core, `src/private-network/`** (new):
  - `PrivateNetworkListener` (Unix socket or Windows named pipe, preamble, socket mark);
  - `PrivateNetworkRole` (the Manager's enabled `provides: private-network` extension; calls its actions);
  - `FoundNodes` (the Found lists from the role and from local discovery; distinct from `PeerNodeDiscovery`, which lists what a peer offers);
  - `LocalNetworkAnnouncer` / `LocalNetworkBrowser` (mDNS, pure-JS library);
  - `NodeInfoResponder` (`POST /rest/remote/info`).
- **Core, `src/remote-collaboration/`** (changed):
  - `NodeKey`;
  - `PeerStore` (new shape);
  - `PeerPairing` (grants, `/rest/remote/pair`, pending, outstanding `requestId`, confirm, reject, cancel, `/rest/remote/unpaired`), replacing `peer-pairing-service.ts`;
  - `NodeKeyPeerVerifier`, replacing the HMAC verifier;
  - `PeerClient` (signing, relay);
  - `PeerDirectory` (list, Pair again state).
  
  `RemoteCollaborationCapability` is removed.
- **Node access:**
  - the gate gains the private-network identity source (the caller from the socket mark);
  - admission admits marked connections;
  - route permissions: as in the route table in "Change inventory, routes, vocabulary" below;
  - `node_access_model.md` updated with the scenarios.
- **Electron:** `PrivateNetworkProxy` (PAC + login answer). The relay port and credential come from the embedded node's owner-only route `GET /rest/private-network/relay`.
- **Web:**
  - Manage Nodes sections per the approved Product design;
  - stores for Found (private, local), pending, Pair again;
  - the extension's own page for the card.

## Dependency Rules

- The core never imports the extension's code. It reaches the role only through the Extension Manager's action calls, and the program only through `caller.sock` (inbound) and the relay (outbound).
- `NodeAccessGate` gets the caller from the socket mark set by `PrivateNetworkListener`. Routes read identity and caller from the gate only.
- `PeerRequestSigner` is the only producer of peer signatures and `PeerConnector` the only owner of the route to a peer; the three senders (`PeerClient`, `PeerRelayClient`, `PeerRunObservationClient`) use both. `NodeKeyPeerVerifier` is the only checker. `PeerPairing` is the only writer of peer records.
- Collaborators are created in the composition root (`build-studio-server.ts`) and passed in. The role is resolved per call from the Extension Manager. When it is absent, the answer is "Private Network is not set up" (an explicit result, not a silent fallback).

## Removal / Decommission Plan

| Remove | Why | Replaced by |
| --- | --- | --- |
| `peer-pairing-service.ts` (invite `abpi_`, exchange route `/rest/remote/peer-pairing-exchanges`) | D-2, D-5 | `PeerPairing` (`/rest/remote/pair` …) |
| HMAC `peer-request-signature.ts` and its headers | D-2 | `NodeKeyPeerVerifier` (node-key headers, §5) |
| `RemoteCollaborationCapability`, GraphQL `remoteCollaborationCapability` / `setRemoteCollaborationEnabled`, web `remoteCollaborationCapabilityStore.ts` | D-4 | none (paired = collaborates) |
| `peerSecret` in `peers.json` | D-3 | sealed migration |
| Web: invite-text UI, collaboration switch remnants | D-4/D-5 | approved Manage Nodes design |

## Change Scope And Build Slices (all inside autobyteus-661; founder 2026-11-27: "Of course build stay here")

| Task | Repository | Contents | Size | Depends on |
| --- | --- | --- | --- | --- |
| T-1 PoC 2a | ticket probes + founder's devices | sign-in, approval/expiry, machines and who-is (incl. shared), relay in Electron (G1), phone over mobile data, real network changes, mDNS across two computers, Tailscale ACL behaviour | S–M | founder names devices |
| T-2 AutoByteus Network program | `AutoByteus/autobyteus-network` (public, created 2026-11-27, default branch main) | tsnet userspace, sign-in/auth key, status, machines, who-is, caller socket hand-over, CONNECT relay, signed releases per platform | M | T-1 |
| T-3 Core: pairing model + migration | `personal` | `NodeKey`, `PeerStore` + migration (incl. sandbox rows), `PeerPairing` (incl. the sandbox spine), `PeerRequestSigner`, `PeerConnector`, `NodeKeyPeerVerifier`, the three senders, removal of HMAC/invite/switch/address resolver, GraphQL, route table, `node_access_model.md`, GLOSSARY | M–L | — (can start after approval) |
| T-4 Core: private-network identity, discovery, relay route | `personal` | `PrivateNetworkListener` (Unix socket / Windows named pipe, Windows runner test), gate/admission, role resolution, `FoundNodes`, `NodeInfoResponder` (`/rest/remote/info`), local mDNS, `/rest/private-network/relay` (owner); Stage 1 contract optional fields | M | T-3; T-2 interface |
| T-5 Private Network extension | `autobyteus-extensions` | package, server part, page, catalog entry | S–M | T-2, T-4 |
| T-6 Desktop + web UI | `personal` | Electron `PrivateNetworkProxy`; the whole approved Manage Nodes (extensions-ui-516 structure: This node with Controlled by / Create access code, Asking to pair, Controlled nodes with Add a node by access code, Paired nodes, Found private/local; plus private-network-661: Pair again, pair by address, switches, join-first) | M–L | T-3, T-4, T-7 |
| T-7 Core + launcher: access code | `personal` (+ the Docker launcher's repository if separate) | `abps_` encoding, the `access-code` command (renamed from `setup-code`) in `node-access-cli.ts` and the Docker launcher (also printed by new-container), owner-only "Create access code" route/GraphQL (only when an address another computer can reach exists), the app's code check (other node, expired, used, malformed); `node_access_model.md` NA-5 | S–M | T-3 |

Order: T-1 and T-3 first, in parallel; then T-2 → T-4 → T-5/T-6. Every build Task follows the team route (review, validation, delivery). Release only on the founder's word.

## Premise Checks (2026-11-27)

- Caller socket hand-over: a Unix socket listener reads the `AUTOBYTEUS-CALLER {…}` line, marks the socket, unshifts the remaining bytes and emits `connection` on the node's HTTP server. The request handler sees the caller. A forged caller header on the TCP port gives `caller: null`. (Node 22, throwaway script, 2026-11-27.) Fastify exposes the same `http.Server` (`app.server`).
- The gate's peer verifier is an interface slot (`credential-verification.ts` `PeerRequestVerifier`), so the node-key verifier replaces the HMAC one without changing the gate.
- Only admission treats loopback specially (`node-access/domain/client-address.ts`, `network-admission.ts:84`). Credentials apply to every connection.

## Key Tradeoffs

- **Caller identity by a Unix socket with a preamble**, rather than headers on the TCP port or a lookup by source port: a local process cannot forge it on the TCP port, and there is no race.
- **Node keys everywhere** (D-2), at the cost of re-pairing once (D-3).
- **Local discovery without accounts:** names and addresses only; Pair still needs Accept.
- **The program in its own repository:** signed program releases; Go; tsnet's BSD notices kept.

## Risks

- The exempt `pair` makes the receiver probe up to 8 asker-chosen addresses (short timeouts, one fixed identity path) before any consent: bounded; noted in NA-6 by T-3.
- Pairing a node whose key changed (its data was reset) needs Unpair first (CR-001): a deliberate safety rule.

- Tailscale specifics are unproven: sign-in, expiry, shared machines, ACLs (PoC).
- Electron PAC + proxy login for CONNECT (PoC G1).
- mDNS blocked on some networks (REQ-019 fallback).
- Over a plain address a stolen node key works anywhere (known limit, as today).
- Tailscale free-plan user limits for teams.

## Guidance For Implementation

- Start from the probes (`probes/pairing-probe/*`, the Stage 1 network probe archived in autobyteus-516) as references, not code.
- Never use the founder's real nodes or `~/.autobyteus` in tests; synthesized migration fixtures only.

## Sandboxes, signatures, senders, desktop routing, Windows, inventory (folded in after ARCH-REV-001)

### AR-001: sandboxes (autobyteus-581) under node keys

- **Facts (base 80420a8bf6).** `src/sandboxes/sandbox-pairing.ts:112-125` pairs every new sandbox through `createInvite({role:"sandbox"})` and `acceptPeerInvite`, and checks `peer.role === "sandbox"`. `peers.json` rows may carry `role: "sandbox"` (`peer-store.ts:21,41,51`; `peer-node.ts:16`). The 581 merge is released since v1.5.15-beta.3 (32edb7532d, 2026-11-27, ARCH-REV-004 note), so beta users may have `role: "sandbox"` rows; the founder's rows have `role: null`.
- **Names.** The contract field is `relation: own|teammate`. The sandbox mark becomes `sandbox: true` (contract §1). It is renamed in the migration (rule 10).
- **Spine (the host drives both sides, in this order):**
  1. The host reads the new sandbox's setup code over `docker exec` and exchanges it for an owner credential, kept in memory (today's steps).
  2. The host calls the sandbox's owner GraphQL `createPairingGrant(relation: own, nameForAsker: "host")` → grant.
  3. The host sends `POST /rest/remote/pair` to the sandbox with its identity, the address the sandbox uses to reach the host (today's resolution, moved into sandbox pairing) and the grant.
  4. The sandbox stores the host (`relation: own`, name `host`) and answers its identity.
  5. The host stores the sandbox (`relation: own`, `sandbox: true`, name = the sandbox ID).
  
  Grant fields: `{ forMachine?, relation, nameForAsker?, expiresAt, used }`.
- **Existing sandbox pairs after the update.** The migration keeps the row (`sandbox: true`, no `publicKey`). The host re-runs steps 1–5 when it next starts or uses that sandbox, because it can always read a fresh setup code over `docker exec`. No owner action, and no app credential is needed. This holds for released rows too (beta users since v1.5.15-beta.3): nothing is lost and no owner action is needed, so the founder is not asked.
- **Migration fixtures:** rows with and without `peerSecret`, with `role: "sandbox"`, with `role` absent, with `role: null`.

### AR-002: signed requests keep NA-9

Contract §5 is rewritten: Ed25519 over `from, to, timestamp, nonce, METHOD, path, sha256(body)`; window 300 s; nonce once within 2 × window; refused before start, wrong `to`, reused nonce, wrong machine (private network). APP re-run 26/26 with the three refusals (replay, wrong receiver, before start).

### AR-003: one signing owner for every peer sender

- `PeerRequestSigner` (holds `NodeKey`) is the only producer of peer headers. `PeerConnector` is the only owner of the route to a peer: direct to `record.address`, or a CONNECT tunnel through the node's **network relay** when the record has a `machine` (private network). It provides an HTTP `Agent`.
- The three senders use both, each tunnelled the same way (CONNECT carries raw TCP):
  - `channel/peer-client.ts` (requests);
  - `channel/peer-relay-client.ts` (the streamed provider relay);
  - `channel/peer-run-observation-client.ts` (the `/ws/peer-run` upgrade, body hash of the empty body).
- `NodeKeyPeerVerifier` checks all of them at the gate.

### AR-004: the desktop's routing of private addresses

- The PAC is installed only while the embedded node's Private Network is `joined`.
- It sends to the network relay exactly the private addresses of the machines in the embedded node's current machine list, refreshed when the list changes. Every other address goes DIRECT, including other 100.64/10 addresses reached through the computer's own Tailscale app (NA-4 Docker nodes, `ryan-ai-linux` today).
- Off, expired, signed out, or Private Network removed: the PAC is removed and everything goes DIRECT.
- The same IP on both tailnets: the embedded network wins for that address (risk noted).
- PoC 2a adds: system Tailscale and the embedded network at the same time, and reaching a node by the system Tailscale while the embedded one is off.

### AR-005: platforms and the hand-over on Windows

- Private Network platforms: `darwin-arm64`, `darwin-x64`, `linux-x64`, `linux-arm64`, `win32-x64`.
- The caller hand-over:
  - on macOS and Linux: a Unix socket `<data>/private-network/caller.sock`, mode 0600;
  - on Windows: a named pipe `\\.\pipe\autobyteus-private-network-<random per start>`, with the default security (the current user). Node: `net.createServer().listen(pipe)`. Go: `go-winio` `DialPipe`. The path reaches the program through `ctx.privateNetwork.callerSocketPath`.
- Validation: the hand-over test runs on a GitHub Actions Windows runner (T-1 and T-4). The founder has no Windows device in the PoC. REQ-001 keeps "any node".

### AR-006: change inventory, routes, vocabulary

| Action | Path |
| --- | --- |
| Add | `src/private-network/{private-network-listener.ts, private-network-role.ts, found-nodes.ts, local-network-announcer.ts, local-network-browser.ts, node-info-responder.ts}`; `src/remote-collaboration/pairing/{node-key.ts, peer-pairing.ts}`; `src/remote-collaboration/channel/{peer-request-signer.ts, node-key-peer-verifier.ts, peer-connector.ts}`; `src/api/rest/private-network.ts`; `src/app-data-migrations/migrations/20261201_peers_to_node_keys/` (+ frozen released peers shape); `autobyteus-web/electron/privateNetwork/privateNetworkProxy.ts`; the program repository; `autobyteus-extensions/private-network/` |
| Modify | `remote-collaboration/settings/peer-store.ts` (new shape), `peer-directory.ts` (Pair again state; no switch), `domain/peer-node.ts`; `channel/peer-client.ts`, `peer-relay-client.ts`, `peer-run-observation-client.ts`, `peer-gateway.ts`, `discovery/peer-node-discovery.ts` (switch removed); `remote-collaboration-services.ts` (composition); `sandboxes/sandbox-pairing.ts`; `api/rest/remote.ts`; `api/graphql/types/remote-collaboration-settings.ts`; `api/security/node-route-permissions.ts`, `node-access-gate.ts`, `node-access/services/network-admission.ts`; `extensions` Manager (role, `provides`, `ctx.privateNetwork`); `compositions/build-studio-server.ts`; web Manage Nodes components and `stores/remoteCollaborationStore.ts`; `GLOSSARY.md`; `node_access_model.md`; Stage 1 extension contract doc |
| Remove | `settings/peer-pairing-service.ts` (invite `abpi_`, `/rest/remote/peer-pairing-exchanges`); `settings/peer-address-resolver.ts` (address candidates and switch; the address now lives in the record, and sandboxes resolve their own); `settings/remote-collaboration-capability.ts` and its five call sites (`peer-address-resolver.ts:49`, `peer-directory.ts:175`, `peer-pairing-service.ts:126,148`, `peer-node-discovery.ts:30`, `peer-gateway.ts:326`); `channel/peer-request-signature.ts` (HMAC); GraphQL `remoteCollaborationCapability`, `setRemoteCollaborationEnabled`, `createPeerInvite`, `acceptPeerInvite`; web `stores/remoteCollaborationCapabilityStore.ts` and the invite UI |

Routes (node access model):

| Route | Class |
| --- | --- |
| `GET /rest/private-network/relay` | OWNER (added to the owner actions; a new /rest route otherwise defaults to owner+phone) |
| `POST /rest/remote/pair`, `/rest/remote/pair-accepted`, `/rest/remote/pair-rejected`, `POST /rest/remote/info` | EXEMPT, listed before the `/rest/remote` PEER rule. `pair` needs a valid grant or becomes a pending request. `pair-accepted` and `pair-rejected` are bound to an outstanding `requestId`. `info` answers only on a private-network-marked connection while `visible`, or on a local connection while `visibleOnLocalNetwork`; otherwise it answers as if no AutoByteus were there. |
| `POST /rest/remote/pair-confirm`, `/rest/remote/unpaired`, every other `/rest/remote/*`, `/ws/peer-run/...` | PEER (node-key signature, §5) |

Vocabulary (GLOSSARY in the same change):
- **Peer**: a node paired with this node; each holds the other's public node key.
- **Peer invite code** and **invite text**: removed.
- New entries: **Node key**, **Access code**, **Pair again**, **Visible on my private network / local network**, and **Network relay**, the local CONNECT relay of the network program. It is a different thing from the **Provider relay**.
- The Found lists' owner is **`FoundNodes`**, distinct from the existing `PeerNodeDiscovery`, which lists what a peer offers.
- Contract §1 has `addedAt`.


### UI-001: an unpaired node's line is information only (O-PC-01, revised after CR-PC-01, 2026-12-01)

- An unpaired node's line ("Agents here can't work with {name} yet.", `agentsOff`, and the `notRegisteredHereInfo` info line) is **text only, never with a button**. The action is the row's own **Pair**, or, for a row that needs connecting, the Needs-connecting notice's **Connect** (a Pair there cannot succeed: the plan reads the other node with a refused credential). One action, one button (the rule of autobyteus-654).
- So `rowViewOf` needs no `needsConnecting` input, and `nodeListStore.needsConnectingOf`'s copy of the row's rule goes away: the fact has one owner, `NodeRow.vue`.
- Owners: `stores/nodeRowStatus.ts` (those two line kinds carry no `fix`; `turnOn` goes if nothing else uses it) and `NodeRow.vue`. No text change. Tests: an unpaired controlled row has exactly one Pair control, compact and wide; a needs-connecting unpaired row shows Connect and no Pair.
- Docs (delivery's sync): settings.md states this line rule.
