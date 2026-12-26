# Docs Sync Report — autobyteus-951, connecting a phone over AutoByteus VPN

## Scope

- Ticket: autobyteus-951
- Trigger: delivery after CRR-005 (source review and API/E2E passed; API/E2E changed no durable test)
- Bootstrap base reference: `personal` `422c4228d3` (the base merged and validated by the ticket)
- Integrated base reference used for docs sync: `origin/personal` `41c3abd729`, merged as `2cf0e04a0d`
- Post-integration verification reference: release/deployment report, "Initial Delivery Integration Refresh"

## Why Docs Were Updated

- Summary: the ticket's own documents already describe the new path. The release guide's VPN section still named
  contract version 6 for the app that goes out before the package, and did not say that the package and catalog follow
  the app at once when the app needs a newer extension.
- Why this should live in long-lived project docs: the next VPN release reads the order there.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `docs/private_vpn.md` | owner's guide (REQ-009) | No change | updated by the ticket; "Add a phone" and "When a device does not connect" agree with the evidence |
| `GLOSSARY.md` | terms | No change | updated by the ticket (*Added phone*) |
| `autobyteus-server-ts/docs/modules/{extensions,private_network}.md` | contract, module | No change | updated by the ticket; contract version 9 |
| `autobyteus-web/docs/{remote_access,settings}.md` | Phone Setup, settings | No change | updated by the ticket |
| `autobyteus-android/README.md`, `autobyteus-ios/README.md` | phone apps | No change | updated by the ticket |
| `README.md`, `docs/android_mobile_access.md`, `docs/ios_mobile_access.md`, `autobyteus-server-ts/README.md` | mention phone access or the VPN | No change | they name the VPN or private networks only in general; none says where a WireGuard code is shown |
| Extension `README.md`, program `README.md` | release order, program | No change | updated by the ticket; the order there names contract version 9 and `vpn-v0.2.0` |
| `DESIGN.md`, `TESTING.md` | rules, test commands | No change | no new rule, layer or command |
| `RELEASE.md` | release steps | Updated | |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `RELEASE.md`, "AutoByteus VPN program" | correction | "contract version 6" replaced by "the package's extension contract version"; added that the package and catalog follow the app at once when the app needs a newer extension | the number was out of date; design, release order step 4 |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| App before package | between the two, a VPN owner is told to update and finds no update | `design-spec.md` "Release order" | `RELEASE.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Phone Setup makes and shows the WireGuard code; `POST /rest/private-network/phones`; the role action `addPhone` | the extension's page adds the phone and draws the code; `ctx.privateNetwork.phoneAdded` | `extensions.md`, `private_network.md`, `docs/private_vpn.md`, web `remote_access.md` (updated by the ticket) |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: program release, checksum pins, AutoByteus beta, package and catalog
- Notes: `RELEASE.md` changed after the last validation; a document only.

## Second Round (`DR-002`, the release fix)

- autobyteus-extensions `TESTING.md`: `Updated`. API/E2E added "download first, then fake `setTimeout`" and to test with
  the release job's Node version (reviewed, CRR-006). The review noted that the job takes the Node 22 the runner holds,
  not the newest; delivery corrected that sentence (`6fe6c33`).
- autobyteus-extensions `RELEASE.md` and `README.md`: `No change`; the package and catalog steps and the VPN's order
  matched this release.
- `release-notes.md`: the version is 1.1.1.
