# Stage 2 use cases → data-flow spines → contract walk (autobyteus-661, 2026-11-27)

The founder's rule: "Always start with the contract and validate each use case based on your data flow spine. If it works, then it's approved."

Contract: [pairing-contract.md](pairing-contract.md) (current 2026-11-27) plus Stage 1's extension contract.

Proof legend:
- **PP**: pairing probe 28/28 (tsnet + Headscale on loopback).
- **AP**: access probe.
- **NP**: network probe 10/10.
- **APP**: address pairing probe 22/22.
- **DS**: `dns-sd` on this Mac.
- **PoC**: not proved yet; proved on the founder's devices (plan 2a).
- **Code**: today's code, cited.

| UC | Spine (reads → writes) | Contract part | Proof | Result |
| --- | --- | --- | --- | --- |
| UC-001 first machine | Card Install → extension package (Stage 1 contract) → `start` runs the network program (userspace) → Sign in (login link) → program state → card: this machine `{name, ip, account}` + machine list | Stage 1 §4 `start`; network program status | NP (join, machine list, userspace, system Tailscale untouched); sign-in: PoC | Works; sign-in provisional |
| UC-002 second own node | same on node 2 → both controlled by this app → row Pair → app asks node 2 for a grant `{forMachine: node1 machine}` → app has node 1 send `/rest/remote/pair {…, grant}` to node 2 → node 2 checks grant + caller machine → both store peer records `{nodeId, name, publicKey, address, machine, account, role: own}` | §1, §2 `/rest/remote/pair`, §3 case 1 | PP one-click checks | Works |
| UC-003 control over the private network | node's `access-code` command → `abps_{nodeId, address: 100.x, setupCode, expiresAt}` → Add a node → desktop: is this computer's node joined? no → join-first notice; yes → request through this computer's node's local relay → setup exchange → owner credential | §6 | AP (relay idea, exchange 106 ms); join-first: REQ-010; Electron relay: PoC (G1) | Works except G1 (PoC) |
| UC-004 visible | switch → `visible` / `visibleOnLocalNetwork` → `/rest/remote/info` answers only while `visible`; DNS-SD announcement only while `visibleOnLocalNetwork` | §1, §4, §4b | PP discovery; DS | Works |
| UC-005 someone else's node (Tailscale) | Found (machine list → `/rest/remote/info` → minus controlled/paired) → Pair → `/rest/remote/pair {…, address, requestId}` → B: pending `{nodeId, name, publicKey, caller}` → Accept → B stores `teammate` → `/rest/remote/pair-accepted {…, requestId}` → A confirms `/rest/remote/pair-confirm` → A stores; Reject → `/rest/remote/pair-rejected`; Cancel drops `requestId` | §2, §3 case 2, §4 | PP (Connect/Allow), AP (Reject, Cancel); requestId + confirm: APP; shared machines: PoC (REQ-016) | Works; sharing provisional |
| UC-006 by address | typed address → `/rest/remote/pair` (own: grant, one click; other: `requestId`) → pending shows `<name> at <address>` → Accept → `/rest/remote/pair-accepted` → `/rest/remote/pair-confirm` to the typed address | §2, §3 | APP 22/22 | Works |
| UC-007 collaborate | every request (and the provider relay stream, the run-view WebSocket): `X-AutoByteus-Peer-From/-To/-Timestamp/-Nonce/-Signature` → receiver: peer record with publicKey, `to` = this node, ±300 s, not before start, nonce once, signature, machine (private network only) | §5 | PP, APP 26/26 (incl. replay, wrong receiver, before start); the three senders: design | Works (known limit over plain address) |
| UC-008 end it | Unpair → signed `/rest/remote/unpaired` → both records gone; Remove → revoke owner credential (NA-11) + unpair first; Off → program stops (machine kept); Leave → new machine ID → records refused → pair again; machine removed in Tailscale → caller gone → refused | §2, §5, §6, F-1 | PP, APP (unpaired), NP revocation 11 s | Works |
| UC-009 phone | phone (Tailscale app) → node's private address → the network program hands the connection to the node with the caller → node treats it as private-network (never loopback, REQ-003) → phone credential (today) | §2 caller; node access model | Admission today lets loopback in (`network-admission.ts:84`): REQ-003 makes the design treat these as private-network connections; phone over mobile data: PoC | Works by design; PoC |
| UC-010 after the update | sealed migration: `peers.json` rows keep `{nodeId, name, baseUrl, addedAt}`, drop `peerSecret` → rows show "Pair again"; `ENABLE_REMOTE_COLLABORATION` deleted from `.env` → Pair again = UC-002/UC-006; an older controlled node: C1 version → Pair again disabled | contract History 2026-11-26 | APP transition on synthesized data | Works |
| UC-011 restarts | node start → extension `start` → program reuses its state → same machine, same IP → peer records still valid | Stage 1 §4; §1 | NP restart 12.6 s; network changes: PoC | Works; real networks PoC |
| UC-012 office network | switch `visibleOnLocalNetwork` (needs local-network connections allowed) → DNS-SD `_autobyteus._tcp` {name, host:port, TXT id} → browsing nodes: minus controlled/paired → "Found on your local network" → Pair = UC-006 | §1, §4b, §3 | DS (announce, find, resolve, withdraw on one Mac); two computers: PoC | Works; cross-computer PoC |

## What the walk found

- No step lacks a record or message: every read has a writer in the contract, and every new field has a reader (`address`, `requestId`, `visibleOnLocalNetwork`).
- Two places need a design decision, not a contract change:
  - **today's collaboration routes re-signed:** today's `PeerRequestVerifier` uses HMAC on `/rest/remote/*`. The node-key signature replaces it on the same routes; this goes in the design.
  - **private-network connections are never loopback** (REQ-003): this goes in the design (node access model, a new identity source).
- Provisional until the proof on the founder's devices (PoC 2a):
  - Tailscale sign-in, approval and expiry;
  - the desktop relay in Electron (G1);
  - shared machines;
  - the phone over mobile data;
  - real network changes;
  - local discovery between two computers.
