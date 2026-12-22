# Docs Sync Report: autobyteus-916

## Scope

- Ticket: autobyteus-916-gateway-for-other-nodes (`task_size` Medium, `architectural_risk` High, reviewed route)
- Trigger: `/code_reviewer`, test-code review Pass (CRR-003)
- Bootstrap base reference: `origin/personal` @ `08e2a74b86`
- Integrated base reference used for docs sync: `origin/personal` @ `47e03d9139` (merge `1879bb1ab8`); unchanged by the later merge of `c5a1c15c5e` (autobyteus-902 changes none of these docs)
- Post-integration verification reference: `evidence/delivery/DEL-01` to `DEL-08`, then `DEL-11` to `DEL-21`

## Why Docs Were Updated

- Summary: implementation had already documented the https addresses, the certificate check and the page. Delivery corrected two older sentences that this change makes harmful, and added one known limit of using the gateway from another node.
- Why this should live in long-lived project docs: a user setting up a second node reads these pages, not the ticket.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/mcp_gateway.md` | Module doc of the changed area | Updated | Read from Access Model to the end against the gateway's access code and the evidence |
| `autobyteus-server-ts/docs/design/node_access_model.md` | New route under the access rules; certificate creation | No change (by delivery) | Implementation's NA-10 and NAS-90 to NAS-93 match |
| `autobyteus-web/docs/tools_and_mcp.md` | Page behaviour | No change (by delivery) | Implementation's update matches the screenshots |
| `autobyteus-server-ts/README.md` | Says who may use `/mcp/gateway` | Updated | Was wrong already on the base |
| `autobyteus-server-ts/docs/modules/mcp_server_management.md` | Says how external clients use the gateway | Updated | Same stale claim |
| `autobyteus-server-ts/docs/modules/secret_management.md`, `docs/features/remote_access.md`, `autobyteus-web/docs/remote_access.md`, `GLOSSARY.md` | Certificate, https port, Phone Setup, gateway mentions | No change | Searched for the certificate, the https port and the renamed or moved files; nothing is stale |
| `TEST-CATALOG.md`, `docs/design-cases.md` | Changed by the ticket | No change (by delivery) | Catalog check passes on the merged tree; Case 62 is still the only 62 |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Project guides | No change | Nothing they describe changed |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/README.md` | Correction | "Without `AUTOBYTEUS_MCP_GATEWAY_TOKEN` the endpoint is loopback only" replaced: every client sends the gateway token, which the node creates itself; link to the other-node steps | `McpGatewayAccessGate` and `McpGatewayTokenService`: there is no loopback-only rule, and the variable only overrides the token |
| `autobyteus-server-ts/docs/modules/mcp_server_management.md` | Correction | External clients use the gateway token; the variable is not needed for non-local access | Same |
| `autobyteus-server-ts/docs/modules/mcp_gateway.md` | Known limit | Use the gateway in one direction between two nodes | The doc's own setup steps, done both ways, make the loop of FU-001 (`evidence/api-e2e/E2E-07-diagnostic-*`) |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Two-way gateway use | A call loops between the two nodes and holds connections until restart | `follow-ups.md` FU-001, API/E2E E2E-07 diagnostics | `mcp_gateway.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `api/rest/mcp-gateway-token.ts` | `api/rest/mcp-gateway.ts` | `mcp_gateway.md` |
| `key-vault/sharing-addresses.ts` | `node-https/node-https-addresses.ts` | No long-lived doc named the old file |
| The panel's list of exposed MCP tools (not shown since before this ticket) | Nothing | `mcp_gateway.md`, `tools_and_mcp.md`; the unused request is FU-003 |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, finalize into `personal`, release a beta
- Notes: none

## Later Round: Application SDK 0.6.0 and Lead Radar 1.4.0 (added to this release by the founder)

| Doc | What Changed | Why |
| --- | --- | --- |
| `docs/custom-application-development.md` | Compatibility row and note for SDK 0.6.0; "What an existing application needs" now names 0.6.0 and 1.5.20-beta.11 | The release guide asks for the row; "later than 0.5.0" no longer had to be guessed |
| Lead Radar `README.md` | Version 1.4.0; dictation in a search's chat and what it needs | New behaviour for users |
| Lead Radar `RELEASE.md`, `TESTING.md` | The real-search key comes from the test sharing node | The folder vault and the `AUTOBYTEUS_TEST_TAVILY_API_KEY` alias no longer exist (`TESTING.md` by API/E2E) |

