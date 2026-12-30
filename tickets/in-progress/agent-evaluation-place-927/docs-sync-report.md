# Docs Sync Report — autobyteus-927, part 1

## Scope

- Ticket: `agent-evaluation-place-927`, part 1: the tools `start_evaluation_instance` and `stop_evaluation_instance`
- Trigger: delivery package from `/code_reviewer` (API-REV-002 `Pass`, CRR-004 `Pass`)
- Task size `Medium`, architectural risk `High`, route `Reviewed`
- Bootstrap base reference: `origin/personal`
- Integrated base reference used for docs sync: `origin/personal` `9e355bd872`, merged as `71ec60d9f0`
- Post-integration verification reference: `release-deployment-report.md`, "Rerun plan"

## Why Docs Were Updated

- Summary: the server gains an area (`src/evaluation-instances/`), two opt-in tools, a new reason to stop (a broken
  parent channel) and a second process that receives a launch credential and copies of the keys in use. Implementation
  wrote this into the long-lived documents (IR-001 to IR-003); source review checked them (CR-002 and CR-003 fixed).
  Delivery read them against the merged state and changed none.
- Why this should live in long-lived project docs: what goes into an instance, what stays on the computer after a test
  and when an instance is removed are rules later changes must keep, for example when a new setting is added.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/evaluation_instances.md` | New module document | `No change` | Tools, refusals, folder, environment rules, keys, test chats (DEC-040) and lifecycle match the proven behaviour |
| `autobyteus-server-ts/docs/modules/README.md` | Module index | `No change` | Lists the module |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | Server shutdown changed | `No change` | Says a broken parent channel is a stop |
| `autobyteus-server-ts/docs/modules/agent_tools.md`, `agent_tools_mcp_server.md` | Two new tools | `No change` | Both named. Two older tools are missing from one list (FU-005, older than this ticket) |
| `autobyteus-server-ts/docs/design/node_access_model.md` | A node hands a credential to a process it starts | `No change` | NA-5 and NA-15 cover the instance's launch credential |
| `autobyteus-server-ts/docs/modules/secret_management.md`, `agent_runtimes.md` | Keys and the account in use reach the instance | `No change` | No statement there is made wrong; the module document holds the rule |
| `GLOSSARY.md` | New term; changed on both sides | `No change` | Merged without conflict; "Evaluation instance" and the base's new terms are both there |
| `TEST-CATALOG.md` | New test group | `No change` | `pnpm check:test-catalog` passes on the merged commit |
| `docs/design-cases.md` | New design case | `No change` | The base did not change this file; numbering stands |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Project rule files | `No change` | No rule or command they state is changed by this ticket. The web type gate's memory problem in nested worktrees (FU-002) is autobyteus-1018's |

## Docs Updated

`None` by delivery. The ticket's own document changes are listed above.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Environment of an instance | What is passed on and what is removed; a setting that must not reach an instance needs the prefix `AUTOBYTEUS_` or a row | `design-spec.md` | `evaluation_instances.md` |
| What stays after a test | The app deletes nothing in a runtime's folder (DEC-040) | `requirements-doc.md` (SR-054) | `evaluation_instances.md` |
| Parent channel | A server started by another process ends when that channel breaks | `design-spec.md` | `agent_execution.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `vendor-chat-removal.ts` and its tests (built and removed inside this ticket, never on `personal`) | Nothing: test chats stay | `evaluation_instances.md`, "Test Chats" |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, then finalization into `origin/personal` once the rerun plan passes
- Notes: parts 2 and 3 are not approved and are not documented as existing
- Round 2 (DR-002): no source change since this report. The module document calls the tools opt-in and says nothing
  that part 2 or the Windows check made stale; no document changed. Part 3 is not built and not documented
