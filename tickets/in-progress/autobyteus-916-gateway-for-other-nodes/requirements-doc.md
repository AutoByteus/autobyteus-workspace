# Requirements Document

## Document Status

- Status: `Ready for Approval`
- Current solution revision ID: SR-002
- Package identifier: autobyteus-916-gateway-for-other-nodes
- Request / ticket: autobyteus-916 (Project project_a1377344-25db-482a-97cc-ecfdb0fb495a)
- Requested by: `/project_task_manager` (run project_task_manager_7c8dce0c4a8b44f88e776a83809dee03), for Ryan
- Requirements owner: Solution Designer
- Date: 2026-12-22
- Approved by and reference: not yet; the direction is Ryan's (2026-12-22, second message), DEC-003 needs his yes
- Exact approved requirements baseline / solution revision: none yet
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: the MCP Gateway page shows only the address its own window uses (`http://127.0.0.1:29695/mcp/gateway`). From another node that address is the other node itself, so it does not work there, and nothing on the page says what to use instead.
- Affected: Ryan, and the agents on his other nodes. First of all his Linux node on the same local network (192.168.…); also Docker nodes and nodes on other computers.
- Desired outcome: agents on another node use this node's gateway tools, set up from what the app shows, with no address guessed.
- Success: a tool from this node's gateway is called from a node on another computer in the local network, and from a Docker node, set up only from the app.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Owner, MCP Gateway page, wants other nodes to use this gateway | Turns on Enable sharing -> the page shows the addresses for other nodes, the local-network address among them, and the config; pasted on the other node, its agents have the tools | No network: the page says so. Sharing turned off: other computers are refused | New | No current supported behavior | As steps, like Key Vault -> Sharing | Supported Normal Scenario: Ryan, 2026-12-22: "if we enable … share … then it should allow me to then give me this LAN network address", "Vault service will also have that kind of capability" |
| UC-002 | User | Owner sets up Docker on this computer | Takes the Docker address and config from the same page | - | Changed | Only the loopback address is shown; the right address works when typed by hand (EV-1) | As steps | Supported Normal Scenario |
| UC-003 | System | An agent on the other node calls a gateway tool | Runs on this node, result returns | This node off or token changed: the call fails with that reason | Passing through | Works (EV-1) | Same as current | Supported Normal Scenario |
| UC-004 | System | Two nodes each use the other's gateway | Each call ends at the node that owns the tool | - | Changed | A call loops between the nodes and never answers (EV-2) | A gateway offers only tools from its own node's MCP servers, not tools it got from another node's gateway | Supported Explicit Edge Scenario: "multiple nodes" makes two-way use ordinary; NA-12, a token opens the node that issued it |
| UC-005 | User | External MCP client on this computer | As today | As today | Passing through | Works | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Reaching a gateway's tools through a second node's gateway | Unclear | Not asked for; it is the cause of the loop. A node connects to the owning node directly | EV-2 |

## Scope Guardrail (Mandatory)

### Out Of Scope

- Any change to network admission for anything but this gateway (DEC-003); the gateway token rule; published ports.
- Adding the gateway to other nodes with one click (DEC-001).
- A token per client, and choosing which tools a node gets.
- MCP protocol version (autobyteus-226); phone access to the data folder (autobyteus-782); any release.

### Non-Goals

- Two MCP servers that offer a tool with the same name on one node: the later one still wins, as today.

### Preserved Behavior Boundary

UC-003, UC-005; node access rules NA-3, NA-4 and NA-12.

### Prerequisites

None.

### Review Authority

Blocking findings cite an ID in this document. New behavior or policy is a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The MCP Gateway page has the switch Enable sharing, off by default. On, it shows at once every address other nodes can use, each named by who it is for: local network, private network, Docker on this computer | UC-001, UC-002 | Must | The one shown address works only on this computer | EV-1 | Ryan; 779 DEC-024, DEC-029 |
| REQ-002 | The config copied from the page is complete for the chosen address and works when imported on another node | UC-002 | Must | No editing by hand | EV-1 | Task |
| REQ-003 | With sharing on, a computer on the local network reaches this gateway with the token, without allowing the network for anything else. With sharing off, only this computer reaches it, as far as the node can tell (a node in a container cannot) | UC-001 | Must | The switch means what it says | N/A | DEC-003 |
| REQ-004 | A gateway does not offer or run tools its node got from another node's gateway | UC-004 | Must | Ends the endless loop | EV-2 | DEC-002 |
| REQ-005 | Every client still needs the token. Between two AutoByteus nodes the token and tool data travel encrypted, with no certificate to manage. The token is not logged, and is stored encrypted on the other node | all | Must | Task constraint; plain http shows both to others on the network | 779 probe H-1 for the Key Vault connection; for an MCP connection to be proved by a prototype | Task; 779 DEC-028 |
| REQ-006 | The docs say how to set up a Docker node and a node on another computer | UC-001, UC-002 | Must | Task | N/A | Task |

## Acceptance Criteria

| ID | Requirements | Use Cases | Trigger | Expected Outcome | Alternate Or Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002, 005 | UC-002, 003 | Sharing on; a Docker node is set up from the page | A gateway tool call from it succeeds | Without the token: 401 | Test-owned host node and container |
| AC-002 | REQ-001, 002, 003, 005 | UC-001, 003 | Sharing on, local network not allowed for phones; a node on a second machine in the network is set up from the page | The call succeeds, encrypted; other endpoints still refuse that machine | Sharing off: refused | A virtual machine with its own address on the network, both nodes test-owned. EV-1 does not prove it |
| AC-003 | REQ-003 | UC-001, 005 | Sharing is turned off | The next call from another computer is refused; a client on this computer works | - | Same nodes, through the UI |
| AC-004 | REQ-004 | UC-004 | Two nodes use each other's gateway | Each call answers from the owning node | A passed-on tool is not listed | Regression of EV-2 |
| AC-005 | REQ-001 | UC-002 | No other-computer address exists | The page says what is missing | - | Component test |

## Data Continuity And Acceptable Loss

- Persisted data affected: `No` new shape; the other node gets an ordinary MCP server entry.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How is another node set up? | Visible product behavior | A: one click per connected node. B: a switch, addresses and config to paste | **B, as in Key Vault.** Ryan answered the question with this | Ryan | Decided 2026-12-22 |
| DEC-002 | Two nodes using each other | Today such a call never answers | Offer only the node's own MCP servers' tools / leave it | More nodes using gateways makes the loop likely. The token's owner also did not give the tools to the second node's clients | Solution Designer | Decided |
| DEC-003 | Who may reach the gateway with sharing on and off? | It changes who on the network can try the gateway; the Task says to ask Ryan before widening network rules | On: the local network, for the gateway only / only a network already allowed in Phone Setup. Off: this computer only / as today, every admitted network | On: open the gateway only, as Key Vault does (779 DEC-029: the switch is the permission). Off: this computer only, otherwise the switch would say something untrue. Consequence: a client that uses the gateway from another computer today needs the switch on | Ryan | Needs user |

## Traceability

REQ-001: AC-001, 002, 005. REQ-002: AC-001, 002. REQ-003: AC-002, 003. REQ-004: AC-004. REQ-005: AC-001, 002. REQ-006: docs review.

## Architecture Phase Input

- Reuse `key-vault/sharing-addresses.ts` (addresses by reach) rather than a second address owner; gateway addresses are `http`, Key Vault's are `https`.
- To prove by prototype: an MCP connection over the node's own https certificate (`node-https/`), recognised as Key Vault's client does (`shared-vault-https.ts`), and what the copied config must carry for it.
- To verify: the address over the built-in private network.
- The MCP Servers pages keep their look (779 DEC-036).

## Readiness Check

- Content ready for approval: `Yes`. Remaining blocker: DEC-003.
