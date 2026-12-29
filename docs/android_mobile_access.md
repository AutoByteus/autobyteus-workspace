# Android + Tailscale Mobile Access Guide

This guide covers the Android app shell that loads the existing AutoByteus `/mobile` web shell from a reachable node.

Connecting a phone is one step on each side: on the desktop, open the node's **Nodes -> Phone Setup** and press **Show QR code**; on the phone, open AutoByteus and tap **Scan**. The desktop works out and checks the address itself (Tailscale, your VPN, a company address, or the same Wi-Fi or LAN after a once-per-network "Allow phones on this network?"); the full desktop flow is in `autobyteus-web/docs/remote_access.md`, Connecting a phone. Normal Docker nodes and embedded desktop nodes both use the same Phone Access pairing model: trusted private-network desktop access plus separate paired-phone `mra_...` credentials for mobile clients. Broader backend mobile authorization/token hardening remains a future Phase Two item tracked in `docs/future-tickets/mobile-backend-authorization-hardening.md`.

## Ownership boundaries

- **Android app:** the node list (scan-first start screen and **Switch node**), app-owned QR scanning and camera permission handling, the connect sequence and its plain-words reasons, saved node entries, the shell bridge to the open node's page, the Computers view's desktop full screen (landscape, hidden system bars and the display cutout used while the page asks for it), saving the page's PDFs and images to the phone's Downloads (the viewer's **Download**), WebView containment, build/package.
- **Existing `/mobile` shell:** the run list, the run screen with its ⋮ views (Artifacts, Files, Messages, Activity, and Computers for a run on the paired node), New run for agent runs, the connection sheet, pairing bootstrap, and mobile session restore. There is no mobile Terminal or Tools page. Computers lists the node's computers and its desktop and streams one through the node's own server (see `autobyteus-web/docs/remote_access.md`, "Computers and the node desktop on the phone").
- **Remote Access backend:** Phone Access status, owner routes, pairing sessions, pairing exchange, phone credentials, revocation (every request to a node needs a credential: `autobyteus-server-ts/docs/design/node_access_model.md`).
- **Public Docker launcher:** normal Docker node creation, shared workspace bind mounts, named volumes, and mobile-web asset packaging through the published image path.
- **Tailscale:** private network reachability only; it is not AutoByteus authorization.

The Android app intentionally does not include a native AutoByteus runtime, duplicate chat/run UI, direct run/chat API client, or native credential bridge. The shell bridge carries no credential.

## One address per pairing

The QR holds one address: the best checked address of the way the desktop's tab uses. The MVP credential stays in WebView-local `localStorage`, which is origin-scoped, so the saved node keeps that address. A phone paired on the home Wi-Fi does not move to the Tailscale address by itself; for a phone that travels, use the desktop's **Tailscale** tab (with Tailscale on the phone, that address works at home too).

## Normal Docker-node setup

1. Install the Docker launcher from **Nodes -> Docker Guide**.
2. Create the Docker node:

   ```bash
   autobyteus-docker new-container
   ```
   The node is published on this computer and, when Tailscale runs here, on this computer's Tailscale address. For phones on your Wi-Fi, create it with `autobyteus-docker new-container --allow-local-network`. Do not expose the backend directly to the public internet.
3. Save the printed access code (`autobyteus-docker access-code` prints a new one later).
4. In the desktop app, paste the access code in **Manage Nodes → Add node → Access code** to add and connect the Docker node, then click **Open** for it.
5. In the Docker node window, open **Nodes -> Phone Setup** and press **Show QR code** on the selected tab. The addresses are this computer's addresses with the port the Docker node is published on, each checked to reach that Docker node; an address the node is not published on (the local network without `--allow-local-network`) is reported as not reachable from other devices.
6. Scan the QR with AutoByteus Android. It pairs with the Docker node, lists it under its name from the Nodes page, and mobile-started work runs inside that node's container runtime.

A company address set on the Docker deployment (`AUTOBYTEUS_SERVER_HOST`) is offered under **Company address**. Tailscale Serve and proxies that keep `Host` (or send `X-Forwarded-Host`) need nothing else; an ingress that rewrites `Host` without `X-Forwarded-Host` needs the phone URL's origin in the node setting `AUTOBYTEUS_ALLOWED_ORIGINS`, or the node refuses the phone's requests with `REMOTE_ACCESS_ORIGIN_REFUSED` (see `autobyteus-server-ts/docs/features/remote_access.md`, Allowed Origins). The node also checks the name a request is addressed to: the company address in `AUTOBYTEUS_SERVER_HOST` and the address each phone was paired with are accepted; any other public domain the node is reached by needs to be listed in `AUTOBYTEUS_ALLOWED_HOSTS`, or the node refuses it with `REMOTE_ACCESS_HOST_REFUSED` (Allowed Hosts in the same document).

Do not solve Docker-node Phone Access setup by exposing raw Docker ports broadly. The backend is meant for private networks (Tailscale, an allowed local network), not direct public internet exposure.

### Credential boundaries

- The desktop app holds an owner credential for each node: its own node's comes with every start; a remote or Docker node's comes from an access code (a one-time setup code inside) created on that node's computer or by a desktop that already controls it.
- Paired Android/mobile clients receive separate `mra_...` phone credentials from the pairing exchange.
- Phone credentials open the phone's routes only; they do not open owner actions such as settings changes, pairing-session creation, device listing, or revocation (403 `NODE_ROUTE_NOT_PERMITTED`).
- A node accepts phones only from networks it admits: Tailscale, [AutoByteus VPN](private_vpn.md), a local network the owner allowed, the VPN it uses through the Your VPN extension, or a network listed in its `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS` (a company VPN or proxy network); elsewhere it answers `NODE_NETWORK_REFUSED` and the phone says so.
- Pairing payloads contain the one-time pairing code and server base URL; they must not contain desktop/owner authority.
- Public server Docker images build and package the `/mobile` web shell into `autobyteus-server-ts/mobile-web`, so a fresh launcher-managed Docker container should serve `/mobile` without manual file copies.

## Embedded desktop-node setup

Use this when the desktop's own node is the node your phone should use.

1. Start the AutoByteus desktop app.
2. Open **Nodes -> Phone Setup**. With Tailscale on this computer, the **Tailscale** tab is ready and **Recommended**; without it, **Same Wi-Fi or LAN** asks "Allow phones on this network?" on its first press.
3. Press **Show QR code** (**Turn on and show QR code** when Phone access is off).
4. Optional: when Tailscale runs, **Advanced** in the Tailscale tab shows the one `tailscale serve --bg <port>` command that gives this node an `https://` name on your tailnet (usually port 443; an existing Serve mapping or a port already used by something else can propose a different one, with a caution to check it is free first when Phone Access could not confirm that itself). AutoByteus shows it and does not run it; after running it, press **Check again**.

## Android setup

1. Install the debug APK:

   ```bash
   adb install -r autobyteus-android/app/build/outputs/apk/debug/app-debug.apk
   ```

2. Clear app data for first-run validation:

   ```bash
   adb shell pm clear org.autobyteus.mobile
   ```

3. Launch:

   ```bash
   adb shell am start -n org.autobyteus.mobile/.MainActivity
   ```

4. The first screen is scan-first: **Scan** is the main action, the saved nodes are listed with their reachability ("Checking…", "Online", "Not reachable"), and **Other ways to connect** holds **Type an address** and **Paste a link**. Connect by one of:
   - tap **Scan** and scan the desktop's QR: the app checks the address answers and pairs, with no checkbox, name field or extra tap;
   - paste a pairing link, or share one into the app from another app: it pairs at once, like a scan;
   - **Type an address**: a plain `http://` address needs the sheet's tick ("This address has no extra protection. Fine at home or in your office; on public Wi-Fi, use Tailscale."), and the node's page then offers its own pairing.

The Android app owns QR scanning (journeyapps `BarcodeView` in its own Scan screen). A separate ZXing-compatible scanner app is not required. If camera permission is denied the app says so and offers the paste route; closing the scanner returns to the node list. When the QR's address does not answer, the app shows "Can't reach <node>" with what to do ("Connect to the same Wi-Fi or VPN as the computer, or turn on Tailscale.") and **Open Tailscale**. A node is saved only when the page reports a successful pairing, under the name from the QR.

In the Computers view's full screen the page also lays out into the display cutout (API 28 and later; Android 15 does so for every window), so the picture uses the whole screen width; leaving full screen gives every screen its usual clearance of the bars, the cutout and the keyboard back. The first time an app hides the system bars, Android shows its own one-time full-screen hint: tap **Got it** before the viewer takes touches (the hint holds them until then; system behaviour).

Several nodes live side by side. Inside a node's page, the node name opens the connection sheet; **Switch node** shows the app's node list with the current node marked, and a tap opens another node. A new node is added with the list's **Scan**.

The phone shows a node by its name and its state, never by its address, so a screenshot names no computer, tailnet or URL (autobyteus-433). The page's header and connection sheet use the name the app shows on its first page, else the name the page saved when it paired, else "AutoByteus node"; the app shows "AutoByteus node" for a typed address that never paired, and the node takes the QR name when its page pairs. A typed address that cannot be used gets "Can't connect" without the typed text. When the open page fails to load, an opaque "Can't reach <node>" overlay ("Check that Tailscale or your Wi-Fi is on and the computer is awake.") hides the page and WebView's own error page, and stays until the node's page reports itself ready again over the shell bridge. Links that open outside the app say "Opening outside AutoByteus". The overlay's **Browser** action still opens the node in the phone's browser, which shows the address there. When the node answers the page with an error other than 401/403, the overlay names the node and what to try: "Can’t open <node>", "<node> answered, but its page didn’t open (error 502).", "Check that AutoByteus is running on the computer, then tap Retry." (autobyteus-435). **Retry** loads the node's page again; for a pairing link whose page has not reported "paired" (the node was down when the QR was scanned), it loads the pairing link again, so the one-time code is still used (`NodeConnectionFlow.retryUrlFor`); the link itself is never saved. The app and the node's `/mobile` page come from the same release: update both, because an updated app waits on "Connecting to …" for a node that still serves the older page.

When Android ends the app's process in the background and the user returns, the app reopens the node and the `/mobile` URL that were open (`shell/OpenPageRestore.kt`, the activity's saved state). The page shows what that URL names: the URL names the open agent run or Team subject (`row`, autobyteus-435), so the same run's screen comes back (the Computers view included, in full screen when it was), after "Opening…"; a run no longer listed gives the run list, and a node that cannot be read then gives the list with its connection state. A URL saved by an older page names no run and opens the list. A pairing link that started the app is not handled again on that return (it was handled when it arrived); a new share still wins. A node removed meanwhile, or a saved URL the navigation policy would not allow for that node, gives the ordinary start.

The WebView's navigation policy (`web/TrustedNavigationPolicy.kt`) keeps the main frame on the open node's origin. A sandboxed in-page preview, such as an HTML artifact, loads as a `blob:` subframe of that origin; it gets no shell bridge. A main-frame `blob:`, a `blob:` of another origin, `file:` and `javascript:` are blocked, and another origin's page opens in the phone's browser.

**Download** in the phone's file viewer saves the open PDF or image to the phone (autobyteus-472). A phone browser also offers it for the viewer's other files read by URL (video, audio, a spreadsheet) and for a file the viewer can't show, such as a `.zip` (autobyteus-101); the app does not. The page reads the file with its own credential and hands the bytes to the app over the shell bridge (`saveFile`); the bridge carries no credential. The app saves only a PDF or an image under a plain file name whose extension matches its type (`web/DownloadsSaver.kt`). Android 10 and later write it straight into Downloads and say "Saved to Downloads: <name>"; Android 8–9 show the system's Save dialog first. This needs the app update: an older app ignores the message, so **Download** does nothing there. In a phone browser the page uses the browser's own download.

A main-frame navigation to one of the node's own routes (`/rest/…`, `/graphql`) is answered `KeepPage` (autobyteus-450):
- the WebView does not load it, and no screen appears;
- such a load carries no key, so it could only fail, and its 401 would have shown "Pair this phone again" for a phone that is still paired;
- loads of the phone page itself keep their error screens, and subframes keep their allowlist.

This needs the app update. An older app with the new page is also safe, because the page itself no longer navigates to file URLs.

## Mobile run setup inside Android WebView

Android loads the server-served `/mobile` shell for run setup; it does not implement run setup natively. In **New run** (the round **+** on the run list), mobile users start an agent run and can:

- choose the agent, a folder, and runtime/model settings;
- enable **Auto approve tools** for that run when they intentionally want tool calls to execute without per-call approval; the switch starts from the agent's launch default and uses the same launch-config field as desktop;
- select workspaces from the paired node's workspace store, including workspaces that are not tied to a live run;
- load an unlisted workspace by entering an absolute **server-side** path on the paired AutoByteus node/container, not a path on the Android filesystem. The path must be an existing folder there; otherwise the field shows why ("No folder at this path.", "This path is a file, not a folder.") and nothing is registered.

When validating an Android-visible mobile-web change, refresh and verify the served `/mobile` bundle as described below. Installing a new APK alone cannot update this run setup UI.

## Video and audio

A video or audio file of the paired node (opened from a Files viewer, a chat link to a file or a media message) plays in the app's own player, not in the page (autobyteus-574, autobyteus-642). The page tells the app through the shell bridge ([Phone Access: Shell bridge](../autobyteus-web/docs/remote_access.md#shell-bridge-android-and-ios)): the app says in its `hello` reply which file extensions its player plays, per kind (`media/MediaKind.kt`: video `mp4, m4v, mov, webm, mkv, 3gp`; audio `mp3, m4a, aac, wav, ogg, oga, opus, flac`, the containers Media3's extractors read), and a tap on a file of a listed type sends `playMedia` with its kind, the file's URL and the phone's credential for that node. Any other type plays in the page.

- **Player:** `media/MediaPlayerActivity.kt`, Media3 (`media3-exoplayer`, `media3-ui`, `media3-database` 1.5.1, in `app/build.gradle.kts`). The Intent carries the kind: a video's controls hide while it plays and its full-screen button turns the phone to landscape; an audio file has no full-screen button, and its name and controls stay shown. It reads the file by range through `NodeMediaDataSource` and `NodeMediaHttp`, which send the credential only as `Authorization: Bearer` to the open node's origin, refuse a URL that is not a `/rest/` route of that origin (a path with a `.` or `..` segment included, `NodeMediaHttp.isNodeFileUrl`), follow no redirect, and log nothing. A range is asked with `If-Range`, so a file that changes during playback fails loudly. On an emulator with host-GPU rendering a video played about 1.4 to 1.7 s after the tap (0.4 s on a reopen), and a seek read only the part it needed; an emulator with software rendering takes 2 to 3 s because of its rendering, not the network.
- **Credential:** `media/NativeMediaPlayback.kt` holds it in memory from `playMedia` until the player closes; the player is opened with a random token, never with the credential in an Intent or a saved state. A player the system recreated (a night-mode switch, a process end) finds nothing and shows "This video could not be played." (or "This audio …") with Back; Play in the viewer plays it again, from the cache.
- **Cache:** `media/MediaCache.kt` keeps the fetched bytes in the app's private cache folder (`cache/media-cache`), keyed by node, file and the file's `ETag` as a hash, at most 500 MB with the least recently used dropped first. A reopen of an unchanged file reads nothing again; a changed file is fetched anew. A node's entries are deleted when the node is removed from the app.
- **Full screen:** the player's full-screen button turns the phone to landscape with the system bars hidden, and back to portrait with the position kept (the Computers view's full-screen controller). An in-page `<video>` (a player the page itself draws) also gets a working full-screen button: `web/AutoByteusChromeClient.kt` and `web/WebMediaFullScreen.kt` show the player in landscape with the bars hidden.
- **Older page or app:** a browser, or an app without the player, plays the file in the page as before. A page older than the app never sends `playMedia`, so the app's files show in the page too (its in-page full-screen button still works).
- **Tests:** JVM tests in `app/src/test/.../media` and `web`; instrumented tests `MediaPlayerActivityTest`, `MediaPlayerActivityAudioTest` and `WebMediaFullScreenTest` (they need test videos and audio files on the device; see `autobyteus-android/README.md`).

## Troubleshooting hints shown by the app

- connect Tailscale on Android;
- ensure the desktop node is online, awake, and signed into the same tailnet;
- ensure AutoByteus Android is not excluded by Tailscale split tunneling;
- turn Phone access on in the node's Phone Setup panel;
- scan a new code if the credential was revoked, or the code expired or was already used;
- for travel, pair through the desktop's **Tailscale** tab.

## API/E2E real-device validation procedure

API/E2E should run this against a physical Android phone when available.

### Required environment

- USB-connected Android phone visible as `device` in `adb devices`.
- Tailscale installed and signed in on the Android phone.
- Desktop/server node signed into the same tailnet.
- A desktop node whose Phone Setup panel shows a ready way (Tailscale for the travel path, Same Wi-Fi or LAN for the local path).

For local development validation against a host-only mock or dev node, API/E2E may use an ADB bridge such as `adb reverse tcp:<phone-visible-port> tcp:<host-port>` so the physical phone can reach the host service. Record the reverse mapping and the device id/model/Android version in evidence, then run `adb reverse --remove-all` during cleanup. Do not rely on display size or density overrides for final UI evidence; if an override was used during setup, reset it before the passing run and record `adb shell wm size` / `adb shell wm density` after cleanup.

### Desktop-node modes

Record the mode used in validation evidence:

- **Development-node mode:** a repository development stack or already-running desktop/server node that serves `/mobile`, `/rest/remote-access/*`, GraphQL, and WebSocket endpoints through the address in its QR. This is enough for iterative Android wrapper validation.
- **Packaged-Electron mode:** a built Electron desktop app serving its packaged server/mobile assets. Run this when final release readiness claims packaged desktop + Android readiness or when a packaged artifact is available from delivery/CI.

### Minimum scenarios

1. Build the APK:

   ```bash
   ANDROID_HOME="$HOME/Library/Android/sdk" gradle -p autobyteus-android :app:assembleDebug
   ```

2. If the change touches `/mobile`, build the mobile web bundle and ensure the desktop node being validated serves that exact refreshed bundle:

   ```bash
   pnpm -C autobyteus-web build:mobile-web
   shasum -a 256 autobyteus-web/dist-mobile/public/index.html
   ```

   Installing a new Android APK does not update the desktop-served `/mobile` assets. For packaged-desktop validation, rebuild or refresh the packaged server `mobile-web/` directory through the documented packaging path, then verify the served `/mobile/index.html` hash matches the new `dist-mobile/public/index.html` hash.

3. Run the live smoke helper:

   ```bash
   autobyteus-android/scripts/android-live-smoke.sh \
     autobyteus-android/app/build/outputs/apk/debug/app-debug.apk \
     tickets/in-progress/<ticket-name>/e2e-evidence
   ```

4. QR scan launch: tap **Scan**, grant camera permission when prompted, and confirm the app's own Scan screen opens with the camera. The app must not depend on an external scanner package.
5. Scanner recovery: close the scanner and confirm the app returns to the node list. When practical, also exercise Android camera-permission denial.
6. First-run setup: confirm the scan-first start screen, then scan the desktop's QR (or paste/share the pairing link).
7. Pairing: confirm the scan reaches the run list with no checkbox, name field or extra tap, the node is listed under the name from the QR, and a run's conversation is usable. With two nodes paired, confirm **Switch node** from the connection sheet opens the other node.
8. Mobile new-run setup: when the change touches run setup, open **New run** (the round **+**), confirm **Auto approve tools** is visible, toggle it intentionally, select an existing folder, and exercise **Open a folder by path** with a path on the paired node/container before creating the run.
9. Attachment upload: open Chat, tap an attachment/file upload control, choose a small local file through the Android picker, and confirm the selected file appears in the existing mobile composer/upload path.
10. Restore: force-stop and reopen:

   ```bash
   adb shell am force-stop org.autobyteus.mobile
   adb shell am start -n org.autobyteus.mobile/.MainActivity
   ```

   Confirm the saved node opens without another QR scan.

11. Mobile Home/catalog freshness: confirm the saved-node relaunch renders Mobile Home/recent work and does not show `Error 500` or `Cannot read properties of undefined (reading 'localeCompare')`. If that error appears after a source fix, first suspect a stale desktop-served `/mobile` bundle.
12. Travel/reachability simulation: for the recommended HTTPS path, keep Android on Tailscale and avoid relying on the LAN-only URL. If practical, test with Wi-Fi disabled or from another network. For a Same Wi-Fi or LAN validation, keep the phone on that network and record the way the QR used.
13. Failure diagnostic: disconnect Tailscale or temporarily save an unreachable URL and confirm the native recovery copy appears instead of a raw WebView error page.
14. Launcher icon safe-area check: when launcher resources change, inspect or preview the packaged adaptive icon foreground against common launcher masks. The AutoByteus logo should stay fully visible inside the adaptive safe zone; the current vector foreground is expected to use a centered `scaleX=0.66` / `scaleY=0.66` group around pivot `(54,54)` before packaging. Record the preview/device evidence used.
15. Video and audio: when the change touches the player, the bridge or a node file route, open a 20+ MB MP4 of the paired node from Files, from a chat link and (when a model made one) from a media message; confirm it plays in the app's own player within about 2 s, a tap on the time bar plays from the middle, the node's request log shows `206` range reads with the phone's `Authorization` header and no credential in any URL, a reopen reads nothing again, full screen turns to landscape and back with the position kept, and removing the node from the app empties `cache/media-cache`. Open an MP3 or M4A the same way: it plays in the app's player with its name and controls shown and no full-screen button, and an Ogg plays there too. Scan `adb logcat` and the cache folder for the credential (none may appear).
16. Evidence capture: include screenshots, logcat, APK path/hash, served mobile bundle path/hash, desktop-node mode, the way and address shape the QR used or ADB reverse mapping, device id/model/Android version, post-cleanup display size/density when ADB display controls were touched, attachment-upload result, mobile run setup toggle/workspace-path-load evidence when applicable, backend/mobile status observations, and launcher icon preview/device evidence when icon resources changed.
