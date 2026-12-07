# Docs Sync Report

## Scope

- Ticket: `autobyteus-55` (setup without a usable default runtime). `task_size=Medium`, `architectural_risk=Low`, direct route (independent review gates: `N/A — not applicable`).
- Trigger: API/E2E `Pass` (`API-REV-002`).
- Bootstrap base reference: `origin/personal` `262545ca43`; later merged by implementation at `e787c3a0dd` (merge `8fa517c1eb`).
- Integrated base reference used for docs sync: `origin/personal` `db4d07c775` (delivery merge `f72884619d`).
- Post-integration verification reference: `release-deployment-report.md` § Initial Delivery Integration Refresh.

## Why Docs Were Updated

- Summary: the web docs still described the old page (issue lines in each agent card, no notice, no "Check again", no pinned Save/Cancel row), and the agent-runtimes doc did not say that a sign-in can start on a runtime no check has read. The server module docs for the quarantine rule were already updated by implementation and match the code.
- Why this should live in long-lived project docs: which issues quarantine an application, who may start a runtime sign-in, and what the application page does when it cannot run are rules every later change to these areas follows.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/applications.md` | AC-015; the changed page | Updated | |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md` | `startSignIn` changed (SR-010) | Updated | |
| `autobyteus-web/docs/settings.md` | Studio's sign-in is now also used outside Settings | Updated | one sentence |
| `autobyteus-server-ts/docs/modules/applications.md` | AC-015; quarantine rule | No change | updated by implementation; read against the diff |
| `autobyteus-server-ts/docs/modules/application_orchestration.md` | AC-015; scope and `cause` | No change | updated by implementation; the four `cause` kinds match the contract |
| `docs/custom-application-development.md` | mentions quarantine (invalid configuration declaration) | No change | a definition error still quarantines |
| `autobyteus-server-ts/docs/modules/application_backend_api_gateway.md` | mentions `QUARANTINED` | No change | the meaning of the state is unchanged |
| `DESIGN.md` | project design document | No change | the design recorded no discrepancy; no new rule or design case |
| `TESTING.md` | testing guideline | No change | it does not list probes one by one; no report recorded a command that fails |
| `RELEASE.md` | release guide (read from the integrated state) | No change | two wording points are recorded in the delivery report as proposals |
| `GLOSSARY.md` | new terms | No change | runtime names come from the existing list |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/applications.md` | behavior | new section "When an application cannot run yet": the notice, fix order, sign-in, "Check again", reason under Enter, unusable choices, probe; pinned Save/Cancel row; three new files listed; obsolete sentences replaced | AC-015, REQ-011 |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md` | contract behavior | `startAgentRuntimeSignIn` reads only the installed version of a never-checked runtime, then applies the refusals | SR-010 |
| `autobyteus-web/docs/settings.md` | cross-reference | the application setup page offers the same sign-in | so a change to the sign-in is checked against both places |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Quarantine rule | only `PACKAGE` issues quarantine; host issues never do | `design-spec.md`, requirements DEC-001 | server `applications.md`, `application_orchestration.md` |
| Plain-words page | the page builds its texts from `scope`, `code` and `cause`, never from server sentences | `design-spec.md`, REQ-006 | web `applications.md` |
| Sign-in without a check | the application page reads and never starts a runtime check; the server reads the one version it needs | `design-spec.md` § SR-010 | `agent_runtimes.md`, web `applications.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Quarantine of an application that is not ready for a host reason | the application stays `ACTIVE`; launches are refused | server `applications.md`, `application_orchestration.md` |
| Raw issue box in each agent card; raw first sentence under Enter | one notice and a short plain reason | web `applications.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalization into `origin/personal` (no release).
- Notes: none.
