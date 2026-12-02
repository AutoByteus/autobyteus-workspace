# Requirements — autobyteus-661, Stage 2: Private Network (Tailscale first)

## Document Status

- Status: `Approved` (2026-11-26). The founder approved it on the condition of the Solution Designer's own validation ("Validate by yourself if everything is good and reasonable then it's one aprove"). The validation ran and five refinements were added (REQ-015…REQ-017; REQ-003, REQ-010 and REQ-012 made precise). None changes the decided direction.
- Solution revision: SR-001.
- Package `autobyteus-661-private-network`; Task autobyteus-661 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`); requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for the founder.
- Decisions so far: D-1…D-5 by the founder, 2026-11-26 (investigation-notes.md, Decisions).
- Behavior-defining supplements: [pairing-contract.md](pairing-contract.md) (current 2026-11-26), [private-network-types.md](private-network-types.md) (Tailscale part), the approved Product design of autobyteus-516 (`/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/extensions-ui-516/ui-ux-spec.md`, VIS-T*), Stage 1's [extension contract](../../done/autobyteus-516-extensions/extension-contract.md).

## Problem And Desired Outcome

- Problem: AutoByteus nodes in different places reach each other only when the owner sets up a VPN by hand (the computer's Tailscale app, plus addresses typed into the Nodes list). Pairing uses an invite text copied between nodes and a shared secret. A teammate's node cannot be found at all.
- Desired outcome: install the Private Network extension on a node and sign in with Tailscale, and the node becomes its own machine on the owner's tailnet, with no administrator password and no system VPN. AutoByteus nodes on that network find each other. Your own nodes pair in one click; someone else's node pairs when its owner accepts. The desktop and a phone reach the nodes over it. Nothing is exposed to the public internet.
- Outcome to verify: a person joins a second machine to his private network and has it paired with one confirmation, without a terminal and without exposing a node to the public internet.

## Scope Guardrail

### In-Scope Use Cases

| ID | Use case |
| --- | --- |
| UC-001 | Set up the first machine: install Private Network on a node, sign in with Tailscale, see this machine's private address and your machines |
| UC-002 | Add a machine you control: the second node joins the same way and is found; Pair is one click |
| UC-003 | Control a new node over the private network with its access code (the code carries its private address; the desktop reaches it through its own node) |
| UC-004 | Be visible or not: "Visible on my private network" (off by default) |
| UC-005 | Pair with someone else's node on the network: Pair → their owner Accepts / Rejects; Cancel |
| UC-006 | Pair by plain address without the private network: own nodes one click; someone else's: Pair → Accept (D-5) |
| UC-007 | Collaborate with paired nodes (agents delegate and message), over the private network or a plain address |
| UC-008 | End it: Unpair; Remove a node; turn the network off or remove the extension; a machine removed in Tailscale loses access |
| UC-009 | Use it from a phone: the phone with the Tailscale app opens a node over the private network |
| UC-010 | After the update: existing pairings show "Pair again"; the collaboration switch is gone (D-3, D-4) |
| UC-011 | Survive restarts and network changes: the node rejoins by itself; pairings keep working |
| UC-013 | Control a node by its access code: the node's own command (`autobyteus-docker access-code <node>`, `node dist/node-access-cli.js access-code --data-dir <dir>`, also printed by a new container) or This node → Create access code in an AutoByteus that controls it; pasted in Manage Nodes → Controlled nodes → Add a node (or a Needs-connecting row, or Found → Control); the code carries the node's ID and address (pairing-contract §6) |
| UC-014 | See and change who controls this node: This node → Controlled by (desktop name, since, last used) → Revoke another AutoByteus; Remove (this app gives up control, unpairs first) |
| UC-012 | Find colleagues' nodes on the office network without Tailscale: "Visible on my local network" (off by default); visible nodes appear under "Found on your local network"; Pair → Accept (D-6) |

### Out Of Scope

- Headscale, hosting a network ("Host / Join", invite codes `abhi_`), NetBird, an AutoByteus-hosted network (later stages or business decisions; D-1).
- Bring your own VPN (marking a VPN's address range as private): unchanged from today (`AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`); its UI is a later slice.
- Shared File System (Stage 3), payments (DEC-013 of 516).
- A whole-computer VPN (the official Tailscale app on the node's computer) stays the owner's own business.

### Non-Goals

- A VPN of our own; changing the user's existing Tailscale app or settings.

### Preserved Behavior

- The node access model: every request needs a credential (owner, phone, peer); owner actions owner-only; NA-1…NA-12 apply. A paired peer never gets control.
- (Corrected 2026-11-30: access codes and "Controlled by … Revoke" are not existing behaviour. They were designed and approved in extensions-ui-516 for this stage and are built here: UC-013, UC-014.)
- Today's phone access (a phone credential by QR), Docker launcher defaults (published on 127.0.0.1 and the host's Tailscale address unless the owner allows the local network).
- Agents' collaboration features between paired nodes (delegation, messages, run views) work as today, only over the new pairing.

### Prerequisites

None known. The AutoByteus Network program goes in a new repository, created by the PM as its own Project/Task after approval.

## Requirements

| ID | Requirement | UC | Feasibility evidence |
| --- | --- | --- | --- |
| REQ-001 | A "Private Network" extension (contract of Stage 1, `offeredOn: every-node`), installable on any node, runs the AutoByteus Network program in userspace: no administrator password, no system network interface, no interference with a Tailscale app on the same computer | UC-001 | NP 10/10 (tsnet v1.104.7 userspace on this Mac, system Tailscale untouched); real Tailscale: PoC 2a |
| REQ-002 | Joining: "Sign in with Tailscale" (a login link the owner opens on any device); the node appears as its own machine; the card shows its private address, account and the network's machines | UC-001, UC-002 | Not proved with real Tailscale (PoC 2a) |
| REQ-003 | The node's AutoByteus API is reachable over the private network only through the network program, which tells the node which machine and account each connection comes from. The node treats such a connection as a private-network connection, never as one from this computer (today's admission lets loopback in: `network-admission.ts:84`, and the program hands connections over locally). A connection over the private network without that information is refused. The credential checks of the node access model apply as for any other client | UC-005, UC-007, UC-009 | NP/PP (caller attached, refused otherwise) |
| REQ-004 | Discovery: while Private Network is on, Manage Nodes lists "Found on your private network": AutoByteus nodes on the network that are Visible and are neither controlled by this app nor paired with this node, marked someone else's / unknown machine on your account. Nothing is broadcast | UC-002, UC-004, UC-005 | PP discovery 0.7 s |
| REQ-005 | Visible on my private network: a per-node switch, off by default; while off the node answers no discovery question | UC-004 | PP |
| REQ-006 | Pairing uses one model on every connection (D-2): each node has its own key pair; a pair stores the other node's public key (and, over the private network, its machine). Own nodes (this app controls both) pair in one click; any other pair needs Pair → Accept by the other node's owner; Reject and Cancel store nothing | UC-002, UC-005, UC-006 | PP 28/28; APP 22/22 |
| REQ-007 | Every request between paired nodes is signed with the node key; refused when unpaired, badly signed, addressed to another node, more than 300 s off, dated before the receiver started, a reused nonce, or (over the private network) from another machine than the paired one (the node access model's NA-9 rules, kept) | UC-007 | PP, APP |
| REQ-008 | Pair by plain address (D-5): the owner types the other node's address; the request shows "<name> at <address> wants to pair"; replaces the invite text | UC-006 | APP |
| REQ-009 | Unpair removes the pair on both nodes (the other node is told); Remove (a controlled node) revokes this app's control and unpairs first; turning Private Network off or removing it ends its connections; a machine removed from the tailnet can no longer call | UC-008 | PP; NP revocation 11 s |
| REQ-010 | The desktop reaches a node's private address through its own node's Private Network (local relay with a per-start credential): adding a node by access code and opening its window work from a computer whose system has no Tailscale, once the desktop's own node has joined; otherwise, wherever an access code is pasted (Add a node, a Needs connecting row, Found → Control), the owner is told that this computer's node must join the private network first (Product F-3) | UC-003 | AP (relay idea); Electron: not proved (G1, PoC 2a) |
| REQ-011 | A phone with the Tailscale app on the same tailnet opens a node by its private address and uses today's phone access | UC-009 | Not proved (PoC 2a) |
| REQ-012 | After the update, every existing pairing shows "Pair again" (its node stays listed); pairing again works once both nodes run the new version (a node updated later shows "Pair again" until then). For a node this app controls, the row uses the node's version that the Nodes list already reads through the frozen node-update contract (C1, DESIGN.md rule 9 exception) to say "update it, then pair again". For someone else's node there is no version check (rule 9): a pair request it cannot answer shows one plain failure text (Product F-4); `ENABLE_REMOTE_COLLABORATION` is deleted; a node collaborates exactly with the nodes it is paired with; the invite text and the shared-secret pairing are gone (D-3, D-4) | UC-010 | APP transition (synthesized) |
| REQ-013 | After a restart of the node or the computer, or a network change, the node rejoins without the owner and pairings keep working | UC-011 | NP restart 12.6 s; real networks: PoC 2a |
| REQ-015 | The card states Tailscale's own conditions instead of failing silently: waiting for the owner to approve the machine in Tailscale; sign-in expired ("Sign in again"); signed out; network unreachable | UC-001, UC-011 | Tailscale's device approval and key expiry (180 days by default): PoC 2a |
| REQ-016 | A teammate's node can be on the owner's network in either of Tailscale's ways: the teammate invited into the tailnet, or one of the teammate's machines shared with the owner. Discovery, the "added by" account and pairing work for both, as far as Tailscale reports them; the PoC records what it reports | UC-005 | Not proved: who-is for shared machines (PoC 2a) |
| REQ-017 | The extension works with the owner's tailnet access rules. When those rules block AutoByteus nodes from reaching each other, the card says so instead of failing silently, for the nodes this node controls or is paired with (an unknown machine that does not answer is simply not an AutoByteus node; Product F-2; detection provisional, PoC) | UC-002, UC-005 | PoC 2a |
|  | REQ-017 detail (2026-11-30, CR-T5-001): detected as a heuristic: a controlled or paired node whose machine is online but whose AutoByteus port does not answer through the relay is shown as "<name> is online on your private network but doesn't answer AutoByteus. Your tailnet's access rules may block it." (softened from the approved "block" wording, because detection is not proof). PoC check 10 stays optional. |  |  |
| REQ-018 | Local discovery (D-6): a per-node switch "Visible on my local network", off by default; while on, the node announces its name, address and node ID on its local network (DNS-SD/mDNS); turning it on requires the node to accept local-network connections (existing setting), and the switch says so. Nodes browsing the same network list it under "Found on your local network" as "<name> at <address>" unless this app controls it or this node is paired with it; Pair follows REQ-006/REQ-008 | UC-012 | dns-sd on this Mac (announce, find, withdraw); two computers: PoC 2a |
| REQ-019 | Where local discovery cannot work (another network segment, Wi-Fi client isolation, a Docker node in a bridged container) pairing by typed address stays available (REQ-008) | UC-012 | By design |
| REQ-020 | Manage Nodes has the approved section structure (extensions-ui-516 + private-network-661): This node · Asking to pair · Controlled nodes (with Add a node by access code) · Paired nodes · Found on your private network · Found on your local network; each node in exactly one section | UC-002, UC-005, UC-013 | Product spec (approved) |
| REQ-021 | Access code (pairing-contract §6): `abps_` + {nodeId, address, setupCode, expiresAt}; the setup code follows NA-5/NA-10 (one use, 30 min, hash only, never logged); made by the node's `access-code` command (renamed from `setup-code`) and by an owner-only "Create access code" shown only when the node has an address another computer can reach; the app refuses a code for another node, an expired, used or malformed code | UC-013 | AP (access probe) |
| REQ-022 | Controlled by: the owner credentials of this node (`desktopName`, `createdAt`, `lastSeenAt`, existing NA-11 routes) with Revoke for others; Remove revokes this app's credential and unpairs first | UC-014 | Existing routes (NA-11) |
| REQ-014 | Nothing is published to the public internet: the node listens on the private network only through the network program; no port is opened on the computer's interfaces for it <br>*Clarified 2026-12-02 (autobyteus-685): applies to listening services; WireGuard's UDP transport (magicsock) is inherent and accepts only authenticated peer packets.* | all | NP (userspace) |

## Acceptance Criteria

| ID | REQ | Given / When | Then | Verification |
| --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | A node without Private Network; Install, Turn on, Sign in | Card: On, this machine `<name>` at `100.x.y.z`, account, the network's machines; the computer's own Tailscale app unchanged | PoC 2a on the founder's Mac + a real tailnet |
| AC-002 | REQ-003, 014 | A request to the node's private address from a machine on the tailnet | Reaches the node with the caller attached; the node's port is not open on the computer's interfaces; a request to the private port without the program refused | Automated + PoC |
| AC-003 | REQ-004, 005 | Two of the owner's nodes joined; the second Visible; the first not controlling it | The second appears under Found (unknown machine on your account); turning Visible off removes it at the next refresh | Automated with a test network + PoC |
| AC-004 | REQ-006 | Two nodes this app controls, both joined | Pair → Paired on both rows in one click, no Accept | Automated + PoC |
| AC-005 | REQ-006 | A teammate's node found | Pair → "Waiting for bob"; on bob's node "X, added by alice, wants to pair" → Accept → both Paired (teammate); Reject → "declined", nothing stored; Cancel → a later Accept refused | Automated |
| AC-006 | REQ-007 | Paired nodes | Signed calls work; unpaired, bad signature, stale, other machine (private network): refused | Automated (contract scenarios) |
| AC-007 | REQ-008 | Two nodes on a LAN, no Private Network | Pair by address → "<name> at <address> wants to pair" → Accept → paired; own nodes one click | Automated |
| AC-008 | REQ-009 | Paired nodes | Unpair → both sides unpaired; removing the machine in Tailscale → its calls refused within a minute | Automated + PoC |
| AC-009 | REQ-010 | Desktop on a computer without system Tailscale; a node on the tailnet | Add node with its access code → controlled; its window opens and works | PoC 2a (Electron) |
| AC-010 | REQ-011 | Phone with the Tailscale app, on home Wi-Fi and on mobile data | Opens the node, phone access works | PoC 2a |
| AC-011 | REQ-012 | Synthesized data shaped like the founder's (3 paired peers, switch `true`) | After start: 3 nodes listed with "Pair again"; no secret; switch deleted; other settings unchanged; one click re-pairs an own node | Automated migration test (TESTING.md: synthesized data) |
| AC-013 | REQ-018 | Two computers on one LAN, both allow local-network connections; one turns on Visible on my local network | It appears under Found on the other within seconds as "<name> at <address>"; Pair → Accept → paired; switch off → gone | PoC 2a (two computers) + automated with a test announcer |
| AC-012 | REQ-013 | A joined, paired node | Restart → On again without the owner; pairing works; network change (Wi-Fi → mobile) recovers | PoC 2a |

## Scenarios

| ID | Kind | Actor | Goal | Validity |
| --- | --- | --- | --- | --- |
| SCN-001 | User | Owner | Put a node on his private network | Supported Normal |
| SCN-002 | User | Owner | Pair his second node | Supported Normal |
| SCN-003 | User | Owner + teammate | Pair nodes of two people | Supported Normal (founder 2026-11-21) |
| SCN-004 | User | Owner | Pair on a LAN without the extension | Supported Normal (D-5) |
| SCN-005 | User | Owner | Use a node from a phone away from home | Supported Normal |
| SCN-006 | Operational | Owner | Update the app with existing pairings | Supported Normal (D-3/D-4) |
| SCN-007 | Contract | Stranger / stolen key / found machine | Call a node | Supported Explicit Edge (node access model; contract §5) |
| SCN-008 | Operational | Node | Restart, network change, machine removed | Supported Normal |
| SCN-009 | User | Colleagues in one office | Pair their nodes without Tailscale or typing addresses | Supported Normal (founder 2026-11-27) |

## Data Continuity

- Changed: `<data>/remote-collaboration/peers.json` (shared secrets dropped; rows kept), `<data>/.env` (`ENABLE_REMOTE_COLLABORATION` deleted). New: the node key, the peer records of contract §1, Visible, the network program's state in the extension's folder.
- Acceptable loss: the existing pairings (paired again, D-3), the switch value (D-4).
- Constraint: sealed migration (Data Migration Guideline); tests on synthesized data only.

## Decisions

See investigation-notes.md, Decisions D-1…D-5 (founder, 2026-11-26). Open for the founder: PoC devices and timing (U-2). 2026-11-26: the AutoByteus node on `ryan-ai-linux` is not started at the moment; the founder will say when.

## Product Design

- **Approved final package** (Product-owned; design repository `personal` @ 69f0ad18, ticket result 5bfe17eb): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/private-network-661/ui-ux-spec.md`, 52 normative references `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/private-network-661/visual-references/` (VIS-P1 card and Tailscale states, P2 Pair again, P3 pair by address, P4 join first, P5 shared machines, P6 local network; VIS-N phone; VIS-L zh-CN), change log `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/private-network-661/design-change-log.md` (DC-091…DC-106), review record `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/private-network-661/review-round-1.md`, ticket `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/private-network-661/product-ticket.md`.
- Approval: under the founder's rule of 2026-11-27, after the Solution Designer walked UC-001…UC-012 through the contract (use-case-spines.md) and checked the captures. DC-106, the "Accept connections from this network?" prompt before Pair over the local network, Pair by a typed local address and Pair again on someone else's old pairing, implements F-5 as answered.
- Still approved from Stage 1: extensions-ui-516 (VIS-T*) for everything this round did not change.
- Provisional items in the spec: real Tailscale sign-in, approval and expiry; a shared machine's account; how blocking by access rules is detected; G1; the phone over mobile data; local discovery across two computers. All are covered by PoC 2a (T-1).

## Evidence decisions

| ID | Criterion | Decision | Who | Reference |
| --- | --- | --- | --- | --- |
| DEC-661-01 | AC-012 network change (Wi-Fi → another network) | Not tested; accepted risk. Rests on Tailscale's own roaming in tsnet, widely used; low likelihood; a failure seen in use comes back as a fix. The restart part of AC-012 is tested (PoC B5). | Founder, with the Solution Designer | 2026-11-30: "hotspot is not the priority, or not even needed to be tested … possibly will never do that" |
| DEC-661-02 | AC-001 / REQ-015 expiry and device approval | Proven by the test control only: the admin console offers no "Expire key", and the tailnet requires no approval | Solution Designer (evidence decision) | PoC phase A, 2026-11-30 |
| DEC-661-03 | T-7: the PowerShell Docker launcher on Windows (`access-code`, `new-container`, the LAN address via `Get-NetIPConfiguration`, the older-node message) | (b): a `windows-latest` CI job (parse test, fake-Docker smoke, the real `Get-NetIPConfiguration`), plus API/E2E's (a) (PowerShell 7 in a Linux container). Only a LAN branch the runner cannot exercise stays unproven, recorded with what the runner showed. | Solution Designer (evidence decision; low risk, no credentials or host change) | API/E2E request, 2026-11-30 |

