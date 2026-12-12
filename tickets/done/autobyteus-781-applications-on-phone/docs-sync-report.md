# Docs Sync Report — autobyteus-781

## Scope

- Ticket: autobyteus-781 — Applications on the phone (Project Task autobyteus-781)
- Trigger: `/code_reviewer` handoff after CRR-002 (source, IR-002 Pass) and CRR-003 (test code, Pass); API/E2E API-REV-001 Pass at 95%
- Route: `Code Review` (`task_size` Large, `architectural_risk` High; architecture review ARCH-REV-001..003)
- Bootstrap base reference: `origin/personal` `0444abdec0`
- Integrated base reference used for docs sync: `origin/personal` `39125aaa9d` (16 commits: autobyteus-790's Windows start fix and its records, the autobyteus-774 delivery records), merged into the ticket branch at `daeb843e32`
- Post-integration verification reference: the rerun plan in `release-deployment-report.md` (Initial Delivery Integration Refresh), logs in `evidence/delivery/RR-1..RR-3`; all pass

## Why Docs Were Updated

- Summary: implementation already wrote the node's half (`node_access_model.md` NA-7, NA-8 and NAS-63, NAS-72..NAS-76; server `applications.md`; `GLOSSARY.md`: phone page pass, node instance ID). Delivery read them against the integrated code and found that the docs of the surfaces beside them still said the phone cannot use applications: the server's route policy list, the gateway's owner-only list, and both web docs. It fixed those and added the web's description of the phone's Applications screens, so a reader who changes a phone application screen or the phone route list finds what the ticket decided.
- Why this belongs in long-lived docs: the phone page pass, the phone's route list (which a new phone WebSocket must be added to), the secret refusal on phone saves, the running feed's `nodeInstanceId` and the phone's screens are boundaries later tickets build on.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules (rule 9 on published contracts; the access rules) | No change | The ticket applies the node-access rules through `node_access_model.md`; the running feed frame gains one field (additive) and no published contract changes. No rule is wrong or missing. |
| `TESTING.md` | Project testing guideline | No change | The ticket's checks follow it (the node request gate and shared harness changed, so the whole server E2E ran; the phone probe for the phone bundle; the real apps for the page in a WebView). The code reviewer's one observation, the node starter for the iOS test living in ticket evidence, is allowed by "Temporary ticket-owned automation does not require a new global package command". Not a guide gap. |
| `RELEASE.md` | Project release guide | No change | Nothing the ticket did makes a sentence wrong. Proposed fixes from this delivery are in `release-deployment-report.md` (Proposed guide fixes). |
| `autobyteus-server-ts/docs/design/node_access_model.md` | The ticket's own: NA-7, NA-8 reworded; NAS-63 narrowed; NAS-72..NAS-76 added; the Application pages section | No change | Read against `node-route-permissions.ts`, `application-page-tokens.ts` and the E2E receipts (OA-01, OA-02); the paragraphs agree with the code and with CR-005's correction (only the page's `ui/` files carry `no-referrer`). |
| `autobyteus-server-ts/docs/modules/applications.md` | The ticket's own: phone `PUT` secret refusal, ensure-ready for phones, running feed and `nodeInstanceId` | No change | Agrees with the code and with OA-01/OA-02. |
| `GLOSSARY.md` | The ticket's own: Phone page pass, Node instance ID | No change | Both terms are used as the code uses them. |
| `autobyteus-server-ts/docs/features/remote_access.md` | Route Permissions and the phone WebSocket route list | Updated | The "What a phone may do inside them is slice 2" sentence and the `PHONE_WEBSOCKET_ROUTES` list were stale. The list now matches `node-route-permissions.ts`: four routes added by this ticket and two (`/ws/run-status`, `/ws/peer-run/...`) that older tickets added without updating the list. |
| `autobyteus-server-ts/docs/modules/application_backend_api_gateway.md` | The REST section says starting and configuring are owner actions | Updated | Starting (`ensure-ready`) and saving configuration (secrets excepted) are the phone's since this ticket; stop, reload and link settings stay the owner's (NAS-63, NAS-75). |
| `autobyteus-web/docs/applications.md` | Always On says the phone hides Applications; the full-mode host says the phone does not keep the feed | Updated | Both sentences corrected; a new section "Applications On The Phone (autobyteus-781)" describes the screens, the reused owners, the pass in the address, not-set-up and Configure, restart and stop, what stays on the computer and the tests. |
| `autobyteus-web/docs/remote_access.md` | Phone screens list and "Mobile Capability Gating" | Updated | Added the Applications screen to the Screens list; the WebSocket surface sentence and the unsupported-surfaces list no longer say application WebSockets and application iframes are refused. |
| `docs/custom-application-development.md`, SDK READMEs | The ticket changes no SDK contract | No change | The base's SDK 0.2.0 row came with the merge. A phone is another client of the same page; an application author changes nothing. |
| `docs/ios_mobile_access.md`, `docs/android_mobile_access.md` | Native shells | No change | No native change (the design's escalation trigger did not fire). |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | Changed on the merge | No change | The base's autobyteus-790 text; no meeting point with the ticket. |
| `ui-prototypes/mobile-pwa-navigation/experience-story.md` | Names "Application iframe surfaces are not available on mobile yet." | No change | A dated prototype record of an earlier design, not a statement about the product. |
| Docs searched for stale phone wording (`phone`/`mobile` near `applications`, `applicationIframe`, `owner windows only`, `not a phone route`, `slice 2`) across every `*.md` outside `tickets/` | Docs sync grep | Updated (the four above) | The remaining hits are the ticket's own new text and the prototype record above. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/features/remote_access.md` | Correction | A phone's page routes, ensure-ready and configuration (NAS-72..NAS-75) replace "slice 2"; `PHONE_WEBSOCKET_ROUTES` as in the code; the refused WebSockets named as they are | The list is the document a developer adds a new phone WebSocket to; it listed six routes fewer than the code |
| `autobyteus-server-ts/docs/modules/application_backend_api_gateway.md` | Correction | Owner-only actions are stop, reload and link settings; starting and non-secret configuration are open to phones | It said starting and configuring answer a phone 403 |
| `autobyteus-web/docs/applications.md` | Correction and addition | Two stale sentences; the "Applications On The Phone" section | The phone runtime no longer hides Applications and keeps the running feed |
| `autobyteus-web/docs/remote_access.md` | Correction and addition | Applications screen; the phone WebSocket surface; unsupported surfaces | It said application iframes and WebSockets are refused to a phone |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The phone page pass | An iframe cannot send the phone's header, so the phone's page path carries `pp.<deviceId>.<mac>`: one device, one application, this process, a credential form read only on page routes; revocation ends it at once | `design-spec.md` Data Contract, `investigation-notes.md` PROBE-04 | `node_access_model.md` (NA-8, NAS-72..NAS-74); `GLOSSARY.md`; `autobyteus-web/docs/applications.md` |
| What a phone may do to an application | Start and configure (never a secret); not stop, reload, link trust, computers, install | `requirements-doc.md` DEC-003, DEC-016, DEC-017 | `node_access_model.md` (NA-7, NAS-63, NAS-75); `application_backend_api_gateway.md`; `features/remote_access.md` |
| The running feed's `nodeInstanceId` | A changed value means the node restarted; only the phone acts on it; the desktop's kept page has the same gap (FU-781-02) | `design-spec.md` DS-005 | server `applications.md`; `GLOSSARY.md`; `autobyteus-web/docs/applications.md` |
| One setup sequence for two clients | The desktop panel and the phone's Configure both run `useApplicationLaunchSetup` | `design-spec.md` Task Design Health Assessment | `autobyteus-web/docs/applications.md` (Applications On The Phone) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The `applicationIframe` mobile feature gate (`utils/mobileFeatureGates.ts`, `MobileRemoteAccessShell`, `useShellPrimaryNavigation`, `ApplicationSurface`'s mobile "unavailable" branch, `ApplicationFullModeHost`'s owner-only feed) | The phone's own Applications screens; `/applications` opens `?screen=applications` | `autobyteus-web/docs/applications.md` › Applications On The Phone; `autobyteus-web/docs/remote_access.md` › Screens |
| "Starting, configuring and reloading are owner actions" for phones (NAS-63 before this ticket) | NAS-63 narrowed to stop, reload and link settings; NAS-75 for start and configure | `node_access_model.md`; `application_backend_api_gateway.md` |
| "A phone credential is refused on application WebSockets" | The three page WebSockets and the running feed are phone routes; the page's computers screens stay refused | `features/remote_access.md` (Route Permissions); `autobyteus-web/docs/remote_access.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, release notes, finalization, then the beta the founder asked for (DEC-019, `release-instructions.md`).
- Notes: problems found outside this ticket are not new: the ticket's `follow-ups.md` already holds FU-781-01..FU-781-06 (FU-781-01 went to autobyteus-782 as an urgent follow-up). The two route-list entries delivery added (`/ws/run-status`, `/ws/peer-run`) are not a follow-up: they sat in the sentence this ticket had to change, so they were corrected with it.
