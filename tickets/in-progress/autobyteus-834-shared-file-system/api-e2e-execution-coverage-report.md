# API/E2E Execution Coverage Report: autobyteus-834 (Shared File System)

**Result: Pass** (round 4). Confidence **95.6%**. With the signed, notarized app and macOS's protection on, a Mac whose
user answered "Don't Allow" can now end its connection: Disconnect, Dismiss, Turn off, Remove, Stop sharing and quit
all completed, and allowing it later reconnects by itself. The three findings of round 3 are resolved.

## Findings (round 4)

No failing case. Round 3's findings:

| Finding | What it was | Now | Cases |
| --- | --- | --- | --- |
| F-01 | Disconnect and Dismiss failed on a refused Mac; the row stuck | Resolved: row and record go; the empty locked folder stays and macOS's refusal is only logged (`The empty folder stays: rmdir EPERM`) | E35, E35b, E38, E39, E41 |
| F-02 | After Turn off → on, or a kill, "Not reachable" though the storage computer was up | Resolved: "Not allowed by macOS" with Disconnect, one log line, tried every 5 s | E36, E36b, E39 |
| F-03 | Turn off and Remove took 5.1 to 5.3 s | Accepted limit (DEC-834-27, "about 5 s"): 5.31, 5.28 and 5.10 s | E36, E36b, E37 |

### Unmount times on a Mac that refuses (from the press or call to the folder leaving the mount table)

| Action | Measured | Limit (AC-013) |
| --- | --- | --- |
| Disconnect | 10.7 s once (E35); 0.15, 0.11, 0.12, 0.10 s (E35b, E38, E39, E47) | about 5 s; about 15 s when another program does not answer macOS's disk service |
| Turn off | 5.31 s (E36), 5.28 s (E36b); 0.09 s twice where macOS let `umount` through | about 5 s |
| Remove | 5.10 s (E37) | about 5 s |
| Stop sharing on the other computer | 5.34 s (E41) | about 5 s, normally within 10 s |
| Quit | 0.78 s (E38) | within 5 s |

The 10.7 s run is the accepted case, seen in macOS's log: `PhotosReliveWidget … not responding` 10.7 s after the disk
service was asked, then `unmounted disk … success` (`R4-E35-disconnect-while-refused.log`).

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`, "Round 4"
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-004`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 4; source review pass CRR-011 on IR-007 from `/code_reviewer`
- Prior round reviewed: API-REV-003 (Fail, 72.6%)
- Base merged since the prior round: none in the two changed or served repositories. The AutoByteus ticket branch is
  behind `origin/personal` (reviewer: one conflict in `docs/design-cases.md`); it changes no code of this round and is
  delivery's.
- Deviations from the investigation's plan, and why: E47 was run three times, because macOS let the mount through by
  itself before the switch in the first two; E48's "storage computer off" was also run with a computer that accepts and
  never answers.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/evidence/api-e2e/` (round 4: `R4-*`, scripts in `round4-scripts/`)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: back to `/code_reviewer`, which asked for this validation
- Proportional test-code review decision: none needed from this round (no durable test changed by API/E2E; the
  extension's tests of IR-007 were in the source review, CRR-011)

## Tested Builds And Environments

Round 4 commits: extensions `fc0bbf5`, file server `3842a84`, AutoByteus the published beta `1.5.21-beta.5` (the ticket
branch at `44c1e9ca59` differs from the previous round only in documents).

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-10 | round 4 | macOS 26.6.2 arm64 virtual machine (the connecting computer), **System Integrity Protection on, Gatekeeper on** | the published, signed and notarized `AutoByteus_personal_macos-arm64-1.5.21-beta.5.dmg`, installed to `/Applications`, started with `open` | Fresh node data for this round. Added: the address and key of my test extension list, the file-server download address, the test network as allowed, and a debugging port. Permission reset with `tccutil` between cases |
| ENV-11 | round 4 | two Ubuntu arm64 virtual machines (`office` stores, `laptop`) | the released `autobyteus-server-1.5.21-beta.5-linux-arm64` package (sha256 `53a2e1a9…`, as its release file says) | Each under `env -i` with its own data folder; joined through a forwarder on the virtual bridge |
| — | extensions `fc0bbf5`, file server `3842a84` | built on this Mac from fresh clones | extension packed (sha256 `13e43a0d…`, the same as IMP-54's), both file-server programs | Offered as a test extension list signed with a throwaway key |

Rounds 1 to 3 (ENV-1 to ENV-9) are as in API-REV-002 (this file at `7e0279c5af`) and API-REV-003 (at `25958715a5`).

## Cases

Evidence paths are inside the evidence folder. Press = a click on the app's own page; times are on the machine's clock.
"Refused" = a fresh "Don't Allow", clicked in macOS's own window after `tccutil reset`.

### Run or reused in round 4

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R16 | AC-001, 013, 014 | extension | Reused: IMP-54 | — | Pass | `IMP-54-extensions-tests-and-mutations.log` (in `evidence/`) | `# pass 175`, `# fail 0`, 14 `CAUGHT` | Same commit, from a fresh clone. Its macOS stand-in now refuses `rmdir` and the next mount after the disk service, and ends streams before `stop`, as observed |
| R17 | AC-001 | file server | Reused: IMP-48 | — | Pass | `IMP-48-file-server-go.log` (in `evidence/`) | `-race` `ok` for all packages | Unchanged commit |
| R18 | UC-002 | packaging | fresh clone, `node scripts/pack.mjs shared-file-system --expect-version 1.0.0`; file server built | — | Pass | — | sha256 `13e43a0d…` equals IMP-54's | |
| E50 | UC-002; AC-006 | signed app, Linux | install from the list, share, pair, connect | ENV-10, 11 | Pass | `R4-E35b-01-question.png` | macOS's question after the first Connect | Setup of every case below |
| E35 | UC-005; AC-013, 014 | signed app | refused, Disconnect | ENV-10 | Pass | `R4-E35-disconnect-while-refused.log`, `R4-E35-02-after-disconnect.png` | `pressed …941698`, `not-mounted …952445`; `rmdir EPERM`; `records: []`; "Connect" offered | 10.7 s: Photos widget |
| E35b | same | signed app | refused, Disconnect, Connect at once, Disconnect | ENV-10 | Pass | `R4-E35b-second-refusal-and-connect-again.log`, `R4-E35b-03-connect-again.png` | unmounted +147 ms; `mount_nfs … deny(1) file-mount` every 5 s; one `A connection failed` line; "Not allowed by macOS" + Disconnect; 61 ms | No door program left between tries |
| E36 | UC-005; AC-013, 014 | signed app | refused, Turn off, Turn on, row watched 100 s | ENV-10 | Pass | `R4-E36-turn-off-and-on-refused.log`, `R4-E47b-allow-while-still-refused.log` | `…241530` → `…246836`; row "Not allowed by macOS … Disconnect", never "Not reachable" | Mounts refused from 22:27:26 to 22:29:26 (120 s), then through (`mounted #7`, in the second log) |
| E36b | same | signed app | refused, Turn off and on the moment the switch is free; two more rounds | ENV-10 | Pass | `R4-E36b-off-and-at-once-on.log`, `R4-E36b-02-after-round-1.png` | round 1: disk service `success` 0.66 s after "on" was pressed; rounds 2, 3: `mounted #12`, `#13`, `doors=1`; no `unmounting failed` | In rounds 2 and 3 macOS let `umount` through |
| E37 | UC-005; AC-013 | signed app | refused, Remove, install again, Connect | ENV-10 | Pass | `R4-E37-remove-refused.log`, `R4-E37-03-removed.png`, `R4-E37-05-row.png` | `…684302` → `…689405`; "Not installed"; `no file server program left` | The empty locked folder stayed; the reinstall removed it |
| E38 | UC-005, 006; AC-013 | signed app | refused, quit from the menu, start, Disconnect | ENV-10 | Pass | `R4-E38-quit-then-start.log` | quit `…037947` → `…038722`; after start "Not allowed by macOS"; Disconnect 106 ms | |
| E39 | UC-006; AC-013, 014 | signed app | refused and mounted, `kill -9` all processes, start, Disconnect | ENV-10 | Pass | `R4-E39-killed-then-started.log`, `R4-E39-02-after-start.png` | "Connecting… | Disconnect", then "Not allowed by macOS"; `mounted #17`; folder removed | The start took 9 s to clear the old mount (`umount` waits before macOS refuses it) |
| E41 | UC-004, 005; AC-013 | signed app, storage computer | refused, Stop sharing on the storage computer, Dismiss | ENV-10, 11 | Pass | `R4-E41-stop-sharing-then-dismiss.log`, `R4-E41-02-ended.png`, `R4-E41-03-dismissed.png` | `gone +5344 ms`; "No longer shared … Dismiss"; row gone in 61 ms | |
| E47 | UC-005; AC-014 | signed app, System Settings | a mount macOS refused; Network Volumes on; "Later"; nothing pressed in the app | ENV-10 | Pass | `R4-E47c-allow-while-mount-refused.log`, `R4-E47c-page-after-allow.png`, `R4-E47-02-network-volumes-off.png`, `R4-E47*.log` | Connect → `file-mount` denied → switch → `mounted #9` on the next retry, row "Connected" | In two earlier runs the mount went through by itself before the switch, then the same row |
| E42 | UC-005; AC-013 | signed app with access | files both ways, Disconnect, Connect, Turn off, Turn on | ENV-10, 11 | Pass | `R4-E42-with-access.log`, `R4-E42-06-page-after-on.png` | same hash both sides; unmounted +87 ms and +118 ms | |
| E43 | UC-005; AC-013 | Linux connected computer | connect, compare bytes, Disconnect | ENV-11 | Pass | `R4-E43-linux-disconnect.log` | `disconnect answered +59 ms, mount gone +20 ms` | |
| E48 | UC-006; AC-014 | signed app, Linux | storage computer powered off, then one that never answers; app restart; Disconnect | ENV-10, 11 | Pass | `R4-E48-disconnect-with-storage-off.log`, `R4-E48-02-storage-off-while-running.png`, `R4-E48-06-silent-not-reachable.png` | "Not reachable … Disconnect"; "Connecting… | Disconnect"; folder gone in 68 to 73 ms; Linux `mounts left: 0` | |
| E49 | — | — | both ways to unmount fail | — | Not run (Drop) | — | — | No real sequence; covered by R16 only |
| E44 | UC-001; REQ-001, AC-001 | signed app's page | Share on SMB and NFS (whole drive, subfolder, link), en and zh-CN, with a name fault; disk image | ENV-8 | Pass | `R3-E44-mac-network-drives.log`, `R3-E44-*.png` | "is on a network drive" / 位于网络磁盘上 | Also while the app was refused |
| E45 | UC-001; REQ-001 | Linux node, its page actions | CIFS, NFS, SSHFS, link; second local disk | ENV-9 | Pass | `R3-E45-linux-network-drives.log` | `"code":"networkDrive"` for all six folders; `"state":"ok"` for the local disk | |

E44 and E45 are round 3's runs, reused: the folder check and the file server did not change.

The storage computer's files kept their content and times, and the logs held no mounted token and none of the searched
file names (`R4-logs-and-storage.log`; on the Mac the extension's log starts again at E37's reinstall). The Mac's whole
mount history and every refusal: `R4-mac-watch.log`, `R4-mac-every-unmount.log`.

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
| AC-006 | Yes | E01, E05, E19, E50 | Proven, also with the signed app (protection on) | |
| AC-007 | Yes | E15, E19, R06 | Proven | |
| AC-008 | Yes | E03, E19, E26, R07 | Proven | |
| AC-009 | Yes | E20, E27, E28, E32, E02 | Proven, with DEC-834-21's limit | Edits begun less than 0.05 s after another save: measured, can remove it and can leave a NUL byte; accepted |
| AC-010 | Yes | E08, E18, E19 | Proven | |
| AC-011 | Yes | E09, E22 | Proven | |
| AC-012 | Yes | E05, E05f, E24, E39 | Proven | On a Mac that refuses, after a kill the row says "Not allowed by macOS" with its button |
| AC-013 | Yes | Mac that refuses: E35, E35b, E36, E36b, E37, E38, E41, E47. Elsewhere: E07, E42, E43, E48 | **Proven** (times under "Unmount times") | A program standing in an ended folder gets its errors after up to 180 s (FU-834-10) |
| AC-014 | No | R05, E01; E35b, E36, E39, E47, E48 (signed app); Reused: IMP-15, IMP-55 (Chinese, 390 px) | Proven | Page scripted answers only for Chinese and 390 px; I did not compare VIS-01 to VIS-64 image by image. "Connecting…" lasted under 1 s here, so the button beside it was seen, not pressed during it |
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
| N-1 (design; blocks release) | Yes | E35 to E42, E47 | **Passes** | Run by me with the signed app and protection on, in a virtual machine: macOS asks for network volumes; Allow, Don't Allow, allow later. The external-disk question stays unchecked (DEC-834-25, accepted) |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 96% | AC-013 and AC-014 on a refused Mac proven in the signed app; the rest stands | the "about 15 s" case was met once, not produced on purpose | — |
| Changed-boundary execution directness | 75% | 96% | the changed extension in the released app with macOS's own refusals | both unmounts failing, and a newer mount beside a slow old unmount, only in the stand-in and IMP-53 | — |
| Cross-boundary integration realism and mock gap | 75% | 95% | real disk service, real storage computer, released Linux node | a forwarder, not the user's network; a test extension list | The published list |
| Environment, configuration, identity, and fixture fidelity | 50% | 95% | notarized app, protection and Gatekeeper on | virtual machines, one macOS version, arm64 | A real Mac of the founder's |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 95% | refusal with Turn off, off → on, Remove, quit, kill, Stop sharing, allow later, storage off | macOS holding a mount over 30 s was not seen (read by the reviewer in the code) | — |
| User-surface, browser, and desktop-shell confidence | 75% | 96% | the packaged app's page in each state | Chinese and 390 px from a rendered page with scripted answers | — |
| Durable regression coverage quality and relevance | 96% | 96% | 175 extension tests, 14 of 14 breakages caught; the stand-in now does what macOS did here | no test can stand for macOS sometimes allowing `umount` | — |

- Overall post-repository confidence: **74.4%**
- Overall final confidence: **95.6%**
- Calculation method: simple average of the seven categories.
- Every critical acceptance criterion directly proven: `Yes` (accepted parts: DEC-834-21, DEC-834-23, DEC-834-25)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: none that blocks; see Observations.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (done)
- Execution mode: `Worker or Distributed`, `Browser` (the app's window), `Lifecycle`
- Gap addressed: the implementation ran this with protection off and the refusal stood in.

## Desktop Application Validation

- Approach: the published signed app inside a throwaway macOS virtual machine; its window driven over Chromium's
  debugging port, macOS's own windows over the machine's screen (VNC).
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
| Published extension list | my own list, signed with a throwaway key, served on each machine | the new extension is not published | the publishing step is delivery's |
| Network between computers | plain forwarder on the virtual bridge | the virtual machines are isolated | not a real slow or lossy network |
| A storage computer that hangs | a listener that accepts and never answers, in the forwarder's place (E48) | to keep the row connecting | not a real sleeping computer |
| Round 1 and 2 stand-ins (desktop shell, model endpoint, disks, phone, x86-64, NAS servers) | as in API-REV-002 and 003 | — | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| VMs `e834-a`, `e834-b`, `e834-n` | Yes | stopped and deleted by name | gone |
| VMs `linux-c`, `linux-d`, `mac-c` | No | left | `linux-d` is the implementer's, to delete after validation |
| Forwarders, SSH tunnel, caffeinate | Yes | stopped by their recorded process ids | gone |
| SSH key, clones, downloads and test builds under `~/.cache/e834-api/` | Yes | removed | left: scripts, screenshots, logs |
| This Mac's apps, nodes and drives | No | untouched | |

## Observations (Not Failures)

- macOS does not always refuse `umount` after "Don't Allow", and how long it refuses the next mount varied from under
  20 s to 120 s.
- One Disconnect took 10.7 s because Apple's Photos widget did not answer the disk service (accepted, DEC-834-27).
- "Connecting…" with a storage computer off or silent lasted under 1 s before "Not reachable".
- While macOS's question is open at app start, the page already says "Connected" (as in round 3).
- After Remove, an empty locked folder stays until the extension is installed again.
- Not tried: Update while refused; a real external disk's question; a real NAS; Intel Macs and x86-64 Linux in this
  round.

## Latest Authoritative Result

- Result: `Pass`
- Failing: none. F-01, F-02 and F-03 of API-REV-003 are resolved (F-03 by the changed limit).
- Criteria accepted or only for the user: DEC-834-25 (external disk question), DEC-834-21, DEC-834-23; a real x86-64
  computer, his Tailscale account, a slow network, a real phone.
- Evidence decisions requested: none open.
- Next recipient: `/code_reviewer` (it asked for the validation; no test-code review is needed from this round), then
  delivery at step 3 of REQ-012.
