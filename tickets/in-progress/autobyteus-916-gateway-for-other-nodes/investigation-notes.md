# Investigation Notes

## Investigation Meta

- Package identifier: autobyteus-916-gateway-for-other-nodes
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-916-gateway-for-other-nodes`, `codex/autobyteus-916-gateway-for-other-nodes`
- Base: origin/personal @ 08e2a74b86; finalization target: origin/personal
- Current solution revision ID: SR-003
- Authorities read (2026-12-22): `requirements-engineering.md`, `ticket-scope.md`, `/DESIGN.md`, `node_access_model.md` (sections 1 to 3 and part of 4), `mcp_gateway.md`
- Investigation status: done for requirements and architecture

## Initial Request

Ryan, 2026-12-22: "Can I make this mcp gateway be accessible from it? Currently the URL is localhost as you can see. We have multiple nodes and I want the other nodes to be able to use this mcp as well. How can we make it work?"

Clarification, Ryan, 2026-12-22: the other node is his Linux node in the local network (192.168.…), not a Docker node. The page should have something like "enable share" that then gives the local-network address, as the Key Vault server does. (He dictated; "NINUX"/"DOCTRON" read as Linux/Docker.)

Third message, Ryan, 2026-12-22, with a screenshot of the page: "I mean the UI should show both local address and the LAN address. I mean if it's already available, why not show it there? Because without showing it, the user doesn't know that they can use it."

## Code Facts (read)

| Path | Fact |
| --- | --- |
| `autobyteus-web/components/tools/McpGatewayPanel.vue` `gatewayUrl` | Address = the window's own node address + `/mcp/gateway` |
| `autobyteus-server-ts/src/mcp-gateway/mcp-gateway-access.ts` | Network admission, then the token, for every client |
| `autobyteus-server-ts/src/node-access/services/network-admission.ts` | Admits this computer, Tailscale to this computer's Tailscale address, an allowed local network, a VPN in use, configured networks |
| `autobyteus-server-ts/src/api/security/remote-access-request-host.ts` | Accepts IP addresses, `*.internal`, `*.ts.net` as host names |
| `autobyteus-server-ts/src/key-vault/sharing-addresses.ts`, `VaultSharingTab.vue` | Key Vault sharing already shows addresses by who they are for |
| `autobyteus-web/services/nodeCollaboration/nodeCollaborationApi.ts` | The app already calls operations on its other nodes |
| `McpServerFormModal.vue`, `McpBulkImportView.vue` | Add Server discovers tools on save (default on); Bulk Import saves only, then Discover tools is a separate click |
| `autobyteus-ts/src/tools/registry/tool-registry.ts` `registerTool` | A same-named tool overwrites the earlier one with a warning |
| `node-access-gate.ts`, `node-https/node-https-port.ts` | The node's port answers http and https; Key Vault's two shared reads over the node's own https skip network admission |
| `tickets/done/autobyteus-779-vault-server/requirements-doc.md` | Ryan's decisions for Key Vault: DEC-024 switch "Enable sharing", DEC-027 local network, DEC-028 https also locally, DEC-029 all addresses at once, the switch is the permission |

Ryan's Mac, read only, 2026-12-22: local address 192.168.2.158; its current network is the one in `allowed-local-networks.json`. So by the code his Linux node is admitted now over plain http with the token. Not tested from that machine.

### Architecture facts (read)

| Path | Fact |
| --- | --- |
| `autobyteus-server-ts/src/remote-access/services/node-network-service.ts` `getNodeNetwork` | `GET /rest/remote-access/network` gives `tailscale.address`, `localNetwork.addresses` and `localNetwork.allowed`. In a container: no addresses. WSL NAT: `localNetwork` null. No local network: null |
| `autobyteus-server-ts/src/node-access/services/network-admission.ts` `matches` | Accepts Tailscale clients on this computer's Tailscale address always, the local network only while allowed. `NodeNetwork.vpnAddresses` does not say whether a VPN is accepted |
| `autobyteus-web/types/remoteAccess.ts` `NodeNetwork` | The web's type of that report; read by `phoneAccessStore` and `privateNetworkNodesStore`, each with its own call |
| `autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts` | `portOfBaseUrl` gives the port of a node address. `composeConnectionWays` gives candidates that Phone Setup then probes, among them an unconfirmed Tailscale https name |
| `autobyteus-web/components/settings/nodes/LocalNetworkVisibility.vue` | Link to where a local network is allowed: `/nodes?nodeTab=phoneSetup` |

## Probe Findings

Setup: `evidence/poc.mjs`, output `evidence/poc.out`. Node A: the installed app's server (1.5.20-beta.9; no difference to the base in the gateway, node access, MCP management or tools folders) as a separate process, scratch HOME and data folder, port 39695, with a one-tool test MCP server. Node B: throwaway container from the local `autobyteus-server:beta` image, no volumes of Ryan's, port 38001. Both removed afterwards. No real token or configured MCP server was used.

| ID | Scenario | Observation | Established |
| --- | --- | --- | --- |
| EV-1 | B (Docker) imports A's gateway with the token, discovers, and calls the tool through B's tool path | Works with `host.docker.internal`, this computer's Tailscale address and its local-network address. Fails with `127.0.0.1` (fetch failed). Without the token: 401. The Authorization header was stored as a secret on B | Reproduced |
| EV-2 | A and B each import the other's gateway; the tool is called on A | No answer within the probe's 20 s limit. A's own tool was overwritten by the same-named one from B, which points back to A (read in the registry code; A's log shows the overwrite) | Reproduced |

- Limit of EV-1: the container runs on the same computer, so its connections count as this computer. It does not prove a second machine. For one, the code admits Tailscale; the local network only while allowed. Not tested.
- The first run gave no usable cross-node result: the container did not take the test credential. `poc.out` is the second run.

## Supplemental Artifact Inventory

| Path | Purpose | Status |
| --- | --- | --- |
| `evidence/poc.mjs`, `evidence/mcp-echo.mjs`, `evidence/poc.out` | Two-node probe and its output | Evidence |
