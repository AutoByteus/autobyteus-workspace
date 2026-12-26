# Docs Sync Report

## Scope

- Ticket: `autobyteus-925-message-to-busy-agent` (`task_size=Large`, `architectural_risk=High`, reviewed route)
- Trigger: code reviewer's delivery handoff (test-code review `CRR-013` on `API-REV-006`; source review `CRR-012`)
- Bootstrap base reference: `origin/personal`, the finalization target recorded in `investigation-notes.md`
- Integrated base reference used for docs sync: `origin/personal` `8fe116875f`, merged into the ticket branch as `10b412db47`
- Post-integration verification reference: `release-deployment-report.md`, Initial Delivery Integration Refresh, and `evidence/delivery/`

Commit IDs in this report are the ones after the identity rewrite (`evidence/delivery/commit-id-map.txt`).

## Why Docs Were Updated

- Summary: the change alters when a busy agent reads a message on every runtime, what Stop does on Antigravity, the
  composer's Stop/Send/Enter rule, and how many calls a Grok 2.x turn counts. The implementation updated the long-lived
  docs with its source. Delivery found one sentence left behind and corrected it.
- Why this should live in long-lived project docs: these are rules every later change to a runtime backend, to input
  admission or to the composer has to respect.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design principles | No change | The ticket changes no principle. Its design lessons are cases 72 to 77 |
| `TESTING.md` | Testing guideline | No change | Both test reviews record no discrepancy. The live suites that are red on the base are follow-ups (`follow-ups.md`), not guideline rules |
| `RELEASE.md` | Release guide | No change | The change adds no release step |
| `GLOSSARY.md` | New product words | Updated (in the ticket) | Merged with the base without conflict; the base's edits there are unrelated |
| `docs/design-cases.md` | Design cases | Updated (in the ticket) | The one conflict of the second base refresh: the base's cases 70 and 71 stay, this ticket's six are now 72 to 77 |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | Owner of the busy-agent rule | Updated (in the ticket) | |
| `autobyteus-server-ts/docs/modules/antigravity_cli_runtime.md` | Stop | Updated (in the ticket) | |
| `autobyteus-server-ts/docs/modules/grok_build_runtime.md` | Running-turn messages, usage | Updated (in the ticket) | |
| `autobyteus-server-ts/docs/modules/token_usage.md` | Grok 2.x call count | **Updated (by delivery)** | Left at the older statement |
| `autobyteus-server-ts/docs/modules/codex_integration.md`, `deepseek_harness_runtime.md`, `skill_update_notices.md`, `tool_list_updates.md` | Delivery of a message or notice to a run | Updated (in the ticket) | |
| `autobyteus-ts/docs/terminal_tools.md` | Command moved to the background | Updated (in the ticket) | |
| `autobyteus-web/docs/agent_execution_architecture.md`, `agent_integration_minimal_bridge.md`, `chat.md` | Composer's Stop/Send/Enter rule | Updated (in the ticket) | `agent_execution_architecture.md` merged with the base without conflict |

A word search of the long-lived docs outside `tickets/` found no statement that still describes the old behaviour.

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/token_usage.md` | Correction by delivery (`3bff3d9da4`) | The number of calls of a Grok 2.x turn is the turn report's `modelCalls` plus the calls Grok leaves out when a message joins the running turn after an answer; with no number named, none is added. Links to the Grok runtime doc | It still said the number was the report's alone |
| The thirteen other docs above | Made by implementation with the source | See the rows above | Implemented behaviour |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| When a busy agent reads a message | Which runtimes hand a message to the running turn, which hold it for the turn's end, and what moves a command | `requirements-doc.md`, `design-spec.md` | `agent_execution.md` ("When A Busy Agent Reads A Message") |
| Moving a running command | The command is not stopped; the agent is told and decides | `design-spec.md` | `terminal_tools.md` ("A message moves the running command"), `GLOSSARY.md` |
| Antigravity Stop | Stop ends the turn and its program, not the run; waiting messages stay queued | `design-spec.md` (SR-012) | `antigravity_cli_runtime.md` ("Stop ends the turn and the program, not the run") |
| Grok 2.x running-turn messages and usage | How a message joins a turn, and what Grok's call count leaves out | `requirements-doc.md` (REQ-012, DEC-017) | `grok_build_runtime.md` ("Messages into a running turn", Token usage), `token_usage.md` |
| Composer | Stop when there is nothing to send, Send otherwise; Enter only sends | `requirements-doc.md` (REQ-011) | `agent_execution_architecture.md`, `chat.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Antigravity Stop ending the run | Stop ending the turn and its program only | `antigravity_cli_runtime.md` |
| A skill notice counted as delivered once its dispatch was forwarded | Counted once its text reaches the provider with a forwarded dispatch | `skill_update_notices.md`, `tool_list_updates.md` |
| `ClaudeTurnTracker.isSendCancelled`, `AgentRunInputAdmissionState.isClaimForEntry` and the dead members of the design's Removal Plan | `isOpenInput`, `awaitsResult`, nothing | Source only; internal names no long-lived doc describes (`design-spec.md`, Removal / Decommission Plan) |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, release check before the merge, finalization, beta release
- Notes: `release-notes.md` is written for the beta.
