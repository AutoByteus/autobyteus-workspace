# Docs Sync Report: autobyteus-986

## Scope

- Ticket: autobyteus-986, the phone shows and takes over an application's computer
- Trigger: `code_reviewer`, CRR-006 Pass (the test-code review after API-REV-003)
- Bootstrap base reference: `origin/personal` `5de16f128b`
- Integrated base reference used for docs sync: `origin/personal` `adfaad8ee9`, merged as `5d51f9bb55`
- Post-integration verification reference: `release-deployment-report.md`, Initial Delivery Integration Refresh

## Why Docs Were Updated

- Summary: implementation updated the long-lived documents with the change (IR-001 to IR-003). Delivery read their whole diff against the integrated base and found it in line with the code and the evidence. Delivery itself changes one line at the SDK release: it names the SDK and AutoByteus versions.
- Why this should live in long-lived project docs: the change widens what a paired phone may reach (node access model), extends the published page contract and SDK, and renames the phone's viewer.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules | `No change` | No rule changes |
| `TESTING.md` | Testing guide | `No change` | No command or group rule changes |
| `TEST-CATALOG.md` | Test groups | `Updated` | By API/E2E and implementation; `pnpm check:test-catalog`: 3758 files, 80 groups, OK |
| `RELEASE.md` | Release guide | `No change` | Used as it stands |
| `autobyteus-server-ts/docs/design/node_access_model.md` | What a phone may reach | `Updated` | NA-7, NAS-69, NAS-71, NAS-73, the page-token section |
| `autobyteus-server-ts/docs/features/remote_access.md` | The phone list | `Updated` | |
| `autobyteus-server-ts/docs/modules/computers.md` | Computer routes | `Updated` | |
| `autobyteus-server-ts/docs/modules/application_communication_model.md` | Page mechanisms | `Updated` | |
| `autobyteus-web/docs/remote_access.md` | The phone's viewer | `Updated` | Both targets, two fingers, keyboard, what stays refused |
| `autobyteus-web/docs/application-bundle-iframe-contract.md` | Page contract | `Updated` | The computer viewer message pair |
| `autobyteus-web/docs/applications.md` | Applications on the phone | `Updated` | |
| `docs/custom-application-development.md` | Application authors | `Updated` | Version names follow at the SDK release |
| `autobyteus-application-frontend-sdk/README.md`, `applications/computer-desk/README.md` | Public SDK and sample | `Updated` | |
| `GLOSSARY.md` | New term | `Updated` | Desktop viewer |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `docs/custom-application-development.md` | At the SDK release commit | The 0.8.0 compatibility row and note; "Phone versions" names SDK 0.8.0 and its minimum AutoByteus | The versions exist only after the beta |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A phone and computers | Only the computers the open application's own agents created, through that application's page | `requirements-doc.md` DEC-001 | `node_access_model.md`, `computers.md` |
| Page and host viewer | An older page or host never exchanges the messages, so the contract stays `4` | `design-spec.md`, Data Contract | `application-bundle-iframe-contract.md` |
| Phone keyboard and two fingers | noVNC's focus is off while the keyboard field has it; a two-finger gesture never clicks | `implementation-handoff.md` | `autobyteus-web/docs/remote_access.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `MobileNodeDesktop*`, `mobile.nodeDesktop.*` | `MobileDesktopViewer*`, `mobile.desktopViewer.*` | `GLOSSARY.md`, `autobyteus-web/docs/remote_access.md`; `git grep` finds no old name outside `tickets/` |
| "An application page's computers are the owner's only" | The owner and, with the page pass, a paired phone | `node_access_model.md`, `remote_access.md` (server and web) |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, merge into `personal`, release the beta and the SDK
- Notes: the CR-005 listener is explained beside the code; no document needs it.
