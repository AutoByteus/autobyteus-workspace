# Design Spec — autobyteus-945: AutoByteus VPN

## Solution And Approval Basis
- Solution revision: `SR-015` (answers CRR-006: macOS firewall, a wrong server name, the server's name; and ARCH-REV-007). Before it, SR-012 and SR-013 (Windows, DEC-012; passed by ARCH-REV-006). Before it, SR-010 (the shown name) and SR-009 (answers CRR-001: when a public address counts, and a code pasted on the wrong computer; passed by ARCH-REV-004). Requirements: `requirements-doc.md`, Approved by the Solution Designer within the user's direction, 2026-12-24 (SR-004); REQ-016 added by the user.
- Behavior-defining supplements: the Product Team's approved screens, `autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md` (binding for words, layout and order). Contract: `data-contract.md`.
- User approval of the design: not required (the architecture review's Pass is enough, `DESIGN.md`).
- Design status: `Ready`. Evidence: `investigation-notes.md`.
- Authorities read, 2026-12-24: `references/design-principles.md`; root `DESIGN.md`; `docs/design-cases.md` (index and the first cases); `autobyteus-server-ts/docs/modules/{extensions,private_network}.md`; `docs/design/node_access_model.md` (rules, scenarios).
- Conflicts between project and general principles: none found.
- File references are to `personal` at `76b3e1dce8`; `834:` means branch `codex/autobyteus-834-shared-file-system` at `f4e92880db` (its two later commits, to `b5fd55170b`, change documents only); `ts:` the repository `autobyteus-tailscale` at `c0ab487`; `ext:` `autobyteus-extensions` at `16d283b`.

## Words
- **Server**: the computer that runs the VPN. **Member**: a computer that joined by code. **Device**: a member, phone or file. **Program**: `autobyteus-vpn`, the Go program the extension downloads.

## Current-State Read
- A network provider is an extension with `provides: "private-network"`. The overlay kind (Tailscale) runs a program that hands each connection to the node's caller socket with a proved caller, and answers `status`, `machines`, `relay` (`private-network-role.ts`, `private-network-listener.ts`). Our VPN fits this role as it is.
- Two places assume the overlay provider is Tailscale:
  - the relay accepts Tailscale's address ranges only (`ts:internal/relay/relay.go:44-52`);
  - the web app calls an address "private network" by Tailscale's ranges only (`stores/privateNetworkNodesStore.ts:59`; used at 124, 144 and in `ProviderSwitchDialog.vue:107,122`).
- `ProviderSwitch` waits 60 s for an overlay target to be `joined`, then switches back (`provider-switch.ts`). A VPN that is not set up yet can never pass that. After a switch it also turns "visible" off (`run`, step 5); so does removing a routed provider (`private-network-composition.ts`).
- Phone Setup's VPN way lists interface addresses only (`phoneConnectionWays.ts`, `NodeNetwork.vpnAddresses`), so it does not see our address.
- The Windows app's node runs in WSL. `NodeNetworkService` knows it (`wslNetworking`: `nat` or `mirrored`; null elsewhere). In `nat` other computers can't reach the node, and Phone Setup shows the WSL card in place of all tabs (`PhonesPanel.vue`).
- The phone apps open a pairing link through one path, `NodeConnectionFlow.connect` (Android and iPhone).
- The Docker launcher publishes TCP only and asks the node through its local control socket (`container-config.sh`, `commands.sh`, `local-control-socket.ts`).

## Task Size And Architectural Risk
- Size: `Large`. Three repositories, a new program, the node, the web app, both phone apps, the launcher.
- Risk: `High`. A UDP port open to the internet, a new way for a phone to get its credential, a frozen extension contract, a new binary.
- Escalation: any need for administrator rights; a change to who may call a node without a credential beyond C6; a change to stored data of another feature.

## Architecture Investigation Evidence
| Source | Observation | Supports | Uncertainty left |
| --- | --- | --- | --- |
| `evidence/01` to `03` (hub-probe) | A WireGuard server runs inside an ordinary program; join, relay, removal, port change work; 18 of 18 | the program, C1 to C4 | one Mac, loopback |
| `evidence/04` | After a crash an idle device is back within 7.4 s in 60 of 60, also without our program on it | D-3 | internet path, real phone |
| `evidence/05` | The program builds and passes in the Tailscale program's Go module | D-1 | none |
| `ts:` cross builds and Docker use of the Tailscale program | The same user-space method already runs on Linux, Docker and Windows | REQ-002, 011 | our own build there |
| `TransportSecurityPolicyTests.swift` | The iPhone app may call `10.0.0.0/8` over http | the added-phone question | none |
| `834:` contract files | Version 5 taken; status texts and warnings exist there | version 6 | 834 may still change |

## Intended Change
A third network provider extension whose program is both VPN server and VPN client. The node learns to add a phone over it; the phone apps learn to ask for the node that added them; the launcher can start it on a computer without a window.

## Change Scope
- In scope: UC-001 to UC-009, UC-011; UC-010 preserved.
- Derived consumers of changed structures:
  - `PairedDeviceRecord` gains `privateNetworkDevice`: written by the pairing exchange, read only by the new phones service; `toDeviceSummary` stays as it is.
  - `ExtensionItem` gains `needsSetup`, `removeWarning`, `ownerRun`: GraphQL type, web type, card, dialogs.
  - `PrivateNetworkStatus` gains `range`, `server`: the overview, Phone Setup, the switch preview.
- Deliberately left alone: Tailscale's program behavior; "Your VPN" (`routed`) code; the native pairing exchange; the admission rules (a caller-socket connection is admitted today).
- Not built: opening the router port automatically; payment; internet traffic through the VPN; a WireGuard client inside the phone app.
- Follow-ups: FU-001, FU-002 (`follow-ups.md`).

## Main decisions
| ID | Decision | Why |
| --- | --- | --- |
| D-1 | The program is a second command, `cmd/autobyteus-vpn`, in the `autobyteus-tailscale` repository | It needs that module's relay, hand-over, control channel and caller socket. A second repository would copy them. Shown to build and work together. The name fits less well: FU-001 |
| D-2 | Extension id `private-network-autobyteus`, program name `autobyteus-vpn`, shown name "AutoByteus VPN" (DEC-005) | No name carries the WireGuard mark. Where the approved screens say "AutoByteus WireGuard VPN", read "AutoByteus VPN": it is their planned fallback, kept in one place |
| D-3 | Both: the server contacts each device at its saved address, and a member checks the server every 3 s | Saved addresses bring phones and files back too. Only the check notices a new address or a server that was off for long |
| D-4 | The program owns all network facts and answers codes, not sentences; the server part writes the card's sentences, the page its own | One place per fact; two languages without texts in the program |
| D-5 | One description field, `ownerRun`, drives three things: open the settings while it needs setup, a switch is done at once while it needs setup, visible by default | All three follow from one fact: the owner makes this network himself. A VPN that is set up already gets the switch's rule of today: `joined` within 60 s, or the old provider comes back, and the dialog says why (C5) |
| D-6 | A phone just added gets an ordinary pairing link | No second way to issue credentials; both apps already handle it |
| D-7 | A phone's 30 minutes live in the node's memory | As today's pairing codes; a restart only means a scan |
| D-8 | Cloud command: `curl -fsSL https://raw.githubusercontent.com/AutoByteus/autobyteus-workspace/personal/scripts/public/docker/autobyteus-docker.sh \| bash -s -- vpn` | One line, works with or without AutoByteus there, uses the launcher that exists. Needs Docker, as every server without a window today |
| D-9 | Public address: `https://checkip.amazonaws.com`, then `https://api.ipify.org`, over IPv4, on each report of the local network by the server part (every 60 s) | Two independent answers. One clock for both, because a lookup means nothing without the network it was made on (CR-945-02). Asked while the address is `found`, while a name is kept up to date, and while this computer is on another local network than `home`; also once at each saved address. Not otherwise |
| D-10 | Domain names: the DynDNS2 protocol. Named: STRATO, No-IP, Dynu; "Other" with an https update address | One protocol, no code per provider |
| D-11 | The phone apps look only when one of the phone's own network interfaces has an address in `10.94.0.0/24` | One rule for both; no permission; a phone on another VPN is not kept waiting. That is what "the phone is on a VPN" in the screens' document means here |
| D-12 | The way to connect of an added phone is `vpn` | It is the picture's "Connects through your VPN"; the phone does reach the node over the owner's VPN |
| D-13 | In the Windows app Start is not offered, in either network mode; Join is (DEC-012). The node reports the fact, the program decides, the page says it. The limit covers the app's own node only. A node in Docker on a Windows computer can't see where it runs, so it still offers Start. Made by the app, it is behind the same WSL network and no device reaches it. With Docker Desktop, or with the launcher's PowerShell `vpn`, it depends on Docker and the Windows firewall; not tried. The guide says to use a Mac, a Linux computer or a cloud server | One owner for "can this computer be the server"; the refusal holds for every way to start |
| D-14 | The port note on a Mac says what macOS may ask (`onMac`, texts in C8). The program is not signed in this version (DEC-013) | The question comes when the first device connects, often while the owner is at that other device. The note is what he reads just before |
| D-15 | A member keeps `lastAnswered` beside the address it was told (C1) | One field and one rule cover a wrong name, a missing record and a slow one |
| D-16 | The launcher starts the container of a node with `VPN_PORT` with `--hostname` set to the server computer's own name (`hostname -s`; PowerShell: `$env:COMPUTERNAME`), or to the launcher's node name when that can't be read or is `localhost` | The node already reads its name there (`readComputerName`), so every reader gets it: members, phones, the Nodes page. Other nodes' containers stay as they are |

## Use Cases And Production Paths
| UC | Status | Target path | Spines |
| --- | --- | --- | --- |
| UC-001 | New | launcher `vpn` → container with the UDP port → control socket `vpn-start` → `HeadlessVpnStart` → extension → program | DS-1, DS-6 |
| UC-002 | New | page Start → server part → program server | DS-1 |
| UC-003 | New | page Address → program → domain provider | DS-1, DS-7 |
| UC-004 | New | page Add a computer → code → other page Join → program member ↔ server | DS-2 |
| UC-005 | New | Phone Setup → node → program; phone app → node → pairing link | DS-3, DS-4 |
| UC-006 | New | page file → program → bridge `saveFile` | DS-2 |
| UC-007 | New | page Remove → program; server part → node revokes the phone | DS-5 |
| UC-008, UC-011 | New | server watch and member link | DS-7, DS-8 |
| UC-009 | New | card Off, Remove, switch dialog → program stops | DS-9 |
| UC-010 | Passing through | unchanged | — |

## Relevant Supplemental Task Artifacts
| Artifact | Relationship |
| --- | --- |
| `data-contract.md` | C1 to C8, part of this design |
| Product Team's `ui-ux-spec.md` and pictures | the screens, binding |
| `product-design-review.md` | reasons behind the screens |
| `probes/hub-probe` | working examples of C1 to C4; not product code |

## Task Design Health Assessment
- Posture: `Feature`. Current design issue found: `Yes`, small: two places take "the private network" to be Tailscale's (above).
- Triggers: shared structure looseness (address range as a constant in two languages). Response: the provider reports its `range`; the relay takes its ranges from its program.
- Ruled out: a new transport (the caller socket serves it); a new pairing way (D-6).
- Deviations from a principle: `None`.
- Root cause: `Missing Invariant` (which addresses belong to the provider in use). Refactor needed now: `Yes`, limited to those two places, because the new provider does not work without it.

## Data Contract
`data-contract.md`: records, messages, routes, examples and the walk. Shown to the user in short form with the result message.

## Persisted Data / State Transition Decision
- `network.json`: new. Decision: `Not Affected`.
- `paired-devices.json`: one optional field; existing records are read as they are. Decision: `Directly Usable — No Migration` (`paired-device-store.ts` keeps unknown and missing fields; the new reader treats a missing one as "not from this VPN"). An older AutoByteus ignores the field.
- Visibility: a new key in the node's settings, absent = visible for an `ownerRun` provider. The existing key keeps its meaning. Not Affected.
- Launcher state: a new optional `VPN_PORT`. The configuration hash includes it only when set, so existing containers are not recreated (the pattern of `workspace_volume`).

## Data-Flow Spine Inventory
| ID | Scope | Use cases | Attached at | Start → end | Owner |
| --- | --- | --- | --- | --- | --- |
| DS-1 | Primary | 001, 002, 003 | - | page or launcher → network running | program `Server` |
| DS-2 | Primary | 004, 006 | - | code or file → device on the network | program `Server`, `Member` |
| DS-3 | Primary | 005 | - | Show QR code → phone on the network | `PrivateNetworkPhones` |
| DS-4 | Primary | 005 | - | app opens → connected | phone app `AddedNodeFinder`, then `NodeConnectionFlow` |
| DS-5 | Primary | 007 | - | Remove → cut off and revoked | program `Server` |
| DS-6 | Bounded Local | 001 | DS-1 at `HeadlessVpnStart` | repeated `vpn-start` → running | `HeadlessVpnStart` |
| DS-7 | Bounded Local | 003, 008, 011 | DS-1 at `Server` | each report (60 s): network → address → name, members | `AddressKeeper` |
| DS-8 | Bounded Local | 008, 011 | DS-2 at `Member` | every 3 s: ping → new session | `Member` |
| DS-9 | Primary | 009 | - | switch dialog → old off, new on | `ProviderSwitch` (existing) |

### Spines
```text
DS-1  page Start → ExtensionManager.callAction → server part → program control → Server.start
        → asks the public address → listens on UDP → saves C1 → status
DS-2  page Add a computer → server part → Server.newCode → code
      other computer: page Join → server part → Member.join → [tunnel with the one-time key] → Link join
        → Server.admit → saves C1 → Link joined → Member saves its file → [tunnel with its own key]
DS-3  Phone Setup → POST /rest/private-network/phones → PrivateNetworkPhones.add → PrivateNetworkRole.addPhone
        → server part → Server.addPhone → qrText → QR
      return: Phone Setup asks GET …/phones every 2 s → waiting → onNetwork → paired
DS-4  app to front, VPN on → AddedNodeFinder GET http://10.94.0.1:8000/rest/remote-access/added-phone → name
        → tap → POST … → PrivateNetworkPhones.link → RemoteAccessPairingService.createPairingSession
        → mobileUrl → NodeConnectionFlow.connect → today's pairing page
        → POST …/pairing-exchanges → PrivateNetworkPhones.deviceOf(caller) → exchangePairingCode(…, device)
        → PrivateNetworkPhones.paired(device, name) → PrivateNetworkRole.namePhone
      second step (usual code): Phone Setup's code → scan → the same exchange, from "today's pairing page" on
DS-5  page Remove → server part → Server.remove (key gone from the tunnel, then C1)
        → ctx.privateNetwork.deviceRemoved → PrivateNetworkPhones.removed → PairedDeviceService.revokeDevice
DS-6  launcher → control socket vpn-start {port, address} → HeadlessVpnStart.advance → install | start | code → launcher repeats
DS-7  server part: host() every 60 s → localHost (report) → public address, belongs to this report's network
        → same: nothing | changed: wait for the next report → same network: take it → domain update | tell members | "address changed"
                                                           → other network: drop it
DS-8  ping → no pong → new session (public address, then local) → hello → network → ack
DS-9  dialog → preview → ProviderSwitch.start → old off → new on
        → ownerRun and needsSetup: done | otherwise: joined within 60 s, or new off and old on again
        → done: NodeVisibility.resetShared | went back: lastSwitch {reason, cause} → dialog
```

## Ownership Map
```text
Server (ts:internal/vpn/server; planned)
- Decides: who may connect, codes, addresses on the network, "Old address", what a device may reach
- Holds or writes: C1 of a server; open codes in memory
- Creates: Tunnel, Link listener, AddressKeeper
- Used by: DS-1, 2, 3, 5, 7
- Does not own: texts (server part, page), phone credentials (the node)

Member (ts:internal/vpn/member; planned)
- Decides: when a session is dead, which address to try next
- Holds or writes: C1 of a member; the last machine list in memory
- Used by: DS-2, DS-8

Tunnel (ts:internal/vpn/tunnel; planned)
- Holds: the WireGuard device and the user-space network; forwards between devices
- Offers: add, replace, remove a peer; listen, dial; peer endpoints and last handshakes
- Used by: Server, Member

AddressKeeper (ts:internal/vpn/address; planned)
- Decides: which address is current, when a domain update is sent, when to stop after a refusal
- Used by: Server

server part (ext:private-network-autobyteus/server/index.mjs; planned)
- Decides: the card's sentences and warnings in both languages; which program build to install
- Holds: the program's process and its restart; installation.json; last-known.json (for texts while off)
- Does not own: any network state; it never reads network.json

PrivateNetworkPhones (src/private-network/private-network-phones.ts; planned)
- Decides: whether a phone was just added (30 minutes, once); its state for Phone Setup
- Holds: that window, in memory
- Answers: which device a caller is (only a phone of this node's own VPN server)
- Calls: PrivateNetworkRole, RemoteAccessPairingService, PairedDeviceService
- Does not own: codes of the VPN, pairing codes, credentials; it does not write the paired phone's record

HeadlessVpnStart (src/private-network/headless-vpn-start.ts; planned)
- Decides: the next step from "nothing installed" to "running with a code"; refuses when another provider is on
- Holds: the step in progress and its failure, in memory. An answer never waits: the catalog may take 10 s, the socket closes after 5 s. A busy extension reads as `installing`; a failure is told once, then the next call tries again
- Calls: ExtensionManager

PrivateNetworkRole (existing, modified)
- Now: reads status, machines, relay. After: also range, server, problem, addPhone, phones, namePhone, read strictly

ProviderSwitch (existing, modified)
- Now: an overlay target is ready when joined. After: an ownerRun target that needs setup is ready at once;
  one that is set up already waits for `joined` as today. The preview says needsSetup (from the extension list)
  and names the devices that lose the VPN. When an ownerRun target went back it keeps the cause, read from the
  role's last status before turning it off

NodeVisibility (existing, modified)
- Now: one setting for the private network. After: asks whether the provider on is ownerRun and reads or writes that
  provider's own setting; state() becomes async (3 callers, all async).
  It alone owns the defaults: resetShared() puts the shared setting back to off, resetOwn() the ownerRun one to on.
  The switch and the removal of a routed provider call resetShared() instead of set(false), so a switch never touches
  this VPN's own setting; removing an ownerRun provider calls resetOwn()

RemoteAccessPairingService (existing, modified)
- After: exchangePairingCode takes an optional privateNetworkDevice and writes it to the paired phone's record.
  Sessions stay as they are

AddedNodeFinder (Android and iPhone; planned)
- Decides: whether to look (an own interface has an address in 10.94.0.0/24), how long (3 s), which screen or row to show
- Hands the link to NodeConnectionFlow; saves nothing
```

## Off-Spine Concerns
| Concern | Serves | Responsibility |
| --- | --- | --- |
| `codes` (`ts:internal/vpn/codes`) | Server, Member | join code and WireGuard text, both ways |
| `state` (`ts:internal/vpn/state`) | Server, Member | atomic file, 0600 |
| `link` (`ts:internal/vpn/link`) | Server, Member | C4 messages and framing |
| log redaction | server part | codes, keys and passwords never reach a log |

## Existing Capability Reuse Check
| Need | Found | Decision |
| --- | --- | --- |
| Hand connections to the node; relay; control lines | `ts:internal/{handover,relay,control,callersocket}` | Reuse; the relay takes its ranges and realm as arguments |
| Download and check the program, run and restart it | `ext:private-network-tailscale/server/index.mjs` | Same shape, own copy: a package is one self-contained file by contract |
| Pairing a phone | `RemoteAccessPairingService` | Extend by one optional field |
| Local network id, container, computer name | `NodeNetworkService`, `runsInContainer`, `readComputerName` | Reuse through `ctx.privateNetwork.host()` |
| Start without a window | `LocalControlSocket`, launcher | Extend by one request and one command |
| Texts on Off and Remove | `834:` `turnOffWarning` | Reuse; `removeWarning` has the same shape |
| Tell removal of an extension | `ExtensionManager.onRemoved` | Reuse, for the visibility default. Phones are not revoked by it: the dialog does not say so, and it is the same for Tailscale; the owner revokes them under Connected phones |

## Naming Check
| Name | Meaning | Note |
| --- | --- | --- |
| `ownerRun` | the owner makes the network in the extension's settings | not "hosted": a member is `ownerRun` too |
| added phone | a phone whose VPN code was made less than 30 minutes ago and that has not paired | never "paired phone" |
| `device` | an entry of the VPN | `deviceId` stays the paired phone's id; the link between them is `privateNetworkDevice` |

## Ownership Overlap Check
| Pass | Item | Owners | Verdict | Outcome |
| --- | --- | --- | --- | --- |
| 1 | Which addresses are the private network's | relay constant, web constant, program | One owner | The provider reports `range`; the web keeps Tailscale's ranges only as Tailscale's known range, in one function |
| 1 | A phone's name | program device, paired-device record | Separate | The row on the VPN page and the connected phone. The pairing exchange sets both; renaming one later need not touch the other |
| 1 | "Phone was added" time | program, node | One owner | The node only; the program does not know about pairing |
| 1 | Local network id | node, program | One owner | The node computes, the program compares |
| 2 | Is this network set up | program state, `needsSetup`, role `notJoined` | One owner | The program; the server part derives both answers from it |
| 2 | Provider id `private-network-autobyteus` | package, `HeadlessVpnStart` | Separate | The start command must name what to install; one constant |
| 2 | Device names | program state, `last-known.json` | One owner | The program; the file is a copy for texts while no program runs, rewritten at its next start |
| 3 | Default of "visible" | `NodeVisibility`, `ProviderSwitch.run`, routed removal in the composition | One owner | `NodeVisibility`; the other two call `resetShared()` (AR-003) |
| 3 | A paired phone's VPN device | pairing session, pairing exchange | One owner | the exchange writes it, for both ways to pair (AR-001) |
| 3 | What each condition means | card, role, page, switch | One owner | the conditions table in `data-contract.md`, C8 |
| 4 | none new | | | |

## Boundaries
| Boundary | Hides | Callers use it instead of |
| --- | --- | --- |
| program control lines | WireGuard, keys, the state file | reading `network.json` (nobody but the program) |
| `PrivateNetworkRole` | the extension and its answers' form | `callAction` from other services (exception: `HeadlessVpnStart`, for the page's own actions `page`, `start`, `setAddress` and `addComputer`. It calls `setAddress` only when a given port or address differs from `page`. With the same address it passes the present `domainUpdate` along, since null would end it; with a new address it passes null, because the update belonged to the old name) |
| `PrivateNetworkPhones` | the 30 minutes | routes reading the role or pairing service directly |
| `Tunnel` | wireguard-go and gVisor | importing them in Server or Member |

## Dependency Rules
| From | To | Used by | |
| --- | --- | --- | --- |
| `ts:cmd/autobyteus-vpn` | `ts:internal/vpnprogram` | flags | Allowed |
| `ts:internal/vpnprogram` | `vpn/server`, `vpn/member`, `relay`, `handover`, `control`, `callersocket` | put together | Allowed |
| `ts:internal/vpn/{server,member}` | `tunnel`, `link`, `codes`, `state`; `server` also `address` | DS-1, 2, 7, 8 | Allowed |
| `vpn/server` ↔ `vpn/member` | | | Forbidden: they meet only in `link` and `codes` |
| `ts:internal/vpn/*` | `ts:internal/membership`, `tailscale.com/*` | | Forbidden (checked by a test on the binary's imports) |
| `api/rest/private-network.ts`, `api/rest/remote-access.ts` | `PrivateNetworkPhones` (argument) | DS-3, 4 | Allowed |
| `PrivateNetworkPhones` | the role, pairing and device services as narrowed types (constructor) | DS-3, 4, 5 | Allowed |
| `src/remote-access/*` | `src/private-network/*` | | Forbidden: the pairing service only stores the field it is given |
| `node-access/*` | `src/private-network/*` | | Forbidden: the socket declares the one method it asks, `vpnStart.advance(request)`, as it does for access codes |
| `compositions/node-access-composition.ts` | `HeadlessVpnStart` | DS-6, passed to the socket | Allowed |
| `api/rest/remote-access.ts` (exchange route) | `PrivateNetworkPhones.deviceOf`, `paired` | DS-4 | Allowed |

Connected after construction: `ctx.privateNetwork.host` and `deviceRemoved` read the composed private network at use, as `callerSocketPath` does today (`currentPrivateNetworkContext`). Before it is composed, `host()` rejects with a clear message and the server part tries again.

| Contract | Owner | Files that share it |
| --- | --- | --- |
| Extension contract version 6 | `docs/modules/extensions.md`, `extension-description.ts` | server part host, package, web bridge |
| C4 link messages | `ts:internal/vpn/link` | server, member |
| `10.94.0.1:8000`, `added-phone` | `node_access_model.md` | node route, both apps |

## Interface Boundary Mapping
| Interface | Subject | Identity |
| --- | --- | --- |
| program actions for the page, and `localHost` | this network | the device's `id`; all shapes in `data-contract.md`, C8 |
| role `addPhone {device?}`, `phones`, `namePhone {device, name}` | phones of the network | the device's `id` |
| `PrivateNetworkPhones.add(device?)`, `list()`, `addedName(caller)`, `link(caller)`, `deviceOf(caller)`, `paired(device, name)`, `removed(provider, device)` | an added phone | provider and device from the caller line |
| `HeadlessVpnStart.advance({port, address})` | this node's VPN | none |
| `NodeVisibility.resetShared()`, `resetOwn()` | the defaults of "visible" | none |

Page actions answer refusals as data (`{refused: "CODE_EXPIRED"}`), not as errors: an error's text goes into the extension's log. No action's error may contain a code, key or password.

Every interface has one subject and an explicit identity; ambiguous selector risk is Low. `makeFile` takes a new name or an existing device, never both.

**Phone Setup on a Windows computer** (`PhonesPanel.vue`). The WSL card exists only in `nat`, where it replaces the tabs; in `mirrored` the tabs stay, the VPN's among them. In `nat`, while an `ownerRun` provider is on:
- The VPN's setup (`VpnPhoneSetup`) stands as a block above the card. On a joined computer it shows the usual code for a phone that is on the VPN: that phone reaches the node through the server, not through Windows' network.
- There is no tab that selects a way, so **the panel selects `vpn` after every load**, also after the reload that follows the card's "Restart WSL", and whether or not the VPN is ready yet. `phoneAccessStore.load()` itself stays as it is.
- The VPN's name is the block's heading and its accessible label, which the tab gives elsewhere.

Without such a provider the panel is as today.

## Security rules the code must keep
1. The program listens on one UDP port and on 127.0.0.1 (relay). Nothing else.
2. A one-time ip reaches `10.94.0.1:8001` only. Port 8001 accepts `join` from one-time ips and `hello` from computers only.
3. The caller's identity comes from the WireGuard key that sent the packet. A member takes it from the server's machine list: the server is trusted to say who is who.
4. `added-phone` answers only a private-network connection of the provider that is on, whose device is a phone just added, while Phone Access is on. Everyone else gets the 404 that `/rest/remote/info` gives when the node is not visible.
5. `qrText`, join codes, the file and the domain password: `no-store`, never logged, the password never returned to the page.
6. A domain update goes to an `https:` address only, follows no redirect, and stops after the provider refuses the password.
7. The join code gives no control of any node.

## Target Subsystem / Folder / File Mapping
**`autobyteus-tailscale` repository**

| Path | Change | Responsibility |
| --- | --- | --- |
| `cmd/autobyteus-vpn/main.go` | Add | flags `--state-dir`, `--caller-socket`; nothing else |
| `internal/vpnprogram/` | Add | puts it together; the action table |
| `internal/vpn/{server,member,tunnel,link,codes,state,address}/` | Add | as in the Ownership Map |
| `internal/relay/relay.go` | Modify | ranges and realm as arguments of `New` |
| `internal/program/program.go` | Modify | passes Tailscale's ranges |
| `internal/{handover,control,callersocket}` | Keep | |
| `go.mod`, `tools/notices` | Modify | `golang.zx2c4.com/wireguard` and its MIT notice |
| `.github/workflows/{ci,release}.yml` | Modify | build and test both; the release input names the program, tag `vpn-v…` |
| `README.md` | Modify | two programs |

**`autobyteus-extensions` repository**

| Path | Change | Responsibility |
| --- | --- | --- |
| `private-network-autobyteus/extension.json` | Add | version 6, `ownerRun`, both languages |
| `private-network-autobyteus/server/index.mjs` | Add | install, run, card texts, role actions |
| `private-network-autobyteus/ui/{index.html,page.js,texts.js}` | Add | the page; prints D-8 |
| `private-network-tailscale/server/index.mjs`, `private-network-own-vpn/server/index.mjs` | Modify | `status()` says `needsSetup` |
| `scripts/lib/extension-package.mjs` | Modify | `ownerRun` needs version 6 and the network role |
| `tests/private-network-autobyteus.test.mjs`, `README.md` | Add, Modify | |

**AutoByteus node (`autobyteus-server-ts`)**

| Path | Change | Responsibility |
| --- | --- | --- |
| `src/extensions/domain/{extension-description,extension-item}.ts` | Modify | version 6, `ownerRun`, `needsSetup`, `removeWarning` |
| `src/extensions/server-parts/server-part-host.ts`, `services/extension-manager.ts` | Modify | read them; `describesSameExtension` compares `ownerRun` too; `host`, `deviceRemoved` in the context, bound to the calling extension's id |
| `src/private-network/private-network-role.ts` | Modify | `range`, `server`, `problem`, phone actions |
| `src/private-network/private-network-phones.ts` | Add | DS-3, 4, 5 |
| `src/private-network/headless-vpn-start.ts` | Add | DS-6 |
| `src/private-network/{provider-switch,node-visibility,node-info-responder,local-network-announcer}.ts` | Modify | as above; async `state()` |
| `src/compositions/{private-network,node-access,extensions}-composition.ts` | Modify | wiring; routed removal calls `resetShared()`; `HeadlessVpnStart` goes to the control socket |
| `src/remote-access/{domain/models,services/remote-access-pairing-service,services/paired-device-service}.ts` | Modify | `privateNetworkDevice` as an argument of the exchange and in the record |
| `src/remote-access/services/node-network-service.ts` | Keep | read by `host()` |
| `src/api/rest/{private-network,remote-access}.ts`, `src/api/security/node-route-permissions.ts` | Modify | C6 |
| `src/api/graphql/types/{extensions,private-network}.ts` | Modify | new fields |
| `src/node-access/services/local-control-socket.ts` | Modify | C7; one request line may be up to 512 bytes (a domain name) |
| `docs/modules/{extensions,private_network}.md`, `docs/design/node_access_model.md` | Modify | contract version 6; NA-6 names the two routes; new scenarios: added phone, other phone, after 30 minutes, not over the private network |

**Web app (`autobyteus-web`)**

| Path | Change | Responsibility |
| --- | --- | --- |
| `components/settings/extensions/{ExtensionCard,ExtensionDialogs,ExtensionPageFrame}.vue`, `services/extensions/extensionPageBridge.ts`, `stores/extensionsStore.ts`, `types/extensions.ts` | Modify | "Not set up", opening the settings, `removeWarning`, `openPage`, `saveFile` |
| `components/settings/phone/VpnPhoneSetup.vue` | Add | the VPN tab: add, renew, joined computer |
| `components/settings/phone/{PhonesPanel,ConnectedPhones,PhoneWayTab}.vue`, `utils/phoneAccess/phoneConnectionWays.ts` | Modify | the provider's tab and name; its address is ready when the role says `joined`, without a probe (the desktop is not on the VPN itself); the block above the WSL card |
| `docs/remote_access.md` | Modify | the Windows paragraph ("instead of codes"): with a VPN the owner runs, its code stands above the card |
| `stores/vpnPhonesStore.ts` | Add | C6 owner routes, asked every 2 s while a code is shown |
| `components/settings/nodes/{PrivateNetworkCard,ProviderSwitchDialog}.vue`, `stores/{privateNetworkNodesStore,ownVpnStore}.ts` | Modify | texts by provider; `isPrivateNetworkAddress(address, range)`; the sentence for a switch's `cause` |
| `localization/messages/{en,zh-CN}/` | Modify | the spec's texts |
| `electron/privateNetwork/privateNetworkProxy.ts` | Keep | it routes by the exact addresses the node lists |

**Phone apps**

| Path | Change |
| --- | --- |
| Android `connection/AddedNodeFinder.kt`; iPhone `AutoByteusMobileCore/AddedNodeFinder.swift` | Add |
| Android `ui/start/StartScreen.kt`, `MainActivity.kt`; iPhone `Start/StartViewController.swift`, `AppShellCoordinator.swift` | Modify: looking, found, the row above Your nodes; look at start and on return |
| `NodeConnectionFlow` on both | Keep |

**Launcher**

| Path | Change |
| --- | --- |
| `scripts/public/docker/autobyteus-docker.d/bash/{commands,container-config,core,docker-runtime}.sh` and the PowerShell twins | Modify: `vpn [--name <node>] [--port <port>] [--address <address>]`; `VPN_PORT` in the node's state; `-p PORT:PORT/udp` |
| `launcher-revision.json`, `autobyteus-docker.sh`, `.ps1` | Modify: next revision |
| `scripts/tests/test_public_docker_launcher_vpn.py` | Add |

`vpn` uses the named node, or the only one, or makes one when there is none; with several and no name it lists them and stops. Without `--port` it publishes the saved `VPN_PORT`, or 51820. When the node answers another port (the owner changed it on the page), it saves and publishes that one and asks again. The container gets the server computer's name (D-16). It is not part of the configuration hash: a renamed computer does not make the container anew, and turning the VPN on makes it anew anyway because of the port. If that name can't be read or is `localhost`, the launcher's node name is used. It prints, each on its own line: the join code, the access code, "Allow UDP port 51820 in your provider's firewall."

**The VPN's UDP port on the server.** The launcher owns this check, because only Docker's side sees the port. In `start_node`, so that every command that makes or starts this container has it:
1. `--port` must be 1024 to 65535; checked before anything else.
2. The image is pulled, as today.
3. When `VPN_PORT` is set and the running container does not publish it already, a throwaway container of that image publishes the port and ends at once: `docker run --rm -p PORT:PORT/udp --entrypoint true IMAGE`. Docker itself so answers whether it can have the port, the same on every system. This comes before the present container is started, stopped or removed.
4. If Docker refuses the port: nothing is changed, not the container and not the saved `VPN_PORT`. "UDP port 51820 is already used on this computer. Quit the program that uses it and run this again, or choose another port with --port." If the throwaway container fails for another reason, Docker's message is shown and nothing is changed either.
5. If the port is taken in the moment between the check and the start: a bind failure that names the VPN port ends with the same sentence. It never picks a new node port and never repeats. The node's volumes and state are kept, so the next successful command brings it back.

A bind failure of the node's own port is handled as today.

**The owner's guide**: `docs/private_vpn.md` (Add): start, add a computer, add a phone, a new address, REQ-012; Windows: the app joins but does not run a VPN, and a node in Docker on a Windows computer is not recommended as the server (D-13).

**`GLOSSARY.md`** (Modify). Change:
- *Overlay provider*: Tailscale and AutoByteus VPN.
- *Provider switch*: a network its owner still has to set up is not waited for.
- *Visible on my private network*: off by default; on for a network the owner runs, with its own setting.
- *Way to connect*, `vpn`: the user's own VPN, whether an app he already has or AutoByteus runs it.

Add: *AutoByteus VPN* (its server, a joined computer, a device), *Added phone*, *Join code* (not an access code: it gives no control), *Owner-run network* (`ownerRun`).

## Removal / Decommission Plan
| Item | Why | Replaced by |
| --- | --- | --- |
| `tailnetIPv4`, `tailnetIPv6`, `IsPrivateNetworkAddress`, `Realm` as constants in `ts:internal/relay` | the relay serves two networks | arguments; Tailscale's values move to `internal/program` |
| the one-argument `isPrivateNetworkAddress` in the web store | the same | the function with `range`; all callers change |

Legacy paths kept: `None`. Backward-compatibility mechanisms:

| Candidate | Decision |
| --- | --- |
| A second credential route for added phones | Rejected: D-6 |
| Supporting an AutoByteus older than version 6 | Rejected: the card says "Needs a newer AutoByteus" |

## Concrete Examples
| Topic | Good | Avoided |
| --- | --- | --- |
| Added phone | node answers `{mobileUrl}`; the app opens it like a scanned code | node answers a credential; two ways to become a paired phone |
| Refusal | `{refused: "CODE_USED"}` | an error text that lands in the log with the code |
| Provider texts | program: `{"problem":"portInUse","port":51820}`; page: the sentence | English sentences from the program |

## Change / Refactor Sequence
1. **Program** (no need for 834), against C1 to C4 and C8: relay arguments; then `tunnel`, `state`, `codes`, `link`, `server`, `member`, `address`; both programs' tests. First checks here: Linux in a container without rights, Windows, and the published UDP port.
2. **Phone apps** (no need for 834): first check that both see an interface address in `10.94.0.0/24` (D-11); then the finder and its screens against a fake node.
3. **Node**, on top of 834's reviewed branch (`a2b36d98ca`; extensions repository `445864b`), not after its merge (SR-011): contract version 6, role, phones, visibility, switch, routes, control socket.
4. **Extension package**: server part, page. Development runs use a local build of the program, as Tailscale's `AUTOBYTEUS_TAILSCALE_PROGRAM_URL` does.
5. **Web app**, then the **launcher**.
6. Documents, then the releases (REQ-016).

### Release order
Delivery follows the three release guides (`RELEASE.md` here, `ext:RELEASE.md`, and `RELEASE.md`'s section on the Tailscale program for `ts:`). In this ticket the order is:
1. **Program**: release `vpn-v…` from the `ts:` repository. Its release job must not touch Tailscale's own `v…` releases.
2. **Pins**: the program's SHA-256 per platform into the extension's server part. No package goes out with a placeholder.
3. **Contract number**: autobyteus-60 also plans contract version 6. The ticket that merges into `personal` first takes 6, the other takes 7. Right before the merge, fetch `origin/personal` and read `SUPPORTED_CONTRACT_VERSIONS` (`autobyteus-server-ts/src/extensions/domain/extension-description.ts`). If it holds 6 already, the implementation engineer changes ours to 7 before the merge, in both repositories: `extension-description.ts` (the list and `OWNER_RUN_CONTRACT_VERSION`), `docs/modules/extensions.md`, the test fixture's comment, `private-network-autobyteus/extension.json`, `scripts/lib/extension-package.mjs` and its tests, `ext:README.md`. Then read "7" wherever these documents say "version 6". A released number never changes its meaning.
4. **AutoByteus beta**: merge, then tag. The merge alone publishes the launcher's `vpn` command; until the beta's image exists it answers that the node is too old. So the tag follows in the same session.
5. **Package**, then its **catalog entry** and the catalog. It needs contract version 6, so an older AutoByteus shows "Needs a newer AutoByteus".
6. **Check the published parts** (AC-013). On a server the beta needs `vpn --tag beta`, because without `--tag` the launcher takes `latest`, the newest stable.
7. **The user tries it** on his devices, each step with his yes (AC-007, AC-010, AC-012).
8. **AutoByteus stable**, on his word. From then on the command works as the page prints it.

The iPhone app goes to TestFlight and the Android app onto the GitHub release, as with every tag; the App Store step stays outside this ticket.
The shown name is "AutoByteus VPN" (DEC-005).

## Key Tradeoffs
- All traffic between devices goes through the server. Simple, and it works from everywhere; the server must be on and its upload speed is the limit.
- A code carries a private key for 30 minutes. It is one scan and one paste; the key reaches only the join port and dies after use.
- The phone trusts the name shown at `10.94.0.1`. The owner's tap is the check (DEC-010).

## Risks
| Risk | Handling |
| --- | --- |
| macOS asks "accept incoming connections?" when its firewall is on | happens at the first join, unsigned program (evidence/API-24). The port note and the help say it (D-14). After an update of the unsigned program macOS may ask again, and the note is gone by then: the owner's guide says it, and API/E2E tries it once on a Mac before the release; if it asks again and devices stay away until "Allow", that comes back to the Solution Designer. Not tried: "Deny"; a joined Mac that the server calls first after a restart. That Mac reaches the server itself within seconds, whatever is answered |
| A provider keeps a name's old address for longer than 5 minutes | measured with the user's domain at validation; the page says what to do |
| An app may not see the VPN's address among the phone's interfaces | first check of step 2. If it can't, Phone Setup's code is the second step (REQ-013) and the rule comes back to the Solution Designer |
| A phone may not recover from a new address by itself | the page already says: switch off and on |
| The throwaway container that checks the UDP port was not run: Docker was off on the test Mac | first check of the launcher's step: port free, port taken by a program, port taken by a container; Linux and Docker Desktop |
| 834 changes its contract before it merges | C5 is rechecked at the start of step 3 and again when 834 is in `personal`, before this ticket's full code review ends |

## Design Walk
| Walk | Result | What changed |
| --- | --- | --- |
| UC-001: clean server; another provider on; port taken; no address; run twice; port changed on the page before | Fixed | `--address` (AR-004); the launcher follows the node's port; an answer never waits for the catalog; a port taken on the server is found before the container is touched (AR-011) |
| UC-002: port in use, no public address, public address on an own interface | Pass | C8 conditions |
| UC-002 on Windows, both network modes; `start` called anyway | Fixed | `inWindowsApp` → `canStart`, `CANNOT_START` (D-13) |
| UC-004, UC-005 on a joined Windows computer | Fixed | joining needs outgoing connections only; Phone Setup shows the VPN's code above the WSL card |
| UC-005 in `nat`: the VPN becomes ready after the panel opened, then "Show QR code" | Fixed | the panel has selected `vpn`, so the code is made for the VPN's address (AR-017) |
| UC-005 in `nat`: the same after "Restart WSL" reloaded the panel | Fixed | selected again after every load (AR-017) |
| UC-003: wrong password, provider silent, server elsewhere | Fixed | no update is sent from another network |
| UC-004: answer lost; both addresses dead; joined before with an ordinary code | Fixed | a computer keeps its key for the same server, so it keeps its row |
| UC-005: tap | Pass | link → exchange over the VPN → `privateNetworkDevice` → `paired` |
| UC-005: after 30 minutes, or an older app: usual code | Fixed | the same exchange writes the link (AR-001) |
| UC-005: on a member; Phone Access off; phone on another VPN | Fixed | `server.here`; 404; no looking (AR-006) |
| UC-005: new code for a phone that is paired | Pass | no new 30 minutes; ends at `onNetwork` |
| UC-007: phone paired by the tap or by the usual code; computer | Pass | the phone is revoked; a computer's control or pairing stays, as with other providers; it can't reach them |
| UC-008: laptop on another network, with a found address, an entered one and a name the router updates; lookup fails there; new address with and without devices | Fixed | asked also while the local network differs (AR-010); `changedFrom` |
| UC-008: laptop server wakes or starts elsewhere; lookup before report, and after | Fixed | one clock; a changed address waits for the next report (CR-945-02). A real change at home is taken within about 2 minutes, inside REQ-008's 5 |
| UC-004: New code pasted on another computer; two such codes swapped | Fixed | refused by name (CR-945-03) |
| UC-002, UC-004 on a Mac with its firewall on | Fixed | the note names the question before the first device connects (D-14) |
| UC-011: wrong name saved, computer connected, off, or restarted; then corrected | Fixed | `lastAnswered` (D-15) |
| UC-011: wrong name and new port in one Save, computer behind a home router; then corrected | Fixed | the old address is tried at the new port too (AR-019; the reviewer's probe: back in 4.1 s, without it not within 60 s) |
| UC-011: port changed | Pass | the old port stays the last one tried until the new one answers, then it is replaced |
| UC-001, UC-005 after the `vpn` command: the phone shows whose computer answers | Fixed | the server computer's name (D-16) |
| UC-009: switch from Tailscale to a VPN not set up | Fixed | done at once; visible stays on (AR-003) |
| UC-009: switch back to a VPN that is set up: fine; port taken; server silent | Fixed | `joined`; else the old provider comes back after 60 s (AR-005) and the dialog names the cause and the next step (AR-012) |
| UC-009: a joined laptop that needs a new code, while Tailscale is on | Fixed | Tailscale off, this on, Join: no 60 s limit (AR-012) |
| UC-009: switch from this VPN to Tailscale and back | Pass | the shared setting goes off; this VPN's own choice stays |
| UC-009: from a window that reaches the node through the old provider | Pass | the preview says "needs setup", the dialog has no confirm |
| Remove, or a switch to it, while it is off | Pass | `last-known.json` answers |
| UC-010 | Pass | a missing `needsSetup`, `range`, `server` or `ownerRun` reads as today; `resetShared()` writes what `set(false)` wrote |
| Every spine step has its dependency; every removal its replacement | Pass | the reviewer's module check found no cycle with AR-007's shape |

## Guidance For Implementation
- Reproduction to start from: `None` (new). Working examples: `probes/hub-probe` (`go run . contract`, `crashes`).
- Turn each `contract` check into a test of the program. Keep the crash test at 20 rounds for idle members and plain devices (AC-005).
- Never test with the user's router, domain, phone or real VPN. The VPN on the friend's computer uses the same default port behind the same router: tests listen on 127.0.0.1 or in containers.
- Privacy: no address, domain or account of the user in tests, examples or commits. Use `203.0.113.0/24`, `198.51.100.0/24`, `example.com`.
