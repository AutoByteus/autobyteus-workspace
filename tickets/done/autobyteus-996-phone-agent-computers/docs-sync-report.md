# Docs Sync Report: autobyteus-996

## Scope

- Ticket: autobyteus-996-phone-agent-computers
- Trigger: `/code_reviewer`, CRR-002 Pass
- Bootstrap base reference: `origin/personal` `aae0b37b50`
- Integrated base reference used for docs sync: `origin/personal` `1b88350f44`, merged as `512b30c7e1`
- Post-integration verification reference: the rerun plan in `release-deployment-report.md`

## Why Docs Were Updated

- Summary: the iPhone guide listed the phone's run screen views without Computers, while the Android guide was updated.
- Why this should live in long-lived project docs: both apps show the same phone screens, and each guide says what they are.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `docs/ios_mobile_access.md` | the phone's run screen views | `Updated` | |
| `docs/android_mobile_access.md`, `autobyteus-web/docs/remote_access.md`, `autobyteus-web/docs/terminal.md`, `autobyteus-web/docs/workspace_layout.md` | what the phone and the card show | `No change` | already updated by the implementation |
| `autobyteus-server-ts/docs/design/node_access_model.md`, `autobyteus-server-ts/docs/features/remote_access.md`, `autobyteus-server-ts/docs/modules/{computers,node_desktop,extensions,agent_tools,run_events}.md` | what a phone may call | `No change` | already updated by the implementation |
| `docs/custom-application-development.md` | builders' guide: the removed reason | `No change` | the text is updated; the compatibility row and version text come with the SDK release |
| `docs/design-cases.md`, `GLOSSARY.md` | design record, words | `No change` | already updated by the implementation |
| `autobyteus-android/README.md`, `autobyteus-ios/README.md` | "Computers view" full screen | `No change` | still true |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | project rules | `No change` | nothing they describe changed |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `docs/ios_mobile_access.md` | correction | Computers added to the run screen's views, with what it lists and what the demo node shows | it was incomplete |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| What a paired phone may do with computers | list, watch, control and Start; every other change stays the owner's | `requirements-doc.md`, `design-spec.md` | `autobyteus-server-ts/docs/design/node_access_model.md` (NAS-69, already there) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The phone's Computers as the node desktop only, on nodes that have one | Computers for every run on the paired node, with the node desktop as one row | `autobyteus-web/docs/remote_access.md` |
| The card button's word "Open computer" | **Open**; its accessible name stays "Open computer" | `autobyteus-web/docs/workspace_layout.md`, `GLOSSARY.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, then finalization
- Notes: CR-001 (an outdated comment in the frontend SDK, `Low`) and CR-002 (use case numbers in a phone test header, `Low`) are source, not docs; they stay open.
