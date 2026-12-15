# API/E2E execution coverage — autobyteus-843

## Round

- API-REV-001, 2026-12-15. First execution, not a rerun or base merge. See [investigation](api-e2e-coverage-investigation.md), [progress](api-e2e-test-progress.md), [revision record](api-e2e-revision-record.md). Incoming CRR-001 (installer) and CRR-003 (Tailscale, supersedes CRR-002). Reviewed, Small / High → Code Review, proportional test review required. No new durable tests in this phase.
- Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-843-windows-per-user-install/tickets/in-progress/autobyteus-843-windows-per-user-install/evidence. All abbreviated filenames below are in that directory. Cases use the API-843- prefix.
- The previous runtime logged cases in progress and individual evidence files, but did not create this table. Rows through 13 reconstructed from those files and the journal, not inferred from Started rows. Post-repository scores reflect only that evidence tier.
- Deviations: see investigation plan changes. A beta landed while testing. Match the installed server version rather than roll it back; compare different builds by payload hashes, not version string. For the all-users uninstall, distinguish prompt observation and elevated execution. Supplement the service probe with an isolated full server. No test against an actual phone.

## Tested builds and environments

| ID | Commit | Platform and relevant settings |
|---|---|---|
| M | 2bc38ab5ac then e280546976 | Ticket worktree, macOS arm64, Node 22.23.1. Base 940936fd26. After 2bc38ab5ac only remote-access service, classifier, their tests and docs changed outside tickets. No code change since dd4f5c9b70. |
| CI | See 02/14 | GitHub Actions, temporary e2e/843-installer-build branch, release workflows dispatched build-only. Workflow fresh checkouts and platform toolchains, not prebuilt Mac workspace. |
| W | 05: e280546976 (1.5.17); 06–11: 683b513103 (only web version differs, 1.5.18-beta.1) | Windows 11 Home 22631, 1920×1080. Limited interactive user token; UAC on, admin prompt behavior 5 on secure desktop. Release beta.1 app.asar AF2A49C27BB4FC44; candidate 35283FB1BF36B582. Windows times CET, progress UTC. Process watcher polled for consent, launches and exits (~150 ms + enumeration); no claim to trace every short-lived process. |
| L | 13: e280546976; 16: 683b513103 | Same PC, actual mirrored WSL, normal Linux user, no change to host networking or Tailscale. 16 uses the server package from the very same CI set as 06–11, not the node the restored desktop runs. |

## Cases

| Case | UC / REQ / AC | Boundary | Command or steps | Env | Result | Evidence | Look for | Notes |
|---|---|---|---|---|---|---|---|---|
| API-843-01 | UC1–4 / 1–7 | installer regression | From autobyteus-web: `pnpm exec vitest run scripts/__tests__/build-release/windowsInstallerPerUser.spec.ts`, then `pnpm exec vitest run --config electron/vitest.config.ts electron/updater/__tests__/windowsInstallerUpdate.spec.ts` | M | Pass | API-843-01-installer-specs.log | 6 + 2 passed | Structure, not UAC. |
| 01-R | UC1–4 / 1–7 | Reused | IMP-01..04, [handoff](implementation-handoff.md) round 1 | per IMP | Pass | IMP-01-installer-compile.log, IMP-02-spec-mutations.log, IMP-03-groups.log, IMP-04-gates.log | real exit 0, V0–6, 282 Electron, 185 web (1 skipped), outside the nsis block identical: true | No later packaging or updater edits. |
| API-843-02 | 1,7,8 | fresh desktop build | Desktop Release build only, release-desktop.yml: checkout, frozen install, platform builds including `pnpm build:electron:windows` and separate `bash scripts/release/build-wsl-archive.sh` | CI | Pass | API-843-02-desktop.log | Windows and WSL jobs, both Linux and macOS architectures | See run history there, including scheduling issue. |
| API-843-03 | 1,7 | executable | Compare extracted executables with Actions ZIP digest and latest.yml, inspect embedded requestedExecutionLevel | M | Pass | API-843-03-installer-manifests.log | both asInvoker, SHA512 matches | Windows jobs 152453291779 and 152468950420. |
| API-843-04 | UC1–4 baseline | Windows | Inspect registry, shortcuts, folders, distribution, health and update timing | W | Pass | API-843-04-pc-before.txt, API-843-04b-pc-changed-by-its-own-update.txt | 1.5.17 → released beta.1, HKLM | Initial baseline superseded before installer tests. Identifiers redacted in text. |
| API-843-05 | UC3 / 5 | hand install | Launch EXE, read box and dismiss; repeat with /S; compare snapshots | W | Pass | API-843-05-refusal-over-all-users-copy.txt, API-843-05-refusal-box.png | uninstall once via Settings, choose Keep; exit code: 2 silent; HKLM, app hash, settings hash unchanged | Helper background launch initially behind app; no evidence about foreground focus on double-click. |
| API-843-06 | UC3 / 4 | all-users update | Close app then launch candidate `--updated /S --force-run`; observe timeout and retry with user approval | W | Pass | API-843-06-all-users-update.txt, API-843-06-attempt1-prompt-timed-out.txt, API-843-06-app-after-update.png | 6 s to approval on second try, elevated inner run, HKLM retained, payload replaced, Explorer reopened, health 200 | Timeout left old install unchanged and closed, as before. |
| API-843-07 | UC4 / 5,6 | all-users uninstall | Apps command plus `/S /allusers` twice, then same command from elevated session | W | Pass | API-843-07-all-users-uninstall.txt | consent both times, no change on timeout; attempt 3 files=0, HKLM and shortcuts gone, distro retained | Two observations, not one end-to-end accepted prompt; did not drive Settings UI or an elevated data-removal dialog. |
| API-843-08 | UC1,3 / 1,2,5 | interactive setup | Start with no flags. Type C:\Program Files\AutoByteus then C:\Program Files\New\AutoByteus, dismiss both refusals, retry D:\Program Files\AutoByteus, Finish. | W | Pass | API-843-08-fresh-interactive-install.txt, API-843-08-1-first-page-folder.png, API-843-08-2-refusal-c-program-files.png, API-843-08-6-app-after-first-run.png | first page folder; actionable message, Next again; no probe residue, no elevation; 97 files, HKCU only; existing workspace, no setup | Disabled page caption changed to Install behind modal then Next on return. Retried successfully in same process; Back not clicked. |
| API-843-09 | UC2 / 3 | per-user update | After 10, install released beta.1 silently per user at same D: path, open and close, launch candidate as in 06 | W | Pass | API-843-09-per-user-update.txt | 0 consent, /currentuser old uninstall, 23 sampled frames no installer, new payload and reopened --updated, health 200 | Reproduces updater launch, not discovery or download. |
| API-843-10 | UC4 / 6 | per-user uninstall | After 08 run Apps command /currentuser, Next, Enter with No focused, Finish | W | Pass | API-843-10-per-user-uninstall.txt, API-843-10-per-user-uninstall-question.png | no consent; focus on No, data survives, no registration left | Empty install folder as before. NSIS temp correction in 12. |
| API-843-11 | UC1 / 2 | missing parents | Interactive install to D:\ab843-work\nested\New\AutoByteus; Finish; silent removal | W | Pass | API-843-11-nested-folder.txt | 97 files, zero write-check files, healthy, empty parents after removal | Cleanup uninstall elevated, not per-user UAC proof. |
| API-843-12 | restore | lifecycle | Released installer /S /allusers in original folder, reopen as user, retire driver | W | Pass | API-843-12-restore.txt | original hash, HKLM, health 200, six processes after cleanup, zero test tasks | Interrupted command had completed remotely; checked its saved output, did not repeat. |
| API-843-13 | UC5 / 8 | classifier + service | From autobyteus-server-ts: `pnpm exec vitest run tests/unit/remote-access/network-interface-classifier.test.ts tests/unit/remote-access/node-network-service.test.ts`; run bundled service in Linux with real interfaces + reverse DNS and mirrored/nat/unset | M,L | Pass | API-843-13a-server-unit-tests.log, API-843-13b-tailscale-in-mirrored-wsl.log | 37 passed; mirrored returns Tailscale IPv4 and two admission addresses; other modes no lookup, no admission addresses | Network configuration defaults stubbed here, not in 16. |
| 13-R | UC5 / 8 | Reused | IMP-11..14, implementation handoff round 3 | per IMP | Pass in scope | IMP-11-groups.log, IMP-12-gates.log, IMP-13-recheck.log, IMP-14-classifier-mutations.log | 1015 server unit, 88 server E2E (88 skipped), typecheck within both baselines, M0–12 detected | Test-only delta in dd4f5c9b70 covered in 13. Unrelated native-input-history missing import on base, FU-843-04 / task 827, NOT counted as passing. |
| API-843-14 | UC5 / 8 | server build | Server Docker Release build-only 49518708897; Desktop archive job 152453291849 | CI | Pass | API-843-14-server-build.log | both package jobs, release uploads skipped | Exact e280546976. |
| API-843-15 | UC4 / 6 | Reused + diff | Extract customUnInstall via git show, compare with 792 clean-machine steps 6 and 8 (840 test build Keep) | M + prior W | Pass | API-843-15-uninstall-identity.log | 1496 identical bytes across four refs, prior Remove and Keep observations | No separate 840 Remove suite found. Never select Remove on this PC. |
| API-843-16 | UC5 / 8 | packaged node | Run API-843-16-wsl-probe.py via env -i in private WSL scratch; loopback health and authenticated GET /rest/remote-access/network without and with Tailscale interface | L | Pass | API-843-16-wsl-node.log, API-843-16-wsl-probe.py | Health and network 200 twice; local network unchanged, Tailscale only with actual /32; both exit 0 | Process-local negative control only. |
| API-843-17 | all | gates | Detached clean e280546976: pnpm check:test-catalog, pnpm check:module-cycles --ticket, python3.11 scripts/check_{licensing,repository_artifact_hygiene}.py | M | Pass | API-843-17-ticket-gates.log | 3619 files; target fffc6a9fa7, base 940936fd26, 0 new pairs, no warnings; hygiene and licensing pass | First gate setup missing web parser link; fixed without changing source. Integrated mode still belongs to delivery. |

## Acceptance-Criteria Proof

| AC | Critical | Cases | Result | Scope |
|---|---|---|---|---|
| AC-1 | Yes | 03,08,11 | Proven | Folder first, no mode dialog or UAC, HKCU and limited token. |
| AC-2 | Yes | 08,11 | Proven | Two refusals with no leftover probe; same installer accepted valid D: retry. |
| AC-3 | Yes | 09 | Proven | Different build at same path, silent, no permission, app reopened running new payload. Not a new-version feed test. |
| AC-4 | Yes | 06 | Proven | One accepted prompt on successful attempt, all-users update and data retained. No automatic migration. |
| AC-5 | Yes | 04b,05,07,08 | Proven | Refusal and exit before changes; after uninstall with Keep, per-user setup opens into existing workspace with settings marker and distro intact. |
| AC-6 | Yes | 07,10,15 | Proven | Per-user interactive, no consent and Keep default; unchanged Remove path reuses earlier real run. Supplementary all-users test split as in 07. |
| AC-7 | Yes | 01-R,02 | Proven | Outside NSIS byte-identical; actual CI builds complement source comparison. |
| AC-8 | Yes | 13,13-R,14,16 | Proven | Classification and admission facts including exclusion, and isolated network report. DEC-6 accepts a deliberately crafted mirrored /32 with false marks; no claim that marks authenticate a network. |
| UC-5 post-beta phone | No | 13,16 | Only The User Can Check | A paired phone reaching the user's beta node over their tailnet through the firewall, and release UI on their PC. Node evidence cannot prove that path. No access to their phone and no release in this round. |

## Validation confidence scorecard

| Category | Repository | Final | Support | Residual / what could improve it |
|---|---:|---:|---|---|
| Requirements and acceptance criteria | 50% | 95% | 01,05–11,13,15,16 | UI and UAC unproved from source alone. Cross-version feed exercise outside installer boundary would add release context. |
| Directness | 50% | 100% | 02–11,16 | All newly changed paths reached directly in packaged Windows/WSL code, including actual adapter and HTTP report; destructive Remove is unchanged and separately evidenced by 15. |
| Cross-boundary realism | 50% | 95% | 06,09,13,16 | Updater arguments reproduced, not a second feed; negative adapter fixture is child-only. |
| Environment, identity and fixture | 50% | 95% | 04,08,10–13,16 | Real UAC, settings and network. More PCs with different ACLs would improve breadth. |
| Failure, edge, lifecycle, recovery | 50% | 95% | 05–11,13,15 | Declines, retry, nested folders and reboot-free launch. Could exercise accepted elevated uninstall in one sequence on a disposable machine. |
| User surface / desktop | 50% | 95% | 05,06,08–10 | UI text, token, process and state checks. No browser-download SmartScreen claim. |
| Durable regressions | 90% | 90% | 01,13, IMP-02/14 | Structural installer specs catch mutations but require real UAC and page execution for full confidence. A dedicated interactive Windows fixture would improve this. |

- Simple mean over seven categories. Repository 390/7 = 55.7%. Final: 665/7 = **95%**. No applicable category below 90%; all material criteria directly supported, subject to noted proof limits..
- **Broader validation required:** project desktop, lifecycle and live local HTTP. Only an interactive Windows installation with UAC enabled shows page order, actual prompt and per-user shortcuts. Only a mirrored WSL host reproduces Windows' adapter representation. No renderer code changed; browser automation cannot exercise NSIS or the WSL facts source.

## Desktop, data and compatibility

- The earlier runtime ran the installer on the founder's PC, not an isolated guest. It closed, updated, uninstalled and reinstalled the active app. This departs from TESTING.md rule 2 and the ordinary isolated-desktop requirement, even though the founder had agreed to PC testing and assisted with UAC. Do not treat this as permission to repeat it. No deliberate deletion of his data. 12 verifies restoration of the released install, not a bit-for-bit snapshot of caches or logs. 16 uses separate scratch, clean environment, data, launch credential and ephemeral loopback port.
- Persisted data: **Not Affected**. No schema change/migration; representative existing data checked via workspace, shared-folders marker, distribution registration and app readiness (06–12). This is not an exhaustive audit of every chat. No compatibility-only requirement, code path, fallback, dual read/write or regression test. All-users servicing is an explicit current scenario (DEC-3), not a version shim.

## Durable coverage changed in the codebase

None by API/E2E. Existing changes reviewed upstream: web `scripts/__tests__/build-release/windowsInstallerPerUser.spec.ts` (added), `electron/updater/__tests__/windowsInstallerUpdate.spec.ts` (updated), server `tests/unit/remote-access/network-interface-classifier.test.ts` and `node-network-service.test.ts` (updated). No removals. The case 16 script is reproducible ticket evidence, not a shipped test.

## Dependencies emulated

| Dependency | Method and reason | Limit |
|---|---|---|
| Update trigger | 06/09: close app then actual electron-updater 6.8.9 NSIS arguments; no need to publish an unreleased build | Not the download or notification. Matching version avoids a server downgrade. |
| Network input | 13: service with real interfaces and reverse DNS but fixture route, config and store. 16: omit only the Tailscale adapter from the negative child's OS interface list | No host network change; no physical disconnect. |

## Temporary methods and cleanup

| Item | Owned | Outcome |
|---|---|---|
| Original Windows install / Linux distribution | No | Restored as in 12. Left existing NSIS temporary path to Windows; not unique to this run. |
| Windows drivers, tasks, private captures, fixture installers | Yes | 12: both PowerShell helpers ended, tasks and D:\ab843-work removed. Console host associated with the running app was not killed. Raw desktop frames excluded from ticket; only relevant installer/app views retained. Device and user identifiers redacted in text where appropriate. |
| WSL scratch | Yes | 13 removed. 16: two isolated test databases in RAM, both children stopped, private RAM and temporary directories removed. |
| Temporary build branch / Mac scratch and detached gate worktree | Yes | Detached worktree removed. Removed temporary branch at verified SHA 683b513103 and local scratch; retained only ticket evidence. CI artifacts follow workflow retention. |

## Round 1 result (historical)

**Pass — 95%, API-REV-001, broader validation Required and completed.** All eight ACs supported, no applicable category below 90%, no evidence-decision request. No in-scope failures outstanding. DEC-6 residual and user-only post-beta phone path above. The existing native-input-history failure remains assigned separately. Desktop build 49522903039 succeeded on attempt 2. This is branch evidence, not proof of the later merge or a release. The target advanced during the run; delivery must use the current target, check overlap and apply integrated gates before tagging. Next: proportional test review on the reviewed route.

## Round 2 — API-REV-002 (current)
DR-001/P-9, SR-006, IR-004, CRR-005. Reviewed Small / High. Cases 01–17 above retained as scoped in investigation; do not infer desktop readiness from 13/16. Same evidence folder. Base f16a53a1cc includes beta.2. No new base merge in this round.

### Cases — 2026-12-15 UTC
From ticket worktree root on macOS, commit 8a56e6876f (product 0ffa2532f8), unless specified. Evidence names relative to the same evidence folder above. Cases 01–17 retained for changes 1–6 only: IR-004 touches none of their product files. P-9 was not proven by them and needs its own desktop and peer cases.

| API-843- | Kind / scope | Command or step and environment | Result, evidence and notes |
|---|---|---|---|
| 18 | Reused / AC-9 | IMP-15 Vitest web focused; IMP-16 group + gates; IMP-17 Chromium fixture, exact invocations in headers and IMP-17-fixture.md | Pass. IMP-15-readiness.log (5 red before, 67 green after), IMP-16-gates.log (611 web including these, 116 script), IMP-17-panel.log, IMP-17-ready.png and IMP-17-off.png (selected with QR action vs disabled). No non-ticket paths in git diff 0ffa2532f8..8a56e6876f. These cover resolver, store, panel and Serve preference; no claim of actual Windows reachability. |
| 25 | Repository / gates | Clean detached tree, installed modules linked; pnpm check:module-cycles --ticket then pnpm check:test-catalog | Pass. API-843-25-static.log: target and base origin/personal f16a53a1cc, candidate 8a56e6876f, no findings or warnings, 3626 files in 65 groups. Tree removed. |
| 19 | Real build / AC-10 | gh workflow run release-desktop.yml --ref e2e/843-phone-validation -f publish_release=false; verify run SHA, gh api artifact ZIPs, match installer SHA-512 to latest.yml and WSL part and combined SHA-256 to manifest. Extract intact app-64.7z with bsdtar. | Pass. API-843-19-build.log: 49556066528 success, no publish; Windows 16888297007, WSL 16888725638. Version string beta.2; identify test by SHA, not label. App asar 19d306db…; joined 2777700310 bytes fdd502ab…. |
| 20 | Real Windows, setup / AC-10 | PowerShell via SSH. Verified free root, task, ports, registration and original app first. Installed unpacked CI payload without patching under D:\ab843-phone; verified remote hashes. wsl.exe --import AutoByteus-E2E-02ee760b2f7f64770a68 under profile’s distribution folder with matching archive --version 2. Run copy\AutoByteus.exe from limited interactive task, AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE=e2e, AUTOBYTEUS_ELECTRON_DATA_ROOT=D:\ab843-phone\profile, AUTOBYTEUS_ELECTRON_SERVER_PORT=42817. | Pass. API-843-20-install.log: matching hashes, medium integrity, contract 2, PID 11212 owns loopback CDP 42818, two running distributions, wslinfo --networking-mode mirrored, loopback response 200. Deliberate variation from round 1: side-by-side installation of the same files the installer writes, not running NSIS over the active beta.2. No replacement, migration or re-test of the installer wizard. |
| 21 | Real Windows UI / AC-10 | Playwright over SSH to test-only CDP, Nodes → Phone Setup → Advanced. Observe renderer requests and screenshot panel before showing a code. | Pass. API-843-21-panel.png: selected green Tailscale, Recommended, enabled Turn on and show QR code, default 443 command (no --https override) and free-port caution. API-843-21-panel.log: one HTTPS .ts.net status request, no LAN or tailnet IP self-probe, Serve status unreadable. No Serve command executed. Phone access initially off is distinct from readiness. |
| 22 | Real peer / AC-10 | Mac, route -n get 100.94.167.5, curl --noproxy '*' --interface 100.127.30.107 to status. Click QR, decode rendered SVG in memory, use mobileNodeSessionStore protocol over direct node:http socket bound to that source, validate peer on every response. Reopen panel for active devices and revoke only API843-Test-Mac. | Pass. API-843-22-pair.log: utun6, session 201 acknowledged HTTP, independent OpenCV scan matches, both origins http://100.94.167.5:42817. GraphQL anonymous 401, POST /rest/remote-access/pairing-exchanges 201, bearer POST /graphql PhoneCredentialCheck 200 Query without errors, active device labelled Tailscale, then zero active and same credential 403 REMOTE_ACCESS_DEVICE_REVOKED. API-843-22-probe.txt: temporary source excerpt for cases 22/23, paths generalized. No proxy, LAN, SSH data path, redirect or stored credential; SSH for UI only. |
| 23 | Real Windows / AC-10 | Select Same Wi-Fi or LAN separately. Allow in isolated profile and generate code; scan as in 22, check mirrored help, close and forget. | Pass. API-843-23-WiFi.png: allow action and Tailscale still recommended. API-843-23-wifi.log: POST 201, scan http://192.168.2.137:42817, help and cleanup. Tab and code test, no LAN pairing. Both screenshots mask text containing the machine name and predate the respective QR. |
| 24 | Restore / AC-10 | Turn off isolated phone access; window.close(), close SSH control master, verify task idle, guest registry path, root marker and no test processes or ports. wsl.exe --unregister only the test name, unregister owned task and remove owned root. Compare PowerShell preflight, remove validation ref using SHA lease, delete Mac scratch. | Pass. API-843-24-restore.log vs 20: app exit 0, root/task absent, no test ports or WSL registration, installed HKCU beta.2 PID 2492, creation time and both hashes unchanged. Original AutoByteus WSL running. Neither firewall nor Serve changed. No user app restart or test data in original profile. CI artifacts follow normal retention. |

### Acceptance-Criteria Proof — round 2

| Criterion | Cases | Result and boundary |
|---|---|---|
| AC-1…8 | 01–17 | Proven for unchanged changes 1–6, with the original limitations and DEC-6 above. AC-8 only proves the node side. |
| AC-9 | 18, 21–23 | Proven. Mirrored embedded IP fallback, no self-check, HTTPS retained and preferred only for matching node, no Tailscale fact and non-mirrored / remote / Docker controls. Unit and store checks supply the working-Serve and other mode variants. |
| AC-10 | 19–24 | Proven. The PC did not select its own Serve name; the actual QR carried its tailnet IP. A separate Mac using that QR, not the desktop itself, completed pairing, authenticated and lost access on revocation. Same Wi-Fi separate, original copy intact. No inference about other Serve configurations or a physical phone app. |
| AC-11 | Delivery after beta.3 | Not tested here / not yet proven. Explicit release-stage check in design, not an API-stage gate. The running beta.2 is not evidence of the released fix. Verify the updated installed app on this PC read-only after release. |

### Confidence and broader validation — round 2

**Required and completed**: the mocked probe and panel can pass even if the packaged app cannot make a usable code or a peer cannot reach it. Use the actual PC + isolated release-workflow app + mirrored WSL and a separate tailnet client (19–24). No live provider keys, configuration of Serve or phone hardware needed. Scores after repository checks assess change 7 before real proof; final scores include retained round 1 risks.

| Category | Repository | Final | Evidence and remaining limit |
|---|---:|---:|---|
| Requirements and acceptance criteria | 50% | 95% | 18 plus direct AC-10; staged release check remains Delivery’s. |
| Changed-boundary directness | 75% | 100% | 18 exercises resolver/store; 21–23 execute actual desktop and real routes. |
| Cross-boundary realism | 50% | 95% | 20–23; Mac implements the phone protocol, not an installed mobile client. |
| Environment, identity and fixture | 50% | 95% | Real PC, WSL and peer, isolated profile and port rather than personal install. |
| Failure, edge, lifecycle and recovery | 75% | 95% | 18 negative controls, 22 unauthorized and revoked reads, 24 restoration. No live Serve reconfiguration. |
| User surface / desktop | 50% | 95% | 21, 23 packaged UI, with working HTTPS variant covered by fixture only. |
| Durable regressions | 95% | 90% | Red-to-green resolver/store/panel cases retained. Combined score capped by round 1 installer fixture limit; no permanent two-machine fixture. |

Repository mean 445/7 = 63.6%; final 665/7 = **95%**. No applicable category below 90%. No unresolved API-stage blocker or evidence decision. Durable regression coverage unchanged here: keep IR-004 phoneConnectionWays.spec.ts, phoneAccessStore.spec.ts and PhonesPanel.spec.ts. The temporary Mac probe is evidence, not a catalog change.

### Latest authoritative result

**Pass — API-REV-002, 95%, Small / High, reviewed route; request proportional test review.** P-9 resolved on the reviewed build, not a release claim. Target advanced to 0c6fd3a63b during validation, including phone dictation and shellBridge changes. No base merge here. Delivery should check overlap, rerun applicable integration gates on the actual merge, and retain AC-11 for the released copy.
