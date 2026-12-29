# iOS + Tailscale Mobile Access Guide

This guide covers the iOS app shell in `autobyteus-ios`. The app loads the existing AutoByteus `/mobile` web shell from a reachable desktop/server node. It also bundles a demo build of the same screens on sample data, for trying the app without a computer and for App Review (autobyteus-279; `autobyteus-web/docs/remote_access.md`, The demo build (iOS)).

## Ownership boundaries

- **iOS app:** the scan-first start screen and connect flow (as on Android), QR scanning, saved node metadata, Phone Access status checks, trusted `WKWebView` containment with the shell bridge, diagnostics, the demo web view, share handling, build/signing-readiness discovery.
- **Existing `/mobile` shell:** the run list, the run screen with its ⋮ views (Artifacts, Files, Messages, Activity, and Computers for a run on the paired node), New run for agent runs, the connection sheet, pairing bootstrap, and WebView-local mobile credential storage. Computers lists the node's computers and its desktop and streams one through the node's own server (see `autobyteus-web/docs/remote_access.md`, "Computers and the node desktop on the phone"); the demo node has no computers, so there it opens the demo's desktop.
- **Remote Access backend:** Phone Access status, pairing sessions, pairing exchange, mobile credentials, revocation, and protected route authorization.
- **Tailscale:** private network reachability only; it is not AutoByteus authorization.

The iOS app intentionally does not include a native AutoByteus runtime, native chat/run UI, direct run/chat API client, or native `mra_...` credential bridge. The demo is the `/mobile` code itself, built separately with a sample node inside the page; it never reaches a real node.

## Recommended stable URL

Use the final private HTTPS origin at pairing time:

```text
https://<desktop-machine>.<tailnet>.ts.net/mobile
```

The `/mobile` web shell stores the MVP mobile credential in WebView-local storage scoped to origin. Switching from a LAN origin to a Tailscale origin later can require re-pairing.

## Build and simulator validation

After `pnpm install`, make the bundled demo build first (the Xcode build fails without `autobyteus-ios/DemoWeb/`):

```bash
autobyteus-ios/scripts/prepare-demo-web.sh --build
autobyteus-ios/scripts/generate-project.sh
xcodebuild \
  -project autobyteus-ios/AutoByteusMobile.xcodeproj \
  -scheme AutoByteusMobile \
  -destination 'platform=iOS Simulator,name=iPhone 17' \
  -only-testing:AutoByteusMobileCoreTests \
  test
```

Simulator smoke with fake node and evidence:

```bash
autobyteus-ios/scripts/ios-simulator-smoke.sh tickets/ios-wrapper-app/e2e-evidence
```

Expected simulator scenarios:

1. Other ways to connect → Type an address: enter `http://127.0.0.1:<port>/mobile` from the fake server.
2. Acknowledge private HTTP.
3. Validate `/rest/remote-access/status`.
4. Open `/mobile` in a full-viewport `WKWebView`.
5. Assert the fake `/mobile` marker `AUTOBYTEUS_FAKE_MOBILE_READY` inside `WKWebView`.
6. Force-stop/relaunch and confirm saved-node restore with the same marker.
7. Exercise an unreachable node and confirm Can't reach <node> with Retry instead of a raw WebView error page.
8. The demo: Try demo, the injected demo code and `autobyteus://demo` open the demo run list; Leave demo and a cold launch return to the first screen; a kept share is used once; the demo's web view blocks the network; a Team, another member of it and an Org each open their member's conversation.
9. Record simulator UDID/runtime, fake URL, `.xcresult`, test log, screenshots, and signing-readiness output.

The smoke boots the simulator before anything runs in it, as the release workflow does before its core tests (`autobyteus-ios/scripts/boot-ios-simulator.sh`). A UI test runs a second time, once, only when XCTest never got the app started for it and nothing else failed; the run's warnings, the job summary and `summary.txt` name it and why. Every other failure, and any failure of the second run, keeps the job red (`autobyteus-ios/README.md` has the details).

## Video and audio

A video or audio file of the paired node (opened from a Files viewer, a chat link to a file or a media message) plays in the app's own player, not in the page (autobyteus-574, autobyteus-642). The page tells the app through the shell bridge ([Phone Access: Shell bridge](../autobyteus-web/docs/remote_access.md#shell-bridge-android-and-ios)): the app says in its `hello` reply which file extensions its player plays, per kind (`AutoByteusMobileCore/Media/MediaKind.swift`: video `mp4, m4v, mov`; audio `mp3, m4a, aac, wav, aif, aiff, caf`, types AVPlayer plays on iOS 17 and later; `MediaKindTests` checks each against `AVURLAsset.audiovisualTypes()`), and a tap on a file of a listed type sends `playMedia` with its kind, the file's URL and the phone's credential for that node. Any other type plays in the page: **WebM video now plays in the page** (autobyteus-642 N-5; before, 574 handed it to AVPlayer, which cannot play it), as do Ogg and Opus audio.

- **Player:** `AutoByteusMobile/Media/NativeMediaPlayer.swift`. Its screen owns the playback (the loader, the cache, the audio session, landscape and a failure) and stays black underneath; once the item is ready it presents iOS's own player screen (`AVPlayerViewController`) full screen, with iOS's close button and the file's name as its title (the item's metadata), so no bar of the app covers its controls (autobyteus-647 D-3). Closing iOS's player (its close button or a swipe down) closes the app's screen too. A failure shows "This video could not be played." (or "This audio …") with **Back** on the app's screen. An audio file stays in portrait with the player's audio controls (AVKit hides them while it plays, as for a video; a tap shows them); in place of a picture the player shows an audio symbol and the file's name (autobyteus-642 C-2). While the player shows, the app's audio session is the playback category for media (`MediaAudioSession`, autobyteus-642 DEC-007), so the Ring/Silent switch does not mute a video's or an audio file's sound; the session ends, and its earlier category comes back, however the screen goes (the player's close, a swipe down, Back after a failure). There is no background audio. A wide video turns the phone to landscape with the status bar hidden, and back to portrait when the player closes.
- **Reader:** `AutoByteusMobileCore/Media/AuthorizedMediaLoader.swift`. The asset's URL is under the app's own scheme (`NodeMediaURL.assetURL`), and its type is that of the file's extension (`NodeMediaURL.fileType`; the node's MIME type for a Core Audio file, `audio/x-caf`, has no type AVFoundation knows), so AVFoundation asks the loader for every byte range. The loader declares the whole file available on demand (so a drag of the scrubber plays on from the new place) and answers AVFoundation's small reads from one streaming fetch of the node by range, started at the first byte it lacks, so a link with a round trip (20 to 50 ms) still delivers in real time. A read waits for a running fetch only if that fetch reaches it within about 0.7 s at the rate this link was measured at (autobyteus-642 CR-003); a seek farther away, in a video or a small audio file alike, starts a fetch of its own from there. `NodeMediaHTTP` sends the credential only as `Authorization: Bearer` to the open node's origin, refuses a URL that is not a `/rest/` route of it (a `.` or `..` segment included, `NodeMediaURL.isNodeFileURL`), follows no redirect and logs nothing. A range is asked with `If-Range`, so a file that changes during playback fails the read instead of mixing two versions.
- **Credential:** kept in memory from `playMedia` until the player closes, never in a URL, a log or a file.
- **Cache:** `MediaRangeCache` keeps the fetched bytes in the app's private caches folder (`Library/Caches/media-cache`), one sparse file and a map of its byte ranges per node, file path and `ETag` (named by a hash), at most 500 MB with the least recently used dropped first. A reopen of an unchanged file reads nothing again beyond a 2-byte probe; a changed file is fetched anew. A node's entries are deleted when the node is removed from the app.
- **Measured (simulator):** the picture moves about 0.5 to 1 s after the tap; a scrubber drag to the middle plays on within about 0.5 s; at 0, 20 and 50 ms of link latency playback runs in real time; on a link slower than the video's bitrate it runs at the link's speed and the scrubber's clock runs ahead of the picture. A scrub on a physical iPhone over a real network has not been checked.
- **Older page or app:** a browser, or an app without the player, plays the file in the page as before.
- **Tests:** Core tests `AuthorizedMediaLoaderTests` (needs a 20+ MB MP4 longer than 31 s, `TEST_RUNNER_AUTOBYTEUS_574_VIDEO`, otherwise skipped; waits for decoded frames), `AuthorizedMediaLoaderReadAheadTests`, `MediaRangeCacheTests`, `MediaKindTests`, `NodeMediaHTTPTests`, `NodeMediaPlayRequestTests`: the release workflow's simulator job runs `AutoByteusMobileCoreTests`. `NativeMediaPlayerUITests` (a fake node with a video and an MP3) and `NativeVideoRealNodeUITests` and `NativeMediaRealNodeUITests` (a real node through `autobyteus-web/tests/e2e/others/native-video-node.mjs`, with link latency and throttle switches; the second covers audio, a Team's message references, the audio session and an audio seek over a slower link) are not part of the smoke run, and neither is `ApplicationsRealNodeUITests` (autobyteus-781: the Applications screen against a real node started by a script; gated, it skips without `AUTOBYTEUS_781_REAL_NODE_*`). The smoke leaves out every UI test class whose name ends in `RealNodeUITests`: `scripts/ios-simulator-smoke.sh` reads the class declarations and passes one `-skip-testing` for each, so a new real-node class needs only that name suffix (it still exits 2 on any other skipped test); `autobyteus-ios/README.md` says how to run them.

## QR and file-upload evidence

The simulator should return graceful QR unavailable/cancel diagnostics when no camera exists. Physical-device evidence is still required before production release readiness claims:

- camera permission grant/deny;
- in-app QR decode;
- cancel recovery;
- `/mobile` attachment/file input through `WKWebView`/system pickers.

## Signing and App Store readiness discovery

Run:

```bash
autobyteus-ios/scripts/ios-signing-readiness.sh tickets/ios-wrapper-app/signing-readiness
```

The readiness report classifies local Xcode, simulators, public signing identities, provisioning profiles discovered in both `~/Library/MobileDevice/Provisioning Profiles` and `~/Library/Developer/Xcode/UserData/Provisioning Profiles`, app/share-extension wildcard development profile matches, exact App Store/TestFlight profile matches, App Group entitlement matches, optional archive dry run, and whether the environment appears simulator-ready, development-device profile-ready, development-device App Group-complete, or App-Store/TestFlight archive-ready. Missing distribution certificates, exact app/share profiles, or App Group entitlements are readiness gaps, not app implementation failures.

## GitHub Actions TestFlight/App Store Connect upload

The repository includes `.github/workflows/release-ios.yml` for iOS release automation:

- build-only path: tag/manual runs build and test the simulator app and upload private workflow artifacts/logs without requiring Apple distribution secrets;
- publish path: tag pushes and manual runs with `publish_app_store_connect=true` attempt App Store Connect/TestFlight upload only after all required iOS/App Store Connect secrets are present;
- missing-secret gate: publish requests fail before keychain/profile/archive/upload and list exact missing names with `gh secret set <NAME>` guidance;
- final public App Store review, listing metadata, privacy questionnaire, and release approval remain outside this workflow.

Required publish secrets:

```text
IOS_DISTRIBUTION_CERTIFICATE_P12_BASE64
IOS_DISTRIBUTION_CERTIFICATE_P12_PASSWORD
IOS_APPSTORE_PROVISIONING_PROFILE_BASE64
IOS_SHARE_EXTENSION_APPSTORE_PROVISIONING_PROFILE_BASE64
IOS_DEVELOPMENT_TEAM
APP_STORE_CONNECT_KEY_ID
APP_STORE_CONNECT_ISSUER_ID
APP_STORE_CONNECT_API_KEY_P8_BASE64
```

Optional non-secret repository variables:

```text
IOS_BUNDLE_ID
IOS_SHARE_EXTENSION_BUNDLE_ID
IOS_APP_SCHEME
IOS_ARTIFACT_PREFIX
```

`IOS_BUNDLE_ID` and `IOS_SHARE_EXTENSION_BUNDLE_ID` are the single app/share bundle-ID source for generated Xcode targets, build-only simulator checks, App Store profile verification, `ExportOptions.plist`, and workflow summaries. Do not configure a profile/export bundle ID that differs from the Xcode target bundle ID.

Release tags with prerelease suffixes are valid for artifacts but not for iOS bundle short versions. For `v1.2.7-rc1`, the workflow builds with `MARKETING_VERSION=1.2.7`, names artifacts with `artifact_version=1.2.7-rc1`, records `prerelease_label=rc1`, and uses numeric `GITHUB_RUN_NUMBER` as `CURRENT_PROJECT_VERSION`.

Use `autobyteus-ios/scripts/ios-release-contract-check.py` as the quick local guard when changing iOS release metadata, bundle IDs, workflow build settings, the simulator boot or the smoke's second run, profile verification, or upload wiring.

Do not reuse macOS desktop `APPLE_*` secrets or `Developer ID Application` identities for iOS. The workflow verifies App Store profiles for both the app bundle and share extension bundle and rejects development/wildcard profiles for App Store export.

## App Store review and ATS notes

Native utility beyond a generic website wrapper should be highlighted if submitting for review:

- the built-in demo (**Try demo**, the demo QR code, `autobyteus://demo`): the full app on sample data with no account and no network, the answer to Guideline 2.1(a);
- app-owned QR setup;
- saved node management;
- Phone Access reachability diagnostics;
- trusted-origin containment;
- Tailscale/private-node recovery guidance;
- share pending-input handoff.

The app supports acknowledged private `http://` for LAN/tailnet parity and simulator validation. HTTPS Tailscale Serve is recommended for real travel use. Any App Store submission should justify `NSAllowsArbitraryLoadsInWebContent` or tighten ATS policy if Apple review requires it.

Plain `http://` to the app's own node (the status check before pairing, reconnect, and native media) is allowed only to `100.64.0.0/10`, `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16` — the ranges Phone Setup's Tailscale, VPN and Same Wi-Fi/LAN ways actually use; everything else keeps ATS fully enforced (phone-setup-followups PFU-002). `AutoByteusMobileAppHostedTests` proves the ATS decision itself (the app's own request either fails at once with `-1022`, or goes to the network) in a hosted unit test, independent of whether any address answers; it does not prove that a phone actually opens a node at a Tailscale or Wi-Fi address, which is network reachability and stays the optional device check after a beta.
