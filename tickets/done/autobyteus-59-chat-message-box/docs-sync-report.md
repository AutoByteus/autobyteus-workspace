# Docs Sync Report

## Scope

- Ticket: autobyteus-59, the application chat's message box
- Trigger: API/E2E pass, API-REV-002 (direct route; size Small, risk Low)
- Bootstrap base reference: `origin/personal` 3060fe3960
- Integrated base reference used for docs sync: `origin/personal` 13324d3376
- Post-integration verification reference: merge 6608f62989; `release-deployment-report.md`

## Why Docs Were Updated

- Summary: validation found that a check of how pixels fit passes under an emulated scale and fails
  at a real one. That rule, and where the probe for the chat lives, are now written down.
- Why this should live in long-lived project docs: every later layout check meets the same trap.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `TESTING.md` | New testing rule | `Updated` (on the branch) | Rule 16, written by API/E2E |
| `TEST-CATALOG.md` | New probe | `Updated` (on the branch) | `app-pages` now names the SDK's chat |
| `DESIGN.md` | Whether sizing by rows is a project rule | `No change` | The change is local to one box; no rule of the project's structure changed |
| `RELEASE.md` | Releases follow this merge | `No change` | Its steps cover the release and the SDK publish |
| `autobyteus-application-frontend-sdk/README.md` | Describes the chat panel | `No change` | Does not describe how the box is sized |
| `docs/custom-application-development.md` | SDK versions | `No change` now | The 0.6.1 row is added by the SDK release step |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` | New rule 16 | Prove a fit of pixels at a real scale, with drawn scrollbars | An emulated scale does not round as a real one does |
| `TEST-CATALOG.md` | Group description | `app-pages` covers how the SDK's chat looks and dictates | So a change to the chat selects these tests |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Checking a fit of pixels | Emulated scale hides rounding faults | `code-review-report.md`, `api-e2e-execution-coverage-report.md` | `TESTING.md` Rule 16 |

The reason for sizing by rows is written beside the code in `agent-chat-view.ts`.

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Box height taken from the measured text height | Number of rows; the browser computes the height | Comment in `agent-chat-view.ts` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the Project Task Manager's clearance for the merge into `origin/personal`
- Notes: none
