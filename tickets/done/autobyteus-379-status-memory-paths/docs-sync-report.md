# Docs Sync Report: autobyteus-379

## Scope

- Ticket: `autobyteus-379-status-memory-paths` (Small / Low, direct route)
- Trigger: API/E2E Pass, `API-REV-001`
- Bootstrap base reference: `origin/personal` at `ab1bd81e796be4b37a146669301f733964d2ff11`
- Integrated base reference used for docs sync: the same; `origin/personal` had not moved
- Post-integration verification reference: none needed, no base commit came in

## Why Docs Were Updated

- Summary: implementation updated the three module documents that describe what changed. Delivery read that diff against the final code and added no further edit.
- Why this should live in long-lived project docs: a delegator's answer now carries three memory paths, with rules for when a path is left out and what is logged.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_tools.md` | Describes `get_agent_status` | `Updated` (by implementation) | Fields, memory home, left-out and logged cases match the code |
| `autobyteus-server-ts/docs/modules/run_events.md` | Describes what a delegator reads | `Updated` (by implementation) | The run folder is now found on every read |
| `autobyteus-server-ts/docs/modules/agent_episodic_catalog.md` | The catalog lookup has a second caller | `Updated` (by implementation) | |
| `autobyteus-server-ts/docs/modules/agent_memory.md` | Names the location service and memory homes | `No change` | Still accurate |
| `autobyteus-server-ts/docs/modules/agent_tools_mcp_server.md` | Names the tool | `No change` | Lists the adapter only |
| `GLOSSARY.md` | Names the tool's `reason` | `No change` | Still accurate; no new domain word |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Project rules | `No change` | No rule or command changed; no document names the renamed built-server suite by its old name |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| The three marked `Updated` above | Behavior | The three path fields and when each is left out | The tool's answer changed |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Memory paths in the status answer | Paths are those of the run's own memory home; a missing place is left out; reading creates and starts nothing | requirements `REQ-001` to `REQ-003`, design spec | `agent_tools.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Unread type `AgentMemoryLocation` | Nothing; it had no reader. `AgentMemoryPaths` is new and unrelated | No long-lived doc named it |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, merge into `personal`, publish one beta
- Notes: follow-up `FU-001` (Work Journal not updated after a failed turn on external runtimes) is older than this ticket and stays in `follow-ups.md`.
