# API/E2E Test Progress — autobyteus-27

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` § Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-12 07:44 | build | Completed | Pass | `pnpm -C autobyteus-server-ts build` at core `4be598cbff`, 34 s; log `/home/ryan-ai/hdd_drive/ab27/api-e2e/server-build.log` |
| 2026-12-12 07:45 | API-04 | Started | | CEL-01 on Linux, built node, env -i; evidence evidence/API/API-04 |
| 2026-12-12 07:48 | API-04 | Completed | Pass | 1 passed, 12 skipped (no package); CEL-01.json platform linux-x64 |
| 2026-12-12 07:50 | API-05 | Started | | journey probe, state ex1-ubuntu-no-qemu first (harness check); runner probes/api-e2e/run-API-05.sh; evidence evidence/API/API-05 |
| 2026-12-12 07:53 | API-05 | Checkpoint | | ex1-ubuntu-no-qemu passed; starting the other 8 states in the background (runner output /home/ryan-ai/hdd_drive/ab27/api-e2e/API-05-runner.out) |
| 2026-12-12 07:54 | API-07 | Started | | pack listing, platforms, licences, pins (light; alongside API-05's background runs) |
| 2026-12-12 07:54 | API-07 | Completed | Pass | evidence/API/API-07/API-07-package-listing.log |
| 2026-12-12 08:10 | API-05 | Checkpoint | | 7/9 states passed; ex4 (fedora) and ex5 (opensuse) failed TEST_SERVER_START_FAILED: Prisma reads the namespaced os-release. Probe fixed (host engine pair passed to the node); rerunning ex4, ex5 |
| 2026-12-12 08:14 | API-05 | Completed | Pass | 9/9 states (ex4, ex5 on the second attempt after the probe fix); evidence/API/API-05/API-05-summary.md |
| 2026-12-12 08:14 | API-06 | Started | | real part, real VM under /home/ryan-ai/hdd_drive/ab27/api-06; log evidence/API/API-06/API-06-access-lost.log |
| 2026-12-12 08:18 | API-06 | Completed | Pass | 12/12; VM deleted, data root removed, no QEMU left. Observation: A-stop (cleanup step) took ~0.1 s, no forced-stop line; check stop timing in Phase 2 CEL-04/05/12 |
| 2026-12-12 08:22 | — | Checkpoint | | DEC-010 (API-13 keyless relay case required) and DEC-011 (clone /home/ryan-ai/hdd_drive/w) recorded; all remaining cases wait for the 808 rebase |
| 2026-12-12 17:51 | — | Checkpoint | HOLD | PTM via Solution Designer: zero matching local ticket processes; no API/E2E reruns queued. Old-contract evidence preserved, not approval. No builds, tests or probes. Wait for 808 in both repos, both rebases and renewed Linux review. |
| 2026-12-13 05:35 | — | Checkpoint | HOLD | DEC-014 replaces DEC-011, including the 08:22 entry: only `/home/ryan-ai/hdd_drive/ab27/w` if free for CEL/SKL. Updated directions only. Await approved code handoff and explicit relay lifting the hold on all live starts (guest elevation and successive machines). No validation started. |
| 2026-12-13 05:36 | — | Checkpoint | Await source approval | DEC-015, W `50ebc200a0`: PTM lifted the clarification hold within [SR-016 limits](handoff-execution-gate.md). Review gates unchanged. Working directions only; no validation started. |
| 2026-12-13 05:07:23 UTC | API-12 | Started |  | Review 808 delta / IR-002…003 evidence. Prior 36 min; API charge from 05:01:45 UTC incl. clarification. No new VM, build or job. |
| 2026-12-13 05:07:48 UTC | API-12 | Completed | Pass | Inventory / supersession only. |
| 2026-12-13 05:07:48 UTC | API-01 | Started |  | Reuse check via API-12 |
| 2026-12-13 05:07:48 UTC | API-01 | Completed | Pass | 75 scripted, listing delta separate. |
| 2026-12-13 05:07:48 UTC | API-02 | Started |  | Reuse check via API-12 |
| 2026-12-13 05:07:48 UTC | API-02 | Completed | Pass | 163 server and 14 web units, no real VM or frame. |
| 2026-12-13 05:07:48 UTC | API-03a | Started |  | Reuse check via API-12 |
| 2026-12-13 05:07:49 UTC | API-03a | Completed | Pass | Unchanged build/guards; FU-27-02 remains failed separately. |
| 2026-12-13 05:07:49 UTC | API-07a | Started |  | Reuse check via API-12 |
| 2026-12-13 05:07:49 UTC | API-07a | Completed | Pass | Current listing and pack, not a render. |
| 2026-12-13 05:07:49 UTC | API-16 | Started |  | Read-only host/scratch eligibility; no test VM. |
| 2026-12-13 05:08:10 UTC | API-16 | Checkpoint |  | Preflight KVM, HDD sdb1 vs OS sdc2, 963,764,224 B API-16-preflight.txt. Tool selection: pnpm not in Node bin; existing offline Corepack 10.28.2 file available. |
| 2026-12-13 05:08:10 UTC | API-07b | Started |  | Unmodified E and cache check, no extra downloads. |
| 2026-12-13 05:08:26 UTC | API-07b | Completed | Pass | 3/3 SHA-256; 963742513 total; four licences. |
| 2026-12-13 05:10:26 UTC | API-16 | Checkpoint |  | Lean tracked snapshot w plus private api; 3,107,180,544 B; path/ownership verified. |
| 2026-12-13 05:10:26 UTC | API-03c | Started |  | Current isolated dist/app.js for CEL (not clean-install proof). |
| 2026-12-13 05:11:08 UTC | API-03c | Completed | Pass | dist/app.js smoke, 3,156,893,696 B. |
| 2026-12-13 05:11:14 UTC | API-07c | Started |  | Current role reader, packer and descriptor. |
| 2026-12-13 05:11:19 UTC | API-07c | Completed | Pass | v4 role yes, v3 pack rejected and null role; v5 unsupported. |
| 2026-12-13 05:12:15 UTC | API-04 | Started |  | CEL-01 only (no package, no VM); current W test helpers over 6d1915f83e. |
| 2026-12-13 05:13:34 UTC | API-04 | Checkpoint |  | Global migrations applied. On6sc3 real runtime 69 bytes, socket paths 107 and 98; no VM. |
| 2026-12-13 05:14:49 UTC | API-04 | Completed | Pass | CEL-01 1/1; 12 filtered, no VM. 7 refusals, 0 host calls, 0 records, paths 69/107/98. |
| 2026-12-13 05:17:10 UTC | API-11 | Started |  | 83ff948238, E 93885237a9 Linux SKL companion, one guest, 3.16 GB scratch before, monitored. Stop on unexpected result. |
| 2026-12-13 05:17:16 UTC | API-16 | Checkpoint |  | 05:17:11 UTC API-11 pre-launch: 23,441,641,472 available, VM size 16,106,127,360; swap 5,070,848 threshold 261,070,848; scratch 3,157,008,384 B. |
| 2026-12-13 05:18:10 UTC | API-11 | Checkpoint |  | API-11-paths.txt: R8ChNz 69 bytes, 107/98. fx/ro and fx/home/projects sdb1 8:17 vs OS sdc2 8:34. No VM result yet. |
| 2026-12-13 05:19:55 UTC | API-11 | Checkpoint |  | 05:19:44 UTC first owned QEMU PID 908134 observed and sent to SD, API-11-first-start.txt. Install not yet accepted. |
| 2026-12-13 05:22:55 UTC | API-11 | Stopped | Blocked | DEC-015 05:22:06 UTC SKL-L1 guest boot service FAILED: Wait for Network to be Online. Stopped, alerted SD immediately. Supervisor exit 90; owned IDs absent, catalog 38385 and Unix sockets closed. No result for SKL-L2/L3; teardown only. |
| 2026-12-13 05:23:56 UTC | API-16 | Checkpoint |  | 05:23:46 UTC DEC-015 required teardown complete. API-11-stop.txt (watch, serial failure, IDs, 4 ports, zero mounts/live sockets, exact cleanup). 963,764,224 pre-existing B only. ~59 min charged. STOP remains. |
| 2026-12-13 06:05:20 UTC | API-16 | Checkpoint |  | SR-018 DEC-019 one fresh API-11 diagnostic attempt only. 64 min charged + from 06:04:55 UTC. Recheck all prerequisites. |
| 2026-12-13 06:07:13 UTC | API-16 | Checkpoint |  | 06:07:09 UTC API-11b-preflight.txt. Exclusive api/w; pins SHA 3/3, KVM, disk, holds checked. Rebuild isolated server required after teardown. No other validation. |
| 2026-12-13 06:08:12 UTC | API-11 | Started |  | DEC-019 single monitored retry API-11b SKL-L1 then L2 iff healthy. W 83ff948238 E 93885237a9; preflight and launch API-11b-{preflight,supervisor}.txt. |
| 2026-12-13 06:08:20 UTC | API-16 | Checkpoint |  | 06:08:13 UTC retry: 3,156,926,464 B scratch, 23,389,335,552 B available, VM size 16,106,127,360 B, swap baseline 5,070,848 threshold 261,070,848 B. No parallel job. |
| 2026-12-13 06:09:16 UTC | API-11 | Checkpoint |  | 06:09:11 UTC actual ZgIdLX sockets 107/98 root 69; second-disk test sdb1 vs OS sdc2, owned fixture fx 27821328. API-11b-paths.txt. |
| 2026-12-13 06:10:51 UTC | API-11 | Checkpoint |  | Reported retry first QEMU start in API-11b-first-start.txt; not Install result. |
| 2026-12-13 06:11:21 UTC | API-11 | Checkpoint |  | 06:11:00.790 UTC watch: cloud-init init-local warning busy enp0s4 → eth0, matching QEMU net0 MAC. 06:11:02.016 UTC systemd-networkd-wait-onl… starting. No Install completion observed. |
| 2026-12-13 06:13:18 UTC | API-11 | Stopped | Blocked | DEC-019 06:13:02.175 UTC service failed again 120.159s after starting; immediate stop SIGTERM, exit 90 and SD alert. No Install return seen. API-11b-watch.txt. Paired checks not reached. |
| 2026-12-13 06:13:49 UTC | API-16 | Checkpoint |  | 06:13:42 UTC DEC-019 teardown complete: API-11b-stop.txt. Known IDs gone; zero matching processes, mounts, live sockets/listeners. Only original 963,764,224 B. 74/240 min incl report. Blocked pending SD decision. |
| 2026-12-13 06:15:36 UTC | API-11 | Checkpoint | Paused | Linux SD: Design Impact, missing Ubuntu template setting in custom YAML. No retry, tests or live work until revised design, implementation and reviewed source handoff. 75/240 min charged incl preservation. See report and API-11b-stop.txt. |
| 2026-12-13 06:48:47 UTC | API-16 | Checkpoint |  | IR-004 CRR-004 source Pass, DEC-020/021. 108/240 min charged plus from 06:47:57 UTC. Refresh preflight; no old-build retry. |
| 2026-12-13 06:52:03 UTC | API-16 | Checkpoint |  | 06:51:54 UTC KVM, verified 3/3 pins, HDD sdb1, isolated ab27/api,w (3,107,209,216 B). Clean existing deps; DEC-021 narrow first-boot observation approved W 4838650443. |
| 2026-12-13 06:52:03 UTC | API-07a | Started |  | Repack E 92ba78f9c1 against IMP-13. SHA and file equality; no publication. |
| 2026-12-13 06:52:03 UTC | API-07a | Completed | Pass | E4 pack and server SHA both match IMP-13. |
| 2026-12-13 06:54:03 UTC | API-11 | Started |  | API-11c sole changed-build launch after reviewed Pass. W 8e3612b0ed + hash/version observations; E 92ba78f9c1. Repack matches. Isolated dist rebuilt and same SKL-L1,L2 suite. DEC-021 one guest read approved at first readiness. |
| 2026-12-13 06:54:09 UTC | API-16 | Checkpoint |  | 06:54:04 UTC API-11c 3,156,971,520 B, RAM available 23,016,607,744 VM 16,106,127,360 B, swap 5,070,848 threshold 261,070,848 B. Same baseline throughout. |
| 2026-12-13 06:55:20 UTC | API-11 | Checkpoint |  | 06:55:13 UTC actual qJJfnf (69) sockets 107/98. Read and writable directories ext4 sdb1 vs OS sdc2, owned fixture fx 28084126. API-11c-paths.txt. |
| 2026-12-13 06:58:55 UTC | API-11 | Checkpoint |  | Reported changed-candidate first QEMU start in API-11c-first-start.txt; not Install result. |
| 2026-12-13 07:09:01 UTC | API-11 | Stopped | Blocked | DEC-020 API-11c 07:00:44.832 UTC. L1 installed ready stopped 136.604s; L2 first create returned COMPUTER_START_FAILED after 92.966s, image HEAD failed; no paired proof or guest swap. Supervisor exit 90; SD alerted on receipt after output delay. No retry. |
| 2026-12-13 07:09:01 UTC | API-16 | Checkpoint |  | 07:08:40 UTC exact teardown verified for QEMU 952843 and 953933, observer 953375, helpers, sockets, mounts, logs and private scratch; original 963,764,224 B only. API-11c-stop.txt, 130/240 active minutes incl reporting. |
| 2026-12-13 07:22:10 UTC | API-16 | Checkpoint |  | DEC-022 sole focused API-11d. 137/240 + from 07:14:43 UTC; renewed preflight. Existing failure remains. |
| 2026-12-13 07:24:28 UTC | API-07a | Started |  | API-11d prerequisite E4 repack, same signed-input sources. |
| 2026-12-13 07:24:29 UTC | API-07a | Completed | Pass | API-11d-pack.txt verified three files + pack/server/page hashes against reviewed E. |
| 2026-12-13 07:24:57 UTC | API-11d-observer | Started |  | Inert diagnostic channel messages, no I/O to an endpoint or guest. |
| 2026-12-13 07:25:22 UTC | API-11d-observer | Completed | Pass | Inert exclusions, delivery and redaction passed; no network. |
| 2026-12-13 07:28:34 UTC | API-11 | Started |  | API-11d monitored DEC-022, W4/E4 same pending signed tar and version logging; scratch-only observer armed at private launch. 08:42 UTC reserve. No automatic retry. |
| 2026-12-13 07:28:36 UTC | API-16 | Checkpoint |  | 2026-12-13T07:28:34.980+00:00 API-11d W/E test launch scratch_B 3156983808 MemAvailable_B 23072714752 swapUsed_B 5070848 stopAt_B 261070848 vm_B 16106127360 load 1.65380859375 |
| 2026-12-13 07:29:51 UTC | API-11 | Checkpoint |  | DEC-022 actual runtime OgMKuT, path lengths 69/107/98. Second-disk proof API-11d-paths.txt. |
| 2026-12-13 07:32:01 UTC | API-11 | Checkpoint |  | Reported focused reproduction first QEMU start in API-11d-first-start.txt; not Install result. |
| 2026-12-13 07:33:53 UTC | API-11 | Checkpoint |  | 2026-12-13T07:33:50.615+00:00 install result installed 140343.638125 True 0; not desktop proof. |
| 2026-12-13 07:37:18 UTC | API-11 | Stopped | Blocked | DEC-022. Wrapper session 58990 unexpected exit 143; no inner exit cause notice. Intervention: 07:35:33 UTC SIGTERM verified QEMU 972540. Engine API 200 → aborted AFTER stop; not proof of registry failure or pull completion. API-11c L2 Fail retained. |
| 2026-12-13 07:37:18 UTC | API-16 | Checkpoint |  | 07:36:59 UTC disposal verified. 970732 and 972540 absent, readers exit 0. No matched survivors; 969693 scoped SIGTERM and absence. 963,764,224 pre-existing B only. 160/240 through cleanup. API-11d-stop.txt. |
| 2026-12-13 07:39:13 UTC | API-REV-001 | Completed | Fail | 47.1%; F27-IMAGE (11c), separate F27-SUPERVISION (11d). 160 min through cleanup + 4 reporting reserve = 164/240 before further use. SD permits records/source reading and review documentation only. STOP remains. |
| 2026-12-13 07:45:30 UTC | API-16 | Started |  | DEC-023 F27-SUPERVISION inert local proof only. CRR-005 Blocked. 171/240 min + from 07:44:56 UTC. LIVE STOP. |
| 2026-12-13 07:48:45 UTC | API-16 | Stopped | Blocked | DEC-023 synthetic collector exit 1 during registration (IndexError), immediately alerted SD. All 7 IDs absent, s23 removed 07:48:39. No release of workload. API-16-s23-stop.txt. No auto retry; LIVE STOP. |
| 2026-12-13 07:49:40 UTC | API-16 | Started |  | SD e0192187ee one corrected DEC-023 inert fixture only. 177/240 + from 07:49:21 UTC. LIVE STOP. |
| 2026-12-13 07:51:36 UTC | API-16 | Checkpoint | Inert only | DEC-023 s23b 6/6 synthetic cases; collector exit 0 plus 36 waitpid receipts; all 37 IDs absent. Verified disposal 07:51:31 UTC, 20,480 B removed. Real registration, outer session loss and independent alert unproven. LIVE STOP pending SD. |
| 2026-12-13 07:52:22 UTC | API-16 | Completed | Pass (inert only) | DEC-023 s23b corrected temporary control checks, not real supervision or another completed API round. See API-16-s23b-receipts.txt. Waiting for SD; no other authorized checks. |
| 2026-12-13 09:36:27 UTC | API-16 | Started |  | DEC-024 only: updated impact map after merge a1f39bf234; transient scope, two foreground commands, inert proof. No live release. |
| 2026-12-13 09:39:13 UTC | API-16 | Stopped | Blocked | DEC-024 preg: guard stopped both verified generation 2 workers, alerted, checked scope disappearance, then final receipt print TypeError (duplicate ns). SD alerted. Original mapped waits retained; nine IDs and scope absent. s24 removed 09:39:06 UTC. No retry or live work. |
| 2026-12-13 09:39:50 UTC | API-16 | Started |  | DEC-024 ece2005c83 corrected four-case inert proof only. No live start. |
| 2026-12-13 09:40:33 UTC | API-16 | Checkpoint | Blocked | s24b preg both expected statuses 51/0 and independent terminal receipt. STOP on post-check whitelist excluding @; SD alerted. Exact absence of all nine IDs and scope verified 09:40:26. Three scenarios not run, no retry. |
| 2026-12-13 09:40:55 UTC | API-16 | Checkpoint |  | DEC-024 SD continuation 09:40. preg complete; no replay. Verified unchanged s24b script. Literal known prefix plus exact preassigned name; three remaining serial cases only. |
| 2026-12-13 09:41:14 UTC | API-16 | Completed | Pass (inert only) | s24b 4/4 distinct cases. Planned 51/0 or 0/52, terminal and independent alert each, 36 IDs and 4 private scopes absent. Removed owned s24b 09:41:08. LIVE STOP pending SD evidence decision. No guest or download. |
| 2026-12-13 09:44:01 UTC | API-16 | Started |  | DEC-025 preflight; API-11e only. 201/240 + from 09:43:18 UTC; aim stop by 10:13 for disposal. |
| 2026-12-13 09:49:03 UTC | API-16 | Stopped | Blocked | DEC-025 only static preflight: scratch monitor.py compile IndentationError line 269. SD alerted immediately. No scope/VM/runner started. Await narrow ruling. API-11e-preflight.txt. |
| 2026-12-13 09:49:52 UTC | API-16 | Started |  | 09:49 DEC-025 unstarted attempt, SD clearance: static preflight correction and flow checks first, same scope, one attempt. |
| 2026-12-13 09:50:49 UTC | API-16 | Completed | Pass (preflight only) | DEC-025 corrected static loop and synthetic control assertions, same private leaf and input hashes. See API-11e-preflight.txt. |
| 2026-12-13 09:50:49 UTC | API-11 | Started |  | API-11e DEC-025 one signed install and pinned guest desktop attempt SKL-L1→L2. Deadline 10:13 UTC less earlier stops. |
| 2026-12-13 09:51:09 UTC | API-11 | Stopped | Not Tested | DEC-025 outer guard and primary TypeError at first enrollment. SD notified. Monitor release closed before Popen. Command pair 90/90, owner 1, monitor 90. All four IDs, scope and VM/runtime absent. Evidence API-11e-supervision-stop.txt. |
| 2026-12-13 09:52:04 UTC | API-16 | Started |  | SD DEC-025 09:51: one corrected startup with fresh control, scope and output paths; real functions exercised in memory before release. Product suite not started. |
| 2026-12-13 09:53:04 UTC | API-16 | Completed | Pass (preflight only) | Corrected dictionary, verified both real supervisor code paths with intercepted effects, retained cancelled control, new control inode 28744698 and unused scope 11e2. See preflight. |
| 2026-12-13 09:53:04 UTC | API-11 | Started |  | DEC-025 one corrected protected startup and single product attempt. Same hashes, absolute 10:13 UTC cutoff. |
| 2026-12-13 09:53:59 UTC | API-11 | Checkpoint |  | DEC-025 oE0Di1 data/sockets 69/107/98. See API-11e-paths.txt. |
| 2026-12-13 09:57:02 UTC | API-11 | Stopped | Blocked | DEC-025 signed Install reached VM creation. Both independent protectors stopped at unverified QEMU; SD alerted. No verified VM generation, no pull or pair. Scope and 30 known IDs absent. 09:56:55 UTC owned api/w/fx removed, retained only pre-existing 963,764,224 B. No retry. |
| 2026-12-13 09:58:53 UTC | API-16 | Started |  | DEC-026 preflight after feasibility check. Cutoff 10:16; hard end 10:22:18 UTC. 217/240 through 09:59:18. |
| 2026-12-13 10:01:00 UTC | API-16 | Stopped | Blocked | DEC-026 10:00:49 last prelaunch guard exit 1 includes whole logs/ emptiness check despite build.log. SD notified. No VM, runner or scope. Prior preflight hashes and intercepted PASS retained. |
| 2026-12-13 10:01:29 UTC | API-16 | Completed | Pass (preflight only) | SD 10:01 permitted predicate verification; only empty logs vs exact owned build.log. All other predicates and live outputs confirmed. Inspected file provenance matches recorded build. |
| 2026-12-13 10:01:29 UTC | API-11 | Started |  | API-11f DEC-026 single controlled replacement. 14m+ window at launch; 10:16 UTC mandatory stop. |
| 2026-12-13 10:02:29 UTC | API-11 | Checkpoint |  | DEC-026 U5SoOO data/sockets 69/107/98. See API-11f-paths.txt. |
| 2026-12-13 10:04:21 UTC | API-11 | Checkpoint |  | Reported focused reproduction first QEMU start in API-11f-first-start.txt; not Install result. |
| 2026-12-13 10:06:04 UTC | API-11 | Stopped | Blocked | DEC-026 API-11f: first KVM boot reached Running, before Install returned both supervisors refused unidentified executable docker-compose. STOP and SD alert; no desktop request or pair. All 53 recorded IDs absent, port 34013 released, no scope/mount/socket residue; owned roots removed 10:05:57 UTC, 963,764,224 pre-existing B only. No retry. |
| 2026-12-13 10:44:50 UTC | API-16 | Started |  | DEC-029 E5 only, preflight from 256/300 at 10:43 UTC; hard completion 11:27 UTC. |
| 2026-12-13 10:49:52 UTC | API-16 | Checkpoint |  | Pre-dispatch update only; SD DEC-029 10:48/10:49 clarification after explicit pending SKL-L comparison. No prior live dispatch. Evidence API-11g-preflight.txt. |
| 2026-12-13 10:50:52 UTC | API-16 | Completed | Pass | API-11g-preflight.txt: original receipts, SD corrections and post-update recheck. Same one pending dispatch. |
| 2026-12-13 10:50:52 UTC | API-11 | Started |  | DEC-029 API-11g protected E5 SKL-L1→L2. ≥28 min live available. 11:19 stop/11:27 hard UTC. |
| 2026-12-13 10:51:52 UTC | API-11 | Checkpoint |  | DEC-029 yrktop data/sockets 69/107/98. See API-11g-paths.txt. |
| 2026-12-13 10:53:34 UTC | API-11 | Checkpoint |  | Reported changed-build first QEMU start in API-11g-first-start.txt; not Install result. |
| 2026-12-13 10:55:27 UTC | API-11 | Stopped | Blocked | DEC-029 API-11g: setup-stopped extension log then guard refused helper parent before SKL-L1 result. No pull. Both terminal, 54 known IDs absent. Exact disposal 10:55:19. See API-11g-stop.txt. |
| 2026-12-13 18:15:01 UTC | API-16 | Started | | DEC-030 275/300: preparation before 18:17:01, dispatch by 18:21:00, live stop 18:34:00, hard end 18:40:00 UTC. |
| 2026-12-13 18:18:25 UTC | API-16 | Completed | Pass | API-11h preflight, exact direct built-server version helper and denial controls passed. No claim for 11g. |
| 2026-12-13 18:18:25 UTC | API-11 | Started |  | DEC-030 E5 one protected SKL-L1→L2. Over 15 min live window, stop 18:34 UTC. |
| 2026-12-13 18:19:24 UTC | API-11 | Checkpoint |  | DEC-030 RzpK99 data/sockets 69/107/98. See API-11h-paths.txt. |
| 2026-12-13 18:21:31 UTC | API-11 | Stopped | Blocked | DEC-030 swap threshold: STOP before verified QEMU start. Both terminal, 27 recorded IDs gone twice. Exact disposal 18:21:23. No retry; API-11h-stop.txt. |
| 2026-12-13 18:33:12 UTC | API-16 | Started |  | DEC-033 monitored E5. Host swap and aggregate elapsed observational, not stop conditions. No change to real fault stops. |
| 2026-12-13 18:34:52 UTC | API-16 | Completed | Pass | API-11i preflight, 11h swap replay, old elapsed clock and real fault stop controls passed. |
| 2026-12-13 18:34:52 UTC | API-11 | Started |  | DEC-033 protected SKL-L1→L2. API-11i-preflight.txt. |
| 2026-12-13 18:35:52 UTC | API-11 | Checkpoint |  | DEC-033 RmEasM data/sockets 69/107/98. See API-11i-paths.txt. |
| 2026-12-13 18:38:55 UTC | API-11 | Checkpoint |  | 2026-12-13T18:38:50.921+00:00 install result installed 93737.03005700001 True 0; no desktop proof. |
| 2026-12-13 18:43:52 UTC | API-11 | Completed | Blocked | DEC-033 SKL-L1 Pass (installed in 93.7 s). SKL-L2 not completed: the test client raised "fetch failed" at 301.1 s; monitor exited 90 and tore down. API-11i-stop.txt. |
| 2026-12-13 19:22:13 UTC | API-11 | Checkpoint |  | Taken over: no surviving process, port, socket, mount or unit of the run. Stop notice sent to SD. |
| 2026-12-13 19:23 UTC | API-17 | Started |  | Loopback probe, reply after 310 s, old and fixed scripted client (recorded together with its result). |
| 2026-12-13 19:28 UTC | API-17 | Completed | Pass | Old: fetch failed at 301.3 s. Fixed: success at 310.6 s. API-17-probe-headers.txt. |
| 2026-12-13 19:29:12 UTC | API-18 | Started |  | teammate-delivery-task-closure-race with the fixed client (recorded together with its result). |
| 2026-12-13 19:31 UTC | API-18 | Completed | Pass | 3/3. API-18-race.txt. |
| 2026-12-13 19:31:47 UTC | API-11 | Checkpoint |  | Removed run scratch fx, api, w; kept downloads and supervision scripts in ab27/harness. |
| 2026-12-13 19:42:16 UTC | API-16 | Completed | Pass | API-11j preflight: observer and monitor inert tests, precheck, fault preflight for both roles. API-11j-preflight.txt. |
| 2026-12-13 19:43 UTC | API-11 | Started |  | DEC-033 clarification: one fresh monitored SKL-L1→L2 with the fixed client (API-11j). |
| 2026-12-13 19:47:02 UTC | API-11 | Checkpoint |  | API-11j SKL-L1 installed in 87.2 s, ready, stopped. |
| 2026-12-13 19:53:35 UTC | API-11 | Checkpoint |  | Pull completed (19:47:28–19:53:23); first computer ready after 392.6 s. |
| 2026-12-13 19:53:48 UTC | API-11 | Checkpoint |  | First folder start passed (SKL-L2-four.json). |
| 2026-12-13 19:54:13 UTC | API-11 | Completed | Blocked | Monitor stopped the second start on a guest "[FAILED] Failed to mount" for the removed folder. API-11j-stop.txt. No further run; SD decision requested. |
| 2026-12-13 20:01:11 UTC | API-11 | Checkpoint |  | Scratch fx, api, w removed; nothing of the run remains. |
| 2026-12-13 20:08 UTC | API-11 | Checkpoint |  | SD decision (a) received. Preparing API-11k: narrowed monitor rule, inert replay, then one monitored run. |
| 2026-12-13 20:11:05 UTC | API-16 | Completed | Pass | API-11k preflight: earlier inert checks, and the narrowed rule replayed on the recorded third boot with 16 refusals and 5 after-removal cases. API-11k-preflight.txt. |
| 2026-12-13 20:12 UTC | API-11 | Started |  | DEC-033 second-start decision: one monitored SKL-L1→L2 (API-11k). |
| 2026-12-13 20:15:22 UTC | API-11 | Checkpoint |  | API-11k SKL-L1 installed in 87.7 s, ready, stopped. |
| 2026-12-13 20:21:15 UTC | API-11 | Checkpoint |  | Real pull completed (312.8 s); first computer ready after 352.2 s. |
| 2026-12-13 20:21:28 UTC | API-11 | Checkpoint |  | First folder start passed (SKL-L2-four.json). |
| 2026-12-13 20:22:17 UTC | API-11 | Checkpoint |  | Second folder start passed (SKL-L2-three.json, boot3-guest.json). |
| 2026-12-13 20:22:26 UTC | API-11 | Completed | Pass | API-11k SKL-L1→L2 exit 0 (the paired starts; the rest of API-11 is open). API-11k-results.txt. |
| 2026-12-13 20:23:49 UTC | API-16 | Completed | Pass | API-11k teardown verified; scratch removed. |
| 2026-12-13 20:29 UTC | API-03 | Completed | Pass | API-03d: server and web type checks at their recorded state (FU-27-02 the one production error). |
| 2026-12-13 20:46 UTC | API-11 | Started |  | API-11l: SKL-L1, L2, L4, L3 on one machine under both protectors (evidence/API-linux/API-11l-preflight.txt). |
| 2026-12-13 20:50 UTC | API-11 | Checkpoint |  | SKL-L1 passed: installed and ready in 87.7 s, no machine process left. |
| 2026-12-13 20:55 UTC | API-11 | Checkpoint |  | Real image download in the guest completed (HTTP 200, end at 20:55:37). |
| 2026-12-13 20:56 UTC | API-11 | Checkpoint |  | SKL-L2 paired start passed again; post-removal start as configured (one allowed stale line, boot3-guest.json). |
| 2026-12-13 20:57 UTC | API-11 | Checkpoint |  | SKL-L4 refusals passed with the engine stopped; boot 4 left the refused folder out (3 planned shares). |
| 2026-12-13 20:59 UTC | API-11 | Checkpoint |  | Boot 5 as configured; changed-and-changed-back, AutoByteus-Shared and Restart now steps passed up to boot 6 (folder now Read, write). |
| 2026-12-13 20:59 UTC | API-11 | Checkpoint |  | Boot 6 as configured (one allowed stale line for the old Read path); second Restart now reached boot 7 (folder Read again). |
| 2026-12-13 21:00 UTC | API-11 | Checkpoint |  | Boot 7 as configured (one allowed stale line for the old Read, write path); boot 8 started with the removed folder gone. |
| 2026-12-13 21:00 UTC | API-11 | Checkpoint |  | Boot 8 as configured; every access-change and removal start of SKL-L4 passed its guest check. |
| 2026-12-13 21:01 UTC | API-11 | Checkpoint |  | SKL-L4 passed (SKL-L4.json); SKL-L3 started. |
| 2026-12-13 21:01 UTC | API-11 | Checkpoint |  | SKL-L3 two-folder start (boot 9) as planned, one allowed stale line for the removed ro folder. |
| 2026-12-13 21:02 UTC | API-11 | Checkpoint |  | Twelve-share start (boot 10) as planned: all 12 mounted in the guest, names with spaces included. |
| 2026-12-13 21:02 UTC | API-11 | Completed | Pass | API-11l: SKL-L1, L2, L4, L3 4/4 passed, ten starts as planned, monitor exit 0 (976.0 s). Evidence API-11l-*.txt. |
| 2026-12-13 21:03 UTC | API-16 | Completed | Pass | API-11l teardown: no recorded PID, port, socket, mount or unit; api and w removed; downloads unchanged. |
| 2026-12-13 21:21 UTC | API-08 | Started |  | API-08a: CEL-02…13 and QR-001 on W cfe6024d96, inert rule proof passed; run under both protectors. |
| 2026-12-13 21:36 UTC | API-08 | Checkpoint |  | API-08a stopped by the harness at 21:31:01 during CEL-03: the monitor's 300 s Install timer was re-armed by the Install's own "installed and turned on" line. CEL-09 and CEL-02 had passed. Harness-only; scratch disposed. Evidence API-08a-*. |
| 2026-12-13 21:38 UTC | API-08 | Checkpoint |  | The one rerun, API-08b: timer fixed and proven inertly (API-08a's recorded Install lines stop the old monitor and not the new; 96 checks). Selection CEL-02…13 and QR-001; CEL-09 passed in API-08a and is not repeated. |
| 2026-12-13 21:52 UTC | API-08 | Checkpoint |  | API-08b: CEL-02, 03 and 04 passed (04 ready in 31.9 s from a stopped engine, a QR-001 result). Stopped during CEL-05 by a race in the in-scope protector (an exiting version probe read as an empty command line); reproduced without the product. Evidence API-08b-*. |
| 2026-12-13 21:57 UTC | API-08 | Checkpoint |  | CEL-05's one rerun, API-08c: the guard routes an empty command line into its bounded exit-race path (109 checks; the previous guard text refuses with API-08b's message). Same selection, CEL-02…13 and QR-001. |
| 2026-12-13 22:14 UTC | API-08 | Completed | Fail (QR-001 only) | API-08c: CEL-02…13 passed (09 in API-08a); QR-001 failed, CEL-04 34,254 ms > 30,000. Recorded per SR-033 21:05, not a stop. Survivor check clean, scratch disposed. Evidence API-08c-*. |
| 2026-12-13 22:29 UTC | API-14 | Started |  | Older pins fetched and verified against upstream checksums; kept-suite checks committed dfb928e6ba. API-14p first: make the two test node images in the engine VM (beta.9 amd64 digest plus this build). |
| 2026-12-13 22:52 UTC | API-14 | Checkpoint |  | API-14p first attempt stopped by my scratch test (a whole-file hash of the 2.3 GB archive); the archive also held nested dist/dist copies, so it was deleted. Both fixes proven inertly; scratch disposed; one rerun started. Evidence API-14p-stop.txt. |
| 2026-12-13 23:10 UTC | API-14 | Checkpoint | Pass | API-14p: both node images built and verified (equal to this build except release-identity.json; nothing outside the overlay). Archive kept in ab27/images, sha256 ea95b5a2… . Scratch disposed. Evidence API-14p-*. |
| 2026-12-13 23:14 UTC | API-14 | Started |  | SKL-01…12 under both protectors, older pins first. Inert checks pass (46 replay rows, after fixing a wrong path table in my replay script); start-size bound raised to 8 GB, tripwire unchanged. |
| 2026-12-13 23:15 UTC | API-14 | Checkpoint |  | First launch refused before any workload (both protectors exit 91, no targets): my launch command named the scope with the old commit (dfb928e6), the protectors expect c59404b5. Fixed (launcher reads the name from the installed file), proven with two empty scopes; one rerun. |
| 2026-12-13 23:42 UTC | API-14 | Checkpoint |  | API-14a: SKL-01…10 passed; my monitor stopped SKL-11 at the update boot, which shares no folders by design (DS-015). Survivor check clean, scratch disposed. Rerun waits for the SD on the stale-line rule for that boot. Evidence API-14a-*. Update failure seams: four new extension tests (E b837020), 86/86 pass. |
| 2026-12-13 23:48 UTC | API-14 | Started |  | API-14b, the one rerun of SKL-01…12 under SR-033 2026-12-14 (a). Rules proven inertly (73 rows), pre-launch OK. |
| 2026-12-14 00:14 UTC | API-14 | Checkpoint |  | API-14b: SKL-01…10 passed again; the update boot showed six allowed stale lines, no 9p mounts, nothing at the paths, but /etc/fstab kept the six old entries (not rewritten). Stopped, survivor check clean, scratch disposed, reported to the SD. SKL-11/12 not completed. Evidence API-14b-*. |
| 2026-12-14 00:21 UTC | API-14 | Started |  | API-14c, the SD's further rerun of SKL-01…12 (W 3474a585e0, E b837020). New update-boot and next-start rules proven inertly (94 rows), checks and pre-launch OK. |
| 2026-12-14 00:46 UTC | API-14 | Completed | Fail (test fault) | API-14c: SKL-01…11 and all boot checks passed; SKL-12's records check read before the node forgot the kept computers. Cause reproduced without a VM, test fixed and proven; monitor split-line gap fixed. Evidence API-14c-*. |
| 2026-12-14 01:04 UTC | API-14 | Started |  | API-14d, the one rerun after the SKL-12 test fault (W 250d07722d product and test; E b837020). Test wait and monitor split-line fix proven inertly (101 rows), checks and pre-launch OK. |
| 2026-12-14 01:28 UTC | API-14 | Completed | Pass | API-14d: SKL-01…12 12/12, all 16 boot checks, exit 0 for test, monitor and both protectors; survivor check clean, scratch disposed (peak 17.07 GB, swap 3.95 GB observed). Report section API-14; evidence API-14d-*. Next: programme item 4 (API-13). |
| 2026-12-14 03:17 UTC | API-13 | Started | | RLY-01…07, keyless relay/pairing/import on the real engine (W e31d57c507, E b837020; node images reused from API-14p, ea95b5a2…). Rehearsed end-to-end on two plain built nodes first (no VM), fixing a real `send_message_to`/`call_tool` provider bug (committed e31d57c507) and a rehearsal-only workspace-env gap. Inert checks (checks-13.sh) and pre-launch (verify-13.sh) passed; launched under both protectors. |
| 2026-12-14 03:32 UTC | API-13 | Checkpoint | Stop | RLY-01 passed (seam applied, both node images loaded, 1.0.0 installed). RLY-02 (AC-002) failed: `create_computer` for a computer With AutoByteus returned `COMPUTER_START_FAILED`/`PAIR_ADDRESS_UNREACHABLE`: "The computer's node could not pair with this node: This node reaches the asking node at none of the addresses it gave." The monitor's own stop (vitest exit 1); no isolation/safety doubt, no harness-detected condition. Boot 2's configuration matched the plan exactly (no removal, no stale-mount question). Cause not yet reproduced without the product — a leading candidate traced in `src/remote-collaboration/pairing/peer-pairing.ts` (`answeringAddress`) and `src/server-addressing/server-address-candidate-service.ts` interacting with the Lima `hostResolver.hosts: {host.docker.internal: host.lima.internal}` override in `computer-engine/server/index.mjs:325`, specific to this being the first real-Linux exercise of the eager node-to-node pairing path `autobyteus.agentPackages` takes at creation (unlike SKL-10's separate access-code flow). Survivor check clean after terminating one orphaned `tail -F` helper of my own monitoring command (0 of 175 recorded PIDs present); scratch disposed (peak 16.64 GB, well under the 22 GB tripwire; swap to 3.95 GB, observed only). Evidence API-13-*. Reported to the SD per the standing rule; waiting. |
| 2026-12-14 05:50 UTC | API-13 | Started | | DEC-034 evidence decision received (W bf5f0c8b26, docs-only on my STOP): one held run to find which pairing step fails. Scratch diagnostic `zz-rly02-diagnostic.e2e.test.ts` (ab27/w only, never committed) with `keepOutput()`'s "pairing" filter removed for this run (same scratch copy). First two attempts fixed before any VM cost: a harness node-name mismatch against `install-13.py`'s folder allowlist (`diag`→`rly`, proven inertly by replaying its own regex) and a missing `docker load` step in DIAG-01 (test bug, not the harness or the product), each a one-line fix, proven, recorded, rerun once. |
| 2026-12-14 06:14 UTC | API-13 | Checkpoint | Unexplained | DEC-034 diagnostic (attempt 5, clean run): DIAG-01 passed (566.9 s). DIAG-02 — the exact RLY-02 call (`autobyteus.agentPackages`, same node image, same unmodified network config) — did **not** reproduce the failure: `create_computer` returned `ok:true` (95.2 s), contradicting RLY-02's `PAIR_ADDRESS_UNREACHABLE` on the same commit with no code change since. DIAG-03 (the container/guest/host network table DEC-034 asked for) never ran: my test's own reproduction assertion failed first and `--bail=1` stopped the file there. Host output kept unfiltered for "pairing" has no line naming pairing, a candidate or an error on either path (success or failure) — the product logs nothing per-candidate on this route, confirming DEC-034's own suspicion. `afterAll` ran normally (`DIAG-cleanup.json`: no machine processes); survivor check clean (no ab27-referencing process, scope `ab27-bf5f0c8b-13.scope` gone); scratch kept prepped (not disposed) pending the SD's direction. Evidence `ab27/harness/logs-13/diag-attempt5-*`. Reported to the SD as an unexplained/contradictory result per the standing rule; holding RLY-03…07 and item 5; waiting. |
