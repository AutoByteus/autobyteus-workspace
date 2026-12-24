# API/E2E Execution Coverage Report: autobyteus-834 (Shared File System)

**Result: Fail** (round 3). Confidence **72.6%**. With the signed, notarized app and macOS's protection on, SR-013's fix
for "Don't Allow" gets the folder away but does not end the connection: **Disconnect still fails**. Network drives are
now refused with the designed sentence everywhere tried (delivery's N1-B is closed).

## Findings (round 3)

All three need a Mac whose user answered "Don't Allow" to macOS's network-volume question. Nothing was stood in: the
answer was clicked in macOS's own window, the buttons were pressed on the app's own page.

### F-01 — While macOS refuses the folder, Disconnect and Dismiss fail and the row stays (AC-013; delivery's N1-A)

- Cases: E35, E35b (two fresh refusals), E38 (after a restart), E39 (after a kill), E41 (Dismiss). Reality checks: Passed.
- Sequence: Connect → "Don't Allow" → Disconnect (or, after the storage computer stopped sharing, Dismiss).
- Expected: the connection is gone and the row offers Connect again.
- Observed: `umount -f` is denied; `diskutil unmount force` takes the folder away (0.07 to 0.12 s, empty and locked, so
  REQ-009 holds); then macOS refuses to remove the empty folder: kernel `AutoByteus deny(1) file-write-unlink`, log
  `disconnect failed: EPERM: operation not permitted, rmdir '/Volumes/autobyteus-files/projects'`. The row shows
  "Connecting…" and "It didn't work. View log has the details." with **no Disconnect button**; nothing retries.
- How often: 7 of 7 presses in sessions where macOS had refused the unmount (6 Disconnect, 1 Dismiss).
- A restart does not help: the connection is restored, refused again, and Disconnect fails again (E38).
- Ways out found: allow it in System Settings, then Disconnect works (E40); or Remove the extension (E37).
- When it does not happen: macOS does not always refuse the unmount. It refused it after a fresh "Don't Allow" and for
  a connection restored at app start; it allowed it for a connection made with Connect after a restart
  (`R3-mac-every-unmount.log`). There Disconnect works at once (link cut, then Disconnect: 36 ms).

### F-02 — Turn off then on, or a kill: the page says the storage computer cannot be reached (AC-014)

- Cases: E36, E36b, E39. Reality checks: Passed.
- Observed: after the disk service took the folder, macOS also refuses the next mount on it
  (`mount_nfs deny(1) file-mount`); the extension retries every second and the page says "Not reachable … Agents working
  in it get errors until office is back; it reconnects by itself". The storage computer is up the whole time.
- How long: in the two Turn off → on runs it lifted by itself 40 s and 37 s after the unmount, and the row then said
  "Not allowed by macOS". After a kill: 30 refused mounts in 30 s, then I pressed Disconnect. After a failed Disconnect
  it was still refused 185 s after the unmount (`R3-mac-denied-episodes.log`).

### F-03 — Turn off and Remove take 5.1 to 5.3 s, with the storage computer up (AC-013: within 5 s)

- Cases: E36 (5.25 s), E36b (5.27 s), E37 (5.13 s). Disconnect takes 0.07 to 0.12 s, quit under 0.8 s.
- DEC-834-26's 10 s is for a connection that has just ended; here it had not.
- Likely cause, from reading the code (not instrumented): before the extension's `stop()` the node ends its streams
  (`autobyteus-server-ts/src/compositions/build-studio-server.ts`: `onStopping(({ id }) => …endExtensionStreams(id))`,
  autobyteus-770). So SR-013's "unmount before the stream ends" cannot happen on Turn off and Remove; the door then holds
  calls for its 5 s and macOS's disk service waits. The log shows that 5 s wait (`R3-E36-turn-off-from-refused.log`,
  `R3-E37-remove-from-refused.log`). Disconnect, where the extension ends the stream itself, does not wait.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`, "Round 3"
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-003`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 3; source review pass CRR-009 on IR-006 from `/code_reviewer`
- Prior round reviewed: API-REV-002 (Pass, 94.6%)
- Base merged since the prior round: the reviewer states all three branches contain their targets. No AutoByteus code
  changed for IR-006; the changed lines (extensions, file server) run only on an unmount and on the folder check.
- Deviations from the investigation's plan, and why: E35b (a second fresh refusal) and E36b (Turn off and on from a
  fresh refusal) were added to make sure of F-01 and F-02; Dismiss was pressed inside E41, a reinstall inside E37.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/evidence/api-e2e/` (round 3: `R3-*`, scripts in `round3-scripts/`)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: not reached (result is Fail: failure-origin review)
- Proportional test-code review decision: none (no durable test changed this round)

## Tested Builds And Environments

Round 3 commits: extensions `b56bb72`, file server `3842a84`, AutoByteus the published beta `1.5.21-beta.5`
(tag `480382a1bb`; the ticket branch at `9f66a15899` differs from it only outside the node). Rounds 1 and 2: below.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-8 | round 3 | macOS 26.6.2 arm64 virtual machine (the connecting computer), **System Integrity Protection on, Gatekeeper on** | the published, signed and notarized `AutoByteus_personal_macos-arm64-1.5.21-beta.5.dmg` (sha256 `3993712e…`), installed to `/Applications`, started with `open` | Its own throwaway home and data. Added: the address and key of my test extension list, the file-server download address, the test network as allowed, and a debugging port. Permission reset with `tccutil` between cases |
| ENV-9 | round 3 | two Ubuntu 24.04 arm64 virtual machines, kernel 7.0.0-44 (`office` stores, `laptop`) | the released `autobyteus-server-1.5.21-beta.5-linux-arm64` package, Node 22 | Each under `env -i` with its own data folder; computers joined through a forwarder on the virtual bridge; real CIFS, NFS, SSHFS servers on `laptop` |
| — | extensions `b56bb72`, file server `3842a84` | built on this Mac from fresh clones | extension packed (sha256 `46d42f4b…`), both file-server programs | Offered as a test extension list signed with a throwaway key |

Rounds 1 and 2 (ENV-1 to ENV-7) are as in API-REV-002 (this file at `7e0279c5af`).

## Cases

Evidence paths are inside the evidence folder. Press = a click on the app's own page; times are on the machine's clock.

### Run or reused in round 3

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R13 | AC-001, 013 | extension | Reused: IMP-49 | — | Pass | `IMP-49-extensions-fresh-start.log` (in `evidence/`) | `# pass 166`, `# fail 0` | Same commit; its pack hash equals mine |
| R14 | AC-001 | file server | Reused: IMP-48 | — | Pass | `IMP-48-file-server-go.log` (in `evidence/`) | `-race` `ok` for all packages | Same commit |
| R15 | UC-002 | packaging | pack, build, sign a test list from fresh clones | — | Pass | — | — | Inputs of this round |
| E34 | UC-002; AC-006 | signed app | install the app and the extension, pair, Connect, one Mac password | ENV-8, 9 | Pass | `R3-E35-01-question.png` | macOS: "“AutoByteus” would like to access files on a network volume." | |
| E35 | UC-005; AC-013 | signed app | "Don't Allow", Disconnect | ENV-8 | **Fail** (F-01) | `R3-E35-disconnect-while-refused.log`, `R3-E35-02..04*.png` | `file-write-unlink`, `disconnect failed: EPERM` | Unmounted +119 ms |
| E35b | same | signed app | the same, from a reset permission | ENV-8 | **Fail** (F-01) | `R3-E35b-02-second-fresh-refusal-disconnect.png`, `R3-mac-watch.log` | "Connecting… It didn't work" | Unmounted +92 ms |
| E36 | UC-005; AC-013 | signed app | "Don't Allow", Turn off, Turn on | ENV-8 | **Fail** (F-02, F-03) | `R3-E36-*.log`, `R3-E36-*.png` | `queued solicitation` then success 5 s later; "Not reachable" | Folder empty, locked after Turn off |
| E36b | same | signed app | the same, from a reset permission | ENV-8 | **Fail** (F-02, F-03) | `R3-E36b-04-page-after-on.png`, `R3-mac-denied-episodes.log` | `denied mounts x33 … mounted at 20:25:26` | Turn off 5.27 s |
| E37 | UC-005; AC-013 | signed app | "Don't Allow", Remove; install again, Connect | ENV-8 | **Fail** (F-03); Remove itself works | `R3-E37-remove-from-refused.log`, `R3-E37-*.png` | 20:02:30.469 queued, 20:02:35.506 success | Empty locked folder stays (as designed); reinstall 45 s later removed it and connected |
| E38 | UC-005, 006; AC-013 | signed app | "Don't Allow", quit from the menu, start, Disconnect | ENV-8 | **Fail** (F-01); quit passes | `R3-E38-*.png`, `R3-mac-watch.log` | mount gone under 0.8 s at quit; `EPERM` after | |
| E39 | UC-006; REQ-009 | signed app | refused and mounted, `kill -9` all its processes, start | ENV-8 | **Fail** (F-01, F-02); old mount cleared | `R3-E39-killed-then-started.log`, `R3-E39-02-page-after-kill-and-start.png` | unmounted 9 s after start, then `file-mount` denials | |
| E40 | UC-005; AC-013 | signed app, System Settings | refused, allow Network Volumes, "Later", Disconnect | ENV-8 | Pass | `R3-E40-*.png`, `R3-mac-watch.log` | "Connected", then folder gone +42 ms | macOS offers Quit & Reopen; not needed |
| E41 | UC-004, 005; AC-013, DEC-834-26 | signed app, storage computer | Mac refused: Stop sharing (3 runs); link cut, Disconnect | ENV-8, 9 | Pass for the times; Dismiss fails (F-01) | `R3-mac-watch.log`, `R3-mac-every-unmount.log`, `R3-E41-*.png` | gone 5.19 s, 1.10 s, 1.08 s after Stop; link cut 36 ms | The 5.19 s run is the one where macOS refused the unmount |
| E42 | UC-005; AC-013 | signed app | "Allow" (asked at start), Disconnect | ENV-8 | Pass | `R3-E42-*.png` | gone +33 ms, record `[]` | |
| E43 | UC-005; AC-013 | Linux connected computer | connect, compare bytes, Disconnect | ENV-9 | Pass | `R3-E43-linux-disconnect.log` | `mount gone +21 ms`; same hash on both | |
| E44 | UC-001; REQ-001, AC-001 | signed app's page | Share on SMB and NFS (whole drive, subfolder, link), en and zh-CN, with a name fault; disk image | ENV-8 | Pass | `R3-E44-mac-network-drives.log`, `R3-E44-*.png` | "is on a network drive" / 位于网络磁盘上 | Also while the app was refused |
| E45 | UC-001; REQ-001 | Linux node, its page actions | CIFS, NFS, SSHFS, link; second local disk | ENV-9 | Pass | `R3-E45-linux-network-drives.log` | `"code":"networkDrive"` for all six folders; `"state":"ok"` for the local disk | |

At the end the two files on the storage computer had their first times, and no mounted token or file name was in the
nodes' logs (`R3-end-state-and-logs.log`).

### Still standing from round 2

The IR-006 changes run only on an unmount and on the folder check; E42 and E43 repeated the normal Disconnect.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R11 | AC-009, the door's rule (CR-009) | file server | the reviewer's case added to `internal/door/repeated_test.go`; `go test ./...`, `-race`, `vet`; the condition removed in a scratch copy | ENV-7 | Pass | `R11-door-test.log` | with the condition removed: `--- FAIL: TestAnAnswerAskedBeforeAChangeIsNotRepeated`, `call 3 was answered by the door` | Committed `dc633cd` |
| R06 | AC-001 to 007, 013 | extension | Reused: IMP-40 | — | Pass | — | — | Same commit `445864b` |
| R07 | AC-008 to 013 | file server | Reused: IMP-39 | — | Pass | — | — | Same commit `b8a0b9b`, includes amd64 under Rosetta |
| R12 | merge | repository | Reused: IMP-41 | — | Pass | — | — | Only ticket files after `36575baa5d` |
| R02 | server logic | unit | Reused: IMP-42 | — | Pass | — | — | Same |
| R03 | AC-003, 020, 021 | built server e2e | Reused: IMP-43, IMP-44 | — | Pass | — | — | Same |
| R05 | AC-014, 015, 019 | web specs | Reused: IMP-45 | — | Pass | — | — | Same |
| E00 | UC-002 | production install | `install.sh` then start, three VMs | ENV-6 | Pass | `R2-E00-production-install.log` | `install --frozen-lockfile --prod`; `"status":"ok"` from each node | |
| E01 | UC-001, 002; AC-001, 006 | pages on real nodes | install, share, one step, connect | ENV-6 | Pass | `R2-E01-share-connect.log`, `R2-E01-mac-password-window.png` | `office share: {"name":"projects","state":"ok","computers":["laptop","mac"]}`; Mac mount `acregmin=0,acregmax=0,acdirmin=3` | One password on the Mac; laptop on kernel 6.8 |
| E27 | UC-003; AC-009, DEC-834-21, AR-016 | Mac mount against savers on Linux and on the storage disk | 4 ways of saving × 3 things done before × 2 ways of saving the edit × 8 waits, per saver | ENV-6 | Pass | `R2-E27-mac-edit-after-save.log`, `E27-mac-edit-script.py` | waits from 0.05 s: `'0.05': 0, '0.1': 0, '0.5': 0, '1.0': 0, '2.0': 0, '2.9': 0` removed, both savers; control with old options `other computer's line removed: 4` | Under 0.05 s: 16 and 17 of 48 removed (accepted, DEC-834-21) |
| E28 | UC-003; AC-009 (git) | Mac commits right after another computer's | 20 pairs × 3 runs | ENV-6 | Pass | `R2-E28-git-commit-after-another.log`, `E28-git-after-another-script.py` | `second: 0 of 20 commits failed` three times; `41 of 41` | Round 1 had refused commits |
| E20 | UC-003; AC-009 | storage computer, Linux 6.8 and Mac at once, 3 rounds | lock files, one file made by two, save-over and append after a look, git | ENV-6 | Pass | `R2-E20-three-computers.log`, `E20-three-computers-mac-round2-script.py` | `mac: kernel 25.6.0: checks 555, failures 0` (and both Linux, every round); `mac 45` of 200 locks | The Mac contested the locks this time (45, 40, 41) |
| E03 | UC-003; AC-008, QR-002 | Mac mount | same work locally and in the share; times; old against new mount options | ENV-6 | Pass | `R2-E03-mac-files-and-times.log`, `E03-mac-files-script.sh`, `E03-mac-500-files-ab-script.sh` | `output local vs share: same`; `500 small files written in 15.7 s`; `200 MB written in 2.9 s`; `8 KB at a time in 3.5 s` | QR-002 as restated (25 s on a Mac): 12 runs 14.2 to 21.0 s. Old options: 5.0 to 6.2 s. Linux 6.8: 1.29 to 1.33 s. Contents differ only in symlink mode bits (0755 / 0777), as in round 1 |
| E08 | UC-004; AC-010, QR-001 | Mac and Linux connected; storage away 3 s, 14 s, frozen 30 s | calls all the time | ENV-6 | Pass | `R2-E08-storage-away-mac.log` | `frozen 30 s longest call 11.87 s`; `mac saves reported done: 354 \| missing or wrong on the storage disk: 0 []` | |
| E09 | UC-004; AC-011 | disk pulled under the share, Mac connected | `scsi_debug` disk | ENV-6 | Pass | `R2-E09-pulled-disk-mac.log` | `first error 0.31 s after the pull`; `entries left under the mount point on the system disk: 0`; `connected 8.5 s after the disk was put back` | |
| E21 | UC-003, 004; AC-021 (macOS) | Mac node and Linux node both ways; real agent | blocking calls, frozen storage | ENV-6 | Pass | `R2-E21-mac-node-thread.log` | `"errors":0` both ways, `"list":191.1` ms longest; frozen: `longest 11.6 s`; `e21/answer.txt on the storage computer: heliotrope` | |
| E29 | UC-002; AC-004, 005; REQ-002 | a second account on the Mac | loops from both accounts | ENV-6 | Pass | `R2-E29-mac-other-account.log` | `"read EACCES": 1469` for uid 502 beside `"read ok": 1052` for the owner | The door's repeated answers give nothing to another account |
| E30 | UC-003, 004; AC-015, 022 on the phone | paired phone app | new run in the share folder, real agent, storage off | ENV-6 | Pass | `R2-E30-phone.log`, `R2-E30-05-new-run-in-share.png`, `R2-E30-08-agent-done.png`, `R2-E30-09-storage-off.png` | `on the storage computer e30/answer.txt: tamarind`; `“projects” on office can’t be reached. Check that it is on and connected, then try again.` | No shared group in the phone app (Observations) |
| E31 | AC-003; NAS-99 to NAS-101 | real joined nodes | signed requests with a node's own key; other credentials; un-pair from either side | ENV-6 | Pass | `R2-E31-node-access.log`, `R2-E31-unpair-open-share.log`, `round2-scripts/e31*.mjs` | own: `message 200 {"accepted":true`, `stream 101`; teammate: `NOT_AN_OWN_NODE` on both; no credential `401`; owner and phone `403`; `unmounted after 1.3 s` | A program already in the folder gets EIO, no data, after 61 s (listing) and 121 s (read): FU-834-10 |
| E32 | UC-003; AC-009, AR-014 | real Claude agent on the Mac | it reads a file, waits, the laptop changes and commits it, it edits and commits | ENV-6 | Pass | `R2-E32-mac-agent-edit-and-commit.log`, `R2-E32-mac-agent-chat.png` | `the agent saved 3.4 s after the laptop's save`; `owner: mac-agent\|status: checked\|reviewed-by: laptop`; `mac agent,laptop,init` | The agent chose to read again before editing |
| E33 | design: never in a log | logs of the three nodes | searched on each node | ENV-6 | Pass | `R2-E33-node-logs.log` | `mounted door tokens: 1, lines holding one: 0`, `lines holding the owner credential: 0`, `lines holding the provider pass: 0`, on all three | The 8 Mac lines "naming e27" are a session id |

### From round 1, still standing

Run in round 1 and not repeated. The later changes do not reach what they prove: SR-010 changes only the Mac's mount
options and what the door repeats on macOS (Linux: nothing), and the merged base changes pairing addresses and the phone
list (rechecked by E31 and E30). Commands and key lines are in API-REV-001's report (this file at `664281b8b4`)
and the logs named.

| Case ID | Criteria | What it covers | Result | Evidence Files |
| --- | --- | --- | --- | --- |
| R04, R09, R10 | union with the old base | server integration, gated Codex setup, browser probes | Pass | `R04-*.log`, `R09-*.log`, `R10-*` |
| E02 | AC-009 | two Linux kernels and the storage computer at once | Pass | `E02-three-computers.log` |
| E04 | AC-022 | Claude and Codex agents, storage away | Pass | `E04-agents-storage-away.log` |
| E05, E05f, E24 | AC-012 | restarts, force-kills, power cut, helper crash (Linux and macOS) | Pass | `E05a-*` to `E05e-*`, `E05f-helper-crash.log`, `E24*` |
| E06 | CR-003 | storage computer's clock off | Pass | `E06*.log` |
| E07, E07h | AC-013 | Disconnect, Turn off, Stop sharing, Remove, quit | Pass | `E07*` |
| E10 to E12 | AC-016, 017, 022, 023 | files by reference, skills, extension off or unloadable | Pass | `E10*`, `E11*`, `E12*` |
| E13 | AC-018, 021 | the node's main thread, 1 GB copy | Pass | `E13-node-main-thread.log` |
| E14, E25 | AC-003 to 005 | token, traffic capture and change, listening sockets | Pass | `E14-security.log`, `E25-mac-ports.log` |
| E15 | AC-007 | the Linux root helper refuses 34 of 34 | Pass | `E15-helper.log` |
| E16 | AC-019 | the NFS guide is gone | Pass | `E16-*` |
| E18 | N-8 | through a real network program's relay | Pass | `E18-relay.log` |
| E19 | AC-006, 007 on macOS | password window, restart and reboot on the Mac | Pass | `E19-macos.log` |
| E22, E23 | AC-011, 017 on macOS | Mac stores, disk forced out; agent skill | Pass | `E22*`, `E23*` |
| E26 | x86-64 | Go tests of the x86 builds (round 2: R07) | Pass | `E26-*.log` |

## Acceptance-Criteria Proof

| ID | Critical | Proven By Case IDs | Result | User-only or accepted part: what was tried |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | E01, E09, E22, R06, R07, E44, E45 | Proven | |
| AC-002 | No | R02, R05, R06 | Proven | Unit and component tests only; no real container or Windows run |
| AC-003 | Yes | E14, E31, R03 | Proven | |
| AC-004 | Yes | E14, E29 | Proven | |
| AC-005 | Yes | E14, E25, E29 | Proven | |
| AC-006 | Yes | E01, E05, E19, E34 | Proven, now also with the signed app (protection on) | |
| AC-007 | Yes | E15, E19, R06 | Proven | |
| AC-008 | Yes | E03, E19, E26, R07 | Proven | |
| AC-009 | Yes | E20, E27, E28, E32, E02 | Proven, with DEC-834-21's limit | Edits begun less than 0.05 s after another save: measured, can remove it and can leave a NUL byte; accepted |
| AC-010 | Yes | E08, E18, E19 | Proven | |
| AC-011 | Yes | E09, E22 | Proven | |
| AC-012 | Yes | E05, E05f, E24, E39 | Proven (no dead mount stays) | On a Mac that refuses, after a kill the page shows a wrong state for a while (F-02) |
| AC-013 | Yes | Proven parts: E07, E38 (quit), E40, E41, E42, E43. Failing: E35, E35b, E36, E36b, E37, E38, E39 | **Not Proven: fails on a Mac that refuses** (F-01, F-03) | A program standing in an ended folder gets its errors after up to 180 s (FU-834-10) |
| AC-014 | No | R05, E01; Reused: IMP-15 | **Not Proven for a Mac that refuses** (F-01, F-02) | Elsewhere as in round 2; I did not compare VIS-01 to VIS-64 image by image |
| AC-015 | No | R05, R10, E04, E21; Reused: IMP-15 | Proven | |
| AC-016 | Yes | E10, R02 | Proven | |
| AC-017 | Yes | E11, E23 | Proven | |
| AC-018 | No | E13 | Proven | |
| AC-019 | No | E16, R05 | Proven | |
| AC-020 | Yes | R03, R04, R05; Reused: IMP-40, 43 | Proven | |
| AC-021 | Yes | E13, E21 | Proven | |
| AC-022 | Yes | E04, E12, E30, R02 | Proven | |
| AC-023 | Yes | E12, R02 | Proven | "Updated" by unit test and code, not run live |
| QR-002 | — | E03 | Met as restated (DEC-834-23) | Measured in VMs on a loaded Mac, 0.5 ms ping |
| N-1 (design; blocks release) | Yes | E34 to E42 | **Fails** (F-01 to F-03) | Run by me with the signed app and protection on, in a virtual machine: macOS asks for network volumes; Allow, Don't Allow, allow later. The external-disk question stays unchecked (DEC-834-25, accepted) |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 50% | AC-001 and the rest of AC-013 pass; AC-013 fails on a Mac that refuses (F-01, F-03) | — | The fix |
| Changed-boundary execution directness | 50% | 98% | the signed app, macOS's own question and denials | SIGKILL stands for a crash | — |
| Cross-boundary integration realism and mock gap | 50% | 95% | real disk service, real network drives, two real kernels | a forwarder, not the user's network; a test extension list | The published list |
| Environment, configuration, identity, and fixture fidelity | 50% | 95% | notarized app, protection and Gatekeeper on, released node package | virtual machines only | — |
| Failure, edge-case, lifecycle, and recovery evidence | 50% | 50% | Turn off, Remove, quit, kill, allow later, Stop sharing, link cut | recovery fails (F-01, F-02); why macOS refuses the unmount in some sessions only is not known | — |
| User-surface, browser, and desktop-shell confidence | 50% | 50% | the packaged app's page | a stuck row and a wrong state (F-01, F-02) | — |
| Durable regression coverage quality and relevance | 70% | 70% | 166 extension tests, Go tests | they stand in for macOS and pass while the real system does otherwise | Make the stand-in refuse `rmdir` and `mount` after a disk-service unmount, and end the streams before `stop()` as the node does |

- Overall post-repository confidence: **56.4%**
- Overall final confidence: **72.6%**
- Calculation method: simple average of the seven categories.
- Every critical acceptance criterion directly proven: `No` (AC-013)
- Any final applicable category below `90%`: `Yes`
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: F-01 to F-03.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (done)
- Execution mode: `Worker or Distributed`, `Browser` (the app's window), `Lifecycle`
- Gap addressed: the implementation ran this only with protection off and the refusal stood in. Every finding here
  needs the real refusal.

## Desktop Application Validation

- Approach: the published signed app installed and run inside a throwaway macOS virtual machine; its window driven over
  Chromium's debugging port, macOS's own windows over the machine's screen (VNC).
- Effect on any already-running desktop application: `None` (nothing ran on this Mac's desktop)
- Not directly proven: macOS's question for a real external disk (DEC-834-25, accepted).

## Persisted-Data Transition Checks

- Approved decision: new records only; no existing record changes. Nothing changed here since API-REV-001 (E05).
- Version-specific or compatibility branch observed: `No`

## Compatibility / Legacy Scope Check

- Requirements or design introduce or tolerate backward compatibility: `No`
- Compatibility-only behaviour observed: `No`
- Durable coverage for compatibility behaviour: `No`

## Durable Coverage Changed In The Codebase

- Added, updated or removed this round: `No`
- Round 2's added test stays (file server `dc633cd`), reviewed in `api-e2e-test-review-report.md`.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Published extension list | my own list, signed with a throwaway key, served on each machine | the new extension is not published | the publishing step itself is delivery's |
| Network between computers | plain forwarder on the virtual bridge | the virtual machines are isolated | not a real slow or lossy network |
| NAS | Samba, NFS and SSHFS servers on my own Linux machine; macOS's own NFS export | none here | a real NAS is not tried |
| Round 1 and 2 stand-ins (desktop shell, model endpoint, disks, phone, x86-64) | as in API-REV-002 | — | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| VMs `e834-a`, `e834-b` | Yes | stopped and deleted by name | gone |
| VM `e834-n` (macOS, protection on, the signed app installed) | Yes | test mounts and NFS export removed, app quit, shut down, **kept for the re-check** | stopped; delete with `~/.cache/mac-vm-834/t.sh delete e834-n` |
| VMs `linux-c`, `linux-d`, `mac-c` | No | left | — |
| Forwarders, SSH tunnel, caffeinate | Yes | stopped by their recorded process ids | gone |
| SSH key, clones, downloads and test builds under `~/.cache/e834-api/` | Yes | removed | left: scripts, screenshots, logs (76 MB) |
| This Mac's apps, nodes and drives | No | untouched | |

## Observations (Not Failures)

- While macOS's question was still open at app start, the page already said "Connected" (E42).
- macOS also asks "Allow “AutoByteus” to find devices on local networks?" at first use of the local network. It is not
  this ticket's question; refusing it was not tried.
- A link on the Mac's own disk into a network drive was not tried while the app was refused.
- After Remove, the empty locked folder stays until the extension is installed again (design: removed at Disconnect).
- Carried from round 2: the phone app has no Shared File System group; CR-010's doc line; symlink modes on a Mac; late
  errors in an ended share (FU-834-10).

## Latest Authoritative Result

- Result: `Fail`
- Failing: F-01 (E35, E35b, E38, E39, E41), F-02 (E36, E36b, E39), F-03 (E36, E36b, E37); AC-013 not proven, AC-014 not
  proven for a refused Mac.
- Criteria accepted or only for the user: DEC-834-25 (external disk question), DEC-834-21, DEC-834-23; a real x86-64
  computer, his Tailscale account, a slow network, a real phone.
- Evidence decisions requested: none open.
- Preliminary classification and recommended owner: `Design Impact`, Solution Designer. SR-013 assumes that once the disk
  service has taken the folder, Disconnect completes, and that a refused folder is unmounted before its stream ends.
  Neither holds: macOS then refuses `rmdir` and `mount` on that folder, and the node ends streams before `stop()`. Part
  of F-01 may be a bounded change (do not fail Disconnect when only the empty folder cannot be removed), but what then
  happens to that folder and the next mount needs a design decision.
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review)
