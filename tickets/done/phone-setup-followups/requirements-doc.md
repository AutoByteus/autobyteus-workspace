# Requirements Document

## Document Status

- Status: `Approved` (REQ-001 … REQ-011). PFU-001 (REQ-011) was approved by the user on 2026-12-06 (DEC-008 A).
- Current solution revision ID: `SR-006` (AC-001…AC-003 verification changed to the ATS decision, DEC-012; SR-005 PFU-001: REQ-011 approved by the user, AC-016…AC-020, DEC-011; SR-003 REQ-005/006 clarification, DEC-010, AC-015)
- Package identifier: `phone-setup-followups`
- Request / ticket: the five follow-ups of `phone-setup-lan-self-admission`, bundled (PFU-001 … PFU-005)
- Requested by: `/project_task_manager` (run `project_task_manager_a2d457b4837443ddbcbddeed38280f64`)
- Requirements owner: Solution Designer
- Date: 2026-12-05
- Approved by and reference: REQ-001 … REQ-010: `Solution Designer within the direction (user informed)`; reference: the Solution Designer's message to `/project_task_manager` and the user, 2026-12-05 (SR-001, SR-003). REQ-011: **the user**, 2026-12-06, in the Solution Designer's conversation. He answered the DEC-008 recommendation with "i trust your reasonable suggestions", then asked for a step-by-step explanation, confirmed the problem in his own words, and the PTM confirmed ("go ahead and fold it in as SR-005"). The switch-back when the address is not confirmed (DEC-011) was told to the user as part of option A before his confirmation.
- Exact approved requirements baseline / solution revision: this document at SR-006, REQ-001 … REQ-011 and AC-001 … AC-020
- Behavior-defining supplements and their approved versions: None

## Problem And Desired Outcome

- Problem:
  1. (PFU-002) The iOS app refuses its own plain-`http://` requests to a Tailscale IP (`100.64/10`) through App Transport Security, so a phone cannot pair with or reopen a node over the Tailscale-by-IP way ("Can't reach <node>"). Android works with the same QR and node.
  2. (PFU-004) Phone Setup → Tailscale → Advanced proposes a Tailscale Serve HTTPS port without looking at what Serve already uses; the command would replace another app's mapping, and the readiness check only looks at the assumed port.
  3. (PFU-003) A node registered under an address-like name ("http://localhost:8001") sends that name to the phone, which then says "Can't reach http://localhost:8001".
  4. (PFU-005) RELEASE.md names a branch pattern and a main-checkout path that do not exist.
  5. (PFU-001) For a node on another computer, the first Same Wi-Fi/LAN setup is likely blocked (the remote node refuses the desktop's check until its network is allowed, and Allow appears only for a ready way). Not reproduced; needs a trust-model answer.
- Affected actors or systems: the owner; iPhone/iPad users of the app; Tailscale Serve on the owner's computer; the delivery engineer.
- Desired outcome: an iPhone/iPad pairs and reconnects over every plain-http private way Phone Setup offers; Phone Setup never proposes a Serve port that is already used and finds the port that already serves the node; the phone shows a meaningful node name; RELEASE.md matches practice.
- Observable definition of success: on an iOS simulator built from the branch, the app's status check to `http://100.64.x.x:<port>` reaches the node (on the base: refused by ATS), while `http://<public IP>` is still refused by ATS; with the user's Serve configuration Phone Setup proposes no used port and finds 8443 as the Docker node's; the Docker node's QR names it "NormyMac — Docker 8001".

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001 | iOS: status check to `http://100.64/10` refused by ATS → "Can't reach <node>" | Allowed; pairing and reconnect work | Public IPs and public host names over http stay refused | Prior E-4…E-13; iOS 17 release notes |
| BEH-002 | User | SCN-002 | iOS: http to RFC 1918 addresses worked on a 26.1 simulator; not stated by Apple | Explicitly allowed (10/8, 172.16/12, 192.168/16) | Same | P-2 |
| BEH-003 | User | SCN-003, SCN-004 | Advanced proposes 8443+position (other nodes) or 443 (desktop's own node) blindly; candidate only at that port | Uses the port Serve already maps to this node; else proposes a port Serve does not use | AutoByteus never changes Serve; readiness requires the node ID | P-1; `tailscaleServeCommand.ts` |
| BEH-004 | User | SCN-005 | QR name = registry name ("http://localhost:8001") | A name that is not an address | Named nodes and the desktop's own node keep today's names | Prior E-1…E-3 |
| BEH-005 | Operational | SCN-006 | RELEASE.md: `codex/<ticket-name>`, `autobyteus_org/…-superrepo` | The bootstrap's branch; the real path | Rest of the guide | `RELEASE.md` l.77-92 |
| BEH-006 | User | SCN-007 | First Same Wi-Fi/LAN setup for a node that refuses this network. Phone Setup checks the node's Wi-Fi/LAN address, the node answers 403 `NODE_NETWORK_REFUSED`, and Phone Setup shows "This computer isn't on a Wi-Fi or LAN network" with "Allow and show QR code" disabled: a dead end. The allow is only offered for a confirmed address, and confirming needs the allow. | Allow offered on the network refusal; QR only after the address answers with the node's ID; the allow undone otherwise; a status text that names the refusal | NA-1 (every device needs a credential); NA-3 admission rules; NA-4 (a container admits every arrival, so no dead end there) | Prior FU-001; P-3…P-5; P-7 (the same dead end observed on the user's Mac with beta.10) |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Owner with an iPhone/iPad | Connect over Tailscale IP, Same Wi-Fi/LAN or VPN | Pairing and reconnect work | ATS stays on for everything else |
| Owner at the desktop | Give a node an https name with Tailscale Serve | The proposed command never breaks another mapping | AutoByteus never runs a Serve change |
| Delivery engineer | Finalize a ticket | The guide's names and paths exist | — |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | An iPhone/iPad pairs with or reopens a node at a plain-http private address from a Phone Setup QR or typed by the user | SCN-001, SCN-002 |
| UC-002 | The owner opens Phone Setup → Tailscale for a node on this computer (the desktop's own node or a Docker node here) and uses Advanced | SCN-003, SCN-004 |
| UC-003 | The phone shows the name of a node paired from a Phone Setup QR | SCN-005 |
| UC-004 | A delivery engineer finalizes a ticket with RELEASE.md | SCN-006 |
| UC-005 | The owner sets up a phone over Same Wi-Fi/LAN for a node that does not yet accept that network, typically a node on another computer that is not in a container | SCN-007 |

### Out Of Scope

- Android (already permits cleartext), the WebView ATS setting (`NSAllowsArbitraryLoadsInWebContent`), the `localhost` exception, IPv6 and link-local addresses, `.local`/single-label host names.
- Network admission (NA-1 … NA-4), the pairing URL policy on the node.
- Running or changing Tailscale Serve, Funnel or any Tailscale setting.
- Renaming registry entries, Manage Nodes' name rules or rename UI.
- Remote nodes' Advanced command (not offered today).
- The duplicate node ID observed on `normymac-1` (this ticket's FU-001).

### Non-Goals

- No App Store/TestFlight release as part of this ticket (the user decides a release).
- No guarantee for iOS releases before 17.0 (below the deployment target).

### Preserved Behavior Boundary

- ATS: `NSAllowsArbitraryLoads=false`; public IPs and public names over http refused; WebView content and `localhost` as today.
- Phone Setup: a way is ready only when its address answers with this node's ID (Phone Setup REQ-003); the Advanced command is shown, never run; no `serve reset`.
- Names: a registry name that is not an address, and the desktop's own node's computer name, reach the phone unchanged.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The iOS app's own HTTP requests (the status check before pairing and on reconnect, and node media in the native player) may use plain `http://` to IPv4 addresses in `100.64.0.0/10`, `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`. | BEH-001, BEH-002 | Must (high priority) | These are the ranges Phone Setup offers for Tailscale, VPN and Same Wi-Fi/LAN | iOS 17 release notes (CIDR in `NSExceptionDomains`); DTS: specific subnets work; deployment target 17.0. Proof on a simulator: DEC-003 | PFU-002; DEC-001, DEC-002 |
| REQ-002 | Everything else keeps today's ATS policy: no arbitrary loads; plain http to any other IP address or to a public host name is refused; WebView content and `localhost` unchanged. | BEH-001 | Must | Security: the user's "ATS fully enforced for everything else" | N/A | PFU-002 |
| REQ-003 | An automated check fails when the app's ATS exceptions differ from REQ-001/REQ-002 (a range added, removed, or arbitrary loads turned on). | BEH-001 | Should | Keeps the relaxation from widening silently | N/A | DEC-001 |
| REQ-004 | For a node on this computer, when Tailscale runs, Phone Setup reads this computer's Tailscale Serve configuration (read-only). When a Serve HTTPS port forwards to this node's local port, the Tailscale `https://` way uses that port, and Advanced proposes no other port. | BEH-003 | Must | The readiness check must look at the port actually serving this node | P-1 (JSON shape) | PFU-004; DEC-004 |
| REQ-005 | Otherwise Advanced proposes an HTTPS port that the Serve configuration does not use: the node's preferred port (443 for the desktop's own node, 8443 + position for others registered at a loopback address) when free, else the first free port from 8443 up to 8542. A node on this computer registered at a non-loopback address (a Docker node added with its access code) has no preferred port and gets the first free port from 8443; it is never proposed 443, the desktop's own node's port (DEC-010). | BEH-003 | Must | Never replace another app's mapping | P-1 | PFU-004; DEC-004, DEC-005 |
| REQ-006 | When the Serve configuration cannot be read (Tailscale's program missing, refused or not answering in time), Phone Setup keeps the preferred port (8443 for a node without one, DEC-010), and Advanced adds one sentence asking the user to check with `tailscale serve status` that the port is free before running the command. | BEH-003 | Must | No silent collision when facts are missing | N/A | DEC-006 |
| REQ-007 | AutoByteus never changes the Tailscale configuration: the only Tailscale command it runs is the read of the Serve status; the Advanced command is still shown, never run. | BEH-003 | Must | Preserved contract (Phone Setup REQ-008) | N/A | PFU-004 |
| REQ-008 | The node name a Phone Setup QR gives the phone is never an address. When the desktop's name for the node looks like an address (it contains `://`, or it is an IP address or `localhost`, with or without a port), the QR uses: for a Docker node on this computer, "<this computer's name> — Docker <port>"; for a node on another computer, that computer's name as the node reports it (for a Docker node there: "Docker <port>"). Other names, and the desktop's own node's computer name, are unchanged. | BEH-004 | Should (cosmetic) | "Can't reach http://localhost:8001" suggests the phone used localhost | N/A | PFU-003; DEC-007 |
| REQ-009 | The desktop's own list of nodes is not changed: no entry is renamed. | BEH-004 | Must | No data change for a cosmetic fix | N/A | DEC-007 |
| REQ-010 | RELEASE.md says that the ticket branch is the one the bootstrap recorded (currently `task/<ticket-name>-<date>`), writes the finalization commands with `<ticket-branch>`, and names the main checkout `/Users/normy/autobyteus-org/autobyteus-workspace`. | BEH-005 | Must | The guide must match practice | N/A | PFU-005 |
| REQ-011 | When a node's Same Wi-Fi/LAN address answers "network not allowed" (403 `NODE_NETWORK_REFUSED`) and that node's local network is not allowed, Phone Setup says the node does not accept this Wi-Fi or LAN network yet, and offers the Allow question with "Allow and show QR code" enabled. Pressing it allows the network on the node that keeps the answer, then checks the Wi-Fi/LAN addresses again. The QR code shows only when an address answers with the node's ID. When none does, Phone Setup takes back the allow it just made, shows no code, and says why. An address that does not answer, or answers with another node's ID, still offers nothing. | BEH-006 | Should | Ends the first-setup dead end without walking to the other computer, and never keeps a network allowed on a guess | P-7 (mechanism observed); remote case not reproduced (P-3…P-5) | PFU-001; DEC-008, DEC-011 |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001 / SCN-001 | The app built from the branch, on an iOS simulator; the app's own `URLSession` request to `http://<address in 100.64/10>:<port>` | ATS does not refuse it (no `NSURLErrorAppTransportSecurityRequiresSecureConnection`, -1022); the request goes to the network | On the base the same request fails with -1022: red first | Hosted unit test in the app process (DEC-012), on the `release-ios.yml` dispatch (DEC-003) |
| AC-002 | REQ-001 | BEH-002 / SCN-002 | Same, with addresses in `10/8`, `172.16/12`, `192.168/16` | No ATS refusal (not -1022) | — | Same run |
| AC-003 | REQ-002 | BEH-001 | Same app; `http://` to a public IP address, an address just outside `100.64/10`, and a public host name | Refused by ATS (-1022) | — | Same run |
| AC-004 | REQ-003 | — | The ATS exceptions are changed (a range added/removed, arbitrary loads on) | The check fails | — | Unit check of the contract script, and the script on the branch |
| AC-005 | REQ-001 | SCN-001, SCN-002 | The user's iPad with a TestFlight build containing this change | Tailscale-IP QR and Same Wi-Fi QR pair | — | Not a gate of this ticket (DEC-003): the user's check after the next beta |
| AC-006 | REQ-005 | BEH-003 / SCN-004 | Docker node on this computer at port 8001, Serve: 8443 → another app, 8444-8446 used, nothing → 8001 | Advanced shows `serve --bg --https=8447 8001`; never 8443-8446 | — | Unit tests with the measured JSON (P-1) |
| AC-007 | REQ-004 | BEH-003 / SCN-003 | Serve: 8443 → `127.0.0.1:8001` (the user's state today), or the same mapping on another port such as 8450 | The Tailscale `https://` candidate is `https://<name>:8443` (resp. `:8450`); the way is ready when it answers with the node's ID | A port forwarding to 8001 that answers another node's ID is not ready | Unit tests; API/E2E on the user's live configuration read-only |
| AC-008 | REQ-004, REQ-005 | BEH-003 / SCN-003, SCN-004 | Desktop's own node: 443 → its port (today) / 443 → another app | Today: unchanged (`https://<name>`, `serve --bg <port>`). Taken: the candidate and the command use the first free port from 8443 | — | Unit tests |
| AC-009 | REQ-006 | BEH-003 | Serve status cannot be read | Preferred port as today plus the one caution sentence; readiness still by node ID | — | Unit/component tests |
| AC-015 | REQ-005, REQ-006 | BEH-003 / SCN-004 | Docker node on this computer registered at `http://<this computer's Tailscale IP>:8001`; Serve uses 443 and 8443, nothing → 8001 | Advanced shows `serve --bg --https=8444 8001`; the candidate is `https://<name>:8444`, never `https://<name>` | Serve maps 8443 → 8001: candidate `https://<name>:8443`; status unreadable: 8443 plus the caution sentence | Unit tests |
| AC-016 | REQ-011 | BEH-006 / SCN-007 | Node on another computer (not a container), its network not allowed; its Wi-Fi/LAN address answers 403 `NODE_NETWORK_REFUSED` | The status says the node does not accept this Wi-Fi or LAN network yet; the Allow question shows; "Allow and show QR code" is enabled | — | Store and component tests |
| AC-017 | REQ-011 | BEH-006 | As AC-016, then press "Allow and show QR code"; the address then answers with the node's ID | The allow is written to that node (`PUT …/local-networks/<its networkId>` `{allowed:true}`); the QR code holds that address; afterwards the "allowed" switch row shows | The node's answer still refused on the first re-check and answering within the retries → QR | Store tests |
| AC-018 | REQ-011 | BEH-006 | As AC-017, but after allowing no address answers with the node's ID (still refused, unreachable, or another node's ID) | The allow is taken back (`{allowed:false}`), no code, one sentence says the address still didn't reach the node and the network was not kept | The allow write itself fails → its error, nothing to take back | Store tests |
| AC-019 | REQ-011 | BEH-006 | The Wi-Fi/LAN address times out, is unreachable, or answers with another node's ID (no network refusal) | Unchanged: not ready, the button disabled, no Allow question | — | Store tests |
| AC-020 | REQ-011 | BEH-006 | The network is already allowed, yet the address answers `NODE_NETWORK_REFUSED` (for example a moved subnet) | Nothing new is offered; status and button as today | — | Store tests |
| AC-010 | REQ-007 | BEH-003 | Any Phone Setup run | The only Tailscale command run is the Serve status read; no `serve` change, no `reset` | — | Code review; unit test of the command arguments |
| AC-011 | REQ-008 | BEH-004 / SCN-005 | Docker node on this computer named `http://localhost:8001` (computer "NormyMac") | QR `serverName` "NormyMac — Docker 8001"; the phone's error screen reads "Can't reach NormyMac — Docker 8001" | Named node "Office" → "Office"; desktop's own node → computer name | Unit tests of the name rule; API/E2E on a built desktop (QR payload) |
| AC-012 | REQ-008 | BEH-004 | Node on another computer named `192.168.2.40` (or `http://192.168.2.40:29695`) whose report says computer "Studio" | QR name "Studio" | Remote Docker node → "Docker <port>" | Unit tests |
| AC-013 | REQ-009 | BEH-004 | After Phone Setup | `node-registry.json` names unchanged | — | Unit test / review |
| AC-014 | REQ-010 | BEH-005 | RELEASE.md on the branch | No `codex/<ticket-name>` and no `autobyteus_org/…-superrepo`; the commands use `<ticket-branch>`; the path exists | — | Review (`grep`) |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator / Governing Contract | Coherent Goal Or Governing Event | Supported Trigger / Entry Surface | Starting Condition | Product-Level Steps Or Event Sequence | Expected Outcome | Supported Alternate / Error Behavior | Scenario Validity | Independent Evidence / Decision Reference | Related Requirement / AC IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Owner with iPhone/iPad | Pair over Tailscale by IP | Phone Setup → Tailscale QR (`http://100.x:<port>`), scan in the app | Tailscale on both; no Serve https name for the node | Scan → status check → pair → node opens; later reopen | Paired and reopens | Node off → "Can't reach <node>" as today | Supported Normal Scenario | User report 2026-12-05; Phone Setup ways | REQ-001/002; AC-001, AC-003, AC-005 |
| SCN-002 | User | Same | Pair over Same Wi-Fi/LAN or VPN | Same Wi-Fi / VPN QR (`http://<RFC 1918>:<port>`) | Network allowed (Same Wi-Fi) | Same | Same | Same | Supported Normal Scenario | Phone Setup ways | REQ-001; AC-002, AC-005 |
| SCN-003 | User | Owner | Use a node's existing Serve https name | Phone Setup → Tailscale | Serve already maps a port to the node | Panel opens → checks | Tailscale way ready at that https URL | — | Supported Normal Scenario | P-1 (user's 8443 → 8001) | REQ-004; AC-007, AC-008 |
| SCN-004 | User | Owner | Give a node an https name | Phone Setup → Tailscale → Advanced | Node not served; some ports used by other apps | Read command → run it outside AutoByteus → Check again | Mapping added on a free port; way ready | Status unreadable → caution sentence | Supported Normal Scenario | Prior PFU-004 collision | REQ-005…007; AC-006, AC-008…010 |
| SCN-005 | User | Phone user | See which node is meant | Phone's saved node / "Can't reach <name>" | Paired from a QR of a node with an address-like name | Scan → name stored → shown | A computer-based name | — | Supported Normal Scenario | Prior E-1…E-3 | REQ-008/009; AC-011…013 |
| SCN-006 | Operational | Delivery engineer | Finalize a ticket | RELEASE.md | Ticket worktree from the bootstrap | Follow "Finalization Target" | Commands name existing branch/path | — | Supported Normal Scenario | Prior FU-005 | REQ-010; AC-014 |
| SCN-007 | User | Owner | First Same Wi-Fi setup for a node that refuses this network (remote, not a container) | Phone Setup in that node's window → Same Wi-Fi or LAN | That node's network not allowed; the desktop on the same network | Panel opens → the check is refused → "Allow and show QR code" → allowed on that node → checked again → QR | QR code for the node's Wi-Fi/LAN address; the network stays allowed | Not confirmed → the allow is taken back, no code, a reason | Supported Normal Scenario (the mechanism was observed on the user's Mac with beta.10, P-7; the remote case was not reproduced, P-3…P-5) | Prior FU-001; user confirmation 2026-12-06 | REQ-011; AC-016…AC-020 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, small text-level changes only, decided within the direction (no Product Design requested).
- Linked UI/UX or interaction supplement: N/A — not applicable.
- Linked runnable UI reference, separate design repository/root, UI/UX specification, and applicable support artifacts: N/A — not applicable.
- Product ticket record and folder (externally owned): N/A — not applicable.
- Design repository revision or commit: N/A — not applicable.
- UI/UX user-confirmation reference: N/A — not applicable.
- Approved visual-reference baseline: N/A — not applicable.
- Normative visual and interaction details: Advanced shows the chosen port in the existing command; when the Serve status is unreadable, one added sentence (en / zh-CN) under the command: "Check that this port is free first: run `tailscale serve status`." The phone-facing name format "<computer> — Docker <port>" (REQ-008).
- Explicitly illustrative fixture content or permitted implementation variation: exact wording of the caution sentence may be polished in the existing tone.
- Required screens, states, transitions: no new screen or control.
- Product decisions that need the user: none open (DEC-008 decided by the user, 2026-12-06).

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001/002; AC-001…004 | Security | Exactly the four IPv4 ranges get insecure-HTTP exceptions; nothing else | iOS app target | Contract check; review |
| QR-002 | REQ-004…007; AC-009, AC-010 | Reliability / Security | The Serve read is read-only, runs without a shell, gives up within 2 s, and its failure never blocks the panel | This computer | Unit tests; review |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No` (registry names untouched; Serve configuration only read).
- Data or state that must be preserved: registry entries; the user's Serve mappings.
- Loss, reset, rebuild, or regeneration that is acceptable: an already-paired phone keeps the name it got at pairing until it is paired again.
- Unknowns: none.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Apple ATS (iOS 17+) | CIDR keys in `NSExceptionDomains` allow insecure HTTP for those ranges | Release notes 101967030; DTS | RSK-001 |
| Tailscale CLI `serve status --json` | Read-only, JSON with `TCP` and `Web` | P-1 | RSK-002 |
| GitHub `release-ios.yml` dispatch (publish off) | Simulator build and UI tests on `xcode-27` | Team practice (574, 642, 647, 670) | Queue time |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| None behavior-defining | — | — | — | — |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | The simulator applies the app's ATS policy as a device does | AC-001…003 prove on a simulator | ATS is enforced by the system networking stack in the simulator; red-first on the base confirms the block is observed there | Open (red-first run) |
| ASM-002 | The Docker node's registry port is the host port Serve would forward to | REQ-004 matching | P-1: Serve forwards to `127.0.0.1:8001`, the registry's port | Holds for the user's setup |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How to let the app's `URLSession` use http to the private ranges? | Security vs. function | (A) CIDR keys in `NSExceptionDomains` with `NSExceptionAllowsInsecureHTTPLoads`; (B) `NSAllowsLocalNetworking` (documented for unqualified and `.local` names; its effect on IP literals is unclear in Apple's docs and DTS threads); (C) `NSAllowsArbitraryLoads` (turns ATS off); (D) Network framework instead of `URLSession` (rewrite of the validator and media loader) | A is Apple's documented mechanism since iOS 17 (= our deployment target), names exactly the trusted ranges and keeps ATS for the rest. B is ambiguous, C violates REQ-002, D is a large rewrite for no gain. **A**, plus a contract check (REQ-003). | Solution Designer | Decided |
| DEC-002 | Which ranges? | Least relaxation | Phone Setup offers Tailscale `100.64/10`, VPN = private without hardware address (RFC 1918), Same Wi-Fi = RFC 1918; never link-local or IPv6; the node's policy also accepts link-local and IPv6 ULA | The four IPv4 ranges the user named cover every address Phone Setup offers; the "configured VPN" range is RFC 1918. Adding link-local/IPv6 would relax ATS for addresses we never offer. **The four ranges.** | Solution Designer | Decided |
| DEC-003 | How to prove PFU-002 without Xcode on this Mac and without a dev-signed physical device? | Feasibility of the proof | (A) Dispatch `release-ios.yml` with publish off on the ticket branch (team practice; simulator build, core tests, UI smoke) with a new UI test: red on the base (100.64 refused, -1022), green on the branch; (B) install Xcode here (needs the user's Apple ID); (C) the user's iPad after the next TestFlight beta (a release: the user's decision) | A gives a discriminating pre-merge proof with an established, non-publishing workflow; the simulator runs the system's ATS. C stays the user's optional end-to-end check, not a gate (AC-005). The direction allows a simulator when the team has no physical device. **A; C optional.** Untested scope: a physical device and iOS 17.x early releases (RSK-001). | Solution Designer | Decided |
| DEC-004 | Which Serve port to use/propose? | No collision; stable commands | (A) always the first free from 8443; (B) the preferred port when free, else the first free from 8443; plus in both: an existing mapping to this node's port wins | B keeps today's stable, position-based command whenever there is no conflict (no change for most users) and moves only when needed; an existing mapping is what "the port actually serving this node" means. **B + existing mapping first.** Siblings not yet served may be proposed the same free port; after one runs, the next check moves the other on. | Solution Designer | Decided |
| DEC-005 | Include the desktop's own node (443)? | Consistency | 443 can be taken by another app the same way | The same collision exists; the same rule applies. **Include.** | Solution Designer | Decided |
| DEC-006 | Status unreadable? | Fallback | Hide Advanced / show as today / show with a caution | Hiding removes a working path; as-is repeats the collision risk silently. **Show with one caution sentence.** | Solution Designer | Decided |
| DEC-007 | Which phone-facing name for an address-like registry name? Manage Nodes suggestion too? | UX | The Docker container's name (`autobyteus-server-0`) is known only to the launcher, not to the node or the desktop; the desktop knows this computer's name, the node's kind and port; a remote node reports its computer's name | "<computer> — Docker <port>" identifies a Docker node on this computer and distinguishes several; a remote node's own computer name is what its owner knows it by. A Manage Nodes rename suggestion would add UI and touch stored names for a cosmetic issue (the request says "and/or"). **Name rule in Phone Setup only; no rename, no Manage Nodes change.** | Solution Designer | Decided |
| DEC-008 | PFU-001: may the owner allow a **remote** node's local network from this desktop before Phone Setup has confirmed that address reaches the node? | Trust model (the user asked to be consulted) | Reproduction not possible here (P-3…P-5: the only second computer, `normymac-1`, publishes its node on its Tailscale address only and cannot be operated from here). (A) When the remote node's LAN address answers "network not allowed" (403 `NODE_NETWORK_REFUSED`), show the same Allow question; "Allow and show QR code" writes the allow answer to that node (as the existing "allow" for remote nodes already does, through the desktop's authenticated connection), checks again, and shows the QR only if the address answers with the node's ID. (B) No change: the owner allows the network at that computer itself (its own desktop); document it. | A trusts no new party: the owner already decides per node and network, the write is authenticated, and every device still needs a credential (NA-1); what changes is only that the question appears on a "refused" answer instead of a confirmed one, with the confirmation after allowing. B is safe but leaves remote first setup manual. **Recommend A**, implemented in this ticket if approved; otherwise B as a documentation note. | User | **Decided: A** (the user, 2026-12-06) |
| DEC-011 | When the address is still not confirmed after allowing, keep or take back the allow? | Least trust | Keep it (the owner can switch it off) / take it back | Option A trusts the allow only because the confirmation follows. Without a confirmation, keeping the network allowed would trust a network on a guess. Taking it back leaves the node exactly as before. The re-check retries briefly, because the node refreshes its admission right after the allow. **Take it back**, with one sentence saying why. | Solution Designer (told to the user with option A before his confirmation) | Decided |
| DEC-012 | How do AC-001…AC-003 prove the ATS change, now that no non-loopback address can be made to answer on the CI runner (P-6, P-9)? | Evidence for the high-priority fix | (A) Find and work around the runner's network gate; (B) assert on ATS's own decision: the error code of the app's request, in a hosted unit test, with no address needing to answer; (C) rely on the contract check and the user's iPad only | ATS is the only part of the path that differs from Android, and it decides before connecting (-1022). So B proves exactly the policy, independent of the runner, and still runs red first. A depends on an unestablished cause outside the app. C has no executable proof in the app. **B.** Untested scope: an actual open at a Tailscale or Wi-Fi address on a device. That remains AC-005, the user's optional check after the next beta. | Solution Designer (evidence decision within the direction; user informed) | Decided |
| DEC-010 | Which port for a node on this computer that has no preferred port (registered at a non-loopback address, e.g. added with its access code), and which when the Serve status is unreadable? | Without a rule the candidate falls back to `https://<name>` (443), which is the desktop's own node: a wrong readiness answer and a command that would replace its mapping (ARCH-REV-001 AR-001) | (A) the first free port from 8443, 8443 when unreadable; (B) derive a position port for it too; (C) 443 as today | A follows the rule every other non-embedded node uses once its preferred port is taken, and never touches 443. B needs a position among loopback entries it is not part of. C is the defect. **A**, with the caution sentence when the port cannot be confirmed. | Solution Designer | Decided |
| DEC-009 | Hold the whole bundle for DEC-008? | Time to the high-priority iOS fix | PFU-001 is "do last / may need input" | Approve and design PFU-002…005 now; fold PFU-001 in as SR-002 when the user answers before implementation is handed off, otherwise it stays a follow-up. **Proceed.** | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001, BEH-002 | AC-001, AC-002, AC-005 | SCN-001, SCN-002 | — |
| REQ-002 | UC-001 | BEH-001 | AC-003 | SCN-001 | — |
| REQ-003 | UC-001 | BEH-001 | AC-004 | — | — |
| REQ-004 | UC-002 | BEH-003 | AC-007, AC-008 | SCN-003 | P-1 |
| REQ-005 | UC-002 | BEH-003 | AC-006, AC-008, AC-015 | SCN-004 | P-1 |
| REQ-006 | UC-002 | BEH-003 | AC-009, AC-015 | SCN-004 | — |
| REQ-007 | UC-002 | BEH-003 | AC-010 | SCN-004 | — |
| REQ-008 | UC-003 | BEH-004 | AC-011, AC-012 | SCN-005 | — |
| REQ-009 | UC-003 | BEH-004 | AC-013 | SCN-005 | — |
| REQ-010 | UC-004 | BEH-005 | AC-014 | SCN-006 | — |
| REQ-011 | UC-005 | BEH-006 | AC-016 … AC-020 | SCN-007 | P-7 |

## Architecture Phase Input

- Approved scenario IDs and product-level behavior paths architecture must map: SCN-001 … SCN-006.
- Product and system constraints: REQ-002 (ATS for everything else), REQ-007 (read-only Tailscale), REQ-009 (no rename), Phone Setup REQ-003 (node ID confirms readiness).
- Decisions deferred to architecture: who reads the Serve status (embedded node vs. Electron main) and how the renderer gets it; where the name rule lives; the UI test's fake node at a `100.64/10` address on the runner.
- Technical facts architecture should verify: the Serve JSON for TCP forwards and path handlers; behaviour when Tailscale is not logged in; `scutil`-style timeout pattern for the read.
- Known feasibility or integration risks: RSK-001…003.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes` (BEH-006 Read only)
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes`: REQ-001 … REQ-010 (Solution Designer within the direction, user informed); REQ-011 (the user, 2026-12-06)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes` (REQ-001 … REQ-011)
- Remaining blocker: none
