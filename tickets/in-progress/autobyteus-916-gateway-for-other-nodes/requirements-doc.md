# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-007
- Package identifier: autobyteus-916-gateway-for-other-nodes
- Request / ticket: autobyteus-916 (Project project_a1377344-25db-482a-97cc-ecfdb0fb495a)
- Requested by: `/project_task_manager` (run project_task_manager_7c8dce0c4a8b44f88e776a83809dee03), for Ryan
- Requirements owner: Solution Designer
- Date: 2026-12-22
- Approved by and reference: Solution Designer, within Ryan's direction of 2026-12-22 (third message): "the UI should show both local address and the LAN address. I mean if it's already available, why not show it there? Because without showing it, the user doesn't know that they can use it." Extended by Ryan on 2026-12-22 after he asked for https "just like the [Vault] server": "please do that. We need to do it in this ticket" and "if HTTPS works, then let's use HTTPS … this one is mostly used by us". He was told: https for every address used from another computer; programs that are not ours refuse the node's own certificate
- Exact approved requirements baseline / solution revision: SR-004; SR-005 only limits the Docker row to where it works (DEC-005); SR-006 adds the beta release (REQ-007), by Ryan
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: the MCP Gateway page shows only the address its own window uses (`http://127.0.0.1:29695/mcp/gateway`). On another computer that address means the other computer itself. The local-network address already works when that network is allowed, but nothing shows it, and over plain http others on that network could read the token.
- Affected: Ryan and the agents on his other nodes, first of all his Linux node on the same local network (192.168.…).
- Desired outcome: the page shows the addresses that work, so another node is set up without guessing, and nodes talk to each other encrypted, as with Key Vault.
- Success: a gateway tool is called from a node on another computer and from a Docker node, with the address and config taken from the page.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Owner on the MCP Gateway page wants a node on another computer to use this gateway | Sees the local address and the local-network address, picks the second, copies the config, puts in the token, adds it on the other node -> its agents have the tools | Local network not allowed on this node: the page says so and links to where it is allowed. No network: only the local address | Changed | Only the window's own address (`McpGatewayPanel.vue` `gatewayUrl`) | As steps | Supported Normal Scenario: Ryan, third message |
| UC-002 | User | Owner sets up a Docker node on this computer | Same, with the address for Docker (macOS). On Linux the docs say what to allow | As UC-001 | Changed | As UC-001; both addresses work from Docker by hand (EV-1) | As steps | Supported Normal Scenario: Task |
| UC-003 | System | An agent on the other node calls a gateway tool | Runs on this node, result returns | Token wrong: 401. Network not allowed: refused. Another computer answers at the address: refused before the token is sent, and the message says so | Changed | Works over http (EV-1); over https our MCP client refuses the node's own certificate (EV-3) | Works over https, encrypted (EV-3) | Supported Normal Scenario |
| UC-004 | User | MCP client on this computer | Copies the local address or config, which is selected at first | As today | Passing through | Works | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| A switch that shares the gateway | Rejected | Ryan simplified it: show what is already available | Third message |
| The page of a Docker node shows addresses for other computers | Unclear | Not asked for. A node in a container does not know its computer's addresses. Its page keeps showing the window's address | `node-network-service.ts` `getNodeNetwork` |

## Scope Guardrail (Mandatory)

### Out Of Scope

- Network admission, the gateway token, published ports: no change.
- Two nodes that use each other's gateway (FU-001).
- Making programs that are not AutoByteus accept the node's certificate; refusing http, which this computer's clients and existing setups use.
- A sharing switch, one-click adding, a token per client.
- A stable release.

### Non-Goals

- Checking from this page whether another computer really gets through (firewalls, routers).
- VPN addresses other than Tailscale: the node's report does not say whether it accepts them.

### Preserved Behavior Boundary

UC-004; an MCP server entry whose address has no fingerprint connects exactly as today, public https included; Key Vault sharing; node access rules NA-3, NA-4, NA-12; the look of the MCP Servers pages (779 DEC-036).

### Prerequisites

None.

### Review Authority

Blocking findings cite an ID in this document. New behavior or policy is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The Endpoint card shows this window's address and, as `https`, the addresses for Docker on this computer where the gateway accepts Docker's connections (macOS; not Linux, not proven for the Windows app), for the local network while this node accepts it, and for the private network (Tailscale). Each says who it is for and has its own Copy. One line says the https addresses are for AutoByteus nodes | UC-001, 002, 004 | Must | The user cannot use what he does not see | EV-1 | Ryan, third message |
| REQ-002 | The example config uses the address the user picked. The window's address is picked at first | UC-001, 002, 004 | Must | No editing of the address by hand | EV-1 | Task |
| REQ-003 | When the node has a local network it does not accept, the page shows no address for it, but one short line that says so, with a link to Phone Setup | UC-001 | Must | An address that is then refused misleads | `network-admission.ts` | DEC-004 |
| REQ-006 | A node that uses such an https address checks that the node answering is the one the address was copied from, before it sends the token. The user handles no certificate | UC-001, 002, 003 | Must | The token opens tools on this computer | EV-3 | Ryan, 2026-12-22 |
| REQ-007 | After the merge into `personal`, a new beta version is released with this change, by the project's `RELEASE.md` | UC-001, 002, 003 | Must | Both nodes need the new version before Ryan can use it | N/A | Ryan, 2026-12-22 |
| REQ-004 | Who may reach the gateway, and the token rule, stay exactly as they are | UC-003 | Must | Task constraint | N/A | Task |
| REQ-005 | The docs say how to set up a node on another computer and a Docker node | UC-001, 002 | Must | Task | N/A | Task |

## Acceptance Criteria

| ID | Requirements | Use Cases | Trigger | Expected Outcome | Alternate Or Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | UC-001, 004 | The page opens on a node whose local network is allowed | Local and local-network addresses, labelled; each Copy copies its own; the config follows the picked one | The network report fails: the local address and config still work, no error in the way | Component test and the real page, English and Chinese |
| AC-002 | REQ-001, 002, 004 | UC-001, 003 | A node on a second machine in the allowed local network is set up from the page | A gateway tool call succeeds over https | Without the token 401; network not allowed: refused | A virtual machine with its own address on the network, test-owned nodes on both sides. EV-1 does not prove it |
| AC-005 | REQ-006 | UC-003 | Another certificate answers at a copied address | The connection fails, that computer receives no request, the message says it is not the node the address came from | - | Integration test against real TLS servers |
| AC-006 | REQ-006 | UC-003 | An MCP server entry without a fingerprint | http and public https connect as today; a self-signed https is refused as today | A malformed fingerprint, or one on an http address: refused, nothing sent | Integration test |
| AC-007 | REQ-007 | - | The ticket is merged | The new beta is published for the desktop app and the server, and the checks in `RELEASE.md` pass | A check fails: handled as `RELEASE.md` says | Release report |
| AC-003 | REQ-001, 002, 005 | UC-002, 003 | A Docker node is set up from the page | A gateway tool call succeeds | - | Test-owned host node and container |
| AC-004 | REQ-003 | UC-001 | The node accepts no computer of its local network: not allowed in Phone Setup, not listed in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` | No local-network address; the line and its link | Allowed in Phone Setup, page opened again: the address is there. Accepted by the setting alone, also in part: the address, no line | Component test and the real page |

## Data Continuity And Acceptable Loss

- Persisted data affected: `No` new shape: the address of an MCP server entry is already free text and may now end with the fingerprint. The node may create its certificate file earlier than today (until now only Key Vault sharing did).

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How is another node set up? | Visible product behavior | One click / a switch / show the addresses | Show the addresses, no switch | Ryan | Decided 2026-12-22, third message (replaces the switch) |
| DEC-002 | Two nodes using each other's gateway never get an answer (EV-2) | A hang | Fix here / follow-up | Follow-up FU-001: one node using another's gateway, which is this ticket, works without it. Replaces the SR-001 decision to fix it here | Solution Designer | Decided |
| DEC-003 | Who may reach the gateway with sharing on or off? | - | - | Falls away with the switch: access rules stay | Solution Designer | Closed |
| DEC-004 | What does the page show when the local network is not allowed? | "If it's already available" is then not true | Address anyway / nothing / a line and a link | The line and the link: an address that is refused costs more time than none, and showing nothing leaves the user where he is today | Solution Designer | Decided |
| DEC-005 | Which addresses? | Few, true rows | The list Key Vault shows / fewer | Key Vault's list, so both pages agree, without what this gateway would refuse: a local network not allowed, Docker on a Linux computer (403, review probe), and VPN addresses, for which the report does not say so | Solution Designer | Decided |
| DEC-006 | https for whom? | Programs that are not ours refuse the node's own certificate | https for all other computers / http and https side by side | https only: the page is mostly for our own nodes, and two addresses per network confuse. This computer keeps http, so clients here work as today. A foreign program on another computer can still use http by hand (docs) | Ryan: "this one is mostly used by us" | Decided 2026-12-22 |
| DEC-008 | Is this ticket released? | The Task said "No release" | - | A new beta, after the merge | Ryan: "for this ticket, we need to release a new beta version" | Decided 2026-12-22, replaces the Task's text |
| DEC-007 | How does the other node know the certificate? | Nothing to set up | In the address / an extra field / in the token | In the address, after `#`: one thing to copy, no new field in forms, import, storage or API, and that part never leaves the connecting node | Solution Designer | Decided; proven, EV-3 |

## Traceability

REQ-001: AC-001, 002, 003. REQ-002: AC-001, 002, 003. REQ-003: AC-004. REQ-004: AC-002. REQ-005: AC-003, docs check. REQ-006: AC-002, 003, 005, 006. REQ-007: AC-007.

## Architecture Phase Input

None beyond the design spec.

## Readiness Check

- Content ready for approval: `Yes`. Remaining blockers: none.
