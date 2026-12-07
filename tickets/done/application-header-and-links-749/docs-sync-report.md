# Docs Sync Report — autobyteus-749

## Scope

- Ticket: `application-header-and-links-749` (autobyteus-749). `task_size` `Medium`, `architectural_risk` `High`, route Code Review.
- Trigger: code reviewer's handoff after the post-API/E2E test-code review (CRR-007, Pass).
- Bootstrap base reference: `origin/personal` @ `032c69e8e1`.
- Integrated base reference used for docs sync: `origin/personal` @ `f40cb87d18`, merged into the ticket branch as `d7633505e6`.
- Post-integration verification reference: the rerun plan in `release-deployment-report.md`; logs in `evidence/delivery/`.

## Why Docs Were Updated

- Summary: implementation's docs pass covered the web docs, the application developer guide, the glossary and the node access model. The server module docs that list the application REST routes, the global database's tables and what a catalog transition cleans up did not yet mention the link-settings route, the owner-only actions or link trust.
- Why this should live in long-lived project docs: they are where a reader looks for the node's application routes, stored records and clean-up rules.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `docs/custom-application-development.md` | Developer guide: link support, page isolation, the Reload action | `Updated` | Implementation's "Links to outside sites" section matches the code and the validated behavior. One sentence about where Reload page is, now that the bar is gone |
| `autobyteus-web/docs/applications.md` | Header, controls, Full screen, link flow | `No change` | Implementation's text matches the screenshots and probe results |
| `autobyteus-web/docs/application-bundle-iframe-contract.md` | The new page event | `No change` | Updated by implementation |
| `autobyteus-web/docs/electron_packaging.md` | The moved link module and new channel | `No change` | Updated by implementation; no doc still names `electron/extensions/externalLinkIpc` |
| `autobyteus-web/docs/workspace_layout.md` | Full screen presentation | `No change` | Still true (`application_full_screen`) |
| `GLOSSARY.md` | Controls menu, Full screen | `No change` | Updated by implementation |
| `autobyteus-server-ts/docs/design/node_access_model.md` | Owner-only application actions (NA-7, NAS-63) | `No change` | Updated by implementation |
| `autobyteus-server-ts/docs/modules/application_backend_api_gateway.md` | Application REST routes | `Updated` | Owner-only statement and the link-settings route |
| `autobyteus-server-ts/docs/modules/applications.md` | Configuration clean-up, application records | `Updated` | New section "Outside Links"; link trust named with the secrets clean-up |
| `autobyteus-server-ts/docs/modules/application_orchestration.md` | The global database | `Updated` | Link trust record and its two writers |
| `autobyteus-server-ts/docs/modules/application_storage.md` | Global database table list | `Updated` | The list named one of its four tables |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Project rule files | `No change` | None describes the changed behavior. API/E2E's proposed narrowing of the phone-probe rule is FU-749-08, not edited here |
| `docs/design-cases.md` | Merge conflict: two cases numbered 42 | `Updated` | By the file's own numbering rule, this ticket's case is now Case 44, with "Cited as Case 42 in autobyteus-749's records" |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/application_backend_api_gateway.md` | Addition | Which application routes are owner actions (403 for a paired phone) | REQ-008 |
| `autobyteus-server-ts/docs/modules/applications.md` | Addition | "Outside Links": record T, the route's contract (404, 400), forgetting on every committed transition | REQ-007, SR-010 |
| `autobyteus-server-ts/docs/modules/application_orchestration.md` | Addition | Record T in the global database | REQ-007 |
| `autobyteus-server-ts/docs/modules/application_storage.md` | Correction | All four global tables listed | The ticket added the fourth |
| `docs/custom-application-development.md` | Correction | **⋯** → **Reload page** is on the application's row under Applications or its strip tile | REQ-002 |
| `docs/design-cases.md` | Merge resolution | Case 42 → Case 44 | Two tickets took number 42 |
| `docs/custom-application-development.md` | Addition, in the SDK release commit `7a9c21cd19` | Compatibility row for SDK 0.1.2; "Links to outside sites" names SDK 0.1.2 and AutoByteus 1.5.15-beta.14 | The release steps; the versions were known only then |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Link trust | The node keeps only the user's "Don't ask again"; the window decides and opens | `design-spec.md`, SR-007, SR-010 | `modules/applications.md` |
| Forgetting | The catalog transition owns every clean-up for applications that leave the catalog | SR-010, CR-004 | `modules/applications.md`, `design-cases.md` Case 44 |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `ApplicationFullModeBar.vue`, `ApplicationFullScreenControl.vue`, "Back to AutoByteus" | The controls menu on the running row and strip tile; the screen's own full screen | `autobyteus-web/docs/applications.md`, `GLOSSARY.md` |
| `electron/extensions/externalLinkIpc.ts` | `electron/links/externalLinkIpc.ts` | `autobyteus-web/docs/electron_packaging.md` |

A search of all Markdown outside `tickets/` finds no mention of the removed bar, floating control or their labels.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: none; finalization and both releases are done (`release-deployment-report.md`).
- Notes: documents only; no code or test was changed by delivery.
