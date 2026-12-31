# Docs Sync Report — autobyteus-927, part 3 (the page Agent Builder)

Earlier rounds: part 1 changed no document at delivery (DR-001); round 2 changed none (DR-002).

## Scope

- Ticket: `agent-evaluation-place-927`, part 3
- Trigger: delivery package from `/code_reviewer` (API-REV-005 `Pass`, CRR-008, CRR-009)
- Task size `Large`, architectural risk `High`, route `Reviewed`
- Bootstrap base reference: `origin/personal`
- Integrated base reference used for docs sync: `origin/personal` `bca32134ed`, merged as `febb2ee0db`
- Post-integration verification reference: `release-deployment-report.md`, "Initial Delivery Integration Refresh"

## Why Docs Were Updated

- Summary: the web gets a page and a menu item, the server records which runs were started on it, and the refusal of a
  full node says what to do. Implementation wrote this into the long-lived documents. API/E2E added two end-to-end
  tests afterwards, which the two module documents did not name yet.
- Why this should live in long-lived project docs: which runs belong to the page, and what the history does with them,
  are rules later changes must keep.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_builder.md` | New module document | `Updated` | Added the browser probe under "Tests" |
| `autobyteus-server-ts/docs/modules/agent_builder.md` | New module document | `Updated` | Added a "Tests" section |
| `autobyteus-server-ts/docs/modules/evaluation_instances.md` | The refusal of a full node (DEC-065), merged with the sandbox | `No change` | Says the 6 are for all conversations together |
| `autobyteus-server-ts/docs/modules/README.md`, `agent_execution.md`, `run_history.md` | New module; runs recorded at start | `No change` | Updated by implementation |
| `autobyteus-web/docs/chat.md`, `workspace_layout.md`, `agent_execution_architecture.md`, `agent_teams.md`, `localization.md` | The page reuses New chat and the right side | `No change` | Updated by implementation |
| `GLOSSARY.md` | New words | `No change` | Agent Builder, builder, subject, ordinary runs |
| `TEST-CATALOG.md` | New test group | `No change` | Both end-to-end folders are in group `agent-builder`; catalog check passed (R4-01) |
| `docs/design-cases.md` | New design case 102 | `No change` | |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Project rule files | `No change` | No rule or command they state is changed by this ticket |

## Docs Updated

| Doc Path | Type Of Update | What Was Added / Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_builder.md` | Tests | The browser probe and its command | Added after the document was written |
| `autobyteus-server-ts/docs/modules/agent_builder.md` | Tests | The unit and end-to-end folders | Same |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Which runs belong to the page | One record on the server, written before the run; older versions list these runs as ordinary | `design-spec-part-3.md` | server `agent_builder.md` |
| The page knows nothing about evaluating | It sends one order and lists conversations; the builder's package does the work | `requirements-doc.md` (REQ-019) | web `agent_builder.md` |

## Removed / Replaced Components Recorded

`None`. Nothing a user or a document relies on was removed.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, then finalization into `origin/personal` and the beta
