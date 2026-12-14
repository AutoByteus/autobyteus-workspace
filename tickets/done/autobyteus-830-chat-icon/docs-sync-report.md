# Docs Sync Report — autobyteus-830

## Scope

- Ticket: autobyteus-830 (icon-only chat button, no grey title line, one-line chat hint); SR-001..SR-003.
- Trigger: API/E2E pass (API-REV-001); direct route (`task_size` Small, `architectural_risk` Low).
- Bootstrap base reference: AutoByteus `origin/personal` @ `cc354be40b`; Lead Radar `origin/main` @ `245a813`.
- Integrated base reference used for docs sync: `origin/personal` @ `a6116f224e` (merge `b5e54a5f91`); Lead Radar `main`
  unchanged at `245a813`.
- Post-integration verification reference: `release-deployment-report.md`, "Initial Delivery Integration Refresh".

## Why Docs Were Updated

- Summary: implementation updated the chat-panel paragraph of the custom application guide, and Lead Radar's README
  names the button. Delivery found those accurate against the code. Version-specific lines (the SDK compatibility row,
  Lead Radar's "1.2.x requires" line) are written at their release steps, after the versions exist. Those steps are done:
  see "Docs Updated".

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `docs/custom-application-development.md` (chat panel, versions) | Describes the launcher and the SDK versions | Updated (by implementation; delivery at the SDK release) | Matches `agent-chat-view.ts`; 0.4.2 compatibility row added |
| `autobyteus-application-frontend-sdk/README.md` | Names the chat panel | No change | Does not describe the button's look |
| `autobyteus-server-ts/docs/modules/application_listing.md` | SR-003 depends on `minimumAutoByteus` | No change | Already says the field only labels cards and never replaces the compatibility check |
| AutoByteus `DESIGN.md`, `RELEASE.md` | Project rules | No change | The releases followed `RELEASE.md` as written |
| AutoByteus `TESTING.md` | The SDK dry run caught a test that depended on a value the release rewrites | Updated (by API/E2E) | Rule 15 |
| `AutoByteus/autobyteus-applications` `README.md` | Describes `minimumAutoByteus` | Updated at the listing release | It said the label comes from the SDK table; it names the oldest AutoByteus that runs the version (SR-003) |
| Lead Radar `README.md` | Names the button and Stop | Updated (by implementation); "Install" version line updated at release | |
| Lead Radar `DESIGN.md`, `TESTING.md` | Project rules | No change | |
| Lead Radar `RELEASE.md` | Followed for 1.2.1 | Needs follow-up | It still calls the repository private; it is public (`follow-ups.md` FU-003) |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `docs/custom-application-development.md` | Behavior | Launcher described as a round chat button whose label is its name and tooltip | UC-001 |
| Lead Radar `README.md` | Behavior | "chat button" instead of "Chat with the agent"; **Stop** instead of "the round button" | The launcher is now the round button |
| `docs/custom-application-development.md` | Version | 0.4.2 row (contracts 5/7/7/1, minimum `1.5.17-beta.1`) and its one-line note | SDK release |
| `TESTING.md` | Rule 15 | A test never depends on a value a release rewrites | Release failure of run `49203775253` |
| Lead Radar `README.md` | Version | Install lines name 1.2.1 | Lead Radar release |
| Listing `README.md` | Correction | What `minimumAutoByteus` means | SR-003 |

## Durable Design / Runtime Knowledge Promoted

`None`: no design or runtime knowledge beyond the two updates above.

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Worded pill launcher | Round icon button | `docs/custom-application-development.md` |
| Lead Radar's "Runs on your own runtime · nothing is posted" line | Nothing | — (no doc quoted it) |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: none for docs; both repositories are finalized and the releases of REQ-006 are done.
