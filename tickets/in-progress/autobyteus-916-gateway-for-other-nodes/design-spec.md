# Design Spec

## Solution And Approval Basis

- Current solution revision ID: SR-003
- Approved requirements: SR-003, by the Solution Designer within Ryan's direction (third message, 2026-12-22)
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` in this folder
- Authorities read (2026-12-22): `references/design-principles.md`, `/DESIGN.md`
- Conflicts with project principles: none

## Current-State Read

`McpGatewayPanel.vue` builds one address from the window's node address, shows it, and puts it in the example config. The node already reports its network addresses, and whether it accepts the local network, at `GET /rest/remote-access/network` (an owner action, like the token route the panel already calls). The panel does not read it.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`. One panel, one new pure function, texts in two languages, two docs
- Architectural risk: `Low`. Web only; reads an existing endpoint; no change to access, server code, stored data or any contract
- Escalation trigger: any need to change server code, network admission or the token rule

## Architecture Investigation Evidence

Investigation notes: Code Facts, Architecture facts, EV-1.

## Intended Change

The Endpoint card lists the addresses that work, each with who it is for and its own Copy. The picked one goes into the example config.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-004; the MCP Gateway panel, its texts, its docs
- Derived consumers: `N/A`
- Left alone: the server; the token card; Phone Setup and `phoneConnectionWays.ts`; the MCP Servers list and import views; Key Vault's address list
- Follow-ups: FU-001, FU-002

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001, UC-002 | Changed | Panel -> window's node address -> one row, config | Panel opens -> network report -> `mcpGatewayAddresses` -> rows -> pick -> config -> copy | DS-001 |
| UC-003 | Passing through | Other node -> `/mcp/gateway` -> admission -> token -> tool | Same | - |
| UC-004 | Passing through | As UC-001 today | First row, picked at first; shown without waiting for the report | DS-001 |

## Relevant Supplemental Task Artifacts

`evidence/poc.mjs`, `evidence/poc.out` (EV-1): the addresses work by hand. Evidence only.

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`
- Current design issue found: `No`
- Structural triggers: repeated logic, ruled out. Reading the port of a node address is reused (`portOfBaseUrl`). `composeConnectionWays` is not reused: it returns candidates that Phone Setup must probe, including an unconfirmed Tailscale https name, while this list holds only addresses the node accepts
- Deliberate deviations: none
- Root cause classification: `No Design Issue Found`
- Refactor needed now: `No`. The panel (about 220 lines) stays the owner of its card; the address rule is a pure function beside it

## Data Contract

`Not Affected`: no stored or exchanged shape changes. The panel reads the existing `NodeNetwork` (`types/remoteAccess.ts`).

In the web only:

```ts
/** Who an MCP gateway address is for. */
export type McpGatewayAudience = 'this_computer' | 'local_network' | 'tailscale';
export type McpGatewayAddress = { audience: McpGatewayAudience; url: string };
export const mcpGatewayAddresses = (nodeBaseUrl: string, network: NodeNetwork | null): McpGatewayAddress[]
```

Example, local network allowed:

```text
this_computer   http://127.0.0.1:29695/mcp/gateway
local_network   http://192.168.2.158:29695/mcp/gateway
tailscale       http://100.127.30.107:29695/mcp/gateway
```

## Persisted Data / State Transition Decision

`Not Affected`.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, 002, 004 | - | Panel opens | Address or config on the clipboard | `McpGatewayPanel.vue` | The whole change |

`McpGatewayPanel (mounted) -> apiService.get('/remote-access/network') -> mcpGatewayAddresses(nodeBaseUrl, network) -> rows -> picked address -> configSnippet -> clipboard`

## Rules For `mcpGatewayAddresses`

1. The window's address is `this_computer` ("For this computer"). True for a remote node's window too: it is the address this computer uses.
2. Add each `localNetwork.addresses` entry when `localNetwork.allowed`, then `tailscale.address`, as `http://<address>:<port>/mcp/gateway` with `portOfBaseUrl(nodeBaseUrl)`.
3. Add nothing when `network` is null or `nodeBaseUrl` is https: the node's own port is then unknown.
4. The same URL appears once. The network label wins, because it also holds for this computer. Order: this computer, local network, Tailscale.

A node in a container reports no addresses and WSL NAT reports no local network, so both keep today's single row with no special case.

## Ownership Map

```text
McpGatewayPanel.vue (existing, modified)
- Decides: which address is picked (at first the window's own); when to show the "not allowed" line
- Holds: the network report (null until read, and after a failed read)
- Does not own: which addresses are accepted (the node), how the list is built (mcpGatewayAddresses)

utils/mcp/mcpGatewayAddresses.ts (planned)
- Decides: the rows, from the window's address and the node's report. Pure
- Used by: McpGatewayPanel, DS-001
```

Overlap check, one pass: "is the local network allowed" is owned by the node and only read here; "port of a node address" is owned by `portOfBaseUrl`. Nothing else overlaps.

## Dependency Rules

| From | To | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `McpGatewayPanel.vue` | `utils/mcp/mcpGatewayAddresses.ts`, `services/api`, `types/remoteAccess.ts` | DS-001 | Allowed |
| `utils/mcp/mcpGatewayAddresses.ts` | `portOfBaseUrl` in `utils/phoneAccess/phoneConnectionWays.ts`, `types/remoteAccess.ts` | DS-001 | Allowed |
| `McpGatewayPanel.vue` | `phoneAccessStore`, `privateNetworkNodesStore` | - | Forbidden: they load and probe much more than this list needs |

## Target Subsystem / Folder / File Mapping

Under `autobyteus-web/` unless named otherwise.

| Path | Change | Responsibility |
| --- | --- | --- |
| `utils/mcp/mcpGatewayAddresses.ts` | Add | The rules above |
| `utils/mcp/__tests__/mcpGatewayAddresses.spec.ts` | Add | Each rule, a container, WSL NAT, an https window, a remote node's window |
| `components/tools/McpGatewayPanel.vue` | Modify | Rows, pick, config, the "not allowed" line |
| `components/tools/__tests__/mcp-and-tool-lists/McpGatewayPanel.spec.ts` | Modify | AC-001, AC-004, a failed report. Its API mock must answer by path |
| `localization/messages/{en,zh-CN}/tools.generated.ts` | Modify | Texts below |
| `docs/tools_and_mcp.md`, McpGatewayPanel | Modify | The addresses and where they come from |
| `autobyteus-server-ts/docs/modules/mcp_gateway.md` | Modify | New short section "Use it from another node"; Frontend Visibility |
| `types/remoteAccess.ts`, `utils/phoneAccess/phoneConnectionWays.ts`, server code | Keep | - |

## The Page

The Endpoint card keeps its frame, colors and place. Inside, one row per address:

```text
Endpoint
(o) For this computer                                        [Copy]
    http://127.0.0.1:29695/mcp/gateway
( ) For your local network                                   [Copy]
    http://192.168.2.158:29695/mcp/gateway
( ) For your Tailscale network                               [Copy]
    http://100.127.30.107:29695/mcp/gateway
```

- Native radio buttons in a `fieldset` whose `legend` is "Endpoint". With one row there is no radio button, and the card looks as today plus its label.
- The example config uses the picked address. The token placeholder stays.
- "Copied" shows only on the button that was pressed.
- The window's row shows at once; the others appear when the report arrives. No spinner. A failed report adds nothing and shows no error.
- Local network present (`addresses` not empty) but not allowed: one line under the rows, with the link to `/nodes?nodeTab=phoneSetup`.

| Key (`tools.components.tools.McpGatewayPanel.`) | English | Chinese |
| --- | --- | --- |
| `address_this_computer` | For this computer | 用于本机 |
| `address_local_network` | For your local network | 用于本地网络 |
| `address_tailscale` | For your Tailscale network | 用于 Tailscale 网络 |
| `local_network_not_allowed` | This node doesn't accept your local network yet. | 此节点尚未允许本地网络访问。 |
| `allow_in_phone_setup` | Allow it in Phone Setup | 在手机设置中允许 |
| `configure_external_clients` (changed) | Pick the address for where the client runs, then copy it or the JSON below. The tools come from your configured MCP servers. | 按客户端所在位置选择地址，然后复制该地址或下面的 JSON。工具来自已配置的 MCP 服务器。 |

The Chinese name of Phone Setup must match the one on the Nodes page.

## Docs: "Use it from another node"

1. On the node that has the tools: MCP Servers -> MCP Gateway, pick the local-network address, Copy JSON.
2. On the other node: MCP Servers -> Bulk Import, paste, replace the placeholder with the gateway token, import, then Discover tools.
3. If the page says the local network is not accepted: allow it in Phone Setup.
4. Docker on the same computer: the same address works. With no local network, use `http://host.docker.internal:<port>/mcp/gateway` (Docker Desktop).
5. Over the local network the connection is not encrypted; on a network you don't trust, use the Tailscale address.

## Legacy Removal Policy, Removal Plan And Compatibility

The single-address markup and `gatewayUrl` as the only source of the config are replaced in place. No compatibility path: `None`.

## Change Sequence

The function and its test, then the panel and its test, the texts, the docs.

## Key Tradeoffs

- Radio buttons add one control per row. Without them the config would need editing by hand for the very case this ticket serves.
- The report says what the node accepts, not whether a firewall lets the other computer through.

## Risks

- AC-002 needs a second machine with its own address in the network. A test-owned virtual machine with a bridged network card gives that; one behind NAT does not. Not Ryan's Linux node.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 allowed / not allowed / no network | Pass | - |
| UC-001 in a remote node's window | Fixed | Its address equals its local-network address; rule 4 shows it once |
| UC-001 behind https | Fixed | The port would be 443; rule 3 |
| UC-002; a Docker node's own window | Pass | No addresses reported, one row as today |
| UC-003 | Pass | Untouched |
| UC-004 with a failed report | Pass | The first row does not depend on it |
| Overlap, dependencies, inventory | Pass | - |

## Guidance For Implementation

- Reproduction to start from: `None` (a missing display, not a fault)
- The picked address when the user picked none is the window's own URL. Rule 4 keeps that URL in the list, under whichever label.
- Never print or commit a real gateway token. Use isolated data and test nodes, never Ryan's running nodes.
