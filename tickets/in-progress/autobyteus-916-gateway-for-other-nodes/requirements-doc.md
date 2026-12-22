# Requirements Document

## Document Status

- Status: `Ready for Approval`
- Current solution revision ID: SR-001
- Package identifier: autobyteus-916-gateway-for-other-nodes
- Request / ticket: autobyteus-916 (Project project_a1377344-25db-482a-97cc-ecfdb0fb495a)
- Requested by: `/project_task_manager` (run project_task_manager_7c8dce0c4a8b44f88e776a83809dee03), for Ryan
- Requirements owner: Solution Designer
- Date: 2026-12-22
- Approved by and reference: not yet; DEC-001 needs Ryan
- Exact approved requirements baseline / solution revision: none yet
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: the MCP Gateway page shows only the address its own window uses (`http://127.0.0.1:29695/mcp/gateway`). From another node that address is the other node itself, so it does not work there, and nothing on the page says what to use instead.
- Affected: Ryan, and the agents on his other nodes (Docker on the same computer, nodes on other computers).
- Desired outcome: agents on another node use this node's gateway tools, set up from what the app shows, with no address guessed.
- Success: a tool from this node's gateway is called from a Docker node and from a node on another computer, set up only from the app.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Owner, MCP Gateway page, wants a connected node to use this gateway | Finds the node in the list, clicks Add -> that node has this gateway as an MCP server and its tools | Node cannot reach this one; node not connected; token refused: said on that node's row | New (depends on DEC-001) | No current supported behavior | As steps | Supported Normal Scenario: Ryan's request |
| UC-002 | User | Owner sets up a node or MCP client by hand | Takes the address for where the client runs and the config from the page -> pastes it there -> works | No address for other computers: the page says why | Changed | Only the loopback address is shown; the right address and token work when typed by hand (EV-1) | The page shows each address with who it is for, and the config uses the chosen one | Supported Normal Scenario |
| UC-003 | System | An agent on the other node calls a gateway tool | Runs on this node, result returns | This node off or token changed: the call fails with that reason | Passing through | Works (EV-1) | Same as current | Supported Normal Scenario |
| UC-004 | System | Two nodes each use the other's gateway | Each call ends at the node that owns the tool | - | Changed | A call loops between the nodes and never answers (EV-2) | A gateway offers only tools from its own node's MCP servers, not tools it got from another node's gateway | Supported Explicit Edge Scenario: "multiple nodes" makes two-way use ordinary; NA-12, a token opens the node that issued it |
| UC-005 | User | External MCP client on this computer | As today | As today | Passing through | Works | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Reaching a gateway's tools through a second node's gateway | Unclear | Not asked for; it is the cause of the loop. A node connects to the owning node directly | EV-2 |

## Scope Guardrail (Mandatory)

### Out Of Scope

- Any change to network admission, the gateway token rule or published ports.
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
| REQ-001 | The page lists the addresses other nodes can use, each named by where the client runs: Docker on this computer, local network (only while allowed), private network | UC-002 | Must | The one shown address works only on this computer | EV-1 | Task |
| REQ-002 | The config copied from the page is complete for the chosen address and works when imported on another node | UC-002 | Must | No editing by hand | EV-1 | Task |
| REQ-003 | The owner adds this gateway to a connected node, and removes it, from the page in one click; the address stored is one the other node has reached | UC-001 | Must if DEC-001 = A | Several nodes, no copying | N/A: the app already calls its other nodes with the owner credential (`nodeCollaborationApi.ts`) | DEC-001 |
| REQ-004 | A gateway does not offer or run tools its node got from another node's gateway | UC-004 | Must | Ends the endless loop | EV-2 | DEC-002 |
| REQ-005 | Every client still needs the token and an admitted network; the token is not logged, and is stored encrypted on the other node | all | Must | Task constraint | EV-1: import stores it as a secret | Task |
| REQ-006 | The docs say how to set up a Docker node and a node on another computer | UC-001, UC-002 | Must | Task | N/A | Task |

## Acceptance Criteria

| ID | Requirements | Use Cases | Trigger | Expected Outcome | Alternate Or Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002, 005 | UC-002, 003 | A Docker node is set up from the page's Docker config | A gateway tool call from it succeeds | Without the token: 401 | Test-owned host node and container |
| AC-002 | REQ-001, 002, 005 | UC-002, 003 | A node on a second machine is set up from the page's private-network config | The call succeeds | From a network that is not allowed: 403 | Second machine or a faithful equivalent with its own network address; safe way to be fixed before design approval. EV-1 does not prove it |
| AC-003 | REQ-003 | UC-001 | Add on a connected Docker node | Its tools appear there and a call succeeds, with nothing typed | Unreachable: the row says so and nothing is saved there | Same nodes, through the UI |
| AC-004 | REQ-004 | UC-004 | Two nodes use each other's gateway | Each call answers from the owning node | A passed-on tool is not listed | Regression of EV-2 |
| AC-005 | REQ-001 | UC-002 | No other-computer address exists | The page says what is missing | - | Component test |

## Data Continuity And Acceptable Loss

- Persisted data affected: `No` new shape; the other node gets an ordinary MCP server entry.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | How is another node set up? | Visible product behavior the Task leaves to Ryan; it also decides how easily a node gets this computer's tools | A: one click per connected node, plus the addresses for anything else. B: addresses and config only, pasted on each node | With several nodes, B repeats open, paste, import and discover on each. A is one click and picks the address itself. A is more to build. Recommend A | Ryan | Needs user |
| DEC-002 | Two nodes using each other | Today such a call never answers | Offer only the node's own MCP servers' tools / leave it | More nodes using gateways makes the loop likely. The token's owner also did not give the tools to the second node's clients | Solution Designer | Decided |

## Traceability

REQ-001: AC-001, 002, 005. REQ-002: AC-001, 002. REQ-003: AC-003. REQ-004: AC-004. REQ-005: AC-001, 002. REQ-006: docs review.

## Architecture Phase Input

- Reuse `key-vault/sharing-addresses.ts` (addresses by reach) rather than a second address owner; gateway addresses are `http`, Key Vault's are `https`.
- To verify: which address a node reached only over the built-in private network can use for the gateway; what Regenerate does to nodes that were added.

## Readiness Check

- Content ready for approval: `Yes`. Remaining blocker: DEC-001.
