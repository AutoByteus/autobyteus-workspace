# API/E2E execution coverage report — autobyteus-808

> **API-REV-006: Pass, 95%** (reviewed, Large / High). See the final Acceptance-Criteria Proof and Latest Authoritative Result. Earlier case tables and evidence remain the source for unchanged checks.

## Round 1

- API-REV-001, first validation after CRR-002. Plan and upstream index: api-e2e-coverage-investigation.md. History: api-e2e-revision-record.md. Progress: api-e2e-test-progress.md. No prior result or merge.
- T = /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder
- EV = /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e
- Deviation: earlier case rows recovered from logs after runtime handover. Corrected stale tests and initial fixture errors. Preserved partial evidence after interruption; targeted continuation on same test state, not a second complete run. Added a narrow recovery diagnostic.

## Routing Classification

Large / High, Reviewed. Code Review on success (proportional review of the test code required); failure-origin review first on failure.

## Tested Builds And Environments

2026-12-12 Mac arm64, Node 22, pnpm 10. CWD /private/tmp/ab808w (W), a short clone of 92cd7ce4c1 = e49777df4c + documentation. S = W/autobyteus-server-ts; X = /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions at a0eb4a5. This round changes tests only. No app, real Docker Desktop or user node is a test target.

| Env | Steps | Identity and limits |
|---|---|---|
| A | Frozen install, pnpm build. EV/scripts/suites.sh invokes suite.sh with cases below, from W. Shared engine via S/tests/e2e/computers/helpers/test-engine-host.mjs (args in plan, EV/shared-engine-mounts.txt); node-image.sh and node-images-skl.sh, published beta.5 Linux image with this build's dists, save into scratch tar. | Test roots, endpoint in /private/tmp/ab808e; stand-in provider points at that real engine, bypasses install/stop. CMP/DSK live gates use test vault; skills c30007e. |
| B | W, EV/scripts/engine-suite.sh NAME tests/e2e/computers/FILE -- as specified below (no literal --). Built node, signed loopback catalog, X package, real Lima/VZ, guest Docker, hdiutil disk, recording host Docker shim. | env -i, scratch home, real test launch owner, AGY script drives actual tools. SKL older pins Docker 29.10.1 and Lima 2.3.0 then 29.10.2 / 2.3.1, two local releases skl1/2, no hosting-account credentials. |
| C | Web browser: W/autobyteus-web, fixture page and probe-owned node stub; plain image by digest from A and Docker wrapper explicitly pointing at A's socket. | Chrome + real computer stream, not Electron. |
| D | W, temporary vitest diagnostic (X scripted Lima/CLI + server manager harness). | Test data only. No real VM or host Docker. |

## Cases

Paths relative to EV; each live case directory contains run.log and individual JSON assertions (e.g. CEL/CEL-03.json). Test paths below are relative to S/tests/e2e except where noted. Reused IMP evidence and commands: T/implementation-handoff.md Checks Run, T/evidence/implementation. IR-002 changed only the covered subset (CRR-002 Residual Risks); no production changes since.

| ID | Boundary / AC | Steps | Env | Result | Evidence / look for | Notes |
|---|---|---|---|---|---|---|
| AE-R1 | computer lifecycle, rules, tools, owner API | reuse IMP-05/21/24 | IMP | Pass | 10,623 unit tests; affected 248 incl architecture guards | CR-1 targeted rerun |
| AE-R2 | package | reuse IMP-01 | IMP | Pass | 59 tests | same X |
| AE-R3 | web/Electron | reuse IMP-15/17/25/26/27/29 | IMP | Pass | 64 Electron, web typecheck 0 production/85 baseline, guards, 264 focused specs, rendered R1–10 + R6e | fixture, not packaged |
| AE-02 | integration | reuse IMP-08/09 | IMP | Pass with qualification | 599 passed, 72 skipped; watcher inconclusive then 14/14 alone | recorded FSEvents issue FU-500-06, outside change |
| PLC | plain lifecycle | computers/plain-computer-live.e2e.test.ts | A | Pass | PLC/run.log 4 passed | includes restart cleanup |
| MIG | sealed migration | computers/sandboxes-migration-live.e2e.test.ts | A | Pass | MIG/run.log 1 passed | two starts |
| RDC | released data | computers/remove-docker-desktop-computers-live.e2e.test.ts | A | Pass | RDC-r2/run.log 3 passed | RDC/run.log 01/03 stale old records path corrected; assert new list empty, old file kept |
| CFA | application ownership | applications/application-computers-live.e2e.test.ts | A | Pass | CFA-r2/run.log 11 passed | CFA/run.log 02/11 stale path, now read current list |
| CMP | UC-010 | computers/computer-live.e2e.test.ts | A | Pass | CMP/run.log 8 passed, CMP-01.json, CMP-03.json | name-only inputs, relay/delegation |
| DSK | desktop stream and lifecycle | computers/computer-desktop-live.e2e.test.ts | A | Pass | DSK/run.log 7 passed; DSK-02.json View/Control | includes live agent |
| PANEL | run panel | node tests/e2e/computers-panel-probe.mjs --image=autobyteus/chrome-vnc@sha256:665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247 --output-dir=EV/PANEL | C | Pass | PANEL/evidence.json 7 true; CP-02, CP-06 screenshots | cleanup container and page removed |
| CEL | engine lifecycle | FILE computer-engine-live.e2e.test.ts; NAME CEL; CEL-r2 with -t 'CEL-11\|CEL-10' (regex alternation, see header) | B | Pass | CEL/run.log 12/13; CEL-r2/run.log 2/2 selected, CEL-r2/CEL-11.json starting at 1048576 bytes, no records after Off | previously sampled after download, corrected timing, all 13 accounted for |
| SKL-01 | AC-002/008/009/016/017/018 | B, SKL-r3 shared suite below, add/refuse/limit | B | Pass | SKL-r3/SKL-01.json: refusals, accessRules, eleventh, missing | temp outside path, not /opt |
| SKL-02 | AC-018/027 | older Install, delete shared root | B | Pass | SKL-r3/SKL-02.json installed 1.0.0, Lima 2.3.0 | package TestExtensionCatalog version |
| SKL-03 | AC-001/003–005/010/018; CR-1 | two computers, mounts, writes, pull | B | Pass | SKL-r3/SKL-03.json progress, touch-after=1, ownedByMacUser true, liveMs 404 | remount exit 0 did not enable writes |
| SKL-04 | AC-011/015 | agent requests by name and path, new folders | B | Pass | SKL-r3/SKL-04.json steps, third.sharedFolders | includes symlink substitution |
| SKL-05 | AC-006/014 | add pending, last close, Restart now, access round trip | B | Pass | SKL-r3/SKL-05.json 4218 ms, backToRead touch=1 | QR-003 |
| SKL-06 | AC-019/020/024 | Research + temporary; close, stop, start | B | Pass | SKL-r3/SKL-06.json sameContainer, login and file | desktop user's home |
| SKL-07 | AC-020/025 | restart, write then SIGTERM, reopen | B | Pass | SKL-r3/SKL-07.json 3251 ms, no processes, same container, both files and login | built node, not packaged app |
| SKL-08 | AC-021 | edit, restart, start | B | Fail | SKL-r3/run.log Docker in the virtual machine did not answer | SKL-r4/SKL-08.json later shows successful rebuild and both mounts; see analysis |
| SKL-09 | AC-023 | list and run by name, destroy refused | B | Fail following 08 | SKL-r3/SKL-09.json COMPUTER_START_FAILED after 60665 ms | SKL-r4/SKL-09.json later shows kept-file, ready, COMPUTER_NOT_YOURS |
| SKL-10 | AC-026, CR-1 | Lab; code exchange; rebuild on release change; unavailable image | B | Pass | SKL-resume2/SKL-10.json 201 then 401; agentKept, sameNodeId, lab-data; COMPUTER_IMAGE_UNKNOWN, recordsAfterUnknown 0 | separate optional, invalid nodePeers diagnostic removed, not evidence; real exchange and authenticated agent query proved control |
| SKL-11 | AC-027 | Update with Research running | B | Pass | SKL-resume2/SKL-11.json inode 905097548 and birth unchanged, Lima 2.3.0 → 2.3.1, Docker 29.10.1 → 29.10.2, both files + login | login renewed before this update |
| SKL-12 | DS-011/016b | Delete Lab then Remove | B | Pass | SKL-resume2/SKL-12.json 204, 4 → 0 volumes, listed 0, workspace kept, hostDockerCalls [] | server only |
| SKL-R | DS-002, AC-004/006 | bash "$T/probes/api-e2e/skl-recovery.sh" "$X" from W | D | **Fail** | SKL-R/run.log: core running: false, provider Running, Reports missing from actual configuration | deterministic retry diagnosis below |
| DOC | AC-013 | read S/docs/modules/computers.md:137–166 | W | Pass | DOC-shared-folders.txt: Access, Adding, In the engine's machine, Waiting | behavior documented; delivery checks final sync |
| AE-03 | whole web/Electron | pnpm -C autobyteus-web test:nuxt and test:electron separately with --run --maxWorkers=2 | W | Next Round | — | wait for corrected package; focused checks reused above |
| AE-04 | whole server E2E | env -i PATH="$PATH" HOME=<resolved-temp> TMPDIR="$TMPDIR" pnpm test:e2e | W | Next Round | — | run on corrected behavior, not on rejected candidate |
| DSK-APP | CR-2/UC-022 | packaged app: create, open, Delete and engine Remove, verify Settings → Nodes | W | Next Round | — | no desktop build launched. Prepared probe drafts only; see plan |
| SKL-01 delta | AC-002 QR-001 | same FILE, NAME SKL-01-delta, -t 'SKL-01 ' --reporter=verbose | B (no VM install) | Pass | SKL-01-delta/SKL-01.json: 20 levels deep 5 ms, disk copy, literal .. refused | expanded coverage, 1 selected |
| AE-01 | server baseline | pnpm -C autobyteus-server-ts typecheck; node scripts/typecheck.mjs from S after SKL-01 delta | W | Pass | AE-01/final.log, delta.log: production 0, 869 in 283 matches baseline | not zero test errors |

### SKL runs and interpretation

B: FILE computer-engine-shared-kept-live.e2e.test.ts, NAME SKL, SKL-r2, SKL-r3 and SKL-r4, in sequence. One scenario; 02–12 depend on prior steps' files, VM, computers and test-site login. See NAME/run.log and NAME/SKL-NN.json. No single clean run is claimed.

- First two executions: 2/12 then 6/12. Test corrections: don't realpath the not-yet-created computers folder; wait for rebuilt node GraphQL separately from desktop readiness; use the actual VM disk instead of an assumed filename; expected access is "read, write"; write as desktop user, not docker exec's default root; supply a valid agent package to reach the unknown-image path. The earlier argument refusal was **not** an image refusal.
- r3: 01–07 passed. 08 refused after Restart now; 09 also failed and 10–12 cascaded. The long 600 s waits were test polling after a terminal error, not the Docker deadline. Added terminal failure capture and engine diagnostics. No change to product or success condition.
- r4 **Not Tested as a complete suite**: interrupted after JSON for 09, before image load finished. The 08 and 09 observations are supporting evidence only. No blind full rerun. Restarted this run's built node on its existing test VM. SKL-resume stopped in setup (stopped record by startup sweep, no restored login); SKL-resume2 explicitly waited for stopped and checked the start response, then renewed the test-site session. NAME SKL-resume2 FILE resume-skl.e2e.test.ts -t 'SKL-1[012] ' --reporter=verbose; SKL-r4/continuation2.diff documents temporary setup; the last three test bodies unchanged. 3/3 selected passed, 9 unselected. Do not replay the one-off diff against any other run.
- No assertion relies on the optional peers diagnostic (invalid GraphQL field in raw SKL-10 summary); dropped that call and corrected the test command comment. DSK-APP still needed; the server's control exchange doesn't prove Electron registry cleanup.

## Preliminary classification — Fail

**F-808-1, Local Fix recommended, implementation engineer; request failure-origin review.** UC-006/012/017, DS-002, REQ-003/006, AC-004 and AC-006. After a Docker startup timeout no computer runs; the next successful engine start must apply the then-current list. SKL-R reproduces the contrary with the actual manager, engine coordinator, SharedFolders, records and extension code and the extension suite's scripted binaries. It drives New, Restart now, Start while Docker cannot answer (real 60 s deadline), Add Reports after Research is stopped, then Start once Docker answers. No parallel users, race injection or load generation. Core reports stopped, provider still Running; Reports has waiting:null. On retry **three** requested and reported applied mounts but **two** in the generated Lima configuration, no Reports and no new VM boot. This proves a configuration mismatch, not a real guest file operation under that simulated outage.

- X/computer-engine/server/index.mjs:555–569 skips the configuration rewrite for Running. The first waitForDocker rejection leaves the just-booted machine running. S/src/computers/computer-engine.ts:62–82 has no connected endpoint and clears pending on rejection. computer-kept.ts:349–355 records stopped; computer-manager.ts:432–434 only stops an idle engine it considers running. The retry returns an endpoint and core records the **requested** hostFolders as applied even though the provider reused the old machine. Verify cleanup/reconciliation before a retry is accepted. Require this scenario as regression coverage with the correction.
- **Trigger evidence, not an attribution**: SKL-r3/run.log and SKL-r3/SKL-09.json show the real post-restart Docker connection failure and failed retries on older test pins (AC-021/023). No causal claim about Mac load or why Docker first failed. The observed repeated refusal is consistent with the retry branch; SKL-R isolates the actionable defect on current source. A later successful clean run does not explain the earlier refusal. Review both. The new start-failure diagnostics should be kept for any recurrence.

## Acceptance-Criteria Proof

All treated as critical in scope. IDs below are AC numbers. This round is not the final package gate.

| AC | Cases | Result / limits |
|---|---|---|
| 001 | SKL-03, CEL-03 | Proven Mac home/disk and temp outside home; /opt only user can check under DEC-040, Linux separate |
| 002 | SKL-01 delta, 04, AE-R1 | Proven Mac test identity, disk copy and alternate names, replacement link refused |
| 003 | SKL-03, CMP | Proven Mac per-computer binds |
| 004 | SKL-03, SKL-R | **Not Proven** through failed start and recovery; healthy mount isolation and access proven |
| 005 | SKL-03 | Proven Mac normal VM visibility |
| 006 | SKL-05, AE-R3 R2/R4, SKL-R | **Not Proven**: pending/restart pass normally, recovery mismatch |
| 007 | SKL-04, AE-R3 | Immediate use proven; Finder opening by hand reserved for final Mac gate per plan, not exercised here |
| 008 | SKL-01, AE-R3 | Missing and Remove proven; Open/Copy not directly proven; include in packaged journey |
| 009 | SKL-01, AE-R3 R2/R3 | Addition and refusal proven; /opt picker only user can check (root-owned, no host changes DEC-040) |
| 010 | SKL-03 | Proven Mac 404 ms |
| 011 | SKL-04 | Proven |
| 012 | separate Linux PTM | Not Proven on this Mac; DEC-040, not waived |
| 013 | DOC | Proven by inspection |
| 014 | SKL-05 | Proven on healthy start |
| 015 | SKL-04 | Proven |
| 016 | SKL-01 | Proven Mac temp/home/test disk; /opt deferred as 009 |
| 017 | SKL-01, T/evidence/mac-p1/walk-b.json | 11th refused. Exact 12 vs 2 timing (QR-002) not measured here; prior 4, 10, 14 and 18 are supporting evidence only. Include when rechecking VM. |
| 018 | SKL-01/02/03 | Proven creation, retention and recreation |
| 019 | SKL-06, PANEL, DSK, AE-R3 | List/Close/Stop and stream proven separately; full packaged interaction outstanding |
| 020 | SKL-06/07/11 | Proven on test node |
| 021 | SKL-08 | **Not Proven** reliably; failed start then healthy observation |
| 022 | AE-R1 computer-kept, DSK-05 | Proven with unit clock plus running limit live |
| 023 | SKL-09, AE-R1 | **Not Proven** reliably following 08; denial confirmed |
| 024 | SKL-06, AE-R1/R3 | Proven at route and store, not packaged |
| 025 | SKL-07 | Node quit proven; no Electron quit claim |
| 026 | SKL-10 | Proven two test image tags and release identities, data, agent and access retained |
| 027 | SKL-11/12, AE-R2/R3 R7 | Update and server removal proven; rendered confirmation; CR-2 Settings → Nodes not proven in packaged app |

## Validation Confidence Scorecard

Post-repository column reconstructed at handover: deterministic tests and SKL-R, excluding live machine, provider and browser evidence. Final includes live results. Mean of seven categories, nearest tenth.

| Category | Repository | Final | Evidence, gap and next step |
|---|---:|---:|---|
| Requirements and AC | 50% | 50% | SKL-R contradicts the required list; prove after correction |
| Changed-boundary directness | 90% | 95% | SKL, CEL, A and actual package code; packaged shell remains |
| Integration realism | 75% | 90% | real API/VM/relay, but outage isolated with scripted binaries; confirm recovery on VM |
| Environment/identity | 90% | 95% | test-owned Mac VM, signed packages and two images; final package separate |
| Failure/lifecycle/recovery | 50% | 50% | CEL cancellation passes, retry failure unresolved |
| User surface | 75% | 75% | IMP-29, PANEL; test deletion and removal in packaged app |
| Durable regressions | 90% | 90% | seven test paths, incomplete clean SKL sequence; add retry regression at fix |

Overall 74.3% → **77.9%**. Critical proof complete: no. Three categories below 90%; 95% target not met.

## Broader Validation Decision / Desktop Application Validation

Required: live APIs, lifecycle, browser and isolated desktop. A/B/C ran; SKL-R then isolated retry after a real failure. Stop this round here for failure-origin review: the changed list contract is contradicted; do not spend another desktop build and whole suites on this candidate. No interaction with the running AutoByteus. DSK-APP remains necessary on the corrected candidate: real embedded node, open computer's node window, Settings → Nodes before/after Delete and Remove, native folder actions, plus whole suites AE-03/04 and mobile applicability check. Reuse earlier checks by impact. Do not claim a browser or mocked store proves Electron.

## Persisted-Data Transition / Compatibility

Discard or Rebuild per implementation handoff: new records list only; RDC-r2 shows released records remain but the current list is empty; IMP-01 covers stamp without image as not set up. No runtime fallback, dual read/write or legacy-only coverage found. No new migration required.

## Durable Coverage Changed

Paths under S/tests/e2e. No removals. Failure-origin review now, proportional test review on successful reroute.

| Path | Change | Cases |
|---|---|---|
| computers/computer-engine-shared-kept-live.e2e.test.ts | Added | SKL-01–12 |
| computers/helpers/engine-test-node.ts | Added (extracted from CEL) | CEL, SKL |
| computers/computer-engine-live.e2e.test.ts | Updated | CEL incl 02,03,11 |
| computers/helpers/test-engine-host.mjs | Updated | A shared mounts |
| computers/computer-live.e2e.test.ts | Updated | CMP-01 |
| applications/application-computers-live.e2e.test.ts | Updated | CFA-02/11 |
| computers/remove-docker-desktop-computers-live.e2e.test.ts | Updated | RDC-01/03 |

## Dependencies Mocked Or Emulated / Temporary Methods And Cleanup

- A: stand-in provider only; B: newly signed test catalog, recording host Docker, scripted tool caller and loopback login site. C: stub lists and websocket bridge, real Chromium. D: scripted binaries and container/readiness doubles; actual startup deadline, state transitions and generated configuration, **not** guest behavior.
- All owned. Shared engine terminated and deleted (setup.log); CEL and SKL machine and test disk gone (cleanup JSON, including SKL-resume2/SKL-cleanup.json). Interrupted machine reclaimed by the same run and removed via product, scratch fixtures moved to Trash by exact path. No lingering owned VM, test server or background check. Panel receipt confirms container and fixture removed. Temporary diagnostic TS file and its home removed. Scratch clone, image archive, downloaded pins and scratch homes removed from active paths at handoff. No installation on host, merge, tagging or publication.
- Evidence: run logs normalized for ANSI, whitespace and headers; per-case JSON as recorded. Node output noise and Nuxt dev log excluded. Case ID directories group raw JSON, logs and images; binary and raw data context in Cases. DSK/excerpt.log highlights DSK/run.log. DSK-APP scripts are unexecuted drafts. SKL-R probe stays in T/probes/api-e2e. T/evidence/implementation retains the reused checks.

## Historical result — API-REV-001

**Fail**, F-808-1. Local Fix recommended (implementation engineer) subject to focused failure-origin review by code reviewer. AC-004/006 recovery mismatch, AC-021/023 inconsistent startup; open proof listed above. DEC-040 requested and decided 2026-12-12, no pending environment decision. /opt and final Mac gate need founder, Linux proof external, no waiver. Do not deliver.

## API-REV-002 — after CRR-004, supersedes round 1

6f0944bacb, X d2bf61e. See investigation delta. Same Mac arm64, Node 22.23.1, pnpm 10.28.2, short clone W. Round 2 evidence relative to EV/round2. Rechecked prior unresolved failure first. Reviewed product = IR-003 superrepo 49e54cf513 + extensions d2bf61e. New test-only delta SharedFolderRow.spec.ts. No change to product or package by API/E2E. Additional authority on the share-any-folder branch 273a6499b8..fd8519f495 (ticket docs only): SR-022 DEC-041, SR-023 clarified wording. No Linux waiver or new product behavior.

- B: fresh test VM. After the image prep machine had been deleted, ran the unchanged SKL file from 30493eb648, in sequence, via `node T/probes/api-e2e/skl-observe.mjs` in W (SKL.log header lists all gates; pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts --no-watch --reporter=verbose). Boot observer watches this test's ha.pid; at 45 s on the same boot, saves agent logs and asks for the guest Docker journal. No product injection or forced service interruption. The interrupted wait in the chat did not stop the job. No fixture reuse from API-REV-001.
- E: direct package actions in T/probes/api-e2e/qr-002.mjs against X with the current verified pins, scratch /private/tmp/ab808t, same VM for timed comparison, guest boot IDs, findmnt and real read/write. Only the four or twelve chosen test paths visible for those checks. AE-Linux inside that guest's Docker with this build's image, no network or binds to the container.
- Web: clean HOME in the same validation scratch, vitest --run --maxWorkers=2. No installed desktop, signing identities, user's nodes or host Docker used. Same scope as round 1. No providers required. One heavy run at a time.

### Cases — round 2

| ID | Boundary / AC | Steps | Env | Result | Evidence / look for | Notes |
|---|---|---|---|---|---|---|
| AE-R4 | CR-6 | reuse IMP-30/31/32 | IR-003 | Pass | T/evidence/implementation: 60 package, 718 server, typecheck | scripted module checks, see SKL-R |
| SKL setup | build | pnpm install --frozen-lockfile then pnpm -C autobyteus-server-ts build | W | Pass | SKL-install.log, SKL-build.log: sanitized bootstrap | isolated checkout |
| SKL setup | SHA | T/probes/p2/fetch.sh /private/tmp/ab808d | A | Pass | SKL-pins.log: current four OK, four older hashes match API-REV-001 | same pins |
| SKL-R | S-7 / DS-002 AC-004/006 | bash "$T/probes/api-e2e/skl-recovery.sh" "$X" | D at 6f0944bacb + d2bf61e | **Pass** | SKL-R.log 98–138: provider Stopped after timeout; Reports waiting null; three requested, applied and in VM config; 1 passed | resolves F-808-1 on the identical diagnostic; not attribution of r3 outage |
| AC-012 | Linux, final C-2 | Linux PTM run | n/a | moved to the Linux build’s gate (DEC-041) | 1232126e22, SR-022; Linux team confirmed receipt, a8b8228169 | no claim of Linux engine validation |
| SKL-images | test node releases | node T/probes/api-e2e/skl-images.mjs X EV; EV/scripts/node-image.sh, node-images-skl.sh | A, engine mounted one test fixture only | Pass | SKL-images.log: 98d37db29eb6, 1.5.16-skl1 and skl2, removed VM | current server dist, same base release |
| SKL-01/02 | AC-002/008/009/016/017/018/027 | sequential live SKL in W using skl-observe.mjs (read-only host-agent monitor, test command below) | B | Pass | SKL.log: 742 and 150653 ms; SKL/SKL-01.json and SKL-02.json | verified older install; no manual host installation |
| SKL-03 | AC-001/003–005/010/018 | two computers with separate access | B | Pass | SKL/SKL-03.json: progress, exactly five mounts for three added entries, touch-after=1; ownedByMacUser, liveMs 195 | exact two-added case in QR-002 |
| SKL-04 | AC-011/015 | agent uses names and paths | B | Pass | SKL/SKL-04.json: third, steps | no restart required for newly created nested folder |
| SKL-05 | AC-006/014 QR-003 | pending → close/restart → access round trip | B | Pass | SKL/SKL-05.json: engineStoppedMs 4244, backToRead touch=1 | same live node |
| SKL-06 | AC-019/020/024 | kept and temporary list, Close, Stop, Start | B | Pass | SKL/SKL-06.json: sameContainer true, loggedIn true, kept-file; 15732 ms | running through Docker |
| SKL-07 | AC-020/025 | Restart now, quit, reopen | B | Pass | SKL/SKL-07.json: sameContainer, just-written and retained login | built node |
| SKL-08 | AC-021 | edit Research, restart, rebuild | B | **Pass** | SKL/SKL-08.json: rebuilt true, systemMarker gone, appliedFolders alpha + inputs, login/files and w=0 | 17436 ms; failed in r3; no timeout on this run |
| SKL-09 | AC-023 | agent starts Research, command and destroy refusal | B | **Pass** | SKL/SKL-09.json: kept-file, ready, COMPUTER_NOT_YOURS | 18802 ms, r3 failed after 08; trigger outage did not recur |
| SKL-10 | AC-026, CR-1 | two test releases, exchange and unknown tag | B | Pass | SKL/SKL-10.json: exchange status, same identity, persistent data, COMPUTER_IMAGE_UNKNOWN | 103054 ms, uninterrupted case |
| SKL-11 | AC-027 | Update 1.0.0 → 1.0.1 with Research running | B | **Fail** | SKL/SKL-11.json: update failed at SSH after 180000 ms; see F-808-2 | no guest Docker upgrade, disk and login kept |
| SKL-12 | Delete, Remove | delete Lab and remove package after failed update | B | Pass | SKL/SKL-12.json: 204, 4 → 0 volumes, listed 0, workspace kept, hostDockerCalls empty; SKL/SKL-cleanup.json | no desktop claim |
| AE-03-row | AC-007/008 | pnpm -C autobyteus-web exec nuxt prepare; test:nuxt components/settings/sharedFolders/__tests__/SharedFolderRow.spec.ts --run --maxWorkers=2 | W, clean HOME | Pass | AE-03-prep.log, AE-03-row.log: two passed | real mounted menu/row/Pinia, fakes for Electron openFolder and clipboard, no changes to host clipboard/Finder |
| QR-002 | QR-002, AC-017 | node T/probes/api-e2e/qr-002.mjs X /private/tmp/ab808d | E | Pass | QR-002.log: 8301 ms for 2, 8634 ms for 12, 333 ms additional | same machine stopped before each start, limit 5000 ms additional |
| QR-002 Running | DS-002 C-2 CR-6 | repeat 12, then 4 without stopping first | E | Pass | QR-002.log: boot ID a7abe058 unchanged (83 ms), then 9a300fb0 for 4 after automatic restart, 8 removed | real guest, not a second timeout |
| QR-002 four | SR-023 AC-004/005 | check findmnt, ls and writes, including as root after remount | E | Pass | QR-002.log: only Added-2 ro, Added-3 rw, AutoByteus-Shared rw and computers rw; only those last two under test home and node data; touch refused even after remount | exact new wording |
| AE-Linux | DEC-041, REQ-002/004, vmPathOf | as QR-002 then Linux node image, node --input-type=module < T/probes/api-e2e/linux-rules.mjs | E | Pass | QR-002.log: eight system roots, descendants, nine protected names, aliases, data and both mount prefixes for /home and /tmp; IMP-30 test 13 and IMP-31 | not AC-012 |
| SKL-11-card | AC-027 negative path | bash T/probes/api-e2e/skl-11-card.sh X EV/round2 | W, Nuxt, actual SKL-11 error, 1.0.0 card, 1.0.1 available | **Fail** on inspection | SKL-11-card.log Card, Buttons and Message: only SSH timeout, no steps | capture test 1 passed = message reproduced, not acceptance |
| AE-03-typecheck | web renderer delta | pnpm -C autobyteus-web typecheck | W | Pass | AE-03-typecheck.log: production 0, 85 in 35 matches baseline | not zero test errors |
| AE-01-server | combined tree | pnpm -C autobyteus-server-ts typecheck | W | Pass | AE-01-server.log: production 0, 869 in 283 matches baseline | not zero test errors |
| AE-03 | whole frontend | test:nuxt and test:electron separately --run --maxWorkers=2 | W | Next Round | focused spec and baseline only this round | wait for corrected failure response |
| AE-04 | whole server E2E | test:integration:prepare then isolated pnpm test:e2e | W | Next Round | no whole result claimed | wait for correction |
| AE-05 | shared renderer mobile gate | pnpm -C autobyteus-web build:mobile-web; test:e2e:mobile-shell --output-dir=<fresh> | W | Next Round | mobile view imports desktopStreamClient and shared strings | wait for correction |
| DSK-APP | CR-2/UC-022 | isolated worktree package, real Open, Settings → Nodes before/after Delete and Remove | W | Next Round | DSK-APP drafts not run | wait for corrected candidate |
| CEL impact | engine cancellation and updates | affected lifecycle cases by impact | B | Next Round | API-REV-001 unaffected paths stand; SKL and QR-002 directly address CR-6 | avoid full broad repeat |

### Preliminary classification — F-808-2

**Fail — request focused failure-origin review** (UC-017, DS-015, REQ-020/026, AC-027). Distinct from F-808-1, resolved. One real Update (SKL-11, 11/12 passed in SKL.log) from older test pins to current pins, with a running kept computer. Expected the new package, Lima, client **and engine**, on the same VM, retaining login and files. Observed the following:

1. At 18:03 CET, the signed test catalog offered 1.0.1. The extension log records the running machine's stop and Update in SKL-11-engine.log (UTC). No guest manipulation by the test. The update branch in X/computer-engine/server/index.mjs:466–488 places the host binaries before it boots the VM for the guest Docker swap.
2. **SKL-11-HA.log** from this boot: at 18:03:18 the guest SSH port came up, then Lima's agent started the 127.0.0.1:53914 vsock forwarder and stopped it immediately with `accept: bad file descriptor`. The client was waiting on step 1/5, SSH. This error preceded the observer's journal request by over 35 seconds. At 18:05 the test VM listed Running with that port, but the same agent PID had no such listener. Guest `journalctl -b -u docker` via the test VM's limactl shell returned connection refused (SKL-11-VM.log). No current-boot Docker journal obtained, not evidence that Docker itself failed. This was the **180 s VM boot** limit, not the 60 s Docker timeout in r3. There is no evidence tying those two initial failures to one cause or to machine load.
3. At 18:06:12 the update reported failure. SKL/SKL-11.json: installed 1.0.0, ready true, status includes the raw timeout. Lima 2.3.0 → 2.3.1, Docker client 29.10.1 → 29.10.2 but **server stayed 29.10.1**. The unchanged stamp, old package and data retention are consistent with the designed failed-update path, not proof of a successful upgrade or rollback of the binaries. The same disk (inode 906869477 and same birth time) restarted with both files and login intact. SKL-12 removed it through the product. No second update was requested in this run. An earlier live upgrade passed (API-REV-001, SKL-resume2); scripted failure/retry coverage in X/tests/computer-engine.test.mjs:277 passed in IMP-30. Neither replaces this result.

4. **Actionable mismatch independent of what caused the initial boot failure**: AC-027's negative clause and shared-folders-flow.md:104 require the card to show steps when it cannot complete a step automatically. The design review within design-spec.md:906 explicitly says an Update failing midway gives steps. The test-catalog Update reached exactly this path. The message returned in SKL-11.json is only a technical timeout. S/src/extensions/services/extension-manager.ts:455 prefixes the error; X/computer-engine/server/index.mjs:476–477 throws the Lima stderr. The installed card renders the message as-is (autobyteus-web/components/settings/extensions/ExtensionCard.vue:72–82, 208–210). SKL-11-card.log shows this with the actual error and availability replayed on the real component: Update buttons, Show settings, View log, Remove, no recovery steps. The optional settings page is stubbed in this renderer probe; X/computer-engine/ui/index.html is explanatory, not an update-recovery guide. The diagnostic asserts the actual error is rendered; **it does not assert that text is acceptable**.
5. Preliminary classification: **Local Fix, implementation engineer** for missing steps. Request independent review of the boot failure as well: immediate failure observed in pinned Lima's forwarder, deeper origin **Unclear**; no assumption that the new core path caused it. Review recovery at the package boundary and safe guidance for a failed update, not an automatic deletion/reinstall or a blind deadline increase. No recommendation to weaken the SKL-11 success assertions. Confirm that retry actually finishes the upgrade and preserves the same disk, files and login. Keep the two findings separate from CR-6. X/server part already at SR-019 limit per CRR-004.

### Acceptance-Criteria Proof — round 2 (authoritative delta to the table above)

- AC-001–006, 009–011, 014–018: prior stand-in, rendered, migration and unit results still apply where untouched (investigation delta); SKL-01–05 passed on updated real package. AC-004/005 and corrected wording proven on Mac by QR-002 four, and isolation on real containers in SKL-03. AC-004/006 recovery proven for the original failure by SKL-R after actual 60 s deadline with scripted service, plus real Running/same and Running/changed package actions (different guest boot ID, exact shares); no forced timeout claim on the real VM. AC-017 exact count and timing now proven on Mac. AC-001/009/016 user /opt and final package gate unchanged per DEC-040.
- AC-007/008 Open and Copy now proven through platform calls in AE-03-row, real nested folders SKL-04, removal and missing behavior SKL-01. No writing the user's clipboard nor opening Finder. Native Finder itself reserved for by-hand Mac gate. AC-012 **moved to the Linux build's gate (DEC-041)**, AE-Linux and IMP-30/31 apply to 808. AC-013 retained documentation proof plus updated server docs for failure cleanup.
- AC-019/020/024/025: SKL-06/07/11 plus PANEL/DSK and reviewed state tests as before. Not claiming packaged Electron. AC-021/023 now proven on this candidate by SKL-08/09 with real restart and agent execution. R-6 first Docker timeout remains unattributed and did not recur here. AC-022 clock and DSK-05 unchanged. AC-026 proven SKL-10 (201 then 401, sameNodeId, agentKept, data, unknown tag refused with no new records).
- AC-027 **Not Proven**, SKL-11 and card failure above; same disk and files, lab deletion and package Remove proven; desktop named confirmation and CR-2 Settings → Nodes still required on the corrected candidate.

### Validation Confidence Scorecard — API-REV-002

Repository column uses only the deterministic evidence through the focused recovery diagnostic; final column includes the new live and rendered results. Seven-category arithmetic mean; do not score AC-012 as a gap here.

| Category | Repository | Final | Evidence, gap and next step |
|---|---:|---:|---|
| Requirements and AC | 75% | 50% | F-808-1 resolved, F-808-2 contradicts AC-027; recheck negative and positive update paths |
| Changed-boundary directness | 90% | 95% | real VZ package, generated YAML, stopped and running actions, real Upgrade and rendered card; packaged shell scored below |
| Integration realism | 75% | 90% | guest, images, user login, signed test catalog, controlled service outage and card replay; package journey still needed |
| Environment/identity | 90% | 95% | Apple silicon, fresh VM, test disk, actual pins and local release identities |
| Failure/lifecycle/recovery | 90% | 50% | stopped provider, current list and successful edit/restart now shown, but Update failed without steps |
| User surface | 75% | 75% | new menu actions and error rendering, no packaged node-list proof yet |
| Durable regressions | 95% | 95% | seven prior paths, renderer spec and implementation regressions; add failed-update guidance assertion with correction |

Overall **84.3% → 78.6%**. Two critical checks failed under one criterion. Overall and individual gates not met.

### Broader Validation Decision, rerun and cleanup

Required. A live VM exposed both a successful fix and an Update failure not established by unit tests. No broad rerun to mask it. Stop before long suites on the failed candidate and route now. Next round start with SKL-11-card and SKL-11 (use the sequential SKL file or a focused supported setup that reaches it with login/data). Obtain a real successful upgrade, also verify safe failure instructions and retry. Then finish whole gates, isolated package closeout, and any affected lifecycle cases by impact. Browser or mocked registry checks are not a desktop substitute. No changes to persisted transition or compatibility decision.


Durable paths: all seven from API-REV-001 unchanged, plus `autobyteus-web/components/settings/sharedFolders/__tests__/SharedFolderRow.spec.ts` (added, AE-03-row). No removals. Reviewed route, proportional review of cumulative tests when validation passes. Temporary probes live under T/probes/api-e2e. The added DSK-APP driver checks are still drafts, not proof.

Cleanup: own image VM stopped/deleted by helper, SKL VM through Remove, QR VM through package stop and exact Lima delete (respective log tails), disposable Linux container --rm; SKL/SKL-cleanup.json no processes or volume left. No test-owned background work. Temporary card spec unlinked by trap. Exact short-clone, owned homes, image archive, boot logs, downloads and empty engine fixture roots moved out of active paths to Trash after evidence capture. Evidence logs normalized for ANSI and trailing whitespace, selected host-agent lines only, no raw server output. No host install or changes to the running application.

## Historical result — API-REV-002

**API-REV-002: Fail (F-808-2), 78.6%, Large / High, reviewed.** Request focused failure-origin review by code reviewer. F-808-1 resolved. No delivery. DEC-041 received, no evidence decision pending. Broad checks above still required.

## API-REV-003 — CRR-007, after IR-005

W=/private/tmp/ab808w (97c70c5a71), X=7990933, Z=/private/tmp/ab808z fresh desktop clone of same tree; D=/private/tmp/ab808t, F=/private/tmp/ab808d, J=T/probes/api-e2e. Mac arm64. Test-only catalog, HOME and VM; see plan. Logs relative to EV/round3. Reuse earlier cases by impact, not the failed Update. CR-8 and CR-9 open Low. Not a release run.

### Cases — round 3

| ID | Coverage | Command / action | Env | Result | Evidence | Limits |
|---|---|---|---|---|---|---|
| IMP-40…46 | Reused, SR-025 | see IR-005 Checks Run and command headers in T/evidence/implementation/IMP-40…46 | reviewed sources unchanged in union | Pass | 40 package 63, 42 server 1068, 45 web 136, 41/43 production 0 at test baseline, 44 exit 0, 46 run.log R11z + R11a/b images | scripted Lima and injected rename errors; rendered fixture; cheap gates repeated on union |
| SKL-clone | setup | git clone -q --no-local --depth=1 --single-branch --no-tags -b codex/autobyteus-808-api-e2e A W | A=T/../../.. | Pass | SKL-clone.log exit 0 | separate fresh desktop clone planned |
| SKL-pins | old/current archives | env -i HOME=D PATH=<PATH> bash T/probes/p2/fetch.sh F | W | Pass | SKL-pins.log 4 OK, 4 GOT; diff of eight lines vs round2 empty | test downloads only |
| SKL-install | bootstrap | pnpm install --frozen-lockfile | W | Pass | SKL-install.log exit 0 | clone only |
| SKL-build | bootstrap | pnpm -C autobyteus-server-ts build | W | Not Tested | SKL-build.log ends at build:full | platform update interrupted; no VM yet |
| SKL-build-resume | bootstrap | pnpm -C autobyteus-server-ts build | W | Pass | SKL-build-resume.log, exit 0 | isolated server |
| SKL-11 | AC-027: boot refusal, retry, volume | bash J/skl-11-recovery.sh (log header: live gate, X, F, D/SKL) | W/B, test-only old/current signed catalog, desktop pull, kept Research; deny access to the stopped test disk only during first Update, then restore its mode | Pass | SKL-11.log 1 passed; SKL/SKL-11-{failed,interrupted,refusal,retried}.json: VZ disk open denied, ready false, all three replacing, no boot on Start, exact not-set-up note, retry clears failure; SKL/SKL-11.json same inode 907804447, birth time, image, home volume, login and 2 files, Lima 2.3.0→2.3.1, Docker client/server 29.10.1→29.10.2. Current pin digests verified | real deterministic boot failure, not a recurrence/explanation of prior SSH timeout |
| SKL-11 download + Remove | AC-027, C-J | same case after successful retry: next test catalog release 1.0.2 with older pins, withhold one local download then restore | W/B | Pass | SKL/SKL-11-{download,still-works,remove}.json, SKL-cleanup.json: download refused before marker, ready, unchanged current version starts with login and files, Remove clears error and records, no machine, extension or host Docker calls | no global changes |
| SKL-11-card | AC-027 UXJ-008 C-J | pnpm -C autobyteus-web exec nuxt prepare, bash J/skl-11-recovery-card.sh EV/round3/SKL | W Nuxt, ExtensionsManager and actual card, SKL-11-failed and -retried GraphQL results | Pass | AE-03-prep.log; SKL-11-card.log Failure message, Steps, Retry: notice gone. Exact title, alert role, three revised steps and subsequent absence asserted. | renderer on live payloads; not a packaged click |
| AE-03-codegen | union generated GraphQL vs built schema | env -i HOME=/private/tmp/ab808t/web PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web codegen:check | W | Pass | AE-03-codegen.log exit 0 | see header |
| AE-01-server | server typecheck gate | pnpm -C autobyteus-server-ts typecheck | W | Pass | AE-01-server.log exit 0 | see header |
| AE-03-typecheck | web typecheck gate | env -i HOME=/private/tmp/ab808t/web PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web typecheck | W | Pass | AE-03-typecheck.log exit 0 | see header |
| AE-03-electron | Electron suite | env -i HOME=/private/tmp/ab808t/web PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web test:electron --run --maxWorkers=2 | W | Pass | AE-03-electron.log exit 0 | see header |
| AE-03-nuxt | Nuxt suite | env -i HOME=/private/tmp/ab808t/web PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web test:nuxt --run --maxWorkers=2 | W | Pass | AE-03-nuxt.log exit 0 | see header |
| AE-04-prep | integration prerequisites before server E2E | pnpm -C autobyteus-server-ts test:integration:prepare | W | Pass | AE-04-prep.log exit 0 | see header |
| AE-03 | whole suites summary | above | W | Pass | AE-03-{nuxt,electron}-excerpt.log: 7065 Nuxt (893 files), 584 Electron (69); SKL-11-card separate | 3 skipped: private network opt-in, two packaged file checks absent in W (target on Z). Typechecks production 0, server 869/283 and web 85/35 test baseline, not zero test errors |
| AE-04 | whole server E2E | env -i PATH=<PATH> HOME=/private/tmp/ab808t/e2e TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm test:e2e | W | Pass | AE-04.log exit 0 | see header |
| AE-04 | built server + signed catalog | integration:prepare then root test:e2e (above) | W clean HOME; no opt-in flags | Pass | AE-04-excerpt.log: extension-signed-catalog 7 passed; 155 files passed, 705 tests passed; 199 files skipped, 989 tests skipped | not claiming skipped live cases. AE-04 and AE-03-nuxt long logs retain every file result plus summaries, not test stdout/stderr with disposable identities. |
| AE-05-build | phone bundle | env -i HOME=/private/tmp/ab808t/msp-home PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web build:mobile-web | W | Pass | AE-05-build.log exit 0 | see header |
| AE-05 | entire phone gate | pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=D/AE-05 | W mobile bundle, headless Chrome, clean home | Fail (diagnose) | AE-05.log, AE-05-summary.json: 148/149; MSP-83-5 continue-first: second click timed out after button detached; no unknown browser errors; cleanup complete | unlike an engine failure; inspect fixture under TESTING rule 9 |
| AE-05-timing | fixture diagnosis only | --cases=MSP-83-5 with temporary AE-05-timing.patch; same runner | W | Pass (reproduction only) | AE-05-timing.log: one Continue, B open true → false in 176 ms with submitCount 0 | reproduces why second click could not dispatch, not acceptance proof |
| AE-05-83-5 | baseline fix 5e9b989630 | --cases=MSP-83-5 same runner | W with that one test edit before commit | Pass | AE-05-83-5.log and AE-05-83-5.json: both orders, one turn and neither card retains actions; no unknown browser errors | whole probe 148 passes + this focused rerun per TESTING.md. Not a second whole pass |
| AE-05-83-5 note | 83 only | compared action order vs prior API-30-msp83-final.json | observation | outside scope | FU-808-06 in follow-ups.md | no claim both losing notices persisted; same earlier observation |
| CEL | impacted lifecycle | live gate X/F, vitest run tests/e2e/computers/computer-engine-live.e2e.test.ts -t "CEL-(0[23789]&#124;1[23]) " --no-watch --reporter=verbose | W/B | Pass | CEL.log 7 passed; CEL/CEL-{09,02,03,07,12,13,08}.json and CEL-cleanup.json: interrupted installs swept, same pin Update concurrent with stop and start, removal, no leftover processes or disk | 6 outside filter reused by impact |

### Post-repository confidence and broader-validation decision

Seven equally weighted scores after signed catalog, VM and phone probes, before packaged interaction. Requirements/AC 90 (engine update now proven; shell confirmation outstanding); directness 92 (real package and routes, but renderer replay); integration 90 (test catalog/Chrome/guest; missing registry and secondary window); environment 95 (real Apple silicon Linux guest, isolated data, production renderer and controlled pins); failure/lifecycle 95 (both sides of marker, stop and start cancellation, injected publish failures); user surface 75 (still no actual desktop CR-2); durable coverage 95 (unchanged earlier cases plus IMP-40/42/45, phone fixture race resolved). **90.3%** (632/7). AC-012 belongs to the Linux build (DEC-041). Exclude only the separate final owner checks noted in DEC-040 and prior AC proof.

**Required**: primary remaining uncertainty is shell-specific (CR-2, AC-019/027, DEC-031). A browser fixture cannot prove the desktop registry, the second node window or removal. Use a fresh unsigned Mac ARM64 job in Z per TESTING.md (generated GraphQL changed), workflow checks, two skipped packaged-file tests, and an isolated-app launch from that build. Test HOME D/isolated-home, custom data root /private/tmp/ab808i, test signed loopback catalog J/dsk-app-catalog.mjs, F, throwaway node image made by J/skl-images.mjs and loaded only through the guest socket. Driver J/dsk-app-driver.mjs checks the reported executable, port and data root; compare visible rows and registry, not just responses. Stop only that instance. No release, host app, host Docker, credentials, signing or global installs. Separate runner-only proofs (other OS/arch, signing and notarization) not tested locally.

### Cases — fresh build and packaged desktop

| ID | Coverage | Command / action | Env | Result | Evidence | Limits |
|---|---|---|---|---|---|---|
| DSK-clone | fresh release job clone | git clone -q --no-local --depth=1 --single-branch --no-tags -b codex/autobyteus-808-api-e2e /private/tmp/ab808w /private/tmp/ab808z | W | Pass | DSK-clone.log exit 0 | see header |
| DSK-install | frozen dependency install | pnpm install --frozen-lockfile | Z | Pass | DSK-install.log exit 0 | see header |
| DSK-APP-build | fresh macOS arm64 | TESTING.md command (P) | Z | Setup failure | DSK-APP-build.log, ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY | HOME switched pnpm stores in prepare-server; repeat on new clone with same store |
| DSK-clone-r2 | fresh release job clone | git clone -q --no-local --depth=1 --single-branch --no-tags -b codex/autobyteus-808-api-e2e /private/tmp/ab808w /private/tmp/ab808z | W | Pass | DSK-clone-r2.log exit 0 | see header |
| DSK-install-r2 | frozen dependency install | pnpm install --frozen-lockfile | Z | Pass | DSK-install-r2.log exit 0 | see header |
| DSK-APP-build-r2 | macOS arm64 build on fresh tree | env -i npm_config_store_dir=/Users/normy/Library/pnpm/store PATH=<PATH> HOME=/private/tmp/ab808t/pkg-home TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false pnpm -C autobyteus-web build:electron:mac -- --arm64 | Z | Pass | DSK-APP-build-r2.log exit 0 | no keys, signing, notarization or release; other platforms runner-only |
| DSK-verify | Prisma ARM64 files + packaged PTY spawn | env -i HOME=/private/tmp/ab808t/pkg-home PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ bash /private/tmp/ab808t/DSK-verify.sh | Z | Pass | DSK-verify.log exit 0 | see header |
| DSK-packaged-tests | packaged marker and license checks skipped in W | env -i HOME=/private/tmp/ab808t/pkg-home PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web test:nuxt tests/integration/product-license-packaging.integration.test.ts tests/integration/isolated-launch-marker.integration.test.ts --run --maxWorkers=2 | Z | Pass | DSK-packaged-tests.log exit 0 | see header |
| SKL-images | guest test images | env -i PATH=<PATH> HOME=/private/tmp/ab808t/image-home TMPDIR=/private/tmp/ab808t AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=/private/tmp/ab808d node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/skl-images.mjs /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e | W | Pass | SKL-images.log exit 0 | see header |
| DSK-APP-catalog | signed test package | node J/dsk-app-catalog.mjs --extensions-repo=X --state-dir=D/desktop-catalog | W | Pass | DSK-APP/catalog.json: f873509f… | ephemeral Ed25519; port 59432 |
| DSK-APP-start | isolated packaged desktop | pnpm --silent isolated-app start --from-worktree --data-root /private/tmp/ab808i | Z | Pass | DSK-APP/start.json: Z executable, unique data and control port | CLI result wrapper extracted after start, no relaunch. Temporary HOME D/isolated-home; L/server-data developer overrides only |
| DSK-APP-install | UI Install | driver install | Z | probe error after success | DSK-APP/DSK-APP-install.json: On, Stopped in 183024 ms; timed out waiting for computers-new | settings initially collapsed; continue with Show settings, no reinstall |
| DSK-APP-panels | isolated desktop panels | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs panels --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-panels.log exit 0 | see header |
| DSK-APP-create-plain | isolated desktop create-plain | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs create --name=Research --kind=plain --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-create-plain.log exit 0 | see header |
| DSK-APP-open-screen | isolated desktop open-screen | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs screen --name=Research --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-open-screen.log exit 0 | see header |
| DSK-APP-load | test guest only | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t DOCKER_CONFIG=/private/tmp/ab808i/server-data/extensions/computer-engine/data/docker-config DOCKER_HOST=unix:///private/tmp/ab808i/server-data/vm/c8ce75/c/sock/docker.sock /private/tmp/ab808i/server-data/extensions/computer-engine/data/docker/docker load --input /private/tmp/ab808t/node-images.tar | Z | Pass | DSK-APP-load.log exit 0 | see header |
| DSK-APP-create-Lab | isolated desktop create-Lab | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs create --name=Lab --kind=autobyteus --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-create-Lab.log exit 0 | see header |
| DSK-APP-nodes-before-delete | isolated desktop nodes-before-delete | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs nodes --label=before-delete --present=Lab --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-nodes-before-delete.log exit 0 | see header |
| DSK-APP-stop-Lab | isolated desktop stop-Lab | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs stop --name=Lab --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-stop-Lab.log exit 0 | see header |
| DSK-APP-nodes-stopped | isolated desktop nodes-stopped | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs nodes --label=stopped --present=Lab --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-nodes-stopped.log exit 0 | see header |
| DSK-APP-open-Lab | stopped Lab → Open its AutoByteus | driver open-autobyteus | Z | opened; empty-view assertion timed out | DSK-APP/DSK-APP-open-autobyteus-Lab.json and -window.png: same entry, Chat, Daily Assistant | precondition check below; do not infer empty from new |
| DSK-APP-agents | isolated desktop agents | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs agents --name=Lab --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-agents.log exit 0 | see header |
| DSK-APP-delete-Lab | isolated desktop delete-Lab | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs delete --name=Lab --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-delete-Lab.log exit 0 | see header |
| DSK-APP-nodes-after-delete | isolated desktop nodes-after-delete | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs nodes --label=after-delete --absent=Lab --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-nodes-after-delete.log exit 0 | see header |
| DSK-APP-create-Notes | isolated desktop create-Notes | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs create --name=Notes --kind=autobyteus --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-create-Notes.log exit 0 | see header |
| DSK-APP-nodes-before-remove | isolated desktop nodes-before-remove | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs nodes --label=before-remove --present=Notes --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-nodes-before-remove.log exit 0 | see header |
| DSK-APP-remove-engine | isolated desktop remove-engine | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs remove-engine --present=Notes --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-remove-engine.log exit 0 | see header |
| DSK-APP-nodes-after-remove | isolated desktop nodes-after-remove | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs nodes --label=after-remove --absent=Notes --control-port=59455 --out=/private/tmp/ab808t/DSK-APP | Z | Pass | DSK-APP-nodes-after-remove.log exit 0 | see header |
| DSK-APP-stop | harness cleanup, after engine removed | pnpm --silent isolated-app stop iso-59455-7cf5, list; SIGTERM test catalog | Z | Pass (cleanup) | DSK-APP/stop.json: forced true, both ports released; final-list.json empty; cleanup.log | 10 s CLI grace then force on test process group, not a clean Electron quit or the 5 s engine stop test; catalog exited 143 on request |
| DSK-APP-receipts | DSK-APP cross-check: UI, registry, context and cleanup | node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-receipts.mjs /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round3/DSK-APP | Z receipts | Pass | DSK-APP-receipts.log exit 0 | see header |
| DSK-APP-cleanup | owned paths | product Remove; check processes and paths; /usr/bin/trash by exact name | Mac | Pass | DSK-APP/cleanup.log | no user Trash emptied |
| DSK-APP-build summary | TESTING fresh job | r2 only: clean Z, frozen install, build, DSK-verify.sh, 2 targeted files | unsigned macOS ARM64 | Pass | DSK-APP-build-r2-excerpt.log: production errors 0 and Electron 42.11.16 completed; DSK-verify.log: both Prisma paths, staged/packaged checks, ok: node-pty spawn probe; DSK-packaged-tests.log 8 passed | runner-only targets, signing and notarization Not Tested; release guide applies |
| DSK-APP panels + view | AC-018/019 | Install, Show settings, create plain Research then explicitly Open | Z | Pass | DSK-APP/DSK-APP-{install,panels,create-Research,screen-Research}.json, panels & screen-Research-screen PNGs: root + Open, Running, same target and visible 1920×1080 canvas; guest-mounts.log only test shared and computers | missed Show settings after Install above; resumed without a second install |
| DSK-APP own window | UC-022 REQ-025 DEC-031 | create Lab, Nodes, Stop, Nodes, ⋯ Open its AutoByteus, Agents | Z | Pass | DSK-APP/DSK-APP-{create-Lab,nodes-before-delete,stop-Lab,nodes-stopped,open-autobyteus-Lab,agents-Lab}.json, -window and -agents PNGs: Paired, computer, Stopped, same entry and own remote window, Agents populated; delete-Lab.json row Running again | DEC-039 conditional; see below |
| DSK-APP Delete | CR-2 UC-021 | confirm Delete Lab after opening it; check Nodes | Z | Pass | DSK-APP/DSK-APP-{delete-Lab,nodes-after-delete}.json: dialog names Lab, entryAfter gone, only embedded node and both empty lists | no credential read |
| DSK-APP Remove | CR-2 AC-027 | create Notes, Nodes, Remove, Nodes | Z | Pass | DSK-APP/DSK-APP-{create-Notes,nodes-before-remove,remove-engine,nodes-after-remove}.json, DSK-APP-remove-engine-question.png: Paired, names Research and Notes, Install returns, no remote entry or paired row | actual VM folder gone, shared folder stays |

### Packaged execution notes

- Mac arm64, Node 22.23.1, pnpm 10.28.2 (nested install 10.28.1). Clean clone of the committed 97c70c5a71 validation tree, no dirty dists carried over. Application code = aaec5ea6ea. The one post-merge mobile fixture (5e9b989630) is not part of the application or a fresh-build input. 3146d2047d on the implementation branch adds review receipts only.
- J/skl-images.mjs and EV/scripts/node-image.sh, node-images-skl.sh ran in W with an independent test guest; published base **1.5.16-beta.5** as in the earlier runs, current server and workspace dists, two test tags. SKL-images.log: both release identities and deletion of that VM. No push. Desktop used only 1.5.16-skl1; the two-release test is SKL-10 in round 2.
- J/dsk-app-catalog.mjs served X's pack using a throwaway signing pair. Launch from Z with clean env: PATH, USER, LOGNAME, TMPDIR=D, HOME=D/isolated-home. L=/private/tmp/ab808i; new test L/server-data settings only: AUTOBYTEUS_EXTENSIONS_CATALOG_URL and AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY from that server's public config, AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=F, AUTOBYTEUS_COMPUTER_NODE_IMAGE=ab808/autobyteus-server:1.5.16-skl1. DSK-APP/catalog-requests.log: signed index and GET /pkg/computer-engine-1.0.0.tar.gz. DSK-APP-load used only that app's VM socket under L and its packaged client. No system install.
- J/dsk-app-driver.mjs, CDP 59455, one existing isolated desktop session, visible controls after route navigation. JSON from each step includes the actual fields and names, not credentials. The command headers and P give the arguments. Corresponding PNGs in DSK-APP/ are from those same steps. For Nodes see the DOM rows, including both empty-state texts, and the renderer's registry snapshot (not merely the top of a long page). DSK-APP-receipts.log is the independent cross-step check; replay on the committed receipts with the command above.
- **Open vs empty state:** the new window was the correct remote ID. It opened **Chat**, not the empty Agents mock. The earlier unconditional 45 s wait in DSK-APP-open-Lab was an invalid assumption: this node already reported 1 Agent before Stop, and clicking Agents in that same window showed the shipped Daily Assistant. See S/src/built-in-agents/built-in-agent-registry.ts and DSK-APP/DSK-APP-agents-Lab.json. REQ-025 requires a separate controlled window after starting, not the removal of its built-in agent. DEC-039 and design-spec.md:964 require the named empty view only with **no agents at all** and no search. That state is covered by AE-03-nuxt.log (AgentList.spec.ts, 11) and IMP-29 R10, not by the packaged run. Do not promise UXJ-007's empty illustration on every fresh node.

### Acceptance-Criteria Proof — API-REV-003 (basis for rounds 4–6)

All in-scope criteria treated as critical. Case identifiers refer to the tables above; R1 paths under EV, R2 under EV/round2, R3 under EV/round3. R3 changes are to failed Update, publication and stamp handling and the extension listing/card. The unaffected gates keep their earlier proofs per the investigation; R3 replaces affected lifecycle, Update and renderer results. No reliance on R1's failed retry, R2's failed upgrade or a replay instead of a real upgrade.

| AC | Current proof and scope | Evidence to inspect |
|---|---|---|
| 001, 002, 003, 009, 016 | Proven on test home, temp and test volume; safe referrals and denials incl aliases and deep names; per-computer binds. Host /opt portion only at user's final gate. | R1 SKL-01-delta/SKL-01.json; R2 SKL/SKL-01.json and SKL-03.json access rules and write results, CMP |
| 004, 005, 006 | Proven, including CR-6 and SR-023. Exactly two added RO/RW plus shared root and computers, nothing else exposed. Running/same vs changed boot; failed start cannot leave a stale Running provider. | R2 QR-002.log four, findmnt, touch even after remount, boot IDs; SKL-R.log actual 60 s deadline with scripted provider; SKL/SKL-05.json pending and restart |
| 007, 008, 011, 014, 015, 018 | Proven through platform calls, real creation, removal, missing state, nested names and live access changes. Native Finder by hand remains with owner. | R2 AE-03-row.log, SKL/SKL-01…05.json; R3 DSK-APP panels + view and guest-mounts.log |
| 010, 017 | Proven on Mac, 195 ms visibility; eleventh refused; 12 vs 2 adds 333 ms. | R2 SKL/SKL-01.json, SKL-03.json, QR-002.log |
| 012 | **Moved to the Linux build's gate (DEC-041)**, not an 808 blocker or waiver. | R2 AE-Linux in QR-002.log and IMP-30/31: Linux refusals, credential names, identity, C-2 and vmPathOf. No Linux engine claim. |
| 013 | Proven by documentation inspection. | R1 DOC-shared-folders.txt and S/docs/modules/computers.md; delivery sync still applies |
| 019, 024 | Proven: kept + temporary list, Open, screen, Stop/Close and control choices. | R2 SKL/SKL-06.json, R1 PANEL, DSK and AE-R3; R3 DSK-APP panels + view, stop-Lab and AE-03-nuxt |
| 020, 021, 025 | Proven at the real node/VM boundary: restart, SIGTERM exit 0 in 3282 ms, no processes, last write and login retained; folder rebuild and safe retry. | R2 SKL/SKL-06…08.json and SKL-R.log; R3 SKL/SKL-11.json. DEC-023 bound on node stop, not the isolated CLI's process-group teardown after Remove. |
| 022, 023 | Proven limits, agent access, rejections and actual work. | R1 AE-R1 and DSK-05, CFA; R2 SKL/SKL-09.json kept-file, ready, COMPUTER_NOT_YOURS |
| 026 | Proven: release identity, stored agent and files, exchange, unknown tag, separate window and control. | R2 SKL/SKL-10.json (201/401, sameNodeId, agentKept, data); R3 DSK-APP own window and Delete, DSK-APP-receipts.log |
| 027 | **Proven, F-808-2 resolved**: real refused boot → safe not-ready state and Start refused, revised alert and retry steps, successful in-place Update with login, files, home and disk retained, both Docker versions and Lima upgraded. Separate download failure, recovery and named Remove. | R3 SKL-11, SKL-11-card and DSK-APP Remove cases above; in particular SKL/SKL-11-{failed,interrupted,refusal,retried}.json, SKL/SKL-11.json, SKL-11-card.log, DSK-APP/DSK-APP-remove-engine-question.png and nodes-after-remove receipt. IMP-42 covers injected publication/restore errors. |

### Final validation confidence scorecard

Equal weights, percentages of confidence, not line coverage. The post-repository score above included earlier live probes; the last step adds the fresh build and real desktop.

| Category | Before desktop | Final | Evidence, residual uncertainty and further check |
|---|---:|---:|---|
| Requirements and AC | 90% | 95% | Proof table complete for this gate; user-only and Linux scope below, final Mac smoke remains separate. |
| Changed-boundary directness | 92% | 95% | Real signed index, program replacement, VM, API, graphical desktop and registry. Rename faults injected at filesystem boundary as accepted; no destructive host fault. |
| Integration realism and mock gap | 90% | 95% | Live old→new pins, real volumes, login, signed catalog and Electron windows. Controlled fault and captured GraphQL rendered rather than a packaged failed-update click. |
| Environment, identity and fixture fidelity | 95% | 95% | Mac ARM64 and fresh package, disposable homes, two test releases, real paired node. Unsigned, runner-only variants not claimed. |
| Failure, lifecycle and recovery | 95% | 95% | Both sides of the marker, cancellation, stale mounts and refusal, retry, delete and removal. R-6/R-7 times not reproduced; collect guest Docker journal and full host-agent logs if they recur. |
| User surface and shell | 75% | 95% | Actual VNC canvas, second window, before/after lists, named dialog, phone and rendered guidance. Empty-state conditional via component; native Finder left to user. |
| Durable regressions | 95% | 95% | Nine test paths, implementation regressions, broad gates, targeted mobile retry. Isolated package and deterministic boot-failure setup remain ticket probes, not routine CI. |

**90.3% → 95.0%** (665/7 final). Broader validation **Required, completed**. No critical behavior unproven within this gate; no evidence decision pending. No new in-scope product failure. This does not turn an opt-in skip into a pass.

### Durable coverage, transition, cleanup and residuals

- Large / High, reviewed. Request proportional test-code review on the **nine** paths from `git diff --name-only 5168fb45c4 HEAD -- autobyteus-server-ts/tests autobyteus-web`: seven server paths listed in Durable Coverage Changed (30493eb648), the new `autobyteus-web/components/settings/sharedFolders/__tests__/SharedFolderRow.spec.ts` (26ae8d09d5), and updated `autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs` (5e9b989630, separate Rule 9 fixture fix). No test removals or product edits by API/E2E. Temporary scripts under J are for interpreting the receipts and reproducing diagnostics, not durable gates.
- Legacy and transition findings unchanged from R1. Reviewed IR-005 sections again: no old runtime read/write paths. Discard/rebuild the old list and stamp without image; no migration for the new list. The replacing marker is an explicit incomplete state resolved on retry, not a compatibility fallback. R3 real same-disk update and controlled failed Start, R1 RDC-r2 and IMP-40 cover the distinctions.
- No recurrence of R-6 slow Docker or R-7 SSH failure; their first causes remain unattributed. Recovery proven, not a guarantee of boot time. CR-8 (GraphQL comment) and CR-9 (misleading log after double publication failure) remain Low per CRR-007. FU-808-06 is separate phone refusal-text behavior, not an engine failure.
- DEC-040: /Volumes test disk, test home and temp plus denial and native action tests do not create an owner folder in /opt or exercise Finder or the clipboard on the user's session. Only the owner can supply that final environment/interaction under these conditions. **Before merge to personal**, the final-package Mac run with the founder's word (install, CEL-03, CMP, /opt and manual checks) still applies. AC-012 belongs to the Linux build. No signing, release, publication or deployment in this run.
- Cleanup R3: SKL/SKL-cleanup.json, CEL/CEL-cleanup.json, SKL-images.log and DSK-APP/cleanup.log. Product Remove, no owned machine or related process remaining. Isolated process group forced by the harness after engine removal, ports released, CLI list empty. Stopped the catalog. All scratch roots including both fresh clones, archives and isolated settings removed from working paths by exact name to macOS Trash; Trash not emptied. No interaction with the installed app, host Docker or real provider credentials. Retained headers, per-case traces, selected screenshots, normalized console output and long-suite excerpts under EV/round3.

## Historical result — API-REV-003

**API-REV-003: Pass, 95%, Large / High, reviewed.** F-808-1 and F-808-2 resolved. Return to Code Reviewer for proportional cumulative test review, not delivery or merge authorization.

## API-REV-004 — integrated tree 3d8ddd65d6

Re-entry DR-001, review CRR-009 Pass. Validation scope in investigation. Earlier Pass is for the prior commit, not itself a result on this merge. J=T/probes/api-e2e; S in R4 commands means W/autobyteus-server-ts. All R4 validation was on the actual merge; 807f618d08 through 786ec28d95 on the implementation branch add only the CRR-009 receipt and SR-026 dependency decision and clarification.

### Cases — setup and evidence decision

| Case | Boundary | Action | Result | Evidence | Constraint |
|---|---|---|---|---|---|
| MERGE-env | merged dependency set | inspect worktrees and IMP-54/55 | Initially unavailable; resolved by DEC-044 below | No node_modules in assigned checkout. IMP-54 TS2307 tar absent from devkit, IMP-55 old contract 6 vs 7 | no dependency install without owner's word, no changes to implementation or personal trees |

### Cases — API-REV-004

Evidence under EV/round4; W=/private/tmp/ab808w detached at 3d8ddd65d6, D=/private/tmp/ab808t, F=/private/tmp/ab808d, X unchanged at 7990933, Node 22.23.1 macOS arm64, isolated test HOME for each run. Target checkout unchanged.

| ID | Coverage | Command | Environment | Result | Evidence | Notes |
|---|---|---|---|---|---|---|
| MERGE-clone | reviewed integration clone | git clone -q --no-local --depth=3 --no-checkout --single-branch --no-tags -b codex/autobyteus-808-api-e2e /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e /private/tmp/ab808w | A | Pass | MERGE-clone.log exit 0 | see header |
| MERGE-checkout | test actual merge | git checkout --quiet --detach 3d8ddd65d6 | W | Pass | MERGE-checkout.log exit 0 | see header |
| MERGE-deps | DEC-044 exact frozen dependencies in disposable W | pnpm install --frozen-lockfile --offline | W | Pass | MERGE-deps.log exit 0 | see header |
| MERGE-prepare | IMP-54 environment repair, server + SDKs + devkit + Brief Studio | env -i PATH=<PATH> HOME=/private/tmp/ab808t/prepare TMPDIR=/private/tmp/ab808t pnpm -C autobyteus-server-ts test:integration:prepare | W | Pass | MERGE-prepare.log exit 0 | see header |
| MERGE-int | blocked IMP-55 five files (16 blocked tests plus one same-file pass) | env -i PATH=<PATH> HOME=/private/tmp/ab808t/int TMPDIR=/private/tmp/ab808t pnpm exec vitest run --maxWorkers=1 --no-watch --reporter=verbose tests/integration/application-backend/brief-package-team-prompt.integration.test.ts tests/integration/application-backend/brief-studio-agent-tool-mcp.integration.test.ts tests/integration/application-backend/brief-studio-imported-package.integration.test.ts tests/integration/application-backend/standalone-application-server.integration.test.ts tests/integration/application-backend/standalone-package-portable-defaults.integration.test.ts | S | Pass | MERGE-int.log exit 0 | see header |
| MERGE-env decision | locked dependencies | DEC-044 f6e346bf98, clarified 786ec28d95 | W only | Arranged | MERGE-deps.log: Done, offline, 10.28.2 | one heavy job at a time; user's load instruction reaffirmed; no global install |
| IMP-47…52 | Reused, cheap gates | IR-006 commands in T/evidence/implementation/IMP-47…52 logs | 3d8ddd65d6 | Pass | exit 0 each, typecheck production 0 (server 860/278, web 85/35 baseline); generated client current, licensing + hygiene, contract dist | integrated strict cycles vs target/base origin/personal 441b6f8666 HEAD 3d8ddd65d6: no new pair, four existing-group edges disposed in IR-006 incl CR-10 Low |
| IMP-53,55 | Reused, units and unaffected integrations | IR-006 commands, composition, lookup, owner scope, routes, migration order & workers | same merge | Pass on named subset | IMP-53 217 files, 1598 passed; IMP-55 14 files passed incl binding deletion and worker stack | release-only recorder skipped. IMP-54 devkit TS2307 and 5 files of IMP-55 not relied upon; rerun below |
| IMP-56…59 | Reused, merged web specs & gates | IR-006 commands | same merge | Pass | IMP-56…59 exit 0, 522 web, 6 preload, 4 case-ID tests and syntax | not phone execution |
| MERGE-app | Studio and standalone composition configuration | env -i PATH=<PATH> HOME=/private/tmp/ab808t/app TMPDIR=/private/tmp/ab808t pnpm exec vitest run --maxWorkers=1 --no-watch --reporter=verbose tests/e2e/applications/application-configuration.e2e.test.ts tests/e2e/applications/standalone-application-configuration.e2e.test.ts | S | Pass | MERGE-app.log exit 0 | see header |
| AE-05-build | rebuilt merged phone bundle | env -i PATH=<PATH> HOME=/private/tmp/ab808t/msp-home TMPDIR=/private/tmp/ab808t pnpm -C autobyteus-web build:mobile-web | W | Pass | AE-05-build.log exit 0 | see header |
| AE-05 | MSP-83-1 through -6, including both orders | env -i PATH=<PATH> HOME=/private/tmp/ab808t/msp-home TMPDIR=/private/tmp/ab808t pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-83-1,MSP-83-2,MSP-83-3,MSP-83-4,MSP-83-5,MSP-83-6 --output-dir=/private/tmp/ab808t/AE-05 | W | Pass | AE-05.log exit 0 | see header |
| MERGE-int summary | IMP-54/55 | same W and commands above | S=W/autobyteus-server-ts | Pass | MERGE-prepare.log: Integration test prerequisites are present, frontendSdkContractVersion 7; MERGE-int.log 5 files, 17 passed | includes 16 formerly blocked and one other same-file test. No stale Brief Studio artifact. |
| MERGE-app summary | Studio & standalone | MERGE-app above | S | Pass | MERGE-app.log 16 passed across 2 files, including API-19 and API-27 | test-owned runtime and fixture services; no provider credentials |
| AE-05 summary | both sides changed MSP-83-5 | merged mobile build + six cases | W | Pass | AE-05-summary.json, 6 Pass, 0 unknown errors (72 known); one continued each ordering, A then B accepted respectively; other phone already_continued | no second socket interceptor. As previously noted, both rendered refusal fields null in switch-first (FU-808-06), distinct from the actual response. |

### API-REV-004 post-repository confidence

| Category | Score | Evidence, gap and next step |
|---|---:|---|
| Requirements and AC | 90% | Prior AC table and merged IMP-53; SKL-09 on the shared lookup still outstanding. |
| Changed-boundary directness | 90% | Both built hosts pass, not yet real computer actions after the merge. |
| Integration realism | 90% | Contract 7 imports and worker boundaries exercised; CFA live still needed. |
| Environment and fixtures | 95% | Exact fresh checkout and offline frozen lock, real browser and local servers. Earlier test VM conditions remain available. |
| Failure and recovery | 95% | Unchanged engine recovery proofs, new config failures and real response frames on both phones. |
| User surface | 95% | No changed desktop path, prior shell receipts; all six affected phone cases passed. |
| Durable regressions | 95% | CRR-008 tests, single reviewed base mobile race mechanism, impacted specs current. |

**92.9%** (650/7). Broader validation **Required**. No second desktop build: no incoming change to the CR-2 shell path, engine package, corrected card or desktop build sequence at the intersection. Reuse R3, not a fresh package claim for beta.7. Recheck user vs application ownership via real isolated desktop containers and DS-013 at both ends: CFA with the 7 fixture and a focused negative, then the original SKL-09 body on the merged built node with an isolated current-pin package and real VM. This is the changed scope that a standalone unit harness cannot prove.

### Cases — API-REV-004 live

| ID | Coverage | Command | Environment | Result | Evidence | Notes |
|---|---|---|---|---|---|---|
| MERGE-pins | DEC-040 current engine pins only | env -i HOME=/private/tmp/ab808t PATH=<PATH> bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round4/MERGE-pins.sh /private/tmp/ab808d | W | Pass | MERGE-pins.log exit 0 | see header |
| CFA | CFA-01…11 on contract 7 plus AC-023 application exclusion | env -i HOME=/private/tmp/ab808t/cfa-home PATH=<PATH> USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t/cfa-tmp AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=/private/tmp/ab808d node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/cfa-merged.mjs /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions | W | Pass | CFA.log exit 0 | see header |
| CFA-01…11 | worker / owner intersections | J/cfa-merged.mjs, published desktop digest from S/docker/system-level.json, isolated test-engine-host.mjs --remove; then pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-computers-live.e2e.test.ts --no-watch --reporter=verbose | W, live guest via a test catalog endpoint adapter, two contract-7 test application packages, built Studio and scripted AGY | Pass | CFA-excerpt.log 11 passed (447.62 s); CFA/CFA-01…11.json, cleanup.json 10 seen, no residual containers or host Docker calls | no provider required; stand-in supplies isolated engine socket, real containers, stream, roles, idle and shutdown |
| CFA-DS013 | AC-023 negative, merged runLookupStore | same session, after CFA via J/cfa-exclusion.sh, separate temporary Vitest file using the CFA setup; stop kept Research, launch app agent with run_in_computer by name, inspect page list and user state, delete | W, separate node in same disposable guest | Pass | CFA-DS013/CFA-DS013.json: COMPUTER_NOT_YOURS, stopped, listed 0, DELETE 204; CFA-excerpt.log 1 passed (13.17 s) | cleanup.json shows exact stopped container reclaimed by fixture (deferred per DS-011); test engine then removed, no host calls |
| SKL-09 | SKL-09 AC-023 user-agent access and denial | env -i HOME=/private/tmp/ab808t/home-SKL PATH=<PATH> USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_PACKAGE=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions/computer-engine COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=/private/tmp/ab808d COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=/private/tmp/ab808t/SKL bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/skl-09-merged.sh | W | Pass | SKL-09.log exit 0 | see header |
| SKL-09 summary | AC-023 positive and destruction refusal | J/skl-09-merged.sh; exact SKL-09 body from the repository with focused beforeAll (signed current test catalog, alpha + inputs, create plain Research and seed its home). Product Remove after the test. | W built node, separate actual engine and VM | Pass | SKL-09-excerpt.log: original test digest 71a489b7…, 2 passed incl cleanup. SKL/SKL-09.json: stopped Research with both folders, ran by name in 13082 ms, kept-file, ready, destroy → COMPUTER_NOT_YOURS | not a repeat of SKL-01…08 or -10…12; only the setup this user action needs |
| MERGE-cleanup | teardown | helper --remove and product Remove; process and path checks; /usr/bin/trash four owned paths, exact names | Mac | Pass | SKL/SKL-09-cleanup.json: no guest folder, list empty; SKL/SKL-cleanup.json and MERGE-cleanup.log: no machine processes, no host Docker calls, owned directories gone | no installed app, host Docker or founder environments used |

### Acceptance-Criteria Proof — API-REV-004

This is the integrated result. Use the complete R3 table above and its case/evidence references with the following changes. The four merge groups are enumerated in IR-006’s Base merge section; the applicable changes and reuses are in the R4 Cases here.

- **AC-023 / REQ-022 / UC-018 / DS-013 proven on 3d8ddd65d6.** A real Studio user's agent listed the kept computer, started and read it by name, and could not destroy it (SKL-09). A separate real application run on the merged Studio server tried to use a user's kept computer with the same name: refused COMPUTER_NOT_YOURS, still stopped and absent from the app list (CFA-DS013). Two independent test nodes, not a shared record. IMP-53 includes the negative list/use unit and owner permissions. MERGE-app also exercises the standalone composition without an injected lookup. Together with MERGE-int, no blocked integration or unresolved evidence decision remains.
- **AC-003, 019, 022, 024 and UC-023/024 passing-through boundaries**: keep R3 proofs, add CFA-01…11 on contract 7, in particular CFA-02 screen/controls, -03 stream cap, -05 isolation, -06 stop, -08 restart, -10 paired-phone refusals, -11 binding deletion. Each file in CFA/ contains the observed state; their internal AC labels refer to the original application ticket. IMP-55's passing binding/worker cases stand. After the user's stopped computer was deleted in the separate negative case, the adapter's test engine still had its stopped container (DS-011 defers Docker cleanup while stopped). The fixture reclaimed it by ID, and the helper removed the entire machine. Not a claim of immediate physical disposal on a stopped provider.
- **Other AC-001…027 proofs and scope** stand per R3: CR-6, CR-7, the four mounts, timing and failed Update retry are not modified by the incoming work. No changes to the earlier Discard or Rebuild decision or the runtime compatibility evidence. Migration order check passed on this merge in IMP-53. AC-012 **moved to the Linux build's gate (DEC-041)**. Final founder-authorized Mac install/CEL-03/CMP, /opt and manual Finder checks still mandatory before personal (DEC-040). Not exercised here. No new release or signing authorization.

### Final confidence and disposition — API-REV-004

| Category | Repository | Final | Basis and remaining limit |
|---|---:|---:|---|
| Requirements and AC | 90% | 95% | Both AC-023 actors proven through the integrated run lookup; unchanged R3 limits. |
| Changed-boundary directness | 90% | 95% | Both composition paths, phone frames and real guest actions. No real provider needed; user-only checks remain separate. |
| Integration realism | 90% | 95% | Application/worker plus real guest and separate real package install. CFA uses a provider adapter; SKL runs the product provider. |
| Environment and fixtures | 95% | 95% | Exact merge, contract 7, offline frozen dependencies, isolated current pins; no release-runner claim. |
| Failure and recovery | 95% | 95% | Explicit denial without starting the computer, binding teardown, stop and idle; R3 engine recovery retained. R-6/R-7 original causes still unattributed. |
| User surface | 95% | 95% | Both phone response orders, isolated desktop from prior proof. FU-808-06 concerns refusal text after the controls disappear, not the refusal response. |
| Durable regressions | 95% | 95% | Eight ticket-specific test files remain unchanged from CRR-008. The merged mobile file is base-identical and passed both orders. Temporary live probes complement the approved tests. |

Equal weights: **92.9% → 95.0%**. Broader validation **Required, completed**. No critical unproven behavior in this gate and no superseded failure reused as a pass. CLI logs normalized for ANSI and trailing whitespace; excerpts next to long logs. Selected value-free outputs only. Test scratch and clone removed by exact name to macOS Trash; Trash not emptied. No background work left.

Durable coverage delta: **none added or edited by API/E2E this round**. CRR-008's seven server files and SharedFolderRow.spec.ts stand. The ninth path, autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs, was replaced in full by the base version by IR-006, verified equal to 441b6f8666. The ticket's old double-interception risk is gone: one hold per turn, both result frames checked. This round adds three temporary probes in J only. Request proportional review of the integrated evidence and confirmation of reuse of the earlier test review, not a second full source audit.

## Historical result — API-REV-004

**API-REV-004: Pass, 95%, Large / High, reviewed.** Merge 3d8ddd65d6, extensions 7990933, skills c30007e. CR-8, CR-9 and CR-10 remain Low as in CRR-009. No new finding. DR-001's affected validation now complete; review handoff only, not permission to merge to personal or release.

## Round 5 — API-REV-005, DR-002 (beta.8)

**Basis.** 38db0eeebc + extensions 7990933 and skills c30007e. CRR-011. The plan in IR-007 applies to the change from 3d8ddd65d6; see API-REV-005 in the investigation. No previous failure outstanding. T, EV and J as above, new evidence relative to EV/round5; IMP logs in T/evidence/implementation. The following are the merge checks, not a new whole-product run.

### Cases — API-REV-005 repository and setup

| ID | Coverage | Command | Environment | Result | Evidence | Notes |
|---|---|---|---|---|---|---|
| IMP-60…66 | Group 1 and guards for 2 | Reused: exact command in each IMP-6n-beta8-*.log head | IR-007 on 38db0eeebc | Pass | exit code 0 on all seven; server production clean, 848 server test and 85 web baseline errors, current codegen and 3 contract dists, licensing and hygiene, no new reciprocal pairs, localization audit zero unresolved | IMP-65 four findings disposition unchanged per CRR-011 including CR-10 |
| IMP-67/68 | Groups 2, 3 and 4 | Reused: commands in IMP-67-beta8-web-specs.log and IMP-68-beta8-electron-preload.log | same | Pass | 215/215 in 35 files incl locale catalogs, indicator and result specs, 6/6 preload | cannot prove stream ID after clicking the card |
| IMP-69 | Groups 3 and 4 | Reused: command in IMP-69-beta8-server-units-by-impact.log | same | Pass | 321 files, 2409/2409 tests; agent-tools, remote and agent collaboration, runtimes, computer and app suites | complement to live no-choice evidence, not a live model |
| MERGE-clone | new private source clone | git clone -q --no-local --depth=3 --no-checkout --single-branch --no-tags -b codex/autobyteus-808-api-e2e /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e /private/tmp/ab808w | A | Pass | MERGE-clone.log exit 0 | see header |
| MERGE-checkout | reviewed beta.8 integration | git checkout --quiet --detach 38db0eeebc | W | Pass | MERGE-checkout.log exit 0 | see header |
| MERGE-deps | no-install setup, first attempt | bash MERGE-deps.sh with B (implementation checkout) | W | Setup stopped | MERGE-deps.log exit 5 | no-overwrite check caught an already tracked contract dist; no application run. Keep all three tracked dists from 38db0eeebc; only the two untracked application SDK dists need copying. |
| MERGE-deps-r2 | preserve 3 checked-in contract dists; isolated dependencies | bash MERGE-deps-r2.sh B | W | Setup stopped | MERGE-deps-r2.log exit 1 | all eight entry points in W. Offline Corepack refused a fetch: web pins pnpm 10.28.1, root 10.28.2. Copy the already cached web version as well. |
| MERGE-deps-r3 | resolve all dependencies inside W; private existing web Corepack cache, offline | env -i HOME=/Users/normy PATH=<PATH> bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round5/MERGE-deps-r3.sh /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-share-any-folder | W | Pass | MERGE-deps-r3.log exit 0 | see header |
| DELEGATION | CMP-03/06, DSK-06 merge impact: inspect callers, remote path and defaults only | bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round5/DELEGATION.sh | A (review docs over merge) | Pass | DELEGATION.log exit 0 | source trace, not another live run |
| CMP-03 | delegated file, memory isolation and read-only input | R1 CMP command and new DELEGATION trace | R1 A, plus IMP-69 | Pass (reused) | EV/CMP/CMP-03.json: done, one matching file, touch=1, no scan hits | the CMP test's AC numbers refer to its original ticket. Supports UC-009, not UC-010 Linux. |
| CMP-06 | remote work counts as use | same | same | Pass (reused) | EV/CMP/CMP-06.json: answer true, +65,237 ms last use, no run_in_computer, removed with folders kept | temporary computer, not the kept-computer idle timer |
| DSK-06 | active peer and eventual removal | R1 DSK command and DELEGATION trace | R1 A, plus IMP-69 | Pass (reused) | EV/DSK/DSK-06.json: provider null, ready after 249 s of work, removed 160 s later, 0 peers left | same no-choice single-agent remote path |

**Why the three delegated results stand.** DELEGATION.log sections 1–5: the callers pass node, recipient_address and description to a single imported agent with a default, not runtime_model. The parser immediately takes parseWork; the node branch still dispatches remote before the new local choice path. The receiver explicitly passes null. This still opens normal routing, with an empty chosen map and no choice notes; the change to effectiveMemberLaunchSource is for teams, not the single-agent launch here. The computer lifetime and peer usage code, file movement and relay did not change in this merge. The merged IMP-69 suites actually test peer input (including refusal *with* runtime_model), default-only launch, receiving an agent, linked runs and delegated files. Retain the R1 observations for those effects, not as live beta.8 executions or as proof of explicit choices. No model or credential needed here; CMP remains mandatory on the founder's final Mac package, not duplicated in this round.

### Post-repository confidence — API-REV-005

| Category | Score | Basis |
|---|---:|---|
| Requirements and AC | 90% | R3/R4 proofs stand except the rendered Open intersection. |
| Changed-boundary directness | 90% | Merged reader and indicator specs; not yet a click through the bridge. |
| Integration realism | 90% | Peer defaults and prior live observations agree. Reconnect in the integrated browser not yet seen. |
| Environment and fixtures | 95% | Exact merge, tracked contract dists, checked local dependency resolution, no runner claim. |
| Failure and recovery | 95% | R3 recovery unchanged; merged refusal specs, separate pending Mac gate. |
| User surface | 90% | Locale checks and prior GUI; need the actual successful vs executing cards. |
| Durable regressions | 95% | Eight reviewed paths and both sides' impact suites; no new invalid assertions. |

**92.1% (645/7), broader validation Required.** Exercise the card in a browser, using the existing panel probe in one journey. No new 808 intersection in the Electron shell, packaging sequence or base-only phone race fixture; earlier results retained, not new package claims.

**Environment P5.** W=/private/tmp/ab808w detached at 38db0eeebc; D=/private/tmp/ab808t, isolated HOME and TMPDIR; local existing Corepack and pnpm 10.28.1 copied to test paths, network disabled for package management. Test-engine-host.mjs --remove using the checked extension and downloads under /private/tmp/ab808d, no shared folders needed. Require test CLI, config and socket under /private/tmp/ab808e before pulling the plain digest from S/docker/system-level.json. Launch only the test CLI there. In W/autobyteus-web, Nuxt on a private loopback port and a Playwright Chrome profile; synthetic node gives the list, errors and WS bridge to the actual desktop. Test-created resources only. No signing, native Finder or user data.

### Cases — API-REV-005 browser

| ID | Coverage | Command | Environment | Result | Evidence | Notes |
|---|---|---|---|---|---|---|
| MERGE-pins | DEC-040 current engine pins only | env -i HOME=/private/tmp/ab808t PATH=<PATH> bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round5/MERGE-pins.sh /private/tmp/ab808d | W | Pass | MERGE-pins.log exit 0 | see header |
| PANEL | CP-02 successful vs executing create_computer, Open to the same tile | env -i HOME=/private/tmp/ab808t/panel-home PATH=<PATH> USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t/panel-tmp AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=/private/tmp/ab808d node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round5/PANEL.mjs /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions | P5 | Pass | PANEL.log exit 0 | repository probe full journey; see PANEL.json |
| CP-01/02 | real screen and click after disconnect, node desktop Retry | PANEL.mjs → in W/autobyteus-web: node tests/e2e/computers-panel-probe.mjs --image=autobyteus/chrome-vnc@sha256:665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247 --output-dir=/private/tmp/ab808t/PANEL | P5 | Pass | PANEL.json: RFB 003.008, canvas 293×165 rounded, cardButtons 1, cardLabel Open computer, newStreams same cmp_probeecf1c, view; PANEL-CP-02-open-computer.png | first card has the button, second spinner has none. Tile is Connected · View only. |
| CP-03/04/05/06 | removed, retry, locales and input modes | same PANEL journey | P5 | Pass | PANEL.json: errorGone true, This computer was removed, 打开电脑, about:blank#cmp739control only after Control. PANEL-CP-05a-zh-computers.png and PANEL-CP-06-control-typed.png | 7/7 checks total. PANEL-nuxt.log: Nuxt 3.21.11, duplicate store import warnings, dev server up. The stub deliberately returns 503 for unrelated loads (red Workspaces in screenshot), 500/4404 for error cases. Clipboard permission denied by design. No unexpected browser errors. |
| MERGE-cleanup | teardown | probe cleanup, helper --remove, inspect processes, ports, tracked changes, /usr/bin/trash four exact owned names | P5 | Pass | PANEL.log: No containers or fixture page left, Deleted c; MERGE-cleanup.log: no case processes, ports or active scratch | Trash not emptied |

### Acceptance-Criteria Proof — API-REV-005

Use the R3 full table with the R4 integrated proof and this DR-002 delta. The earlier cases and their limits stand where no change met them (IR-007).

- **UC-024 running screen; Open portion of UC-015 / AC-019 and AC-024**: proven on 38db0eeebc with CP-01/02/06. A structuredContent result reaches the real indicator, disconnecting then clicking opens a new view stream for exactly the ID of the ready tile, not its starting neighbor. Only Control sends the typed address. See PANEL.json, PANEL.log and the CP-02 screenshot. CP-05 shows the corresponding Chinese labels. IMP-67 covers alternate result shapes. PANEL uses a stub for lists and routing: keep R2 SKL-06, R1 DSK and R3 DSK-APP plus R4 CFA for actual user/agent listing, Stop, Close, access and owner controls. This does not substitute a card for Settings.
- **UC-009 / AC-003 and temporary computer lifetime regressions:** the DELEGATION trace and IMP-69 support reusing CMP-03/06 and DSK-06; R3's CEL isolation evidence stands. No new claim of a live provider on the merge. **AC-023:** R4 SKL-09 and CFA-DS013, same Studio lookup and access boundary. The 778 delegation choice is not part of a run_in_computer call.
- **All other AC-001…027:** no change to the CR-6 or CR-7 fixes, shared folder policy, applied mounts, timing, recovery, update and deletion evidence or Discard or Rebuild decision. No legacy path reintroduced (IR-007 handoff). **AC-012 moved to the Linux build's gate (DEC-041).** Before personal, the final Mac package still needs the founder's authorization for install, CEL-03, CMP, owner-created /opt test folder and native checks (DEC-040; see R3 for the isolated alternatives already tried). Not a release or final-package result.

### Final confidence and disposition — API-REV-005

| Category | Repository | Final | Evidence and remaining limit |
|---|---:|---:|---|
| Requirements and AC | 90% | 95% | Open now exercised on the merge. Final Mac and Linux checks retain their own gates. |
| Changed-boundary directness | 90% | 95% | CP-02 and IMP-67, from tool result to the matching stream. Not a real run creating the fixture card. |
| Integration realism | 90% | 95% | Real Chromium, Nuxt, guest, VNC and WebSocket bridge; synthetic node. Earlier actual node and provider evidence reused, not repeated. |
| Environment and fixtures | 95% | 95% | Merged web tree, checked pins and digest, no host daemon. Unsigned local context. |
| Failure and recovery | 95% | 95% | Retry, gone, View-input denial, deterministic earlier recovery. R-6/R-7 causes still unknown; no new timeout. |
| User surface | 90% | 95% | Single button and matching tile, translated card and real control; packaged shell evidence from R3, no user clipboard. |
| Durable regressions | 95% | 95% | Existing repository probe and reviewed eight durable paths. No duplication of the base's mobile hold. |

Equal weights **92.1% → 95.0% (665/7 final)**. Broader validation **Required, completed**. No critical unproven behavior in this gate, new failure or pending evidence decision. The two setup stops preceded product execution and were resolved offline. MERGE-cleanup.log confirms cleanup; no background tasks, program installs on the host, host Docker, founder app or live credentials used.

**Durable coverage:** no additions, edits or removals by API/E2E this round. The seven server paths under Durable Coverage Changed plus autobyteus-web/components/settings/sharedFolders/__tests__/SharedFolderRow.spec.ts are unchanged from CRR-010. The temporary launch/inspection scripts under EV/round5 bind or inspect existing tests only. The R4 mobile probe was subsequently tightened by the base (run-specific frame hold, ready and switch assertions); its blob on this merge equals 5e81330a61. No 808 edit left there; R4's MSP-83-5 result is for the prior probe, not a run of this incoming version. FU-808-06 remains separate.

## Historical result — API-REV-005

**API-REV-005: Pass, 95%, Large / High, reviewed.** Merge 38db0eeebc, extensions 7990933, skills c30007e. DR-002's API/E2E checks complete; request proportional test review reusing CRR-008 and CRR-010. CR-8, CR-9 and CR-10 remain Low per CRR-011. Not permission to merge to personal or release.

## API-REV-006 — DR-003, final version-4 pair

Large / High; SR-027, ARCH-REV-004, IR-008, CRR-013. Prior API-REV-005 evidence on 38db0eeebc stands outside this delta. New evidence relative to EV/round6. IMP logs in T/evidence/implementation; commands and environments in their headers. W=/private/tmp/ab808w (b107081ab4), D=/private/tmp/ab808t, X eeb89b5. No base merge in this round.

### Cases — API-REV-006 repository and setup

| ID | Coverage | Command | Environment | Result | Evidence | Notes |
|---|---|---|---|---|---|---|
| IMP-70 | DR-003 released hosts | Reused: IMP-70-check-published-host.mjs, git show of each tag's own parser and availability | tagged beta.6/7/8 and X | Pass | IMP-70-published-host-v4.log: all three unavailableReason: newerAutoByteus | no Install offered; supersedes the version-3 observation, no need to run an installed app |
| IMP-71…76 | contract and CR-8/9/10 | Reused: npm test at X; server and web typechecks, units and guards on IR-008 | reviewed code | Pass | IMP-71…76-sr027 logs exit 0: 63 package, 657 server, 289 web tests. Typecheck baselines as in R5 | role at 4, none at 3; packer refusal; no shell change |
| IMP-78/79/81 | codegen, hygiene, cycles | Reused: commands in corresponding logs | IR-008 | Pass | exit 0; IMP-81 ticket mode, 3 accepted findings, no new reciprocal pair | moved title helper removes CR-10 |
| IMP-77/80 | strict cycles | Reused: check:module-cycles | before commit / b107081ab4 | Not Tested on integrated tree | strict checks exited 2, IMP-80: origin/personal 7f37c1d1c5 not contained | delivery must integrate and run strict; not a ticket-mode failure or waiver |
| V4-clone | throwaway source clone, local object alternate only | git clone -q --shared --no-checkout --single-branch --no-tags -b codex/autobyteus-808-api-e2e /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e /private/tmp/ab808w | A | Pass | V4-clone.log exit 0 | see header |
| V4-checkout | reviewed code | git checkout --quiet --detach b107081ab4 | W | Pass | V4-checkout.log exit 0 | see header |
| V4-deps | reuse IMP-72 prerequisites, no install | env -i HOME=/Users/normy PATH=<PATH> bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round6/V4-deps.sh /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-share-any-folder | W | Pass | V4-deps.log exit 0 | see header |
| V4-build | server build from source including built-in agent smoke, IMP-72 prerequisites | env -i HOME=/private/tmp/ab808t/home-SKL PATH=<PATH> USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t COREPACK_HOME=/private/tmp/ab808t/corepack COREPACK_ENABLE_NETWORK=0 npm_config_offline=true npm_config_manage_package_manager_versions=false pnpm -C autobyteus-server-ts run build:full | W | Pass | V4-build.log exit 0 | see header |
| CEL-01 | contract 5 newer, contract 4 refusal states | env -i HOME=/private/tmp/ab808t/home-SKL PATH=<PATH> USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t COREPACK_HOME=/private/tmp/ab808t/corepack COREPACK_ENABLE_NETWORK=0 npm_config_offline=true npm_config_manage_package_manager_versions=false RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=/private/tmp/ab808t/CEL pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-engine-live.e2e.test.ts -t CEL-01 \( --no-watch --reporter=verbose | W | Pass | CEL-01.log exit 0 | CEL-01 only; nonselected live cases not claimed |
| CEL-01 refusal evidence | unavailable, unsupported and off | preceding command | W | Pass | CEL-01.json: newer AutoByteus before Install at contract 5, offered at 4 when compatible, failed install and off, hostDockerCalls [], records 0 | isolated node, no real VM; 12 unselected |

### Post-repository confidence — API-REV-006

| Category | Score | Basis |
|---|---:|---|
| Requirements and AC | 90% | DR-003 old apps proven; real final-pair start missing. |
| Changed-boundary directness | 90% | Tagged availability code and CEL-01 vs real test server but only stand-in packages. |
| Integration realism | 90% | Test catalog and parser proven; VM and image evidence still from earlier contract. |
| Environment and fixtures | 95% | Built reviewed server, new private settings, no product release. |
| Failure and recovery | 95% | Negative version, install and off cases; R3 recovery behavior unchanged. |
| User surface | 95% | Prior actual panels and 289 merged specs; CR-10 is a pure relocation. |
| Durable regressions | 95% | Parser, packer and test fixtures updated and reviewed; no need to embed released tags in routine CI. |

**92.9% (650/7)**. Broader validation **Required**. A check of the extension description alone would have missed DR-003. The actual host must discover and install the exact package through its verified loopback catalog and use it to create a computer with narrow mounts.

**Environment V4.** W, isolated HOME under D, fresh data root and test-owned engine under S/tests/.tmp. TestExtensionCatalog and EngineTestNode from the SKL suite; current pinned files in /private/tmp/ab808d, no old-pin or node image needed. A scripted AGY agent creates one plain computer from the pinned desktop digest and uses its two added folders. Actual guest and container, no host Docker or provider. Product Destroy and Remove, then inspect teardown and processes and dispose of owned scratch by exact path.

### Cases — API-REV-006 final pair

| ID | Coverage | Command | Environment | Result | Evidence | Notes |
|---|---|---|---|---|---|---|
| MERGE-pins | DEC-040 current engine pins only | env -i HOME=/private/tmp/ab808t PATH=<PATH> bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round6/MERGE-pins.sh /private/tmp/ab808d | W | Pass | MERGE-pins.log exit 0 | see header |
| SKL-03 | first final-pair attempt | bash SKL-03.sh under V4, exact invocation SKL-03.log | V4 | Probe setup failed after Install | SKL-02-first.json: contract 4, installed, ready, server identical; SKL-03.log: PATCH returned 400 not 200; SKL-cleanup-first.json | temporary inputs path outside HOME or other disks, 400 is correct under REQ-014. No start claim. Retry using the approved test disk, checking both refusal and grant. |
| SKL-03-r2 | SR-027 verified version 4 Install plus real start | env -i HOME=/private/tmp/ab808t/home-SKL PATH=<PATH> USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t COREPACK_HOME=/private/tmp/ab808t/corepack COREPACK_ENABLE_NETWORK=0 npm_config_offline=true npm_config_manage_package_manager_versions=false RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_PACKAGE=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions/computer-engine COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=/private/tmp/ab808d COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=/private/tmp/ab808t/SKL-r2 bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round6/SKL-03-r2.sh | V4 | Pass | SKL-03-r2.log exit 0 | focused SKL-02/03 using checked-in suite setup; see JSON receipts |
| SKL-02 | current app + package offered and installed | SKL-03-r2.sh via SKL prefix, TestExtensionCatalog → extensions(refreshCatalog:true) → installExtension → settledExtension | V4 | Pass | SKL-02.json: verified, notInstalled, notAvailableReason null → installed, ready, enabled. provides computer-engine. Installed contractVersion 4, sameServer true | SHA-256 matches X/server part, version 1.0.0. No changed pins. |
| SKL-01-access | resolve the temporary setup refusal | same session, PATCH each of two added folders | V4 | Pass | SKL-01-access.json: temporary 400 SHARED_FOLDER_NOT_WRITABLE_HERE, disk 200 writable true | confirms the first expectation was wrong; no product issue |
| SKL-03 mounts | AC-004/005 | same session, create_computer, findmnt in guest, listings and marker search, guest root writes and remount, run_in_computer, guest CLI inspect | V4 | Pass | SKL-03.json: mounts = expected (4), broadRootsAbsent true, MARKERS 0, touch=1 remount=0 touch-after=1, hostOwned true | real plain computer cmp_cb36423bc0, 128674 ms to ready incl image, no real model |
| V4-cleanup | teardown | destroy_computer, guest CLI filtered ps, removeExtension, harness teardown, process/path checks, /usr/bin/trash by exact name | V4 | Pass | SKL-03-cleanup.json: listed 0, containers empty, machineFolder false, no host Docker calls. SKL-cleanup.json, V4-cleanup.log: no machine processes, disk gone | active scratch gone; Trash not emptied |

### Acceptance-Criteria Proof — API-REV-006 (current)

The API-REV-003 full table, API-REV-004 ownership and API-REV-005 Open and peer-path deltas stand except for the engine-version boundary below. Earlier runs with a version-3 engine are not proof that the final app accepts one.

- **DR-003, SR-027 / DEC-045, REQ-012 C-2.** The delivery reproduction of 7990933 found that released beta.6…8 accepted a version-3 engine then sent no mountPoint. IMP-70 proves each released tag sees the new version-4 package as newerAutoByteus before Install. IMP-71/73 cover rejecting the role at 3 and accepting it at 4. CEL-01 verifies the too-new refusal at 5. On the final pair, SKL-02.json and SKL-03.json prove the newly built host discovers and installs the unchanged package from the test catalog and starts it through the real computer service. No use of the broad-root contract or guessed mount point.
- **AC-004 proven.** SKL-03.json: the complete virtiofs list from findmnt has exactly four targets. Under /host/w are the test home's AutoByteus-Shared, the node data root's computers directory, and the test disk's inputs. Under /host/r is alpha. UID 0 failed both writes to alpha even though remount returned 0; neither file appeared on the Mac. The actual container had only alpha, inputs and its workspace as binds. It read alpha but could not write, and wrote the expected contents to inputs; the file belonged to the Mac user.
- **AC-005 proven.** The guest has no /Users, /Volumes or /private roots. In the corresponding /host trees the only home and data entries are AutoByteus-Shared and computers. Only alpha and inputs appear under their respective parents. A search from guest root under /host saw zero unlisted markers placed in the test home, data root, fixtures and test disk. See visible, broadRootsAbsent, mounts and actualBinds in the same receipt. This is the Mac engine; AC-012 **moved to the Linux build's gate (DEC-041)**. Linux must use contract 4.
- **Other AC and recovery.** No new field in persisted data and no migration. IR-008 changed the role constants and version checks, not the C-2 request shape in this app or the engine's behavior (X server diff comments only). CR-9 changes only the failure log, not state or retry; CR-8 is a comment, CR-10 an import relocation. R2 stale mount recovery and R3 failed Update plus retry, disk identity, files and login proof remain valid. R4 actual agent/application access and R5 browser evidence exercise unchanged behavior. Reuse by impact, not a claim that those runs used the final package. DEC-040's separate founder-authorized Mac package gate remains before personal, including install, CEL-03, CMP, owner-created /opt test folder and native checks as explained in R3.

### Final confidence and disposition — API-REV-006

| Category | Repository | Final | Evidence and remaining limit |
|---|---:|---:|---|
| Requirements and AC | 90% | 95% | Released-tag results and actual contract-4 pair close the missing case. Final Mac, Linux gates distinct. |
| Changed-boundary directness | 90% | 95% | App offer, installed description and hash, real boot and four actual mounts. Released tags checked through their own readers, not installed. |
| Integration realism | 90% | 95% | Actual service, guest and computer. Loopback catalog and scripted evaluator, not an external publication. |
| Environment and fixtures | 95% | 95% | Exact pair, test disk and checked downloads. First invalid write expectation corrected and both outcomes then measured. |
| Failure and recovery | 95% | 95% | Version refusal, real RO enforcement even after remount and clean removal. R-6/R-7 causes remain unknown; no new timeout. |
| User surface | 95% | 95% | Prior real panel and shell plus current specs; no new native install or owner interactions. |
| Durable regressions | 95% | 95% | Core/packer tests and current CEL fixture. Exact four-share catalog check is a ticket probe, not CI. |

Equal weights **92.9% → 95.0% (665/7 final)**. Broader validation **Required, completed**. No critical unproven behavior in this API gate. One setup error resolved (no product failure); no evidence decision pending. No background work. Logs normalized for ANSI and trailing whitespace; value-free receipts only.

**Durable coverage:** no API/E2E additions, edits or removals in this round. IR-008 changed the formerly reviewed server tests/e2e/computers/computer-engine-live.e2e.test.ts (too-new fixture 4 → 5) and helpers/test-engine.ts (engine stand-in 3 → 4), reviewed CRR-013; CEL-01 ran against both. Other API paths per Durable Coverage Changed and API-REV-005 unchanged. Request proportional review of this delta and the cumulative evidence, reusing CRR-012. No new compatibility path.

## Latest Authoritative Result

**API-REV-006: Pass, 95%, Large / High, reviewed.** b107081ab4, extensions eeb89b5, skills c30007e. DR-003's API checks complete. CR-8/9/10 resolved, CR-11 remains Low (three stale documentation headers). Strict module cycles after integration of the newer base and the final owner gate stay with delivery. No approval to merge, sign, publish or release.
