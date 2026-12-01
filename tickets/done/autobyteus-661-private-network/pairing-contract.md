# Pairing and Access Contract over the Private Network (Private Network stage)

Status: Draft, current as of 2026-11-26 for autobyteus-661 (Stage 2), after the founder's decisions of
2026-11-24/25/26 (D-1…D-5 of autobyteus-661: Tailscale first; one pairing model with node keys; old pairings
paired again; the collaboration switch deleted; Pair / Accept by plain address). Written before the design (DESIGN.md rule 13, design principle 17);
validated by [probes/pairing-probe](probes/pairing-probe/README.md) (PP; its access probe AP) where marked.
Rule: **a field exists only if a step below reads it**; the contract grows later only
by optional fields.

## 0. Vocabulary (founder, 2026-11-25)

| Word | Between | Meaning |
| --- | --- | --- |
| **Pair**, **peer** | node ↔ node | Two nodes agree to work together: their agents can delegate and message. Neither controls the other. |
| **Access code** | client → node | A one-time code made on a node; pasted in AutoByteus (Nodes → Add node), it gives that AutoByteus app control of the node (an owner credential, as today). Chinese: 访问码. |
| **Invite code** | network → machine | A one-time code that lets a machine join a Headscale or hosted private network as a given user. |
| **Caller** | private network → node | The machine and account the network program proves for every connection arriving over the private network. |

Being on the network, or found in its machine list, grants nothing.

## 1. Records each node stores

| Record | Shape | Written by | Read by | Lifecycle |
| --- | --- | --- | --- | --- |
| **Node key** | one Ed25519 key pair; private key file mode 0600, never sent | the node, once, on first use of the private network | signing (§5); public key sent when pairing (§3) | kept for the life of the node's data |
| **Peer record** | `{ nodeId, name, publicKey, address, machine, account, relation, sandbox, addedAt }` (below; `role` renamed `relation`, ARCH-REV-001 AR-001/AR-006) | Pairing, when a pair completes (§3) | signed-request check (§5), Nodes tab | removed by Unpair on this node, or by the other node's `/rest/remote/unpaired`; stays (unreachable) when the network is left |
| **Visible** (`visible`) | boolean, default `false` | the owner's switch "Visible on my private network" (founder's name, 2026-11-26; earlier "Let my private network find this node" / "Discoverable") | Discovery (§4) | changed by the owner only |
| **Visible on the local network** (`visibleOnLocalNetwork`) | boolean, default `false` (added 2026-11-27, D-6) | the owner's switch "Visible on my local network"; turning it on needs the node to accept local-network connections (the existing allowed-local-network setting) | Local discovery (§4b): while on, the node announces itself | changed by the owner only |
| **Pairing grant** | `{ grant, forNodeId, forMachine?, relation, nameForAsker?, expiresAt, used }` (`forNodeId`: the one node it is for; CR-001): `forMachine` only over the private network; `nameForAsker` = the name under which the granting node stores the asker (e.g. `host` for a sandbox's host) | Pairing, when the owner clicks Pair or Accept (§3) | Pairing, on a pair request | in memory only; one use, 10 minutes |
| **Pending request** | `{ id, nodeId, name, publicKey, caller }`; at most 20 per node: a new request from a `nodeId` that already waits replaces it, and beyond 20 the oldest is dropped (ARCH-REV-004 residual) | Pairing, on a pair request without a grant | Nodes tab ("X wants to pair"), Accept / Reject | in memory only: until Accept, Reject or withdrawn; a restart drops it (the other side asks again) |
| **Outstanding request** | the machine A asked to pair with | Pairing on A, when A's owner clicks Pair for someone else's node | Pairing on A, to accept `pair-accepted` / `pair-rejected` | in memory; until answered or cancelled |

Peer record example:

```json
{ "nodeId": "srv_8f2c41d0a9b3", "name": "linux-box", "publicKey": "MCowBQYDK2VwAyEA…", "address": "100.88.80.80:8000", "machine": "nKxQ7…stable-id", "account": "ryan@example.com", "relation": "own", "addedAt": "2026-12-01T09:00:00.000Z" }
{ "nodeId": "srv_17aa03c2e9f0", "name": "bob-laptop", "publicKey": "MCowBQYDK2VwAyEA…", "address": "192.168.1.20:8000", "machine": null, "account": null, "relation": "teammate", "addedAt": "2026-12-01T09:05:00.000Z" }
{ "nodeId": "srv_5c09e1b7aa20", "name": "sbx-research-1", "publicKey": "MCowBQYDK2VwAyEA…", "address": "127.0.0.1:41873", "machine": null, "account": null, "relation": "own", "sandbox": true, "addedAt": "2026-12-01T09:10:00.000Z" }
```

| Field | Meaning | Read by |
| --- | --- | --- |
| `nodeId` | the other node's ID | §5: who claims to call |
| `name` | its name | Nodes tab |
| `publicKey` | its node key's public half | §5: signature check |
| `address` | where this node reaches the peer: the address that was typed, or its private-network address (added 2026-11-26, D-5) | every request to the peer |
| `machine` | `null` when paired by plain address (no network proves the caller); otherwise the network's **stable machine ID** of the machine it runs on (not its name: names can be changed on the coordination server; PP finding) | §5: the caller must be this machine (a stolen key on another machine is refused) |
| `account` | the network account that added that machine; `null` when paired by plain address | Nodes tab ("added by") |
| `relation` | `own` (your node) or `teammate` (someone else's: peer only) | Nodes tab; never grants control |
| `sandbox` | `true` on a host's record of a sandbox node it created (autobyteus-581); absent otherwise | the sandbox features (offer, packages); was `role: "sandbox"` |
| `addedAt` | when this pair was made here | Nodes tab |

**Key rule (CR-001):** a node that already holds a record with a `publicKey` for a `nodeId` refuses any pair request (with or without a grant) for that `nodeId` with a different key: "already paired with another key: Unpair it first". The same key re-pairs (e.g. after Leave, new machine). A row without a key (paired before the update) takes the new key: that is Pair again. No pending request is created for a refused one, so nobody can take over a paired node by one Accept.

Identities: a peer record is keyed by `nodeId`; each node keeps its own record of the
other (two records per pair, one on each side). A node has at most one record per
`nodeId`.

## 2. Messages over the private network

Over the private network they arrive through the network program, which attaches the **caller**
(`{ machine, account }`); a private-network request without a caller is refused. Over a plain address
(D-5) there is no caller: the node key and the confirmation below are the only proof.

| Message | From → to | Body | Answer |
| --- | --- | --- | --- |
| `POST /rest/remote/info` | any machine → node | — | `{ nodeId, name }` only while Visible is on; otherwise as if no AutoByteus were there |
| `POST /rest/remote/pair` | A → B | `{ nodeId, name, publicKey, addresses, grant?, requestId? }`: `addresses` = where B may reach A, in A's order of preference (its private-network address over the private network; otherwise its non-loopback addresses and, for a container's host, the Docker alias); B keeps in the record's `address` the first that answers its identity probe (the exempt `GET /rest/remote-access/status`) with A's `nodeId`, and refuses the request when none does; `requestId` (one-time, random) only without a grant | §3 |
| `POST /rest/remote/pair-accepted` | B → A | `{ nodeId, name, publicKey, requestId }` | accepted only for A's outstanding `requestId`; A then confirms with a signed `POST /rest/remote/pair-confirm` to the address A typed (or the caller machine's address), which must answer with the same `nodeId`; otherwise nothing is stored (a forged acceptance fails, APP) |
| `POST /rest/remote/pair-confirm` (signed, §5) | A → B | `{ nodeId }` | B answers `{ nodeId }` only if it holds A's record (it accepted) |
| `POST /rest/remote/pair-rejected` | B → A | `{ requestId }` | only for A's outstanding `requestId`; A shows "declined" |
| `POST /rest/remote/unpaired` (signed, §5) | A → B | — | B removes its peer record for A (added 2026-11-25: otherwise B keeps a record that A already refuses). If B cannot be reached, B's record stays until its next request is refused; B shows that node as no longer paired then |
| signed request | peer → peer | any | §5 |

## 3. Pairing (Pair / Accept)

B decides a `/rest/remote/pair` from two facts: the grant (an owner's click) and the caller.

| Case | When | B's answer |
| --- | --- | --- |
| 1. Your own two nodes (one click) | The AutoByteus app that clicks Pair controls both nodes: it has B make a grant for A's `nodeId` (and machine, over the private network), which also answers B's ordered addresses; A keeps the first that answers as B (the window's address of B tried first) and sends `/rest/remote/pair` there with the grant | Valid grant, unused, not expired, `forMachine` = caller's machine → paired (relation from the grant); B returns `{ nodeId, name, publicKey }`; A stores B |
| 2. A node this app does not control (someone else's, or a machine on your account that another AutoByteus controls) (Pair, then their Accept) | A sends `/rest/remote/pair` without a grant, with a `requestId`: to a found node over the private network, or to an address its owner typed (D-5; replaces today's invite text `abpi_`) | Pending request ("A, added by <account>, wants to pair"; by plain address: "A at <address> wants to pair"); B's owner Accepts → B stores A as `teammate` and sends `/rest/remote/pair-accepted`; Reject → `/rest/remote/pair-rejected`; A's owner may Cancel (A drops its outstanding request; later answers are refused) |

Decided (DEC-015 of autobyteus-516): case 1 is one click (the same person decides for both sides), over any connection.

## 4. Discovery

`Nodes tab → node → network program: machine list (name, machine, account, online,
private address) → for each online machine: /rest/remote/info over the private network →
answers = AutoByteus nodes → minus the nodes this AutoByteus app controls and the nodes
this node is paired with (those appear in "Controlled nodes" / "Paired nodes") → each marked: someone else's / unknown machine on your
account → "Found on your private network"`. (Changed 2026-11-25, Product round 7: one
Pair per node; a node you control is always in your Nodes list.) Nothing is broadcast on a local network or
the internet. Refresh when the machine list changes and when the Nodes tab opens.

### 4b. Discovery on the local network (added 2026-11-27, D-6)

A node with `visibleOnLocalNetwork` on announces itself by DNS-SD over multicast DNS (Bonjour / Avahi), the standard
way printers and speakers make themselves known on a local network:

| Item | Value | Read by |
| --- | --- | --- |
| service type | `_autobyteus._tcp` | browsing nodes |
| instance name | the node's name | Found entry |
| host, port | where the node listens on the local network (SRV / A records) | Found entry; `/rest/remote/pair` goes there |
| TXT `id` | the node's `nodeId` | leaves out nodes this app controls or this node is paired with |

`Nodes tab → this node browses _autobyteus._tcp on its local network → resolve each (name, address, nodeId) → minus the
nodes this app controls and the nodes this node is paired with → "Found on your local network" ("<name> at <address>")`.
Pair is §3 by plain address (case 1 one click for own nodes, case 2 Pair → Accept). A node found on both networks is shown once, from the private network (it knows "added by"). Pairing over the local network (found or typed address) needs this node to accept local-network connections too: the acceptance comes back to the `address` this node sends in `/rest/remote/pair`, as a new connection (possibly minutes later), and the peer's later requests arrive the same way; so Pair first asks to allow this network when it is not allowed (Product F-5). There is no network account:
no "added by", and requests rest on the node key alone (as for pairing by address). Turning the switch off withdraws
the announcement. Limits: one network segment; Wi-Fi with client isolation blocks it; a Docker node in a bridged
container cannot announce (its address is typed). Proof: this Mac, `dns-sd` (2026-11-27): announced → found with name, host:port and `id` →
withdrawn → gone; two computers: PoC 2a.

## 5. Signed request (every call between peers)

Headers `X-AutoByteus-Peer-From`, `-To`, `-Timestamp` (ms), `-Nonce` (16 random bytes, base64url), `-Signature` =
Ed25519 with the sender's node key over
`from \n to \n timestamp \n nonce \n METHOD \n path-with-query \n sha256(body)` (NA-9's fields, now signed with the node
key instead of the shared secret; ARCH-REV-001 AR-002). Refused when:
- no peer record for `from`, or its record has no `publicKey` (paired before the update);
- `to` is not this node (a request cannot be replayed to another peer);
- the signature does not verify with the record's `publicKey`;
- the timestamp is more than 300 s off;
- the timestamp is before this node started (a nonce forgotten by a restart cannot be replayed);
- the nonce was already used within twice the window;
- over the private network: the caller's machine is not the record's `machine`.

The same rules apply to every peer sender: requests, the streamed provider relay, and the run-observation WebSocket upgrade (body hash of the empty body).

## 6. Access code (client → node; founder 2026-11-24/25)

Made **on the target node** in its own UI; pasted in AutoByteus under **Nodes → Add node
→ Paste an access code**. Inside it is today's setup code (NA-5), plus how to reach the
node, so no address is typed and no terminal is used.

```
abps_ + base64url of
{ "nodeId": "srv_8f2c41d0a9b3", "address": "100.88.80.80:8000", "setupCode": "…", "expiresAt": "2026-11-25T08:30:00Z" }
```

| Field | Meaning | Read by |
| --- | --- | --- |
| `nodeId` | the target node | AutoByteus app: checks it reached that node; refuses a node already listed |
| `address` | where to reach it: its private-network address, or its local address without a private network | AutoByteus app: connects (over the private network through its own node's relay, G1) |
| `setupCode` | today's one-time setup code (30 minutes, single use, hash only on the node, never logged) | exchanged for this app's owner credential (today's setup exchange) |
| `expiresAt` | when the setup code expires | AutoByteus app: refuses an old code before connecting |

Where it is made (founder 2026-11-25: "I would rather run the setup code"; replaces the
first-run page):
- **on the node's own computer, by the command you already use**: today's
  `autobyteus-docker setup-code <node>` and the server install's
  `node dist/node-access-cli.js setup-code --data-dir <dir>` print an **access code**
  instead of a bare setup code, and are renamed `access-code` to match the word; the start command prints one at the end too. It works whatever the node's
  owners (NA-5: the local control socket is the proof), so it is also the recovery path.
  No browser step;
- **in AutoByteus, for a node it already controls**: Manage Nodes → This node → "Create
  access code" (owner credential only, never a phone), e.g. to give a second computer or
  a teammate control. Shown only where the code can work: when the node has an address
  another computer can reach (its private-network address, or a local-network address it
  is published on), which the code carries; hidden when no other computer can reach the node (it listens on 127.0.0.1 only, e.g. a desktop's own node without a reachable address, or a Docker node published on 127.0.0.1 only; 2026-11-30: a desktop's own node that listens on this computer's Tailscale address does show it). This node also lists who controls it
  ("Controlled by": `desktopName`, `createdAt`, `lastSeenAt` from
  `GET /rest/node-access/owner-credentials`), with Revoke for the others
  (`DELETE …/owner-credentials/:credentialId`, NA-11).

The first-run page is dropped: joining the private network happens afterwards, from the
AutoByteus that now controls the node (install Private Network on it, sign in), so the
first-run page's other job disappears too, and with it gap G4.

Lifecycle: made → used once (owner credential issued) or expired. **Remove** (a node in "Controlled nodes"): this app's owner
credential is revoked on the node and forgotten (today's `nodeRemoved`, NA-11); a paired
node is unpaired first (§2 `/rest/remote/unpaired`). The setup code inside
follows NA-5/NA-10 unchanged.

## 7. Invite code (joining a Headscale or hosted network)

Made on the host (or with the Headscale server's API key), pasted on the machine that
joins (its Private Network card, in the AutoByteus that controls it):

```
abhi_ + base64url of
{ "server": "https://net.example.com", "key": "…", "for": "bob", "expiresAt": "2026-11-26T08:00:00Z" }
```

| Field | Meaning | Read by |
| --- | --- | --- |
| `server` | the coordination server's address | network program: where to join |
| `key` | a one-time join key of that server, made for user `for` | network program: joins with it |
| `for` | the network user the machine joins as: yours, or a teammate's own user | shown before joining ("joins as bob's machine"); decides "added by" and so yours vs someone else's |
| `expiresAt` | when the key expires | refused before joining |

On a Tailscale account no invite code is used: the machine signs in with Tailscale (a
login link approved on any device); a pasted Tailscale auth key stays an option.

## 8. Walks (each use case through the records and messages)

| Use case | Reads | Writes | Proof |
| --- | --- | --- | --- |
| Join (Tailscale sign-in / invite code) | invite code (§7) | network program state | NP (join with key); sign-in: not proved |
| Visible on/off | — | Visible | PP discovery |
| Discover | machine list, `/rest/remote/info`, peer records | — | PP: discovery 0.7 s; non-AutoByteus machine left out |
| Pair your own node | grant, caller | grant `used`, two peer records | PP one-click checks |
| Pair someone else's node | caller | pending → peer records (`teammate`) | PP Connect/Allow; AP: Reject ("declined", nothing stored), Cancel (later Accept refused as withdrawn, nothing stored), unasked rejection refused |
| Collaborate | peer record | — | PP signed-request refusals |
| Access code | setup code (NA-5) | owner credential (today) | AP: made locally (the probe's first-run route stands for today's local control socket) with exactly the four fields; pasted, reached through the relay and exchanged in 106 ms; owner action works; used, expired (before connecting), malformed, made-up credential, first-run on an owned node: refused; a second owner by a code from an owner |
| Unpair / leave | peer record | peer record removed | PP; NP revocation 11 s |

## 9. Gaps and open decisions (for the Private Network design)

- **G1** the AutoByteus app reaching a private address: AP proved the idea (direct
  request: timeout; through the node's local relay: reached, setup exchange done). Found:
  Tailscale's library offers that relay only as **SOCKS5 with a username/password**, and
  Chromium (the desktop app) does not support SOCKS5 with a password; so the AutoByteus
  Network program must offer its own local relay the desktop can use (an HTTP CONNECT
  proxy on 127.0.0.1 with a per-start credential the desktop answers through Electron's
  proxy login). Not proved in Electron;
- **G4** closed: no first-run page (the access code comes from the local control socket);
- not proved: Tailscale sign-in, real Tailscale keys, device approval, key expiry,
  sharing, real networks and relays, the product's own pairing code;
- **today's peers vs node keys: decided** (autobyteus-661 D-2, D-3): one model, node keys; existing pairings are
  paired again after the update (see History 2026-11-26);
- decided (DEC-015 of autobyteus-516): one click for your own nodes (§3).
- **Founder 2026-11-26: "Trust machines I added" removed.** Every pair request from a node
  this app does not control waits for Accept; nodes this app controls pair in one click.
  One rule, no switch (and no automatic trust of the network's account).
- **Founder 2026-11-25: no collaboration switch.** "Now we're using pairing, why do I
  still need this toggle … it's only making the UI complicated." The node-level
  "Remote collaboration" switch (`ENABLE_REMOTE_COLLABORATION`) and the per-node
  collaboration toggles in the Nodes list are removed: a node collaborates exactly with
  the nodes it is paired with; Pair / Unpair are the only controls (no Pause). Transition decided
  (autobyteus-661 D-4): the stored value is deleted.

## History

- 2026-11-22: first version; probe 26/26, then 28/28 with discovery; changes: stable
  machine ID; expiry in codes.
- 2026-11-24: `pair-rejected` and Cancel (Product round 1).
- 2026-11-24/25 (founder): owner access by an **access code made on the target node**
  replaces the "connection code" made on the desktop (with its Tailscale join key) and
  the one-click "Manage this node" claim; Tailscale machines join by sign-in; the
  vocabulary of §0.
- 2026-11-26 (autobyteus-661, founder D-2…D-5): one pairing model with node keys everywhere. Pairing by plain
  address: the peer record carries `address`; `machine`/`account` are `null`; `/rest/remote/pair` carries `address` and a
  `requestId`; `/rest/remote/pair-accepted` / `/rest/remote/pair-rejected` answer that `requestId`; A confirms an acceptance with a signed
  `/rest/remote/pair-confirm` to the address it typed. Known limit (as with today's shared secret): over a plain address a stolen
  node key works from another computer; over the private network the machine check refuses it. Validated:
  [probes/pairing-probe/run-address-pairing-probe.mjs](probes/pairing-probe/run-address-pairing-probe.mjs) (APP, 22/22).
- **Transition of today's data (D-3, D-4):** `peers.json` rows keep `nodeId`, `name`, `baseUrl`, `addedAt` and lose
  `peerSecret`, and those nodes show "Pair again" (one click for nodes this app controls). `ENABLE_REMOTE_COLLABORATION`
  is deleted from `<data>/.env`. The invite text `abpi_`, the shared-secret signature and the switch are removed
  from the code. A sealed migration does this (APP checks the shape on synthesized data like the founder's: 3 paired
  peers, the switch `true`).
- 2026-11-26 (Product F-1, confirmed): Turning Private Network off stops the program and keeps its state (same machine). **Leave** (log out of the network) makes the node a new Tailscale machine with a new stable ID when it joins again. Peer records keep the old `machine`, so its requests are refused (§5), and those nodes are paired again (one click for own nodes). The record does not follow the node key, because a stolen key must not be able to move the binding to another machine.
- 2026-11-27 (founder, D-6): discovery on the local network (§4b) with its own switch `visibleOnLocalNetwork`, off by default; same pairing (§3 by address).
- 2026-11-27 (ARCH-REV-001): §5 now signs from, to, timestamp, nonce, method, path and body hash, keeping NA-9's refusals (wrong receiver, reused nonce, before start; window 300 s); peer record `role` → `relation`, sandbox mark `sandbox`, `addedAt` added.
- 2026-11-27 (ARCH-REV-002 AR-007): message paths aligned with the node's route table: `/rest/remote/info`, `/rest/remote/pair`, `…/pair-accepted`, `…/pair-rejected`, `…/pair-confirm`, `…/unpaired`.
- 2026-11-27 (ARCH-REV-003 AR-007): the grant record carries `relation` and `nameForAsker`; the examples use `relation` and `addedAt`, plus a sandbox example; §3 case 1 says relation.
- 2026-11-27 (ARCH-REV-004 residual): pending pair requests capped at 20 per node, one per asking `nodeId`.
- 2026-11-27 (implementation T-3 question, option b): `/rest/remote/pair` carries `addresses` (ordered candidates) instead of one `address`; the receiver keeps the first that answers as the asker (today's identity probe, moved to the receiver) and refuses when none does. APP 28/28.
- 2026-11-27 (code review CR-001, CR-002; Solution Designer's decision): a grant is bound to `forNodeId`; a different key for a `nodeId` already held with a key is refused (Unpair first); `createPairingGrant` answers the granting node's own ordered `addresses`, and the asker keeps the first that answers as that node (window's address tried first). APP 32/32.
- 2026-11-30 (T-7): the command is `access-code` only (socket, CLI, launcher); `setup-code` is removed (clean cut, DESIGN.md rule 9).

