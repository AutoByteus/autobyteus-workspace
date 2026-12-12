# Docs Sync Report — autobyteus-781 iOS release fix (DR-002)

## Scope

- Ticket: autobyteus-781 iOS release fix (SR-017, IR-001), inside ticket autobyteus-781 (Applications on the phone); folder `autobyteus-781-ios-smoke-fix`
- Trigger: `/api_e2e_engineer` handoff, API/E2E `API-REV-001` Pass at 96% on the direct route (`task_size` Small, `architectural_risk` Low; no architecture review, no code review)
- Bootstrap base reference: `7a2d6fab58` (the `v1.5.16-beta.5` release commit)
- Integrated base reference used for docs sync: `origin/personal` `89fd40aa70` (48 commits since the tag: autobyteus-770 T-1 and its records, and delivery's own records commit of 781), merged into the ticket branch at `5e4b69376c`, no conflicts
- Post-integration verification reference: `release-deployment-report.md` (Integration Refresh), log `evidence/delivery/RR-1-ios-static-checks.log`

## Why Docs Were Updated

- Summary: the simulator smoke now derives the real-node UI test classes it leaves out from the class names (`…RealNodeUITests`), and the README and the script header already say so (implementation, IR-001). Two long-lived docs described the old state: `docs/ios_mobile_access.md` named only the media real-node classes as outside the smoke (the line API/E2E and implementation flagged), and `autobyteus-web/docs/applications.md` named the gated `ApplicationsRealNodeUITests` without saying how the release's smoke treats it.
- Why this belongs in long-lived docs: the next person adding a real-node UI test class needs the naming rule where the tests are described; without it the same release failure comes back.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules | No change | One owner for one fact: the fix removes a second copy (the name list) rather than adding one. Nothing wrong or missing. |
| `TESTING.md` | Project testing guideline | No change | Its iOS row points to `autobyteus-ios/README.md`, which carries the rule. A proposed sentence (a UI test class that skips without its gate must be run once through the smoke script before review) is in `release-deployment-report.md` (Proposed Guide Fixes); the file is the founder's. |
| `RELEASE.md` | Project release guide | No change | No sentence became wrong. Proposed fixes stay in the beta.5 report of ticket 781 (`tickets/done/autobyteus-781-applications-on-phone/release-deployment-report.md`). |
| `autobyteus-ios/README.md` | Simulator smoke paragraph | No change (already updated by implementation) | Read against the script: leaves out `DemoIPadUITests`, `NativeMediaPlayerUITests` and every `…RealNodeUITests` class found from the class declarations; says a new real-node class must be named that way. |
| `autobyteus-ios/scripts/ios-simulator-smoke.sh` header | The script's own comment | No change (already updated by implementation) | Same convention; the two fixed exclusions keep their reasons. |
| `docs/ios_mobile_access.md` | Tests line (line 67) names which classes are outside the smoke | Updated | Added `ApplicationsRealNodeUITests` and the suffix rule. |
| `autobyteus-web/docs/applications.md` | "Applications On The Phone" Tests bullet | Updated | States that the gated iOS UI test is left out of the smoke by its name suffix, and that a new real-node class takes the same ending. |
| `autobyteus-server-ts/docs/**`, other `autobyteus-web/docs/**` | The change touches no server or web behavior | No change | The iOS smoke script is release tooling only. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `docs/ios_mobile_access.md` | Correction + convention | The Tests line adds `ApplicationsRealNodeUITests` (autobyteus-781, gated on `AUTOBYTEUS_781_REAL_NODE_*`) to the classes outside the smoke and states the suffix rule and the script's exit 2 on any other skipped test | The line was stale after IR-001 and omitted this class |
| `autobyteus-web/docs/applications.md` | Convention | One sentence in the Tests bullet: the smoke leaves the class out by its `RealNodeUITests` ending; a new real-node class takes the same ending | The doc named the class without the rule that keeps the release green |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Real-node UI test naming | A UI test class that needs a real node is named `…RealNodeUITests`; the release's simulator smoke leaves it out by that suffix, read from the class declarations, with no second list | `requirements-doc.md` (REQ-S2, DEC-S1), `design-spec.md` | `autobyteus-ios/README.md` (done by implementation), `docs/ios_mobile_access.md`, `autobyteus-web/docs/applications.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The hand-kept `-skip-testing` list of real-node classes in `ios-simulator-smoke.sh` (`NativeVideoRealNodeUITests`, `NativeMediaRealNodeUITests`) | Exclusions derived from the `RealNodeUITests` class-name suffix; only `DemoIPadUITests` and `NativeMediaPlayerUITests` stay named, each with its reason | The script header, `autobyteus-ios/README.md` (Simulator smoke), `docs/ios_mobile_access.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification from evidence (done, `handoff-summary.md`), finalization into `personal`, no tag (PM, 2026-12-12), cleanup, terminal return.
- Notes: nothing else needed docs; Android, desktop, server and SDK workflows have no such blind spot (API/E2E report, "Other Release Workflows").
