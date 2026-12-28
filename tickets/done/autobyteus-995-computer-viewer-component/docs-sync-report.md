# Docs Sync Report: autobyteus-995

## Scope

- Ticket: autobyteus-995-computer-viewer-component
- Trigger: `/code_reviewer`, CRR-002 Pass
- Bootstrap base reference: `origin/personal` `cd65def067`
- Integrated base reference used for docs sync: the same; the base had not advanced
- Post-integration verification reference: N/A, nothing was integrated

## Why Docs Were Updated

- Summary: two web docs named only Take over and a tap on the picture as what opens the phone's viewer. **Maximize** of the SDK's computer viewer opens it too.
- Why this should live in long-lived project docs: they are the record of how an application's computer behaves on the phone.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `docs/custom-application-development.md` | builders' guide | `No change` | the implementation put the viewer first; the compatibility row and version text come with the SDK release |
| `autobyteus-application-frontend-sdk/README.md`, `GLOSSARY.md`, `applications/computer-desk/README.md`, `autobyteus-web/docs/application-bundle-iframe-contract.md`, `autobyteus-server-ts/docs/modules/application_communication_model.md` | the new entry | `No change` | already updated by the implementation |
| `autobyteus-web/docs/applications.md` | phone, Computers | `Updated` | |
| `autobyteus-web/docs/remote_access.md` | phone, an application's computer | `Updated` | |
| `TEST-CATALOG.md` | new browser probe | `No change` | updated by the implementation |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | project rules | `No change` | nothing they describe changed |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/applications.md` | correction | Maximize of the SDK's computer viewer also opens the phone's viewer, in View only | it was incomplete |
| `autobyteus-web/docs/remote_access.md` | correction | the same; and "without the viewer messages" now says which viewer, since "computer viewer" names the SDK's part | it was incomplete and ambiguous |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| One owner of who has control | an application places the viewer and copies no mode; control taken inside the phone's own viewer is not reported to the page | `design-spec.md` | `docs/custom-application-development.md`, `GLOSSARY.md` (already there) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Computer Desk's own buttons, mode and end messages | the SDK's computer viewer | `applications/computer-desk/README.md` |
| Internal name `application-computer-viewer.ts` | `host-computer-viewer.ts` | `GLOSSARY.md` (what "computer viewer" now means) |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, then finalization
- Notes: CR-001 (two outdated source comments in the frontend SDK, `Low`) is source, not docs; it stays open.
