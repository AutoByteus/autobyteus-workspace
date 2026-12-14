# API/E2E test progress — autobyteus-792

Part A / API-REV-001. Plan: api-e2e-coverage-investigation.md. Cases and results: api-e2e-execution-coverage-report.md. Times CET.

| Time | Case ID | Event | Result | Note |
|---|---|---|---|---|
| 2026-12-13 05:09:53 | A-REC | Started | | packed read fault, restore, selective retry |
| 2026-12-13 05:09:54 | A-REC | Completed | Pass | A-REC.log exit 0 |
| 2026-12-13 05:10:11 | A-ART | Started | | staged ticket licensing and hygiene |
| 2026-12-13 05:10:16 | A-ART | Completed | Pass | A-ART.log exit 0 |
| 2026-12-13 05:23:10 | A-REC | Started | | API-REV-002, packed six regressions, 770 control and interrupted retry |
| 2026-12-13 05:23:12 | A-REC | Completed | Pass | API-REV-002, A-REC-r2.log exit 0 |
| 2026-12-13 05:23:30 | A-ART | Started | | API-REV-002, staged licensing and path hygiene |
| 2026-12-13 05:23:35 | A-ART | Completed | Pass | API-REV-002, A-ART-r2.log exit 0 |
| 2026-12-13 07:23:35 | A-PINS | Started | | API-REV-003, DEC-010; HTTPS pins, /private/tmp/np792a-jNCXegzD |
| 2026-12-13 07:24:34 | A-PINS | Checkpoint | | Lima hash verified; remaining upstream downloads serial, no VM yet |
| 2026-12-13 07:25:12 | A-PINS | Completed | Pass | A-PINS.log exit 0 |
| 2026-12-13 07:25:12 | A-BOOT | Started | | DEC-010, one Mac installation and update on /private/tmp/np792a-jNCXegzD |
| 2026-12-13 07:25:22 | A-BOOT | Completed | Not Tested | preflight only: awk delimiter; node never invoked. See A-BOOT-preflight.log. |
| 2026-12-13 07:25:22 | A-BOOT | Started | | DEC-010, one Mac installation and update on /private/tmp/np792a-jNCXegzD |
| 2026-12-13 07:25:43 | A-BOOT | Checkpoint | | First boot 14582.9 ms at load1 38.90 to 40.64 |
| 2026-12-13 07:25:45 | A-BOOT | Completed | Fail | A-BOOT.log exit 1, inspect separate serial receipts |
| 2026-12-13 07:26:43 | A-BOOT | Started | | DEC-010 replacement, SKL-11 disk detection, Mac installation and update on /private/tmp/np792a-nDlCQ2CJ |
| 2026-12-13 07:27:07 | A-BOOT | Checkpoint | | Replacement first boot 15227.8 ms, load1 26.55 to 23.14, 100GiB disk observed |
| 2026-12-13 07:27:20 | A-BOOT | Completed | Pass | A-BOOT-pair.log exit 0, inspect separate serial receipts |
| 2026-12-13 07:28:08 | A-ART | Started | | API-REV-003, staged licensing and path hygiene |
| 2026-12-13 07:28:12 | A-ART | Completed | Pass | API-REV-003, A-ART-r3.log exit 0 |
| 2026-12-13 13:00:26 | B-REUSE | Started |  | Read command receipts and compare tree to IR-005/006. |
| 2026-12-13 13:00:55 | B-REUSE | Completed | Pass | IR-005/006 headers and results; see Cases. Simulated Windows only. |
| 2026-12-13 13:01:13 | B-MAC | Started |  | 24b90c1b321a61ff3ec93a277b7e2f14f6b86596 isolated fresh /private/tmp/b792-ylSiU9/w, release-desktop Mac ARM64 |
| 2026-12-13 13:03:06 | B-MAC | Checkpoint |  | Fresh checkout 24b90c1b32 and 119731 tracked-path check passed, licensing then frozen install. |
| 2026-12-13 13:04:01 | B-MAC | Checkpoint |  | Frozen install 8.7s. Web guards ran; awaiting packaging, Nuxt and main counts match prior baseline. |
| 2026-12-13 13:06:05 | B-MAC | Checkpoint |  | Web typecheck PASS (0 production, 85 test baseline), server build:full and renderer generated; Electron packaging stage. |
| 2026-12-13 13:07:25 | B-MAC | Checkpoint |  | Electron 42.11.16 arm64 downloaded, signing skipped per build log, DMG and ZIP underway. |
| 2026-12-13 13:09:09 | B-MAC | Completed | Pass | B-MAC.log 85 test baseline, no production errors. Server build:full, DMG and ZIP, Prisma engines and both helper checks, ok: node-pty spawn probe. No signing or distribution. |
| 2026-12-13 13:09:09 | B-RFB | Started |  | 24b90c1b32 Fastify desk routes incl private socket |
| 2026-12-13 13:09:17 | B-RFB | Completed | Pass | B-RFB.log 10/10. Real owner WS view and control receive RFB from a Unix listener, socket alone unavailable before starter, TCP regression and phone revocation. Test responder, not Xvnc. |
| 2026-12-13 13:09:17 | B-UI | Started |  | 12597c6080 authenticated first-start row + non-Chat picker consumers |
| 2026-12-13 13:09:36 | B-UI | Completed | Pass | B-UI.log 17/17; eight picker paths plus extension settings including freshly set up unavailable linux-x64 and visible own row; real components, simulated bridge and catalog. |
| 2026-12-13 13:09:36 | B-API | Started |  | Reuse B-MAC server build:full. Server typecheck and file / phone / two-server E2Es |
| 2026-12-13 13:10:28 | B-API | Checkpoint |  | Server source typecheck zero diagnostics; test baseline and routes next. |
| 2026-12-13 13:10:39 | B-API | Completed | Fail | B-API-setup.log Setup failure before E2Es: Brief Studio generated client TS2307. No frontend SDK dist in Mac build. Server src 0, tests same 848. Not a failed app requirement. |
| 2026-12-13 13:10:39 | B-API | Started |  | 12597c6080, supply missing frontend-sdk dist and typecheck, then four E2Es |
| 2026-12-13 13:11:47 | B-API | Checkpoint |  | Server gate passes with 848 test baseline; private-network 8 passed, 2 scripted-provider cases gated. |
| 2026-12-13 13:12:04 | B-API | Completed | Fail | B-API-prepared.log Server gate passes 0 production/848 baseline. 27 passed, 2 gated, 1 failed: phone-access-running-routes:327 stale exact list omits wslNetworking. API-owned assertion, not a basis for removing the field. |
| 2026-12-13 13:12:31 | B-API | Started |  | Updated exact keys, null and NAT/mirrored HTTP. Recheck affected route. |
| 2026-12-13 13:12:39 | B-API | Completed | Pass | B-API-route.log 5/5, strict new field, native null, NAT no addresses, mirrored reported. B-API-prepared also proves node-files 6, origin and phone 11, peer 8. Duplicate route checks counted once. |
| 2026-12-13 13:12:39 | B-UI | Started |  | Fixture router and dialog stub correction: rerun manager only |
| 2026-12-13 13:12:57 | B-UI | Completed | Pass | B-UI-row.log 9/9 with explicit dialog and router stubs. DS-B10 real unavailable card + own row; no automatic install. |
| 2026-12-13 13:12:57 | B-PEER | Started |  | Two previously gated cases only, real two-server relays, scripted AGY |
| 2026-12-13 13:13:16 | B-PEER | Completed | Fail | B-PEER-select.log Selection error: null peer at 278/359. The suite creates one stack in beforeAll and pairs in earlier cases, including PN-07. No pre-paired peer if these alone run. |
| 2026-12-13 13:13:16 | B-PEER | Started |  | Preserve setup order: start providers and pair nodes before peer delegation. |
| 2026-12-13 13:13:42 | B-PEER | Completed | Fail | B-PEER-chain.log 9 pass including PN-10. PN-08 line 280 calls getRunProjection, rejected by schema before delegation. Check base. No product attribution. |
| 2026-12-13 13:13:49 | B-PEER | Started |  | 0c5c22e231 fresh disposable local base only, full documented chain |
| 2026-12-13 13:14:11 | B-PEER | Checkpoint |  | Base frozen install complete; baseline build:full. Same query documented in 737 FU-737-02. |
| 2026-12-13 13:14:45 | B-PEER | Completed | Fail | B-PEER-base.log Same 9/10; PN-08 line 280. FU-792-10, same as FU-737-02, outside 792. No acceptance claim for this check. |
| 2026-12-13 13:14:57 | B-WEB | Started |  | 5c6eef640a final server and web type gates after test-only route and Nuxt deltas |
| 2026-12-13 13:16:21 | B-WEB | Checkpoint |  | Server baseline PASS; after Nuxt preparation, waiting on web gate. |
| 2026-12-13 13:17:17 | B-WEB | Completed | Pass | B-WEB.log 0 production; test baselines match 848 and 85. New tests compile, no baseline increase. |
| 2026-12-13 13:17:17 | B-PEER | Started |  | f8e930896d baseline test correction; full ordered file under scripted CLI |
| 2026-12-13 13:17:39 | B-PEER | Completed | Pass | B-PEER-fix.log 10/10, including PN-08 and PN-10. Baseline test fix f8e930896d, directed by Solution Designer under rule 9. Reads each run’s current history frames after 688 removed getRunProjection; unchanged relay, reply, view assertions. Closes FU-792-10 / FU-737-02. |
| 2026-12-13 13:17:39 | B-WEB | Started |  | f8e930896d server test typecheck delta for PN-08 |
| 2026-12-13 13:18:32 | B-WEB | Completed | Pass | B-WEB-peer.log 0 production, 848 matching tests. PN-08 only; web inputs unchanged. |
| 2026-12-13 13:18:32 | B-SDK | Started |  | Fresh SDK clone f8e930896d, release-application-sdk verify workflow local, dry runs only |
| 2026-12-13 13:20:26 | B-SDK | Checkpoint |  | Fresh f8e930896d, runner npm 10.9.8 + temp 11.21.3 standby registry 11/11 each. Frozen install 8.3s. |
| 2026-12-13 13:21:38 | B-SDK | Checkpoint |  | All four package tests 15/46/14/116 pass, release scripts 13 pass. Empty-folder install cases underway. |
| 2026-12-13 13:22:09 | B-SDK | Completed | Pass | B-SDK.log 11/11 twice; 15 contracts, 46 frontend, 14 backend, 116 devkit and 13 workflow tests. Four package-manager runs in empty folders and 4 dry runs, no publish. |
| 2026-12-13 13:22:09 | B-ART | Started |  | Clean graph inputs on ticket f8e930896d vs origin/personal |
| 2026-12-13 13:22:33 | B-ART | Completed | Pass | B-ART-graph.log No new reciprocal folder pair. Same four nonblocking depth flags as IMP-73: UI levels 2/3 are setup and picker localization, not a dependency back on a picker consumer; Electron 2/3 Windows composition uses host, registry, profile and update client, not Windows importing server. No exception. Strict after integration. |
| 2026-12-13 13:22:33 | B-SHELL | Started |  | Mac arm64 packaged from B-MAC; isolated profile and Playwright first window |
| 2026-12-13 13:22:45 | B-SHELL | Completed | Pass | B-SHELL.log electron-e2e-ready, port 53323, first window and adapter cleanup exit 0. No claim about Windows or concurrent user app. |
| 2026-12-13 13:22:45 | B-ENGINE | Started |  | Use built SDK starter, validate/start/dev against Mac package on owned loopback |
| 2026-12-13 13:22:56 | B-ENGINE | Completed | Pass | B-ENGINE.log Package is valid. Real devkit 0.4.1 on the Mac package, start and dev --no-open both serve GET 200 text/html and quit with code 0 on SIGINT. No global installation. |
| 2026-12-13 13:22:56 | B-MOBILE | Started |  | Rebuild mobile-web; MSP-28,37,101-1,101-4, paired phone and remote window with owned data |
| 2026-12-13 13:24:16 | B-MOBILE | Checkpoint |  | Fresh production mobile assets written; four selected cases using worktree server. |
| 2026-12-13 13:25:43 | B-MOBILE | Checkpoint |  | MSP-28 Pass. Remote Files window and attachment cases pending. |
| 2026-12-13 13:28:01 | B-MOBILE | Checkpoint |  | MSP-37 pass. Desktop remote node GET details recorded. MSP-101-4 underway. |
| 2026-12-13 13:28:39 | B-MOBILE | Completed | Fail | B-MOBILE-cold.log All four case assertions passed. Probe exit 1 for 4 unknown desktop errors at MSP-37: Vite 504 Outdated Optimize Dep, index.vue dynamic import. frontend.log shows two dependency optimizations/reloads; no phone case error. Cleanup 0 servers. |
| 2026-12-13 13:28:39 | B-MOBILE | Started |  | MSP-37 only after documented Nuxt optimizer warm-up. No exclusions. |
| 2026-12-13 13:30:44 | B-MOBILE | Checkpoint |  | MSP-37 warmed remote Markdown rendered; no optimizer reload in the warm dev log at this point. |
| 2026-12-13 13:32:47 | B-MOBILE | Completed | Pass | B-MOBILE-warm.log unknownBrowserErrors 0, no reload. Markdown and image read only, missing and folder refusals, four actual node requests. See B-MOBILE-MSP-37-markdown.png and B-MOBILE-MSP-28-sent-text.png. Prior three unaffected assertions stand; cold log includes upload statuses and agent read results. |
| 2026-12-13 13:32:47 | B-UI | Started |  | UC-B8 refusal, disk space and download recovery states |
| 2026-12-13 13:33:05 | B-UI | Completed | Pass | B-UI-failures.log 18/18. WSL_PROMPT_REFUSED, DOWNLOAD_FAILED, ARCHIVE_MISMATCH, C_BELOW_5_GB retry; no drive fits → Check again. Includes existing unsupported OS, virtualization and first install states. |
| 2026-12-13 13:33:05 | B-WEB | Started |  | Final web typecheck after WindowsSetup.spec.ts only |
| 2026-12-13 13:33:34 | B-WEB | Checkpoint |  | Nuxt types generated. Awaiting baseline comparison. |
| 2026-12-13 13:34:37 | B-WEB | Completed | Pass | B-WEB-setup.log 0 production; test files 85 in 35 files, matches. Only WindowsSetup.spec.ts changed since B-WEB-peer; no additional graph inputs. |
| 2026-12-13 13:35:37 | B-ART | Started |  | Remove only the verified API-REV-004 private root and check for owned processes. |
| 2026-12-13 13:36:44 | B-ART | Checkpoint |  | Zero matching processes and all three checkout identities verified. Removing the 29 GB tree. |
| 2026-12-13 13:38:39 | B-ART | Completed | Pass | B-ART-cleanup.log Zero running commands with the test root. Root removed, including clones, packaged outputs, test data, homes and raw logs. Evidence retained in ticket. |
| 2026-12-13 13:40:30 | B-ART | Started |  | Staged diff, licensing and hygiene; before records commit |
| 2026-12-13 13:40:35 | B-ART | Completed | Pass | B-ART-final.log, staged diff and paths, licensing and hygiene. |
| 2026-12-13 13:54:18 | B-PC | Started |  | Read-only readiness: is the approved interactive user logged in? No launch, task or WSL yet. |
| 2026-12-13 13:54:36 | B-PC | Checkpoint |  | B-PC-ready.log: matching logged-in user, no .wslconfig; four stopped distros, C: 20.23 GB and D: 126.68 GB free. No task, launch or host changes. |
| 2026-12-13 13:56:20 | B-PC | Completed | Pass | Preflight only, B-PC-ready.log; test app NOT run. D: and console available, node 24.13.0 on host; recheck before executing. |
| 2026-12-13 13:56:30 | B-CI | Started |  | Delivery desktop build_only 49112241661, SDK 49112239201; inspect SHA, jobs, artifacts and checksums before Windows use. |
| 2026-12-13 13:58:07 | B-CI | Checkpoint |  | Verified exact SHA ae327b1f13 for Desktop 49112241661, Server Docker 49112254036, Application SDK 49112239201; Windows jobs 151074880923 and 151074880961 running. |
| 2026-12-13 14:00:09 | B-CI | Checkpoint |  | Linux x64 / Check native and signed-record units: CI 83/84; (f) workflow drift. Compare with 0c5c22e231; no pin edits. |
| 2026-12-13 14:00:09 | B-CI | Started |  | Linux x64 (f) isolated snapshot A/B test in private temp folders. |
| 2026-12-13 14:00:18 | B-CI | Completed | Fail | B-CI-repro.log: base passes, ticket fails in the same repository drift assertion as B-CI-linux.log (83/84). No policy edits. |
| 2026-12-13 14:00:34 | B-CI | Checkpoint |  | Linux arm64 151074880941 fails same (f), 83/84; SDK verified and publish skipped. Windows jobs still building. |
| 2026-12-13 14:03:03 | B-CI | Started |  | Validate portable pre-CI test command on the same two exact snapshots. |
| 2026-12-13 14:03:07 | B-CI | Completed | Fail | B-CI-local-check.log: portable whole witness file 33/33 base vs 32/33 ticket; only (f) fails. TESTING.md requires this before dispatch on all hosts. |
| 2026-12-13 14:06:15 | B-CI | Started |  | Fetch windows-x64 artifact from exact release job via gh api and validate bytes. |
| 2026-12-13 14:06:59 | B-CI | Completed | Pass | B-CI-windows-x64.log. ZIP digest and installer checksum match. NSIS never run. No resources/server. Isolated copy, WslArchive URL substituted only. |
| 2026-12-13 14:07:29 | B-CI | Started |  | Fetch wsl-x64 artifact from exact release job via gh api and validate bytes. |
| 2026-12-13 14:10:32 | B-CI | Checkpoint |  | Server Docker 49112254036 successful: two image builds and packages; tag movement and release asset uploads skipped. WSL CI green, independent 2.43 GB retrieval in progress. |
| 2026-12-13 14:15:55 | B-CI | Completed | Pass | B-CI-wsl-x64.log: ZIP 16675887517 digest, manifest, two parts and concatenation verified, joined 2433231506; CI rejoin job passed. |
| 2026-12-13 14:15:55 | B-PC | Started |  | Limited D: staging and Windows devkit against unpacked copy; host preflight passed at 13:15 UTC. |
| 2026-12-13 14:16:28 | B-PC | Completed | Pass | B-PC-stage.log: Windows v24.13.0 devkit refused exe, directory, no path. D: staged; resources/server absent. |
| 2026-12-13 14:16:28 | B-PC | Started |  | Transfer and verify two WSL parts under D:; no launch until checks pass. |
| 2026-12-13 14:17:43 | B-PC | Completed | Pass | B-PC-stage.log: profile empty, contract 2, manifest and both parts match; all unrelated distros stopped. |
| 2026-12-13 14:17:43 | B-PC | Started |  | First start on Windows, D: e2e copy on port 42817; LIMITED interactive ab-api792r4. Watch owned app control port 42818 and WslArchive fixture 42819. |
| 2026-12-13 14:18:25 | B-PC | Completed | Fail | B-PC-start.log: ordinary Windows token, WSL done D: selected; DOWNLOAD_FAILED Error EPERM operation not permitted ftruncate at 0 bytes. No WSL import. Investigate before retry. |
| 2026-12-13 14:18:34 | B-PC | Started |  | Try again from owned renderer. Recheck error on existing 0-byte file; inspect only this app window. |
| 2026-12-13 14:18:49 | B-PC | Completed | Fail | B-PC-start.log Try again: download running → failed in 1 ms; 0/2433231506; same EPERM ftruncate. Screenshot B-PC-failure.png. |
| 2026-12-13 14:18:49 | B-PC | Started |  | Quit failed first start normally. Confirm owned process and node state. No import performed. |
| 2026-12-13 14:19:05 | B-PC | Completed | Pass | B-PC-start.log: window.close on isolated window, app exit 0, parent task Ready; two manifest GETs, no part, no guest, no other distro running. |
| 2026-12-13 14:19:22 | B-PC | Started |  | Original, unmodified WslArchive from app.asar: deterministic 5-byte response fresh, partial and complete; compare OS file handles with D: limited task vs macOS. |
| 2026-12-13 14:19:49 | B-PC | Completed | Fail | B-PC-repro.log: D: LIMITED untouched module fresh and partial fail JS:73; complete fails JS:102. a+ EPERM vs r+ ok. Same 3 pass on Mac. |
| 2026-12-13 14:19:49 | B-PC | Started |  | Cleanup by exact ownership: delete isolated task and staging root after checking no import and no owned processes, compare distributions and disks. |
| 2026-12-13 14:20:08 | B-PC | Completed | Pass | B-PC-cleanup.log: isolated task and exact D: root removed; no listeners, process or guest; C: 20.23 GB free. Four original distros stopped, no .wslconfig. Firewall untouched. |
| 2026-12-13 14:20:08 | B-CI | Checkpoint |  | Windows first start failed before import; collect remaining independent CI receipts. |
| 2026-12-13 14:23:56 | B-CI | Completed | Fail | B-CI-jobs.log final results. Desktop failed on both Linux CPUs only. Mac arm64/Intel, Windows x64, WSL archive, SDK and Server Docker completed successfully; release/publish skipped. Watches ended. |
| 2026-12-13 14:23:56 | B-ART | Started |  | Remove exact scratch root after all jobs end; staged checks on records, logs, repro and guide change. |
| 2026-12-13 14:24:30 | B-ART | Completed | Pass | B-ART-continuation.log: verified scratch removed; trimmed trailing log blanks; staged/review snapshot checks, licensing and hygiene passed. No background tasks. |
| 2026-12-13 14:39:42 | B-REUSE | Started |  | API-REV-005 IR-007 and CRR-004: prior failures first. Inspect targeted history and reuse IMP-80…87. |
| 2026-12-13 14:39:43 | B-REUSE | Completed | Pass | IMP-82 (f) green 33/33. IMP-85 Windows same reproducer 3/3, a+ control remains EPERM. IMP-80/81/83/84/86/87 stand. Only records after 65dccd40ae. |
| 2026-12-13 14:39:43 | B-CI | Started |  | New build_only desktop on ace5b3d1dd after IMP-82. No other workflow re-dispatch requested. |
| 2026-12-13 14:40:23 | B-CI | Checkpoint |  | 49116622140 initiated 13:39:45 UTC at reviewed ace5b3d1dd. Wait for successful Windows jobs and verify their exact artifacts individually before use. |
| 2026-12-13 14:41:45 | B-PC | Started |  | Read-only readiness for corrected app; recheck immediately before staging. |
| 2026-12-13 14:41:53 | B-PC | Completed | Pass | B-PC-005-ready.log: matching logged-in user; four stopped distros, no .wslconfig or task conflict. C: >20 GB, D: >126 GB free. |
| 2026-12-13 14:44:20 | B-CI | Checkpoint |  | 49116622140 Linux x64 and ARM64 Check native and signed-record units steps success (previously red). Fresh package jobs continue. |
| 2026-12-13 14:50:32 | B-CI | Completed | Pass | Linux portion, B-CI-005-linux.log: both CPUs 84/84, (f) green, packages uploaded. F-792-B11 resolved at hosted layer. |
| 2026-12-13 14:50:32 | B-CI | Started |  | Follow the Windows desktop and WSL archive jobs on the same run through ZIP and payload verification. |
| 2026-12-13 15:01:28 | B-CI | Checkpoint |  | B-CI-005-download.log: 16677846620 / 16677907285 ZIPs, part sizes and digests, joined 2433229770 SHA-256 6e2bd2f6… all verified. |
| 2026-12-13 15:02:14 | B-CI | Completed | Pass | B-CI-005-copy.log: exact IMP-85 module SHA-256 5960f52e…; app copy prepared from verified installer without execution, no server resources. |
| 2026-12-13 15:02:14 | B-PC | Started |  | Readiness recheck, fresh isolated Windows profile and verified transfer on D:. |
| 2026-12-13 15:03:58 | B-PC | Completed | Pass | Profile empty, contract 2. B-PC-005-stage.log: D: hash matches copy and both WSL parts. Four unrelated distros stopped. |
| 2026-12-13 15:03:58 | B-PC | Started |  | First start of real app from ace5b3d1dd. Limited interactive task ab-api792r5, launch and observe. |
| 2026-12-13 15:04:58 | B-PC | Checkpoint |  | PID 5036; WSL already on, D: selected. 14:04:54 UTC all 2433229770 bytes transferred on first launch, C: 20.23 GB free. No EPERM. |
| 2026-12-13 15:06:37 | B-PC | Completed | Pass | F-792-B1 fixed. B-PC-005-start.log: all 2433229770 bytes, real import, 125.201 s PID to ready. Health ok, running, D: 6119489536-byte disk. C: change 77.06 MB. |
| 2026-12-13 15:06:37 | B-CI | Started |  | Final desktop job dispositions. |
| 2026-12-13 15:06:47 | B-CI | Completed | Pass | 49116622140 all six build jobs green; Linux release signing and publication skipped; B-CI-005-jobs.log, DEL-B-CI-r2.md. |
| 2026-12-13 15:06:47 | B-PC | Started |  | First guest: CR-1 implicit mount, vncuser write, isolation and listeners. |
| 2026-12-13 15:09:33 | B-PC | Completed | Fail | B-PC-005-isolation.log: implicit share is rw 9p at intended target, marker verified on Windows, sudo and mount denied. localhost:5900 refused. Linux listeners violate B.13 AC-B14: supervisor starts websockify and socat plus Chromium debugging, even in NAT. Closed the isolated window; no mirroring. |
| 2026-12-13 15:09:33 | B-PC | Started |  | Follow the close at 14:07:31 UTC through DS-B5 150s deadline. Desktop processes stopped but starter and node still active at +95s. |
| 2026-12-13 15:10:19 | B-PC | Completed | Fail | B-PC-005-isolation.log: normal window.close at 14:07:31, 14:10:03.272 Forcing stop … Backend exit not confirmed; held process exit 1 despite app exit 0, e2e distro stopped. DS-B5 clean quit not demonstrated. |
| 2026-12-13 15:10:19 | B-PC | Started |  | Clean up only ab-api792r5 and verified test-owned distro, profile and transfer folder; capture isolated app logs relevant to failure first. |
| 2026-12-13 15:10:57 | B-PC | Completed | Pass | B-PC-005-cleanup.log: no child or ports, stopped owned distro, exact --unregister, disk gone, task and directory absent. Four other distributions still Stopped. No WSL-wide or firewall change. |
| 2026-12-13 15:10:57 | B-PC | Started |  | First-start Extensions screen lacked the engine or own row despite DS-B10. Verify the public catalog bytes/signature, view and binding logic versus component fixture. |
| 2026-12-13 15:12:41 | B-PC | Completed | Fail | B-PC-005-catalog.log + B-PC-005-start.log: DS-B10 not available state missing. Both renderer reads agree (1095 chars, no own row); verified signed catalog omits computer-engine. No catalog changes. |
| 2026-12-13 15:13:12 | B-CI | Started |  | AC-B12 size comparison only: historical Windows installer metadata, not a second binary or launch. |
| 2026-12-13 15:13:26 | B-CI | Completed | Pass | B-CI-005-copy.log: historical tag installer metadata 276222637 vs corrected branch 144250855 bytes; 47.78% smaller. No published artifact used. |
| 2026-12-13 15:14:25 | B-ART | Started |  | API-REV-005: verify private Mac transfer inventory, remove only that scratch, review staged evidence and run artifact gates. |
| 2026-12-13 15:14:40 | B-ART | Completed | Pass | B-ART-005.log: verified Mac scratch identity and manifest, removed exact inventory; both diff checks, licensing and repository artifact hygiene pass. |
| 2026-12-13 15:53:00 | B-REUSE | Started |  | API-REV-006. CR-8, 9 and 10 red/green, merge and test impact, approved runtime SHA. |
| 2026-12-13 15:53:10 | B-REUSE | Completed | Pass | B-REUSE-006.log IMP-88 fails for PID 6 before fix, 89 passes 16/16, 90 + 99 25/25, witness 33/33. Card IMP-92 102/102, final 98 16/16 and IMP-96 renders including narrow controls. IMP-101 local sign-in plumbing only. IMP-103 production errors 0 and existing test baseline; IMP-104 gates. Prior transfer, SDK and unaffected API, peer and phone coverage stand. No actual Windows pass inferred. |
| 2026-12-13 15:53:10 | B-CI | Started |  | Obtain DEC-023(a) branch-only runs for cee95ba020 from Delivery. Check fresh Windows and WSL jobs, real archive gate before staging. |
| 2026-12-13 15:53:57 | B-CI | Checkpoint |  | Confirmed Desktop 49124166445 and Server 49124169120 at reviewed SHA; await joined archive gate and Windows job. No payload downloaded. |
| 2026-12-13 15:53:57 | B-PC | Started |  | Read-only desktop/drive, test root and task, WSL and port preflight. |
| 2026-12-13 15:54:05 | B-PC | Completed | Pass | B-PC-006-ready.log Same logged-in desktop, C: >20 GB and D: >126 GB; no .wslconfig; four prior distributions stopped. No launch or changes. |
| 2026-12-13 16:04:24 | B-CI | Completed | Fail | B-CI-006-archive.log F-792-B14-CI. Allowlist correct, but Chromium reported No usable sandbox! (1586). Local page not rendered, 45 s deadline expired (1600–1607), exit 1. Listener check never ran. Upload skipped. No usable matching pair. |
| 2026-12-13 16:04:24 | B-CI | Started |  | Diagnose the release-runner failure from exact checkout and job. Check independent Server and other Desktop jobs to completion. No PC writes or artifact transfers. |
| 2026-12-13 16:05:50 | B-CI | Checkpoint |  | Server Docker both architectures and Linux desktop checks passed. WSL raw lines confirmed Chromium launch failed after desktop readiness. Await independent job dispositions; Recovery requires a local attempt. |
| 2026-12-13 16:05:50 | B-CI-local-check | Started |  | Recovery: exact first failing gate inputs from clean clone, unchanged page probe on isolated Mac. No Docker or Windows access. |
| 2026-12-13 16:07:34 | B-CI-local-check | Completed | Not Tested | B-CI-006-local.log Real local prerequisite attempt: ENOENT on the Linux-only helper before rendering, no /proc; not the hosted sandbox error. Linux x64 Docker required for the preceding two docker builds and the imported archive. No authorized independent Linux Docker engine here, and no authority to use host or Windows Docker. Job 151112487998 is the fresh real-image run. |
| 2026-12-13 16:09:22 | B-CI | Checkpoint |  | Application restart interrupted only the final job-status watch. Log checked: Windows build success, both Mac builds still running; resumed metadata read only. |
| 2026-12-13 16:09:37 | B-ART | Started |  | Remove exact owned Mac staging root and fresh recovery checkout; verify preconditions. No PC writes this round. |
| 2026-12-13 16:09:37 | B-ART | Completed | Pass | B-ART-006.log Scratch and clone gone. Windows preflight was read-only; no app, task, transfer, WSL start, network changes or credentials. |
| 2026-12-13 16:21:40 | B-CI | Completed | Pass | B-CI-006-jobs.log Desktop 49124166445 overall Fail only on WSL; Linux x64 and arm64 84/84 each incl. drift and both packaged startup checks, Mac x64/arm64 and Windows x64 jobs passed. Windows 16680543797 has no matching WSL upload; no binary downloaded. Server Docker build_only 49124169120 passed. SDK 49112239201 reused. No release. |
| 2026-12-13 16:21:40 | B-ART | Started |  | API-REV-006 final diff and artifact hygiene, named paths only. |
| 2026-12-13 16:21:53 | B-ART | Completed | Pass | B-ART-006.log: cached and full diff checks, licensing and repository artifact hygiene pass. |
| 2026-12-13 16:31:28 | B-REUSE | Started |  | API-REV-007 CR-11 recheck: compare gate-only delta and local receipts, reuse by impact. |
| 2026-12-13 16:31:37 | B-REUSE | Completed | Pass | B-REUSE-007.log IMP-105 red → 106 green including failure propagation, 108 confirms both payloads identical. IMP-107/110 type baselines, 109 graph, 111 artifact checks pass. No changes to IMP-99 witness inputs or IR-008 scripts and UI tests. No actual browser conclusion until B-CI. |
| 2026-12-13 16:31:37 | B-CI | Started |  | API-REV-007 F-792-B14-CI: verify fresh Desktop build_only, branch SHA, joined archive and post-sign-in listener evidence before any PC use. |
| 2026-12-13 16:32:14 | B-CI | Checkpoint |  | Desktop 49128267056 and Server Docker 49128269929 confirmed. Watching required matched pair. |
| 2026-12-13 16:43:53 | B-CI | Completed | Pass | B-CI-007-archive.log F-792-B14-CI resolved. Six exact programs at 1533, sandboxed page opened/fixture closed 1541; all three loopback listeners (29700, 37617, 37275) owned by packaged server PID 42, 1542–1548. Both WSL and Windows jobs succeeded. |
| 2026-12-13 16:43:53 | B-CI | Started |  | Fetch and verify only matched 16682561634 and 16682292622 from 49128267056. Verify package and stage disposable URL fixture. |
| 2026-12-13 16:43:59 | B-PC | Started |  | Limited-test PC preflight: console identity, free space, test paths and guest inventory before transfer. |
| 2026-12-13 16:44:07 | B-PC | Completed | Pass | B-PC-007-ready.log Desktop login matches, no test root/task, no active WSL, four existing registrations stopped, no config, ports free, C: >20 GB D: >126 GB. |
| 2026-12-13 16:52:54 | B-CI | Checkpoint |  | B-CI-007-download.log: fresh ZIP lengths, hashes, part files and joined image match runner hashes. Unpack only; do not run installer. |
| 2026-12-13 16:53:36 | B-CI | Completed | Pass | B-CI-007-copy.log B-CI-007-download.log: 2,433,241,970 joined, fb126334…; 5,844,123,648 unpacked. Installer 144,275,051 bytes vs 276,222,637 at prior tag (B-CI-005-copy.log); no resources/server. WslArchive 5960f52e… before test URL only. No NSIS execution. |
| 2026-12-13 16:53:36 | B-PC | Started |  | API-REV-007 create test-owned directory under D:, compare transfer and exact fixture digests. |
| 2026-12-13 16:55:11 | B-PC | Completed | Pass | B-PC-007-stage.log SHA-256 matches test app copy, manifest and both checked parts. Profile empty, contract 2, free space remains >20 GB C: and >123 GB D:. |
| 2026-12-13 16:55:11 | B-PC | Started |  | First start 05604f6fe0: limited temporary task, e2e copy on D: 42817. Monitor setup, D: growth and health. |
| 2026-12-13 16:57:32 | B-PC | Completed | Pass | B-PC-007-start.log PID 10056 → ready 119.626 s; to WSL 7.552 s, to import 59.148 s later (incl. transfer and verification), import 40.269 s, start 12.657 s. See timestamps for individual steps. C: reduction 73,797,632 bytes <1GB. B-PC-007-transfer.log disk 6,119,489,536 bytes on D:, version 1.5.16, status running and health ok. |
| 2026-12-13 16:57:32 | B-PC | Started |  | First guest NAT: guard HKCU registration name and BasePath; ss, owner tree, permissions, marker, memory. |
| 2026-12-13 16:57:48 | B-PC | Completed | Pass | B-PC-007-isolation.log Only packaged node PID 41 (starter 6) on 127.0.0.1:42817,41567,43975 and WSL DNS; six desktop programs, Unix socket 0600, Windows 5900 refused. vncuser no sudo or mount. No ordinary drive, implicit rw 9p at intended target, marker reached Windows. Guest used 911421440 bytes, VmmemWSL working set 1757360128. |
| 2026-12-13 16:57:48 | B-PC | Started |  | DS-B10 on actual first-start own window, inspect fallback and folder controls against catalog. |
| 2026-12-13 16:58:08 | B-PC | Completed | Pass | B-PC-007-card.log F-792-DS10 presence resolved: fallback title, unavailable notice, no Install, one Your AutoByteus and Shared folders with Add, no New computer. Same missing-ID catalog digest. Centered card in B-PC-007-engine.png. |
| 2026-12-13 16:58:08 | B-PC | Started |  | F-792-B14 live test runtime page in WSL using image BROWSER opener as vncuser; confirm with own desktop and control, verify post-launch ss owners. |
| 2026-12-13 16:58:44 | B-PC | Completed | Pass | B-PC-007-screen.log F-792-B14 live listener failure resolved. Post-open inventory unchanged: PID 41 alone plus WSL DNS. B-PC-007-view.png and B-PC-007-control.png show the local page and the expected success marker after actual mouse input across the 1920×1080 display. No account. |
| 2026-12-13 16:58:44 | B-PC | Started |  | F-792-B6 ordinary last window close on fresh held starter PID 6. Observe process exit and WSL state. |
| 2026-12-13 16:59:38 | B-PC | Checkpoint |  | Server exit 0 at 15:58:47 UTC, app exit 0 at :49. WSL still Running at +42s, health unavailable; check eventual status without guest exec. |
| 2026-12-13 16:59:38 | B-CI | Started |  | Final desktop and server job and artifact metadata; Delivery receipt 8447871238. |
| 2026-12-13 16:59:45 | B-CI | Completed | Pass | B-CI-007-jobs.log All six desktop build jobs green. Server Docker 49128269929 green (both architectures, dry index and packages). SDK 49112239201 reused. DEL-B-CI-r4.md at 8447871238. No authenticated Linux signing, tag, release or publication. |
| 2026-12-13 17:00:12 | B-PC | Completed | Fail | B-PC-007-quit.log CR-8 held exit 0 in under 1 s, task and Electron exit 0. No forced stop. However DS-B5 expects WSL to stop in about 15 s. At +70 s still Running, node and desktop gone, only WSL DNS, residual Relay(6) children ssh-agent, gpg-agent and xiccd. F-792-B6-residual requires follow-up on idle quit. |
| 2026-12-13 17:00:12 | B-PC | Started |  | Timed reopen without intervening teardown. Check retention, setup state and listener/desktop identity on still owned registration. |
| 2026-12-13 17:00:39 | B-PC | Completed | Pass | B-PC-007-reopen.log 5.405 s PID to ready, no download/import, same profile and D: registration, 1.5.16 Healthy and original marker. Old Relay(6), ssh-agent and xiccd persisted alongside the new session. Check added folder retention on Restart. |
| 2026-12-13 17:00:39 | B-PC | Started |  | DS-B10/AC-B8: real system picker under limited test profile, add Read and Change grants, confirm from both sides, Restart from row. |
| 2026-12-13 17:04:24 | B-PC | Completed | Pass | B-PC-007-shares.log Read-only write refused and read-write marker reached Windows; both persisted through row Restart (restarting → running/Healthy in 6.806 s; starter 818 → 1431). Folder list retained after reselecting Extensions. Unelevated caller sees same mount namespace as node, unlike SSH. Windows binary help observation timed out in /init; not definitive. No running nested computer for engine Restart now/later. |
| 2026-12-13 17:04:24 | B-PC | Started |  | AC-B6: idle >600s after Restart, no UI or WSL probes during interval. Check same PID and health at end, then normal quit. |
| 2026-12-13 17:06:32 | B-NET | Checkpoint |  | Not Tested: real secondary Docker node, user Linux coexistence and live Tailscale. Separate evidence decision for AC-B15. No permission to use those systems. |
| 2026-12-13 17:08:47 | B-NET | Checkpoint |  | DEC-024, SR-023 7f8e88e69c. Other evidence: Docker ways. Accepted unverified risks through FU-792-12. Second guest must stay inside the test grant. |
| 2026-12-13 17:14:55 | B-PC | Checkpoint |  | 605 s hands off; same starter 1431 and node 1483 on return. Healthy. Held exit 0 and task 0. No PC input until delayed WSL state check. |
| 2026-12-13 17:16:29 | B-PC | Completed | Fail | B-PC-007-idle.log Healthy, same starter 1431 and server 1483. Held exit 0 in 0.52 s, task and Electron 0. DS-B5 residue at +96 s: three Relays, three ssh-agent and xiccd pairs, one gpg-agent across all three server starts. No product TCP listener. F-792-B6-residual. |
| 2026-12-13 17:16:29 | B-PC | Started |  | Cold reopened test-only guest: reset after residue, no diagnostic guest calls while running, then quiet post-close period. |
| 2026-12-13 17:18:17 | B-PC | Completed | Fail | B-PC-007-cold.log Reopen from Stopped 8.126 s PID to ready. Held and outer exit 0. At +73 s the registration was still Running. Only then enter it: UID 1000 ssh-agent, gpg-agent and xiccd under Relay(6), elapsed ~91 s, supervisor log shows all tracked programs stopped. F-792-B6-residual reproduced from clean guest without prior diagnostic shells. |
| 2026-12-13 17:18:17 | B-PC | Started |  | CR-1 test: preplace a vncuser link at the unmounted share path, check start and Restart. Remove link and recover. |
| 2026-12-13 17:19:59 | B-PC | Completed | Fail | B-PC-007-link.log CR-1 mount guard PASS: no mount through the link, test marker retained, exact share Mount failed logged twice. F-792-B3-display: despite this, card claims always shared, not Missing (B-PC-007-link.png). Removing only the test link and its target and Restart restores the proper 9p mount. No disclosure observed. |
| 2026-12-13 17:19:59 | B-PC | Started |  | Live Local Tools list in Windows own window, compare nine app-browser tool names; Reset server data absence. |
| 2026-12-13 17:20:15 | B-PC | Completed | Pass | B-PC-007-tools.log 34 tools in the owned window including create_computer, read_url and search_web; none of nine browser-tool-contract names. No Reset server data. |
| 2026-12-13 17:20:15 | B-PC | Started |  | AC-B13: Chat workspace and Files with real picker and drag/drop to test input. |
| 2026-12-13 17:23:43 | B-PC | Completed | Pass | B-PC-007-files.log Outside refused with Share this folder first. Typed draft has no saved workspace yet per useStartSurfaceTools; register exact Linux path by normal authenticated API, reload, pick via native dialog → terminal at mapped path, Files test-write.txt showed WRITE-792-007. Unshared 24-byte r7-drop.txt reached node data, SHA 1edf176a… same, one Context File and no path pasted. Agent receipt not exercised on PC; see paired B-MOBILE. No send to real provider. |
| 2026-12-13 17:23:43 | B-NET | Started |  | NAT no address and setup steps on live Windows app; preflight DEC-023(d), Mac client, and stand-in boundaries. |
| 2026-12-13 17:24:13 | B-NET | Completed | Pass | B-NET-007-nat.log Actual NAT, no address or network way, no Allow in Nodes, warning and three setup steps include firewall for 42817. PC sole guest, test-only C: reserve >19 GB, no config/rule. |
| 2026-12-13 17:24:13 | B-NET | Started |  | DEC-024 second owned stand-in Linux; same archive, only D: test paths. No enabling automount or exposing user drive. |
| 2026-12-13 17:25:15 | B-NET | Completed | Pass | B-NET-007-standin.log Sole peer test Linux. Archive disables automount: verified test folder only at /mnt/c, not C:. Marker before and after outbound DNS and guest-to-node health ok. Test stand-in stopped. No user Linux. |
| 2026-12-13 17:25:15 | B-NET | Started |  | Authorized DEC-023(d) window. Restore immediately after LAN checks via exact .wslconfig content and ab-api792r7-42817; Mac staging restore-if-active.ps1 after test app quit. Check sole running guest before shutdown. |
| 2026-12-13 17:27:59 | B-NET | Checkpoint |  | Saved state visible on panel reopen. Only owned guest active. Confirmed WSL Restart 16:25:46 UTC, mirrored active. Delayed startup; pre-ready 16:26:34 listener guard 0/1, only DNS and no desktop listener. At +127 s held PID 6 SYN-SENT to 127.0.0.1:42817 with no listener. Check once ready. |
| 2026-12-13 17:29:56 | B-NET | Completed | Pass | B-NET-007-wifi.log Saved/restart warning shown; running mirrored, only node 214 on 0.0.0.0:42817 plus its two loopback listeners and WSL DNS. HTTP 403 before Allow. Rendered QR converted to PNG in memory; Mac paired 201, anonymous 401 vs paired 200, management denied 403. Node logs actual source. mDNS port/IP and node ID matched. Device revoked; visibility, LAN and phone controls disabled. B-NET-007-standin.log DNS and test-only mount healthy in both modes. Large startup delay examined separately. |
| 2026-12-13 17:29:56 | B-NET | Started |  | Immediate DEC-023(d) teardown; exact restore, WSL shutdown then test NAT again. |
| 2026-12-13 17:30:38 | B-NET | Completed | Pass | B-NET-007-restore.log Stand-in removed by exact name. Config absent and zero rules named ab-api792r7-42817; all five Stopped. Relaunch Healthy in 9.571 s; both requested and running nat, no network address, three node TCP listeners again loopback only plus WSL DNS. |
| 2026-12-13 17:30:54 | B-PC | Started |  | AC-B3 P-22 matching cmd.exe /c ver default vncuser refusal in LIMITED session after network restoration; check real mount inventory and test read. |
| 2026-12-13 17:31:02 | B-PC | Completed | Pass | B-PC-007-p22.log cmd.exe /c ver unavailable, status 127. Interop disabled, no Windows PATH or interop env. Only three named drvfs grants and previous marker readable. The harmless copied help binary in B-PC-007-shares.log timed out with no output rather than a specific refusal. |
| 2026-12-13 17:31:02 | B-PC | Checkpoint |  | B13 provider run not attempted on PC. Request alternative evidence for the final agent read, no account. |
| 2026-12-13 17:31:24 | B-ART | Started |  | Final app closure and exact cleanup, no active stand-in, confirmed NAT, test registration and task only. Capture timing for one-time network transition before removal. |
| 2026-12-13 17:32:24 | B-ART | Completed | Pass | B-PC-007-cleanup.log No task, application listener, test root, registration or disk left. Temporary setting absent, rule count zero. Network rollback in B-NET-007-restore.log. After Mac sed failed handling unregister output, checked disk/registration before proceeding; no retry. Original four still Stopped. All 26 Mac staging entries gone. |
| 2026-12-13 17:33:18 | B-ART | Started |  | Named files only: diff check from reviewed tree, licensing, artifact hygiene, and case-log checks. |
| 2026-12-13 17:33:29 | B-ART | Completed | Pass | B-ART-007.log Clean diff. Licensing 9,860; artifact gate 119,894 tracked files. Five previously untracked implementation dist trees untouched. |
| 2026-12-13 17:34:26 | B-PC | Checkpoint |  | DEC-025 other evidence accepted for agent read and P-22. AC-B15 ordinary drive automount proof moved to FU-792-12. R and J updated for focused failure-origin review. |
| 2026-12-13 18:10:53 | B-REUSE | Started |  | API-REV-008. Review failed boundaries first under IR-010; opening through clone-free git history and recorded results, no host execution of root scripts. |
| 2026-12-13 18:11:18 | B-REUSE | Completed | Pass | B-REUSE-008.log IMP-112/131 red; IMP-113 45/60 incl. stop/port + corrected redirected fixture IMP-115 15/15. IMP-114 →116 79/79 server; 117 32/32 Electron; 119/120 →121 61/61 Nuxt, 125 3/3 after last delta. IMP-123 Escape observation tracked as FU-792-13; IMP-124 blank selector corrected before IMP-126. Types 118/127 and guards 128…130 stand. No execution of guest launcher on host. |
| 2026-12-13 18:11:18 | B-CI | Started |  | Delivery running Desktop 49138647100 and Server Docker 49138649896; exact c1d87651fd. Monitor pair and real archive gate before downloads. |
| 2026-12-13 18:11:37 | B-PC | Started |  | DEC-023(b) read-only logged on user/session, volume, port, profile, WSL preflight via SSH. |
| 2026-12-13 18:11:44 | B-PC | Completed | Pass | B-PC-008-ready.log Console user matches; C: 19.8 GB D: 126.7 GB; no file/task/config/port conflict and four prior registrations Stopped. Repeat before creating anything. |
| 2026-12-13 18:22:55 | B-CI | Completed | Pass | B-CI-008-archive.log 151158671290 lines 1540,1548,1549–55: six programs only, sandboxed page opened and fixture closed; three server-owned loopback listeners PID 43. Windows 151158671396 also green. |
| 2026-12-13 18:22:55 | B-CI | Started |  | Fetch and validate only Windows 16686579720 and WSL 16686623106. Compare Delivery receipt to Actions, bytes, digests and manifest. |
| 2026-12-13 18:31:38 | B-CI | Completed | Pass | B-CI-008-download.log ZIP bytes and SHA of 16686579720/16686623106 match Delivery. Joined 2433233641 SHA 3c3d9de0…, unpackedBytes 5844107264. New 144278210-byte installer vs prior tag 276222637; no bundled server. Same original writer 5960f52e…; contract 2, URL-only fixture. Installer not run. |
| 2026-12-13 18:31:38 | B-PC | Started |  | DEC-023 isolation preflight repeat, private D: root only, scp and SHA checks. |
| 2026-12-13 18:31:55 | B-CI | Started |  | Read all job states for exact SHA. No dispatch or uploads. |
| 2026-12-13 18:33:10 | B-PC | Completed | Pass | B-PC-008-stage.log All seven SHA-256 values match, empty profile on D:, contract 2, free space C: >19 GB, D: >123 GB. |
| 2026-12-13 18:33:10 | B-PC | Started |  | Create LIMITED task, fresh setup on D: via actual desktop; no guest shell before first quit. |
| 2026-12-13 18:35:47 | B-PC | Completed | Pass | B-PC-008-start.log 1.5.16 Healthy 139.513 s PID to ready. 5.065 s to WSL, 81.655 s from there to import, 40.216 s import, 12.577 s start. C: reduction 40833024 bytes vs prelaunch, disk 6119489536 on D:. Root present, correct controls. |
| 2026-12-13 18:35:47 | B-PC | Started |  | Fresh app close. No extra guest sessions. Observe held exit and logged residual process names, time to Stopped by list only. |
| 2026-12-13 18:36:11 | B-PC | Completed | Pass | B-PC-008-quit.log Held exit 0, outer 0, logged ssh-agent, gpg-agent and xiccd. Stopped by 13.94 s after Ready, 15.59 s after app exit. No force. |
| 2026-12-13 18:36:11 | B-PC | Started |  | Reproduction of B-PC-007-cold from Stopped, no guest diagnostic sessions. Observe held exit and natural Stopped. |
| 2026-12-13 18:36:49 | B-PC | Completed | Pass | B-PC-008-cold.log From Stopped, 8.583 s to ready; no guest probe shells. Held and app exits 0. Cleanup: ssh-agent, gpg-agent, xiccd. Stopped ~15.04 s after outer exit, no forced terminate. |
| 2026-12-13 18:36:49 | B-PC | Started |  | DS-B2 link repair: place as vncuser only when unmounted, verify same-start mount and alias preservation, add independent folder. |
| 2026-12-13 18:37:31 | B-PC | Completed | Pass | B-PC-008-link.log SR-025 repaired the name on the first attempt. movedAside UTC 173658, alias still a link and target intact, real 9p mount, root.missing=false, second Read folder available and both markers read. |
| 2026-12-13 18:37:31 | B-PC | Started |  | Compare desktop process counts through actual row Restart, no residual agents; check both mounts. |
| 2026-12-13 18:38:00 | B-PC | Completed | Pass | B-PC-008-cycle.log 6.792 s; logged cleanup names/IDs match previous group (129,134,206). No previous PID left, same single set now under new desktop; new starter 496 and child 543, real marker and Read grant intact. |
| 2026-12-13 18:38:00 | B-PC | Started |  | No app input or guest probes for 605 s after Restart. Starter 496 and server 543. Then check original PIDs and normal close to Stopped. |
| 2026-12-13 18:39:59 | B-CI | Completed | Pass | B-CI-008-jobs.log Desktop 49138647100 and Server Docker 49138649896 first attempts green. All six desktop jobs, no authenticated Linux signing or release. SDK unchanged 49112239201. |
| 2026-12-13 18:45:25 | B-PC | Checkpoint |  | Idle test timer still active; no guest or app contact. Delivery receipt received independently. |
| 2026-12-13 18:48:35 | B-PC | Completed | Pass | B-PC-008-idle.log Healthy; same 496/543, 632 s alive. Both exits 0; cleaned 613 ssh-agent, 619 gpg-agent, 679 xiccd. Stopped ~15.08 s after app exit with no force. F-792-B6-residual resolved. |
| 2026-12-13 18:48:35 | B-PC | Started |  | AC-B3/B8 DS-B2/3a: second planted link plus loss of Windows source during start, row and filesystem, then Restart with original folder and marker. |
| 2026-12-13 18:49:17 | B-PC | Checkpoint |  | Real 9p mount failed as intended; API and UI agree on Missing, both links and target intact, no implicit path after repeat GET. |
| 2026-12-13 18:50:04 | B-PC | Completed | Pass | B-PC-008-missing.log Mount failed 0x2000, two links preserved, no implicit path recreated. Missing and Restart help, no selector, no Open. Recovered in 7.277 s, both controls back, real 9p write reaches Windows not link; independent Read refuses writes (expected stderr verified again). See B-PC-008-missing-row.png and -restored.png. F-792-B3-display resolved. |
| 2026-12-13 18:50:04 | B-PC | Started |  | Lifecycle after real browser use: local sign-in and control, verify guest listeners then close app. |
| 2026-12-13 18:50:52 | B-PC | Completed | Pass | B-PC-008-screen.log PID 545 alone serves TCP on loopback apart from WSL DNS. View only → Control, Continue showed 123792 in WSL (B-PC-008-screen-view.png and -control.png). Held and app exits 0; stopped in 15.37 s after exit. |
| 2026-12-13 18:50:52 | B-PC | Started |  | Occupied and empty mount names as vncuser; prove contents preserved, real host folder and rights. |
| 2026-12-13 18:52:08 | B-PC | Completed | Pass | B-PC-008-contents.log Nonempty moved intact to UTC 175101, new root 0:755 beneath mount. Empty user dir replaced without further movedAside. Both markers and prior objects survived, healthy mounts; 7.944 and 7.921 s to ready. |
| 2026-12-13 18:52:08 | B-NET | Started |  | DEC-023(d) CR-14: real setup transition and mirrored launch in owned distribution; MAC client and rollback. |
| 2026-12-13 18:53:26 | B-NET | Checkpoint |  | Restart WSL and AutoByteus → error 11860 ms EADDRINUSE; actual network Mirrored but no node. Check recovery via visible Restart AutoByteus, then cold opening; rollback mandatory. |
| 2026-12-13 18:53:32 | B-NET | Completed | Fail | B-NET-008-start.log Saved and warning correct. Reached mirrored, but 11.860 s to error. PID 76 failed to bind 0.0.0.0:42817 (EADDRINUSE); no node. Six FIN_WAIT_2/CLOSE_WAIT pairs afterwards. See B-NET-008-start-failure.png. AC-B15. |
| 2026-12-13 18:53:32 | B-NET | Started |  | Recovery through the real Restart AutoByteus button after setup failed. |
| 2026-12-13 18:53:52 | B-NET | Completed | Fail | B-NET-008-retry.log PID 271 also EADDRINUSE at 17:53:43 UTC; closed sockets in same states, no listener. Error, stale Healthy field is not evidence of success. |
| 2026-12-13 18:53:52 | B-NET | Started |  | Quit from error, verify socket and WSL state, time fresh mirrored opening independently and check Mac path. |
| 2026-12-13 18:54:42 | B-NET | Completed | Fail | B-NET-008-reopen.log Outer exit 0 but guest still Running with supervisor 239, Xvnc 250, dbus and copyq. Test guest only terminated for cleanup. Time a new start separately. AC-B6 error path. |
| 2026-12-13 18:54:46 | B-NET | Started |  | Later mirrored open from Stopped, verify performance, listener ownership, retained data and Mac client. |
| 2026-12-13 18:55:11 | B-NET | Completed | Fail | B-NET-008-cold.log Six TIME_WAIT on 42817 before and after. PID 78 server-exited 1 on EADDRINUSE, START_FAILED in 8.274 s. Same screen. No child listener. AC-B5/B15. |
| 2026-12-13 18:55:18 | B-NET | Started |  | Confirm residual desktop after closing a fresh failed opening; hands off 32+ seconds after task exit. |
| 2026-12-13 18:56:07 | B-NET | Completed | Fail | B-NET-008-errquit.log Confirmed: app exits 0, server already exited 1, WSL Running, supervisor 41, Xvnc 52 and other desktop processes. Guarded exact termination for cleanup only. |
| 2026-12-13 18:56:11 | B-NET | Started |  | Contrast a mirrored opening from Stopped after old port entries have disappeared; real listener check and Mac. |
| 2026-12-13 18:57:04 | B-NET | Completed | Pass | B-NET-008-clear.log 0 entries → ready in 8.695 s. Server 78 owns only non-WSL TCP sockets; data intact. PC 192.168.2.137 reached, 403 before Allow from 192.168.2.158 confirmed by app.log. Both exits 0 and stopped. Does not clear earlier failures. |
| 2026-12-13 18:57:05 | B-NET | Started |  | Restore previous state by exact name, WSL shutdown when no user guests active, then reopen test copy in NAT. |
| 2026-12-13 18:57:54 | B-NET | Completed | Pass | B-NET-008-restore.log No config or rule; NAT in 9.511 s, no Wi-Fi address, TCP only PID 51 loopback and WSL DNS. Held exit 0, app exit 0 and stopped. |
| 2026-12-13 18:57:54 | B-PC | Started |  | Verify stopped task, guest identity, ports, disk; unregister only the test profile and delete exact owned staging and task. |
| 2026-12-13 18:58:15 | B-PC | Completed | Pass | B-PC-008-cleanup.log Only original four registrations, all Stopped. Test guest, disk, task, folder and Mac staging gone. C: 19741523968 bytes free. No app installation. |
| 2026-12-13 18:59:27 | B-NET | Started |  | Temporary Electron shutdown differential: never started, healthy, exited before readiness. No actual WSL or host networking. |
| 2026-12-13 18:59:33 | B-NET | Completed | Fail | B-NET-008-probe.log Never launched → no stop, healthy → stop, exit(1) before health → no cleanup at all. 1/3 red. Confirms omitted request, not OS semantics. Spec and scratch removed. |
| 2026-12-13 18:59:53 | B-ART | Started |  | Named ticket evidence only; diff, licensing and hygiene; probe removed. No product edits. |
| 2026-12-13 19:00:03 | B-ART | Completed | Pass | B-ART-008.log Clean; licensing and repository artifact hygiene passed. Named ticket evidence only. |
| 2026-12-13 19:35:35 | B-REUSE | Started |  | API-REV-009. Verify CR-15/16 corrections and recorded IMP-132…143 outcomes by impact. |
| 2026-12-13 19:35:56 | B-REUSE | Completed | Pass | B-REUSE-009.log IMP-132 red→133 41/41; 134 pre-health red, 135 unaffected 40 stand; 136 fixed ready observation, 138 global-fetch red→139 63/63 incl. loopback, stop and private discovery. IMP-137 baseline restored 140; 141/142 guards, 143 server pass. Not real OS or desktop proof. |
| 2026-12-13 19:36:13 | B-CI | Started |  | Requested fresh B11 proof: assess the two runner paths for normal Docker start. |
| 2026-12-13 19:36:13 | B-CI | Completed | Not Tested | Normal Docker entrypoint is not started by build_only; WSL archive under Docker is not Docker mode. See B-CI report row and evidence request. |
| 2026-12-13 19:36:20 | B-ENGINE | Started |  | Fresh AC-B11 final-tree starter suite on Darwin, Docker defaults, no host Docker. |
| 2026-12-13 19:36:31 | B-CI | Started |  | Watch Desktop 49147711947 jobs for only this pair and require real sign-in gate. |
| 2026-12-13 19:37:02 | B-ENGINE | Completed | Pass | B-ENGINE-009-starter.log 55/55, including exact bind, timeout, supervisor, update and rollback; real port and subprocess, fixture server packages, no Docker daemon. |
| 2026-12-13 19:37:16 | B-SHELL | Started |  | Prepare current Mac launch safety boundary in private dist and check harness availability. No app launched. |
| 2026-12-13 19:37:33 | B-SHELL | Completed | Pass | B-SHELL-009-prep.log Current safety boundary compiled for Playwright harness with no worktree build mutation; no runtime claim. |
| 2026-12-13 19:38:34 | B-PC | Started |  | DEC-023(b) verify active Windows console, disk reserve, existing distributions, ports and paths before staging. |
| 2026-12-13 19:38:54 | B-PC | Completed | Pass | B-PC-009-ready.log Same logged-on user; C: 19717832704 D: 126674444288 free, no conflicting task, file or listener, prior four guests Stopped. Repeat at stage. |
| 2026-12-13 19:47:52 | B-CI | Started |  | Runtime hand-over 19:45; resumed. Record finished Linux Desktop jobs and Server Docker run on 110d507787. |
| 2026-12-13 19:47:52 | B-CI | Completed | Pass | B-CI-009-linux.log Both jobs success: clean ubuntu:24.04 AppImage runtime check and "Packaged server startup validation passed" (x64 line 2796, ARM64 line 2783). Native Linux runners; no Docker node. |
| 2026-12-13 19:47:52 | B-CI | Completed | Pass | B-CI-009-docker.log Both architectures build; multi-arch index dry-run check passed; beta pointer and release upload skipped. Images pushed untagged by digest, as build_only does. Not a container start. |
| 2026-12-13 19:50:48 | B-PC | Started |  | Repeat preflight, create private test root on D:, transfer verified test copy and archive. |
| 2026-12-13 19:53:07 | B-CI-009-archive | Completed | Pass | B-CI-009-archive.log both success; archive job lines 1535 (six programs), 1543 (Chromium opened the sign-in page, fixture listener closed), 1544-1550 (server PID 43 owns loopback 29700/39113/46071). Runner check, not Windows PC or shutdown proof |
| 2026-12-13 19:57:17 | B-CI-009-download | Completed | Pass | B-CI-009-download.log both ZIP digests match; manifest, part 1 e16b0165, part 2 e8eac474 and joined c8353ea5 (2433232558 bytes, unpackedBytes 5844115456) verified; same values as Delivery's receipt |
| 2026-12-13 19:57:17 | B-CI-009-copy | Completed | Pass | B-CI-009-copy.log NSIS SHA-512 matches latest.yml, resources/server absent, WslArchive code identical to round 008 (SHA-256 5960f52e), only change is URL http://127.0.0.1:42819/; test copy only, not the installed product |
| 2026-12-13 19:58:07 | B-ART-009-starter-in-archive | Completed | Pass | B-ART-009-starter-in-archive.log /opt/autobyteus/starter present with node-starter.mjs; 22 of 22 files (20 starter modules, autobyteus-wsl-start, supervisor-autobyteus-server.conf) identical to the source commit. This is the WSL archive made from the server image, not a Docker image pull |
| 2026-12-13 19:58:47 | B-PC-009-stage | Completed | Pass | B-PC-009-stage.log all SHA-256 values match (archive parts e16b0165/e8eac474, manifest 144c72c4); clean profile on D:, launch contract 2, no resources/server; C: free 19.7 GB, D: free 123 GB |
| 2026-12-13 19:58:47 | B-PC-009-start | Started |  | Create LIMITED /it task, first setup on D: through the real desktop app; no guest shell before first quit. |
| 2026-12-13 20:01:16 | B-PC-009-start | Completed | Pass | B-PC-009-start.log ready/done 129 s after app start (download to import 81 s of it, start 12.6 s); vhdx 6119489536 bytes on D:, C: used about 41 MB more; medium integrity, e2e profile |
| 2026-12-13 20:01:16 | B-NET-009 | Started |  | NAT healthy baseline, then NAT to mirrored through Phone Setup (F-792-B15-bind retest first). |
| 2026-12-13 20:06:00 | B-REPRO-009-electron-websocket | Completed | Defect shown | B-REPRO-009-electron-websocket.log: closeAllConnections closes idle HTTP, leaves open WebSocket. |
| 2026-12-13 20:06:12 | B-NET-009-mirrored | Checkpoint | bind delayed 119.5 s, then healthy | server-port-busy until TIME_WAIT expired; Mac unpaired 403. Restart-while-polling next. |
| 2026-12-13 20:09:30 | B-NET-009-phone | Checkpoint | Settings restart FAILED in mirrored mode | PortConflictError from desktop 5 s pre-launch check; failed screen. Retry next. |
| 2026-12-13 20:10:07 | B-NET-009-phone | Checkpoint | retry OK 9.4 s; client stopped | Next: Settings restart with no remote client. |
| 2026-12-13 20:10:44 | B-NET-009-phone | Checkpoint | no-remote-client restart OK 6.6 s | Re-pair and repeat to confirm the failure with a paired client. |
| 2026-12-13 20:12:33 | B-CI-009-jobs | Completed | Pass | B-CI-009-jobs.log all desktop build jobs (both macOS, both Linux, Windows x64, WSL archive) and Server Docker succeeded, first attempt; signing and Release publication skipped (build_only) |
| 2026-12-13 20:14:30 | B-SHELL-009 | Started |  | Final-commit Mac ARM64 app, isolated e2e launch: health, Phone Setup, restart, clean quit (AC-B11). |
| 2026-12-13 20:14:38 | B-MAC-009-build | Completed | Pass | B-MAC-009-fetch.log job 151187696613 build and upload success on 110d507787; artifact 791275035 bytes sha256:edd8d39e verified; nested app zip SHA-512 matches; isolatedLaunchContract 2. Not installed |
| 2026-12-13 20:14:56 | B-SHELL-009-launch | Completed | Pass | B-SHELL-009-launch.log healthy, server child of the desktop; Phone Setup Off, network 200 with wslNetworking null, no WSL card; restart running after 2.4 s, old server gone, new child on same port; clean close, not forced, exit 0, no listeners, data root removed. Phone access enable and private network on Mac not exercised (optional; that path is unchanged) |
| 2026-12-13 20:18:38 | B-NET-009-reopen | Started |  | Quit from window close while mirrored with the paired client polling, then reopen immediately (reviewer priority 3). |
| 2026-12-13 20:19:20 | B-NET-009-reopen | Completed | Pass | B-NET-009-reopen.log quit exit 0 in 4 s; app.out: stopping, server exit 0, desktop stopped, no forced stop; reopen ready 4.6 s after app start (11.4 s after close), no server-port-busy, client 200 again |
| 2026-12-13 20:19:20 | B-NET-009-clean | Started |  | Quit, wait for WSL Stopped and VM shutdown (>60 s), reopen from clean. |
| 2026-12-13 20:21:14 | B-NET-009-clean | Completed | Pass | B-NET-009-clean.log distribution Stopped within 20 s, VM gone at 80 s; reopen ready 9.4 s after app start, no server-port-busy, marker RETAIN-792-009 kept, paired client 200 again |
| 2026-12-13 20:22:06 | B-NET-009-restore | Completed | Pass | B-NET-009-restore.log rule count 0 and no .wslconfig; reopen ready 10 s after launch, wslinfo nat, node bound 127.0.0.1:42817 |
| 2026-12-13 20:22:06 | B-NET-009-repeat | Started |  | Exact repeat of the failed sequence: NAT->mirrored Phone Setup restart (owners captured), enable Phone access, pair, Settings restart with bind watch. |
| 2026-12-13 20:23:05 | B-NET-009-mirrored | Completed | Pass | B-NET-009-mirrored.log F-792-B15-bind resolved: healthy after 125 s (server-port-busy every 5 s until 119.5 s), 0.0.0.0:42817, Mac unpaired 403. Not at once: 3 renderer connections closed by the node left TIME_WAIT (F-792-B15-ws) |
| 2026-12-13 20:23:05 | B-REPRO-009-electron-websocket | Completed | Fail | B-REPRO-009-electron-websocket.log idle HTTP socket closed by the client; open WebSocket stays open (readyState 1 after 4 s, server socket open). The design premise in DS-B12 part 1 is false for WebSockets |
| 2026-12-13 20:26:59 | B-NET-009-repeat | Completed | Fail | B-NET-009-repeat.log same PortConflictError 13 s after click (2 of 2 first stops of a switched VM with a paired client); Windows refused 127.0.0.1 and 0.0.0.0:42817 for >70 s with no listener, free only after the WSL VM shut down |
| 2026-12-13 20:27:18 | B-NET-009-fresh | Started |  | Clean mirrored VM (no switch), pair, Settings restart: is a first restart with a phone connected broken in general? |
| 2026-12-13 20:32:52 | B-NET-009-fresh | Completed | Pass | B-NET-009-fresh.log port free 0.8 s after click, node bound again by 19:31:39, running; the failure does not occur on a fresh mirrored start |
| 2026-12-13 20:33:22 | B-PC-009-failed-start | Started |  | CR-16 A: kill only the test node as it starts (guarded root watcher) -> failed screen -> Restart AutoByteus. |
| 2026-12-13 20:34:14 | B-PC-009-failed-start-retry | Completed | Pass | B-PC-009-failed-start.log failed screen (server exit 137 before health) with the desktop still running; retry running 8.4 s after the click |
| 2026-12-13 20:34:14 | B-PC-009-failed-quit | Started |  | CR-16 B: failed start again, then close the window from the failed screen (F-792-B6-error recheck). |
| 2026-12-13 20:38:46 | B-PC-009-failed-quit | Completed | Pass | B-PC-009-failed-quit.log failed screen (server exit 137 before health) with the desktop running; close: app exit 0 in 3 s, --stop sent ('Ending remaining vncuser processes' 19:36:09.682), no forced stop line, distro Stopped 16-18 s after exit, VM gone 77 s. F-792-B6-error resolved |
| 2026-12-13 20:39:18 | B-PC-009-post-health | Started |  | CR-16 post-health variant: healthy app, kill only the test node, failed screen, retry, kill again, close. |
| 2026-12-13 20:41:51 | B-PC-009-post-health | Completed | Pass | B-PC-009-post-health.log each post-health kill: status error 'Server process exited with code 137' and failed screen; both retries running again; close: app exit 0 in 3 s, --stop sent 19:40:31.219, no forced stop line, distro Stopped about 16 s after exit, VM gone 76 s |
| 2026-12-13 20:42:06 | B-PC-009-idle | Started |  | AC-B6: 10 minutes hands-off, then quit and watch the distro stop. |
| 2026-12-13 20:54:16 | B-PC-009-idle | Completed | Pass | B-PC-009-idle.log same starter 6, server 42, supervisord 32 and Xvnc 50 alive 630 s after ready, healthy; close: app exit 0 in 4 s, server exit 0, desktop stop without force, distro Stopped about 16 s after exit, VM gone 76 s |
| 2026-12-13 20:54:38 | B-ENGINE-009-docker-node | Started |  | DEC-026 Docker-mode boot in the test Linux. |
| 2026-12-13 20:55:40 | B-ENGINE-009-docker-node | Completed | Pass | B-ENGINE-009-docker-node.log Docker limit 30000 ms, no WSL variable, no flag; built-in 1.5.16 health 200 as child of the starter; SIGTERM: server and starter exit 0, port released, folder removed. Two first boots failed on the fixture only (no .env). Not a container: supervisor runs it as root there, and entrypoint.sh itself was not run |
| 2026-12-13 20:55:55 | B-NET-009-noclient | Started |  | Narrow F-792-B5-restart: first Settings restart of a switched mirrored VM with no connected device. |
| 2026-12-13 21:00:49 | B-NET-009-noclient | Completed | Fail | B-NET-009-noclient.log switch bound after about 2 min; restart: PortConflictError 13 s after the click, Windows refused 127.0.0.1 and 0.0.0.0:42817 for >70 s; retry 65 s after the failure ran. No connected device is needed (F-792-B5-restart, 3 of 3 first stops of a switched VM) |
| 2026-12-13 21:02:39 | B-PC-009-restart-nat | Started |  | Settings Restart Server from healthy in NAT on this commit. |
| 2026-12-13 21:05:33 | B-PC-009-restart-nat | Completed | Pass | B-PC-009-restart-nat.log restarting then running 7 s after the click, no server-port-busy, server exit 0; close: distro Stopped about 16 s after exit. A second click was not made (the Settings view had reset; no result) |
| 2026-12-13 21:06:22 | B-NET-009-held | Started |  | Does the refused port clear while the WSL VM stays up? |
| 2026-12-13 21:19:19 | B-REPRO-009-wsl-port-hold | Started |  | Isolate the trigger of F-792-B5-restart with two spare ports. |
| 2026-12-13 21:24:30 | B-REPRO-009-wsl-port-hold | Completed | Pass | B-REPRO-009-wsl-port-hold.log diagnostic, not reproduced: ports were refused right after use but free by 78 s and at 167 s, with and without failed binds. Simple failed-bind leak ruled out under these conditions |
| 2026-12-13 21:24:56 | B-REPRO-009-guest-bind | Started |  | Would the server have been reachable if the desktop had not refused? |
| 2026-12-13 21:28:30 | B-REPRO-009-guest-bind | Completed | Pass | B-REPRO-009-guest-bind.log diagnostic: restart refused again (PortConflictError); Windows bind EADDRINUSE with nothing listening, yet the Linux listen succeeded and Windows got its reply on 127.0.0.1. The desktop pre-launch check alone stops the restart |
| 2026-12-13 21:28:52 | B-ART-009-cleanup | Started |  | PC cleanup of everything this round created. |
| 2026-12-13 21:30:40 | API-REV-009 | Completed | Fail | Result recorded; PC cleaned; focused failure-origin review requested. |
| 2026-12-13 21:31:25 | B-ART-009-cleanup | Completed | Pass | B-ART-009-cleanup.log: test distro, task and folder removed; four original distributions Stopped; no setting or rule. |
| 2026-12-13 21:31:25 | B-ART-009-checks | Completed | Pass | diff check, licensing and artifact hygiene pass. |
| 2026-12-14 04:34:37 | API-REV-010 | Started |  | Plan recorded; build runs 49205296751 and 49205299916 waiting. |
| 2026-12-14 04:34:43 | B-ENGINE-010-starter | Started |  | whole starter suite |
| 2026-12-14 04:35:16 | B-ENGINE-010-electron | Started |  | whole Electron suite |
| 2026-12-14 04:36:14 | B-ENGINE-010-starter | Completed | Pass | 55/55 |
| 2026-12-14 04:36:14 | B-ENGINE-010-electron | Completed | Pass | 688/688 |
| 2026-12-14 04:36:14 | B-REPRO-010-netstat-parser | Completed | Pass | real PC output parsed |
| 2026-12-14 04:36:14 | B-PC-010-ready | Completed | Pass | clean |
| 2026-12-14 04:49:03 | B-PC-010-first-holder | Started |  | Windows program on 0.0.0.0:42817, both test guards skipped, first install from the fixture |
| 2026-12-14 04:52:03 | B-PC-010-first-holder | Completed | Pass | B-PC-010-first-holder.log refused at Start with 'Backend port 42817 is already in use' and port-holder-792.exe (PID 14256); log 'Windows listeners on port 42817' 246 ms after the start began; after the program stopped, Try again reached ready in 13 s. Screen: B-PC-010-first-holder.png; holder run: B-PC-010-holder-program.log |
| 2026-12-14 04:52:26 | B-PC-010-relay | Started |  | NAT: WSL relay on 42817 while running; Restart Server |
| 2026-12-14 04:52:52 | B-PC-010-relay | Completed | Pass | B-PC-010-relay.log wslrelay.exe listens on 127.0.0.1:42817 while the node runs; Restart Server reached running in 6 s (the relay had gone by the check: 'Windows listeners on port 42817: nothing'). The check with a relay present is in B-NET-010-slow-note. |
| 2026-12-14 04:52:52 | B-PC-010-later-holder | Started |  | quit; Windows program on 42817; reopen; Restart AutoByteus with and without it |
| 2026-12-14 04:54:04 | B-PC-010-later-holder | Completed | Pass | B-PC-010-later-holder.log refused 0.2 s after start with port-holder-792.exe (PID 11216) on the 'AutoByteus isn't responding' screen (B-PC-010-later-holder.png); Restart AutoByteus refused again in 0.1 s; after the program stopped, running in 7 s. Holder run: B-PC-010-holder-program.log |
| 2026-12-14 04:54:05 | B-NET-010-slow-note | Started |  | quit; Linux listener in the guest; reopen; release after 170 s |
| 2026-12-14 04:55:45 | B-SHELL-010 | Started |  | packaged Mac app, isolated e2e: launch, restart, port conflict during restart, quit |
| 2026-12-14 04:58:39 | B-NET-010-slow-note | Completed | Pass | B-NET-010-slow-note.log relay not counted ('Windows listeners on port 42817: nothing' with wslrelay pid listening); starter server-port-busy from remainingMs 299992; 'Still starting. This can take a few minutes.' at 101 s (B-NET-010-slow-note.png); running 174 s after launch, past the old 150 s bound |
| 2026-12-14 04:58:39 | B-MAC-010 | Completed | Pass | B-MAC-010-fetch.log built from a fresh checkout at the reviewed commit; digests match; extracted only |
| 2026-12-14 04:58:39 | B-SHELL-010 | Completed | Pass | B-SHELL-010-launch.log running/health 200; no wsl card, wslNetworking null; conflict screen names node (PID) with the shared guidance and recovers (B-SHELL-010-port-conflict.png); clean quit, nothing left. Attempts 1-2 stopped on a test-harness click and are kept as -attempt logs |
| 2026-12-14 04:58:49 | B-NET-010-switch | Started |  | NAT to mirrored: saved setting + firewall rule, restart WSL from Phone Setup |
| 2026-12-14 05:00:21 | B-REPRO-010-reuseport | Completed | Pass | B-REPRO-010-reuseport.log probe answered: both EADDRINUSE with no Linux socket on the port, while the control shares a free port with reusePort. SO_REUSEPORT does not shorten the wait (not a product failure) |
| 2026-12-14 05:01:38 | B-NET-010-switch | Completed | Pass | B-NET-010-switch.log 'Restarting WSL and AutoByteus… / This can take about two minutes.' from the first second (B-NET-010-switch-note.png); starter waited 114 s for the port (server-port-busy from remainingMs 299990) and the app was running 126 s after the confirm; Windows lists no listener on 42817 in mirrored mode; health 200 from the Mac over the LAN |
| 2026-12-14 05:02:05 | B-NET-010-restart | Started |  | mirrored: Restart Server with and without the VM held; Restart AutoByteus held; reopen held |
| 2026-12-14 05:03:37 | B-NET-010-restart | Completed | Pass | B-NET-010-restart.log running in 12 s and 7 s; each check read 'Windows listeners on port 42817: nothing' and the node bound at once (no server-port-busy). Last round 5 of 5 ended at 'port in use' |
| 2026-12-14 05:03:37 | B-NET-010-start-failure | Started |  | kill the new node before health |
| 2026-12-14 05:04:16 | B-NET-010-start-failure | Completed | Pass | B-NET-010-start-failure.log screen and status show the node's own failure 'Server process exited before health was available (code 137)', no port-conflict block ('Windows listeners on port 42817: nothing'); Restart AutoByteus with the VM held reached running in 7 s (B-NET-010-start-failure.png) |
| 2026-12-14 05:04:16 | B-NET-010-reopen | Started |  | quit and reopen with the VM held |
| 2026-12-14 05:04:41 | B-NET-010-reopen | Completed | Pass | B-NET-010-reopen.log starting then running 5 s after launch; 'Windows listeners on port 42817: nothing' and server-started 0.4 s later |
| 2026-12-14 05:04:41 | B-NET-010-mirrored-holder | Started |  | Windows program on 42817 in mirrored mode |
| 2026-12-14 05:11:31 | B-NET-010-mirrored-holder | Completed | Pass | B-NET-010-mirrored-holder.log refused 0.2 s after start by name (PID 1896); after release the check read nothing, the node waited 106 s for the port (inside 300 s) and the app is running. While the VM was held up, Windows gave the program no bind for 171 s, so the conflict arises when the program has the port first. The log notes an application restart on the test Mac that cut the watch; the state was read afterwards |
| 2026-12-14 05:12:06 | B-NET-010-restore | Started |  | quit, restore network settings, reopen NAT |
| 2026-12-14 05:12:40 | B-NET-010-restore | Completed | Pass | B-NET-010-restore.log config absent, rule count 0; NAT again, running 10 s after launch, only WSL's relay on 42817 |
| 2026-12-14 05:12:56 | B-ART-010-cleanup | Started |  | PC cleanup |
| 2026-12-14 05:13:53 | B-NET-010-clean | Started |  | rebuild the isolated copy; mirrored reopen after the VM has shut down |
| 2026-12-14 05:22:12 | B-NET-010-clean | Completed | Pass | B-NET-010-clean.log starting then running about 10 s after launch; 'Windows listeners on port 42817: nothing', node started 3 s later with no port wait; guest listens on 0.0.0.0:42817, networking mirrored |
| 2026-12-14 05:23:34 | B-API-010 | Started |  | the three earlier server E2E test changes on ab74281aeb |
| 2026-12-14 05:26:11 | B-API-010 | Completed | Pass | 25 server E2E across 3 files, incl. PN-08/PN-10 with the scripted runtime gate |
| 2026-12-14 05:26:11 | B-UI-010 | Completed | Pass | 49/49 |
| 2026-12-14 05:37:04 | B-PNET-011 | Planned |  | server build then gated private-network E2E |
| 2026-12-14 05:39:20 | B-PNET-011 | Completed | Pass | ran 05:37:21Z-05:38:59Z at c71112f874 (source 01057df23e): 10/10 with PN-08 and PN-10; B-PNET-011.log |
| 2026-12-14 06:40:50 | B-UI-011 | Completed | Pass | row added 2026-12-14 06:44:51, after the run: 6/6, B-UI-011.log; two harness-error attempts kept |
| 2026-12-14 06:41:36 | B-ART-011 | Completed | Pass | row added 2026-12-14 06:44:51, after the run: starter 22/22 equal, B-ART-011-archive.log |
| 2026-12-14 06:44:51 | B-CI-011 | Started |  | Desktop 49225904656, Server Docker 49225908790 at 7def4fb3e0; Linux, Windows, WSL and Docker jobs success, macOS jobs building |
| 2026-12-14 06:50:13 | B-SHELL-011 | Started |  | CI macOS arm64 app of run 49225904656, isolated e2e profile |
| 2026-12-14 06:51:07 | B-SHELL-011 | Completed | Pass | 06:50:13-06:50:45Z: run, Settings restart, port taken, Restart Server recovery, clean quit; B-SHELL-011-launch.log |
| 2026-12-14 06:51:07 | B-CI-011 | Completed | Pass | all Desktop and Server Docker build_only jobs success (macOS done 06:46:11Z); macos-arm64 downloaded and digest-checked; B-CI-011-jobs.log, -download.log |
| 2026-12-14 07:14:07 | B-LINUX-012 | Planned |  | user request: run the Linux ARM64 desktop app (CI run 49225904656) in an Ubuntu 24.04 VM on this Mac |
| 2026-12-14 07:16:45 | B-LINUX-012 | Started |  | Linux ARM64 AppImage in the Ubuntu 24.04 VM, first start on a fresh machine, default flags |
| 2026-12-14 07:22:10 | B-LINUX-012 | Completed | Pass | fresh start journey (times in B-LINUX-012-desktop.log); first attempts stopped on the Ubuntu sandbox permission and two script errors |
| 2026-12-14 07:23:25 | B-LINUX-012-docker | Completed | Pass | public launcher with the new arm64 image in the VM; row added 2026-12-14 07:27:58, after the run |
| 2026-12-14 07:26:56 | B-LINUX-012-upgrade | Completed | Pass | previous release then ticket build on its data; row added 2026-12-14 07:27:58, after the run |
| 2026-12-14 08:19:24 | CM-0 | Completed | Pass | clean-machine step 0 state read before install (set up by Solution Designer) |
| 2026-12-14 08:19:24 | CM-1 | Started |  | step 1: founder installs v1.5.17-beta.2 |
| 2026-12-14 09:02:54 | CM-1 | Completed | Pass | installed for all users to D:\Program Files (his choice); SmartScreen dialog not observed by me |
| 2026-12-14 09:02:54 | CM-2 | Completed | Fail | beta.2 'Restart now' does nothing (FU-792-14, fixed in 840); after the restart setup reached Running on D: by itself |
| 2026-12-14 09:03:02 | CM-3 | Started |  | quit/reopen first, then agent, files, shared folder, computers, restart |
| 2026-12-14 09:18:17 | CM-3 | Completed | Pass | all items; one finding outside the list: F1 typed Windows path refused with a wrong message |
| 2026-12-14 09:18:36 | CM-3a | Started |  | Windows restart; founder signs in and opens the app |
| 2026-12-14 09:23:06 | CM-3a | Completed | Pass | founder signed in and opened it (10:22:15); healthy by 10:22:33; messages and shared folder kept |
| 2026-12-14 09:23:06 | CM-4 | Started |  | Phone access setup card |
| 2026-12-14 09:34:25 | CM-4 | Completed | Pass | card steps, pairing, Restart Server 15.5 s, quit/reopen; LAN health 200 from the Mac; phone itself rechecked in CM-3a-repeat |
| 2026-12-14 09:34:25 | CM-3a-repeat | Started |  | Windows restart after step 4; founder signs in, opens the app, looks at his phone |
| 2026-12-14 09:40:43 | CM-3a-repeat | Completed | Pass | founder: phone connects and opens the run after the Windows restart; he reports the PC's Computers screen black for a long time (F3, investigating) |
| 2026-12-14 09:40:43 | CM-F3 | Started |  | Computers screen black/slow on the PC: measure and find the cause |
| 2026-12-14 09:59:08 | CM-F3 | Completed | Fail | desktop black ~135 s after each start in mirrored mode (xrdb to closed port hangs); phone 'Opening your runs' not reproduced |
| 2026-12-14 10:46:39 | CM-5 | Completed | Fail | beta.3 installed with data kept, but not by itself: permission prompt and installer window (840-F4) |
| 2026-12-14 10:47:31 | CM-NEXT | Planned |  | after steps 6-8, leave beta.3 installed with data; next run (from Solution Designer, 840 parts 2-4): update beta.3 to next beta (build-windows artifact): AC-11 no setup pages, at most one Windows prompt, app reopens; AC-7 first start logs 'LAYER installed', files match, data kept; AC-4 desktop within 15 s on three starts; AC-8 next start logs 'unchanged'; AC-10 installer layer id = archive mark |
| 2026-12-14 10:51:45 | CM-6 | Completed | Pass | Remove: distro, Linux, downloads, app files, shortcuts, entry, record gone; his D:\AutoByteus checkout unchanged; empty program folder and 275 MB updater cache stay |
| 2026-12-14 11:16:05 | CM-7 | Started |  | WSL turned off again, restarted 11:54; founder downloads beta.3 with the browser, installs only-for-me; UAC No then Yes; real Restart now. Watch: /private/tmp/ab792pc.SNUBJf (state7.ps1, s7/ screenshots) |
| 2026-12-14 11:45:04 | CM-7 | Started |  | Founder chose: I download, he installs. beta.3 put in C:\Users\happy\Downloads over SSH (curl), SHA256 matches the release; internet-download mark (ZoneId=3) added as a browser does, so this is not a real browser download. He installs it himself. |
| 2026-12-14 11:50:50 | CM-7 | Started |  | checkpoint: per-user install (folder D:\Program Files\AutoByteus chosen by him), WSL turned on, Restart now pressed (1074 12:47:29), reopened by itself 12:48:51; downloading |
| 2026-12-14 12:09:39 | CM-7 | Completed | Pass | reinstall of beta.3 by the founder with WSL off: setup, Restart now, reopen, running; per-user install, folder of his choice |
| 2026-12-14 12:09:39 | CM-8 | Completed | Pass | Keep is the default; reinstalled for all users; opens with data, no setup |
