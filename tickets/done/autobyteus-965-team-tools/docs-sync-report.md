# Docs Sync Report — autobyteus-965

## Scope

- Ticket: autobyteus-965, tools set on a Team are given to every member
- Trigger: DR-001, validated package from the code reviewer (CRR-002 pass after API-REV-001)
- Bootstrap base reference: `origin/personal` at `22fb84a7f5`
- Integrated base reference used for docs sync: `origin/personal` at `88bad7cab8`, merged as `80e63cff87`
- Post-integration verification reference: `release-deployment-report.md`, "Rerun plan"
- Routing: `task_size=Medium`, `architectural_risk=High`, reviewed route

## Why Docs Were Updated

- Summary: implementation already documented Team tools. Delivery corrected sentences that the change had made
  incomplete or untrue: CR-001 (three sentences saying only an agent's own definition gives it a tool), one more of
  the same kind, and two limits of live tool changes that this ticket's validation recorded.
- Why this should live in long-lived project docs: the module docs are where a developer learns which tools a run
  gets and when a change reaches it.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_tools.md` | CR-001 | `Updated` | Two sentences |
| `docs/custom-application-development.md` | CR-001 | `Updated` | One sentence |
| `autobyteus-server-ts/docs/modules/mcp_server_management.md` | Same wording about who selects a tool | `Updated` | One sentence |
| `autobyteus-server-ts/docs/modules/tool_list_updates.md` | FU-004, FU-005 | `Updated` | Team changes named in Scope; two limits added |
| `autobyteus-server-ts/docs/modules/agent_team_definition.md` | The Team tools contract | `No change` | Written by implementation; matches the code |
| Other module docs the ticket edited (`agent_definition`, `agent_execution`, `agent_team_execution`, `personal_settings`, `prompt_engineering`), web `agent_management.md`, `agent_teams.md` | Changed behavior | `No change` | Written by implementation |
| `GLOSSARY.md`, `docs/design-cases.md` | Changed by both sides of the merge | `No change` | Both sides' edits present and independent; no duplicate case number |
| `DESIGN.md` | Project rule file | `No change` | No new design rule |
| `TESTING.md` | Project rule file | `No change` | No command or rule changed; the new gated suites describe their gates in their headers |
| `RELEASE.md` | Project release guide | `No change` | Followed as written |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_tools.md` | Correction | The agent discovery tools and `list_available_agent_runtimes` can be selected by the agent's definition or its Team's | CR-001 |
| `docs/custom-application-development.md` | Correction | A declared application tool can be selected by the Agent's `toolNames` or the Team's | CR-001 |
| `autobyteus-server-ts/docs/modules/mcp_server_management.md` | Correction | Team definitions select MCP tool names too | Same reason |
| `autobyteus-server-ts/docs/modules/tool_list_updates.md` | Correction | A Team's change is a trigger; runs an application starts are not updated while running; Claude Code 2.1.358 keeps a removed MCP tool's definition while its process runs | FU-004, FU-005 (evidence `API-PRB-01`, `API-PRB-02`) |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Live tool changes, limits | Application-started runs and Claude Code's removed definitions | `api-e2e-execution-coverage-report.md`, Findings 1 and 3 | `tool_list_updates.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The agent form's own tool picker | Shared `components/definitions/DefinitionToolsField.vue` | `autobyteus-web/docs/agent_teams.md`, `agent_management.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket and finalize into `personal`
- Notes: whether application-started runs should follow a change stays open as FU-004; the doc only states what the
  software does today.
