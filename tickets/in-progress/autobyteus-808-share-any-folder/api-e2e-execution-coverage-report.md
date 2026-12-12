# API/E2E execution coverage report — autobyteus-808

## Round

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

## Latest Authoritative Result

**Fail**, F-808-1. Local Fix recommended (implementation engineer) subject to focused failure-origin review by code reviewer. AC-004/006 recovery mismatch, AC-021/023 inconsistent startup; open proof listed above. DEC-040 requested and decided 2026-12-12, no pending environment decision. /opt and final Mac gate need founder, Linux proof external, no waiver. Do not deliver.
