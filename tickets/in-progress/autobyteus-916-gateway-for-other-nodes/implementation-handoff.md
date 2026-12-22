# Implementation Handoff: autobyteus-916

## Status: paused, not ready for handoff

On 2026-12-22 the Solution Designer paused implementation: https between nodes moves into this ticket (was FU-002), and SR-003 is being revised (SR-004 to follow). Everything below was made against SR-003 and must be checked against SR-004.

**In this commit**

- `autobyteus-web/utils/mcp/mcpGatewayAddresses.ts`: the SR-003 address rules. **Nothing in the product calls it yet**: wire it into the panel under SR-004, or change or remove it.
- `autobyteus-web/utils/mcp/__tests__/mcpGatewayAddresses.spec.ts`

**Not done:** the panel, its spec, the texts, both docs. No rendered check.

**Checked** (on this code, before the commit): the new spec, 8 of 8 pass (`pnpm -C autobyteus-web test:nuxt utils/mcp/__tests__/mcpGatewayAddresses.spec.ts --run --maxWorkers=2`); `pnpm check:test-catalog` OK; a `tsc` run over the two new files reported no error in them. Neither full typecheck was run.

**Found while reading, for the next round**

- `GET /rest/remote-access/network` answers `{ network: NodeNetwork }`, not the report itself.
- Outside this change, not yet in `follow-ups.md` (left to the Solution Designer): `ToolsManagementWorkspace.vue` calls `store.fetchMcpGatewayTools()`, and no product code reads the result (`getMcpGatewayTools`); only tests do. `autobyteus-web/docs/tools_and_mcp.md` and `autobyteus-server-ts/docs/modules/mcp_gateway.md` (Frontend Visibility) still say the gateway panel lists tools, which it does not.
- The worktree is installed and prepared (`pnpm install`, `prepare:shared-types`, `nuxt prepare`); the untracked `*/dist` folders are build outputs.

## Test Impact Plan

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `mcp-and-tool-lists` | The MCP Gateway panel changes and gets a new pure function in `utils/mcp/` | — |
| `web-shell` | Texts change in English and Chinese | — |
| `others` | Every ticket | — |

Unaffected areas: the groups not picked, gathered under one reason each.

- No change to how a node is reached, admitted or authenticated; the panel only reads an existing owner route: `node-access`, `remote-access`, `remote-collaboration`
- `utils/phoneAccess/phoneConnectionWays.ts` is imported, not changed: `phone`
- No server source, stored data, contract, runtime, run or application change: all other groups

Search: every name the change removes or renames, and every owner it changes. A test found is a candidate whatever its group.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `McpGatewayPanel`, `mcp-gateway-endpoint`, `mcp-gateway-copy-*`, `configure_external_clients` | `git grep -nE "McpGatewayPanel\|mcp-gateway-endpoint\|mcp-gateway-copy\|mcp-gateway-panel\|configure_external_clients" -- . ':!tickets'` | `McpGatewayPanel.spec.ts`; `ToolsManagementWorkspace.reloadSchema.spec.ts` (stubs the panel); `.gitleaks.toml` (allows the spec's made-up tokens) |
| Browser probes that open the gateway tab (the panel now calls `/remote-access/network`) | `git grep -ni "mcp-gateway\|MCP Gateway" -- autobyteus-web/tests/e2e` | none |

Coverage decisions: the picked groups' tests and the search's hits. A new test goes into its group's folder.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `utils/mcp/__tests__/mcpGatewayAddresses.spec.ts` | `mcp-and-tool-lists` | Add | REQ-001, REQ-003 | Each address rule of the design |
| `components/tools/__tests__/mcp-and-tool-lists/McpGatewayPanel.spec.ts` | `mcp-and-tool-lists` | Needs Update | AC-001, AC-004 | The API mock must answer by path; the description text changed; new rows, pick, "not allowed" line, failed report |
| The other web files of `mcp-and-tool-lists` | `mcp-and-tool-lists` | Still Valid | — | Do not render the panel |
| Server tests of `mcp-and-tool-lists` | `mcp-and-tool-lists` | Still Valid | REQ-004 | No server source changes (one server doc) |
| `localization/**/__tests__` | `web-shell` | Still Valid | — | Read the changed catalogs (label and glossary consistency) |
| Other `web-shell` tests | `web-shell` | Still Valid | — | Frame, navigation and common components do not change |
| Web tests of `others` | `others` | Still Valid | — | Boundary guards and source audits |

- Selected to run: see Checks Run
