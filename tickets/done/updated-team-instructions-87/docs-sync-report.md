# Docs Sync Report

## Scope

- Ticket: autobyteus-87 (`updated-team-instructions-87`); `task_size` Medium, `architectural_risk` High, reviewed route.
- Trigger: `/code_reviewer` CRR-004 Pass after API/E2E API-REV-001 Pass.
- Bootstrap base reference: `origin/personal` (bases merged during the ticket, last `9f784903c0`).
- Integrated base reference used for docs sync: `origin/personal` at `506597769465ae7502a6f2e6e91930c48d35906c`, merged as `854f6a1173`.
- Post-integration verification reference: `release-deployment-report.md`, Initial Delivery Integration Refresh.

## Why Docs Were Updated

- Summary: the ticket had already written the new behavior into the long-lived docs. Delivery found one omission: the web's Applications page doc described Update, Reinstall, Reload and Replace without saying that they now stop a running application.
- Why this should live in long-lived project docs: it is what the user sees on that page.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | project principles | No change | the change adds no new rule; its two lessons are cases 85 and 86 in `docs/design-cases.md` |
| `TESTING.md` | testing guideline | No change | the new built-server files follow it; the base's two new lines (probe fixtures) come from autobyteus-784 |
| `RELEASE.md` | release guide | No change | followed as written |
| `GLOSSARY.md` | former member, follows its definition | No change now | updated by the ticket |
| `docs/design-cases.md` | cases 85, 86 | No change now | updated by the ticket |
| `docs/custom-application-development.md` | application authors | No change now | updated by the ticket, including Studio `dev` |
| `autobyteus-server-ts/docs/design/collaboration_model.md`, `docs/modules/{agent_execution,agent_team_execution,application_listing,application_orchestration,applications,prompt_engineering,skill_update_notices}.md` | server behavior | No change now | updated by the ticket; `agent_execution.md` also changed on the base and merged without conflict |
| `autobyteus-application-backend-sdk/README.md`, `autobyteus-application-sdk-contracts/README.md` | `formerMembers`, `applicationMemberOfRun` | No change now | updated by the ticket |
| `autobyteus-application-devkit/README.md`, its template README | Studio `dev` reload | No change | neither says the application stays open; the devkit's in-product message is FU-003 |
| `autobyteus-web/docs/applications.md` | Applications page: Update, Reinstall, Reload, Replace | Updated | by delivery |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/applications.md` | behavior | A running application is stopped before it is replaced; the Replace question says so while it runs | the page's dialog changed (`ApplicationInstallDialog.vue`) |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Texts are read at each agent start | no run or handle keeps a copy | design spec | `prompt_engineering.md`, `agent_team_execution.md` |
| Stop before replace; take-up of open conversations in two passes | all runs are ended before the first is restored | design spec DS-004, SR-006 | `applications.md`, `application_orchestration.md` |
| Former members stay the binding's | match on the run, not the address | DEC-008 | `application_orchestration.md`, SDK READMEs |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Team instruction cached by the member context builder; context built once per member handle | built at each start (`buildMemberExecutionContext`) | `prompt_engineering.md`, `agent_team_execution.md`, design case 85 |
| An application's Team run keeps its members | it follows its Team definition | `collaboration_model.md`, `agent_team_execution.md`, `GLOSSARY.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, finalize into `origin/personal`, then ask the Project Task Manager before the beta.
- Notes: the SDK packages' versions are unchanged (0.7.0); publishing a new SDK version is the release owner's decision.
