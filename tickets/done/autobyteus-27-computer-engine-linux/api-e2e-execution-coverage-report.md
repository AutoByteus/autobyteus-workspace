# API/E2E execution coverage report — autobyteus-27 / Mac -800

**Latest completed result: [API-REV-003](#api-rev-003--final-ticket-wide-result-at-the-merged-base-sr-040dec-039) Fail (attributable solely to QR-001 as measured; every other in-scope Acceptance Criterion is Proven or, for AC-006/QR-003, Accepted Unverified Risk under DEC-041), ~93%. This is the final ticket-wide result at the merged base (SR-040/DEC-039, updated per DEC-041/SR-041): it covers every AC and QR, supersedes every earlier AC/QR row and confidence score in this report, and stays open pending DEC-040 (the founder's own decision on QR-001, not API/E2E's). API-REV-001 (first x64 validation, Fail 47.1%, superseded) and API-REV-002 (CRR-008 retest, Pass 93.3% on the relay/pairing boundary, superseded) stay below as history. Earlier checkpoints below are chronological.**

## Round and routing classification

Reopened round 1, 2026-12-13 UTC. [Investigation and rebase rerun plan](api-e2e-coverage-investigation.md) API-12 · [progress](api-e2e-test-progress.md) · [execution gate](handoff-execution-gate.md). CRR-003, Reviewed, Medium / High; on Pass proportional test-code review Required. No completed API-REV yet. Earlier cases and scores at d65455b311 concern the old contract only; no approval carried. [Implementation evidence](implementation-handoff.md) reused by check ID. New evidence folder: /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/API-linux/. No release authority.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.

## Tested builds and environments

| Env | Code | Host and settings |
| --- | --- | --- |
| W/E | W af68dbbd48 on personal 631ac539d6, execution documents through 6d1915f83e. E 93885237a9 on corrected 331725ecd9 | Linux x86_64. Keyless isolation only. No host Docker, credentials, data, services, elevations or system changes. |

## Cases

| ID | UC / AC | Surface | Command or steps | Env | Result | Evidence | Look for | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-12 | all | rebase impact | git diff --stat 257da7a922 HEAD (excluding tickets); E 9b8450be79 93885237a9 | W/E | Pass | API-12-impact.txt | extensions.md only; E two files | No pre-808 reuse. |
| API-01 | 001…009, AC-001,003…007,009…012 | part | Reused IMP-08 E01 | — | Pass | see IR-002 | # pass 75 | No change to server part, synthetic CLI only. IMP-10 supersedes descriptor. |
| API-02 | 003…009, AC-003…007,010…013 | server and components | Reused IMP-07 W08…12 | — | Pass | see IR-002 | 163 and 14 passed | Unchanged approvals, scoped facts/controls and simulated path eligibility only. |
| API-03a | all | repo gates | Reused IMP-07 W01…05,W07 | — | Pass | see IR-002 | no reciprocal pair; web 85 at baseline | Before new test changes; no new install. |
| API-07a | 001,005 AC-009,013 | listing | Reused IMP-10 E04,05 | — | Pass | see IR-003 | 2 passed; 129545aa…9440f; macCEL02, enRemoval, zhRemoval true | Exact E SHA. |
| API-03b | all | server typecheck | Reused IMP-06 W06b and W06base | — | Fail | see IR-002 | TS2307 frontend SDK; 848 test-file errors in 275 files at baseline | Pre-existing FU-27-02 Mac -822 remains open; no waiver, unaffected checks only. |
| API-07b | 001 AC-009, QR-002 | pin provenance | sha256sum --check on Linux descriptors, wc -c, inspect package notices and v4 readers | W/E | Pass | API-07b-pins.txt | 3 OK, 963742513 total | 808 report IMP-70: released beta.6…8 reject v4 before Install; final role/contract unchanged, compare IMP-10. |
| API-03c | 001…009 | build for live node | ab27/api/bin/clean pnpm -C autobyteus-server-ts build | W archive 6d1915f83e, Node 22.23.2 | Pass | API-03c-build.txt, API-16-preflight.txt | Sanitized built-module/bootstrap smoke passed without DATABASE_URL. | Recreated missing live build in exclusive ab27/w with existing dependencies; not fresh-install or a typecheck. |
| API-07c | 001,006 AC-006,009 | contract | clean node --input-type=module - E; assert checkDescription and readExtensionDescription on final and v3 copy; isSupportedContractVersion(5) | W/E | Pass | API-07c-reader.txt | PASS actual v4 | Matches 808 IMP-70 contract. |
| API-04 | 006 AC-006 | built isolated node, signed stand-ins | RUN_COMPUTER_ENGINE_LIVE_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-engine-live.e2e.test.ts -t CEL-01 --no-watch --bail=1 | W + path/platform test edits | Pass | API-04-CEL-01.txt | 7 steps, linux-x64, hostDockerCalls: [], records 0 | No package; 12 skipped not results. No VM. |

## Validation confidence — post-repository checkpoint before first VM

Initial partial scope after API-01…04 and 07, before remaining fixture and gate deltas. Requirement proof 30% (most AC need VM); changed-boundary directness 40% (scripted failures and v4 reader but no KVM execution); integration realism 25% (real isolated node and refusals, no guest); environment 50% (verified cache, paths, build, no guest yet); failure/lifecycle 45% (recovery scripts, no real reuse); user surface 25% (listing and mocks, no rendered card); durable regression quality 45% (Linux coverage not yet proven). Equal mean 37.1%. No Pass. Broader validation **Required**: real live API, filesystem, guest, process, pairing and isolated changed app. No critical VM or UI proof from scripts. Case rows continue below.

| ID | UC / AC | Surface | Command or steps | Env | Result | Evidence | Look for | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-15a | 001,002,005,007…009 AC-013 | isolated Electron | inspect TESTING.md, docs/isolated-app-instances.md, build:electron:linux and prepare-server.sh; locate dedicated virtual display | W | Not Tested | API-15-prerequisites.txt | line 161 frozen install; no Xvfb/Weston | No fresh install or founder display allowed; requesting renderer proof route. |
| API-13a | 003,008,009 AC-002,011,012 | server package prerequisite | inspect TESTING.md:477–490,522–530 and Dockerfile.monorepo | W | Not Tested | API-15-prerequisites.txt | line 32 frozen install in builder | Need explicit guest-build scope decision. Not authorization for a host install. |
| API-11 (first) | AC-001,003,007; 808:AC-012 | signed catalog, real KVM | API-16-supervisor.txt line 3, SKL-L1 | W 83ff948238 E 93885237a9 | Blocked | API-11-first-start.txt, API-11-paths.txt, API-11-stop.txt | 05:22:06 UTC network-online unit failed during install, supervisor exit 90 | No Install result, no pair, no swap. Isolated tree removed, original 963,764,224 B remained. SR-018 DEC-019 one retry. |
| API-11 (DEC-019) | AC-001,003,007; 808:AC-012 | fresh signed catalog to KVM on second disk | API-11b-supervisor.txt line 2 SKL-L1,L2 only | W 83ff948238 E 93885237a9 | Blocked | API-11b-preflight.txt, API-11b-paths.txt, API-11b-first-start.txt, API-11b-watch.txt, API-11b-stop.txt | matching guest NIC rename busy at guest 12.841152 s, wait-online failed again at 06:13:02.175 UTC | Immediate STOP. No Install return, no SSH readiness confirmation, neither paired check, no swap. No cause assigned or timeout inference. Exact teardown complete. |

## Paused handoff — 2026-12-13, after DEC-019

**Blocked, Design Impact (Linux Solution Designer).** The designer identified a setting in pinned Lima's Ubuntu 26.04 template missing from the custom YAML. The [sanitized watch](evidence/API-linux/API-11b-watch.txt) establishes NIC identity, the busy rename warning and the failed unit, not why the unit failed. [DEC-019](handoff-evidence-sr018.md) was consumed, not waived. Neither attempt returned an observed Install result. AC-001,003,007 and 808:AC-012 remain **Not Proven**. No paired starts, guest swap or upgrade proof. No entitlement to ignore a failed unit or timeout. Other planned tests remain paused pending revised design, implementation and a reviewed source handoff. SR-017 renderer/keyless limits and SR-018 conditional later node-image method are not results. No final score, completed API revision, release authority or test-review request.

[First teardown](evidence/API-linux/API-11-stop.txt) · [Retry teardown](evidence/API-linux/API-11b-stop.txt). No known jobs or disposable resources left. Both checks returned to 963,764,224 pre-existing bytes. Measured retry peak 5,130,203,136 B; upstream recorded peak 10,625,433,600 B. Retry maximum swap growth 0 B. Carry **75/240 active minutes** (74 through report + 1 for evidence handoff), before any subsequent team use. No new VM, trial or cause investigation.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

## CRR-004 resumed checkpoint · DEC-020/021

Source Pass only: W 8e3612b0ed68969c482b7d48e51ca4ad55d61825 / E 92ba78f9c1dff018d72c59878776ee9d3b5502fd, ARCH-REV-006 IR-004, 108 active min charged before this work. Previous two interrupted Install attempts remain blocked on superseded code. No API-REV completed. Review of API-owned suites still required after success.

| ID | UC / AC | Surface | Command or steps | Env | Result | Evidence | Look for | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-12 | DI-27-boot | change impact | git diff --name-only 83ff948238 HEAD -- ':!tickets'; review IR-004 E06–09 | W4, E4 | Pass | implementation-handoff.md and evidence/IR-004/IMP-12-engine.txt, IMP-13-pack-validate.txt | only W docs; shared guest param; 75 selected pass, four parser results | Reused API-01 scripted scope via E07 in place of old run; #25 old stop code only. W unchanged checks retain their original scope, not guest or UI evidence. |
| API-07a | AC-001,009 | reviewed E pack | API-11c-pack.txt inline Node script from E4 | Node 22.23.2 | Pass | API-11c-pack.txt | f0605f53…, server 0ebe3971…, 3 file matches | Different from reserialized test tar, verified separately. |
| API-11c L1 | AC-001, QR-003 | signed Install → KVM → guest Docker setup → stop | API-11c-supervisor.txt line 3; SKL-L1 | W4 + logging, E4 | Pass (Install only) | API-11c-{preflight,pack,paths,first-start,boot1,results}.txt | boot 952843, ready + stopped 136.604 s, zero residual engine or host Docker; extension create → provision 113.656 s | DEC-021 supplied seed true, guest ConditionResult no, exact unmet condition not captured; boot proof partial. |
| API-11c L2 | AC-003,007, 808:AC-012 | same VM, first create | same command SKL-L2 create ro | W4 + logging, E4 | Fail | API-11c-{boot2,results,stop}.txt | PID 953933 Lima running 30.927 s, COMPUTER_START_FAILED at 92.966 s: desktop image HEAD request failed, message ends at colon | No /host refusal or timeout text in marker. Origin unresolved. Running versions, grant counts, retention, swap and pair not proven; immediate supervisor STOP. |
| API-16 | QR-003, safety | observe and verify exact cleanup | DEC-020/021 supervised, no new probe | W4/E4 | Pass (teardown) | API-11c-stop.txt | both QEMUs and observer absent; no active owned listeners, mounts or sockets; 963,764,224 pre-existing B only | Owner notified on obtaining output, delayed vs automated stop. 130/240 charged. |

**Paused after DEC-020.** No new execution or diagnosis. [Evidence](evidence/API-linux/API-11c-stop.txt) distinguishes the two boots. No software acceptance or complete round result. The installed setup and usable guest IPv4 do not prove a successful image retrieval or 808 paired grants.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

## DEC-022 cases

| ID | UC / AC | Surface | Command or steps | Env | Result | Evidence | Look for | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-11d-observer | DEC-022 | diagnostic integrity | private clean node ../api/inert.mjs in ab27/w | Node 22.23.2 | Pass | API-11d-method.txt | PASS inert | No real response claim. |
| API-07a (DEC-022) | AC-001,009 | recheck E4 pack | same pack command in API-11c-pack.txt | Node 22.23.2 | Pass | API-11d-pack.txt, API-11d-results.txt | f0605f53…, test tar 39438923…, server 0ebe3971… | Same reviewed server/page. |
| API-11d L1 | AC-001, QR-003 | fresh KVM and Docker setup | API-11d-method.txt exact command | W4, E4, scratch launcher | Pass (Install only) | API-11d-boot1.txt, API-11d-results.txt | 140.344 s stopped ready; 114.581 s creation to provisioning; QEMU 970732 | ConditionResult=no, expected tuple present non-negated but status 0, not negative. No proof of specific skip cause. |
| API-11d L2 | AC-002/003/007, 808:AC-012 | same VM, first create | same isolated launcher, no extra request | W4/E4 | Blocked | API-11d-{paths,boot2,results,method,stop}.txt | 972540 running 41.331 s, DHCP and DNS configured, Engine HTTP 200 response opened. Unexpected supervisor command exit 143 | No child exit or deadline attribution. Image request aborted after manual safety stop. No completed desktop or pair. API-11c L2 remains Fail. |
| API-16 (DEC-022) | safety | supervision and exact disposal | see API-11d-method.txt | ab27 | Interrupted; cleanup verified | API-11d-stop.txt | Last sample 07:35:15.802; SIGTERM 07:35:33; known IDs absent, no known residuals | Continuous monitoring through shutdown not established. 160/240 through teardown, no retry. |

## Outstanding cases on STOP

| ID | UC / AC | Surface / intended step | Status and dependency |
| --- | --- | --- | --- |
| API-03 (post-test edits) | all | final test typechecks, graph and artifact checks | Typechecks Pass at their recorded state (API-03d). Graph, artifact and module-cycle checks: Next Round, with any further test edits. |
| API-05/06 | 002,003,007,009 | prerequisite matrix; isolated missing-tool and access transitions | Not Tested live on A2. Reused IMP-12 scripted evidence only. No namespace or host changes. |
| API-08 | 001,003,005,008,009 | CEL lifecycle, failure, race, command and recovery | Done: CEL-02…13 passed and QR-001 failed in [API-08](#dec-033--api-08--2026-12-13-utc-programme-item-2). CEL-01 passed earlier as API-04. |
| API-09/10 | 003,005,006 | PLC/DSK/RDC/SMG/CFA | Done: 24/24 passed (PLC 4, DSK-01…05, RDC 3, SMG 1, CFA 11) in [programme item 5](#dec-033--item-5-api-05-06--2026-12-14-utc-programme-item-5-in-progress). DSK-06/07 and CMP (With-AutoByteus/paired) stay out of scope pending SR-036. |
| API-11 remaining | 004,007 | L3 capacity/Remove, aliases, unavailable/pending, access changes, warm timings | Done: passed in [API-11l](#dec-033--api-11l--2026-12-13-utc-programme-item-1). |
| API-13 | 003,008 | private node + relay, peer and import | Stopped at RLY-02 on real Linux, 2026-12-14 ([details](#dec-033--api-13--2026-12-14-utc-programme-item-4-stop)); reported to the SD, waiting. RLY-01 passed. |
| API-14 | 005,008,009 | retained cases, older-program upgrade and actual daemon swap | Done: SKL-01…12 passed in [API-14](#dec-033--api-14--2026-12-14-utc-programme-item-3). Only CPU x64. |
| API-15 | 001,002,005,007…009 | card, dialogs, bridge and page en/zh-CN | Not Tested: DEC-016 renderer method not executed before STOP. No full Electron proof. |

## Acceptance-Criteria Proof

Critical for x64 unless stated. Cases and specific file markers are in the tables above. No substitution by host P-22, a guest address, a status code alone or another architecture.

| Criterion | Cases | Result | Direct observation and limit |
| --- | --- | --- | --- |
| AC-001 | API-01,07,11c/d L1, 11k/11l SKL-L1, 08 CEL-02 | Not Proven (partial) | Signed Install to installed, enabled, ready and stopped with progress, no prompt, no host Docker call (API-11l 87.7 s, API-08c CEL-02 86.7 s). Engine inputs from the verified local cache; a live or failed download not run (item 5). |
| AC-002 | API-04, 08 CEL-03, 09/10, 11k, 11l, 13, 14 SKL-10 | Not Proven (partial) | Plain computer proven (API-08c CEL-03): ready, its folders, Chrome 156 answering, screen View (keys dropped) and Control (keys typed) at 1920×1080, a command limited to 2 s answered `timedOut: true`. API-14d SKL-10: a computer With AutoByteus is ready, paired under its own node id, its access code exchanged once for a credential, and it survives a release change. Its relay call and package import (item 4) and the PLC, RDC, CMP and CFA suites (item 5) not run. A failed engine start was not forced live. API-11c's create failure has not recurred; its origin stays unknown. |
| AC-003 | API-02, 08 CEL-03, 11k/11l SKL-L2, 11l SKL-L4 | **Proven (x64)**, plain computers, with the unproven places below | Exact exports and per-computer binds for two computers with different choices (SKL-L2/L4); the host user owns written files, in a Read, write folder, AutoByteus-Shared and the computer's own workspace (CEL-03 `ownedByNodeUser` true); guest root cannot write a Read folder even after remount (SKL-L2), and a computer cannot write it (CEL-03 `touch=1`). |
| AC-004 | API-01, 08 CEL-04/05/10/11/13, 14 SKL-05/06/07 | **Proven (x64)** | Last computer closed leaves the machine Stopped (CEL-04). Node SIGTERM with a kept computer running exited 0 in 3,856 ms (limit 5 s) with no engine, QEMU or Lima process left; after the node's next start the computer is listed stopped and starts with the same container, its files (one written just before the quit) and its login (SKL-07); with a temporary one, its record and old container are cleared (CEL-05). Creates interrupted by Off, Remove and Update were refused `COMPUTER_REMOVED_WHILE_STARTING` with no record or process left (CEL-10/11/13). |
| AC-005 | API-01,02, 08 CEL-06/07/08/10/11/12/13, 11l SKL-L3, 14 SKL-11/12 | Not Proven (partial) | Temporary computers: Off, Update and Remove proven (API-08c), including during a start. Kept computers (API-14d): Update leaves them stopped and they come back; Remove of the engine forgets the record (cleared 50 ms after the answer), removes the machine and extension folders and keeps the workspace. Not run: the confirmation naming the kept computers (item 5), a cancelled or failed Remove, Off with a kept computer, and Remove while a kept computer With AutoByteus still exists (its peer; unit-tested only). |
| AC-006 | API-01,04–06, 08 | Not Proven (partial) | CEL-01 seven refusals, no host calls; scripted checks do not replace isolated missing-tool and access-loss coverage (item 5). |
| AC-007 | API-02 (reused IMP-07 W08), 11k SKL-L2, 11l SKL-L2/L4/L3 | **Proven (x64)**, with the unproven places below | All five 808 checks on real QEMU (below). Refusals live: 25 refused adds by reason, 12 refused creates by code, no grant for an unlisted, missing, refused or waiting folder. Capacity: the 11th added folder refused, 12 shares start. Unit-level evidence (accepted as covered, SR-033 21:05): a bind-mounted second name and a `.ssh` copy on another disk, refused by host-side path resolution (server unit suite on this host); no live VM case. |
| AC-008 | DEC-006 | Not Proven, outside x64 approval | Linux arm64 deferred separately; no inference. |
| AC-009 | API-07a/b; IR-004 IMP-13 E08 | Proven (x64) | v4 listing, Linux x64 and Darwin platform array, licences and pins verified. See API-07b-pins.txt and API-11d-pack.txt. |
| AC-010 | API-01,02,11k,11l SKL-L4,14 SKL-05,15 | Not Proven (partial) | Server and VM side proven (API-11l, API-14d SKL-05): add, remove, Read → Read, write and back to Read; a waiting change is refused until the machine restarts; Later (last close) and Restart now apply it; change-and-change-back interrupts nothing; AutoByteus-Shared contents and access reach new computers on the same boot. After each change the guest had exactly the configured mounts and a rewritten table. The card's Confirm/Later/Cancel not run (API-15). |
| AC-011 | API-02,08 CEL-05,09/10,13,14 SKL-06/07/08/10/12 | Not Proven (partial) | API-14d, both kinds: stop and start keep the system layer, files and login; Restart now keeps the computer; a folder edit rebuilds it at the next start with its home kept and its system layer not; a release change rebuilds the AutoByteus computer with its data, agents, node id and address; Delete removes its container and volumes. Not run live: idle stop of a kept computer, delete while the engine is off, the sweep of unkept owned leftovers beside foreign ones, a lost folder omitted at a start. |
| AC-012 (Linux) | API-01,14 SKL-02/11; unit (E b837020) | Not Proven (partial) | Real transition from Lima 2.3.0 / Docker 29.10.1 to 2.3.1 / 29.10.2 (SKL-11): same disk (inode and birth time), same Ubuntu image pin, both computers kept (images, volumes, node id, files, login), both stopped after it and starting again. Same pins: CEL-07 kept the machine. Partial failures (copy, unpack, Docker not answering, clean-up) with scripted `limactl`/`docker`, 86 of 86, not on a VM. Image alone: unit only. The card not run (item 5). |
| AC-013 | API-02,07,15 | Not Proven | Static pack and unit fixtures, no isolated renderer, card control effects or frame fit. |
| QR-001 | API-08c CEL-03, CEL-04, CEL-13 | **Fail** | CEL-04, the first computer from a stopped engine with the image present, was ready in 34,254 ms (limit 30,000): VM start 25.9 s (QEMU to running 25.4 s) + computer start 8.4 s. The earlier run of the same case (API-08b) took 31.9 s (about 24.5 + 7.3). Within the limit: CEL-03, engine running, 5.6 s; CEL-13, another start from a stopped engine, 24.8 s (20.3 + 4.6). CEL-04 is the first machine start after the image pull; no cause is established. Recorded as SD decided (SR-033 21:05); not a stop. |
| QR-002 | API-07b, 11k | Proven (x64) | 963,742,513 B of engine inputs; no engine process and no VM after Install and after the last computer closed. |
| QR-003 | API-11c/d, 11k SKL-L1, 08 CEL-02 | Not Proven (partial) | 86.7 s (API-08c) and 87.7 s (API-11l) ≤ 300 s with cached inputs; download time on a normal connection not included. |
| QR-004 | API-11l SKL-L3 | Proven (x64) | Warm starts 29,646 ms (2 shares) and 31,651 ms (12 shares): 2.0 s apart, limit 5 s. One sample each. |

**808:AC-012 on final C-2 (API-11k, real Linux, 2026-12-13).** 001 Proven: two listed folders, one in the test HOME under `/home` and one Read folder outside it, both on the second disk (8:17, OS 8:34), both sentinels read by name. 003 Proven. 004 Proven: exactly four exports, guest root cannot write the Read folder before or after `remount,rw`, the written file belongs to the user. 005 Proven: the next start after removing `projects` has exactly three exports, private and removed paths unreadable, the guest's mount table rewritten, nothing at the removed path. 010 Proven: 92 ms and 106 ms. The `/opt`, `/tmp`, `/mnt` and `/media` cases stay unproven (lines below). API-11l repeated all five on W 5a6f59de00.

## Final confidence and broader validation

| Category | Repository | Final | Evidence, residual uncertainty and next proof |
| --- | ---: | ---: | --- |
| Requirement proof | 30% | 35% | Signed Install works; create failed. Need both real kinds and all retained flows. |
| Changed boundary execution | 40% | 60% | Real QEMU, stop, DHCP and guest Engine API. Verify image success, mounts and update. |
| Cross-boundary integration | 25% | 50% | Catalog → node → extension → guest observed, not a usable container or relay. |
| Environment/identity | 50% | 65% | Real KVM, verified pins, isolated node and disks; controlled input path, supervision loss and node identities outstanding. |
| Failure/lifecycle/recovery | 45% | 45% | Real startup failures and scripted defenses, no successful recovery of a kept computer. |
| User surface | 25% | 25% | Static text and unit components only. Need real authorized renderer flow. |
| Durable regression coverage | 45% | 50% | Linux test reaches the guest. Remaining fixtures, assertions and independent test review not complete. |

Equal-weight mean: **37.1% → 47.1%** (330 / 7 final). Broader validation **Required; attempted and now Blocked**. Missing high-risk journeys dominate. STOP excludes further execution, not a waiver. The app itself was not opened. No new release-build workflow input or clean-install proof claimed.

## Coverage, persistence and cleanup

- W `autobyteus-server-ts/tests/e2e/computers/` at 83ff948238: added Linux SKL companion, helpers engine-test-paths, engine-older-pins and qemu-shares; updated engine-test-node and CEL/SKL gates. Current pending `computer-engine-linux-folders-live.e2e.test.ts` adds input hashes and version checks (file SHA a94955ac…d59488; same c/d, versions never reached). Pending `computer-engine-shared-kept-live.e2e.test.ts` SKL-11 changes **not run**. No source/test changes staged in this evidence handoff. No temporary observer or bootstrap edits retained as executable code.
- KVM, Lima, extension, signed local catalog verification and the isolated built server were real. The signer, disposable identities, scripted tool caller and host-Docker refusal recorder were fixtures; no real providers or founder settings. Seeded engine files came from verified pre-existing HDD cache. Desktop requests followed the normal digest-locked path, no pre-pull. A guest HTTP status is not a registry result.
- Persistence: scripted exact 770-only rebuild and current record/marker handling, v3 role refusal, no new migration or compatibility route. Direct usability and destructive boundaries still need API-14 real proof. No delivery authority.
- Cleanup: API-11/11b/11c/11d stop receipts cover each run; pre-existing downloads untouched. No known run resources left. API-11d supervisor continuity ended before manual closure. No separate child return code proven. No PID-only action. Temporary diagnostics removed with isolated w/api. Earlier preservation encountered Git lock EEXIST; no lock removed. SD cleared documentation-only preservation after checking absence. No storage failure inferred.

## Preliminary classification and latest authoritative result

**API-REV-001 · Fail · 47.1% · Medium / High.** Request focused failure-origin review, not successful-test review. See [revision record](api-e2e-revision-record.md). Do not merge, release or run another trial on this result.

1. **F27-IMAGE — API-11c L2, UC-003/004/007, AC-002/003/007 and 808:AC-012.** Expected first ready plain computer on reviewed signed package; [actual error](evidence/API-linux/API-11c-results.txt) COMPUTER_START_FAILED after 92,965.52 ms, desktop digest HEAD request failed. The public reason ends at 300 characters; no underlying cause established. Product behavior failed in a real environment; possible transport/environment dependency, origin **unclear**. Reviewer to distinguish from implementation/test defects using evidence only. Do not assign to the digest, DNS, authentication or timeout without evidence. FU-27-03 addresses the shared message, not missing readiness.
2. **F27-SUPERVISION — API-11d interruption, API-16.** Distinct validation-environment/supervision issue, recommended API/E2E ownership pending review. [Wrapper result](evidence/API-linux/API-11d-method.txt) 143 without a final supervisor record; [manual safety stop](evidence/API-linux/API-11d-stop.txt). No proof of a deadline, sender or reason. Guest API 200 response started; aborted event followed safety intervention. Not an independent reproduction of F27-IMAGE, not a pass. Before any future authorized attempt, require reliable independent stop/monitor continuity and a decision on the missing condition proof.
3. **API-03b / FU-27-02 (not F27-SUPERVISION)**: separate pre-existing server typecheck failure with base evidence; open Mac -822. No new check or waiver.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### F27-SUPERVISION · CRR-005 safety checkpoint (not another completed round)

API-16 DEC-023 inert fixture, no live candidate. [Receipt](evidence/API-linux/API-16-s23-stop.txt): the collector exited 1 on a local shared-index error during the first gated registration before any work release. No healthy protection claim. All seven owned IDs verified absent. Only exclusive s23 (16,384 B) removed. Prior API-REV-001 Fail 47.1% and CRR-005 Blocked unchanged.

### DEC-023 corrected API-16 · waiting for SD, LIVE STOP

[Authority](handoff-evidence-sr023.md) · [method, timings and limits](evidence/API-linux/API-16-s23b-method.txt) · [complete receipts](evidence/API-linux/API-16-s23b-receipts.txt). W e0192187ee. One temporary isolated Python fixture, 07:50:16 UTC; no product execution. This is a safety checkpoint, not a new completed API revision or a cure for F27-SUPERVISION.

| Case | Surface / action | Result | Receipt to inspect |
| --- | --- | --- | --- |
| API-16 s23 | Gated synthetic registration | Blocked | [First stop](evidence/API-linux/API-16-s23-stop.txt), wrong slot 2056. No initial release. |
| API-16 s23b | Corrected in-memory slot checks, normal exit and five private controls | Pass **only for inert assertions** | PRECHECK before fork; normal all 0. For wrapper, primary and guard loss respectively, guard, guard and primary stopped J/H; registration race and wrong role both prevented release. All five denied later dispatch. Look for each issuer's ordered detection, TERM and pidfd exit fields and independent collector waits. |
| API-16 live boundary | Real launcher, collector loss, independent receipt and alert | Not Tested | No sanctioned launch barrier for all descendants or proof of surviving real command loss. No live authorization. |

Largest observed within-case sample gap 3.114 ms. From issuer detection to final TERM timestamp ≤0.597 ms, to both workers confirmed gone ≤3.076 ms; observations, not guarantees. Collector 984453 exited 0 after 36 direct waits, all 37 recorded IDs verified absent. No unexpected outcome in the correction. Swap growth 0 B. Peak for correction 963,784,704 B. Removed only owned s23b (20,480 B) by 07:51:31 UTC; pre-existing 963,764,224 B untouched. Prior cumulative peak 10,625,433,600 B. Charge **182/240 min** (177 carried + 5 including preservation/relay through 07:54:21 UTC), ≤58 remaining less other use.

**Broader validation Blocked.** Receipt parent remained alive and was part of identity. Its loss can break verification; it also shares the outer tool failure domain. No real stop protection or alert claim. SD decision requested: independently supervised, verified runner and inert proof first, or keep blocked. No other checks authorized now. [API-REV-001](api-e2e-revision-record.md) remains Fail 47.1%; CRR-005 Blocked. No confidence credit, approval, waiver or release. AC-001/QR-003: actual local-input install, stopped/ready timing and aggregate negative condition only; status 0 of the specific tuple is **not** negative. Exact skip cause unproven. AC-002 API-11c create failed at the guest desktop pull; API-11d interrupted, stream start not a completed transfer, abort after STOP, session exit 143 not attributed to a child or timeout. AC-003/007, 808:AC-012, real guest swap and Linux upgrade remain unproven.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-024 · API-16 actual foreground scope checkpoint · 2026-12-13

W merge a1f39bf234, [SD refresh plan](investigation-notes.md#l33--sr-024--what-the-supervision-proof-covers--2026-12-13-utc) 958235f945, [coverage update](api-e2e-coverage-investigation.md). Only TESTING.md incoming; no trigger for product reruns by the document. Cheap gates and builds outstanding before acceptance. Prior evidence not upgraded. No change to API-REV-001, CRR-005 or any acceptance criterion.

| Case | Surface | Result | Receipt |
| --- | --- | --- | --- |
| API-16 s24 | Independent primary and guard foreground commands; primary loss during partial registration after clean native restart | Blocked | [Stop, preflight, commands and mapped waits](evidence/API-linux/API-16-s24-stop.txt). Primary intentional status 51. Guard printed SURVIVING-ALERT, observed both exits and scope removal, then status 1 at 09:38:41.482 UTC: duplicate ns in final print. No completed terminal JSON. Other three scenarios Not Tested. |

Both second-generation native workers signalled individually via pidfd (−15/−15), neither acknowledged work. First generation 0/0. Nine recorded IDs and exact private scope verified absent; mapped waits preserved, exclusive s24 removed by 09:39:06 UTC. Aggregate peak this attempt 963,796,992 B; swap growth 0 B. Carry 196/240 through 09:40:09 UTC before any additional use. **STOP**, pending evidence decision. Neither live retry nor automatic correction. No new VM, product or network work.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-024 · API-16 s24b · corrected inert controls, not live approval

[Correction and SD continuation](handoff-evidence-sr024.md) · [independent receipts](evidence/API-linux/API-16-s24b-receipts.txt) · [method, timings and limitations](evidence/API-linux/API-16-s24b-method.txt). W ece2005c83 plus 09:40 continuation. The actual encoder precheck covered all six payloads. The tool-side path whitelist rejected @ after the first pair completed; stopped and reported, verified the literal scope and all nine IDs absent; resumed only the three unrun cases with SD clearance. No replay. Prior s24 printing failure preserved.

| Case | Trigger in second generation | Result | Receipt |
| --- | --- | --- | --- |
| API-16 preg / greg | Primary / guard actual voluntary exit with dual pidfd enrollment but incomplete ACK | Pass, inert | 51/0 and 0/52. Gen 2 both action times zero. |
| API-16 pactive / gactive | Same losses after both job and helper actions | Pass, inert | 51/0 and 0/52. Both ACKs before intent and none after. |
| API-16 native live | Unannounced command loss, uncontrolled native forks and VM | Not Tested | SD decision required. Scope inherited at birth, not atomic per-process registration. |

Each pair: distinct transient scope, two foreground commands, stable subreaper, new-session helper adoption, first-generation waits 0/0 before restart, second waits −15/−15, surviving alert and terminal records. Worst observed sample interval 2.710 ms rounded up; detection→last TERM stamp ≤0.391 ms, →last worker wait ≤0.743 ms. Four scopes and 36 recorded IDs absent. 36,864 B removed at 09:41:08, 963,764,224 pre-existing B retained. Correction peak 963,801,088 B; swap growth zero. Prior high 10,625,433,600 B. Carry **199/240** including reporting allowance through 09:43:09 UTC before any further use.

**Broader validation blocked pending SD.** No proof before first pin, under simultaneous loss, or for emergency stops without intent. Never require intent before real cancellation. No other checks authorized. No new API revision or score: API-REV-001 Fail 47.1%, CRR-005 Blocked. No new AC-001/QR-003, AC-002/003/007 or 808:AC-012 proof. No VM, download, guest swap or release.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-025 · initial preflight stop · 09:48:53 UTC

[Preflight](evidence/API-linux/API-11e-preflight.txt) · [method](evidence/API-linux/API-11e-method.txt). W 4ac6a8c7d5, E 92ba78f9c1. API-16 rechecked merge, verified HDD, input digests, pending suite identity, rebuilt isolated server, repacked exact reviewed E and validated pre-truncation redaction with inert events. **Blocked:** static compile of temporary supervision failed at monitor.py:269 (IndentationError) before creating the active control map or starting either command, any test, VM or transfer. SD immediately notified; awaiting evidence decision. No product failure inferred and no action authorized by these results. Controlled api and w preserved pending narrow correction or disposal.

### DEC-025 · pre-release guard stop · 09:50:52 UTC

[Preflight](evidence/API-linux/API-11e-preflight.txt) static checks passed after the SD-permitted two whitespace fixes. [Controller outputs and exact waits](evidence/API-linux/API-11e-supervision-stop.txt). API-16 actual dual supervisor started, both foreground controllers encountered a local set.pop argument error and latched STOP. Independent alerts and terminal records present. Monitor 1016792 reported **release closed** before test Popen; owner 1016791 reaped it (90) and exited 1. Guard 1016663 and primary 1016727 each exited 90. No work to signal. PIDs and exact scope, mounts, sockets and runtime trees absent 09:51:00 UTC. No test listener created. 3,157,012,480 B incl downloads, peak estimate 3,159,351,296 B, no swap growth. Owned api/w awaiting SD direction. No automatic retry.

API-11e test **Not Tested**; no fresh signed Install, service, guest, mount check, pull, swap or pairing reached. No new product failure, readiness, change to confidence or waiver. The attempt stopped at the safety boundary; SD notified. No other checks authorized now.

### DEC-025 · corrected startup, single API-11e suite release · 2026-12-13 UTC

**Blocked, safety stop. No completed new validation round.** [Approval](handoff-evidence-sr025.md) · [preflight](evidence/API-linux/API-11e-preflight.txt) · [commands](evidence/API-linux/API-11e-method.txt) · [controllers](evidence/API-linux/API-11e-controllers.txt) · [paths and disks](evidence/API-linux/API-11e-paths.txt) · [results and disposal](evidence/API-linux/API-11e-stop.txt). Distinct from the earlier guard startup that never dispatched. W 4ac6a8c7d5 from a1f39bf234 with pending Linux suite SHA-256 a94955ac…d59488 and E 92ba78f9c1. Later ticket-only documents did not enter the runner. Verified E pack f0605f53…f41da3; synthetic catalog input d51801eb…56bc2d. No product, deadline, credential or image edits.

| Case | Surface | Result | Evidence |
| --- | --- | --- | --- |
| API-16 | Guard dictionary correction | Pass, synthetic controls only | Isolated actual scan, describe, cancellation, watch, status and terminal paths with intercepted effects. No change to ownership requirements. |
| API-16 | Fresh independent P/G foreground commands with owning C and observer | Blocked for live use | Both armed. 09:55:55.786 UTC G reported unverified QEMU; P also stopped. Zero verified guest generations. No signal to an unverified target. Individual pidfd TERM for verified processes, no group signals. Immediate SD alert. |
| API-11e SKL-L1 | Signed catalog and install; UC-001, AC-001, QR-003 | Blocked | Three local verified inputs. 09:55:29.144 extension creating virtual machine; no confirmed guest start or completion. No newer timing, exact condition, SSH or readiness result. |
| API-11e SKL-L2 | create, pinned guest pull and actual desktop; UC-003, Linux AC-002 | Not Tested | Observer stage armed only. No desktop request, result, completed image, private versions or readiness. No network conclusion. |
| API-11e SKL-L2 | UC-004/007, Linux AC-003/007, 808:AC-012 | Not Tested | Data/socket lengths 69/107/98. Read and Write source on HDD 8:17 vs OS 8:34, not access proof. 808:AC-001 named reads, 003 selections, 004 exact grants, Read remount and UID, 005 removal on next boot and 010 live add/change all Not Proven. No evidence of /host/r or /host/w refusal. No swap or upgrade attempted. |

Guard/primary both 90; owner 1018985 reaped monitor 1018986 (−15) and adopted workers, exited 1. Wait −9 for limactl 1021872 not attributed. No forced action by these controllers. Both terminal receipts and worker traces retained. No unverified IDs acted upon. Exact scope absent, all 30 recorded IDs absent, no matching mounts or Unix sockets. No loopback port numbers in saved runner output, so no individual port claim. Owned trees fully removed by 09:56:55 UTC with verified identity and link-safe disposal. Initial available memory 23,239,270,400 B, min sampled 22,320,975,872 B, used swap stable at 5,070,848 B. Peak scratch estimate 5,093,687,296 B, historical high 10,625,433,600 B. Only pre-existing 963,764,224 B retained. 215/240 min through cleanup; charge **217/240** including reporting allowance through 09:59:18 UTC, ≤23 min before further use.

**No retry or investigation under this authority.** F27-SUPERVISION unresolved. F27-IMAGE remains the prior API-11c guest manifest failure, not this interruption or API-11d. Exact condition and remaining proof unchanged. API-REV-001 Fail 47.1%, CRR-005 Blocked, FU-27-02 open. No assessment of flaky connectivity, no safety waiver or approval for another run. SD evidence decision needed before any further work. No release.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-026 · API-11f single replacement · 2026-12-13 UTC

**Blocked at an executable-identity safety boundary.** [SD authority](handoff-evidence-sr026.md) · [preflight](evidence/API-linux/API-11f-preflight.txt) · [method](evidence/API-linux/API-11f-method.txt) · [paths](evidence/API-linux/API-11f-paths.txt) · [first-start receipt](evidence/API-linux/API-11f-first-start.txt) · [independent controller outputs](evidence/API-linux/API-11f-controllers.txt) · [stop, waits and disposal](evidence/API-linux/API-11f-stop.txt).

W 6f06bd987c on personal de78c96233, pending Linux SKL instrumentation SHA-256 a94955ac…d59488 and E 92ba78f9c1 on c279b6aa56. Fresh build with existing dependencies. Reviewed package f0605f53…f41da3; synthetic catalog input c17f5a9c…19a322. No product edits or actual host-side pull by the tester. The empty-logs preflight check failed before dispatch; SD authorized individual confirmation and allowance of the exact owned build.log. Only that predicate differed. No duplicate build or suite.

| Case | Surface | Result | Receipt and limits |
| --- | --- | --- | --- |
| API-16 | Pinned Lima helper roles | Pass, limited | Both intercepted protectors reproduced prior refusal and accepted all five exact helper vectors under verified parent only. Negative, identity, generation, restart, exit and stop assertions passed. In real records both tracked accel, machine and cpu as helpers, separate from one verified machine. No claim about the other two on this run or which command caused API-11e. |
| API-11f SKL-L1 | UC-001; Linux AC-001, QR-003 | Blocked | QEMU 1030326 verified; supplied matching NIC optional:true, DHCP true. Lima running 48.111 s after QEMU command, creation→provisioning bound 71.843 s (<180 s). Observer 1031436 exit 0: eth0 UP with IPv4/default route; guest config not readable; aggregate ConditionResult=no, exact tuple status 0, not proof of specific skip. Cloud-init reported busy rename. Offline Docker setup began; no whole Install return, stopped/ready result, installed CLI or daemon version proof. |
| API-16 | External process identity | Blocked | Guard and primary stopped on unrecognized executable 1031497, basename docker-compose, at 10:05:11 UTC. No signal to this unverified process. No captured path, argv or proof of its role, invoked operation or host daemon access. Do not infer either contact or its absence. Do not accept by name alone. |
| API-11f SKL-L2 | UC-003/004/007; Linux AC-002/003/007 and 808:AC-012 | Not Tested | Engine-response observer armed only. No desktop request, image transfer, plain create ready, paired machine, guest swap or upgrade. Physical placement 8:17 vs OS 8:34 and data/socket bytes 69/107/98 verified but not actual grants. 808:AC-001 reads, 003 selections, 004 exact inventory, UID and Read remount, 005 removal and 010 live visibility all Not Proven. No evidence of actual mount refusal. |

Both independent alerts and terminal receipts, P/G exits 90, C 1027497 reaped all (monitor 1027498 −15), C exit 1. Verified individual pidfd TERM to QEMU and owned tasks; QEMU exit observed by both, no direct wait status inferred. All 53 recorded IDs absent including 1031497. SSH listener 34013 gone; exact transient scope, mounts and bound sockets absent. Verified, link-safe removal of fx, api and w by 10:05:57 UTC, 963,764,224 pre-existing B retained. Estimated peak 5,176,344,576 B, historical high 10,625,433,600 B. Initial available memory 23,198,289,920 B, min measured 20,569,059,328 B, used swap unchanged 5,070,848 B. Charge **226/240 active minutes** through 10:08:18 incl reporting, ≤14 minutes remaining less other use.

**No retry.** DEC-026 consumed. At 10:06 UTC even a new dispatch without setup lacks the required ten-minute window. A further attempt would need verified executable attribution and approval, fresh preparation and adequate time. Estimate ≥4 min preparation, ≥13 min live and ≥6 min verified disposal/report (≥23 active minutes once safe diagnosis and review are complete; transfer speed unknown). API-REV-001 remains Fail 47.1%, CRR-005 Blocked; earlier 11c manifest failure, 11d interruption and 11e identity stop are distinct. No new completed acceptance round or waiver; FU-27-02 remains open. Await SD assessment, no finalization.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-029 · API-11g changed E5 · 2026-12-13 UTC

**Blocked, not an image failure or an acceptance pass.** [SD decision and continuity](handoff-evidence-sr029.md) · [cold build, intercepted controls, preflight and commands](evidence/API-linux/API-11g-preflight.txt) · [paths and disks](evidence/API-linux/API-11g-paths.txt) · [first-start receipt](evidence/API-linux/API-11g-first-start.txt) · [signed hashes, controllers, redacted live timeline, exits](evidence/API-linux/API-11g-controllers.txt) · [predicate and teardown](evidence/API-linux/API-11g-stop.txt).

Medium / High reviewed route, ARCH-REV-007 → IR-005 CRR-006 **source** Pass. W fb15acfd34 with pending authorized SKL-L a94955ac…d59488 and E d633531330. Fresh isolated HDD-only build using existing dependencies. An application update before dispatch cleared the outer caller state. After SD confirmation, verified no prior dispatch, unchanged controls, ownership and hashes. The extra archive comparison correctly encountered the pending SKL-L delta; verified that file by direct cmp and SHA-256 per SD, other 2385 archived files equal. No duplicate job. Actual test-signed input 45153d68…8eb702 distinct from local archive 8e2708aa…9800d9. Exact E5 server a9144f01…307e4, manifest and page hashes in controller receipt.

| Case | Surface | Result | Receipt and limits |
| --- | --- | --- | --- |
| API-16 | Protected preflight | Pass, limited | Original controls exercised with intercepted effects and independent cancellation; positive and negative helper checks. Live primary and guard armed before dispatch in exclusive scope. Not proof all legitimate parents are represented. |
| API-11g SKL-L1 | UC-001; Linux AC-001, QR-003 | Blocked | QEMU 1058601, YAML and supplied seed optional:true, DHCP true. Lima Running at +59.701 s, creation to provisioning ≤73.253 s (<180 s). Cloud-init busy rename; observer 1059799 exit 0, eth0 UP with IPv4 and DHCP default route. Guest config unreadable, unit inactive, Result success, aggregate ConditionResult=no, specific tuple status 0 **not proof** of the precise skip. Setup-stopped extension log at 10:54:47.715Z, then install: computer-engine 1.0.0, **no** SKL-L1 result or complete stopped-ready ≤300s evidence. No direct CLI/daemon value. |
| API-16 | Live identity | Blocked | At 10:54:47.839 UTC guard refused “helper outside private tree”. In the preserved predicate this is the QEMU capability helper's **parent executable**, not the VM identity. Predicate requires one of five exact capability vectors but did not record which, the refused PID, parent PID or executable path. No inference from nearby tracked commands. No exemption or signal on uncertainty. |
| API-11g SKL-L2 | UC-003/004/007; Linux AC-002/003/007, 808:AC-012 | Not Tested | Disk 8:17 vs OS 8:34, data/expected sockets 69/107/98 bytes, Docker socket observed 98. Observer armed only. No desktop create, stream, download, desktop-ready, second boot or guest swap. 808:AC-001 named reads, 003 selections, 004 exact four grants/UID/root denial, 005 next-start three and 010 live visibility Not Proven. No evidence of actual mount refusal. Linux AC-012 upgrade outside scope. |

**Teardown**: both controllers recorded the sole QEMU exit **before** the refusal; no VM TERM. Verified workers received individual pidfd TERM. P/G exits 90, C 1055923 reaped all (monitor 1055924 −15) and exited 1. All 54 recorded IDs absent twice; SSH port 35735, scope, mounts and bound sockets clear. Only owned fx, api, w removed by 10:55:19 UTC; 963,764,224 pre-existing B retained. Estimated peak 5,429,469,184 B, prior high 10,625,433,600 B. Available 22,908,796,928 B at arm, minimum 20,743,892,992 B; swap unchanged 5,070,848 B. Charge **271/300** through 10:58 UTC incl documentation, ≤29 min less further use.

**No retry**. DEC-029 spent. SD alerted; additional live proof needs a safe verified parent model, explicit evidence decision and adequate remaining time. No host checks or plugin bypass. API-REV-001 Fail 47.1%, CRR-005 Blocked, FU-27-02 open, prior 11c–f distinct. No new completed round, waiver, release or attribution of earlier stops.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-030 · API-11h · 2026-12-13 UTC

**Blocked by host swap safety threshold during VM creation.** [SD decision](handoff-evidence-sr030.md) · [preflight, roles and commands](evidence/API-linux/API-11h-preflight.txt) · [path and backing disks](evidence/API-linux/API-11h-paths.txt) · [signed hashes, controller and watch timelines](evidence/API-linux/API-11h-controllers.txt) · [stop, waits, verification and disposal](evidence/API-linux/API-11h-stop.txt).

Medium / High reviewed route unchanged. W c6b83cb438 on personal de78c96233, designated pending SKL-L file a94955ac…d59488; E d633531330 on c279b6aa56. Clean new server build with existing dependencies on HDD only. All 2,385 other archived server src, computers and package files compared equal. Repacked v4 1.0.0 local archive 8e2708aa…9800d9 matched IMP-18, three files compared byte-for-byte. The signed test catalog used input 6deb75ec…bf37e7, exact E5 server a9144f01…307e4, manifest and page hashes in controller receipt. No new persistent code, provider, host Docker, extra image or substitution.

| Case | Surface | Result | Receipt and limits |
| --- | --- | --- | --- |
| API-16 | Independent role and cancellation checks | Pass, intercepted only | Verified original monitor source hashes against the prior receipts before the targeted scratch correction. Both classifiers reproduced the prior predicate refusal with synthetic input and distinguished direct exact system QEMU --version under the verified built server from the five private Lima helpers and real guests. Pinned Node binary, private cwd, dist entry, observer, server launch vector including loopback, dynamic port and folders-paths data identity, process lineage, birth, handles and guest consistency. Negative controls, cancellation, peer loss and terminal evidence passed. No live direct helper enrolled in these receipts; no claim about the API-11g parent. |
| API-11h SKL-L1 | UC-001; Linux AC-001, QR-003 | Blocked | Live signed Install entered “creating the virtual machine” at 18:20:54.232Z. Host swap STOP at 18:20:56.934 UTC before any verified guest generation. No boot, condition, network, CLI/daemon or stopped-ready Install evidence in this attempt; not a timeout or a product failure. |
| API-11h SKL-L2 | UC-003/004/007; Linux AC-002/003/007 and 808:AC-012 | Not Tested | Both path/device checks established 8:17 vs OS 8:34, root and projected sockets 69/107/98 bytes. Observer armed only, no request, stream, completion or usable desktop. No 808:AC-001 named read, 003 selections, 004 exact four grants/UID/root denial, 005 next-start three or 010 visibility evidence. No guest Docker swap or Linux AC-012 upgrade attempted. |

**Threshold and termination.** Before release G MemAvailable 23,253,917,696 B, VM budget 16,106,127,360 B, swap used 5,066,752 B. Absolute stop 261,066,752 B. Primary first observed 266,629,120 B (+261,562,368), guard 271,671,296 B. Peak through termination 308,531,200 B (+303,464,448), minimum available RAM 22,645,587,968 B. Both protectors stopped immediately and SD was alerted. Only verified individual pidfd TERM, including in-flight limactl children; no identified VM requiring TERM. C 1137700 reaped all, P/G both terminated 90 by 18:20:57.552 UTC. No host diagnosis, attribution, configuration changes or retry.

**Disposal.** Both checks found all 27 recorded IDs gone, no dedicated scope, mounts or bound private sockets. No recorded TCP ports for independent per-port verification. Only verified fx, api, w removed at 18:21:23 UTC, host swap used then 308,502,528 B. Estimated simultaneous peak 4,890,677,248 B, prior high 10,625,433,600 B; prior downloads unchanged at aggregate 963,764,224 B. Charge **284/300** through 18:24:01 UTC incl reporting. ≤16 min left, below 23 min required even if separately cleared.

**DEC-030 spent.** No new execution. SD evidence decision pending; no previous failed or interrupted case reclassified. API-REV-001 Fail 47.1%, CRR-005 Blocked, FU-27-02 and F27-IMAGE unresolved. No new completed round, waiver or release.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-033 · API-11i · 2026-12-13 UTC

**Stopped during the first create by a fault in my scripted test client. SKL-L1 passed; SKL-L2 was not completed. This is not a product result.** [SD decision](handoff-evidence-sr033.md) · [preflight and commands](evidence/API-linux/API-11i-preflight.txt) · [paths and disks](evidence/API-linux/API-11i-paths.txt) · [first VM start](evidence/API-linux/API-11i-first-start.txt) · [stop, samples, disposal](evidence/API-linux/API-11i-stop.txt) · [protector streams, survivor check](evidence/API-linux/API-11i-controllers.txt) · [probe and fix](evidence/API-linux/API-17-probe-headers.txt) · [regression](evidence/API-linux/API-18-race.txt).

Medium / High reviewed route unchanged. W 7ad999d403 with the pending SKL-L companion (a94955ac…d59488); E d633531330. Fresh isolated candidate, real KVM.

| Case | Surface | Result | Receipt and what to look for |
| --- | --- | --- | --- |
| API-16 (preflight) | Protector replay and real fault-stop controls | Pass | `API-11i-preflight.txt`. |
| API-11i SKL-L1 | UC-001; Linux AC-001 (Install part) | Pass | `API-11i-stop.txt`: `"state": "installed"`, `"ready": true`, `installMs` 93737 (limit 300,000), `"processes": 0`, `"hostDockerCalls": []`. |
| API-11i SKL-L2 | UC-003/004/007; Linux AC-002/003/007, QR-003, 808:AC-012 (001/003/004/005/010) | Not Tested | `"readyMs": 301099`, `"message": "fetch failed"`. Before that: second boot, guest DHCP, engine image-create `"status":200` at 18:39:19.582; scratch use still growing at 18:43:35. No download completion, container, desktop, folder or second-start evidence. |
| API-17 | Scripted client against a reply that takes 310 s (loopback, no VM) | Pass | `API-17-probe-headers.txt`: `before agent turn result: ERROR fetch failed` at 301.3 s; `after agent turn result: SUCCESS` at 310.6 s. |
| API-18 | The other test that raises this timeout, with the fixed client | Pass | `API-18-race.txt`: `Tests  3 passed (3)`. |

**Cause (reproduced by API-17).** Node's `fetch` waits at most 300 s for response headers. The Agent Tools MCP route sends its reply only when the tool returns (`agent-tools-mcp-routes.ts`). The scripted client had raised only the MCP request timeout (1,200 s), so the fetch limit cut the call first.

**Durable fix (mine).** `autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs`: with `AGY_FAKE_TOOL_TIMEOUT_MS` set, the client uses an `undici` fetch with the header and body waits off, so the request timeout is the only limit; the tool log now records the error's cause code. No product source changed.

**Order of events at the stop.** The test wrote its failure marker (18:43:52.269), the monitor exited 90 (18:43:52.288), the engine response was aborted (18:43:52.295) and the reaper had reaped all (18:43:52.811). The server's `could not be cleaned up after a failed start: Error: docker rm failed` (18:43:52.518) came after teardown had removed the engine; it is not judged as product behavior. My previous run was cut off at about 18:42; both protectors and the monitor kept running and ended the run themselves. The stop notice reached SD only after I took over.

**Host and storage.** Swap observed only (DEC-033): 308,342,784 B at release, highest sample 594,096,128 B. Lowest sampled MemAvailable 20,642,836,480 B. Highest sampled scratch use 6,792,495,104 B (tripwire 22 GB).

**Time a first create needs here.** The amd64 image is 1,182,240,948 B compressed in 25 layers, the largest 939,210,911 B (public registry manifest, read only, no pull). Scratch use grew about 5 MB/s, a figure that does not separate download from unpack. A first create on this host takes more than 5 minutes; it should fit the 20-minute client and 30-minute case limits, which is not yet proven. First-create duration is FU-770-07, outside this ticket (see FU-27-04). My stop notice said the download was still growing at 18:41:56; what the samples measure is scratch disk use.

**Cleanup.** Checks at 19:22 and 19:31: none of 79 recorded PIDs, and no process, listening run port, bound socket, mount or user unit of the run. Removed only `fx`, `api`, `w` (owner, device and inode verified) at 19:31:47. Kept: `downloads` (963,760,128 B, unchanged) and, for a rerun, the eight supervision scripts in `/home/ryan-ai/hdd_drive/ab27/harness` (hashes in `API-11i-stop.txt`).

**State.** No new completed round and no confidence change: API-REV-001 Fail 47.1% stands, CRR-005 Blocked stands. Asked SD whether one more monitored SKL-L1→L2 run with the fixed client is covered by DEC-033; none started.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-033 · API-11j · 2026-12-13 UTC (the run cleared at 19:37)

**Stopped by my monitor during the second folder start. Everything before it passed, including the real pull. Waiting for an SD evidence decision; no further run started.** [SD decision](handoff-evidence-sr033.md) · [preflight and launch](evidence/API-linux/API-11j-preflight.txt) · [results](evidence/API-linux/API-11j-results.txt) · [stop, guest console, mount table, disposal](evidence/API-linux/API-11j-stop.txt) · [protector streams, survivor check](evidence/API-linux/API-11j-controllers.txt).

Medium / High reviewed route unchanged. W 4ee45c8fe9 (product and tests equal 1e919e0bee) with the pending SKL-L companion (a94955ac…d59488); E d633531330; fresh candidate; real KVM; test-signed catalog. Protections as API-11i, with only run name, scope name and file identities changed.

| Case | Surface | Result | Receipt and what to look for |
| --- | --- | --- | --- |
| API-16 (preflight) | Observer and monitor inert tests, guard precheck, fault preflight for both roles | Pass | `API-11j-preflight.txt`: `PASS synthetic only`. |
| API-11j SKL-L1 | Signed Install | Pass | `SKL-L1.json` in results: `"state": "installed"`, `"ready": true`, `installMs` 87192, `processes` 0, `hostDockerCalls` []. |
| API-11j first create and pull | Real guest pull of the pinned image, then ready | Pass | `response.ndjson`: status 200 19:47:28.000, `"stage":"end"` 19:53:23.510 (355.5 s). `firstComputerMs` 392647; the scripted agent received the result. |
| API-11j SKL-L2, first start | Two computers with different folders | Pass | `SKL-L2-four.json`: four VM exports, per-computer binds, `"crossRead": false`, `"uid": 1000`, `"denied": "0\nbefore=1\nremount=0\nafter=1"`, 10 private paths unreadable, `add` 98 ms, `change` 104 ms. |
| API-11j SKL-L2, second start | Next start after removing `projects` | Not Tested | Third boot started 19:54:02 on the same disk instance; monitor stopped it at 19:54:13 with the create still `starting`. No `SKL-L2-three.json`, no cleanup receipt from the test. |

**What stopped it.** The monitor ends a run on any `[FAILED]` line on the guest console. Third boot: `9pnet_virtio: no channels available for device lima-b12c87e341a4e50b`, then `[FAILED] Failed to mount …/fx/home/projects.` The other three folders mounted.

**Cause (from the run's own disk and boot files).** The guest saved four mounts in `/etc/fstab` at 19:47:12 (second boot), `projects` (tag `lima-b12c87e341a4e50b`) among them, all `nofail`. The third boot's `lima.yaml` and `cidata.iso` list three mounts, without `projects`, so the product configured the boot correctly. The guest mounts its saved table early in the boot, before cloud-init rewrites it, so the removed folder is tried once and fails. It had not been rewritten when the run was stopped.

**What this does and does not show.** It is not an observed product failure: `nofail` mounts do not block a boot, and the console shows the boot going on. Whether the second start then ends with exactly three mounts and a ready computer is **not proven**. The rule that stopped it is mine; a second start after a folder removal had never run under it. Follow-up FU-27-05 records the guest behaviour.

| Criterion | Status from this run | Evidence or gap |
| --- | --- | --- |
| Image download completion | Proven | `response.ndjson` end, HTTP 200, no error entry. |
| Usable desktop | Partly proven | Both computers passed the product's readiness check (Chromium's debugging port answers inside the computer), and the test ran commands inside them with `docker exec`. The screen was not connected or viewed. |
| Linux AC-001 | Partly proven | Install to installed, ready and stopped with progress and no password prompt. Engine downloads came from a local SHA-checked cache; live download and the failed-download case not run. |
| Linux AC-002 | Not Proven | Only the plain computer became ready. With AutoByteus, screen View/Control, time-limited command, pairing, relay and package import not run. |
| Linux AC-003 | Partly proven | Distinct folders, exact exports and binds, user ownership, guest root cannot write the Read folder. Workspace is bound writable but was not written. |
| Linux AC-007 | Not Proven | Second start not finished; refusal and capacity controls not in this selection. |
| QR-003 | Partly proven | Install 87.2 s of 300 s, without engine download time (local cache). |
| 808 AC-001 | Proven for `/home` on the second disk | `/opt`, `/tmp`, `/mnt`, `/media` unproven (lines below). |
| 808 AC-003 | Proven (first start) | Each computer has only its workspace and its own shared folder. |
| 808 AC-004 | Proven (first start) | Four exact exports; guest root cannot write the Read one after `remount,rw`; written file belongs to the user. |
| 808 AC-005 | Not Proven | This row is the next-start check, which did not finish. On the first start the home sibling, database, settings, logs and keys were unreadable; that does not stand in for it. |
| 808 AC-010 | Proven | New file 98 ms, changed file 104 ms (limit 5 s). |

**Host and storage.** Swap observed only: 464,973,824 B at release, unchanged to within 10 kB. Lowest sampled MemAvailable 16,802,816,000 B. Highest sampled scratch 10,226,974,720 B (tripwire 22 GB). After the stop, a raw copy of the guest disk for reading `fstab` brought scratch to 17,395,511,296 B (no VM running); it was removed with the run.

**Cleanup.** Before disposal: none of 129 recorded PIDs, port, socket, mount or unit of the run (the only matches under `ab27` were my own log watcher). Removed only `fx`, `api`, `w` (owner, device, inode verified) at 20:01:05; rechecked 20:01:11. Kept `downloads` (963,760,128 B, unchanged) and the scripts in `/home/ryan-ai/hdd_drive/ab27/harness`.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-033 · API-11k · 2026-12-13 UTC (second-start decision, 20:05)

**Passed: Install, the real pull and both folder starts on the same machine.** [SD decision](handoff-evidence-sr033.md) · [preflight and launch](evidence/API-linux/API-11k-preflight.txt) · [results](evidence/API-linux/API-11k-results.txt) · [test output](evidence/API-linux/API-11k-vitest.txt) · [protector streams, survivor check, disposal](evidence/API-linux/API-11k-controllers.txt).

Medium / High reviewed route unchanged. W 7b6c164d3c (product and tests equal 1e919e0bee) with the SKL-L companion (a94955ac…d59488); E d633531330; fresh candidate; real KVM; test-signed catalog. Protections as API-11j; the monitor carried the one change SD decided. SKL-L test unchanged.

| Case | Surface | Result | Receipt and what to look for |
| --- | --- | --- | --- |
| API-16 (preflight) | Earlier inert checks, then the narrowed rule replayed on the recorded API-11j third boot | Pass | preflight: `PASS recorded API-11j third boot … allowed, no stop`, 16 refusals, 5 after-removal cases, `PASS inert replay only`. |
| API-11k SKL-L1 | Signed Install | Pass | results `SKL-L1.json`: `"state": "installed"`, `installMs` 87675.7, `processes` 0, `hostDockerCalls` []. |
| API-11k pull and first create | Real guest pull, then ready | Pass | `response.ndjson`: 200 at 20:15:49.009, `"stage":"end"` 20:21:01.787 (312.8 s); `firstComputerMs` 352174 and the scripted agent received the reply. |
| API-11k SKL-L2, first start | Two computers with different folders | Pass | `SKL-L2-four.json`: four exports, per-computer binds, `"crossRead": false`, `"uid": 1000`, `"denied": "0\nbefore=1\nremount=0\nafter=1"`, 10 private paths unreadable, 92 and 106 ms. |
| API-11k SKL-L2, second start | Next start after removing `projects`, same disk | Pass | `SKL-L2-three.json`: three exports, binds `ro` and workspace only, 12 paths unreadable including the removed folder, `sameMachine` and `newBoot` true. `boot3-guest.json`: three 9p mounts as configured, three fstab entries, removed path empty and not a mount, `problems` []. |
| SKL-L3 | Capacity, warm timings, Remove | Not Tested | Not in the DEC-033 selection. |

**The one allowed console line.** The third boot logged `9pnet_virtio: no channels available for device lima-b12c87e341a4e50b` and `[FAILED] Failed to mount …/fx/home/projects.`, as in API-11j; the other three mounted. The configuration had three mounts from the start and the guest rewrote its table (FU-27-05). No other effect was observed.

**Desktop readiness.** Every computer reached ready (Chromium's debugging port answers inside it). SD (20:05): readiness is enough for SKL-L; screen View/Control belongs to Linux AC-002.

**Host and storage.** Elapsed 642.3 s. Swap observed only: 1.49 GB at launch, at most 1.54 GB. Lowest sampled MemAvailable 17.6 GB. Peak scratch 10.23 GB (tripwire 22 GB).

**Cleanup.** Monitor and both protectors exit 0; the test removed its fixtures and runtime (`dataLeft` false, `fixtureLeft` false); none of 184 recorded PIDs present, no port, socket, mount or unit. `api` and `w` removed 20:23:42 and rechecked 20:23:49; `downloads` unchanged (963,760,128 B); scripts kept in `ab27/harness`.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-033 · API-11l · 2026-12-13 UTC (programme item 1)

**Passed: all four folder cases on real Linux, ten machine starts.** [SD decision](handoff-evidence-sr033.md) · [preflight and launch](evidence/API-linux/API-11l-preflight.txt) · [results](evidence/API-linux/API-11l-results.txt) · [test output](evidence/API-linux/API-11l-vitest.txt) · [protector streams, survivor check, disposal](evidence/API-linux/API-11l-controllers.txt).

Medium / High reviewed route unchanged. W 5a6f59de00 (product = 1e919e0bee; SKL-L test `afbf0ff0…4d666`, now with SKL-L4); E d633531330; fresh candidate; real KVM; test-signed catalog. Protections as API-11k; the monitor's one-stale-line rule now applies per start, as SD decided.

| Case | Surface | Result | Receipt and what to look for |
| --- | --- | --- | --- |
| API-16 (preflight) | Observer, monitor, guard and fault preflight inert tests; the per-start rule replayed on the 11j and 11k records | Pass | preflight: `PASS inert`, `PASS inert replay only`; two lines in one boot refused. |
| API-11l SKL-L1 | Signed Install | Pass | results `SKL-L1.json`: `"state": "installed"`, `installMs` 87719, `hostDockerCalls` []. |
| API-11l SKL-L2 | Real pull, two computers, next start after removing a folder | Pass | 200 at 20:50:29, `"stage":"end"` 20:55:37; `firstComputerMs` 354795; `SKL-L2-four.json`, `SKL-L2-three.json`, `boot3-guest.json`. |
| API-11l SKL-L4 | Refusals and aliases, unlisted/missing/waiting, Later, Restart now, access changes | Pass | `SKL-L4.json`: 25 refused adds (home, containsHome, credentials, appData, system, notAFolder, insideShared, listed, insideAdded, containsAdded); 12 refused creates (NOT_LISTED, INVALID, PENDING, AMBIGUOUS); exact VM inventories before and after each change; `boot4`…`boot9-guest.json` `problems` []. |
| API-11l SKL-L3 | Ten added folders, warm timings, Remove | Pass | `SKL-L3.json`: 2 and 12 shares, `deltaMs` 2004; `boot10-guest.json` 12 mounted, names with spaces included; the 11th folder refused `SHARED_FOLDER_LIMIT`; Remove ended notInstalled. |

**Every start after the first two** was checked in the guest: mounts equal the configuration, nothing at a removed path, `/etc/fstab` rewritten (`boot3`…`boot10-guest.json`, `problems` []).

**Allowed console lines: five, one each on starts 3, 6, 7, 8 and 9.** Each met SD's four conditions. An access change counts as such a removal: the guest path holds the access (`/host/r…` or `/host/w…`), so the old path is gone from the configuration (starts 6, 7, 8). No start had two, none had an extra mount.

**Also seen.** One `EXTENSIONS_CATALOG_UNREACHABLE` 404 before the test catalog was published, and the expected `Shared folder docs is missing or refused now` warning at start 4.

**Host and storage.** Elapsed 976.0 s. Swap observed only, +1.4 MB over the run. Lowest sampled MemAvailable 17.6 GB. Peak scratch 10.23 GB (tripwire 22 GB).

**Cleanup.** Monitor and both protectors exit 0; the test removed its fixtures and runtime (`dataLeft` false, `fixtureLeft` false); none of 563 recorded PIDs present, no port, socket, mount or unit. `api` and `w` removed 21:03:04 and rechecked 21:03:06; `downloads` unchanged (963,760,128 B); scripts kept in `ab27/harness`.

**Reused (API-02, IMP-07 W08).** The server refusal and list unit tests ran on this Linux x64 host (10 + 10 passed, [log](evidence/IR-002/IMP-07-workspace.txt)); `git diff 257da7a922 HEAD -- autobyteus-server-ts/src autobyteus-server-ts/tests/unit` is empty, so they still hold.

**Durable coverage.** `computer-engine-linux-folders-live.e2e.test.ts` committed at 5a6f59de00 with SKL-L4 (`Add Durable Coverage`, [plan](api-e2e-coverage-investigation.md)); for proportional test-code review with this round's result. The pending SKL-11 edit of the kept suite is still uncommitted and not run.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-033 · API-08 · 2026-12-13 UTC (programme item 2)

**CEL-02…13 passed on real Linux. QR-001 failed: 34.3 s from a stopped engine, limit 30 s.** Three runs: two were stopped by faults in my harness, the third ran to its end. [Plan and stop rules](api-e2e-coverage-investigation.md) · [results](evidence/API-linux/API-08c-results.txt) · [test output](evidence/API-linux/API-08c-vitest.txt) · [preflight and launch](evidence/API-linux/API-08c-preflight.txt) · [protector streams, survivor check, disposal](evidence/API-linux/API-08c-controllers.txt).

Medium / High reviewed route unchanged. W 2967f25906 (test and helper sources as cfe6024d96; product = 1e919e0bee); E d633531330; fresh candidate per run; real KVM; test-signed catalog; one serial job, one VM.

| Case | Surface | Result | Receipt and what to look for (results `CEL-*.json`) |
| --- | --- | --- | --- |
| API-16 (preflight) | Observer, monitor, guard and fault preflight inert tests; stop rules replayed on synthetic and recorded input | Pass | preflight: `PASS inert`, 109 replay checks, including the previous guard text refusing API-08b's input. |
| CEL-09 | Node SIGTERM, then SIGKILL, during Install's machine creation | Pass (API-08a) | [API-08a-vitest.txt](evidence/API-linux/API-08a-vitest.txt) and stop record: node halted 9.0 s after SIGTERM; after SIGKILL a `limactl start` remained and the next start cleared it; both ended notInstalled with no folders. |
| CEL-02 | Signed Install | Pass | `installMs` 86657, progress lines, `"state": "installed"`, `hostDockerCalls` []. |
| CEL-03 | Plain computer: folders, limited command, Chromium, screen View and Control | Pass | ready 5,613 ms second time (347,766 ms first, image pull included); `"timedOut": true` at 2,407 ms; `Chrome/156.0.8078.129`; 1920×1080, `viewTyped` false, `controlTyped` true; added folder `readOnly` true; `ownedByNodeUser` true. |
| CEL-04 | Last computer destroyed stops the machine; the next starts it | Pass | `"limaStatus": "Stopped"`, `stopMs` 6193; forced stop of the stopped VM rc 0; next ready 34,254 ms (judged under QR-001). |
| CEL-05 | Node stops with a computer | Pass | SIGTERM exit 0 in 3,690 ms; `recordsAfterStart` 0; old container gone; folder kept; next ready 25,845 ms. |
| CEL-06 | Off, then On | Pass | create refused `COMPUTER_ENGINE_UNAVAILABLE` "turned off"; next ready 25,039 ms. |
| CEL-07 | Update with the same pins | Pass | 1.0.1, log `the virtual machine is kept`; next ready 24,641 ms. |
| CEL-12 | Update right after the last computer | Pass | 1.0.2 while the machine was stopping; no `failureMessage`. |
| CEL-13 | Update while the machine boots for a computer | Pass | create refused `COMPUTER_REMOVED_WHILE_STARTING` in 402 ms; 1.0.3; next ready 24,832 ms. |
| CEL-08 | Remove with a computer | Pass | `left`: extension false, machine false, no processes; no Lima folder in the node home. |
| CEL-11 | Off while a computer starts, its image downloading | Pass | `offMs` 3619 at 1 of 103 MB; no record left, none `removing`; no cleanup failure. |
| CEL-10 | Remove while the machine boots | Pass | `removeMs` 309; refused removed-while-starting; no process, folder or VM. |
| QR-001 | Timed creates of CEL-03, 04 and 13 | **Fail** | `CEL-QR-001.json`: 5,613 (running), 34,254 and 24,832 ms (stopped), limit 30,000. |

**Start times (s).** VM start is create call to Lima reporting running; computer start from then to ready.

| Case | Engine | Ready | VM start | Computer start |
| --- | --- | ---: | ---: | ---: |
| CEL-03 | running | 5.6 | — | 5.6 |
| CEL-04 | stopped | 34.3 | 25.9 | 8.4 |
| CEL-13 | stopped | 24.8 | 20.3 | 4.6 |
| CEL-04, API-08b | stopped | 31.9 | ≈24.5 | 7.3 |

**The two stopped runs.** Both were faults in my supervision harness, reproduced without the product, fixed, proven inertly, and the affected case rerun once (SR-033 20:30).
- API-08a ([record](evidence/API-linux/API-08a-stop.txt)): the monitor's 300 s Install timer was re-armed by core's own line `installed and turned on`, and expired during CEL-03's image pull. The timer now arms only on the Install's start line.
- API-08b ([record](evidence/API-linux/API-08b-stop.txt)): the in-scope protector read an exiting `qemu-system-x86_64 --version` probe 2.2 ms after the outer one had verified it, got an empty command line and refused it. An exiting process reads so before its pidfd signals (1500 of 1500 trials without the product). **This changes a safety rule:** an empty command line now takes the same bounded path as a vanished `/proc` entry; still empty after 200 ms, or any different non-empty command line, is refused as before. API-08c did not meet that race (0 transient reads), so the fix is proven inertly only.

**Also seen.** Three machine stops logged `not stopped in time (timed out after 3000 ms); stopping it by force` (at the times of CEL-05, 06 and 07), which is the designed fallback; the stops completed. The Install boot printed cloud-init's `rename … busy` warnings, as before; the Install completed. CEL-04 passed its own assertions.

**Cleanup.** Vitest 11 passed, 1 failed (QR-001), 2 skipped (CEL-01, CEL-09). Monitor and both protectors exit 0; none of 501 recorded PIDs present, no port, socket, mount or unit. `api` and `w` removed and rechecked; `downloads` unchanged (963,760,128 B); scripts kept in `ab27/harness`.

**Durable coverage.** Committed at cfe6024d96 (`Needs Update`, [plan](api-e2e-coverage-investigation.md)): `computer-engine-live.e2e.test.ts` (window markers, View and Control in CEL-03, QR-001 judged by a last case), new `helpers/rfb-viewer.ts`, and `computer-desktop-live.e2e.test.ts` importing it (DSK itself runs in item 5). For proportional test-code review with this round's result.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-033 · API-14 · 2026-12-14 UTC (programme item 3)

**SKL-01…12 passed on real Linux (API-14d, 12 of 12): kept computers of both kinds across the in-place update from Lima 2.3.0 / Docker 29.10.1 to 2.3.1 / 29.10.2.** [Plan and stop rules](api-e2e-coverage-investigation.md) · [results](evidence/API-linux/API-14d-results.txt) · [test output](evidence/API-linux/API-14d-vitest.txt) · [preflight and launch](evidence/API-linux/API-14d-preflight.txt) · [protector streams, survivor check](evidence/API-linux/API-14d-controllers.txt).

Medium / High reviewed route unchanged. W 250d07722d (product = 1e919e0bee); E b837020 (`computer-engine/` = d633531330); real KVM; test-signed catalog; one serial job, one VM. Node images: the released beta.9 amd64 digest with this build copied over it (API-14p).

| Run | Result | Why |
| --- | --- | --- |
| API-14p | Pass | Two node images built and checked; a first attempt was stopped by my scratch test ([record](evidence/API-linux/API-14p-stop.txt)). |
| API-14a | Stopped at SKL-11 | My monitor had no rule for the update's start, which shares no folders by design (808 DS-015). |
| API-14b | Stopped at SKL-11 | On that start the guest's `/etc/fstab` kept the previous six entries ([record](evidence/API-linux/API-14b-stop.txt)). SD: not a defect in this ticket (FU-27-05). |
| API-14c | SKL-01…11 pass, SKL-12 fail | Test fault: SKL-12 read the records before the node forgot them ([record and proof](evidence/API-linux/API-14c-stop.txt)). |
| API-14d | **Pass** | The one rerun. |

| Case | Result | What to look for (`SKL-*.json` in the results) |
| --- | --- | --- |
| SKL-01 | Pass | 14 refused adds by reason, access rules, 11th folder refused. |
| SKL-02 | Pass | Install of the older pins: `limactl version 2.3.0`, no machine process after. |
| SKL-03 | Pass | Two computers, exact VM exports and per-computer binds, guest root cannot write a Read folder, `hostDockerCalls` []. |
| SKL-04 | Pass | Names and paths; the agent's refusals by code. |
| SKL-05 | Pass | Waiting change refused `COMPUTER_SHARED_FOLDER_PENDING`; last close and Restart now apply it; Read, write and back to Read. |
| SKL-06 | Pass | Stop and Start: same container, system marker, file and login. |
| SKL-07 | Pass | Quit in 3,856 ms, no process left; a file written just before it is there. |
| SKL-08 | Pass | Folder edit: rebuilt at next start, home kept, system layer not. |
| SKL-09 | Pass | The agent lists and starts Research by name; destroy refused `COMPUTER_NOT_YOURS`. |
| SKL-10 | Pass | Computer With AutoByteus: paired, access code exchanged once (second 401), release change keeps data, node id, address; unknown image refused. |
| SKL-11 | Pass | Versions 2.3.1 / 29.10.2; disk inode and birth time equal; both computers' identities equal; files and login back. |
| SKL-12 | Pass | Delete: 4 volumes → 0; Remove: records [], listed 0, machine and extension folders gone, workspace kept (waited 50 ms). |

**Guest checks at the 16 boots.** Every boot matched its planned configuration. After a folder change (boots 4, 5, 10): one failed mount of the removed path, six 9p mounts as configured, table rewritten 8 s after boot. The update's start (15): no shared folders, one failed mount per previous path (six), no 9p mounts, nothing at those paths; the six old table entries stay, recorded. The first normal start after it (16): six mounts and six entries equal to its configuration, table rewritten 8 s after boot, no failed line.

**Faults of my harness found here,** each fixed and proven without a VM: the missing rule for the update's start; SKL-12's immediate read (the node answers Remove first and forgets the kept computers 50–120 ms later, 808 DS-016b; reproduced on the built server 8 of 8, fixed test passes 3 of 3 and fails when forgetting is removed); and, in API-14c, one `[FAILED]` console line split from its prefix that the stop rule did not judge (an allowed case; now judged, and in API-14d every failed-mount line was).

**Cleanup.** Protectors, monitor and test exit 0; none of 825 recorded PIDs present, no port, socket, mount or unit. `api` and `w` removed. Peak scratch 17.07 GB (tripwire 22 GB); swap up to 3.95 GB, observed only. Kept for item 4: `downloads` (1.08 GB), `images` (2.31 GB), `harness`.

**Durable coverage** (`Needs Update`): `computer-engine-shared-kept-live.e2e.test.ts`, SKL-11 kept identity and pins (dfb928e6ba) and SKL-12's wait (250d07722d); extensions `tests/computer-engine.test.mjs`, four update partial-failure cases (b837020). For proportional test-code review with this round's result.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-033 · API-13 · 2026-12-14 UTC (programme item 4, STOP)

**RLY-01 passed on real Linux; RLY-02 (AC-002) failed inside the product's own pairing, stopping the run. Not yet explained; reported to the SD and waiting.** [Plan](api-e2e-coverage-investigation.md) · [results](evidence/API-linux/API-13-results.txt) · [test output](evidence/API-linux/API-13-vitest.txt) · [preflight and launch](evidence/API-linux/API-13-preflight.txt) · [protector streams, survivor check](evidence/API-linux/API-13-controllers.txt).

Medium / High reviewed route unchanged. W e31d57c507 (product unchanged this round: four new test files under `tests/e2e/computers/` — `computer-engine-relay-keyless-live.e2e.test.ts`, `helpers/keyless-relay-seam.mjs`, `helpers/relayed-node-client.ts`, `helpers/scripted-anthropic-provider.ts`); E b837020e3c (`computer-engine/` = d633531330, unchanged since item 3); real KVM; one serial job, one VM. Node images reused from API-14p (sha256 ea95b5a2…, tag `ab27-local/autobyteus-server:1.5.16-skl1`), since the product's server package did not change. DEC-017's keyless constraint held throughout: a `node:module` `registerHooks` seam (`keyless-relay-seam.mjs`) replaces `createCredentialProxyHost`'s `relays`/`management`/`logins` with an in-memory synthetic Anthropic key, upstream restricted to a loopback test-owned scripted provider, no DB injection, no mock of pairing, import, the signed peer path, the relay or the guest.

Rehearsed end-to-end first on two plain built nodes with no VM (scratch, `ab27/harness/zz-rehearse-relay.e2e.test.ts`, not committed), which found and fixed a real product-adjacent test-infrastructure bug: the scripted provider answered `send_message_to` as a directly-declared tool, but the native runtime only exposes it as a searchable tool through `call_tool({name,arguments})`; fixed and committed (`e31d57c507`). A second rehearsal gap (the rehearsal's plain node needing an explicit `AUTOBYTEUS_TEMP_WORKSPACE_DIR` the real computer container already gets automatically) was rehearsal-only, not applied to the durable suite.

| Case | Result | What to look for |
| --- | --- | --- |
| RLY-01 | Pass | Seam applied (`RELAY_SEAM_APPLIED upstream=<test endpoint>`), both node images loaded, engine 1.0.0 installed. |
| RLY-02 | **Fail (product-side; cause not yet reproduced without the product)** | `create_computer` for a computer With AutoByteus (agent package + shared folder) returned `COMPUTER_START_FAILED`: "The computer's node could not pair with this node: This node reaches the asking node at none of the addresses it gave." (`PAIR_ADDRESS_UNREACHABLE`, `src/remote-collaboration/pairing/peer-pairing.ts`). |
| RLY-03…07 | Not Tested | Depend on RLY-02's computer; `--bail=1` stopped the file at the first failure. |

**Why this is reported rather than fixed and rerun by me.** The stop is the monitor's own `cease('test exit 1')` after vitest itself exited 1 — not a harness-detected condition, and boot 2's guest configuration matched the plan exactly (no folder removal, no stale-mount question; see the boot lines in the results file). I have not reproduced the pairing refusal without the product, so the programme's harness-fault rule does not apply; this is a product finding or unexplained result, handled per the standing stop rule.

**What I traced, for the SD and whoever picks this up next.** `ComputerPairing.pair()` (`src/computers/computer-pairing.ts`) has this (host) node ask the computer's node to pair, offering this node's own candidate addresses (`ServerAddressCandidateService.listCandidates()`, `src/server-addressing/server-address-candidate-service.ts`); the computer's node (inside its container) must then reach back to one of them (`answeringAddress` in `peer-pairing.ts`) before it will answer the pair request. When the seed address is loopback, the candidate list adds a `docker-host` alias (`host.docker.internal:<port>`) for exactly this reason. On Linux the engine's own `lima.yaml` already carries a `hostResolver.hosts: { host.docker.internal: host.lima.internal }` override (`computer-engine/server/index.mjs:325`) to make that alias resolve inside the guest — this is the first time that path is exercised by an automated test on real Linux, since SKL-10's "With AutoByteus" case uses the separate access-code flow, not the eager `autobyteus.agentPackages`-at-creation pairing RLY-02 exercises. I did not have container-level access to confirm or rule out the DNS hop (whether the guest's Docker containers actually consult that override, e.g., if the guest's resolver setup bypasses it the way some Linux distributions' Docker-and-systemd-resolved interaction can) before the product's own error handling and the test's `afterAll` tore the computer, then the machine, down. `rly-node-output-1.log`/`-2.log` (kept via `node.keepOutput()`) have the surrounding host-node console output, but that helper filters any line naming "pairing", so the refusal's own detail is not in them — only the GraphQL/tool-result error text quoted above, which came through the assertion message itself. My relay-specific environment variables (`AUTOBYTEUS_PROVIDER_RELAY_PEER`/`AUTOBYTEUS_PROVIDER_RELAYS`/the login-token setting) are unrelated to this failure's mechanism; nothing in `answeringAddress`/`ServerAddressCandidateService` reads them.

**Cleanup.** Protectors and monitor exited together (guard `STOP`/`TERMINAL`, reason `test exit 1`, both exit 90); scratch disposed, peak 16.64 GB (tripwire 22 GB), swap to 3.95 GB observed only. Survivor check clean after I terminated one orphaned `tail -F` process of my own monitoring command (0 of 175 recorded PIDs present, no port, socket, mount or unit). Kept for the rest of the programme: `downloads` (1.08 GB), `images` (2.31 GB), `harness`.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### DEC-034/035 · API-13 RLY-02 diagnostics and measurement · 2026-12-14 UTC

**RLY-02's failure is intermittent, not a hard product defect on this path; hypothesis H1 (a Linux DNS/conntrack race on `host.docker.internal`) measured and not supported.** Full detail in [progress](api-e2e-test-progress.md) (DEC-034/035 rows) and evidence `evidence/API-linux/RLY/` (copied from the session-scratch `ab27/harness/logs-13/` per SR-040/DEC-039 item 4; these were scratch diagnostics and a measurement, never durable coverage, per the Solution Designer's evidence decisions).

- DEC-034 (one held diagnostic run): the exact RLY-02 call (`create_computer` With AutoByteus, same commit/image/config) **succeeded** on a fresh VM, contradicting RLY-02's own `PAIR_ADDRESS_UNREACHABLE`. The product logs nothing per-candidate on this path on either the failing or the succeeding run.
- DEC-035 (V0–V3 measurement, no pairing, no computer With AutoByteus): an agent's plain computer only to start the engine's VM (mirroring RLY-01's own first step), then 200 timed `getent ahosts host.docker.internal` + 50 timed HTTP calls per variant. V0 (baseline): getent median/p95/max 3/4/6 ms, 0 of 200 ≥ 4,500 ms, 50/50 HTTP within 5 s. V1 (`--dns-option single-request-reopen`), V2 (`--add-host` static) and V3 (control hostname) all equally clean. `glibc 2.39` on all variants; `/proc/net/stat/nf_conntrack` and the `LIMADNS`/`PREROUTING` NAT rules unchanged across every variant. Per the SD's own decision rule, a clean V0 is conclusive: H1 is **not supported**.
- Three test-authoring/harness fixes needed along the way (all harness/test-only, fixed, proven, recorded): a launch-script stdout redirection colliding with the harness's own exclusively-created receipt files; the measurement's own test never asking the product to start the VM (fixed by creating a plain, unpaired computer, same as RLY-01); destroying that plain computer mid-run, which stops the engine (`computer-manager.ts:431-433`) out from under the next Docker call (fixed by keeping it alive, as RLY-01 does).
- RLY-02…07 (and any case pairing a node computer) stay on hold until SR-036 (DI-27-pair: per-address failure reasons plus a bounded 3-attempt retry in `ComputerPairing`) reaches me, reviewed and implemented. At that point: rebuild the node images from W, run RLY-02 at least five times in one run recording attempts/reasons per creation, then RLY-03…07.

### DEC-033 · item 5 (API-05/06) · 2026-12-14 UTC (programme item 5, complete)

While SR-036 is reviewed/implemented, the SD cleared the item-5 cases that need no computer With AutoByteus: API-15, API-09/10 plain-computer parts (PLC, DSK-01…05, RDC, SMG, CFA — not CMP, not DSK-06/07), API-05/06 through the test-owned seams, and the AC-001 failed-download case. Same DEC-033 rules (harness-only fix-prove-record-rerun-once; product/unexplained findings stop and report).

| Case | Result | What to look for |
| --- | --- | --- |
| API-05/06 | Pass | `node --test tests/computer-engine.test.mjs` (E b837020e3c): 86/86, 0 fail, 12.0 s. No VM, no host change: the prerequisite matrix (AC-006/010/012, REQ-002 — KVM absent/denied, QEMU missing/old, SSH missing, the distro-family read) runs entirely against the committed `scriptedHost()` test-owned seam, never a real `/dev/kvm`, `PATH` or namespace change. `evidence/API-linux/API-05-06-computer-engine-test-mjs.txt`. |
| PLC | Pass | `plain-computer-live.e2e.test.ts` 4/4, one test-engine VM (`test-engine-host.mjs`, package E b837020e3c unchanged, loaded directly — no extension-install flow). PLC-01: ready 4.9 s, Chrome debugging port answers, `node:null`, 0 AutoByteus processes, 0 credential-like env names, screen on loopback only, mounts exactly workspace (rw) + read-only shared `inputs`. PLC-02: a 2 s command limit times out, leaves the `sleep` running, an earlier `nohup` job still runs. PLC-03: idle-sweep keep/remove with the injected clock. PLC-04: a new manager removes the previous one's computer. `evidence/API-linux/API-09-10-PLC-vitest.txt`, `PLC-0{1..4}.json`. |
| DSK-01…05 | Pass | `computer-desktop-live.e2e.test.ts` 5/5, same engine (06/07 self-skip, no vault/node-image/skills — need a computer With AutoByteus, out of this item's scope). DSK-01: run-scoped listing. DSK-02: RFB View drops keys (no use), Control types via CDP (use). DSK-03: real-time idle sweep removes the watched-only computer (stream 4502), keeps the typed-into one. DSK-04: paired phone refused `NODE_ROUTE_NOT_PERMITTED`, removed/unknown closes 4404, a fifth stream closes 4429. DSK-05: four simultaneous creates ready, a fifth refused `COMPUTER_LIMIT_REACHED`. `evidence/API-linux/API-09-10-DSK-vitest.txt`, `DSK-0{1..5}.json`. |
| RDC | Pass | `remove-docker-desktop-computers-live.e2e.test.ts` 3/3, built server, same engine. RDC-01: first start removes this node's three containers/volumes and the computer peer, leaves the other three, released records file untouched, migration `SUCCEEDED`. RDC-02: second start, 0 `docker` calls, nothing changed. RDC-03: Docker never answers — goes on past the 20 s limit, `SUCCEEDED_WITH_WARNINGS` naming the containers, node/peer state correct all the same. `evidence/API-linux/API-09-10-RDC-vitest.txt`, `RDC-0{1,2,3}.json`. |
| SMG | Pass | `sandboxes-migration-live.e2e.test.ts` 1/1, built server, same engine. MIG-01: records file, folders (both results moved under `computers/` intact) and the `sandbox: true` peer removed, `.env` image key renamed, a second start changes nothing. Container/volume removal is correctly `SKIPPED` off-`darwin` by the migration's own pre-existing, ticket-unrelated design (`sandboxes-to-computers-migration.ts:132`, autobyteus-739, untouched here); the test's platform-blind expectation was made platform-aware (one line, both the scratch and the real worktree copy, diffed identical) since a real Linux node can never have had a sandbox container in the first place. `evidence/API-linux/API-09-10-SMG-vitest.txt`, `MIG-01.json`. |
| CFA | Pass | `application-computers-live.e2e.test.ts` 11/11, first attempt, built server, same engine, test-signed-catalog stand-in provider, real plain computers (`kind:"plain"`). CFA-01: both apps' computers list/ready, one `COMPUTER_READY` each, backend/page lists match, other app silent. CFA-02/10: screen stream View/Control (use vs. not), cross-app/unknown/bad-token refusals, paired phone refused both routes. CFA-03: fifth stream closes 4429. CFA-04: app-removal stream 4502, cross-app/unknown `COMPUTER_NOT_FOUND`, agent `destroy_computer` → `destroyed_by_agent`. CFA-05: user-run computer invisible to applications. CFA-06: Stop removes ready (event held) and starting (no event) computers. CFA-07: idle sweep (shortened limit). CFA-08: `node_restarted` heard, container gone at next create. CFA-09: package removal removes the computer, no event. CFA-11: binding delete removes/clears everything, no `COMPUTER_REMOVED`; repeat delete finishes. `cleanup.json`: 10 computers seen, 0 containers left. `evidence/API-linux/API-09-10-CFA-vitest.txt`, `CFA-0{1..9,10,11}.json`, `cleanup.json`. |

Two harness-only setup gaps in the test engine (both fixed, proven by the immediate clean rerun, no recurrence): a missing `--share-rw` for `autobyteus-server-ts/tests/.tmp` (the fixed `testRuntimeRoot`, found in PLC) and for a dedicated `TMPDIR` (covering `os.tmpdir()`-rooted folders, found in DSK) — both needed because the product's own `vmPathOf` convention unconditionally builds a `/host/w<path>`/`/host/r<path>` bind-mount source that must already be mounted into the VM by Lima before `docker run` can resolve it, independent of the stubbed roles these suites use. Scratch (`ab27/api/API-0910`) fully disposed after CFA (VM stopped, folders removed, `docker ps -a`/`volume ls` confirmed empty before each stop).

| Case | Result | What to look for |
| --- | --- | --- |
| API-15 / AC-001 | Pass (R1-R7, all 7 cases) | `computer-engine-extensions-page-probe.mjs` (new, modeled on `extensions-page-probe.mjs`), real install/status/action path, test-signed catalog, headless Chrome, en + zh-CN, real Linux QEMU/KVM. R1: Not installed shows the ~0.90 GiB Linux cost and the QEMU/KVM prerequisite before Install (REQ-006, UC-002). R2: a corrupted Lima pin → Failed with the exact `"Lima 2.3.1: the download does not match its SHA-256 pin; nothing was changed."`, `r2Log` shows the download attempt and failure with no "creating the virtual machine" line — AC-001's "failed download → Failed, nothing left" and part of AC-013's "actionable failures" together. R3: pin restored, Install again — phase progression (`Downloading…`→`Creating the virtual machine`), no stuck Loading overlay, final On with "Stopped: starts when a computer starts" (AC-013, DEC-016). R5: package page's two sections load and the frame resizes past 120 px with no stuck Loading overlay. R6: zh-CN translated title ("计算机引擎") and description (0.90 GiB/QEMU/KVM), package page still loads and resizes (its own static content stays English by design). R7: Remove dialog correctly names the kept computer ("api-15-probe") before confirming, then Not installed with the extension folder gone, the kept computer forgotten (DS-016b, fire-and-forget `engineRemoved()` polled), and no duplicate controls/roots after a repeat open/close. **R4** ("Running vs Stopped: opening the card shows the real current state") — redefined under **DEC-036**: AC-013 is satisfied by correctness when the card is opened, not by continuous live tracking while the same page stays mounted (that gap is pre-existing, generic to every extension, unchanged by this ticket's diff, and recorded as follow-up `FU-27-06`, not this ticket's defect). Rewritten and proven on the one authorized rerun (its own three sub-attempts, each a harness-only fix fully traced to source or to this run's own measured evidence — a pre-existing R6 timing/page-leak bug, a brand-new computer's first-ever ~1.1 GiB image pull measured directly via its `progress` field, and a genuine two-stage computer/VM stop plus a resource leak of my own, each fixed and proven inertly before its rerun; full detail in `api-e2e-test-progress.md`'s 11:05…11:48 UTC rows): `r4RunningLastSeen:{"state":"ready"}` with the card reading "Running" (en, zh-CN), then after a real stop and a fresh reopen `r4StoppedLastSeen:{"state":"stopped"}` with the card reading "Stopped: starts when a computer starts" (en, zh-CN) — both confirmed directly from `evidence.json` and all four screenshots (`R4-running-en.png`, `R4-running-zh.png`, `R4-stopped-en.png`, `R4-stopped-zh.png`). Full mechanism and evidence in `api-e2e-coverage-investigation.md`'s "API-15 result" section and `api-e2e-test-progress.md`'s 10:00…11:48 UTC checkpoints. Evidence: `evidence/API-linux/API-15/api-15-computer-engine-extensions-page/` (canonical, tenth/final attempt; copied from W `autobyteus-web/test-results/` per SR-040/DEC-039 item 4, Secret Gate clean) plus nine superseded attempt folders (`-attempt4-superseded` … `-attempt9-superseded`) holding the full trail. |

### CRR-008 full retest · API-13 RLY-02…07 complete · 2026-12-14 UTC (item 4 and item 5's remaining paired-computer parts both done)

**All 7 RLY cases passed on the fourth attempt, after three self-resolved test-code faults and one SD decision (DEC-038/SR-039). Full detail: [investigation](api-e2e-coverage-investigation.md), [progress](api-e2e-test-progress.md) 15:45…21:12 UTC rows, [handoff-evidence-sr039.md](handoff-evidence-sr039.md).** Evidence: `evidence/API-linux/RLY/rly-final-evidence/` and `evidence/API-linux/RLY/rly-final-*` (copied from the session-scratch `ab27/harness/logs-13/` into the ticket per SR-040/DEC-039 item 4, Secret Gate clean; the durable artifacts are the committed test files themselves).

Medium/High reviewed route. W `663b65e549` + review commit `e7f46ae865` (SR-036 DI-27-pair: per-address failure reasons plus a bounded 3-attempt retry in `ComputerPairing`; SR-037 revision), CRR-008 Implementation Review Pass 10.0/10, ARCH-REV-010 Pass. Node images rebuilt from this W (sha256 `6c2b5e09a6980bca12c81d7f5aea8d6c9152c038662d6fab0085e83c77e97578`, `hostDockerCalls:[]`). Same keyless mechanism as the item-4 plan (DEC-017/018): synthetic non-secret native turn through the host-side credential-proxy test boundary, upstream restricted to a test-owned loopback listener, no mock of pairing, import, the signed peer path, the relay or the guest.

| Case | Result | What to look for |
| --- | --- | --- |
| RLY-01 | Pass (561,733 ms) | Seam applied, both node images loaded, engine installed from this W. |
| RLY-02 (AC-002) | Pass (461,974 ms) | A computer With AutoByteus created and destroyed 5 times in one run, each with a real non-empty `agentPackages` and shared folder; all 5 `ok:true`/`destroyed:true`; `pairingAttemptLines:[]` for every repeat (correctly empty — SR-036's per-address reasons and retry only log when an attempt actually needs one, and every pairing here succeeded on its first try). Confirms SR-036/037 introduced no regression on the repeated-creation path. |
| RLY-03 (AC-002) | Pass (3,087 ms) | A native turn on the computer's node answered through the host's relay. |
| RLY-04 (AC-002, AC-003) | Pass (4,244 ms) | The host's agent delegates to the imported agent and gets its file back. |
| RLY-05 (AC-003) | Pass (13,341 ms) | No key or owner credential reached the computer; destroying it leaves no container, peer or record. |
| RLY-06 (AC-011) | Pass (222,404 ms) | A kept computer With AutoByteus answers relayed turns across its stop and the node's restart: all 3 stages (`first start`, `after stop and start`, `after the node's restart`) `completed:true, replied:true`, real `POST /v1/messages` 200 responses, `relay:["anthropic/apiKey POST /v1/messages -> 200 from the computer"]`; restarted host URL equals the first (DEC-038/SR-039's own new assertion). First-ever Pass of this case in the ticket. |
| RLY-07 | Pass (3,446 ms) | Remove deletes the machine and forgets the kept computer; the host's Docker was never called. `{"errors":[],"left":{"records":[],"peers":0,"machineFolder":false,"extensionFolder":false},"hostDockerCalls":[]}` — fully clean, including the peer (the attempt-3 fix holds). |

Total suite duration 1,413.29 s. Guard+primary both reached `TERMINAL` with an empty stops list `[]` and empty terms `[]` (`peak 16,839,000,064` bytes, `minRam 13,220,970,496`/`13,225,156,608`, `maxSwap 3,634,003,968`, `generations 5`) — unlike every prior failing attempt this round, whose stops list always carried the observer/monitor exit-90 and test-exit-1 pair. `boot-final.json`: `{"boots":5,"staleAllowed":{}}`. No stray process, scope unit or leftover test container after. Host checked healthy after cleanup: 4.5 GiB used / 25 GiB available of 30 GiB; load average 1.47/3.33/3.25; `ab27` total 5,622,870,016 bytes, under the installed 8 GB ceiling.

**Acceptance-Criteria Proof delta, this round (supersedes the AC-002/AC-003/AC-011 "Not Proven (partial)" rows above for the relay/pairing boundary specifically; the other named gaps in those rows — e.g. AC-002's failed engine start, AC-011's idle stop of a kept computer, sweep of unkept owned leftovers, lost folder omitted at a start — remain as recorded and are not claimed here):**

| Criterion | Cases | Result | Direct observation and limit |
| --- | --- | --- | --- |
| AC-002 (relay/pairing part) | RLY-01…04 | **Proven (x64)** | A computer With AutoByteus pairs under its own node id across 5 repeated create/destroy cycles with a real `agentPackages` and shared folder; a native turn on the computer's node is answered through the host's relay (RLY-03); the host's agent delegates to the imported agent and gets its file back (RLY-04). |
| AC-003 (relay credential-isolation part) | RLY-04, RLY-05 | **Proven (x64)** | No key or owner credential reached the computer at any point (scripted-provider credential-presence booleans checked); destroying the computer leaves no container, peer or record. |
| AC-011 (kept-computer restart part) | RLY-06 | **Proven (x64), same-address restart only** | A kept computer With AutoByteus answers relayed turns across its own stop and the node's restart, provided the restart brings the host back on the same address — which is what the product's own restart (fixed port) always does; a real host-address change across a restart is FU-27-12 (Low), not proven either way by this case by design. |

**Confidence, this round's boundary (relay/pairing over a real engine, real guest, real credential-proxy seam, real upstream stand-in):**

| Category | Score | Evidence, residual uncertainty |
| --- | ---: | --- |
| Requirement and acceptance-criteria proof | 95% | AC-002/AC-003's relay/pairing parts and AC-011's same-address-restart part all directly proven with real upstream replies; residual uncertainty is the already-named FU-27-12 gap (a real address change across a restart), out of this ticket's scope. |
| Changed-boundary execution directness | 95% | SR-036/037's own changed path (`ComputerPairing`'s per-address reasons/retry) exercised live 5 times per RLY-02 plus once each in RLY-01/06/07's own pairing, all first-try (`pairingAttemptLines:[]`); the retry path itself is not forced to actually retry (no address list crafted to need one), so the retry branch's own success is not directly observed this round. |
| Cross-boundary integration realism and mock gap | 90% | Real engine, real guest container, real credential-proxy host seam, real loopback upstream stand-in, real relay forwarding; the one mock is the upstream Anthropic endpoint itself (keyless constraint, DEC-017), which is the documented, authorized boundary for this suite. |
| Environment, configuration, identity, and fixture fidelity | 95% | Rebuilt node images from the exact reviewed commit, verified unchanged elsewhere (`verify-sr036.sh` byte-equality + hash checks each cycle); real KVM, isolated scratch, no shared mutable state with other work. |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | Stop/restart (RLY-06), destroy mid-pairing-cycle (RLY-02's repeats), Remove-while-kept (RLY-07) all proven; a forced per-address pairing failure/retry-exhaustion case and an idle-stop-of-a-kept-computer case are not covered by this suite (pre-existing gaps, named in the AC-005/AC-011 rows above, unchanged by this round). |
| User-surface, browser, and desktop-shell confidence | N/A | This round is relay/pairing-boundary only; no user-surface change in SR-036/037. |
| Durable regression coverage quality and relevance | 95% | RLY-01…07 committed, reviewed-pending (next step below); RLY-02's 5x/attempt-logging requirement, RLY-06's same-address assertion and RLY-07's peer wait are now durable and will catch a regression on any of the three faults found this round. |

Overall (6 applicable categories, equal weight): **93.3%**. No applicable category below 90%; AC-002/AC-003/AC-011's relay/pairing parts have direct proof. Broader validation: **Not Required** for this specific boundary — the repository suite already exercises the real engine, real guest and real relay path end to end; no material risk remains that a browser or other surface would close (the computer-engine extension's own UI/renderer confidence is tracked separately under item 5's API-15/AC-013 result, already Pass).

**Programme status.** Item 4 (API-13) complete. Item 5 complete (its remaining paired-computer parts were exactly RLY-02…07, now done; its plain-computer parts and API-15/AC-001 were already Pass — rows above). Items 1–5 of the programme are all complete.

**Test-code review.** RLY-02 (`d63fe6cdb8`), RLY-06 (`d38c2fc624`) and RLY-07 (`21589b6642`)'s changes to `computer-engine-relay-keyless-live.e2e.test.ts` and `helpers/engine-test-node.ts` go through normal proportionate code review of API/E2E test code, per DEC-038's own closing direction. Not yet requested as of this entry.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

## API-REV-003 — final ticket-wide result, at the merged base (SR-040/DEC-039)

**This section supersedes the Acceptance-Criteria Proof, confidence scorecard and "Latest completed result" summary
above as the current truth of the whole ticket; API-REV-001 and API-REV-002 stay unchanged as history. Trigger:**
Delivery's DR-001 Blocked by `origin/personal` `5b7bc71aea` (autobyteus-344) merged into the ticket branch after
item 5's CRR-008 Pass (merge `f5f9e4695e`, W now `dc9a0fcbaf`); [handoff-evidence-sr040.md](handoff-evidence-sr040.md)
(DEC-039/DEC-040). autobyteus-344 changes the computer-node path the relay suite runs inside the Linux VM (a
temporary computer's node gets `AUTOBYTEUS_TEMPORARY_COMPUTER=1`; a kept computer's node now installs/updates its
own agent runtimes by default, a ~2 GB in-VM download; the node image adds DeepSeek Harness) — confirmed from
source (`computer-container-spec.ts`/`computer-kept.ts`/`computer-temporary.ts`, +16/-5 total across the three
files between the ticket's pre-merge commit and this final HEAD; `computer-pairing.ts`, `computer-engine.ts` and
every Lima/QEMU/boot-path file are byte-identical, and the E package's own `computer-engine` is confirmed
byte-equal by `verify-sr036.sh` at every relaunch this round) to be exactly this and nothing more.

### Item 1 — RLY-01…07 rerun at the merged base

Node images rebuilt from W `dc9a0fcbaf`'s server source (unchanged from `3666fa94c4` for `autobyteus-server-ts`; the
two commits after it are web-only test additions, confirmed by `git diff --name-only`): `zz-prep-node-images.e2e.test.ts`'s
`PREP-images` passed — both `ab27-local/autobyteus-server:1.5.16-skl{1,2}` tags, 42 layers each, `sharesBaseLayers:true`,
`changedOutsideTheOverlay:[]`, `hostDockerCalls:[]`, archive sha256 `de4a0b0709af5d0a5e53e264849b930c229b49df29fefb4f44675894e67cc22f`.
RLY-01…07 relaunched once (`install-13.py`/`checks-13.sh` CHECKS OK, `verify-sr036.sh` PRE-LAUNCH OK, all at `3666fa94c4`).

RLY-06 durably samples the Lab node's own `agentRuntimeInstallMode`/`agentRuntimes{...operation}` at its 3 existing
stages (first start, after stop/start, after the node's restart) without gating readiness or the relayed-turn proof
on it, per DEC-039 item 1 — committed `3666fa94c4`.

**Result: Pass, all 7 cases, clean `TERMINAL` (empty stops `[]`, empty `terms []`, 5 generations; `reaped all` with
no leftover PID).** `tests/e2e/computers/computer-engine-relay-keyless-live.e2e.test.ts` — 7/7 passed, suite
1,417.646 s:

| Case | Result | Duration | What it proved |
| --- | --- | --- | --- |
| RLY-01 | Pass | 569.763 s | Install, an agent's plain computer, and the node images in the machine. |
| RLY-02 (AC-002) | Pass | 518.657 s | A computer With AutoByteus ready, paired, offered the relay, with its package and folder — 5 repeated create/destroy cycles, every one `ok:true`, `readyMs` 94,358 / 83,939 / 84,739 / 116,379 / 122,394, zero `pairingAttemptLines` (no retry needed this round), every cycle's computer `destroyed:true`. |
| RLY-03 (AC-002) | Pass | 3.484 s | A native turn on the computer's node answered through the host's relay (`completed:true`, `errors:[]`). |
| RLY-04 (AC-002, AC-003) | Pass | 4.248 s | The host's agent delegates to the imported agent and gets its file back (`workspaceFile.exists/isTheLine/ownedByNodeUser` all true, `toolErrors:0`). |
| RLY-05 (AC-003) | Pass | 13.795 s | No key or owner credential reached the computer (every scanned surface — files, processes, container settings, workspace, run memory, host data, host-node output — `found:false`); destroying it leaves no container, peer or record. |
| RLY-06 (AC-011) | Pass | 224.134 s | A kept computer With AutoByteus answers relayed turns across its own stop and the node's restart, same address each time (`sameNodeId:true` at all 3 stages); see the runtime-install snapshot below. |
| RLY-07 | Pass | 3.797 s | Remove deletes the machine and forgets the kept computer; `hostDockerCalls:[]` — the host's Docker was never called. |

RLY-06's own 3-stage runtime-install sample (DEC-039 item 1, committed `3666fa94c4`), recorded without gating
readiness or the relay proof on it: at "first start", "after stop and start", and "after the node's restart", all
5 `agentRuntimeKind`s (`codex_app_server`, `claude_agent_sdk`, `antigravity_cli`, `grok_build`,
`deepseek_harness`) still show `installed:false`, `operation:null` — the install never showed itself as started
within any of the observed windows — while the relayed turn at every one of the 3 stages completed and was
replied to cleanly (`completed:true`, `errors:[]`, `replied:true`, the scripted `anthropic/apiKey` call answering
200 from the computer). `elapsedMs` (2,657 / 46,628 / 92,259 ms) is `Date.now() - installWatchStart`, one shared
start point set once before the "first start" stage even begins, not reset at each stage and not measured from
the restart action itself — so the 92,259 ms at the third stage is the time since that shared start, and the
actual time since the restart is less than that. Recorded as measured: readiness and relayed turns were never
blocked on the runtime install in this run, and no install start, finish or failure was observed to record a
duration for; this is the honest result for this window, not a claim the install never runs.

Evidence: `ab27/harness/logs-13/rly-sr040-evidence/RLY-0{1..7}.json`, `rly-sr040-vitest.txt`, `rly-sr040-launch.log`,
`rly-sr040-{watch,primary,guard,observer,reaper}.txt`; copied into the ticket's
`evidence/API-linux/RLY/rly-sr040-*` (Item 4 below).

### Item 2 — the 8 named partial AC parts, classified

All eight are category (a) (no Linux-specific code: core W domain logic or the shared web card/store, identical on
every platform), so every part is proven on this Linux host by an existing or newly-added unit/integration test,
with no new VM run — full citation table in [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md#sr-040dec-039-rerun-at-the-merged-base-the-8-partial-ac-parts-api-rev-003--2026-12-14-utc).
Four of the fifteen individual citations (AC-005 cancelled Remove, AC-010's card Confirm/Cancel, AC-012's
opens-the-confirm-card branch and that card's own Confirm/Cancel) needed a new test, since no existing test
exercised that specific click wiring; all four pass on this host (`pnpm vitest run`) and the web package's
`pnpm typecheck` stays at its existing baseline (production errors 0; test-file errors 85 in 35 files, unchanged).
Committed `dc9a0fcbaf`.

### Item 3 — Acceptance-Criteria Proof, every AC and QR, at the final base

Supersedes every earlier AC/QR row in this report (lines above) as the current truth; superseded rows are not
deleted, only superseded.

| Criterion | Cases | Result | Direct observation and limit |
| --- | --- | --- | --- |
| AC-001 | API-11l, API-08c CEL-02, API-15 R1/R2 | **Proven (x64)** | Signed Install to installed/enabled/ready/stopped, no prompt, no host Docker call (87.7 s / 86.7 s). API-15 R1: Not installed shows the ~0.90 GiB Linux cost and the QEMU/KVM prerequisite before Install. R2: a corrupted pin → Failed with the exact SHA-256-mismatch message, nothing changed, confirmed from the install log (no "creating the virtual machine" line). |
| AC-002 | API-04, API-08c CEL-03, item 5 (PLC/RDC/CFA), RLY-01…04 | **Proven (x64)**, with the noted exclusions below | Plain computer (CEL-03): ready, folders, Chromium, screen View/Control, a 2 s command limit. A computer With AutoByteus: paired under its own node id (API-14d SKL-10), a native turn answered through the host's relay and the host's agent delegating to the imported agent (RLY-03/04), 5 repeated create/destroy cycles with a real `agentPackages` (RLY-02). CMP's own provider paths stay out of this keyless scope (standing exclusion, item 5); a forced engine-start failure was not produced live (`COMPUTER_START_FAILED`'s text is proven by CEL-01's scripted refusals instead); API-11c's early create failure has not recurred and its origin is not separately re-investigated. |
| AC-003 | API-02, API-08c CEL-03, SKL-L2/L4, RLY-04/05 | **Proven (x64)** | Per-computer VM/container isolation and user ownership (CEL-03, SKL-L2/L4): guest root cannot write a Read folder even after remount; a computer cannot write it either. Credential isolation across the relay (RLY-04/05): no key or owner credential reached the computer at any point (scripted-provider presence checks); destroying it leaves no container, peer or record. |
| AC-004 | API-01, API-08c CEL-04/05/10/11/13, API-14 SKL-05/06/07 | **Proven (x64)** | Unchanged this round. |
| AC-005 | API-08c, API-14d, `extension-manager.test.ts:509`, `computer-kept.test.ts:302`, `ExtensionDialogs.spec.ts` (new), API-15 R7 | **Proven (x64)** | Temporary computers: Off/Update/Remove (API-08c), including mid-start. Kept computers: Update leaves them stopped and they come back; Remove of the engine forgets the record, removes the machine/extension folders, keeps the workspace (API-14d); Off with a kept computer, specifically, is proven at the unit level (`computer-kept.test.ts:302`). Failed Remove: `extension-manager.test.ts:509` (`EXTENSION_STOP_FAILED`). Cancelled Remove: new `ExtensionDialogs.spec.ts` test this round (Cancel removes nothing). The confirmation naming the kept computers before Remove: API-15 R7 ("api-15-probe" named before confirming). Remove while a kept computer With AutoByteus still exists stays unit-tested only (its peer), not live. |
| AC-006 | API-01,04–06, API-08c, item 5 (API-05/06, 86/86) | **Accepted Unverified Risk (DEC-041)** | Proven: the refusal logic (which need, which step, which retry text, before any download or required boot) by the scripted host matrix (API-05/06, 86/86) and CEL-01's seven refusals on a built node with no host calls; the UC-006 codes without an engine or in a container; the real `realHost` probe's success paths in every real Install and start on this host (API-11c/d/k/l, API-08, API-14d). Not run: the real probe's four negative outcomes on a real host — `/dev/kvm` `ENOENT`/other-error, `fs.access(X_OK)` over TOOL_PATH (missing program), an unreadable `qemu --version` (counted ok by design, Lima then reports at boot). Accepted by the Solution Designer ([handoff-evidence-sr041.md](handoff-evidence-sr041.md)): each probe is one direct call whose failure mapping is the documented errno, the scripted tests check everything built on those results, a wrong mapping would misname which of two KVM steps failed rather than miss the problem, and the check runs before any download or boot — low, bounded risk. A bubblewrap sandbox run (no `/dev/kvm`, empty `TOOL_PATH`) was considered and not taken: safe and possible here, but a narrow gain for another test round. |
| AC-007 | API-02, SKL-L2/L4/L3, unit suite | **Proven (x64)**, with the unproven places recorded at line 114/126 above | Unchanged this round. |
| AC-008 | DEC-006 | **Not Proven**, outside x64 approval | arm64 deferred separately, per DEC-006; no inference from x64 evidence. |
| AC-009 | API-07a/b, IR-004 IMP-13 E08 | **Proven (x64)** | Unchanged this round. |
| AC-010 | API-11l, API-14d SKL-05, `sharedFoldersStore.spec.ts:135-138`, `EngineRestartDialog.spec.ts` (new) | **Proven (x64)** | Server/VM side (API-11l, API-14d SKL-05): add/remove, Read→Read, write→Read, a waiting change refused until restart, default folder contents reaching new computers without interruption, guest mounts/table exactly as configured. The card: Later is proven at the store level (pre-existing); Confirm (calls the real `restartEngine` mutation, names what closes) and Cancel (restarts nothing) are proven this round by the new component test, since no test previously exercised this dialog's click wiring at all. |
| AC-011 | API-02, API-08c, API-14d SKL-06/07/08/10/12, RLY-06, `computer-kept.test.ts:142/250/293`, `computer-engine.test.ts:57`, `computer-manager.test.ts:394` | **Proven (x64)**, same-address restart only | Stop/start/Restart-now keep the system layer, files and login; a folder edit rebuilds the computer at its next start with home kept and system layer not; Delete removes container+volumes+peer. Idle stop of a kept computer (`computer-kept.test.ts:293`), delete with the engine off (`:250`), a lost folder omitted at a start (`:142`) and the leftover sweep (unkept owned removed/kept spared at the container+volume level, `computer-engine.test.ts:57`; peer/record level, `computer-manager.test.ts:394`; foreign/unlabelled containers are architecturally spared by Docker's own server-side `--filter label=...` query, `computer-docker.ts:249-254`, never an application-code branch) are all now cited at the unit level (no Linux-specific code, platform-identical, per DEC-039 item 2(a)). The node's own restart (RLY-06): proven live, same address only — a kept computer's host whose address genuinely changes across a restart is FU-27-12 (Low), not covered by this suite by design. |
| AC-012 | API-14 SKL-02/11, unit `b837020` (86/86), `ExtensionCard.spec.ts`/`ExtensionDialogs.spec.ts` (new), `managedComputersStore.spec.ts:182-194` | **Proven (x64)** | Real transition (SKL-11): same disk, same image pin, both computers kept, both stopped and starting again. Same pins (CEL-07): kept the machine. Partial failures (copy/unpack/Docker-not-answering/clean-up): 86/86 on the unit suite. The card: an ordinary extension's Update goes straight to the store; the Computer Engine's opens its own confirm card instead (new test); that card's Confirm calls the real `updateExtension` mutation (via `confirmUpdate()`, pre-existing store test) and Cancel starts nothing (new test). |
| AC-013 | API-15 R1…R7 (all 7 cases, DEC-036) | **Proven (x64)** | R1: Linux cost/prerequisites before Install. R2: failed-download recovery (Failed, nothing left). R3: phase progression, no stuck overlay, final On/"Stopped: starts when a computer starts" state (DEC-016). R4 (DEC-036 reading): card correctness at open/view — Running and Stopped both confirmed via a fresh open each time. R5: package page loads/resizes past 120 px. R6: zh-CN title/description translated, package page content stays English by design. R7: Remove names the kept computer before confirming; no duplicate controls/roots after a repeat open/close. The live-tracking-while-the-page-stays-open gap is FU-27-06 (Low), pre-existing, shared by every extension, not this ticket's defect. |
| QR-001 | API-08b/08c CEL-03/04/13 | **Fail, as measured — DEC-040 pending the founder (not mine to resolve)** | First computer from a stopped engine: 34,254 ms and 31,929 ms (limit 30,000). CEL-13 (another stopped-engine start): 24.8 s. Engine running (CEL-03): 5.6 s, within limit. The VM's own boot (20–26 s on this spinning disk) dominates; the computer's own part is 4.6–8.4 s. Unaffected by this round's merge: E (the engine extension that does the actual VM boot) is confirmed byte-equal by `verify-sr036.sh` at every relaunch, and no W file on the engine-start/VM-boot path changed in the merge (`computer-engine.ts`, the Linux/Mac role files all byte-identical between the ticket's pre-merge commit and this final HEAD). DEC-040 gives the founder three options (A: keep 30 s, record Linux-on-HDD as measured over it with an SSD/VM-boot follow-up — the SD's own recommendation; B: raise Linux's stopped-engine limit to 40 s; C: hold for a design round on VM boot time); the SD asked the founder directly, outside this role's scope. |
| QR-002 | API-07b, API-11k | **Proven (x64)** | Unchanged this round. |
| QR-003 | API-11c/d, API-11k SKL-L1, API-08c CEL-02 | **Accepted Unverified Risk (DEC-041)** | Measured: install to a ready engine with downloads cached, 86.7 s (API-08c) / 87.7 s (API-11l). Downloads for the current pins: Docker 29.10.2 (78,853,339 B) + Lima 2.3.1 (39,281,750 B) + Ubuntu 26.04 image (845,607,424 B) = 963,742,513 B (`ab27/downloads`). Added up ([handoff-evidence-sr041.md](handoff-evidence-sr041.md)): with the download counted fully on top of the cached install, the 300 s limit holds whenever the download takes ≤213 s — a sustained ~4.5 MB/s, about 36 Mbit/s or faster (of the same order as the 770 reference measurement, P-1, 89 s on the Mac); on a slower connection the first Install takes longer than 5 minutes. Accepted by the Solution Designer as decided by these measured parts added up; a real first Install timed end to end over a real internet connection stays unproven. |
| QR-004 | API-11l SKL-L3 | **Proven (x64)** | Unchanged this round. |

### Confidence, ticket-wide, at the final base

| Category | Score | Evidence, residual uncertainty |
| --- | ---: | --- |
| Requirement and acceptance-criteria proof | 93% | 11 of 13 ACs fully Proven (x64); AC-006 is Accepted Unverified Risk (DEC-041, bounded, low); AC-008 is out of x64 scope (DEC-006). QR-002/004 Proven; QR-003 is Accepted Unverified Risk (DEC-041, measured parts added up). QR-001 remains a measured Fail pending the founder's own DEC-040 — the one applicable item left, not an evidentiary gap. |
| Changed-boundary execution directness | 93% | SR-036/037's own changed path (pairing retry) and this merge's own changed path (the temporary/kept runtime-install split) both exercised live this round (RLY suite); every other changed boundary across the ticket already has live or unit-level direct proof above. |
| Cross-boundary integration realism and mock gap | 92% | Real engine, real guest, real QEMU/KVM, real pairing, real relay, real Docker leftover-sweep mechanics; the one mock remains the upstream LLM endpoint itself (keyless constraint, DEC-017, an authorized and documented boundary). |
| Environment, configuration, identity, and fixture fidelity | 93% | Real Linux x64 HDD host throughout; byte-for-byte base/engine equality reverified at every relaunch this round; node images freshly rebuilt from the exact final commit. |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | CEL-04…13 interruption races, RLY-06/07 restart/remove, the unit-level idle-stop/delete/sweep/lost-folder/cancelled-Remove/card-Cancel matrix (all newly cited or added this round), API-15 R2's failed download, the SKL 86/86 partial-failure matrix. |
| User-surface, browser, and desktop-shell confidence | 93% | API-15's full R1-R7 Pass (headless Chrome, DEC-016, en/zh-CN — the full isolated Electron app stays unproven, residual line below) plus this round's new card-level unit tests closing the AC-005/010/012 click-wiring gaps. |
| Durable regression coverage quality and relevance | 93% | Large, reviewed, maintained suite across unit/E2E layers; this round added/extended 4 durable tests for the real gaps DEC-039 named, all passing, typecheck clean at baseline. |

Overall (7 applicable categories, equal weight): **~93%** — held below the clean-Pass gate by QR-001 alone (AC-006
and QR-003 are now Accepted Unverified Risk, DEC-041, and are not gaps against the gate). No applicable category
below 90%.

### Result

Every Acceptance Criterion in scope is **Proven (x64)** except AC-008 (Not Proven, out of x64 scope, DEC-006,
unchanged standing gap, not newly found), AC-006 and QR-003 (**Accepted Unverified Risk, DEC-041** — the
Solution Designer's own bounded-risk acceptance, [handoff-evidence-sr041.md](handoff-evidence-sr041.md)), and
QR-001 (a measured **Fail**, unresolved pending the founder's own DEC-040). Per this skill's own gate ("a score
never overrides a missing or failing critical acceptance criterion... except a part the Solution Designer
accepted as unverified risk"), AC-006 and QR-003 no longer count against that gate now that DEC-041 has disposed
of them; QR-001 has not yet been given that disposition (DEC-040 is `Needs user`, still open), so **this round's
ticket-wide result is Fail, attributable solely to QR-001 as measured** — every other criterion in scope is
Proven, Accepted Unverified Risk, out of scope by design, or (AC-011's one real address-changing restart) tracked
as FU-27-12. This is not a new product defect found this round: it is the same QR-001 measurement API-REV-001
already recorded, now reconfirmed unaffected by the merge and carried forward honestly rather than silently
dropped now that every other criterion has closed.

**Accepted Unverified Risk (DEC-041, [handoff-evidence-sr041.md](handoff-evidence-sr041.md)):**
- AC-006: the real `realHost` probe's four negative outcomes on a real Linux host (`/dev/kvm` ENOENT/other-error,
  missing `TOOL_PATH` program, unreadable `qemu --version`) — low, bounded risk; everything built on these results
  is proven by the scripted matrix and CEL-01.
- QR-003: a timed, real-network (non-cached) end-to-end Install — decided by the measured parts added up
  (cached install + the current pins' download bytes stays within 300 s at ~36 Mbit/s or faster).

**Still unproven, ticket-wide (everything else, including the six standing items):**
- AC-008: Linux arm64 (deferred, DEC-006).
- QR-001: **Fail** as measured (34.3 s / 31.9 s vs. 30 s; DEC-040 pending the founder).
- FU-27-12 (Low): a kept computer's host whose address genuinely changes across a restart.
- Unproven on real Linux: writable folder under /mnt or /media.
- Unproven on real Linux: folder under /opt.
- Unproven on real Linux: folder under /tmp.
- Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
- Unproven on real Linux: packaged Linux desktop app (Electron).
- Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

**Test-code review.** This round's two test-code changes (`3666fa94c4`'s RLY-06 runtime-install sampling, `dc9a0fcbaf`'s
four card-level click-wiring tests) go through normal proportionate code review, per DEC-039's own closing
instruction ("hand on by your rules"), joining RLY-02/06/07's own changes (`d63fe6cdb8`/`d38c2fc624`/`21589b6642`)
already reviewed Pass under CRR-009.
