# Docs Sync Report: autobyteus-784, part A

## Scope

- Ticket: `autobyteus-784-ios-release-tests` (task size `Medium`, architectural risk `Low`, direct route)
- Trigger: API/E2E `Pass` (API-REV-001), handoff from `/api_e2e_engineer`
- Bootstrap base reference: `origin/personal` `402992cdf6`
- Integrated base reference used for docs sync: `origin/personal` `6da057ab33`, merged as `451c891b3c`
- Post-integration verification reference: `release-deployment-report.md`, "Rerun plan"

## Why Docs Were Updated

- Summary: the implementation had already brought `autobyteus-ios/README.md` and `docs/ios_mobile_access.md` in line. Delivery added one line to `RELEASE.md`'s iOS workflow reference, which describes what `build-ios` does and did not yet mention the simulator boot or the one second run.
- Why this should live in long-lived project docs: whoever reads a release run must know that a warning about a second run is expected behaviour and what still makes the job red.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-ios/README.md` | Simulator boot, second run, test limits, test switches | `No change` | Updated by implementation; read against the diff, accurate |
| `docs/ios_mobile_access.md` | Smoke behaviour, contract check | `No change` | Updated by implementation; accurate |
| `RELEASE.md` | iOS workflow reference; failure triage | `Updated` | One descriptive line; no rule or policy changed |
| `TESTING.md` | iOS layer, Rules 9 and 12 on reruns | `No change` | The iOS layer points to the README. Rule 12 refuses rerunning "until it passes"; this is one run of a test XCTest never started (requirements DEC-001) |
| `DESIGN.md` | Build-step and gate rules | `No change` | Nothing it describes changed |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `RELEASE.md` | Factual line in the iOS workflow reference | `build-ios` waits for the simulator to boot; when the UI smoke runs a test a second time, and what stays red | The workflow this ticket changed is described there |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| One second run for launches XCTest could not do | Only those two messages, only when nothing else failed, visibly reported | `requirements-doc.md` REQ-005, DEC-001; `design-spec.md` | `autobyteus-ios/README.md` (implementation), `RELEASE.md` |
| One wait limit for things that must happen | `AutoByteusTestSupport/TestLimits.swift` | `design-spec.md` | `autobyteus-ios/README.md` (implementation) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Inline `simctl boot` in the smoke script; no boot step before the core tests | `autobyteus-ios/scripts/boot-ios-simulator.sh`, called by both | `autobyteus-ios/README.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, commit, push, merge into `personal`
- Notes: none
