# Handoff Summary: Applications on the phone (autobyteus-781)

## State

**Merged into `personal` and released as beta `v1.5.16-beta.5`; the release is partial** (`release-deployment-report.md` › Final Status is the authority): Desktop (macOS ×2, Linux ×2, Windows), Android APK and the Server Docker image with the signed server packages succeeded and the release page holds 27 assets; **the iOS TestFlight build was not made** (run 48892893115 failed in `autobyteus-ios/scripts/ios-simulator-smoke.sh`, which exits 2 on a skipped test and did not leave out this ticket's gated real-node class; a defect of ours). The iOS app is unchanged for this beta, and the notes say so. The fix is its own round inside this ticket (`autobyteus-781-ios-smoke-fix`, delivered as `DR-002`, merged into `personal` at `41cfee8c5f`); it is **not tagged**: a second beta is a new release that needs the founder's word (the PM asks him), and the TestFlight build of this feature comes with that beta. The Windows start check of the published installer passed (run 48900150553).

- `task_size` Large, `architectural_risk` High, route `Code Review` (architecture review ARCH-REV-001..003, source review CRR-001 Fail (Local Fix) → CRR-002 Pass, test-code review CRR-003 Pass, API/E2E API-REV-001 Pass at 95%).
- Ticket branch `codex/autobyteus-781-applications-on-phone` (implementation IR-001, IR-002; API/E2E commit `a909bf252c`), with `origin/personal` `39125aaa9d` merged in (`daeb843e32`).
- Ticket folder archived at `tickets/done/autobyteus-781-applications-on-phone/`; `tickets/in-progress/` paths in earlier records were true when written.
- Merge `ae1be23c77`, release commit `7a2d6fab58`, tag `v1.5.16-beta.5` (object `f22d817f17`), all pushed to `origin/personal`.
- Release decision: a beta, by the founder (DEC-019, `release-instructions.md`): desktop apps, Android APK, iOS TestFlight upload, server Docker image and signed server packages, watched to completion; then a Windows start check of the published installer (the PM's condition, first release after autobyteus-790); the PM's go before the tag. No node of the founder's is updated.

## What The Change Does

- **Applications screen on the phone.** An Applications button in the run list's bar opens the node's installed applications (icon, name, "Running" chip, "Not set up"). A tap opens one full screen (on an iPad, in the right pane); a stopped application starts with the tap; ⋮ has Configure and Reload page; outside links ask before they open in the phone's browser.
- **The node's half.** A paired phone gets its own page pass (`pp.<deviceId>.<mac>`) in an application page's path, because the page's iframe cannot send the phone's header. With it the page's assets, backend routes and three WebSockets work for that phone and that application only, until the node restarts; revoking the phone or turning Phone Access off ends it at once. The running applications feed and the page's WebSockets are phone routes; the feed's frame states `nodeInstanceId`. A phone may start an application and save its configuration, never a secret (`403 APPLICATION_SECRET_OWNER_ONLY`, nothing saved); stop, reload, link settings, the page's computers, install and remove stay the owner's.
- **Not set up and Configure.** A missing runtime or model shows the desktop's notice with Configure (one Save over every agent or team and the settings); a missing key shows "Finish setting it up in AutoByteus on your computer." with Try again. The setup sequence is one composable (`useApplicationLaunchSetup`) used by the desktop panel and the phone.
- **Restart and stop.** A node restart or a Stop on the computer is shown on the phone ("<node> restarted", "<app> was stopped"); reopening starts a fresh page.
- No native shell change: the phone apps need no release for this.

## Verification

Evidence judged **sufficient** (table in `release-deployment-report.md` › Verification); no user check needed. Every critical acceptance criterion (AC-001..AC-011) is directly proven: the real iOS app on an iPhone and iPad simulator (API-10, API-12) and the real Android app on an emulator (API-11) against an isolated real node with the real signed-list applications Lead Radar and Proofline; the phone bundle's eight MSP-781 cases (r8: 8/8, unknown browser errors 0); the whole server E2E (703 passed) and the whole phone probe (142 Pass). Final confidence 95%, every category at 95% or more. I opened the MSP-781 case JSON for the page, stop, link and revocation facts, the iOS and Android run files (link hit 928 ms after Open; the VIEW intent from the app) and the iOS list, Proofline and Configure screenshots. After merging the base I reran what the two changes meet: the server typecheck (0 production errors; test-file errors 869 in 283 files, equal to the baseline), `check:contract-dist` and the shutdown unit folder (32 passed); the base's changes (the shutdown module, SDK version records) share no file with the ticket.

## Accepted Risks And Not Tested

- No `DEC-*` row accepts an unverified criterion.
- Proofline's real dossier (and its source links) was not run: it needs a real model provider key, which no test instance gets. The page, the pass, the socket and the backend's answer (the provider's 401, relayed over the page socket) are proven; the provider call is Proofline's own code.
- No Tailscale origin was used (same-origin by construction; LAN only). Devices were simulators and an emulator, not real phones.
- The Android steps are not a repository test (no Android UI harness exists); the iOS real-node test is gated and skipped without its node script.
- MSP-781-7: a phone removed while open shows load errors until its own credential check (FU-781-06, the phone's existing removed-phone path).

## Open After This Ticket

- `follow-ups.md`: FU-781-01 (a paired phone can read the node's vault database and key through `/rest/node-files/content`) went to autobyteus-782 (PM) on 2026-12-11 and the founder accepts it for now; the release notes do not describe it. FU-781-02..FU-781-06 are the Solution Designer's to send when the ticket leaves the team.
- Notes for the Solution Designer (not findings): the design spec's interface line names `useApplicationLaunchSetup.readiness`, which no longer exists; the not-set-up hint's wording; native controls for on/off and choice settings; the iOS test's node starter lives in ticket evidence (`evidence/api-e2e/native-apps-node.mjs`), and moving it next to `autobyteus-web/tests/e2e/native-video-node.mjs` would make it durable.
