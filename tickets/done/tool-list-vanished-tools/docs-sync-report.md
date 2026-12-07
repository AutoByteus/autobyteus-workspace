# Docs Sync Report

## Scope

- Ticket: `tool-list-vanished-tools` (Project Task `autobyteus-741`); SR-003 / IR-001 / CRR-001 / API-REV-001 / CRR-002
- Trigger: code reviewer's ready-for-delivery message after CRR-002 (proportional review of the new gated suite, Pass)
- Bootstrap base reference: `origin/personal` @ `262545ca43`
- Integrated base reference used for docs sync: `origin/personal` @ `16ab586518`, merged into the ticket branch as `13fec832ed`
- Post-integration verification reference: the rerun plan in `release-deployment-report.md` (DEL-01, `evidence/delivery/DEL-01-server-typecheck.log`)

## Why Docs Were Updated

- Summary: the implementation updated `GLOSSARY.md` (§ Configured MCP Tools: what a configured MCP tool is, and when the configured tools are *settled*) and `autobyteus-server-ts/docs/modules/tool_list_updates.md` (§ Configured MCP Tools: the change signal, the startup-load declaration, confirmed removals). Delivery checked both against the merged code. `mcp_server_management.md`, the module doc of `McpConfigService`, did not say that the service's changes of configured tools now reach running agents. Delivery added one paragraph there, pointing to Tool List Updates.
- Why this should live in long-lived project docs: a reader of the MCP management module needs to know that a re-discovery, a disable or a delete changes running agents' tools and notices. Before this ticket, it did not.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `GLOSSARY.md` § Configured MCP Tools | Changed by the ticket; the base also changed `GLOSSARY.md` | No change (verified) | The merge kept both sides: the base's edit is in the remote-access entry (Tailscale Serve status), the ticket's section is at line 314. `ConfiguredMcpToolChangeSignal.isSettled` exists in the code |
| `autobyteus-server-ts/docs/modules/tool_list_updates.md` | Changed by the ticket | No change (verified) | `declareStartupLoad` is called in `server-runtime.ts` after `buildStudioServer` and before restart resume; `runReplacement` and `notifyChanged` are at `mcp-config-service.ts` lines 165, 237, 255, 261, 308 and 359, as the doc says |
| `autobyteus-server-ts/docs/modules/mcp_server_management.md` § Main Service | The module doc of the service that now signals tool changes | Updated (delivery) | New paragraph: every change of configured tools (startup load, re-discovery, server disabled or deleted, re-registration after a move to the vault) reaches running agents; "Now available" at once, "No longer available" only once settled. Wording checked against `mcp-config-service.ts`: saving a server as *enabled* does not register by itself, so it is not listed |
| `autobyteus-web/docs/agent_management.md` ("Saving a changed tool list…") | Describes the definition-save path of the same notices | No change | Still accurate; the definition path is unchanged (AC-007, G-01/G-02, LTU-*) |
| `DESIGN.md` | Project rules | No change | No rule is affected |
| `TESTING.md` | Project rules | No change | Its scripted AGY paragraph is generic; it lists no suites, so the new gated suite `tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts` needs no entry |
| `RELEASE.md` | Project rules | No change | No release step is affected |

## Docs Updated

| Doc Path | Type Of Update | What Was Added / Changed / Removed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/mcp_server_management.md` | Added paragraph | Configured-tool changes reach running agents; link to `tool_list_updates.md#configured-mcp-tools` | The module doc did not say it |

## Durable Design / Runtime Knowledge Promoted

| Topic | Source Ticket Artifact | Promoted To | Notes |
| --- | --- | --- | --- |
| Settled configured MCP tools; confirmed removals | `design-spec.md` | `GLOSSARY.md`, `tool_list_updates.md` (by implementation), `mcp_server_management.md` (by delivery) | — |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| None | — | — |

## Follow-ups

FU-001…FU-003 in `follow-ups.md` (Solution Designer's; not urgent). Delivery found none.

## Delivery Continuation

- Result: `Pass`. Next: finalization. No release (the solution handoff: "No release").
