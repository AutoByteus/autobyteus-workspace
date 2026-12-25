# Investigation notes — autobyteus-951

## Bootstrap
- Task autobyteus-951, delegated by `/project_task_manager`, 2026-12-25. Worktree of `origin/personal` `5e77d09f71`, branch `codex/autobyteus-951-phone-vpn-path`; finalization target `personal`. Program and extension repositories: as finalized by autobyteus-945 (`316b242`, `3dc7559`).
- Authorities read: requirements-engineering.md; requirements-doc template; autobyteus-945's requirements, contract, design and approved screens; the 952 design (round 3).

## Findings
| ID | Finding | How established |
| --- | --- | --- |
| F-1 | Phone Setup's VPN tab offers a WireGuard code (blue button) and AutoByteus's own code (link, only when a phone is on the VPN) | `VpnPhoneSetup.vue`; the user's screenshot |
| F-2 | The WireGuard code is a WireGuard configuration text; both phone apps answer it with "That isn’t an AutoByteus QR code." | `PairingLinkParser.kt`, `ConnectionDiagnosticMapper.kt`, `CantReachReason.swift` |
| F-3 | One tap without a second scan exists only in phone apps from 1.5.21 betas; 1.5.20 has no search for the computer | diff of the Android app, 1.5.20 to beta.7 |
| F-4 | "Can't reach" always offers Tailscale | autobyteus-945 FU-005; the user's trial |
| F-5 | A phone can be added while the port was never reached from outside; the server knows this (`outsidePort` null) | `state.go`, `watch.go`; the user's trial |
| F-6 | Each "Show QR code" makes another device named "Phone" until one connects; an unused one stays in the list | the user's list: one connected, one never |
| F-7 | **WireGuard can run inside the phone app**, on Android and iOS, with no WireGuard app, no system VPN and no special permission; about 2.3 MB more to download | measured, `evidence/SD-01-wireguard-inside-the-app.txt` |
| F-8 | Phones allow one system VPN at a time: with the WireGuard app on, the user's other VPN app is off. A tunnel inside the app is no system VPN | Android and iOS rule; the pair "other VPN on, our tunnel inside the app" is not tested |
| F-10 | After "New code" the page ends with "{phone} is back on your VPN", whether or not AutoByteus on that phone was ever connected, although the page knows `paired` | `VpnPhoneSetup.vue`, `vpnPhonesStore.ts` |
| F-9 | autobyteus-952 changes the node rows on Manage Nodes and the hint under "Add a node", not Phone Setup, the extension's page or the phone apps | its `ui-ux-spec.md`, round 3 |
| F-11 | Design round 1 walked as a new user (all seven starts, the wrong scan, iPhone in Chinese, leaving the VPN after step 1, Add a phone twice): every start reaches its end. Two wording changes asked: the phone names the computer's "Next" button; Step 2 says what to do without the app | the design reference, commit `9b0b4a93`, `ui-ux-spec.md`; the walk used a stand-in phone, not the real apps |
| F-15 | Full review of every state of round 1 for logic and cleanness: not passed, seven points for round 2. The heaviest: with all phones connected the main button showed AutoByteus's code, which a new phone outside the VPN can't use | the design's `review-pictures/` at `d2c6fb64` |
| F-16 | Round 2 reviewed: PASS. All seven points done; every changed state seen in both languages at 1440, 1000 and 390 px; walked again to the end: a new phone, Phone Setup first with and without a phone, app 1.5.20, three phones in different states, the wrong scan on iPhone, Phone access switched off with a phone connected | the design at `453cd235`; simulated, not the real WireGuard app |
| F-12 | A link that opens an extension's settings can lose them: `open()` resets the whole store, `openPages` too, when the window's binding revision is new. Read in the code, not reproduced | `extensionsStore.ts` `open()`, `ExtensionsManager.vue`; found by the designer |
| F-13 | The one-tap offer needs Phone access on, which is off on a new node | `private-network-phones.ts` `isJustAdded` |
| F-14 | WireGuard asks for a name after the scan on both systems: "Please name the scanned tunnel" (iPhone), "Import Tunnel from QR Code" with "Tunnel Name" (Android) | the string files of WireGuard's own app repositories, read 2026-12-25 |

## Unknown
Nothing that blocks this scope. F-7's open points belong to FU-001: the user chose to keep the WireGuard app (DEC-001). A test of sleep and network change was started and stopped at his word; it gave no result.

## Supplements
| File | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-wireguard-inside-the-app.txt`, `probes/` | proof for F-7 | current |
