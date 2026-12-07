# Docs Sync Report: autobyteus-738 (ios-1515-demo-fixes-738)

## Scope

- Ticket: Project Task `autobyteus-738` (`Medium` / `Low`, direct route; review documents `N/A — not applicable`)
- Trigger: API/E2E `Pass` (API-REV-001) from `/api_e2e_engineer`, 2026-12-07
- Bootstrap base reference: `origin/personal` (`solution-handoff.md`), refreshed by implementation to `127bc64358` (merge `8bb13c28c3`)
- Integrated base reference used for docs sync: `origin/personal` `127bc64358`, still its tip at delivery
- Post-integration verification reference: not needed; the branch was already current

## Why Docs Were Updated

- Summary: the ticket changes three things the long-lived phone docs describe. The phone's run bar can now say "Not reachable". The phone's text fields and keyboard follow a 16 px rule and a scroll restore. The iOS demo node serves a member's own stream and the paged Messages answer.
- Why this should live in long-lived project docs: each is a rule a later change can break without noticing (a 15 px field zooms again; a new way the phone opens something leaves the demo behind, as D-4 did).

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/remote_access.md` | The phone's screens, UX contract, demo build and live streams | Updated | |
| `autobyteus-web/docs/agent_execution_architecture.md` | "Live Run Stream Reconnection" and member streams | Updated | One older sentence in that section is stale about behavior this ticket does not change: FU-738-005 |
| `docs/ios_mobile_access.md` | Lists the simulator smoke scenarios | Updated | |
| `autobyteus-ios/README.md` | Smoke list | No change | Already updated by implementation |
| `autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md` | Member stream contract the demo now follows | No change | The node's behavior is unchanged |
| `autobyteus-web/docs/chat.md`, `autobyteus-web/docs/agent_artifacts.md` | Composer and member streams | No change | Desktop composer and member-stream behavior unchanged |
| `docs/android_mobile_access.md`, `autobyteus-android/README.md` | The Android app loads the same `/mobile` | No change | No native or inset behavior changed (API-08) |
| `DESIGN.md` | Project design rules | No change | Nothing it describes changed |
| `TESTING.md` | Testing guideline | No change | Project rule file; proposals below |
| `RELEASE.md` | Release guide | No change | Nothing about finalization or release changed |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/remote_access.md` | Behavior and rules | Run screen: "Not reachable" bar. Mobile UX Contract: text fields at least 16 px, `--composer-font-size`, pinch zoom kept, scroll restore. Demo build: member streams and Messages answer as the node's. Live run streams: when "Not reachable" shows and when it does not | REQ-001, REQ-003, REQ-005..007 |
| `autobyteus-web/docs/agent_execution_architecture.md` | Ownership | `AgentRunStreamReconnection` alone writes `agentRunStreamReachabilityStore`; the rule it applies | REQ-007 |
| `docs/ios_mobile_access.md` | Smoke scenarios | A Team, a member and an Org open in the demo | REQ-002 |
| `tickets/done/ios-1515-demo-fixes-738/probe-rerun-guide.md` (ticket supplement) | Corrections | The re-check's corrections written into the steps, and the guide points at the probe copies the re-check ran | AC-014 asks for corrections **in the guide**; they were only in the validation report. A later pre-submission Task follows this guide, and the 734 original check probe fails on a folded Team |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Focus zoom on iOS | A phone text field under 16 px zooms the page and the zoom stays; the viewport keeps pinch zoom | requirements DEC-002, DEC-003; investigation-notes D-1 | `remote_access.md`, Mobile UX Contract |
| Demo as a stand-in node | The demo must answer the paths the phone takes as a node does, in the same change | investigation-notes D-4, D-3 | `remote_access.md`, The demo build |
| Reachability fact | One writer, counted from the second loss since bind | design-spec DS-004/005, DEC-005 | `agent_execution_architecture.md`, `remote_access.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The demo's refusal of every member on `/ws/agent/` | The node's member-stream answers | `remote_access.md`, The demo build |
| `pastParticipants` in the demo's Messages | The paged contract (`counterparts`, `hasMore`) | `remote_access.md`, The demo build |

## Proposed Project Guide Fixes (not applied: rule files need the user's agreement, and the ticket's scope excludes them)

1. `TESTING.md`, "Browser probes": before a probe case counts as passed, check that every assertion has a subject. Two of API/E2E's checks first passed on nothing (a mirror that was not rendered; a connection blip with no proof it reached the streams).
2. API/E2E's two store-screenshot points (en-US simulator, `transpose=2` for iPad) are written into the ticket's probe guide. If they should hold for every iOS store capture, their durable home is `autobyteus-ios/README.md` or `TESTING.md`.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification record, then repository finalization
- Notes: docs only; no product or test file changed by delivery
