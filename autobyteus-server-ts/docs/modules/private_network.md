# Private network

## Scope

The node's side of its private network, the slot a network provider fills (autobyteus-661, Stage 2; the
Tailscale extension, `private-network-tailscale`, Your VPN, `private-network-own-vpn`, autobyteus-736, and AutoByteus
VPN, `private-network-autobyteus`, autobyteus-945): nodes in different places reach each other over a private
network that the provider's program (for Tailscale the **AutoByteus Tailscale program**, Tailscale's `tsnet`, its own
repository `AutoByteus/autobyteus-tailscale`, formerly `autobyteus-network`) joins for the node, and nodes on one local network find each other by DNS-SD. The rules are in the
[node access model](../design/node_access_model.md) (NA-6, NA-9; NAS-47…NAS-54) and the
[collaboration model](../design/collaboration_model.md) (CM-12); pairing itself is in
[remote_collaboration.md](./remote_collaboration.md). Vocabulary: [Glossary](../../../GLOSSARY.md#nodes) (*Visible on my
private network / local network*, *Network relay*, *Pair again*).

A provider is one of two kinds (`networkKind` in its description, [extensions.md](./extensions.md)):
- **overlay** (Tailscale, AutoByteus VPN): its program joins a network of its own for the node. The core never imports the extension's
  code. It reaches the network only three ways: the extension's role actions (through the Extension Manager), the
  **caller socket** (inbound connections) and the **network relay** (outbound).
- **routed** (Your VPN): the computer's own VPN carries the traffic. Core admits, discovers and addresses over it itself
  from its own VPN facts; the extension only keeps the owner's choice. See
  [Routed providers](#routed-providers-your-vpn).

An overlay network can also be one the owner makes himself (`ownerRun`, AutoByteus VPN):
[A network the owner makes](#a-network-the-owner-makes).

Code: `src/private-network/`, composed in `src/compositions/private-network-composition.ts`.

## Parts

| Part | Does |
| --- | --- |
| `PrivateNetworkListener` | The caller socket: `<data>/private-network/caller.sock` (mode 0600 in a 0700 folder), on Windows a named pipe `\\.\pipe\autobyteus-private-network-<random per start>`. The program writes one line `AUTOBYTEUS-CALLER {"machine","account","ip"}\n` and then the raw connection; the listener marks the socket with that caller and with the provider that is on (`PrivateNetworkRole.providerId`, stamped by the node; a provider the line claims is ignored) and hands it to the node's HTTP server. A connection without a valid line, or arriving while no provider is on, is closed. The node's TCP port never carries a caller. |
| `NodeAccessGate` (admission) | Admits a marked connection like a local one (the network proved the machine); credentials apply as always. The caller is read with `getPrivateNetworkCaller(request)`; a peer paired over the private network is taken only from its machine on its provider's network (NAS-47: the record's `provider` and `machine` both match the caller's). |
| `NodeVisibility` | The two owner switches, off by default: `PRIVATE_NETWORK_VISIBLE` ("Visible on my private network") and `LOCAL_NETWORK_VISIBLE` ("Visible on my local network"; it turns on only while the node accepts its local network: `LOCAL_NETWORK_NOT_ALLOWED`). While the provider on is `ownerRun`, the private network's switch is `OWNER_RUN_NETWORK_VISIBLE` instead, on by default. |
| `NodeInfoResponder` | `POST /rest/remote/info` (exempt): `{nodeId, name}` over the private network while visible there, or on another connection while visible on the local network; otherwise exactly Fastify's "not found" answer. |
| `PrivateNetworkRole` | The extension that is on and `provides: "private-network"`, resolved at every call (`manager.enabledProvider`; `providerId()`, and `providerName(id)` from the extension list, else the id). Knows the provider's kind (`kindOf`, from its description). Reads its actions strictly: `status` → `{state: notJoined·waitingApproval·joined·expired·signedOut·unreachable, machine?, message}`, `machines` → `[{name, ip, id, account, sharedBy?, online}]`, `relay` → `{port, credential}`; a routed provider's below. Without a provider: `PRIVATE_NETWORK_NOT_SET_UP` ("No private network is set up on this node."); another answer shape: `PRIVATE_NETWORK_BAD_ANSWER`. |
| `PeerConnector` (`remote-collaboration/channel/`) | The only route to a peer. A record with a `machine` is reached only while its `provider` is the one on (otherwise unavailable: "Tailscale is not on", autobyteus-737 REQ-016), and only through the network relay: an HTTP CONNECT tunnel to `<ip>:8000` with `Proxy-Authorization: Basic base64("autobyteus:" + credential)`, one undici dispatcher per relay start. Every sender (requests, pairing messages, the provider relay, the run-observation WebSocket, identity probes) passes the target's dispatcher. Without the relay the peer is unavailable with the reason, never reached directly. |
| `FoundNodes` | The Nodes tab's Found lists. One list per network, neither waiting for the other (`onPrivateNetwork`, `onLocalNetwork`). Private network (while joined): every online machine but this one is asked `POST /rest/remote/info` through the relay at `http://<ip>:8000` (3 s each, 16 at a time); the visible nodes that are neither this node nor paired, each marked `mine` (a machine on the owner's account, not shared) or someone else's (its account, `sharedBy`). Local network: `LocalNetworkBrowser`'s entries, minus this node and its peers. A node on both networks is in both lists, each with that network's address (autobyteus-944). The app leaves out the nodes it controls. |
| `LocalNetworkAnnouncer` | While the local switch is on, the node accepts its local network and listens: DNS-SD `_autobyteus._tcp`, instance name = the node's name (one DNS label, ≤ 63 bytes), its port, TXT `id` = node ID and TXT `addresses` = its local-network IPv4 addresses, best first, at most 8 (autobyteus-944; bridges and tunnels are not among them; the address records the library publishes are those of every interface). Without such an address nothing is announced. Off, or the server closing, withdraws it. Synced when the server listens, at every switch change and each minute, so a changed address is announced again. |
| `LocalNetworkBrowser` | Browses `_autobyteus._tcp` while the Nodes tab looks: a look starts browsing or asks again, then waits 1 s (the app looks 5 times); it stops after 10 minutes without a look. An entry needs a node ID in TXT `id`, a name, a port and TXT `addresses`, read strictly (all IPv4, at most 8); its address is the first of them. |

The mDNS stack is the pure-JS `bonjour-service`; a failure of its socket (port 5353 refused or taken) is logged and
leaves the node unannounced or the list empty. It never stops the node (the library's defaults would throw).

## Pairing over the private network

`pairWithNode(…, machine)` pairs with a node found there (contract §3, §4): the node is asked through the relay, first
at its own private address from this node's machine list (`http://<its ip>:8000`; the addresses a window or a grant
names may be ones the relay cannot reach, PC-F2), this
node offers only its own private address (`http://<its ip>:8000`, from `status`), and the record keeps the peer's
`machine` and the `account` the network lists for it. A pair message that arrives over the private network is probed
back through the relay at the caller's machine; the record keeps the caller's machine and account. Requests between the
two are then taken only from those machines. Not joined: `PRIVATE_NETWORK_NOT_JOINED`; a machine the network does not
list now: `PEER_UNREACHABLE`.

## Routes and GraphQL

| Endpoint | Access | Does |
| --- | --- | --- |
| `POST /rest/remote/info` | exempt | who this node is, by the visibility rules above |
| `GET /rest/remote-access/status` | exempt | the node's identity probe, which pairing needs before any credential exists. It answers the node ID over the private network **also while "Visible on my private network" is off**: Visible switches discovery (`info`), not this route (REQ-005 as written; code review autobyteus-661 T-4, C-03) |
| `GET /rest/private-network/relay` | owner | `{port, credential}` (`no-store`) for the desktop's proxy (one route, set by `PrivateNetworkProxy` on the app windows' session and on the main process's node-request session: the listed private addresses through the relay, everything else DIRECT; the credential answers only the relay's own 407); 409 `PRIVATE_NETWORK_NOT_SET_UP`, 502 for an extension that cannot answer (NAS-54) |
| GraphQL `nodeVisibility`, `setNodeVisibility(privateNetwork, localNetwork)` | owner | the two switches |
| GraphQL `privateNetwork { vpn }` | owner | the card's VPN part: `{state: noVpn·vpnOff·offer·vpnChanged·inUse·container·notRouted, vpns, inUse, previous}` (autobyteus-736) |
| GraphQL `privateNetwork { range server }` | owner | a network the owner makes: its addresses, and its server `{name, here, port, devices}` (autobyteus-945) |
| `GET /rest/private-network/phones` | owner | the phones of a network the owner makes: `{server, outdated, phones: [{device, name, state, paired}]}` (`no-store`). `outdated`: this computer runs the VPN and its extension is older than contract 8; `phones` is then empty |
| `GET`, `POST /rest/remote-access/added-phone` | exempt | the phone just added: this node's name, and its pairing link; anyone else gets the answer of a server without the route |
| `vpn-start` on the local control socket | the node's own computer | one step of starting this node's VPN (the cloud command) |
| GraphQL `useVpnNetwork(address)`, `stopUsingVpnNetwork` | owner | Use this network, Stop using (a routed provider) |
| `GET`, `POST /rest/private-network/provider-switch` | owner | the switch's preview and the switch ([above](#the-provider-switch-c-6)) |
| GraphQL `foundOnPrivateNetwork` | owner | `{state, message, nodes}`; a node found over a routed provider has `machine: null` and its `provider` |
| GraphQL `foundOnLocalNetwork` | owner | `[{nodeId, name, address}]` (autobyteus-944) |
| `GET /rest/node-access/local-network?address=` | owner | `{localNetwork: none·accepted·notAccepted}`: whether a URL or `host[:port]` is on a local network of this node's computer, and whether this node accepts connections from there. A host name is looked up first (2 s). `none` also for this computer itself and Tailscale addresses. A question only: it admits nothing. The window asks before Pair (autobyteus-944) |
| GraphQL `pairWithNode(address, addresses, grant, nodeId, name, machine)` | owner | `machine` pairs over the private network |

## Routed providers (Your VPN)

autobyteus-736. A routed provider uses the VPN this computer is already on. Core owns every fact about it:

- **VPN facts** (`src/remote-access/services/vpn-facts.ts`, `readHostVpns`): each VPN interface (the interface
  classifier's rule) with this computer's address, its `range` and its `acceptedRanges`, read from the routes
  (macOS `netstat -rn -f inet`; Linux `ip -4 route show table all`, which also lists a full tunnel's own table, with
  `/proc/net/route` (the main table only) when `ip` cannot be run; Windows `Get-NetRoute` through PowerShell; a reading
  is reused for 2 s). The `range` is the interface's prefix when wider than /32, else the single private route through it
  (macOS gives a WireGuard `utun` a /32 address), else `null`. `acceptedRanges` are the private routes through the
  interface or its prefix; for a full tunnel, the private ranges. Every other interface's own network (from its
  address and prefix, always known) and every subnet routed through another interface are then left out, so the LAN
  stays refused also when the routes cannot be read (code review CR-001).
  Never a public range, never `0.0.0.0/0`. The server part gets them as `ctx.hostNetwork.vpns()`.
- **The role's actions** (C-2): `status` → `{state: notJoined·joined·unreachable, message, machine: null, chosen:
  {range}·{address}·null, network: {address, range, interface}·null}` (`joined` ⇔ `network`), `useNetwork {address}`
  and `stopUsing` (each answers the `status`). `PrivateNetworkRole.useNetwork` refuses an address that is not a
  connected VPN (`VPN_NOT_CONNECTED`), and both refuse without a routed provider on (`PRIVATE_NETWORK_NOT_SET_UP`).
  `vpnInUse()` is the VPN in use with its accepted ranges; `vpnOverview()` classifies the Private network card's state
  (in order: container, not routed, in use, a different VPN, VPN app off, offer, no VPN).
- **Admission** (NA-3): `NetworkAdmissionFacts.vpnNetwork` is the in-use VPN's `acceptedRanges` (with the provider
  switch's hold, below); `NetworkAdmission` admits a client inside them. Use, Stop using and a switch raise the change
  at once (`NodeNetworkService.admissionFactsChanged`, no restart). A change raised during a refresh reads again.
- **Discovery:** `NodeInfoResponder` answers `/rest/remote/info` while "Visible on my private network" is on to a caller
  inside the accepted ranges. `FoundNodes` scans the `range` (`VpnScanner`: at most a /24, this computer's address left
  out, ports 29695 and 8000, `POST /rest/remote/info`, 1.5 s each, 512 at a time); a wider range is `tooLarge`, an
  unknown one `rangeUnknown`, each with no nodes. Found nodes have `machine: null` and the `provider`.
- **Pairing and peers:** a pair made with an address inside the in-use accepted ranges records
  `provider: "private-network-own-vpn"` and `machine: null` (C-4; `peers.json` allows a provider without a machine).
  `PeerConnector` reaches such a peer by its plain address while that provider is on, and otherwise reports it
  unavailable ("Your VPN is not on"); a provider-alone row of an overlay provider is unavailable.
- **Access code:** its default address is `http://<VPN address>:<listen port>` while a VPN is in use, the node listens
  on it and it has no private-network address of an overlay provider (`reachableAddressesFor`,
  `compositions/node-access-composition.ts`; the code's other addresses are the accepted local-network ones).
- **Removal** (REQ-008): removing the routed provider that was on turns "Visible on my private network" off (its
  `choice.json` goes with its folder).

### The provider switch (C-6)

`ProviderSwitch` (`src/private-network/provider-switch.ts`) is the only place that turns one provider off and another on
in one step. `POST /rest/private-network/provider-switch {to, address?}` validates (`to` installed and a provider;
routed: a VPN connected, `VPN_NOT_CONNECTED`; several connected and no address, `VPN_NOT_CHOSEN`; also
`EXTENSION_NOT_INSTALLED`, `PROVIDER_ALREADY_ON`, `PROVIDER_SWITCH_RUNNING`; 409), answers `202 {started: true}` and runs
on the node:
1. **Hold:** a routed old provider's accepted ranges stay admitted until the switch ends.
2. The old provider off, `to` on; a routed `to` uses the chosen VPN (`useNetwork`).
3. **Wait** up to 60 s: a routed target is ready when its VPN is in use; an overlay target when its `status` is `joined`.
   A network the owner makes that is not set up yet (`needsSetup`) is not waited for: he sets it up after the switch.
4. **Ready:** the shared visibility switch off, result `switched`. **Not ready or an error:** `to` off, the old provider
   on again (a routed one with its kept choice), result `failed` with the reason ("Tailscale did not connect within
   60 s: open Tailscale on this node to sign in, then switch again."). For an `ownerRun` target the result also keeps
   `cause {code: noAnswer·portInUse·notStarted, server, port}`, read from its last status, so that the dialog can say
   what to do. The hold is released either way.

`GET /rest/private-network/provider-switch?to=<id>` (`no-store`) is the dialog's preview: `{from, to, toKind, vpns,
pairedOverFrom, needsChoice, blocked, targetReady, needsSetup, endsFor, switching, lastSwitch}` (`endsFor`: the devices
for which the present network ends, when this computer is its server); `lastSwitch {to, outcome, reason, cause, at}` is
kept in memory, so a window that lost the node reads the outcome after reconnecting. A restart during the wait loses the
hold and the result.

## A network the owner makes

autobyteus-945. AutoByteus VPN (`private-network-autobyteus`) is an overlay provider whose network the owner makes: one
computer is its server, the others join it with a code, and phones connect with the WireGuard app. For the node it is an
overlay provider like Tailscale (caller socket, relay, port 8000, pairing by `machine`), with these differences.

- **Status.** The role also reads `range`, `server {name, here, port, devices}` and `problem`
  ([extensions.md](./extensions.md#a-network-the-owner-makes-ownerrun)). The network is `10.94.0.0/24`; its server is
  `10.94.0.1`.
- **Visibility.** Only devices the owner added are on this network, so its switch is its own and on by default. A
  provider switch turns the shared switch off, not this one; removing the extension puts this one back to on.
- **Facts of the computer.** The program cannot tell which local network it is on; the node can. Its server part gets
  `ctx.privateNetwork.host()` and reports it to the program. The program looks up the public address while it keeps that
  address, or a domain name, current, and while the computer is on another local network than its home (where the address
  was set). It takes over a changed address, and updates the domain name, only at home.
- **The Windows app.** Its node runs in WSL, which other devices usually cannot reach, so `host()` says `inWindowsApp`
  and the program offers no Start there: it joins a VPN only (`page.canStart`, refusal `CANNOT_START`). A phone on the
  VPN still reaches it, through the server.
- **A phone** (`PrivateNetworkPhones`). The extension's page makes a WireGuard configuration for a new device, or a new
  one for a phone it knows, and its server part tells the node (`ctx.privateNetwork.phoneAdded`); the node never sees
  the configuration. For 30 minutes, kept in memory, and until it has paired, that device, and no other, may ask over
  the network who this node is (`GET /rest/remote-access/added-phone`) and get an ordinary pairing link for
  `http://10.94.0.1:8000` (`POST`). Which device asks comes from the caller line of its connection,
  never from the request. When a phone pairs over this network, its paired record keeps the device
  (`privateNetworkDevice`), and the node names the device after the phone. Removing the device
  (`ctx.privateNetwork.deviceRemoved`) revokes the phone.
- **The cloud command** (`HeadlessVpnStart`, DS-6). The launcher's `vpn` command asks the local control socket
  `vpn-start {port, address}` every second. Each call takes one look and answers at once: install, turn on, start the
  VPN with the public address, then a join code. It refuses while another network provider is on, and on a computer that
  joined another's network.
- **Removal.** `removeWarning` names the devices for which the VPN ends.

### What AutoByteus VPN's program opens

The program (`autobyteus-vpn`, `AutoByteus/autobyteus-tailscale`, `cmd/autobyteus-vpn`) runs WireGuard in userspace
(`wireguard-go`) over a userspace TCP/IP stack, without administrator rights and without a network interface of the
computer.

- **UDP, all interfaces:** WireGuard's transport (`udp4` and `udp6`). The server uses the port the owner chose (51820
  by default); a joined computer any port. WireGuard answers only a handshake of a key it knows: a device of this
  network, or the one-time key of an unexpired join code. Anyone else gets no reply.
- **One TCP listener, on `127.0.0.1` only:** the network relay.
- **Ports 8000 and 8001 on the private address** are on the userspace stack, not operating-system sockets. 8000 hands
  each connection to the node with the device WireGuard proved; 8001 is what a server and its joined computers say to
  each other. A join code's one-time address reaches 8001 only.
- **Outbound, on the server only:** the public address is asked from `checkip.amazonaws.com`, else `api.ipify.org`,
  and a domain name is updated at the provider the owner named, with his domain user and password. A joined computer
  looks up the server's name and sends WireGuard packets to it. There is no account, no coordination server and no
  relay of anyone's.

## The program's interface (what a network provider's program must match)

- Its server part gets `ctx.privateNetwork {callerSocketPath, nodePort, host, deviceRemoved, phoneAdded, connectedPhones}`
  ([extensions.md](./extensions.md)).
- Inbound: it listens on its machine's private address, port **8000**, and hands each connection to `callerSocketPath`
  with the caller line.
- Outbound: an HTTP CONNECT relay on 127.0.0.1 with a credential new at every start, user name `autobyteus`.

### What the program opens, and why nothing is exposed to the public internet

**What it opens.** The AutoByteus Tailscale program opens these sockets and connections, and no others:
- **One TCP listener, on `127.0.0.1` only:** the network relay, at a free port (`internal/relay/relay.go:104`,
  `net.Listen("tcp", "127.0.0.1:0")`).
- **Port 8000 on the private address, which is not an operating-system socket.** It is a listener on tsnet's userspace
  network stack: "Listen announces only on the Tailscale network" (`internal/program/program.go:59` →
  `internal/membership/network.go:133`; `tailscale.com/tsnet/tsnet.go:1349`).
- **Two UDP sockets on all interfaces:** magicsock, WireGuard's transport. One is `udp4` and one `udp6`, bound as
  `ListenPacket(":<port>")` (`tailscale.com/net/sockopts/reuseport.go:73`, via `wgengine/magicsock/magicsock.go:3957`).
  The port is chosen at random, because the program leaves tsnet's `Port` at zero (`internal/membership/network.go:107`;
  `tsnet.go:344`).
- **Outbound HTTPS only, with no listener:**
  - to the coordination server: `https://controlplane.tailscale.com` unless `ControlURL` or `TS_CONTROL_URL` names
    another (`internal/membership/network.go:311`; `tailscale.com/ipn/prefs.go:42`);
  - to DERP relays: `https://<derp host>/derp` (`tailscale.com/derp/derphttp/derphttp_client.go:285`).

**What the UDP sockets accept.** They accept only three kinds of packets:
- **WireGuard packets authenticated by a peer's key.** `receiveIP` hands them to WireGuard (`magicsock.go:1937`).
- **Disco messages sealed to this node's disco key.** One that does not open is dropped (`magicsock.go:2354`, `2367`).
- **Replies to this node's own STUN requests.** A STUN binding is answered only when its transaction ID is in flight
  (`magicsock.go:1965`; `tailscale.com/net/netcheck/netcheck.go:345`).

**How the node is reached.** Its API is reached only through that authenticated tunnel. The program hands each
connection it accepts on the tailnet to the node's caller socket, with the caller the network names (`WhoIs`,
`internal/handover/handover.go:51`). The node's own TCP port never carries a caller (above).

**Why REQ-014 holds.** Nothing listens on the internet for a request to answer: the only TCP listener is on loopback, and
no service answers on a public interface. The UDP sockets are the transport WireGuard needs. They answer nothing that is
not authenticated, so a stranger who sends to them gets nothing back.

Sources: `AutoByteus/autobyteus-tailscale` (then named `autobyteus-network`) at `25f22aa` (2026-12-01), with its pinned `tailscale.com v1.106.1` (`go.mod`).
The facts were given in Task autobyteus-685's comment of 2026-12-02 and checked against that code (autobyteus-685 E2-4).

## Tests

- A network the owner makes: `tests/unit/private-network/private-network-phones.test.ts` and `headless-vpn-start.test.ts`,
  and `tests/e2e/private-network/added-phone-routes.e2e.test.ts` (the added phone's routes over a real caller socket).
  The extension and its program are tested in their own repositories.
- `tests/unit/private-network/`: the listener on every platform (a named pipe on Windows: workflow
  `.github/workflows/private-network-windows.yml`), visibility and `/rest/remote/info`, the role, the relay route,
  FoundNodes (with an end-to-end case through a stand-in relay into a real caller socket), the announcer and browser
  over an in-memory network.
- Routed providers: `tests/unit/remote-access/vpn-facts.test.ts` (route readers per OS from captured outputs),
  `tests/unit/private-network/vpn-scanner.test.ts`, `provider-switch.test.ts` (with the real role and admission), and
  the routed cases of the role, admission, responder, FoundNodes, pairing and connector tests. The extension itself is
  tested in `AutoByteus/autobyteus-extensions`.
- `tests/unit/remote-collaboration/remote-collaboration/peer-connector.test.ts`: every sender through a stand-in relay
  (`tests/helpers/fake-network-relay.ts`).
- Gated: `RUN_LOCAL_NETWORK_MDNS=1` runs `tests/integration/private-network/local-network-mdns.integration.test.ts` on this
  computer's real multicast DNS (a test-only service type).
