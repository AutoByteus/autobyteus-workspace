# Docs Sync Report

## Scope

- Ticket: autobyteus-98 (configure-switches-running): a runtime or model saved in an application's Configure reaches its existing conversations.
- Trigger: `/code_reviewer`, test-code review Pass (CRR-008); source review Pass (CRR-007); API/E2E Pass (API-REV-004).
- `task_size` `Medium`, `architectural_risk` `High`, reviewed route.
- Bootstrap base reference: `origin/personal`.
- Integrated base reference used for docs sync: `origin/personal` `2aeb7975b7`, already merged into the ticket branch.
- Post-integration verification reference: none needed; the branch was current (see the release/deployment report).

## Why Docs Were Updated

- Summary: the implementation stages had already brought the long-lived docs in line, with a new standard page for runtime switching. Delivery added one missing sentence in the Team Execution doc.
- Why this should live in long-lived project docs: the switch behavior is a platform rule, and an application's Save is now a caller that may stop a working Team member.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules | No change | The ticket adds the rule *Switching an agent's runtime or model* (see below). |
| `TESTING.md` | Project testing guideline | No change | No command, gate or layer changed; no report records a command that no longer works. |
| `RELEASE.md` | Project release guide | No change | No release step changed. |
| `GLOSSARY.md` | Canonical words | No change | Updated in the ticket; no *Waiting switch* term remains. |
| `docs/design-cases.md` | Design cases | No change | Case 91 added in the ticket. |
| `docs/custom-application-development.md` | Application developer contract | No change | Updated in the ticket; matches the delivered behavior. |
| `autobyteus-server-ts/docs/design/runtime_switch.md`, `design/README.md` | New standard page | No change | Read in full against the delivered behavior. |
| `autobyteus-server-ts/docs/modules/application_orchestration.md`, `application_communication_model.md`, `run_history.md`, `run_events.md`, `agent_memory.md`, `agent_runtimes.md`, `design/codex_raw_event_mapping.md` | Server behavior | No change | Updated in the ticket. |
| `autobyteus-server-ts/docs/modules/agent_team_execution.md` | Callers that may stop a member | Updated | It named only the delegated change tool. |
| `autobyteus-web/docs/applications.md`, `agent_execution_architecture.md` | Configure and chat behavior | No change | Updated in the ticket. |
| `autobyteus-web/docs/settings.md`, `docs/model-routing-contract.md` | Other runtime switches | No change | Studio run settings and the Model Router are unchanged. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_team_execution.md` | Completion | One sentence and a link: a Save that reaches an application's conversations passes `mayStop: all`, one member at a time | `application-execution-scope.ts` is a second caller |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The standard runtime switch | Stop, update, hand over; no waiting, no going back, no later retry | SR-016, requirements DEC-011, DEC-021 | `autobyteus-server-ts/docs/design/runtime_switch.md` |
| A Save reaches existing conversations | Which conversations, when, and what an agent at work is told | requirements, design-spec | `application_orchestration.md`, `custom-application-development.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "Only new conversations use the saved launch" (autobyteus-86) | A Save switches the existing conversations too | `autobyteus-web/docs/applications.md`, `application_orchestration.md` |

## The new `DESIGN.md` rule

The design spec records that the user asked for the standard page. His words (SR-016): "This is a standard behavior, okay? You should write in a certain document [...]". The wording is the Solution Designer's; no record shows that the user read it. The `DESIGN.md` entry reads:

> **Switching an agent's runtime or model:** [Agent Runtime Switch: The Standard Behavior](autobyteus-server-ts/docs/design/runtime_switch.md) is the canonical behavior for every place that changes the runtime, model or model settings of an agent that has a conversation: stop, update, hand over; no waiting, no going back, no later retry. A feature uses it as it is. Something beyond it needs the user's decision, and changes that page.

## Noted, not changed

- The design case is number **91** in `docs/design-cases.md`. `design-spec.md` and `solution-revision-record.md` still say 89. Those are the Solution Designer's records.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: commit, finalize into `personal`, then the beta and the application SDK.
