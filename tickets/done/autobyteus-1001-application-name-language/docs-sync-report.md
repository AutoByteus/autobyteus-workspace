# Docs Sync Report

## Scope

- Ticket: autobyteus-1001, an application's name in the user's language. `task_size=Medium`, `architectural_risk=High`, reviewed route.
- Trigger: test-code review passed (CRR-004).
- Bootstrap base reference: `origin/personal` `1b88350f44`
- Integrated base reference used for docs sync: `origin/personal` `7abdcc0a10` (merge `99dbf87a91`)
- Post-integration verification reference: `release-deployment-report.md`, Initial Delivery Integration Refresh

## Why Docs Were Updated

- Summary: implementation had already written the long-lived docs; delivery checked them against the merged code and added one pointer to the new probes.
- Why this should live in long-lived project docs: the next change to these names needs to know which check walks them.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `docs/custom-application-development.md` | The developer's contract for `translations` (AC-011) | `No change` | Names no version, because no release has the feature yet; the SDK release adds its version row. Merged with the 0.9.1 lines of the base without conflict |
| `GLOSSARY.md` | New words "Manifest name", "Shown name" | `No change` | |
| `autobyteus-web/docs/applications.md` | Where the web names applications | `Updated` | The probe pointer below |
| `autobyteus-web/docs/agent_management.md` | Search by either name | `No change` | |
| `autobyteus-server-ts/docs/modules/applications.md`, `application_listing.md` | Manifest key, GraphQL, removed fields | `No change` | |
| `autobyteus-application-sdk-contracts/README.md` | The parser | `No change` | |
| `autobyteus-application-devkit/README.md` | `release` and `validate` | `Updated` | By implementation: the listing entry's `translations` and the check |
| `DESIGN.md` | Principles | `No change` | |
| `docs/design-cases.md` | Case added with the design | `Updated` | In the merge: the base's new case keeps number 92, this ticket's is now 93. The ticket's earlier documents call it 92 |
| `TEST-CATALOG.md` | A test file moved | `Updated` | By implementation: the emptied `app-catalog` folder line removed; the catalog check passes |
| `TESTING.md` | New probe and phone case | `No change` | It does not list single probes. The heap limit of the web typecheck is FU-004 |
| `RELEASE.md` | Finalization | `No change` | |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/applications.md` | One sentence | Names `application-name-language-probe.mjs` (`pnpm test:e2e:application-name-language`) and the phone case `MSP-1001-1` | The doc names the probe of its other features the same way |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Shown name against manifest name | The web computes the shown name; records and the page's start data keep the manifest's | `design-spec.md` | `GLOSSARY.md`, `autobyteus-web/docs/applications.md`, server `applications.md` (by implementation) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `writable` and `bundleResources` on the GraphQL type `Application` | Nothing: no screen read them; the node keeps `bundleResources` for its own services | `autobyteus-server-ts/docs/modules/applications.md` |
| `applicationListingTextOf` | `applicationTextOf` (`utils/application/applicationText.ts`) | `autobyteus-web/docs/applications.md` |

A search of the long-lived docs for the removed names found no stale statement.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: repository finalization, no release.
