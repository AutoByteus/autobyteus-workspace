# Design Spec — autobyteus-945: AutoByteus WireGuard VPN

## Solution And Approval Basis
- Solution revision: `SR-004`. Requirements: `requirements-doc.md`, Approved by the Solution Designer within the user's direction, 2026-12-24.
- Behavior-defining supplements: the Product Team's approved screens, `autobyteus-web-design/tickets/done/autobyteus-vpn-945/ui-ux-spec.md` (binding for words, layout and order). Contract: `data-contract.md`.
- User approval of the design: not required (the architecture review's Pass is enough, `DESIGN.md`).
- Design status: `Ready`. Evidence: `investigation-notes.md`.
- Authorities read, 2026-12-24: `references/design-principles.md`; root `DESIGN.md`; `docs/design-cases.md` (index and the first cases); `autobyteus-server-ts/docs/modules/{extensions,private_network}.md`; `docs/design/node_access_model.md` (rules, scenarios).
- Conflicts between project and general principles: none found.
- File references are to `personal` at `76b3e1dce8`; `834:` means branch `codex/autobyteus-834-shared-file-system` at `f4e92880db`; `ts:` the repository `autobyteus-tailscale` at `c0ab487`; `ext:` `autobyteus-extensions` at `16d283b`.

## Words
- **Server**: the computer that runs the VPN. **Member**: a computer that joined by code. **Device**: a member, phone or file. **Program**: `autobyteus-vpn`, the Go program the extension downloads.

## Current-State Read
- A network provider is an extension with `provides: "private-network"`. The overlay kind (Tailscale) runs a program that hands each connection to the node's caller socket with a proved caller, and answers `status`, `machines`, `relay` (`private-network-role.ts`, `private-network-listener.ts`). Our VPN fits this role as it is.
- Two places assume the overlay provider is Tailscale:
  - the relay accepts Tailscale's address ranges only (`ts:internal/relay/relay.go:44-52`);
  - the web app calls an address "private network" by Tailscale's ranges only (`stores/privateNetworkNodesStore.ts:59`; used at 124, 144 and in `ProviderSwitchDialog.vue:107,122`).
- `ProviderSwitch` waits 60 s for an overlay target to be `joined`, then switches back (`provider-switch.ts`). A VPN that is not set up yet can never pass that.
- Phone Setup's VPN way lists interface addresses only (`phoneConnectionWays.ts`, `NodeNetwork.vpnAddresses`), so it does not see our address.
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
  - `PairedDeviceRecord` gains `privateNetworkDevice`: read only by the new phones service; `toDeviceSummary` stays as it is.
  - `ExtensionItem` gains `needsSetup`, `removeWarning`, `ownerRun`: GraphQL type, web type, card, dialogs.
  - `PrivateNetworkStatus` gains `range`, `server`: the overview, Phone Setup, the switch preview.
- Deliberately left alone: Tailscale's program behavior; "Your VPN" (`routed`) code; the native pairing exchange; the admission rules (a caller-socket connection is admitted today).
- Not built: opening the router port automatically; payment; internet traffic through the VPN; a WireGuard client inside the phone app.
- Follow-ups: FU-001, FU-002 (`follow-ups.md`).

## Main decisions
| ID | Decision | Why |
| --- | --- | --- |
| D-1 | The program is a second command, `cmd/autobyteus-vpn`, in the `autobyteus-tailscale` repository | It needs that module's relay, hand-over, control channel and caller socket. A second repository would copy them. Shown to build and work together. The name fits less well: FU-001 |
| D-2 | Extension id `private-network-autobyteus`, program name `autobyteus-vpn`; only the shown name says WireGuard | If the trademark permission is refused, only the shown name changes |
| D-3 | Both: the server contacts each device at its saved address, and a member checks the server every 3 s | Saved addresses bring phones and files back too. Only the check notices a new address or a server that was off for long |
| D-4 | The program owns all network facts and answers codes, not sentences; the server part writes the card's sentences, the page its own | One place per fact; two languages without texts in the program |
| D-5 | One description field, `ownerRun`, drives three things: open the settings, don't wait in a switch, visible by default | All three follow from one fact: the owner makes this network himself |
| D-6 | A phone just added gets an ordinary pairing link | No second way to issue credentials; both apps already handle it |
| D-7 | A phone's 30 minutes live in the node's memory | As today's pairing codes; a restart only means a scan |
| D-8 | Cloud command: `curl -fsSL https://raw.githubusercontent.com/AutoByteus/autobyteus-workspace/personal/scripts/public/docker/autobyteus-docker.sh \| bash -s -- vpn` | One line, works with or without AutoByteus there, uses the launcher that exists. Needs Docker, as every server without a window today |
| D-9 | Public address: `https://checkip.amazonaws.com`, then `https://api.ipify.org`, over IPv4, at start and every 60 s | Two independent answers. Only asked while the address is `found` or a name is kept up to date |
| D-10 | Domain names: the DynDNS2 protocol. Named: STRATO, No-IP, Dynu; "Other" with an https update address | One protocol, no code per provider |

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
| `data-contract.md` | C1 to C7, part of this design |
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
| DS-6 | Bounded Local | 001 | DS-1 at the node | repeated `vpn-start` → running | `HeadlessVpnStart` |
| DS-7 | Bounded Local | 003, 008, 011 | DS-1 at `Server` | every 60 s: address → name, members | `AddressKeeper` |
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
        → tap → POST … {deviceName} → PrivateNetworkPhones.link → RemoteAccessPairingService.createPairingSession
        → mobileUrl → NodeConnectionFlow.connect → today's pairing
DS-5  page Remove → server part → Server.remove (key gone from the tunnel, then C1)
        → ctx.privateNetwork.deviceRemoved → PrivateNetworkPhones.removed → PairedDeviceService.revokeDevice
DS-6  launcher → control socket "vpn-start 51820" → HeadlessVpnStart.advance → install | start | code → launcher repeats
DS-7  tick → public address → changed? → domain update | tell members | "address changed"
DS-8  ping → no pong → new session (public address, then local) → hello → network → ack
DS-9  dialog → preview → ProviderSwitch.start → old off → new on → ownerRun: done at once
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
- Calls: PrivateNetworkRole, RemoteAccessPairingService, PairedDeviceService
- Does not own: codes of the VPN, pairing codes, credentials

HeadlessVpnStart (src/private-network/headless-vpn-start.ts; planned)
- Decides: the next step from "nothing installed" to "running with a code"; refuses when another provider is on
- Holds: nothing; each call reads the state and advances it
- Calls: ExtensionManager

PrivateNetworkRole (existing, modified)
- Now: reads status, machines, relay. After: also range, server, addPhone, phones, namePhone, read strictly

ProviderSwitch (existing, modified)
- Now: an overlay target is ready when joined. After: an ownerRun target that needs setup is ready at once;
  the preview says so (needsSetup, from the extension list) and names the devices that lose the VPN

NodeVisibility (existing, modified)
- Now: one setting for the private network. After: asks whether the provider on is ownerRun and reads or writes that
  provider's own setting; state() becomes async (3 callers, all async)

RemoteAccessPairingService (existing, modified)
- After: a session may carry privateNetworkDevice, written to the paired phone's record

AddedNodeFinder (Android and iPhone; planned)
- Decides: whether to look (a VPN is on), how long (3 s), which screen or row to show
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
| Tell removal of an extension | `ExtensionManager.onRemoved` | Reuse: phones of that provider are revoked |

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
| 1 | A phone's name | program device, paired-device record | Separate | The row on the VPN page and the connected phone. The app's `deviceName` sets both; renaming one later need not touch the other |
| 1 | "Phone was added" time | program, node | One owner | The node only; the program does not know about pairing |
| 1 | Local network id | node, program | One owner | The node computes, the program compares |
| 2 | Is this network set up | program state, `needsSetup`, role `notJoined` | One owner | The program; the server part derives both answers from it |
| 2 | Provider id `private-network-autobyteus` | package, `HeadlessVpnStart` | Separate | The start command must name what to install; one constant |
| 2 | Device names | program state, `last-known.json` | One owner | The program; the file is a copy for texts while no program runs, rewritten at its next start |
| 3 | none new | | | |

## Boundaries
| Boundary | Hides | Callers use it instead of |
| --- | --- | --- |
| program control lines | WireGuard, keys, the state file | reading `network.json` (nobody but the program) |
| `PrivateNetworkRole` | the extension and its answers' form | `callAction` from other services (exception: `HeadlessVpnStart`, for the page's own actions `start` and `addComputer`) |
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
| `node-access/services/local-control-socket.ts` | `HeadlessVpnStart` as a narrowed type (constructor) | DS-6 | Allowed |

Connected after construction: `ctx.privateNetwork.host` and `deviceRemoved` read the composed private network at use, as `callerSocketPath` does today (`currentPrivateNetworkContext`). Before it is composed, `host()` rejects with a clear message and the server part tries again.

| Contract | Owner | Files that share it |
| --- | --- | --- |
| Extension contract version 6 | `docs/modules/extensions.md`, `extension-description.ts` | server part host, package, web bridge |
| C4 link messages | `ts:internal/vpn/link` | server, member |
| `10.94.0.1:8000`, `added-phone` | `node_access_model.md` | node route, both apps |

## Interface Boundary Mapping
| Interface | Subject | Identity |
| --- | --- | --- |
| program actions for the page: `page`, `start`, `join {code}`, `leave`, `addComputer {device?}`, `makeFile {name \| device}`, `remove {device}`, `setAddress {address, port, domainUpdate}`, `retry` | this network | the device's `id` |
| program action `localHost {name, runsInContainer, localNetwork}` | facts from the node | sent at start and when changed (asked every 60 s) |
| role `addPhone {device?}`, `phones`, `namePhone {device, name}` | phones of the network | the device's `id` |
| `PrivateNetworkPhones.add(device?)`, `list()`, `addedName(caller)`, `link(caller, deviceName)`, `removed(provider, device)` | an added phone | provider and device from the caller line |
| `HeadlessVpnStart.advance(port)` | this node's VPN | none |

Page actions answer refusals as data (`{refused: "expired"}`), not as errors: an error's text goes into the extension's log. No action's error may contain a code, key or password.

Every interface has one subject and an explicit identity; ambiguous selector risk is Low. `makeFile` takes a new name or an existing device, never both.

## Security rules the code must keep
1. The program listens on one UDP port and on 127.0.0.1 (relay). Nothing else.
2. A one-time ip reaches `10.94.0.1:8001` only. Port 8001 accepts `join` from one-time ips and `hello` from computers only.
3. The caller's identity comes from the WireGuard key that sent the packet. A member takes it from the server's machine list: the server is trusted to say who is who.
4. `added-phone` answers only a private-network connection of the provider that is on, whose device is a phone just added, while Phone Access is on. Everyone else gets the server's ordinary "not found", the same bytes as an unknown route.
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
| `src/extensions/server-parts/server-part-host.ts`, `services/extension-manager.ts` | Modify | read them; `host`, `deviceRemoved` in the context |
| `src/private-network/private-network-role.ts` | Modify | `range`, `server`, phone actions |
| `src/private-network/private-network-phones.ts` | Add | DS-3, 4, 5 |
| `src/private-network/headless-vpn-start.ts` | Add | DS-6 |
| `src/private-network/{provider-switch,node-visibility,node-info-responder,local-network-announcer}.ts` | Modify | as above; async `state()` |
| `src/compositions/{private-network,node-access,extensions}-composition.ts` | Modify | wiring |
| `src/remote-access/{domain/models,services/remote-access-pairing-service,services/paired-device-service}.ts` | Modify | `privateNetworkDevice` |
| `src/remote-access/services/node-network-service.ts` | Keep | read by `host()` |
| `src/api/rest/{private-network,remote-access}.ts`, `src/api/security/node-route-permissions.ts` | Modify | C6 |
| `src/api/graphql/types/{extensions,private-network}.ts` | Modify | new fields |
| `src/node-access/services/local-control-socket.ts` | Modify | C7 |
| `docs/modules/{extensions,private_network}.md`, `docs/design/node_access_model.md` | Modify | contract version 6; NA-6 names the two routes; new scenarios: added phone, other phone, after 30 minutes, not over the private network |

**Web app (`autobyteus-web`)**

| Path | Change | Responsibility |
| --- | --- | --- |
| `components/settings/extensions/{ExtensionCard,ExtensionDialogs,ExtensionPageFrame}.vue`, `services/extensions/extensionPageBridge.ts`, `stores/extensionsStore.ts`, `types/extensions.ts` | Modify | "Not set up", opening the settings, `removeWarning`, `openPage`, `saveFile` |
| `components/settings/phone/VpnPhoneSetup.vue` | Add | the VPN tab: add, renew, joined computer |
| `components/settings/phone/{PhonesPanel,ConnectedPhones,PhoneWayTab}.vue`, `utils/phoneAccess/phoneConnectionWays.ts` | Modify | the provider's tab and name; its address is ready when the role says `joined`, without a probe (the desktop is not on the VPN itself) |
| `stores/vpnPhonesStore.ts` | Add | C6 owner routes, asked every 2 s while a code is shown |
| `components/settings/nodes/{PrivateNetworkCard,ProviderSwitchDialog}.vue`, `stores/{privateNetworkNodesStore,ownVpnStore}.ts` | Modify | texts by provider; `isPrivateNetworkAddress(address, range)` |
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
| `scripts/public/docker/autobyteus-docker.d/bash/{commands,container-config,core,docker-runtime}.sh` and the PowerShell twins | Modify: `vpn [--name <node>] [--port <port>]`; `VPN_PORT` in the node's state; `-p PORT:PORT/udp` |
| `launcher-revision.json`, `autobyteus-docker.sh`, `.ps1` | Modify: next revision |
| `scripts/tests/test_public_docker_launcher_vpn.py` | Add |

`vpn` uses the named node, or the only one, or makes one when there is none; with several and no name it lists them and stops. It prints, each on its own line: the join code, the access code, "Allow UDP port 51820 in your provider's firewall."

**The owner's guide**: `docs/private_vpn.md` (Add): start, add a computer, add a phone, a new address, REQ-012.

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
| Refusal | `{refused: "used"}` | an error text that lands in the log with the code |
| Provider texts | program: `{"problem":"portInUse","port":51820}`; page: the sentence | English sentences from the program |

## Change / Refactor Sequence
1. **Program** (no need for 834): relay arguments; then `tunnel`, `state`, `codes`, `link`, `server`, `member`, `address`; both programs' tests. First checks here: Linux in a container without rights, Windows, and the published UDP port.
2. **Phone apps** (no need for 834): the finder and its screens against a fake node.
3. **Node**, after 834 is in `personal`: contract version 6, role, phones, visibility, switch, routes, control socket.
4. **Extension package**: server part, page. Development runs use a local build of the program, as Tailscale's `AUTOBYTEUS_TAILSCALE_PROGRAM_URL` does.
5. **Web app**, then the **launcher**.
6. Documents. Nothing is published: the program's release, the catalog and the name each wait for the user's yes.

## Key Tradeoffs
- All traffic between devices goes through the server. Simple, and it works from everywhere; the server must be on and its upload speed is the limit.
- A code carries a private key for 30 minutes. It is one scan and one paste; the key reaches only the join port and dies after use.
- The phone trusts the name shown at `10.94.0.1`. The owner's tap is the check (DEC-010).

## Risks
| Risk | Handling |
| --- | --- |
| WireGuard's name needs permission | ask after the user's yes; only the shown name changes if refused (D-2) |
| macOS or Windows asks "allow incoming connections?" when their firewall is on | not tried: the firewall is off on the test Mac. First check of step 1; the page's "doesn't connect?" help names it if it happens |
| A provider keeps a name's old address for longer than 5 minutes | measured with the user's domain at validation; the page says what to do |
| A phone may not recover from a new address by itself | the page already says: switch off and on |
| 834 changes its contract before it merges | step 3 starts after the merge and rechecks C5 |

## Design Walk
| Walk | Result | What changed |
| --- | --- | --- |
| UC-001 with another provider on; with the port taken | Fixed | `vpn-start` answers an error per case; repeated calls never make a second code before "running" |
| UC-002, port in use, no public address | Pass | page problems 023, 025 |
| UC-003 wrong password | Fixed | `refused` stored, so a restart does not send it again |
| UC-004 answer lost; both addresses dead | Pass | same key may ask again; "no answer" after both |
| UC-005 on a member; Phone Access off; after 30 minutes; phone app without the feature | Fixed | `server.here`; "not found"; Phone Setup's scan as the second step |
| UC-005 a phone with a new code that is already paired | Fixed | no new 30 minutes: it still has its credential |
| UC-007 phone and computer | Pass | a computer's control or pairing with nodes stays, as with other providers; it can't reach them |
| UC-008 laptop on another network | Fixed | `homeNetwork`, from the node's own network id |
| UC-009 switch to it from a window that reaches the node through the old provider | Pass | the preview says "needs setup", the dialog has no confirm |
| Remove, or a switch to it, while it is off | Fixed | no program runs then: `last-known.json` answers |
| UC-010 | Pass | a missing `needsSetup`, `range`, `server` or `ownerRun` reads as today |
| Every spine step has its dependency; every removal its replacement | Pass | |

## Guidance For Implementation
- Reproduction to start from: `None` (new). Working examples: `probes/hub-probe` (`go run . contract`, `crashes`).
- Turn each `contract` check into a test of the program. Keep the crash test at 20 rounds for idle members and plain devices (AC-005).
- Never test with the user's router, domain, phone or real VPN. The VPN on the friend's computer uses the same default port behind the same router: tests listen on 127.0.0.1 or in containers.
- Privacy: no address, domain or account of the user in tests, examples or commits. Use `203.0.113.0/24`, `198.51.100.0/24`, `example.com`.
