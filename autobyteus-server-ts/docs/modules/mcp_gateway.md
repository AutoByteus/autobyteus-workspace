# General MCP Gateway

## Scope

The General MCP Gateway exposes the AutoByteus registry's configured MCP-origin
tools to external MCP clients through one stable Streamable HTTP endpoint:

```text
/mcp/gateway
```

Use this endpoint for external MCP clients such as Cursor, Antigravity, Claude
Code, or another Streamable HTTP MCP client that should call tools AutoByteus has
imported from configured MCP servers.

This gateway is intentionally separate from the run-scoped
[Agent Tools MCP Server](./agent_tools_mcp_server.md):

- `/mcp/gateway` is a process-level external gateway for registered
  `ToolOrigin.MCP` tools only.
- `/mcp/agent-tools/:sessionId` is a runtime/session-scoped surface on a
  separate process-local loopback listener. It may expose selected AutoByteus
  internal tools plus selected configured MCP-origin tools for that run.

The gateway does not expose AutoByteus internal/run-dependent tools such as
`send_message_to`, task delegation, media tools, browser tools, or
`publish_artifacts`.

## TS Source

- `src/mcp-gateway`
- the `/mcp/gateway` HTTP routes in `src/api/mcp/mcp-gateway-routes.ts`, registered by `src/compositions/build-studio-server.ts`
- the MCP Gateway panel's owner routes (`/rest/mcp-gateway/*`) in `src/api/rest/mcp-gateway.ts`
- MCP server import and proxy ownership in `src/mcp-server-management` and
  `autobyteus-ts`

## Endpoint And Methods

`/mcp/gateway` uses the MCP Streamable HTTP transport shape:

- `POST` handles JSON-RPC requests, notifications, and client responses.
- `GET` returns a small SSE compatibility response for Streamable HTTP clients.
- `OPTIONS` handles local CORS preflight.
- `DELETE` and other unsupported methods return `405 Method Not Allowed`.

The v1 JSON-RPC method set is intentionally small:

- `initialize`
- notifications such as `notifications/initialized` with `202 Accepted`
- `tools/list`
- `tools/call`
- `resources/list` with an empty resource list
- `resources/templates/list` with an empty template list
- `ping`

Malformed JSON, invalid JSON-RPC envelopes, unsupported MCP protocol versions,
bad content negotiation, bad origins, unauthorized requests, and missing or
non-MCP-origin tools fail before tool execution.

## Access Model

Every gateway request needs network admission and the gateway token ([Node Access
Model](../design/node_access_model.md) NA-3, NA-12); `OPTIONS` preflights need
admission only. The token is:

- the node setting `AUTOBYTEUS_MCP_GATEWAY_TOKEN`, when it is set; or
- a token (`mcpg_…`) the node creates the first time the gateway or its owner
  needs one, kept in `<data>/mcp-gateway/token.json` (file mode 0600)
  (`src/mcp-gateway/mcp-gateway-token-service.ts`).

Every non-`OPTIONS` request must send it:

```http
Authorization: Bearer <gateway token>
```

A missing or wrong token is refused 401 `MCP_GATEWAY_TOKEN_REQUIRED`; a client
from a network the node does not admit, 403 `NODE_NETWORK_REFUSED`. There is no
loopback exception: any program on this computer needs the token too.

The node's owner reads the token with `GET /rest/mcp-gateway/token` and replaces
a node-created token with `POST /rest/mcp-gateway/token/regenerate` (a token from
the environment is changed there, `MCP_GATEWAY_TOKEN_FROM_ENVIRONMENT`). Both are
owner actions.

CORS origin handling is the tool endpoints' rule: no `Origin`, or one listed in
`AUTOBYTEUS_ALLOWED_ORIGINS`.

## Addresses For Other Nodes

Another AutoByteus node reaches the gateway over the node's own TLS, on the same
port. Its address names the node's certificate:

```text
https://192.168.2.158:29695/mcp/gateway#cert-sha256=<43 characters>
```

The part after `#` is the SHA-256 fingerprint of the certificate, base64url. It is
not a secret, and HTTP never sends it. A node whose MCP server entry has such a
`url` connects only when that certificate answers; to another one it sends
nothing, the token included. Network admission and the token rule are the same as
over http.

`GET /rest/mcp-gateway/addresses?address=<the asking window's node address>`, an
owner route, answers `{ addresses: [{ reach, url }], localNetworkRefused }`
(`src/mcp-gateway/mcp-gateway-addresses.ts`). It lists only addresses the gateway
accepts:

| `reach` | Listed when |
| --- | --- |
| `docker-same-computer` | The node runs on macOS and the window's address is this computer. On Linux a container arrives from Docker's own network, which is refused; with the Windows app it is not tested |
| `local-network` | The server listens on that address and the node accepts its network: allowed in Phone Setup, or overlapped by a network in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`. With only a part of the network listed, the address is shown and computers outside that part are refused |
| `private-network` | The node's computer is on Tailscale and the server listens on that address. For a node in a container: the window is at its Tailscale address or `.ts.net` name, over http |

`localNetworkRefused` is true when the node listens on local-network addresses and
accepts none of their networks; the panel then says so and links to Phone Setup.
The list asks network admission, which knows both ways a network is accepted
(`NetworkAdmission.acceptsNetworkOf`, a question only). VPN addresses
are not listed. A node in a container lists only what its window's address shows,
because only that address has the published port. The node makes its certificate
when it first has an address to list (Node Access Model NA-10).

## Use It From Another Node

1. On the node that has the tools, open **MCP Servers → MCP Gateway**, pick the
   address for where the other node runs, and **Copy JSON**.
2. On the other node, open **MCP Servers → Bulk Import**, paste, replace
   `<the gateway token>` with the first node's gateway token, and import. Then
   **Sync Tools** on the new server.
3. Both nodes need a version with this feature. An older node cannot use the
   https address: it refuses the node's own certificate.
4. If the panel says the local network is not accepted, allow it in Phone Setup,
   or list it in `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` on that node and restart it.
5. A Docker node on the same Linux computer is not listed. On the node that has
   the tools, set `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` to Docker's network (CIDR,
   for example `172.17.0.0/16`) and restart that node, which reads the setting at
   its start. Then use the local-network address, listed while the node accepts
   its local network (step 4).

**Use the gateway in one direction between two nodes.** If two nodes each add the
other's gateway, a tool call is passed back and forth between them and never
reaches the tool; it can leave thousands of connections open until the nodes are
restarted, and one node's tool can take the place of the other's tool of the same
name.

An https address is for AutoByteus nodes: other programs refuse the node's own
certificate. On another computer such a program can use
`http://<address>:<port>/mcp/gateway`, which over a local network is not
encrypted. A node whose certificate changed (its data folder was deleted) needs
its address copied again.

## Tool Scope And Execution

`tools/list` reads the current shared tool registry and returns only definitions
whose `origin` is `ToolOrigin.MCP`. Results are sorted by registered tool name
and use each tool's current registered argument schema as the MCP input schema.

`tools/call` re-checks the current registry definition for the requested name
before execution. Calls fail closed when the tool is missing, has changed away
from `ToolOrigin.MCP`, or otherwise cannot be created as the current MCP-origin
tool.

Allowed tool calls execute through the existing registry-created MCP tool path:

```text
McpToolRegistrar -> GenericMcpTool / McpServerProxy -> external MCP server
```

This keeps remote tool-name mapping, transport ownership, connection reuse, and
cleanup with MCP Server Management and `autobyteus-ts`. The gateway supplies the
execution scope id `mcp-gateway/default`; it does not create or require an
`AgentRun` session.

The first gateway version exposes all currently registered MCP-origin tools to a
client that passes the access gate. It does not implement per-client profiles,
per-user subsets or persisted gateway sessions.

## Client Configuration Example

For a client on the node's own computer (for another node, see
[Use It From Another Node](#use-it-from-another-node)):

```json
{
  "mcpServers": {
    "autobyteus": {
      "type": "streamable-http",
      "url": "http://localhost:8000/mcp/gateway",
      "headers": {
        "Authorization": "Bearer <gateway token>"
      }
    }
  }
}
```

## Frontend Visibility

The web **MCP Servers** area includes an **MCP Gateway** panel under the MCP
management tabs. The panel displays:

- the `/mcp/gateway` endpoint at the window's node address, then the https
  addresses for other nodes (above), each with its own Copy, one of them picked;
- a Streamable HTTP client config snippet for the picked address; and
- the gateway token, hidden until shown, with Copy and Regenerate (the owner
  routes above).

It does not list the exposed tools.

## Current Out Of Scope

- exposing AutoByteus internal/run-scoped tools through `/mcp/gateway`;
- replacing `/mcp/agent-tools/:sessionId` for Claude SDK or Codex runtime
  materialization;
- gateway profiles, per-client tool subsets or user/principal models;
- persisted gateway sessions or durable bearer-token materialization files; and
- automated launch validation for external desktop clients such as Cursor,
  Antigravity, or Claude Code.
