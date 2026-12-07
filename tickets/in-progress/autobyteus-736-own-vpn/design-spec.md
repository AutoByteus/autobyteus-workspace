# Design Spec — autobyteus-736: the "Your VPN" network provider, and switching providers

## Solution And Approval Basis

- **Current solution revision:** SR-001.
- **Requirements:** `requirements-doc.md`, Approved 2026-12-07. The founder delegated the approval to the Solution Designer's validation ("you are validate okay after you're validate okay then you will implement").
- **Supplement:** the Product Team's approved UI/UX specification, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/own-vpn-736/ui-ux-spec.md` (design repository `personal` @ `28f89215`; VIS-001…054; D1–D14). This design implements it; its "Data, Contract, And Mock Boundaries" table is decided here.
- **User approval of the design:** delegated to the Solution Designer's validation (above). The founder sees the result; independent architecture review is required (High).
- **Status:** Ready for architecture review.
- **Investigation notes:** `investigation-notes.md` (the WireGuard, OpenVPN and macOS proofs: evidence 01–09).
- **Authorities read (this conversation, 2026-12-05…07):** `references/architecture-design.md`; `references/design-principles.md`; `DESIGN.md` (rules 7, 9 with its second exception, 10, 13); `autobyteus-server-ts/docs/design/data_migration_guideline.md`; `autobyteus-server-ts/docs/design/node_access_model.md` (NA-3, NAS-28, NAS-47); `GLOSSARY.md`.
- **Conflicts:** none.

## Current-State Read

- **Admission** (`node-access/services/network-admission.ts`): a snapshot of facts from `NodeNetworkService.readAdmissionFacts()` (Tailscale addresses, the allowed local network), refreshed every 30 s, on `onAdmissionFactsChanged`, and on a refused address (at most every 5 s), plus `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`, read once per process (hence today's restart).
- **Interface classification** (`remote-access/services/network-interface-classifier.ts`): a private IPv4 address with no hardware address is a VPN address (`vpnAddresses`). Phone Setup's "Your VPN" way uses it. No ranges, no routes.
- **Routes:** `remote-access/services/default-route.ts` reads the default route on macOS (`/sbin/route`) and Linux (`/proc/net/route`); not on Windows.
- **The provider role** (`private-network/private-network-role.ts`) assumes an overlay provider (Tailscale): `status` {state, machine{ip,id,account}}, `machines`, `relay` (an HTTP CONNECT tunnel), plus the caller socket for identities.
  - `FoundNodes` asks each machine through the relay at port 8000.
  - The access code's address is `http://<machine ip>:8000` while joined (`node-access-composition.ts` `reachableAddressFor`).
  - Peers bound to a machine are reached only through the relay, and admitted only from that machine with its provider (737, NAS-47).
- **Extensions:** one on per role (`EXTENSION_ROLE_TAKEN`); `offeredOn` is validated strictly (`extension-description.ts:70`); `contractVersion` must equal 1 (`extension-manager.ts:291`).
- **The gap:** nothing in core knows a **routed** provider: one where the computer's own VPN routes, there is no caller identity and no relay, admission works by range, discovery works by asking addresses, and peers are reached by plain address.

## Task Size And Architectural Risk

- **task_size:** Large. Core server (admission facts, VPN facts with routes, the role's routed kind, discovery, the access code, the provider switch, peers), web (the approved UI: card, found list, dialog, Extensions), a new extension package, and contract additions.
- **architectural_risk:** High. It changes who may connect to a node (admission; node access model), adds a stored contract field (`peers.json` provider without a machine), raises the extension contract version, and adds a remote-safe switch.
- **Escalation:** any finding that admission could accept a public or LAN address through Your VPN; any need to change stored data beyond what is below.

## Architecture Investigation Evidence

| Source | Observation | Supports |
| --- | --- | --- |
| evidence 03–06 (WireGuard, Linux) | Refused without a range; works with one; `vpnAddresses` known; visibility refused for a VPN; pairing by address; a 254-address scan in 1.6 s | REQ-001…005 |
| evidence 07–08 (OpenVPN tun) | Identical; `tun0` `link/none`, detected as a VPN | VPN-agnostic |
| evidence 09 (macOS `utun`, a GitHub runner) | A /32 client address with its subnet only in the routes (`netstat -rn -f inet`: `10.77/24 utun4`); a /24 address seen as /24; `utun` numbering varies | DEC-736-03; the choice is stored by range (C6) |
| `network-admission.ts` | The facts snapshot plus a change listener | Admission gains VPN ranges without a restart |
| `default-route.ts` | The existing per-OS route readers | The owner for VPN routes |
| `extension-description.ts:70`, `extension-manager.ts:291` | `offeredOn` is strict; the contract version equals 1 | Contract version 2 for routed providers (below) |
| `private-network-role.ts`, `found-nodes.ts`, `peer-connector.ts`, `node-key-peer-verifier.ts:90`, `peer-store.ts` | Overlay-only assumptions | The routed branch of each, below |

## Intended Change

Teach core a second provider kind, **routed**, implemented once in core, so that any routed provider is a small extension. Ship **"Your VPN"** as the first routed provider. Add a **provider switch** that runs entirely on the node.

## Data Contract (designed first; validated below)

### C-1 Extension contract version 2 (the extension contract is frozen; DESIGN.md rule 9, second exception)

A routed provider cannot work on an older AutoByteus, whose core cannot admit, discover or address over it. That is exactly "a change an older AutoByteus cannot handle". So `contractVersion: 2` is introduced. An older app shows "Needs a newer AutoByteus"; this app supports versions 1 and 2. Version 2 = version 1 plus:

| Where | Field | Meaning | Read by |
| --- | --- | --- | --- |
| `extension.json` / catalog entry | `networkKind: "routed"` (only with `provides: "private-network"`; absent = the overlay kind, as Tailscale) | The provider uses the computer's own VPN | `ExtensionManager`, `PrivateNetworkRole` |
| same | `needsHostNetwork: true` (optional) | The extension needs the computer's own network interfaces, so a node in a container cannot use it | `ExtensionManager` → item `notAvailableReason: "container"` (UIS-001 Docker) |
| server part `Context` | `ctx.hostNetwork` (given only to a routed provider): `vpns(): Promise<HostVpn[]>`; `changed(): void` (tells core to re-read admission now) | Core is the one owner of the VPN facts; the extension never classifies interfaces | the Your VPN server part |

`HostVpn` = `{ interface: string, address: string, range: string | null, acceptedRanges: string[] }`:
- `range` is the VPN's network as shown to the user: the interface's prefix when wider than /32, else the single private route through the interface, else `null`.
- `acceptedRanges` is what admission may accept: the private routes through the interface, or the prefix. For a full tunnel: the private ranges minus every subnet routed through another interface. It is **never** a public or non-private range, and never `0.0.0.0/0`.

### C-2 The routed role's actions (a routed provider answers these; an overlay provider is unchanged)

| Action | Answer | Notes |
| --- | --- | --- |
| `status` | `{ state: "notJoined" \| "joined" \| "unreachable", message, machine: null, chosen: { range } \| { address } \| null, network: { address, range, interface } \| null }` | `chosen` = the stored choice (`choice.json`), whether or not it is connected now (ARCH-REV-001 AR-001). `network` = the connected VPN matching it. `joined` ⇔ `network` ≠ null |
| `useNetwork` `{ address }` | the `status` | Stores the choice: by `range`, or by `address` when the range is `null`. `VPN_NOT_CONNECTED` when that address is not a connected VPN |
| `stopUsing` | the `status` | Clears the choice |

The extension-owned file `<ctx.dir>/choice.json` holds `{ "range": "10.77.0.0/24" }` or `{ "address": "10.77.0.2" }`. It is read at every `status` against `ctx.hostNetwork.vpns()`:
- the same range connected → in use;
- the chosen range missing, another connected → `vpnChanged` (offered, never used);
- none → `vpnOff`.

Removing the extension deletes the file with its folder (REQ-008).

### C-2a The Private network card's VPN states, walked from C-2 to C-5 (AR-001)

Core classifies `vpn.state` from two facts:
- the role's `status.chosen` / `status.network`;
- `ctx.hostNetwork.vpns()`, the same `vpns` core gives the card.

One owner, `PrivateNetworkRole.vpnOverview()`; the extension never classifies. Order of the rules: container → not routed → in use → changed → off → offer → none.

| UIS-002 state (spec) | Rule | Example status → `vpn` (C-5) |
| --- | --- | --- |
| container (VIS-031) | the node `runsInContainer` (item `notAvailableHere/container`; the provider is never installed) | — → `{ state: "container", vpns: [], inUse: null, previous: null }` |
| in use (VIS-006) | `chosen` matches a connected VPN (by range, or by address when the range is unknown) | `{ chosen:{range:"10.77.0.0/24"}, network:{address:"10.77.0.2", range:"10.77.0.0/24", interface:"utun4"} }`, vpns 1 → `{ state:"inUse", inUse:{address:"10.77.0.2", range:"10.77.0.0/24"}, previous:null }` |
| different VPN (VIS-026) | `chosen` set, not connected, another VPN connected | `{ chosen:{range:"10.77.0.0/24"}, network:null }`, vpns `[{address:"10.9.0.4", range:"10.9.0.0/24"}]` → `{ state:"vpnChanged", vpns:[…], previous:{range:"10.77.0.0/24"} }` |
| VPN app off (VIS-019) | `chosen` set, no VPN connected | `{ chosen:{range:"10.77.0.0/24"}, network:null }`, vpns `[]` → `{ state:"vpnOff", previous:{range:"10.77.0.0/24"} }` |
| offer, range known (VIS-004) | no choice, one VPN, range known | `{ chosen:null }`, vpns `[{address:"10.77.0.2", range:"10.77.0.0/24"}]` → `{ state:"offer", vpns:[…] }` |
| offer, range unknown (VIS-022) | no choice, one VPN with `range: null` | vpns `[{address:"10.77.0.2", range:null}]` → `{ state:"offer", vpns:[…] }`; the found list says `rangeUnknown` |
| several (VIS-024) | no choice, 2+ VPNs | vpns with 2 entries → `{ state:"offer", vpns:[…2] }` |
| no VPN (VIS-018) | no choice, no VPN | → `{ state:"noVpn" }` |
| turned off (VIS-021) | the provider is installed but off | the role has no provider on → the card's existing setup-off line (737); `vpn` is `{ state:"notRouted" }` |

### C-3 Admission facts (core, `NetworkAdmissionFacts`)

Adds `vpnNetwork: { acceptedRanges: string[] } | null`: the routed provider in use and connected, read from `ctx.hostNetwork` for that provider. `NetworkAdmission` admits a client address inside `acceptedRanges`. `PrivateNetworkRole` raises the change after `useNetwork`, `stopUsing` and a switch, so there is no restart.

### C-4 Peer row (`peers.json`)

`provider` is allowed **without** `machine` only for a routed provider (the writer, `PeerPairing`, sets it so only while a routed provider is in use; the reader accepts the combination and `PeerConnector` treats an unknown or non-routed provider-alone row as unavailable): a pair made while Your VPN is in use records `provider: "private-network-own-vpn"`, `machine: null`. The reader rule changes from "machine ⇒ provider" (737) to "machine ⇒ provider; provider alone allowed".
- Existing rows: unchanged.
- No released row has a provider without a machine, so no migration.

### C-5 The node's API to the app (one release with the app: a clean cut)

- **GraphQL `privateNetwork`:** gains `vpn: { state: noVpn | vpnOff | offer | vpnChanged | inUse | container | notRouted, vpns: [{ address, range, interface }], inUse: { address, range } | null, previous: { range | address } | null }`.
- **Mutations:** `useVpnNetwork(address)` and `stopUsingVpnNetwork` (owner).
- **`foundNodes.privateNetwork.nodes`** for a routed provider: from the scan, `{ nodeId, name, address, machine: null, provider }`. The state `tooLarge` (range > /24) or `rangeUnknown` comes with no nodes.
- **`GET /rest/private-network/provider-switch?to=<id>`** (owner): the preview.
  - `{ from, to, vpns, pairedOverFrom: [{ nodeId, name }], needsChoice: boolean, blocked: "VPN_NOT_CONNECTED" | null }`.
  - "Controlled nodes reached over Tailscale" and "this window reaches the node over …" are worked out by the desktop app, not the node (UIS-005).
- **`POST /rest/private-network/provider-switch {to, address?}`** (owner): the switch (C-6). Errors: `VPN_NOT_CONNECTED`, `VPN_NOT_CHOSEN`, `EXTENSION_ROLE_TAKEN` (unchanged for the direct path).
- **Extension item:** `notAvailableReason` adds `"container"`.

### C-6 The switch (one operation on the node; DEC-737-11; ARCH-REV-001 AR-002)

**Rule:** a switch never leaves the node unreachable through the network it was reachable on, until the new provider is ready.

`ProviderSwitch.switch(to, address?)` runs as one process step after the request is accepted. The HTTP answer may be lost; the node finishes anyway.
1. **Validate:**
   - `to` is installed and provides the role;
   - if routed: a VPN is connected (`VPN_NOT_CONNECTED`), and an `address` is chosen when several are connected (`VPN_NOT_CHOSEN`).
2. **Hold** the old provider's reach for the transition:
   - if the old provider is **routed**, its current `acceptedRanges` stay in the admission facts as a transition hold (`vpnNetwork` comes from the hold) until step 5 ends;
   - if it is **overlay**, it cannot stay on (one provider on per node, and one program), so it is restored in step 5 on failure.
3. Turn the old provider off; turn `to` on; if routed, call `useNetwork {address}`.
4. **Wait for ready**, bounded: poll `to`'s `status` until `joined`, for at most **60 s**.
   - A routed target is ready at once (its VPN is connected, as validated).
   - An overlay target (Tailscale) is ready when it reports `joined`. A Tailscale that was never signed in, or whose sign-in expired, never does.
5. **Finish:**
   - **ready** → release the hold; turn visibility (`PRIVATE_NETWORK_VISIBLE`) off; result `switched`;
   - **not ready, or any error** → turn `to` off; turn the old provider back on (a routed one with its kept `choice.json`, so it is in use again at once); release the hold; result `failed` with the reason ("Tailscale did not connect within 60 s: open Tailscale on this node to sign in, then switch again").
6. **The result** is kept in memory as `lastSwitch {to, outcome, reason, at}`. The `GET` preview returns it, so a window that lost its connection sees it after reconnecting. The dialog shows "Switching…" and then the outcome.

**Readiness facts known before enabling** (shown in the preview as `targetReady: "yes" | "unknown"`):
- a routed target is `yes` when a VPN is connected;
- an overlay target is `unknown` (it can only tell by starting).

The dialog keeps the approved copy. When the window would lose the node, the remote warning already shows; the bounded wait and rollback make that safe.

**Tests:**
- a stand-in overlay that never joins: switch from Your VPN → after 60 s (shortened in tests) Your VPN is in use again; a client in the VPN range is admitted throughout (the hold), before, during and after;
- a stand-in overlay that joins: switched; the hold released; visibility off;
- a routed target with no VPN: refused before any change.

### Contract validation

| Scenario | Steps | Served |
| --- | --- | --- |
| SCN-001 Install | The catalog entry (v2, routed, needsHostNetwork) → item `notInstalled`; in a container → `notAvailableHere/container` | Yes |
| SCN-002 Use | `vpn.state = offer` (`vpns` from core) → `useVpnNetwork` → role `useNetwork` → `choice.json` → change → admission accepts `acceptedRanges` | Yes; proven mechanics (R, O2) |
| SCN-003 Visible / found | `PRIVATE_NETWORK_VISIBLE` → `NodeInfoResponder` answers callers within the accepted ranges; `FoundNodes` scans `range` (≤ /24) on ports 29695 and 8000 | Yes (D1, O5) |
| SCN-004 Control / pair | Control = the existing access code; Pair records `provider` without a machine (C-4) | Yes (P1–P5) |
| SCN-005 Code | `reachableAddressFor`: routed in use → `http://<vpn address>:<listen port>` | Yes (F1/F2 facts) |
| SCN-006 VPN off / changed / no range / several / large | `status` versus `vpns()`; the per-state UI | Yes (evidence 09 for macOS) |
| SCN-007 Switch | Preview → `POST` → C-6; a remote window may lose the node; the node completes | Yes (design) |

**Checks run:** the WireGuard, OpenVPN and macOS probes (evidence 01–09).

**Facts refresh after a VPN disconnect or reconnect** (review note): admission re-reads on a refused address (at most every 5 s) and every 30 s. A reconnect is therefore admitted within about 5 s of the first refused attempt. A disconnect needs nothing: no packet arrives over a missing interface. **Contract changes the validation caused:** the range from routes (macOS /32), and the choice stored by range (`utun` renumbering).

## Persisted Data / State Transition Decision

**Directly Usable — No Migration.**
- `peers.json` gains a permitted combination (provider without machine) that no released row has.
- `choice.json` is a new file owned by the extension.
- `PRIVATE_NETWORK_VISIBLE` is reused.
- Extension descriptions grow under contract version 2; the catalog's v1 entries are unchanged.
- No app-data migration.

## Spines (primary)

- **DS-1 Use:** `Card → GraphQL useVpnNetwork → PrivateNetworkRole (routed) → extension useNetwork → choice.json → hostNetwork.changed → NodeNetworkService.readAdmissionFacts (vpnNetwork) → NetworkAdmission snapshot`
- **DS-2 Inbound:** `TCP connection → NodeAccessGate → NetworkAdmission.admits (client ∈ acceptedRanges) → credential as always`
- **DS-3 Discover:** `Found card → GraphQL foundNodes → FoundNodes (routed branch) → VpnScanner (range ≤ /24 × ports 29695, 8000; POST /rest/remote/info, 1.5 s, bounded concurrency) → list`
- **DS-4 Pair:** `pairWithNode(address) → PeerPairing (provider = routed provider in use; machine null) → peers.json`
- **DS-5 Switch:** `Dialog → POST provider-switch → ProviderSwitch (C-6) → ExtensionManager setEnabled ×2 → role useNetwork → visibility off`
- **DS-6 Access code:** `Create access code → AccessCodeService → reachableAddressFor (routed: VPN address + listen port)`

## Ownership

| Owner (new / changed) | Owns |
| --- | --- |
| `remote-access/services/vpn-facts.ts` (new) | Each VPN interface with its address, range and accepted ranges. It reuses the classifier's rule and reads the routes: macOS `netstat -rn -f inet`, Linux `/proc/net/route`, Windows `Get-NetRoute` through PowerShell. The single owner of "which VPNs this computer is on" |
| `remote-access/services/node-network-service.ts` | Admission facts gain `vpnNetwork` from the routed provider in use (asked through the role) |
| `private-network/private-network-role.ts` | Knows the provider's kind (from its description). Routed: `status` with `network`, `useNetwork`, `stopUsing`, `providerId` |
| `private-network/vpn-scanner.ts` (new) | Scanning a range ≤ /24 on the known ports |
| `private-network/found-nodes.ts` | The routed branch uses the scanner |
| `private-network/provider-switch.ts` (new) | C-6 |
| `private-network/node-info-responder.ts` | Routed: answers while `PRIVATE_NETWORK_VISIBLE` is on, to callers within the accepted ranges |
| `extensions/*` | Contract v2 (`networkKind`, `needsHostNetwork`), `ctx.hostNetwork`, `notAvailableReason: container` |
| `remote-collaboration/*` | C-4 store rule; `PeerPairing` writes `provider` for routed; `PeerConnector`: a routed-provider peer is reached by plain address and is unavailable while its provider is not on (737 AC-017 behavior) |
| `compositions/node-access-composition.ts` | `reachableAddressFor`, routed branch |
| web | The approved UI (spec UIS-001…007): `PrivateNetworkCard` (the VPN states), `VpnFoundCard`, `ProviderSwitchDialog`, Extensions container reason and switching, paired-over labels; texts from the design repository |
| `AutoByteus/autobyteus-extensions` `private-network-own-vpn/` (new) | `extension.json` (v2, routed, needsHostNetwork, name "Your VPN"); a server part (status/useNetwork/stopUsing, `choice.json`); its page (UIS-003: facts, "Also connected", Stop using); tests; a catalog entry prepared (released on the founder's word) |

**Dependency rules:**
- The extension never classifies interfaces or touches admission; it reads `ctx.hostNetwork`.
- Admission reads facts only; it never calls the extension per request.
- `ProviderSwitch` is the only place that turns two providers off and on in one step.

## Security

- The node access model is updated: NA-3 adds "the routed provider's accepted ranges", and NAS rows are added for Your VPN in use, not in use, and a full tunnel.
- Accepted ranges are private only. LAN subnets and public addresses are never accepted through Your VPN.
- Credentials are unchanged.
- A container never offers Your VPN.
- Discovery answers only while visible, and only to the accepted ranges.

## Removal Plan

- **Nothing is removed.** `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` stays (operators).
- **The overlay paths are unchanged.**
- **Dead code:** none known; implementation checks the touched files.

## Backward-Compatibility Rejection Log

| Candidate | Decision |
| --- | --- |
| An older app driving a routed provider | Not attempted: contract version 2 shows "Needs a newer AutoByteus" (the frozen contract's own mechanism) |
| Mapping a routed provider onto the overlay actions (`machines`, `relay`) | Rejected: two meanings for one contract |

## Change Sequence

1. Core VPN facts and routes (with unit tests per OS parser, using captured outputs as fixtures: macOS from evidence 09, Linux from 01–08).
2. Contract v2 (description, manager, `ctx.hostNetwork`, container reason).
3. The routed role, admission facts, responder, scanner, access code.
4. Peers (C-4) and the provider switch.
5. Web UI per spec.
6. The extension package (its own repository; a ticket worktree from `origin/main`).
7. Docs: `extensions.md` (v2), `private_network.md`, `node_access_model.md`, GLOSSARY ("routed provider", "Your VPN").

## Verification Intent (for API/E2E)

- Real WireGuard and OpenVPN networks in throwaway containers (the probes in `probes/`) running the **built** server with the extension installed:
  - Use → accepted without a restart;
  - visible/found;
  - pair (provider recorded);
  - control with an access code carrying the VPN address;
  - VPN off/on → used again;
  - a different range → offered;
  - a full tunnel → only private routed addresses accepted (and a LAN address refused);
  - a switch from a stand-in overlay provider to Your VPN while a client watches over the overlay.
- macOS facts on a GitHub macOS runner (the probe workflow), the VPN facts parser.
- Windows: `Get-NetRoute` parsing on a Windows runner with WireGuard for Windows. If it cannot be installed there, an evidence decision.
- Never on the founder's or Alex's machines.

## Follow-ups

None yet.

## Guidance For Implementation

- Start from the probes (`probes/wg736-probe.sh`, `ovpn736-probe.sh`, `probe-736-macos-vpn.yml`) and the evidence.
- Never print keys, access codes or credentials.
- Never touch the founder's nodes, Alex's Mac mini or the router.
