# Tools and MCP Module - Frontend

This document describes the design and implementation of the **Tools and MCP** module in the autobyteus-web frontend, which provides tool browsing, MCP server management, and tool discovery capabilities.

## Overview

The Tools and MCP module enables users to:

- Browse local tools with category grouping and search
- Add and configure MCP (Model Context Protocol) servers
- Discover and register tools from MCP servers
- Assign discovered MCP-origin tool names to agents through the normal tool
  selection flow; native AutoByteus, Codex App Server, and Claude Agent SDK
  runtimes consume the same registered names, with Codex/Claude receiving them
  through the server-hosted `autobyteus_agent_tools` runtime MCP bridge
- View the stable general `/mcp/gateway` Streamable HTTP endpoint for external
  MCP clients, the https addresses other AutoByteus nodes can use, the client
  config and the gateway token
- Preview MCP server connections before saving
- Bulk import MCP server configurations from JSON
- View tool parameters and schemas
- Reload tool schemas after changes

The tools an extension brings are not in this catalog and are not picked as tool
names: an agent gets them when the extension is ticked on it
([Agent Management](./agent_management.md#extensions)).

## Module Structure

```
autobyteus-web/
├── pages/
│   └── tools.vue                       # Main tools page with view routing
├── components/tools/
│   ├── ToolsFilter.vue                 # Search and category filter
│   ├── ToolList.vue                    # Tool listing by category
│   ├── ToolCard.vue                    # Individual tool display
│   ├── ToolDetailsModal.vue            # Tool schema modal
│   ├── toolParameterDisplayRows.ts     # Flat + nested parameter display rows
│   ├── ToolsConfirmationModal.vue      # Delete confirmation dialog
│   ├── McpManagementTabs.vue           # MCP Servers / MCP Gateway tab switcher
│   ├── McpGatewayPanel.vue             # General MCP gateway endpoint and client config
│   ├── McpServerList.vue               # MCP servers listing
│   ├── McpSecretMoveBanner.vue         # "Review and move to vault" banner and dialog
│   ├── McpServerCard.vue               # Individual server display ("needs secret")
│   ├── McpServerFormModal.vue          # Add/edit MCP server form
│   ├── McpConfigRows.vue               # Env and header rows with lock toggles (shared)
│   └── McpBulkImportView.vue           # JSON bulk import view
├── stores/
│   └── toolManagementStore.ts          # Tools and MCP state management
├── utils/mcp/
│   └── mcpConfigRows.ts                # Row model: rule matching, keep markers, inputs
└── graphql/
    ├── queries/toolQueries.ts          # Tool fetch queries
    ├── queries/mcpServerQueries.ts     # MCP server queries
    ├── mutations/toolMutations.ts      # Tool schema reload
    └── mutations/mcpServerMutations.ts # MCP server CRUD
```

## Architecture

```mermaid
flowchart TD
    subgraph "Page Layer"
        ToolsPage[tools.vue]
    end

    subgraph "View Components"
        LocalTools[Local Tools View]
        McpTabs[MCP Management Tabs]
        McpServers[MCP Servers View]
        McpGateway[MCP Gateway Panel]
        McpForm[MCP Server Form]
        McpBulk[Bulk Import View]
        McpTools[Server Tools View]
    end

    subgraph "State Management"
        Store[toolManagementStore.ts]
    end

    subgraph "Backend"
        GraphQL[GraphQL API]
        MCPServers[MCP Servers]
        NodeRest[Node REST routes]
    end

    ToolsPage --> LocalTools
    ToolsPage --> McpTabs
    McpTabs --> McpServers
    McpTabs --> McpGateway
    ToolsPage --> McpForm
    ToolsPage --> McpBulk
    ToolsPage --> McpTools

    LocalTools --> Store
    McpServers --> Store
    McpGateway --> NodeRest
    McpForm --> Store

    Store --> GraphQL
    GraphQL --> MCPServers
```

## View Modes

The module uses a state-driven view system with the following views:

| View              | Component                                         | Description                                                       |
| ----------------- | ------------------------------------------------- | ----------------------------------------------------------------- |
| `local-tools`     | ToolList                                          | Browse local tools by category                                    |
| `mcp-servers`     | McpManagementTabs + McpServerList / McpGatewayPanel | List configured MCP servers or show the general MCP Gateway panel |
| `mcp-form`        | McpServerFormModal                                | Add/edit MCP server config                                        |
| `mcp-bulk-import` | McpBulkImportView                                 | Import servers from JSON                                          |
| `mcp-tools-{id}`  | ToolList                                          | View tools for specific MCP server                                |

## Data Models

### Tool

```typescript
interface Tool {
  name: string;
  description: string;
  origin: "LOCAL" | "MCP";
  category: string;
  argumentSchema: {
    parameters: ToolParameter[];
  } | null;
}

interface ToolParameter {
  name: string;
  paramType: string;
  description: string;
  required: boolean;
  defaultValue: string | null;
  enumValues: string[] | null;
  jsonSchema: Record<string, unknown> | null;
}
```

`jsonSchema` contains the JSON Schema property for that specific parameter as
projected by the backend GraphQL tool-definition boundary. Object parameters can
therefore carry nested `properties` and `required` metadata without flattening
the invocation contract. For example, `generate_speech.generation_config` stays
one top-level argument, while the modal can render nested rows such as
`generation_config.voice`, `generation_config.format`, and
`generation_config.instructions` beneath it.

### MCP Server

MCP servers support two transport types:

```typescript
interface McpServer {
  __typename: "StdioMcpServerConfig" | "StreamableHttpMcpServerConfig";
  serverId: string;
  transportType: "STDIO" | "STREAMABLE_HTTP";
  enabled: boolean;
  toolNamePrefix: string;

  // STDIO-specific
  command?: string;
  args?: string[];
  env?: McpConfigEntry[];
  cwd?: string;

  // HTTP-specific
  url?: string;
  tokenState?: McpSecretState | null; // null = no token; the value is never returned
  headers?: McpConfigEntry[];
}

// `value` only for a plain value of a field that is not always secret.
interface McpConfigEntry { name: string; value: string | null; state: McpSecretState }
type McpSecretState = "PLAIN" | "CONFIGURED" | "MISSING" | "VAULT_UNAVAILABLE";
```

Secret values (MCP secrets) live in the server's vault, and `mcps.json` holds a
secret reference in their place. The web never receives a secret's value. See
[MCP Server Management § Secret Values](../../autobyteus-server-ts/docs/modules/mcp_server_management.md#secret-values).

Discovered MCP tools are registered in the backend tool registry as MCP-origin
tools. When an agent definition selects those registered tool names, the native
AutoByteus runtime executes them through the configured MCP proxy path. Codex
App Server and Claude Agent SDK do not receive raw provider-specific copies of
the MCP server config; they see the selected registered tool names through the
run-scoped `autobyteus_agent_tools` MCP descriptor. External MCP clients
that are not tied to an AutoByteus AgentRun can instead use the backend's stable `/mcp/gateway`
Streamable HTTP endpoint. That gateway exposes only currently registered
MCP-origin tools, and every client sends the gateway token.

## State Management (toolManagementStore.ts)

```typescript
interface ToolManagementState {
  localTools: Tool[];
  localToolsByCategory: ToolCategoryGroup[];
  mcpServers: McpServer[];
  toolsByServerId: Record<string, Tool[]>;
  mcpGatewayTools: Tool[];
  loading: boolean;
  error: any;
  previewResult: PreviewResult | null;
  secretSuggestionRule: McpSecretSuggestionRule | null; // read from the server, never defined here
  secretMoveCandidates: McpSecretMoveCandidate[];
}
```

**Key Actions:**

| Action                                        | Description                          |
| --------------------------------------------- | ------------------------------------ |
| `fetchLocalToolsGroupedByCategory()`          | Load local tools grouped by category |
| `fetchMcpServers()`                           | Load all configured MCP servers      |
| `fetchToolsForServer(serverId)`               | Load tools registered for a server   |
| `fetchMcpGatewayTools()`                       | Load registered MCP-origin tools with `tools(origin: MCP)`; no view shows them |
| `previewMcpServer(input)`                     | Test connection and preview tools    |
| `configureMcpServer(input)`                   | Save MCP server configuration        |
| `deleteMcpServer(serverId)`                   | Remove MCP server                    |
| `discoverAndRegisterMcpServerTools(serverId)` | Sync tools from server               |
| `importMcpServerConfigs(json)`                | Bulk import from JSON string         |
| `fetchMcpSecretSuggestionRule()`              | Read the server's secret suggestion rule once |
| `fetchMcpSecretMoveCandidates()`              | Plain values that look like secrets (refreshed with the server list) |
| `moveMcpSecretsToVault(selection)`            | Move selected plain values to the vault, then refresh |
| `reloadToolSchema(toolName)`                  | Refresh tool schema from backend     |

## Core Components

### McpManagementTabs.vue

Provides the internal tab switcher used inside the MCP Servers area:

- **MCP Servers** keeps the existing server list, add/edit/delete, bulk import,
  discovery, and per-server tools flows.
- **MCP Gateway** shows the general gateway endpoint and copy-ready client
  configuration without adding a second sidebar entry or duplicating the MCP
  Servers tool browser.

### McpGatewayPanel.vue

Shows external-client guidance for the backend general MCP gateway:

- the Endpoint card: the window's own `${serverBaseUrl}/mcp/gateway` first, then
  the https addresses for other AutoByteus nodes (Docker on the same computer,
  the local network, the private network) from
  `GET /rest/mcp-gateway/addresses?address=<window node address>`. Native radio
  buttons pick one; each row has its own Copy; a failed request leaves the own
  address. The panel shows and copies an address as the node gave it, cutting the
  `#cert-sha256=` part for the eye only. A local network the node does not accept
  is said in one line with a link to Phone Setup
- example Streamable HTTP client JSON config for the picked address
- the node's gateway token, hidden until shown, with Copy and Regenerate
  (`GET /rest/mcp-gateway/token`, `POST /rest/mcp-gateway/token/regenerate`,
  owner routes); a token set by `AUTOBYTEUS_MCP_GATEWAY_TOKEN` cannot be
  regenerated here
- copy feedback on the pressed Copy button only

Gateway access control is backend-owned: every client sends `Authorization:
Bearer <token>` and must come from a network the node admits (node access model
NA-12); there is no loopback exception.

### ToolList.vue

Displays tools grouped by category:

- Category headers with tool count
- Grid layout of ToolCard components
- Search filtering by name/description
- Optional back button for nested views

### ToolDetailsModal.vue

Displays each tool's parameter schema. The modal starts from
`argumentSchema.parameters` and uses `toolParameterDisplayRows.ts` to derive a
bounded display list:

- top-level parameters remain top-level rows
- object-parameter `jsonSchema.properties` are rendered as indented child rows
  with their full dotted path shown for contract clarity
- nested rows reuse JSON Schema metadata where available, including type,
  `required`, description, default, and enum values
- nested object properties are shown under their owning object parameter and are
  not promoted to top-level invocation arguments

When Reload Schema succeeds, the modal emits the returned tool to
`ToolsManagementWorkspace.vue`. The workspace owns the selected tool reference
and replaces it with the returned tool when the name matches, so an already-open
modal rerenders from the fresh schema without requiring close/reopen.

### McpServerFormModal.vue

Full-featured MCP server configuration:

**Features:**

- Form tab: Visual configuration fields
- JSON tab: Raw standard `mcpServers` JSON input for advanced users
- Transport type toggle (STDIO / HTTP)
- STDIO config: command, args, env vars, working directory
- HTTP config: URL, token (with a hint that it is sent as a Bearer token) and
  header rows
- Secret values (`McpConfigRows.vue`, shared by env and header rows): each row
  has a lock toggle. A locked row's value is stored in the vault. The server's
  secret suggestion rule pre-locks a new row as the user types (until the user
  sets the lock by hand); the token and an `Authorization` header are always
  locked. A stored secret is never shown: its row starts empty, reads "Stored in
  the vault", keeps the stored value when left empty and replaces it when a new
  value is typed. The row says "Needs secret" when the entry is missing or the
  vault is unavailable. A saved plain value the user has not changed offers
  "Move to vault" in place of its lock toggle: only the move (with its backup)
  turns a stored plain value into a vault entry. Changing the value brings the
  lock back, and saving it locked stores the new value as a secret. A candidate
  the rule matches also reads "Looks like a secret.", and an always-secret field
  stored plain reads "Stored as plain text … Move to vault". A stored token can
  be kept, replaced or removed. When the user unlocks a row the rule pre-locked
  and saves, that value counts as reviewed for the banner.
  The env hint states that a stdio server still receives its secrets in its
  environment.
- Server preview before saving
- Tool discovery after save

**Workflow:**

1. User chooses either **Form View** or **JSON View** as the active input surface
2. In **Form View**, "Preview" and "Save Configuration" build the server payload from form fields
3. In **JSON View**, "Preview" and "Save Configuration" parse the current textarea value at click time
4. Preview shows discovered tools or a recoverable validation error
5. User clicks "Save Configuration" to persist through the existing GraphQL/backend path
6. Option to discover and register tools after save

The JSON View accepts the standard top-level MCP shape:

```json
{
  "mcpServers": {
    "server-id": {
      "command": "uv",
      "args": ["run", "server.py"]
    }
  }
}
```

For the single-server add/edit modal, JSON View must contain exactly one
`mcpServers` entry. The server ID comes from the JSON map key when adding a new
server; when editing an existing server, the existing server ID remains the
identity, matching the disabled server ID field in Form View. Multiple-server
JSON belongs in **Bulk Import**.

JSON View supports both explicit and inferred transport:

- STDIO: `command` implies `STDIO` when no explicit transport is present
- Streamable HTTP: `url` implies `STREAMABLE_HTTP` when no explicit transport is present
- accepted aliases include `transportType` / `transport_type` and
  `toolNamePrefix` / `tool_name_prefix`

The JSON View shows a stored value it cannot show as a **keep marker**,
`{"stored": "vault"}` or `{"stored": "plain"}`: leaving the marker keeps what is
stored, a string in its place is a new value. A string under an always-secret
field, or under a row locked on the Form tab, is stored as a secret. When the
JSON adds a new value the rule matches, Save switches to the Form View with that
row locked so the user reviews it, and saves on the next click.

**Apply JSON to Form** is only a conversion helper for users who want to switch
from raw JSON into guided editing. It is not required before previewing or
saving from JSON View. Disk persistence remains the existing backend-owned
`mcps.json` format; the frontend still sends the normal `McpServerInput`
payload through the existing store and GraphQL actions.

### McpBulkImportView.vue

Import multiple MCP servers from JSON:

- Accepts an object with a top-level `mcpServers` key, one entry per server id (the shape of the app's own
  `mcps.json`, so that file's content can be pasted to move servers between installs).
- An entry without `transport_type` (or `transportType`) is HTTP when it has a `url` and stdio when it has a
  `command`; this is the same rule the server uses when it loads `mcps.json`.
- Each entry is imported on its own. Entries that fail are listed under the Import button with their server id and
  reason (reasons name fields, never env, header or token values), and the view stays open so they can be fixed.
- The server list refreshes when at least one entry was imported; the view returns to the list only when all entries
  were imported. The toast tells full, partial and no import apart.
- Values the secret rule matches (and the token or an `Authorization` header) are stored in the vault; the result
  lists them ("These values were stored in the vault"), and a full import's toast names them. An entry holding a
  secret reference imports: a server that already holds a reference at that field keeps its own; any other reference
  is listed under "These values were secrets on another node; enter them again here", and the server shows "Needs
  secret" until the user enters them.

### McpSecretMoveBanner.vue

Shown above the server list while plain values that look like secrets have not been reviewed ("N values look like
secrets but are stored as plain text → Keep as they are · Review and move to vault"). The dialog lists each candidate
by server, field and why it matched (no value), the user unticks rows, and "Move to vault" moves the rest.

Reviewed candidates stay out of the banner (MDEC-006): the rows the user unticked and confirmed, everything shown when
the user chose "Keep as they are", and rows the user unlocked in the form after the rule pre-locked them. The one
owner of that state is `utils/mcp/mcpSecretReviewState.ts` (`read`, `markReviewed`). It is a per-device preference
in localStorage under `autobyteus.mcp.secretReview.<entryId>`, keyed by the window's node entry ID (the embedded
node is `embedded-local`), so it survives a change of the node's URL or port. Losing it shows the banner once more. The result names the backup of the previous
`mcps.json` (it holds the plain values; the user can delete it), any values that were skipped, and servers whose
tools could not be registered after the move. Nothing moves without the user.

### McpServerCard.vue

Shows "Needs secret: <fields>" when an env or header entry, or the token, is `MISSING` or `VAULT_UNAVAILABLE`.

## GraphQL API

### Tool Queries

```graphql
# Get tools (optionally filtered by origin/server). `origin: MCP` is the registry
# slice /mcp/gateway exposes.
query GetTools($origin: ToolOriginEnum, $sourceServerId: String) {
  tools(origin: $origin, sourceServerId: $sourceServerId) {
    name, description, origin, category
    argumentSchema {
      parameters {
        name, paramType, description, required, defaultValue, enumValues, jsonSchema
      }
    }
  }
}

# Get local tools grouped by category
query GetToolsGroupedByCategory($origin: ToolOriginEnum!) {
  toolsGroupedByCategory(origin: $origin) {
    categoryName
    tools {
      name, description, origin, category
      argumentSchema {
        parameters {
          name, paramType, description, required, defaultValue, enumValues, jsonSchema
        }
      }
    }
  }
}
```

### MCP Server Queries

```graphql
# Get all configured MCP servers
query GetMcpServers {
  mcpServers {
    ... on StdioMcpServerConfig {
      serverId
      transportType
      enabled
      toolNamePrefix
      command
      args
      env { name value state }
      cwd
    }
    ... on StreamableHttpMcpServerConfig {
      serverId
      transportType
      enabled
      toolNamePrefix
      url
      tokenState
      headers { name value state }
    }
  }
}

# The secret suggestion rule, and the plain values offered for the move
query GetMcpSecretSuggestionRule { mcpSecretSuggestionRule { nameKeywords valuePrefixes alwaysSecretFields } }
query GetMcpSecretMoveCandidates { mcpSecretMoveCandidates { serverId field matchedBy } }

# Preview server tools before saving
query PreviewMcpServerTools($input: McpServerInput!) {
  previewMcpServerTools(input: $input) {
    name
    description
  }
}
```

### MCP Server Mutations

```graphql
# Save MCP server configuration
mutation ConfigureMcpServer($input: McpServerInput!) {
  configureMcpServer(input: $input) {
    savedConfig { serverId, transportType, ... }
  }
}

# Delete MCP server
mutation DeleteMcpServer($serverId: String!) {
  deleteMcpServer(serverId: $serverId) {
    success, message
  }
}

# Sync tools from MCP server
mutation DiscoverAndRegisterMcpServerTools($serverId: String!) {
  discoverAndRegisterMcpServerTools(serverId: $serverId) {
    success, message, discoveredTools { name, description, ... }
  }
}

# Bulk import servers from JSON
mutation ImportMcpServerConfigs($jsonString: String!) {
  importMcpServerConfigs(jsonString: $jsonString) {
    success, message, importedCount, failedCount
  }
}
```

## User Flows

### Add MCP Server (STDIO)

```mermaid
sequenceDiagram
    participant User
    participant Form as McpServerFormModal
    participant Store as toolManagementStore
    participant Backend

    User->>Form: Click "Add MCP Server"
    Form->>User: Show empty form
    User->>Form: Enter serverId, command, args
    User->>Form: Click "Preview"
    Form->>Store: previewMcpServer(config)
    Store->>Backend: PreviewMcpServerTools query
    Backend-->>Store: Tool list or error
    Store-->>Form: Update previewResult
    Form->>User: Show discovered tools

    User->>Form: Click "Save Configuration"
    Form->>Store: configureMcpServer(config)
    Store->>Backend: ConfigureMcpServer mutation
    Backend-->>Store: Saved config

    User->>Form: Click "Sync Tools" (optional)
    Form->>Store: discoverAndRegisterMcpServerTools(serverId)
    Store->>Backend: DiscoverAndRegisterMcpServerTools mutation
    Backend-->>Store: Registered tools
```

### Browse Local Tools

1. User navigates to Tools page
2. `fetchLocalToolsGroupedByCategory()` loads all local tools
3. Tools are displayed grouped by category
4. User can search by name/description
5. User can filter by category dropdown
6. Clicking a tool shows ToolDetailsModal with parameters

### Reload Tool Schema

1. User views a tool in ToolDetailsModal
2. User clicks "Reload Schema" button
3. `reloadToolSchema(toolName)` mutation is called
4. Store collections are immutably updated from the returned tool
5. ToolDetailsModal emits the returned tool to the workspace
6. The workspace replaces its selected tool reference when the name matches
7. Updated schema is displayed in-place, including nested object properties
8. Toast notification confirms success/failure

## MCP Transport Types

### STDIO Transport

For MCP servers that run as local processes:

| Field     | Description                                      |
| --------- | ------------------------------------------------ |
| `command` | Executable path (e.g., `npx`, `python`)          |
| `args`    | Command arguments (e.g., `["-m", "mcp_server"]`) |
| `env`     | Environment variables: rows `{name, secret, value}` (`secret` without a `value` keeps the stored one) |
| `cwd`     | Working directory                                |

### Streamable HTTP Transport

For MCP servers accessed over HTTP:

| Field     | Description                                                              |
| --------- | ------------------------------------------------------------------------ |
| `url`     | Server endpoint URL. An `https` URL ending in `#cert-sha256=<fingerprint>` is another node's gateway address ([use it from another node](../../autobyteus-server-ts/docs/modules/mcp_gateway.md#use-it-from-another-node)) |
| `token`   | Optional token, sent as `Authorization: Bearer <token>`: input `{ value }` replaces it, `{ keep: true }` keeps the stored one, absent means none |
| `headers` | Optional header rows `{name, secret, value}`, sent on every request (e.g. `Authorization: Basic …`) |

The backend sends these credentials on every request to the server
(initialize, tool listing, preview and tool calls). A server with both a
`token` and an `Authorization` header (any letter case) is rejected on save,
preview and import; use one of the two. The Token field's hint points users to
an `Authorization` header row for other schemes. Both are always secret, stored
in the vault. See
[MCP Server Management](../../autobyteus-server-ts/docs/modules/mcp_server_management.md#remote-streamable-http-server-credentials).

## Related Documentation

- **[General MCP Gateway](../../autobyteus-server-ts/docs/modules/mcp_gateway.md)**: Backend `/mcp/gateway` endpoint, token access model, and MCP-origin-only execution boundary.
- **[MCP Server Management](../../autobyteus-server-ts/docs/modules/mcp_server_management.md)**: Backend external MCP server import and registration owner.
- **[Agent Tools MCP Server](../../autobyteus-server-ts/docs/modules/agent_tools_mcp_server.md)**: Run-scoped `autobyteus_agent_tools` endpoint distinct from the general gateway.
- **[Agent Management](./agent_management.md)**: Tools are assigned to agents to extend their capabilities.
- **[Agent Execution Architecture](./agent_execution_architecture.md)**: Describes how tool calls are streamed, parsed, and executed during an agent run.
