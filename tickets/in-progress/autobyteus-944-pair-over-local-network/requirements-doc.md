# Requirements: pair and control a node over the network the owner picks

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-003
- Package identifier: `autobyteus-944-pair-over-local-network`
- Request / ticket: Task autobyteus-944
- Requested by: `/project_task_manager` (for the user)
- Requirements owner: Solution Designer
- Date: 2026-12-24
- Approved by and reference: Solution Designer within the direction (user informed in the Solution Designer's conversation, 2026-12-24, for SR-001 and SR-003)
- Exact approved requirements baseline: SR-003 (SR-001 with the clarifications of ARCH-REV-001)
- Behavior-defining supplements: none

Addresses in this ticket's documents are examples (192.0.2.x, 198.51.100.x, 100.64.x.x), never the user's.

## Problem And Desired Outcome

- Problem: a node reachable over both Tailscale and the local network is listed only under "Found on your private network". The owner keeps Tailscale on for his phone but wants his two computers to pair over the local network, and has no way to pick it. Listing it twice is not enough: the access code, one-click Pair and the first look at the local network each work against that choice.
- Affected actors: an owner with two nodes on one local network and a private network on.
- Desired outcome (user, 2026-12-24): "It should show on both. So it depends on me which one I want to use. Basically, which one I want to click."
- Definition of success: the node is in both lists, each row with that network's address; whatever he does from a row (Pair, Control, and later Pair on the controlled node) uses that row's network, with Tailscale still on.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Constraint |
| --- | --- | --- | --- |
| Owner of both nodes | Pair or control over the local network | The connection uses the local address both ways | Tailscale stays on for the phone |
| Owner whose computers share only the private network | Pair or control over it | Unchanged | - |
| Another node's owner | Accept or decline a request | Unchanged; one request per asking node | Nothing pairs without Accept |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Owner opens Nodes -> Manage Nodes; a node is visible on both networks | Both Found lists show it, each with its own address | A network that cannot be read shows its list as today | Changed | Listed once, under the private network (investigation F-1) | Listed in both, the local row with the address the node has now, also after it moved to another one. The same for Your VPN and the local network | Supported Normal: the user's screen and decision |
| UC-002 | User | Pair on the row under "Found on your local network" | Request goes to that address; the other owner accepts; both nodes keep each other's local address | Not accepting the local network: asked first (as today). Declined / cancelled / unreachable: as today | Changed | Pair exists on the row, but the row is hidden; the node asked may keep another address of the asking node (F-1, F-5) | Both directions use the local network | Supported Normal |
| UC-003 | User | Control on that row, with the node's access code | The node is controlled at the row's address | The code does not name the row's address: refused with the reason, nothing sent. Expired, used, other node: as today | Changed | Controlled at the code's only address, the private one (F-3) | Controlled at the row's address | Supported Normal |
| UC-004 | User | Pair on a node in Controlled nodes | Pairs in one click over the network the row's address is on, from every control that pairs in one click (Pair, Pair again, Try again) | This node does not accept its local network: asked first. Others as today | Changed | Always over the private network when both are on it (F-4) | The address is on this node's own local network: over the local network. Otherwise as today: this node is on another network, the node is on this same computer, or the address is not a local one | Supported Normal |
| UC-005 | User | The page opens, or "look again" on the local list | Nodes appear as they answer, within about 5 s | Nothing answers: the empty text, as today | Changed | One look of 1.5 s; misses about 3 in 10 nodes on Wi-Fi (F-6) | Keeps looking for about 5 s without delaying the private list | Supported Normal: measured on the user's network |
| UC-006 | Contract | A node makes an access code (Create access code, or the node's `access-code` command) | The code names every address another computer reaches the node at: the private or VPN one, and its accepted local addresses | No address at all: as today | Changed | One address, the private one first (F-3) | The default address unchanged, the local ones added | Supported Normal |
| UC-007 | User | Owner asks over one network, then clicks Pair on the node's row in the other list | The first request is withdrawn; the second waits in the row he clicked | Withdrawing fails: the second request still replaces the first on the other node (it keeps one per asking node) | New | No current supported behavior (one row only) | Last click counts; the waiting state shows only in the row that asked | Supported Normal: follows from UC-001 |
| UC-008 | User | An access code pasted under Add node, or into a "Needs connecting" row | Added at the default address, or at another address the code names when the owner typed it. A row connects at its own address | A typed address the code does not name: refused with the code's addresses | Changed | Only the code's one address is accepted; "join the private network first" is judged by the code's address, also when the row's own address is local (F-3) | Any named address is accepted, and an address the owner typed is kept when he pastes the code after it; "join first" is judged by the address used | Supported Normal |
| UC-009 | User | Pair or Control from "Found on your private network" or "Found on your VPN" | As today, over that network | As today | Passing through | F-1, F-4 | Same as current | Supported Normal |
| UC-010 | User | A node on one network only | Shown in that list | - | Passing through | F-1 | Same as current | Supported Normal |
| UC-011 | Operational | Docker launcher `access-code`; a kept computer's access code | One address, as today | As today | Passing through | F-3 | Same as current | Supported Normal |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Switching an already paired or controlled node to the other network from the Found lists | Technically Possible but Unsupported | Found lists hold nodes in neither list; Unpair / Change address exist | `docs/settings.md`, Found lists |
| An app and a node of different versions | Unsupported | Project rule 9: one release | `DESIGN.md` rule 9 |
| Falling back to the other network when the chosen one fails | Unsupported | The user chooses the network; a silent switch would undo it | User's words |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-008. Only the Nodes page, its pairing and access-code paths, and discovery of the local list.

### Out Of Scope

- Who may be found, visibility switches, network admission, provider switching.
- The private list's buttons: a machine of the owner's own account keeps Control only there.
- The Docker launcher's access codes.
- Changing the network of existing pairs.

### Non-Goals

- Finding a node on a network that blocks multicast. Pair by address stays the way there.

### Preserved Behavior Boundary

UC-009 to UC-011. Adding a node (Add node, and Control on a found row) sends the setup code only to an address the code names. A "Needs connecting" row keeps sending it to its own address: the owner put that address into his list himself. One-click Pair keeps going over the private network when both nodes are on it and the entry's address is not on this node's own local network (autobyteus-661 PC-F2).

### Prerequisites

None.

### Review Authority

- Every blocking finding cites a requirement, criterion or use case here.
- New product behavior is a `Requirement Gap` and needs approval first.
- Adjacent concerns are non-blocking notes or follow-ups.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A node found on more than one network appears in each network's Found list with that network's address. Nodes this app controls or this node is paired with stay out of both | UC-001, UC-010 | Must | User's decision | F-1 | User 2026-12-24 |
| REQ-002 | The local list's texts (English and Chinese) say it leaves out controlled and paired nodes, and that a node also on the private network is in both lists | UC-001 | Must | "neither list above" would be wrong | N/A | DEC-006 |
| REQ-003 | Pair from a row asks at the row's address. The node asked prefers the asking node's address on that same network, so both peer records hold the chosen network's address | UC-002 | Must | "Pair on the LAN" means both directions | F-5 | User; DEC-004 |
| REQ-004 | Control from a local row connects this app at the row's address, only when the access code names it; otherwise it is refused with the reason and nothing is sent | UC-003 | Must | He picks the network; a row's address is announced by anyone | F-3 | DEC-002 |
| REQ-005 | An access code names the default address, as today, and the node's local-network addresses it listens on and accepts connections for | UC-006 | Must | REQ-004 needs it | Contract tried against today's readers (F-7) | DEC-002 |
| REQ-006 | Add node accepts any address the code names. Pasting a code never replaces an address the owner typed. "Join your private network first" depends on the address that will be used | UC-008 | Must | The code now names more than one | F-3 | DEC-002 |
| REQ-007 | One-click Pair on a node whose entry address is on this node's own local network goes over that network, also when both nodes are on the same private network. This computer's own address does not count: a node there is on the same computer. Every control that pairs in one click follows this | UC-004 | Must | Otherwise Control then Pair ends on Tailscale | F-4 | DEC-003 |
| REQ-008 | Before any pair over this node's local network, the existing prompt asks to allow that network when connections from it are refused. It does not ask when they are accepted, by the owner's answer or by configuration, or when the address is not on this node's local network | UC-004 | Must | The other node must reach back | F-4 | DEC-003 |
| REQ-009 | One pair request per node waits at a time. It shows only in the row that asked; Pair on the other row withdraws it | UC-007 | Must | The node asked keeps one request per asking node | F-2 | DEC-005 |
| REQ-011 | The local list shows the local addresses the node has now. After they change, the next look about a minute later shows the new one | UC-001, UC-005 | Must | The row's address decides where Pair and Control go | F-11 | ARCH-REV-001 AR-005 |
| REQ-010 | The local list keeps asking for about 5 s after the page opens or "look again", showing each node when it answers, and never delays the private list | UC-005 | Must | REQ-001 is not true for a node that is missed | F-6 | DEC-001 |

## Acceptance Criteria

| ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001 | 001, 010 | A node is found on both networks | A row in both lists, each with that network's address | Found on one: one row | Server unit, web store and component |
| AC-002 | 001 | 001 | The node is controlled or paired | In neither Found list | - | Existing tests kept |
| AC-003 | 002 | 001 | Page in English and in Chinese | New texts; no "neither list above" in the local list | - | Component; localization guards |
| AC-004 | 003 | 002 | Two built nodes, both on one test private network; A pairs with B at B's local address; B accepts | A's record of B has the local address and no machine; B's record of A has A's local address and no machine; signed requests work both ways; neither relay was asked | A declines or cancels: nothing stored | Built-server E2E, asked at this computer's own local address |
| AC-005 | 003 | 002 | The asking node's private-network interface comes before its local one | The offered addresses start with the one on the asked node's network | The asked address is on none of its networks: today's order | Server unit |
| AC-006 | 004, 005 | 003 | Control on the local row with a code that names both addresses | The node's entry has the local address; the exchange went there | - | Composable test; E2E |
| AC-007 | 004 | 003 | The code does not name the row's address | Refused with a text naming the address; no request, no entry, the code stays unused | - | Composable test |
| AC-008 | 005 | 006 | Node on the private network, listening on all addresses, local network accepted | Code: private address as default, local address(es) besides | Local network not accepted, not listened on, or a container: none besides | Server unit |
| AC-009 | 006 | 008 | Add node with the code and its local address typed | Added at the local address, no "join first". The same when the address was typed first and the code pasted after it | An address the code does not name: refused, naming the code's addresses. Nothing typed: the default | Component, composable |
| AC-010 | 007 | 004 | Both nodes on one private network; the entry's address is on this node's local network; Pair, Pair again, Try again | Both records hold local addresses, no machine; the relays were not asked | Over the private network, as today: this node is on another network; the address is this computer's own; a private-network or loopback address | Node's answer: server unit. Pairing: web integration with two built servers, the answer "accepted" supplied, because two nodes on one computer never are on each other's network; the "own address" case with the real answer |
| AC-011 | 008 | 004 | As AC-010, this node refuses connections from its local network; by each control | The prompt appears; Allow continues, Cancel changes nothing | No prompt: the network is accepted by configuration; the address is this computer's own, on a VPN, or on no network of this node | Component, connector, server unit |
| AC-012 | 009 | 007 | A request waits in one row; Pair in the other row | The first is withdrawn; "Waiting" and Cancel only in the second row | - | Store and component |
| AC-014 | 011 | 001 | The found node's local address changes | The next look after the node announced again shows the new address, also when its goodbye was lost | The node has no local address: not announced | Server unit for the announcer and the browser; gated real mDNS check |
| AC-013 | 010 | 005 | The first question gets no answer, a later one does | The node appears without a click, within about 5 s; the private list was already shown | Page left: asking stops | Store with fake time; gated real mDNS check |

## UI, Interaction, And Experience Requirements

- Applicable: Yes, small. Same cards, rows, buttons and prompt; only texts change. No Product design was requested.
- Texts (English; Chinese alike):
  - Local list lead: "AutoByteus nodes visible on this local network that you don't control and aren't paired with. A node that is also on your private network is in both lists: use the one on the network you want. Nobody's account is known here: pair with a colleague's node when its owner accepts, or control one of yours with its access code."
  - Control refused: "This access code doesn't include {{address}}. Create a new one on {{name}} while it is on this local network."
  - Typed address refused: "This access code is for the node at {{addresses}}. Clear the address, or use one of those."
- Product decisions that need the user: none.

## Quality And Non-Functional Requirements

| ID | Related | Area | Requirement | Conditions | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-010 | Reliability | A visible node is listed within one 5 s look in at least 95% of looks on the measured Wi-Fi (today about 70%) | Home Wi-Fi with multicast | Measured; F-6 |
| QR-002 | REQ-004 | Security | The setup code goes only to an address the code names | Adding a node: Add node, and Control on a found row. Not a "Needs connecting" row (Preserved Behavior Boundary) | Composable test |
| QR-003 | All | Privacy | No real address, account or machine name of the user in the repository | All files | Review |

## Data Continuity And Acceptable Loss

- Persisted data affected: No. Peer records and node entries keep their shape. An access code lives 30 minutes and is not stored.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| Access code `abps_…` (node, app, Docker launcher) | One release (rule 9); the launcher formats its own code | F-3 | None known |
| Multicast DNS over Wi-Fi | Answers are lost in bursts; repeated questions are needed | F-6 | A network can block it entirely (non-goal) |

## Supplemental Artifacts

None.

## Assumptions

| ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | A node visible on the local network accepts connections from it | Then its code names a local address | Read: the announcer requires it | Confirmed |

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Is the weak first look part of this ticket? | "Shows in both lists" fails when the node is missed | Measured: about 3 in 10 misses | Yes; without it the list looks broken on Wi-Fi | Solution Designer | Decided |
| DEC-002 | How does Control reach the row's address? | The code names one address | (a) send the setup code to the announced address; (b) the code names the local addresses too | (b): anyone on the network can announce any address, and the setup code gives owner access | Solution Designer | Decided |
| DEC-003 | Which network does one-click Pair use? | Today always the private one | (a) ask each time; (b) follow the address he controls the node at | (b), when this node is on that address's network: he already chose it with Control; one click stays one click. The entry's address is where the desktop reaches the node, so the window's node says whether it is on that network | Solution Designer | Decided |
| DEC-004 | What if the other node cannot reach back over the local network? | One direction could use another network | (a) offer only the local address; (b) put it first | (b): it is used whenever it answers, and pairs that work today through another address (a container on the same computer) keep working | Solution Designer | Decided |
| DEC-005 | Two rows, one waiting request | The other node keeps one request per asking node | Block the other row, or last click counts | Last click counts: "which one I want to click" | Solution Designer | Decided |
| DEC-007 | Where may a "Needs connecting" row send the setup code? | Its address may differ from the code's, for example a Docker node at `localhost` | (a) only to an address in the code; (b) to the row's address, as today | (b): the owner put that address into his list himself, while a found row's address is announced by anyone. (a) would break such rows | Solution Designer | Decided |
| DEC-006 | The Task's open point: no Pair for a machine of his own account | He speaks of clicking Pair on the local entry | The local list already has Pair and Control on every row; it cannot know accounts | Nothing to change. Pair there waits for Accept on the other node; Control and then Pair needs no Accept. The user is told | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| 001 | 001, 010 | 001, 002 |
| 002 | 001 | 003 |
| 003 | 002 | 004, 005 |
| 004 | 003 | 006, 007 |
| 005 | 006 | 006, 008 |
| 006 | 008 | 009 |
| 007 | 004 | 010 |
| 008 | 004 | 011 |
| 009 | 007 | 012 |
| 010 | 005 | 013 |
| 011 | 001, 005 | 014 |

## Architecture Phase Input

- Paths to map: UC-001 to UC-008. Constraint: PC-F2's route for private, loopback and other addresses.
- Safe test environment: isolated nodes on one computer, the two-server test network, and that computer's own local address. The user's nodes are not changed. No test announces the real `_autobyteus._tcp` type on his network.

## Readiness Check

- Content ready for approval: Yes. Remaining content blocker: none.
- Approval recorded, exact basis recorded, ready for design: Yes (SR-003).
