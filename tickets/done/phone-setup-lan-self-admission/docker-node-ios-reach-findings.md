# Findings: iPad "Can't reach http://localhost:8001" for the Docker node (2026-12-05)

Reported by `/project_task_manager`: after scanning the Phone Setup → Tailscale QR of the Docker node `autobyteus-server-0` (port 8001), the iOS app shows "can not reach http://localhost:8001". The desktop's own (embedded) node works with the same iPad over Tailscale. This is **not** covered by this ticket's fix (NA-3 admission): a container node admits every arrival (NA-4), and no request from the iPad reached the container.

## Evidence (all read-only)

| # | Source | Observation | Established |
| --- | --- | --- | --- |
| E-1 | `~/Library/Application Support/autobyteus/node-registry.json` | The Docker node's entry: `name: "http://localhost:8001"`, `baseUrl: "http://localhost:8001"` | Read |
| E-2 | `autobyteus-web/stores/phoneAccessStore.ts` l.102-106 (`nodeName`) and l.247 (`serverName: nodeName.value`) | For a non-embedded node the QR's `serverName` is the registry name, so the phone names this node "http://localhost:8001" | Read |
| E-3 | `autobyteus-ios/AutoByteusMobileCore/CantReachReason.swift`; `autobyteus-ios/README.md` | The iOS "Can't reach <node>" screen shows the node's **name** from the QR, never its address | Read |
| E-4 | `docker exec autobyteus-server-0 cat …/remote-access/paired-devices.json` (secrets omitted) | One device only: Android `2410DPN6CC`, `clientFacingBaseUrl http://100.65.37.54:8001`, created 2026-11-08, last seen 2026-11-27. No iPad, nothing today | Read |
| E-5 | `~/.autobyteus/server-data/remote-access/paired-devices.json` (embedded node) | iPad paired twice today (06:58, 07:25 UTC) at `https://normymac.tail8d40f7.ts.net`: the embedded node is reached over **https** (Tailscale Serve) | Read |
| E-6 | `docker logs --since 24h autobyteus-server-0` | No pairing exchange or refusal from the iPad since the container restarted at 07:21 UTC (successful requests are not logged at this level, so a successful status check would not show; a pairing would have created a device row, E-4) | Read |
| E-7 | `phoneConnectionWays.ts` l.120-129 (`local_container`): Tailscale candidates are `https://<name>.ts.net:<8443…>` (needs Tailscale Serve for that port, not set up) then `http://100.65.37.54:8001` | The Docker node's QR uses **plain http to an IP address**; the operator confirmed `http://100.65.37.54:8001/mobile` | Read + operator |
| E-8 | `autobyteus-ios/AutoByteusMobile/Info.plist` l.59-73 | `NSAllowsArbitraryLoads=false`; insecure-HTTP exception only for `localhost`; `NSAllowsArbitraryLoadsInWebContent=true` (WebView only) | Read |
| E-9 | `autobyteus-ios/AutoByteusMobileCore/ConnectionValidator.swift` l.60-92 | The address check before pairing uses `URLSession` (subject to App Transport Security); any error maps to `networkUnreachable` → "Can't reach <node>" (`ConnectionDiagnostic.swift` l.118-139) | Read |
| E-10 | Apple DTS, [App Transport Security: changes in iOS/tvOS 17](https://developer.apple.com/forums/thread/747421) | "When it comes to HTTP requests issued by `URLSession`, … you need to add `NSExceptionDomains` for the IP addresses in play." | External doc |
| E-11 | Android device paired with this same Docker node over `http://100.65.37.54:8001` on 2026-11-08 and used it until 2026-11-27 (E-4) | The network path phone → Tailscale → Docker port has worked for a phone that does not apply ATS | Read |

| E-12 | User's Android test (via `/project_task_manager`), and the same paired-devices file re-read afterwards | Android `2410DPN6CC` now last seen **2026-12-05T07:38:57Z** at `http://100.65.37.54:8001`: an Android phone reached the Docker node over Tailscale by plain http today | Read (live data) |
| E-13 | `autobyteus-android/app/src/main/AndroidManifest.xml` l.26-28; `res/xml/network_security_config.xml` | Android permits cleartext traffic app-wide (`cleartextTrafficPermitted="true"`); iOS exempts only `localhost` (E-8) | Read |

E-12 and E-13 rule out the network path and the server: the same node, address and QR mechanism work from Android today. The difference is the iOS app's transport policy.

## Conclusion (Read, live data and external documentation; not reproduced on an iOS device)

1. **The iOS app blocks itself (most likely cause).** The Docker node's Tailscale way is plain `http://100.65.37.54:8001`. The iOS app's address check runs through `URLSession`, and the app's ATS policy allows insecure HTTP only for `localhost`. On iOS 17 and later, ATS blocks that request before it leaves the iPad, so the app shows "Can't reach <node>". The embedded node works because its QR is `https://normymac.tail8d40f7.ts.net` (Tailscale Serve), which ATS accepts. The same block would hit every plain-http way on iOS: Tailscale by IP, VPN, and **Same Wi-Fi or LAN** (`http://192.168.2.92:29695`), including the way this ticket fixes.
2. **"localhost:8001" is the node's name, not the address the phone used.** The desktop registered the Docker node with the name `http://localhost:8001` (E-1), Phone Setup puts that name in the QR (E-2), and the phone's error screen shows the name (E-3). The phone tried `http://100.65.37.54:8001`. Misleading, but not the failure itself.

No product code was changed and nothing on the Mac, the container or the Tailscale configuration was modified.

## Discriminating check (needs the iPad; safe, read-only)

1. On the iPad, with Tailscale on, open **Safari** at `http://100.65.37.54:8001/rest/remote-access/status`. Safari does not use the app's ATS policy.
   - Shows JSON with `"nodeId":"srv_AKufj0IxJawGUKAjynvDjWB6OhiSgDmd"` → the network path works; the app's ATS policy is the cause (conclusion 1 confirmed).
   - Fails to load → a network-path problem between the iPad and the Docker port over Tailscale; investigate that instead.
2. Read the line under "Can't reach …" in the app ("Connect to the same Wi-Fi or VPN as the computer, or turn on Tailscale." is consistent with an ATS error).

## Why the QR is http and not https (added 2026-12-05)

- `tailscale serve status` (read-only): `https://normymac.tail8d40f7.ts.net` (443) → `127.0.0.1:29695` (the desktop's own node); `:8443` → `127.0.0.1:4771`, `:8444` → `:5193`, `:8445` → `:4851`, `:8446` → `:5233`. Ports 4771/5193/4851/5233 are other local web apps (Nuxt/Vite preview servers from the user's design worktrees), not AutoByteus nodes. Nothing serves port 8001.
- `autobyteus-web/utils/phoneAccess/tailscaleServeCommand.ts` (`tailscaleServeHttpsPortFor`): the Docker node is the only non-embedded node on this computer, so Phone Setup expects its https name at **port 8443**. Port 8443 already forwards to a different app, so the check finds no matching node ID; the https candidate is not ready and Phone Setup falls back to `http://100.65.37.54:8001`.

## Workaround (changes the Mac's Tailscale Serve configuration: user's decision)

**Correction:** the Advanced command Phone Setup shows for this node is `tailscale serve --bg --https=8443 8001`. Running it as is would **replace** the existing `:8443 → 127.0.0.1:4771` mapping of another app. Do not run it before deciding what uses 8443. Options: move that other app's mapping to a free port first, then run the command; or wait for FU-002 (iOS) so the http address works.

FU-004 records the port collision.

**Applied at the user's explicit request (2026-12-05):** `tailscale serve --https=8443 off` (removed `:8443 → 127.0.0.1:4771`, a temporary preview in `/private/tmp/chemie-19-preview`, which keeps running on 4771 without a tailnet https name), then `tailscale serve --bg --https=8443 8001`. Check: `curl https://normymac.tail8d40f7.ts.net:8443/rest/remote-access/status` → 200 `{"nodeId":"srv_AKufj0IxJawGUKAjynvDjWB6OhiSgDmd"}` (the Docker node); `/mobile` → 200. Undo: `tailscale serve --https=8443 off`. Other mappings (443, 8444–8446) untouched.

## Recorded as follow-ups

FU-002 (iOS ATS blocks plain-http nodes) and FU-003 (node name defaults to its local URL) in `follow-ups.md`.
