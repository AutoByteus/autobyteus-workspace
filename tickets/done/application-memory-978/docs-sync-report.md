# Docs Sync Report

## Scope

- Ticket: `autobyteus-978`, each application keeps its agents' memory in its own folder
- Trigger: test-code review pass `CRR-005` (reviewed route; `task_size=Large`, `architectural_risk=High`)
- Bootstrap base reference: `origin/personal` `0101ce414a`
- Integrated base reference used for docs sync: `origin/personal` `6711554fb0` (merge `5677f52cec`)
- Post-integration verification reference: `release-deployment-report.md`, "Initial Delivery Integration Refresh"

## Why Docs Were Updated

- Summary: the ticket's own documents already describe memory homes. Delivery added the two places that still read as
  if every run folder lay under the node's memory folder.
- Why this should live in long-lived project docs: a reader looking for a run's files starts at those two lists.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `GLOSSARY.md` | Memory home, semantic and search terms; also changed by the base (autobyteus-979) | No change | Both sides read after the merge; no contradiction |
| `autobyteus-server-ts/docs/modules/agent_memory.md` | Owner of "Memory Homes" | No change | Says `memory/…` paths are the same in every home, which keeps the other modules' layouts true |
| `autobyteus-server-ts/docs/modules/agent_tools.md` | `search_memory` scope; also changed by the base | No change | No contradiction |
| `autobyteus-server-ts/docs/modules/run_history.md` | "Persistence Files" lists run folders under "Memory root" | Updated | One paragraph |
| `autobyteus-web/docs/memory.md` | "Storage Source" lists run folders as `memory/…` | Updated | One sentence |
| `autobyteus-server-ts/docs/design/data_migration_guideline.md` | New data migration | No change | Updated by the ticket |
| `docs/design-cases.md` | Ticket and base both added Cases 87 and 88 | Updated | The ticket's are now Cases 89 and 90 |
| `DESIGN.md` | Principles the change touches | No change | - |
| `TESTING.md` | New gated upgrade suites | No change | The gate and command are in each test file, as the guide says |
| `RELEASE.md` | Release notes rules | No change | - |
| Other server module docs that name `memory/…` paths (`agent_orgs.md`, `agent_team_definition.md`, `codex_integration.md`, `standalone_agent_run_root.md`) and `autobyteus-web/docs/agent_teams.md` | Path mentions found by search | No change | Layout inside a home, covered by the Memory Homes rule; Orgs started by applications do not exist |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/run_history.md` | Clarification | The history indexes are the node's; a run's folder is in its memory home | An application run is not under the node's memory folder |
| `autobyteus-web/docs/memory.md` | Clarification | `memory/…` paths are inside the run's home | Same |
| `docs/design-cases.md` | Merge resolution | Cases renumbered to 89 and 90, wording unchanged | Number collision with autobyteus-979 |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Memory homes | Which home a run belongs to, and what follows from it | `design-spec.md`, `data-contract.md` | `agent_memory.md`, `GLOSSARY.md` (by the ticket) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Application runs and knowledge in `<data>/memory/` | `<data>/applications/<folder>/memory/` | `agent_memory.md`, "Memory Homes" |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket and finalize into `personal`
- Notes: the design spec says the next start runs a stopped migration again; that holds from 15 minutes after the
  stopped attempt (FU-009). The design spec is a ticket record and is left as approved.
