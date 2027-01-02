# Docs Sync Report: autobyteus-1083, App Builder page

## Scope

- Ticket: autobyteus-1083. `task_size=Large`, `architectural_risk=High`, reviewed route.
- Trigger: code review pass of the test changes (CRR-007) after API/E2E pass (API-REV-003).
- Bootstrap base reference: `origin/personal` `6db0e7a26c`.
- Integrated base reference used for docs sync: `origin/personal` `703bf83aa3`, merged in `4f759615b2`.
- Post-integration verification reference: `release-deployment-report.md`, "Initial Delivery Integration Refresh".

## Why Docs Were Updated

- Summary: the ticket's own stages had updated the module docs. Delivery found one long-lived guide still using the old
  button name: the application developer guide called an app's settings panel "Configure", which this ticket renamed to
  "Settings" (AC-017).
- Why this should live in long-lived project docs: developers read the guide to learn what their users see.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_builder.md` | Builder pages, now two | No change (delivery) | Updated by the ticket; covers App Builder |
| `autobyteus-server-ts/docs/modules/agent_builder.md`, `applications.md`, `run_history.md`, `README.md` | Builder page record, project folder of an app, catalog revision | No change (delivery) | Updated by the ticket |
| `autobyteus-web/docs/applications.md` | Direct opening, message links, refused app | No change (delivery) | Updated by the ticket; `useApplicationEntry().enterApplication` still exists as written |
| `autobyteus-web/docs/chat.md` | Both sides changed it | No change | Merged without conflict; each side's paragraphs stand |
| `autobyteus-web/docs/workspace_layout.md`, `agent_teams.md`, `agent_execution_architecture.md` | Menu order, builder runs | No change (delivery) | Updated by the ticket |
| `GLOSSARY.md` | Both sides changed it; new terms App Builder and built app | No change (delivery) | Merged without conflict |
| `TEST-CATALOG.md` | Both sides changed it; new group `app-builder` | No change (delivery) | `pnpm check:test-catalog` passes on the merge |
| `docs/custom-application-development.md` | It names what an application's user sees | Updated | Seven places said "Configure" |
| `DESIGN.md` | Project rule file | No change | The change follows it; nothing it describes changed |
| `TESTING.md` | Project rule file | No change | No command, layer or environment it names changed |
| `RELEASE.md` | Project rule file | No change | No release step changed |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `docs/custom-application-development.md` | Wording | "Configure" (panel and phone screen) is now "Settings", seven places | AC-017 renamed it in the product |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Builder pages | One record per builder page; conversations of a page are listed only below it | `design-spec.md` | `agent_builder.md` (web and server) |
| Built apps | An app is a built app when its project folder is a workspace of a Project | `design-spec.md`, DEC-005, DEC-013 | `agent_builder.md` (web), `GLOSSARY.md` |
| Opening an app | Readiness is read first; a failed read leads to the app's page; nothing is started by the check | `requirements-doc.md`, DEC-004 | `autobyteus-web/docs/applications.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Server `agent-builder/` and `startedInAgentBuilder` | `builder-pages/` and `builderPage` | Server `agent_builder.md`, `run_history.md`; `GLOSSARY.md` |
| Web `agentBuilderPageStore`, `agentBuilderRunsStore`, `agentBuilderRunListStore` | Builder page draft, runs and run list stores, shared by both pages | Web `agent_builder.md` |
| Enter and Configure on applications | Open and Settings | Web `applications.md`, `GLOSSARY.md`, developer guide |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, finalize into `personal`, then the beta once the user has said yes.
- Notes: no retired name (`startedInAgentBuilder`, `src/agent-builder`) is left in code or long-lived docs.
