# API/E2E Test Progress

Your own progress log while tests run. The conversation can be compacted in the middle of a run, and afterwards you may not remember which cases already ran, which one was running, or how they ended. This file tells you. Read it first whenever you pick the run back up, or are unsure what has already run.

- Write a `Started` row right before a case begins and a `Completed` row with its result right after it ends, before the next case starts. During a long case, add `Checkpoint` rows.
- Only add rows; never change earlier ones.
- Keep it to progress. What a case ran, its evidence and what it proves go into the execution report's Cases table when the case completes.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Scratch on the Mac: the folder named in `/private/tmp/ab843.current` (installers, `pcw.sh`, `getshot.sh`); on the PC `D:\ab843-work` (agent `ab843-agent`, watcher `ab843-watch`); temporary remote branch `e2e/843-installer-build`; build run 49502564362 on `2bc38ab5ac`.
- The founder is at his PC (Tailscale set-up open at 10:02); nothing is installed or changed there until he says go.

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-15 09:03:27 | API-843-02 | Started |  | Desktop Release build_only run 49502564362 on 2bc38ab5ac (temporary branch e2e/843-installer-build) |
| 2026-12-15 09:03:27 | API-843-01 | Started |  | installer specs rerun on the Mac; reuse IMP-01..04 |
| 2026-12-15 09:03:56 | API-843-01 | Completed | Pass | 6 + 2 spec tests pass; no source change since 9e0d97bc5e so IMP-01..04 hold; evidence API-843-01-installer-specs.log |
| 2026-12-15 09:05:54 | API-843-04 | Completed | Pass | PC as found: stable v1.5.17 for all users, health 200; driver (agent, watcher, recorder) running in D:\ab843-work; nothing installed or changed yet |
| 2026-12-15 10:29:25 | API-843-13 | Started |  | (a) server unit files on e280546976 on the Mac; (b) probe in the PC's mirrored WSL later, after the founder's go |
| 2026-12-15 10:29:32 | API-843-13 | Checkpoint |  | (a) done: 37 server unit tests pass on e280546976 (evidence API-843-13a). (b) waits for the founder's go |
| 2026-12-15 10:47:30 | API-843-13 | Completed | Pass | real service in the PC's mirrored WSL: mirrored finds tailscale 100.94.167.5 + .ts.net name; nat and unset find none; evidence API-843-13a/13b |
| 2026-12-15 10:47:30 | API-843-05 | Started |  | founder said go at ~11:52. Installer from run 49518704129 (e280546976), sha256 f95755475ce8..d3d260, run by hand and silent over the all-users stable v1.5.17 |
| 2026-12-15 10:52:00 | API-843-05 | Completed | Pass | hand run: refusal box with the designed text, nothing changed; silent run exit 2; state identical (evidence API-843-05). Found: his app updated itself to 1.5.18-beta.1 at ~11:06 (API-843-04b); rebuild with matching version for the update cases (run 49522903039 on temp commit 683b513103) |
| 2026-12-15 10:52:00 | API-843-04 | Checkpoint |  | baseline at 10:05 is stale: the PC holds beta 1.5.18-beta.1 (all users) since ~11:06, by his own updater; see evidence API-843-04b |
| 2026-12-15 10:53:06 | API-843-02 | Checkpoint |  | first run 49518704129 (e280546976, version 1.5.17) cancelled by me to unblock the queue; rerun 49522903039 on temp commit 683b513103 (= e280546976 + autobyteus-web version 1.5.18-beta.1 only) is the build under test |
| 2026-12-15 11:06:53 | API-843-06 | Started |  | all-users update by the updater's arguments, founder's click #1; installer from run 49522903039 (683b513103), sha256 456e8b34e6c5..c738 |
| 2026-12-15 11:10:36 | API-843-06 | Checkpoint |  | attempt 1: prompt unanswered 123 s -> installer ended, nothing changed, app left closed, reopened by me; waiting for the founder to confirm he is at the PC before attempt 2 |
| 2026-12-15 11:18:20 | API-843-06 | Checkpoint |  | attempt 2 started, founder said ready |
| 2026-12-15 11:20:29 | API-843-06 | Completed | Pass | attempt 2: prompt answered Yes in 6 s; elevated inner run installed; app reopened by itself not elevated, no installer window; HKLM kept; app.asar changed; data kept (evidence API-843-06-*) |
| 2026-12-15 11:20:29 | API-843-07 | Started |  | silent all-users uninstall /S /allusers, founder's click #2 |
| 2026-12-15 11:23:11 | API-843-07 | Checkpoint |  | attempt 1 (12:20:52): prompt for Un_A.exe unanswered 122 s, timed out, nothing changed; attempt 2 started |
| 2026-12-15 11:26:26 | API-843-07 | Completed | Pass | prompt shown on all attempts (consent.exe), unanswered twice by the founder (timed out); the removal was run elevated from SSH: HKLM entry, files, shortcuts gone, data and distro kept (evidence API-843-07) |
| 2026-12-15 11:26:26 | API-843-08 | Started |  | fresh interactive install of the new build, no clicks from the founder: pages, refusal of C:\Program Files\AutoByteus, folder page returns, D:\Program Files\AutoByteus installs |
| 2026-12-15 11:33:04 | API-843-08 | Completed | Pass | first page is the folder page (no install-mode page), installer not elevated; C:\Program Files\AutoByteus and C:\Program Files\New\AutoByteus refused with the designed text, folder page returned, nothing created; D:\Program Files\AutoByteus installed, HKCU only, no consent.exe, app opened not elevated with data (evidence API-843-08-*). Cosmetic: button reads "Install" while the box is open |
| 2026-12-15 11:33:04 | API-843-10 | Started |  | per-user uninstall, interactive: I click; default answer Keep, no permission prompt |
| 2026-12-15 11:35:05 | API-843-10 | Completed | Pass | interactive per-user uninstall as the user: no consent.exe; question default No (focused), answered with Enter; HKCU entry, files, shortcuts gone; data, distro, shared-folders hash kept (evidence API-843-10-*) |
| 2026-12-15 11:35:05 | API-843-09 | Started |  | per-user update: silent per-user install of the released v1.5.18-beta.1, open/close, then the new build with --updated /S --force-run unelevated |
| 2026-12-15 11:37:30 | API-843-09 | Completed | Pass | per-user update: released v1.5.18-beta.1 installed per user (silent), then ab843-new.exe --updated /S --force-run unelevated: no consent.exe, no installer window, same folder, app.asar changed, app reopened by explorer with --updated, HKCU only, data kept (evidence API-843-09-per-user-update.txt) |
| 2026-12-15 11:37:30 | API-843-11 | Started |  | uninstall (Keep), then nested new folder D:\ab843-work\nested\New\AutoByteus installs interactively; refused C:\Program Files\New\AutoByteus already shown to create nothing (API-843-08) |
| 2026-12-15 11:39:57 | API-843-11 | Completed | Pass | interactive install to D:\ab843-work\nested\New\AutoByteus (two missing parents): installed, 97 files, no probe file, not elevated, no consent.exe; empty parents stay after uninstall (C-2); refused C:\Program Files\New\AutoByteus created nothing (API-843-08). Cleanup uninstall ran from SSH (disclosed) (evidence API-843-11-nested-folder.txt) |
| 2026-12-15 11:39:57 | API-843-12 | Started |  | restore the PC as found: released v1.5.18-beta.1 for all users in D:\Program Files\AutoByteus, app reopened, remove my files |
| 2026-12-15 11:43:18 | API-843-12 | Completed | Pass | Released beta.1 restored, HKLM, original folder + app.asar, reopened in user session, six processes health 200; no test helpers/tasks or PC scratch. Left pre-existing NSIS temp path. Local/CI cleanup after build verification. |
| 2026-12-15 11:43:18 | API-843-02 | Checkpoint |  | Windows, WSL, Linux x64 and ARM64, Intel macOS passed. macOS ARM64 never acquired hosted runner: retry job only. |
| 2026-12-15 11:43:19 | API-843-03 | Started |  | Read manifests and digest from local Windows artifacts (runs 49518704129, 49522903039) |
| 2026-12-15 11:43:51 | API-843-03 | Completed | Pass | Both ZIP and latest.yml matches, requestedExecutionLevel asInvoker |
| 2026-12-15 11:43:51 | API-843-14 | Started |  | Review exact SHA Server Docker and desktop build + server bundle logs |
| 2026-12-15 11:45:08 | API-843-14 | Completed | Pass | Docker release build-only amd64 and arm64 server package steps successful; WSL archive job passed same SHA (desktop dispatch later cancelled) |
| 2026-12-15 11:45:08 | API-843-16 | Started |  | Prepare same-run WSL archive and isolated node proof, no PC network change |
| 2026-12-15 11:45:46 | API-843-15 | Started |  | Compare uninstall hook with released beta and base; review original Keep and Remove results |
| 2026-12-15 11:45:59 | API-843-15 | Completed | Pass | Unchanged uninstall hook; prior 792 step 6 Remove and 840 test build Keep (792 step 8) reused; Keep exercised 07/10. |
| 2026-12-15 11:45:59 | API-843-17 | Started |  | Clean local checkout of e280546976; gate results on committed trees. |
| 2026-12-15 11:48:00 | API-843-17 | Completed | Pass | Clean checkout; ticket module cycle no new pair (linked web node_modules to resolve Vue parser); catalog 3619; licensing and hygiene OK. |
| 2026-12-15 11:51:48 | API-843-16 | Checkpoint |  | Downloading verified same-run WSL artifact; private RAM-backed scratch allocated. Probe isolates port, data, owner and adapter filter to its test process. |
| 2026-12-15 11:56:48 | API-843-16 | Checkpoint |  | Verified WSL ZIP, parts and rejoined archive; 33693 package entries, 456408854 bytes. Starting isolated node tests. |
| 2026-12-15 11:57:34 | API-843-16 | Completed | Pass | Real WSL package isolated twice, health/network HTTP 200 both, mirrored and local unchanged, tailscale only with actual /32 (.ts.net). Both exit 0. No PC scratch left. |
| 2026-12-15 11:58:02 | API-843-02 | Checkpoint |  | macOS ARM64 retry acquired host, reached Electron build. Other platforms passed. Waiting for terminal result. |
| 2026-12-15 12:12:16 | API-843-02 | Completed | Pass | 49522903039 attempt 2 success; prior ARM64 runner capacity issue resolved. No release published. |
| 2026-12-15 13:53:21 | API-843-18 | Started |  | Review IR-004 coverage delta |
| 2026-12-15 13:53:21 | API-843-18 | Completed | Pass | IMP-15/16/17 hold on identical product/test sources. 67 focused; 611 group tests; 116 scripts. |
| 2026-12-15 13:53:21 | API-843-19 | Started |  | Build-only desktop dispatch for reviewed 8a56e6876f on temporary e2e/843-phone-validation. |
| 2026-12-15 13:59:37 | API-843-19 | Checkpoint |  | 49556066528 on reviewed commit; metadata resolved, all platform jobs acquired runners. Windows dependencies and WSL image building. |
| 2026-12-15 13:59:53 | API-843-25 | Started |  | Narrow static checks only in clean detached tree at reviewed SHA. |
| 2026-12-15 14:01:02 | API-843-25 | Completed | Pass | Zero new pairs, no findings; 3626 files in 65 groups. Detached checkout removed. |
| 2026-12-15 14:07:02 | API-843-19 | Checkpoint |  | Windows x64 and Linux x64 and ARM64 succeeded; Windows ZIP 16888297007. WSL build still running. |
| 2026-12-15 14:10:51 | API-843-19 | Checkpoint |  | Windows ZIP and latest.yml match; isolated contract 2; exact payload extracted. WSL succeeded, downloading 2777701427 bytes from 16888725638. |
| 2026-12-15 14:21:07 | API-843-19 | Checkpoint |  | Verified platform jobs except Intel macOS still building. WSL ZIP 1.2G in transit. Local machine load now unusually high; keep to existing download only. |
| 2026-12-15 14:29:09 | API-843-19 | Completed | Pass | 49556066528 success, publish skipped. Both ZIPs and payloads verified, joined WSL SHA-256 fdd502ab9668… |
| 2026-12-15 14:29:09 | API-843-20 | Started |  | Fresh baseline; side-by-side install owned root and WSL2 import from same build. |
| 2026-12-15 14:35:26 | API-843-20 | Checkpoint |  | Running beta.2 main PID 2492, matched sole registration, no resource collisions. Transferred app + WSL archive to D: at 14:34:31, checking hashes and importing. |
| 2026-12-15 14:36:28 | API-843-20 | Completed | Pass | Separate copy launched at medium integrity PID 11212, mirrored WSL, localhost:42817 HTTP 200, CDP loopback owner matched. |
| 2026-12-15 14:36:28 | API-843-21 | Started |  | Real app Nodes → Phone Setup, read Tailscale readiness and Advanced, no command execution. |
| 2026-12-15 14:36:45 | API-843-21 | Completed | Pass | Tailscale selected, recommended, green and enabled. One Serve name probe, no IP probes. Advanced default 443 with caution. Screenshot before any code. |
| 2026-12-15 14:36:45 | API-843-22 | Started |  | Mac Tailscale-only route, QR, real exchange, auth control, device revocation. |
| 2026-12-15 14:37:08 | API-843-22 | Completed | Pass | Scanned actual SVG in memory, exact 100.94.167.5:42817, direct Mac 100.127.30.107. Anonymous 401, exchange 201, authorized 200 Query, revoke via UI then same bearer 403. No firewall change. |
| 2026-12-15 14:37:08 | API-843-23 | Started |  | Same Wi-Fi tab in same test instance; verify code path separately, no LAN pairing. |
| 2026-12-15 14:37:29 | API-843-23 | Completed | Pass | Same Wi-Fi allow and QR 201, LAN endpoint 192.168.2.137:42817 in independent scan; mirrored help; closed and forgot network. |
| 2026-12-15 14:37:29 | API-843-24 | Started |  | Turn off test phone access, close app, remove test WSL, task, files, temporary remote ref, confirm original copy unchanged. |
| 2026-12-15 14:38:43 | API-843-24 | Completed | Pass | Test app exit 0. No second registration, test files, task, ports or branch. Main process identity and hashes, WSL and HKCU match before. Mac scratch removed. |
