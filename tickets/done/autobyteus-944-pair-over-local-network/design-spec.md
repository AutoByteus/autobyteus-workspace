# Design Spec

## Solution And Approval Basis

- Current solution revision ID: SR-003 (answers ARCH-REV-001)
- Approved requirements baseline: SR-003, approved by the Solution Designer within the direction (user informed 2026-12-24)
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Canonical investigation-notes path: `investigation-notes.md` (F-n below refers to its findings)
- Authorities read (2026-12-24): `references/design-principles.md`, `DESIGN.md`; `design-examples.md` not used
- Project principle conflicts: none

Paths: S = `autobyteus-server-ts/src`, W = `autobyteus-web`.

## Current-State Read

- One GraphQL query, `foundNodes`, looks at both networks, waits for both, and drops a local entry whose node is on the private list. The web store drops it a second time (F-1).
- Three paths then ignore the network of the row or entry the owner used: the access code names one address (F-3), one-click Pair prefers the private network (F-4), and the asking node offers its addresses in interface order (F-5).
- The first local look asks once (F-6).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 15 server and 14 web source files, no new subsystem; two GraphQL queries replace one; one optional access-code field, one owner REST route, one mDNS TXT field.
- Architectural risk: `High`
- Risk rationale: the access code is a security contract (it carries owner access) read by node, app, CLI and launcher; the route of peer pairing changes, which autobyteus-661 had to correct once (PC-F2).
- Escalation trigger: any need to change the pairing messages, network admission, peer record fields or the Docker launcher.

## Architecture Investigation Evidence

| Source | Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Found lists | F-1, F-2 | Only the once rule couples the two lists; page state is per node | Two queries; pair state per row | None |
| Access code | F-3, F-7, F-9, F-10 | One address; an added field is ignored by readers that do not know it | `otherAddresses`; admission answers which are accepted | None |
| Pairing | F-4, F-5 | The route ignores the entry's address; the order of offered addresses decides the way back | The connector asks about the entry's address; order by the asked node's network | None |
| Local network of a pair | F-9, F-12, F-13 | Only this node knows whether an address is on its network; three controls start the same pair step | One answer from admission, read by the connector and the prompts | R-3 |
| Announcement | F-11 | The announced address goes stale, and a bridge can be announced | The TXT record carries the node's local addresses | None |
| Discovery | F-6 | Five looks of 1 s found the two nodes 60 and 59 times of 60 | Page repeats the look | R-2 |

## Intended Change

Remove the once rule, and make every action follow the address the owner acts on: the row's address for Pair and Control, the entry's address for one-click Pair, with the way back on the same network.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-008. Areas: the found lists, the local browser's wait, the access code (format, service, CLI, socket answer), the order of a node's own addresses, the announcement's addresses, the node's answer about an address on its local network, one-click Pair's route and prompt, and the Nodes page parts that use them.
- Derived consumers: see Removal Plan and file mapping; `foundNodes` readers and access-code readers were searched in both packages, the phone apps and `scripts/`.
- Deliberately left alone: the private and VPN cards' Control (their code address is already on that network), the Docker launcher (its nodes report no local address), kept computers' codes, the visibility switches and their rule, who is admitted, peer records, pairing messages, the plan dialog's texts.
- Follow-ups: None.

## Terminology

- Chosen address: the address of the row or entry the owner acts on.
- This node: the node of the window. The desktop's list, and so an entry's address, is shared by all windows; only this node knows whether that address is on its own network.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Page `load` -> `foundNodes` -> `FoundNodes.list` (drops) -> store `localShown` (drops) -> cards | Page -> one query per network -> `FoundNodes.onPrivateNetwork` / `onLocalNetwork` -> store -> card | DS-001 |
| UC-002 | Changed | Local row -> store `requestPair` -> `PeerPairing.pair` (own addresses in interface order) -> other node's `receivePair` keeps the first that answers | Same, own addresses ordered toward the asked address | DS-002 |
| UC-003 | Changed | Local row -> `useAddWithAccessCode.add` -> the code's address | Same, at the row's address when the code names it | DS-003 |
| UC-004 | Changed | `NodeRow` (`pairRow`, own `pairAgainRow`, `runFix`) -> dialog store -> connector `pair` -> private route whenever both are joined | Same three controls; the plan and the pair step ask this node about the entry's address; the store holds the prompt | DS-004 |
| UC-005 | Changed | One look | Store repeats the look | DS-005 |
| UC-001 (address) | Changed | Announcer publishes once per name, port, ID; the browser takes the first address record | Announcer publishes again when the local addresses change; the browser reads them from TXT | DS-007 |
| UC-006 | Changed | REST / CLI -> `AccessCodeService` -> `reachableAddressFor` -> one address | Same, default and other addresses | DS-006 |
| UC-007 | New | - | Row -> store `requestPair` withdraws the node's other request, then DS-002 | DS-002 |
| UC-008 | Changed | Add band / row notice -> code's address only; pasting overwrites the Address field | Any address the code names; a typed address is kept; "join first" by the address used. The row notice keeps exchanging at the row's address | DS-003 |
| UC-009 to UC-011 | Passing through | As today | As today | DS-001 to DS-004, DS-006 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`
- Current design issue found: `Yes`
- Structural triggers: one rule kept in two places (the once rule, server and page): removed from both. One fact read past its owner (`reachableAddressFor` reads the stored answer instead of asking admission, F-9): the owner is asked, there and by the prompts. No others: no new subsystem, no new state owner.
- Deliberate deviations: None.
- Root cause classification: `Duplicated Policy Or Coordination`, with a chosen address that later steps ignored.
- Refactor needed now: `Yes`, small: split the found query, remove unused parameters in touched files.
- Refactor rationale: without the once rule nothing needs both lists together, and the shared wait would delay the private list by the longer local look.
- Intentional deferrals: None.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section; the lasting text is the header of S `node-access/domain/access-code.ts` and `docs/design/node_access_model.md` NA-5.
- Shown to the user: in the Solution Designer's message of 2026-12-24; no answer needed.

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| Access code `abps_…` | Node to app, pasted | `nodeId`, `setupCode`, `expiresAt` | Unchanged | S `formatAccessCode`, launcher | W `readAccessCode`, S `readAccessCode` |
| | | `address` | The default address, `host:port`. Chosen as today: private network, VPN in use, the computer's own Tailscale, local network | same | same |
| | | `otherAddresses` (optional) | The node's other addresses, `host:port`, that another computer reaches: its accepted local-network ones. Left out when there are none; never repeats `address` | S `formatAccessCode` | W `useAddWithAccessCode`, `AddNodePanel` |
| `GET /rest/node-access/local-network?address=<url or host[:port]>` (owner only) | Node to window | `localNetwork` | `none`: the address is on no local network of this node, is this computer itself, or is a Tailscale address. `accepted` / `notAccepted`: it is on one, and connections from it are admitted or refused | S route, from `NetworkAdmission` | W `privateNetworkNodesStore` (prompts, and for the connector) |
| mDNS TXT record of `_autobyteus._tcp` | Node to nodes on the network | `id` | Unchanged | S announcer | S browser |
| | | `addresses` | The node's local IPv4 addresses, best first, comma-separated, at most 8; the same list its access code draws from | S announcer | S browser: the row's address is the first with the SRV port |
| Control socket answer `access-code` | Node to CLI, launcher | `otherAddresses` | As above; an empty list when none | S `AccessCodeService.parts` | S CLI. The launcher ignores it: a node in a container has none |
| GraphQL `foundOnPrivateNetwork` | Node to window | `state`, `message`, `nodes` | As `foundNodes.privateNetwork` today | S resolver | W `privateNetworkNodesStore`, `ownVpnStore` |
| GraphQL `foundOnLocalNetwork` | Node to window | `[{nodeId, name, address}]` | As `foundNodes.localNetwork` today, without the once rule | S resolver | W `privateNetworkNodesStore` |

- Identities: a code is for one node (`nodeId`); each address is one way to that node.
- Invariants: every address is `host:port` in the existing form; at most 8 other addresses, and the writer cuts the list to 8; a code with a malformed `otherAddresses` is not an access code. When a node is added (Add node, Control on a found row), the setup code is sent only to an address in the code. A "Needs connecting" row sends it to its own address, which the owner put into his list himself (DEC-007). An announcement without a valid `addresses` is not listed. REST answers (`{address}`, `{accessCode, expiresAt, address}`) stay.
- Examples:
  - `{"nodeId":"srv_…","address":"100.64.0.2:8000","otherAddresses":["192.0.2.10:29695"],"setupCode":"…","expiresAt":"…"}`
  - Local network not accepted, a container, or a kept computer: no `otherAddresses`.
  - Not on a private network, two local interfaces: `address` `192.0.2.10:29695`, `otherAddresses` `["198.51.100.4:29695"]`.

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| UC-006 | Node makes a code | Private, VPN, Tailscale and local addresses | Both address fields | Yes |
| UC-003 | Control on a local row | Row address, `address`, `otherAddresses` | Entry at the row's address | Yes |
| UC-003 | Code without the row's address | Same | Nothing | Yes: refused before any request |
| UC-008 | Add node, nothing typed or a named address typed | Both fields | Entry | Yes |
| UC-008 | "Needs connecting" row | `nodeId`, `expiresAt`, `setupCode` | Credential for the row | Yes: the code's addresses are not read |
| UC-004 | Pair, Pair again, Try again | `localNetwork` for the entry's address | Prompt, then both records | Yes, `none`, `accepted` and `notAccepted` each decide one path |
| UC-001 | The node moved to another address | TXT `addresses` | - | Yes: a changed TXT replaces the known service (F-11) |
| UC-011 | Launcher code, kept computer | `address` | Entry | Yes: the field is absent |
| UC-001 | Lists | The two queries | - | Yes |

- Checks run: codes with none, one and two other addresses through the current web and server readers: read by both; 223, 273 and 301 characters (F-7).
- Contract changes the validation caused: `address` stays the default instead of becoming the first item of one list, so the launcher's own formatting and REST stay as they are.

## Persisted Data / State Transition Decision

`Not Affected`: no stored shape changes; peer records and node entries already hold any address.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, 009, 010 | - | Page opens | Rows in each list | `FoundNodes` | Each network lists what it finds |
| DS-002 | Primary End-to-End | UC-002, 007, 009 | - | Pair on a found row | Both peer records | `PeerPairing` | Both directions on the chosen network |
| DS-003 | Primary End-to-End | UC-003, 008, 009 | - | Code submitted | Entry with owner credential | `useAddWithAccessCode` | The setup code goes only where the code says |
| DS-004 | Primary End-to-End | UC-004, 009 | - | Pair on a controlled row | Both peer records | node collaboration connector | One click follows the entry's address |
| DS-005 | Bounded Local | UC-005 | DS-001 at store | Look starts | Fifth look, or page left | `privateNetworkNodesStore` | Lost answers |
| DS-007 | Primary End-to-End | UC-001 | - | The node's local addresses change | Row with the new address | `LocalNetworkAnnouncer` | The row's address is where Pair and Control go |
| DS-006 | Primary End-to-End | UC-006, 011 | - | Create access code / CLI | Code shown or printed | `AccessCodeService` | Names the addresses DS-003 may use |

**Area:** the files in Target File Mapping.

## Primary Execution Spines

- DS-001: `Nodes page -> privateNetworkNodesStore -> foundOnPrivateNetwork | foundOnLocalNetwork -> FoundNodes -> role + relay | LocalNetworkBrowser`
- DS-002: `Found row -> store.requestPair (withdraws the node's other request) -> pairWithNode -> PeerPairing.pair -> ownAddresses(toward asked address) -> /rest/remote/pair -> receivePair -> Accept -> pair-accepted -> pair-confirm -> both records`
- DS-003: `Row or Add band -> useAddWithAccessCode.add(code, address) -> readAccessCode -> address named? -> identity probe -> node entry -> setup code exchange`
- DS-004: `NodeRow (Pair | Pair again | fix button) -> nodeChangeDialogStore (pairDirect | request finish) -> connector plan: pair step? localNetworkOf(entry address) -> notAccepted: the store holds the prompt; Allow repeats the control -> connector pair step: localNetworkOf(entry address) -> none: privateNetworkPairRoute, else no machine -> createGrant -> pairWith -> PeerPairing`
- DS-007: `once a minute, or a switch change -> LocalNetworkAnnouncer.sync -> addresses in its key -> withdraw, publish with TXT addresses -> library replaces the known service -> LocalNetworkBrowser.found -> DS-001`
- DS-006: `REST or control socket/CLI -> AccessCodeService -> reachable addresses (composition: private role, VPN, candidates, NodeNetworkService, NetworkAdmission) -> formatAccessCode`

## Return Or Event Spines

The answers return along the same calls. Accept comes back as today (DS-002 at `receivePair`).

## Bounded Local / Internal Spines

DS-005, parent owner `privateNetworkNodesStore`: `look -> foundOnLocalNetwork (the browser asks, waits 1 s, answers) -> set list -> next, 5 in all`. A newer look or leaving the page ends the older one. Each answer replaces the list; the server's browser keeps known nodes, so rows do not flicker.

## Spine Narratives

| Spine ID | Short Narrative | Main Nodes | Governing Owner | Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | Each card's list has its own query. The server leaves out this node and paired nodes; the page leaves out controlled ones | Store, `FoundNodes` | `FoundNodes` | Texts |
| DS-002 | The request goes to the row's address. The asking node lists its own addresses with the one on that address's subnet first; the asked node keeps the first that answers | `PeerPairing` | `PeerPairing` | Address order |
| DS-003 | The code is read, the wanted address must be one it names, then today's steps run at that address | Composable | `useAddWithAccessCode` | Refusal texts, join-first notice |
| DS-004 | The connector asks this node about the entry's address. On its local network: no machine, a plain pair at that address. `none`: today's rule, unchanged and without a question. The answer is read before anything is sent; a failed pair is not tried over another network | Connector | Connector | Allow prompt |
| DS-007 | The node publishes its present local addresses. A finder's row takes the first | Announcer, browser | Announcer | - |
| DS-005 | Repeats the look | Store | Store | - |
| DS-006 | The composition gives the default and the other addresses; the service makes the code | `AccessCodeService` | `AccessCodeService` | Admission's answer |

## Ownership Map

```text
FoundNodes (S private-network/found-nodes.ts; existing, modified)
- Decides: which found nodes are listed: not this node, not paired.
  Now: also "on the private network already". After: no.
- Used by: DS-001. After: two methods, onPrivateNetwork() and onLocalNetwork(), neither waits for the other.
- Does not own: which nodes this app controls (the page).

LocalNetworkBrowser (S private-network/local-network-browser.ts; existing, modified)
- Decides: when to ask, how long one look waits, and which announced address a row shows.
  Now: 1.5 s first, 0.8 s later; the first address record. After: LOCAL_BROWSE_WAIT_MS = 1_000 for every look;
  the first TXT address. The library replaces a known service when its TXT changes, so the latest answer counts.
- Does not own: how many looks (the page's store).

AccessCodeService (S node-access/services/access-code-service.ts; existing, modified)
- Decides: that a code is made only with an address. After: takes {address, otherAddresses} | null from its
  reachableAddresses dependency; address() answers the default; parts() and create() carry both.
- Does not own: which addresses are reachable (composition), who is admitted (NetworkAdmission).

LocalNetworkAnnouncer (S private-network/local-network-announcer.ts; existing, modified)
- Decides: whether and what this node announces.
  Now: key = name, port, node ID. After: also localAddresses(), a dependency from the composition
  (NodeNetworkService localNetwork.addresses); they are the TXT addresses. None: nothing is announced.
- Starts: nothing new; the one-minute sync notices a change.

NetworkAdmission (S node-access/services/network-admission.ts; existing, modified)
- Decides: which connections are admitted. After: also answers localNetworkOf(address): 'none' | 'accepted' |
  'notAccepted'. The facts are read again first. 'none' when no local subnet holds the address, it is this
  computer's own address in one, or it is in TAILSCALE_NETWORKS (an unrecognized tunnel can be among the subnets); otherwise its own matches() for a client at that address. Admits nothing new.

localNetworkOf on NodeAccess (S compositions/node-access-composition.ts; planned)
- Takes the host of a URL or host[:port]; a name is looked up (IPv4, 2 s; not found: 'none'), then admission is asked.

reachable addresses (S compositions/node-access-composition.ts; existing, modified)
- Decides: the default address in today's order, and the others.
  Now: local address = first private-range interface, when the stored answer allows it.
  After: locals = NodeNetworkService localNetwork.addresses, listened on, and admission.acceptsNetworkOf(address);
  default = private | VPN in use | tailnet-like | locals[0]; others = locals without the default.

ServerAddressCandidateService (S server-addressing/server-address-candidate-service.ts; existing, modified)
- Decides: this node's own addresses and their order. After: listCandidates({ toward }) puts the interface addresses
  whose subnet holds the host of `toward` first; no match, a host name or no `toward`: today's order.

PeerPairing (S remote-collaboration/pairing/peer-pairing.ts; existing, modified)
- After: a pair without a machine offers ownAddresses(address asked). Nothing else changes.

node collaboration connector (W services/nodeCollaboration/nodeCollaborationConnector.ts; existing, modified)
- Decides: the steps of a change and the route of its pair step.
  Now: privateNetworkPairRoute alone. After: here.localNetworkOf(entry address) first; only 'none' asks
  privateNetworkPairRoute (unchanged). A plan with a pair step and the answer 'notAccepted' carries
  allowLocalNetworkFirst: true.

nodeChangeDialogStore (W stores/nodeChangeDialogStore.ts; existing, modified)
- Holds: the open plan, rows being paired. After: allowFirst: { key, then: 'pair' | 'finish' } | null. pairDirect and
  request('finish') set it instead of running or opening such a plan; allowed() repeats that control with a new plan;
  cancelAllow() clears it. NodeRow shows LocalAllowPrompt for its key.

useAddWithAccessCode (W composables/useAddWithAccessCode.ts; existing, modified)
- Decides: which address of a code is used. After: option `address` (typed, or the found row's) must be one the code
  names; without it, the default. Replaces `typedAddress`.

AddNodePanel (W components/settings/nodes/AddNodePanel.vue; existing, modified)
- Holds: the form. After: a pasted code fills in the default address only when the field is empty or still holds what
  an earlier code filled in. The "code read" text and "join first" use the address in the field.

privateNetworkNodesStore (W stores/privateNetworkNodesStore.ts; existing, modified)
- Holds: both lists, pair phases and requests. After: foundOnLocal as answered (no localShown); phases and requests of
  found rows under foundPairKey(network, nodeId); requestPair first cancels the node's request under another key;
  localLooking; lookOnLocalNetwork() (DS-005) and stopLookingOnLocalNetwork(). localNetworkOf(address) reads the
  node's answer. needsLocalAllow(address), used by the local row, Pair by address and a teammate's Pair again, becomes
  asynchronous: false for a private-network (isPrivateNetworkAddress) or loopback address, true in WSL without a local network (its guidance), otherwise
  whether the answer is 'notAccepted'. localAllowed stays for the visibility switch, which has that rule itself.
```

## Thin Entry Facades

The resolver and the REST routes stay thin: they map `FoundNodes` and `AccessCodeService` answers.

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk If Misplaced |
| --- | --- | --- | --- | --- | --- |
| Allow prompt before one click | DS-004 | `nodeChangeDialogStore` | Keeps which control waits for the owner's answer | The other node must reach back | In each control of `NodeRow` it would be forgotten in one of them (AR-003) |
| Looking up a host name | DS-004 | `NodeAccess.localNetworkOf` | The address this node would connect to | An entry or typed address can be a name | In admission it would add DNS to a check of every connection |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places | Existing Holder | Decision | If New |
| --- | --- | --- | --- | --- | --- |
| Subnet check | subnet, BlockList | S | `node-access/domain/ip-network.ts` | Reuse | - |
| Accepts a local network | allowed, acceptsNetworkOf | S | `NetworkAdmission.acceptsNetworkOf` | Reuse | - |
| Local addresses without bridges | localAddresses | S | `NodeNetworkService.getNodeNetwork()` | Reuse | - |
| Is an address on this node's network | subnet, matches, localSubnets | S, W | `NetworkAdmission` (subnets, `matches`); the page has addresses without prefixes | Extend | - |
| The node's present local addresses | localAddresses | S | `NodeNetworkService.getNodeNetwork()` | Reuse in the announcer | - |
| Allow prompt | LocalAllowPrompt | W | `LocalAllowPrompt.vue`, used in `NodeRow` | Reuse | - |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Risk | Action |
| --- | --- | --- | --- | --- | --- |
| The two lists | `foundOnPrivateNetwork`, `foundOnLocalNetwork` | Yes | Yes, the glossary's "Found on your private network / local network" | Low | None |
| Other addresses | `otherAddresses` | Yes | Yes | Low | Glossary: Access code |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Once rule | `FoundNodes.list`, `localShown` | Removed | User's decision | Both deleted |
| 1 | Leaving nodes out | `FoundNodes` (self, paired), cards (controlled, listed addresses) | Separate owners | Only the app knows its entries; the server knows peers | None |
| 1 | "Accepts its local network" | `NetworkAdmission`, `reachableAddressFor`, the page's `localAllowed` for prompts | One owner | Admission (F-9) | The composition and every prompt ask it |
| 1 | The visibility switch's rule (the owner's stored answer) | `NodeVisibility`, page `LocalNetworkVisibility` | Separate owners | It asks whether the owner allowed the network, not who is admitted; out of scope | None |
| 1 | This node's local addresses | `NodeNetworkService`, candidate service `lan` | Separate owners | The first is what other computers use (no bridges); the second also offers bridge and container addresses to a peer that may be a container | The code uses the first |
| 1 | Address named by the code | `AddNodePanel`, `useAddWithAccessCode` | One owner | The composable refuses; the band only fills in the default | None |
| 1 | Route of a one-click Pair | Connector, `privateNetworkPairRoute` | One owner | The connector; the function only matches machines | The connector asks this node first |
| 2 | Address on this node's local network | Connector, prompts | One owner | Admission's answer | Both read it |
| 2 | Must a pair be allowed first | `pairRow`, `pairAgainRow`, `runFix` | One owner | The plan says so, the dialog store holds it | No control checks by itself |
| 2 | Local address shown, announced, in a code | Announcer, browser, access code | One owner | `NodeNetworkService` | Announcer and code use the same list |
| 2 | Pair state of a node | Private card, VPN card, local card, `NodeRow` (Pair again) | One owner | The store; keys only name the row | `foundPairKey` for the three cards |

Pass 3 found nothing new.

## Ownership Boundaries And Encapsulation

| Boundary | Encapsulates | Callers | Forbidden Bypass | Fix If Too Thin |
| --- | --- | --- | --- | --- |
| `AccessCodeService` | Setup code, addresses | REST, control socket | Formatting a code in a route | Extend its answer |
| `useAddWithAccessCode` | Probe, entry, exchange | Cards, Add band | A card sending a setup code to a row's address | Its result says why it refused |
| `PeerPairing` | Offered addresses | Resolver, computers | Choosing the order in the page | - |

## Dependency Rules

| From | To | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| S `server-addressing/server-address-candidate-service.ts` | S `node-access/domain/ip-network.ts` (imports only `node:net`) | DS-002 order | Allowed; `listen-address.ts` already imports from that folder |
| S `compositions/node-access-composition.ts` | `NetworkAdmission`, `NodeNetworkService` | DS-006 | Allowed, both already there |
| S `remote-collaboration/pairing` | `server-addressing` | - | Forbidden: the order comes through the `ownAddresses` dependency |
| S `api/rest/node-access.ts` | `NodeAccess.localNetworkOf` through the route dependencies | DS-004 | Allowed, as `accessCodes` |
| S `private-network/local-network-announcer.ts` | `NodeNetworkService` | - | Forbidden: the addresses come through its dependency |
| W `nodeCollaborationConnector.ts` | `here.localNetworkOf` dependency, wired in `windowNodeCollaborationConnector.ts` | DS-004 | Allowed, as `privateNetworkMachines` |
| W `utils`, `services/nodeCollaboration/nodeCollaborationConnector.ts` | W `stores` | - | Forbidden, as today |

Shared runtime contracts: the access code (owner S `node-access/domain/access-code.ts`; the web and the launcher each read or write it by its written format); the mDNS record (owner S `private-network/local-network-mdns.ts`, beside the service type and node ID form).

Collaborators arrive as today: constructor dependencies from the composition roots. New process-wide bindings: None.

## Interface Boundary Mapping And Check

| Interface | Subject | Responsibility | Identity | Singular? / Ambiguity |
| --- | --- | --- | --- | --- |
| Query `foundOnPrivateNetwork` | Private Found list | State and nodes | node ID | Yes / Low |
| Query `foundOnLocalNetwork` | Local Found list | One look | node ID | Yes / Low |
| `ownAddresses(toward?: string)` | This node | Its addresses, best first toward another | URL | Yes / Low |
| `localNetworkOf(address)` (route, store, connector dependency) | One address, seen from this node | `none`, `accepted`, `notAccepted` | URL or `host[:port]` | Yes / Low |
| `add(code, { address?, … })` | One code | Connect at a named address | `host:port` | Yes / Low |
| `foundPairKey(network: 'private' \| 'local', nodeId)` | A found row | Key of its pair state | network and node ID | Yes / Low |

## Subsystem Allocation And Reusable Structures

All in existing subsystems; no new folder or shared structure. One added export in the web store, one added helper in W `utils/accessCode.ts`: `accessCodeAddresses(fields)`, the default first.

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility After |
| --- | --- | --- |
| S `private-network/found-nodes.ts` | Modify | Two methods; no once rule, no combined type |
| S `private-network/local-network-browser.ts` | Modify | One wait constant and one test option; the address from TXT |
| S `private-network/local-network-announcer.ts` | Modify | Follows the local addresses; TXT `addresses` |
| S `private-network/local-network-mdns.ts` | Modify | Writes and reads the TXT address list |
| S `compositions/private-network-composition.ts` | Modify | Gives the announcer `localAddresses` |
| S `node-access/services/network-admission.ts` | Modify | `localNetworkOf` |
| S `api/graphql/types/private-network.ts` | Modify | The two queries |
| S `node-access/domain/access-code.ts` | Modify | `otherAddresses` written and read strictly |
| S `node-access/services/access-code-service.ts` | Modify | Both address fields; no `create(address)` argument |
| S `node-access/services/local-control-socket.ts` | Modify | `otherAddresses` in the answer |
| S `node-access/node-access-cli-command.ts` | Modify | Passes the others on, without the one `--address` names |
| S `compositions/node-access-composition.ts` | Modify | Default and other addresses; `localNetworkOf` with the name lookup |
| S `server-addressing/server-address-candidate-service.ts` | Modify | `toward` order |
| S `remote-collaboration/remote-collaboration-services.ts`, `pairing/peer-pairing.ts` | Modify | `ownAddresses(toward)` |
| S `api/rest/node-access.ts`, `api/rest/index.ts` | Modify | The `local-network` route; owner only by the gate's default |
| S `computers/computer-kept.ts` | Keep | - |
| W `graphql/queries/privateNetworkNodesQueries.ts`, `generated/graphql.ts` | Modify | The two queries; the VPN query reads the private one only |
| W `stores/privateNetworkNodesStore.ts` | Modify | As in the Ownership Map; `load` and "check again" read the private list, the local card runs DS-005; `followWaiting` reads both once |
| W `stores/ownVpnStore.ts` | Modify | Reads `foundOnPrivateNetwork` |
| W `utils/accessCode.ts` | Modify | `otherAddresses`, `accessCodeAddresses`; no `listedNodeIds` / `alreadyListed` |
| W `utils/privateNetworkMachines.ts` | Keep | The machine match |
| W `composables/useAddWithAccessCode.ts` | Modify | Option `address` |
| W `services/nodeCollaboration/nodeCollaborationConnector.ts`, `windowNodeCollaborationConnector.ts`, `nodeChangePlan.ts` | Modify | Route by this node's answer; `allowLocalNetworkFirst` on a plan |
| W `stores/nodeChangeDialogStore.ts` | Modify | `allowFirst`, `allowed`, `cancelAllow` |
| W `components/settings/nodes/PairByAddressPanel.vue` | Modify | Awaits `needsLocalAllow` |
| W `components/settings/nodes/LocalNetworkFoundCard.vue` | Modify | Lists `foundOnLocal`; looks on mount and on "look again", stops on unmount; Control passes the row's address and words its refusal; row key |
| W `components/settings/nodes/PrivateNetworkCard.vue`, `VpnFoundCard.vue` | Modify | Row key `private`; Pair disabled while the node's other row is reaching |
| W `components/settings/nodes/NodeRow.vue` | Modify | Shows the prompt the dialog store holds for it; a teammate's Pair again awaits `needsLocalAllow` |
| W `components/settings/nodes/AddNodePanel.vue` | Modify | Keeps a typed address; texts by the address used |
| W `components/settings/nodes/NodeAccessNotice.vue` | Modify | "Join first" by the row's address; comment with the rule of DEC-007 |
| W `components/settings/NodeManager.vue` | Modify | Comment |
| W `localization/messages/{en,zh-CN}/privateNetworkNodes.ts` | Modify | The three texts; the prompt's sentence says "the other node connects back here", which is true for one click too |
| W `demo/graphql/unreachable-operations.json` | Modify | New query names |
| Docs: W `docs/settings.md`; S `docs/modules/private_network.md`, `docs/modules/remote_collaboration.md`, `docs/design/node_access_model.md` (NA-5 with DEC-007's rule, NAS-55 with the new route); `GLOSSARY.md` (Access code) | Modify | New behavior |
| `docs/design-cases.md` | Modify (done with this design) | Case 64 |

Folder Boundary Check and Derived Layering: N/A, no folder changes.

## Legacy Removal Policy (Mandatory)

- Compatibility wrappers, dual paths or fallbacks kept: `None`. `foundNodes` is removed, not kept beside the new queries.

## Removal / Decommission Plan (Mandatory)

| Item | Why | Replaced By |
| --- | --- | --- |
| `foundNodes` query, `FoundNodesGql`, `FoundNodesList`, `FoundNodes.list` | Nothing needs both lists together | Two queries, two methods |
| `onPrivate` filter; `seen` filter (the browser already lists a node once); store `localShown` | User's decision; duplicate | None |
| `LOCAL_BROWSE_FIRST_WAIT_MS`, `LOCAL_BROWSE_REFRESH_WAIT_MS` and their options | One wait | `LOCAL_BROWSE_WAIT_MS` |
| Browser `addressOf` (first address record, IPv6 included) | Stale and may be a bridge; admission accepts no local IPv6 network | TXT `addresses` |
| `NodeRow`'s use of `needsLocalAllow` as a synchronous check of the stored answer | Reads past admission | The node's answer |
| `at("lan")` in `reachableAddressFor` | Can pick a bridge; reads past admission | Accepted local addresses |
| `AccessCodeService.create(address)` argument | Dead: only a test passes it (F-10) | None |
| `checkAccessCode` `listedNodeIds`, `alreadyListed` | Dead: only a test (F-10) | None |

## Backward-Compatibility Rejection Log

| Mechanism | Why Considered | Decision | Instead |
| --- | --- | --- | --- |
| Keep `foundNodes` | Existing readers | Rejected | All readers move (rule 9) |
| Read the address records of an announcement without TXT `addresses` | A node of another version | Rejected (rule 9) | Not listed |
| Use the row's address when a code does not name it | A node that cannot name it | Rejected (DEC-002) | Refuse with the reason |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided |
| --- | --- | --- |
| Control on a local row | `add(code, { address: row.address, expectNodeId })`; refused unless the code names it | `connect(row.address, setupCode)` because the node ID matches: the announced ID proves nothing |
| Route, this node at `192.0.2.5/24` | Entry `192.0.2.10`: `accepted`, plain pair. Entry `192.0.2.5` (a container on this computer), `198.51.100.7` (another network), `127.0.0.1` or `100.64.0.2`: `none`, today's rule, no question | Deciding by the look of the address: it says where the desktop reaches the node, not where this node is (AR-001) |
| Announcement | TXT `id=srv_…`, `addresses=192.0.2.10,198.51.100.4` | The library's address records |
| Offered addresses toward `192.0.2.10` | `[http://192.0.2.5:29695, …the rest in today's order]` | Only the local one (DEC-004) |

## Change Sequence

1. Server: access code, reachable addresses, candidate order, found queries, announcement and browser, admission's answer and its route, with unit tests.
2. Web: queries and stores, then code utilities and composable, connector and dialog store, components, texts.
3. Test harness option (`--host 0.0.0.0`), the two built-server tests, docs.

## Key Tradeoffs

- Five looks of 1 s cost five small questions when the page opens. One 5 s look on the server would find the same nodes but show them only at the end.
- The code now names a local address, which its holder could already see on that network.

## Risks

- R-2, R-3 in the investigation notes.
- The way back may still use another address when the asked node cannot reach the asking node's local one (DEC-004). The allow prompt prevents the common cause.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Pass | - |
| UC-002, request accepted, declined, cancelled | Fixed | The way back followed interface order: `toward` order |
| UC-003, named and not named | Pass | - |
| UC-004 by Pair, Pair again and Try again: on this node's network, on another, own address, private-network, loopback, a name, a VPN address; refused, accepted by the owner or by configuration | Fixed (AR-001, AR-003, AR-004) | The address alone decided, one control asked, and the stored answer was read: this node answers, the plan carries it, the store asks |
| UC-001 and UC-003 after the node's address changed, goodbye lost | Fixed (AR-005) | The old address stayed: TXT carries the present ones |
| UC-005, page left, second look | Pass | - |
| UC-006, container, not accepted, accepted by configuration | Fixed | The stored answer alone was read: admission is asked |
| UC-007, first still reaching | Fixed | A race: the other row's Pair is disabled while one is reaching |
| UC-008, default, typed first, pasted first, a second code pasted, row at its own address | Fixed (AR-002, AR-006) | "Join first" would have blocked a local address; pasting overwrote a typed one; the rule for a row was not written |
| UC-009 to UC-011 | Pass | - |
| Overlap check settled, every dependency used, every removal replaced | Pass | - |

## Guidance For Implementation

- Reproduction: no script. The unit test "leaves out … a node already found on the private network (shown once, from there)" states the old rule; turn it round first.
- Two-node proof (AC-004, AC-010): the test network's nodes started with `--host 0.0.0.0`, B addressed at this computer's own local address; skip with a stated reason when the computer has none. Assert the relays' `asked` lists stay unchanged. Two nodes on one computer are never on each other's network, so for AC-010 supply `localNetworkOf` = `accepted` to the connector and keep everything else real; run the own-address case with the real answer (it must go over the relays).
- `localNetworkOf` unit cases: another host in the subnet with the network accepted, refused, and accepted only through `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`; this computer's own address; another subnet; loopback; a Tailscale address inside a local subnet; a container.
- AC-014: the reviewer's probe `evidence/arch-review-announced-address.cjs` shows the stale address; the unit tests state it for the announcer (publishes again) and the browser (takes the later answer without a goodbye).
- Do not change the user's nodes, and do not announce the real `_autobyteus._tcp` type on his network. The gated multicast test uses its own type.
- Keep real addresses, account and machine names out of code, tests, documents and logs that are committed.
