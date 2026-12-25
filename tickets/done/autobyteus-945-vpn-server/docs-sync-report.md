# Docs Sync Report — autobyteus-945, AutoByteus VPN

## Scope

- Ticket: autobyteus-945, AutoByteus VPN
- Trigger: delivery after CRR-008 (source review and API/E2E passed; no durable test changed)
- Bootstrap base reference: `personal` at `480382a1bb` (merge base of the ticket branch at delivery start)
- Integrated base reference used for docs sync: `origin/personal` `250b265b04`, merged as `83958f1eb6`
- Post-integration verification reference: release/deployment report, "Rerun plan for the integrated base commits"

## Why Docs Were Updated

- Summary: the ticket's own documents already describe the new behavior. Five places still listed the networks a node
  admits, or the ways a phone connects, without AutoByteus VPN, and the release guide had no section for the new program.
- Why this should live in long-lived project docs: a reader choosing a network, setting up a phone or releasing the
  program starts in these files.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `docs/private_vpn.md` (new in the ticket) | owner's guide | No change | read in full against the evidence; "macOS may ask again after an update" is cautious: API-34 and API-36 saw no second question |
| `GLOSSARY.md` | terms | No change | updated by the ticket; combines cleanly with the base's Token Usage terms |
| `autobyteus-server-ts/docs/modules/{extensions,private_network}.md`, `docs/design/node_access_model.md` | contract, module, access rules | No change | updated by the ticket; contract version 6 still matches the base (base supports 1 to 5) |
| `autobyteus-web/docs/{remote_access,settings}.md` | Phone Setup, settings | No change | updated by the ticket |
| `autobyteus-server-ts/docker/README.md`, `autobyteus-android/README.md`, `autobyteus-ios/README.md` | launcher command, phone apps | No change | updated by the ticket; `vpn` and `--tag` checked against the launcher |
| `README.md` | product overview, Phone Access | Updated | |
| `docs/android_mobile_access.md` | admitted networks | Updated | |
| `autobyteus-server-ts/README.md` | admitted networks | Updated | |
| `autobyteus-server-ts/docs/features/remote_access.md` | admitted networks | Updated | |
| `docs/ios_mobile_access.md` | iPhone guide | No change | a Tailscale guide; its address ranges include the VPN's `10.0.0.0/8` |
| `DESIGN.md` | design rules | No change | the extension-contract exception covers version 6 without new wording |
| `TESTING.md` | test commands | No change | no new test layer or command in this repository; `check:test-catalog` passes |
| `RELEASE.md` | release steps | Updated | |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `README.md` | overview | AutoByteus VPN named among the networks and in Phone Access | it is a new way to connect nodes and phones |
| `docs/android_mobile_access.md` | correction | AutoByteus VPN among the admitted networks | the sentence listed them as complete |
| `autobyteus-server-ts/README.md` | correction | same | same |
| `autobyteus-server-ts/docs/features/remote_access.md` | correction | same, with a link to the module section | same |
| `RELEASE.md` | new section "AutoByteus VPN program" | how to finalize and release the program, the release order, the launcher's `vpn` publication | implementation handoff: the guide had no section; delivery owns it |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Release order of the VPN | program before pins, app before catalog, tag in the session of the merge | `design-spec.md` "Release order" | `RELEASE.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Relay address ranges as Tailscale constants; the one-argument `isPrivateNetworkAddress` | the provider reports its `range` | `private_network.md`, `extensions.md` (updated by the ticket) |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: program release, checksum pins, AutoByteus beta, package and catalog
- Notes: `README.md`, `docs/android_mobile_access.md`, `autobyteus-server-ts/README.md` and the backend's
  `remote_access.md` changed after the last validation; documents only, no build input.
