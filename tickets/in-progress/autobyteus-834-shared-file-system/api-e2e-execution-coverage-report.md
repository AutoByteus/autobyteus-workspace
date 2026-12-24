# API/E2E Execution Coverage Report: autobyteus-834 (Shared File System)

**Result: Pass** (round 2). Final confidence **94.6%** (the 95% target is missed by 0.4; no category below 90%). Every
acceptance criterion is proven on the built product, on the merged code. Only the user can check **N-1**, which still
blocks the release.

**Round 1 was wrong about AC-009.** It marked the criterion proven without any case of an edit on a Mac. The
architecture review then found that such an edit, made within about 3 s of another computer's save, removed that save
(AR-014). SR-010 fixed it. E27 now covers it: 0 saves removed in 288 rounds from 0.05 s on, and the same probe with the
old mount options does lose saves.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 2; source review pass CRR-006 (round 4) on IR-005 from `/code_reviewer`
- Prior round reviewed: API-REV-001 (Pass, 94.7%)
- Base merged since the prior round: `Yes` (`origin/personal` `13324d3376`, merge `36575baa5d`, by implementation). Rerun
  plan: the investigation's "Round 2" section
- Deviations from the investigation's plan, and why: E32 (a real agent's edit on the Mac, asked for by the handoff's
  repeat list; E27 and E28 are scripts) and E33 (node logs, before the machines were deleted) were added while running.
  E30's "workspace menu shows the share" step does not exist in the phone app (see Observations)
- Decision received during the round: QR-002 restated by the Solution Designer (SR-011, `9100e80d33`, DEC-834-23)
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/evidence/api-e2e/`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (one test added to the file server)

## Tested Builds And Environments

Round 2 commits: AutoByteus `a2b36d98ca`, extensions `445864b`, file server `b8a0b9b`. Round 1 commits (cases still
standing): `7d07dfc871`, `28cffb6`, `d2b23db`.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-6 | round 2 | New clones of the virtual machines: `office` (stores) Ubuntu 24.04 kernel 7.0.0-44, `laptop` kernel 6.8.0-155, `mac` macOS 26.6.2; arm64 | Production-only install of the built server, packed extension, built file server, Node 22.23.1; pages in headless Chrome on my Nuxt dev server; phone app: the node's `/mobile` build, headless Chrome 390×844 with a phone user agent | Each node under `env -i` with its own data folder; the computers reach each other through a forwarder on the virtual bridge; Mac unsigned, system protection off; host load average 12 to 25 |
| ENV-7 | file server `b8a0b9b` + the added test (`dc633cd`) | This Mac | Go 1.27.4 | — |
| ENV-1 to ENV-5 | round 1 | As in API-REV-001: three Linux VMs, one macOS VM, Headscale with its relay, x86-64 under emulation | — | Used by the round-1 rows below |

Real agents: Claude Code, answered by DeepSeek's Anthropic-compatible endpoint. Keys came from the test vault through a
key proxy on the Mac and never entered a virtual machine.

## Cases

Evidence paths are inside the evidence folder; round-2 scripts are in `round2-scripts/` or beside the logs.

### Run or reused in round 2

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
| AC-001 | Yes | E01, E09, E22, R06, R07 | Proven | |
| AC-002 | No | R02, R05, R06 | Proven | Unit and component tests only; no real container or Windows run |
| AC-003 | Yes | E14, E31, R03 | Proven | |
| AC-004 | Yes | E14, E29 | Proven | |
| AC-005 | Yes | E14, E25, E29 | Proven | |
| AC-006 | Yes | E01, E05, E19 | Proven on virtual machines, as its intent says | What a signed app is asked is N-1 |
| AC-007 | Yes | E15, E19, R06 | Proven | |
| AC-008 | Yes | E03, E19, E26, R07 | Proven | |
| AC-009 | Yes | E20, E27, E28, E32, E02 | Proven, with DEC-834-21's limit | Edits begun less than 0.05 s after another save: measured, can remove it and can leave a NUL byte; accepted |
| AC-010 | Yes | E08, E18, E19 | Proven | |
| AC-011 | Yes | E09, E22 | Proven | |
| AC-012 | Yes | E05, E05f, E24 | Proven | |
| AC-013 | Yes | E07, E07h, E19, E31 | Proven | A program standing in an ended folder gets its errors after up to 180 s (FU-834-10) |
| AC-014 | No | R05, E01; Reused: IMP-15 | Proven | I did not compare VIS-01 to VIS-64 image by image |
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
| N-1 (design; blocks release) | Yes | E19, E01 | Only The User Can Check | Tried: the Mac journey in a virtual machine, unsigned, system protection off; only the password window appeared. It needs the release's signed app on a normal Mac |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 95% | E01 to E33 | "Update" not run live; screens not compared image by image | — |
| Changed-boundary execution directness | 75% | 95% | E00, E01, E03, E27, E28: built server, packed extension, real mounts | Packaged desktop app not run end to end | Release build check |
| Cross-boundary integration realism and mock gap | 50% | 95% | real agents, two kernels, macOS, phone app; E18 | Model endpoint stood in; a forwarder, not the user's network | The user's own network |
| Environment, configuration, identity, and fixture fidelity | 50% | 95% | ENV-6 and ENV-1 to ENV-5 | One Linux distribution, virtual disks | — |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 95% | E08, E09, E27, E29, E31; E04 to E07h, E22, E24 | Restart and kill cases were not repeated with the new Mac options; late errors (FU-834-10) | — |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | E01, E30, E32, E04, E07, E16, R10 | Desktop's folder window stood in | — |
| Durable regression coverage quality and relevance | 92% | 92% | R02, R03, R05, R06, R07, R11 | No automated test runs the product against a real mount. AR-014 was a defect only such a run shows | A virtual-machine test (FU-834-11) |

- Overall post-repository confidence: **70.3%**
- Overall final confidence: **94.6%**
- Calculation method: simple average of the seven categories.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94.6%). The gap is durable coverage: it needs a real-mount test with
  its own virtual machines (FU-834-11).
- Confidence-limiting residual risks: that test gap; the user-only list.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (done)
- Execution mode: `Worker or Distributed`, `Browser`, `Lifecycle`
- Gap addressed: repository tests use a scripted program and mount; how a real system caches and reorders file calls
  (the source of AR-014), several computers, loss and the pages show only on real computers.
- Browser validation needed: yes, for the joined journey and the phone app.

## Desktop Application Validation

- Approach: the changed screens are the web renderer, run in headless Chrome against built nodes with the desktop shell
  stood in. No file under `autobyteus-web/electron` changed. The desktop app was not run on this Mac.
- Effect on any already-running desktop application: `None`
- Not directly proven: the signed, packaged app (user-only).

## Persisted-Data Transition Checks

- Approved decision: new records only; no existing record changes. Nothing changed here since API-REV-001 (E05).
- Version-specific or compatibility branch observed: `No`

## Compatibility / Legacy Scope Check

- Requirements or design introduce or tolerate backward compatibility: `No`
- Compatibility-only behaviour observed: `No`
- Durable coverage for compatibility behaviour: `No`

## Durable Coverage Changed In The Codebase

- Added, updated or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-file-server`: `internal/door/repeated_test.go`, `TestAnAnswerAskedBeforeAChangeIsNotRepeated` (commit `dc633cd`) | Added | R11 | — |

- Added or updated paths attached for proportional test-code review: `Yes`
- Removed paths: none

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Desktop shell | stand-in object in the page | no desktop app on this Mac | native folder window not exercised |
| Network between computers | plain forwarder on the virtual bridge | the VMs are isolated | not a real slow or lossy network |
| Tailscale's service | round 1: Headscale with its relay | no account of the user's | his account is user-only |
| Claude's model | DeepSeek's Anthropic-compatible endpoint | the vault's Anthropic key is at its limit until 2027-01-01 | the agent program is real; the model is not Anthropic's |
| Physical disks | `scsi_debug` disk, macOS disk image | none attached | a real USB disk is user-only |
| Phone | headless Chrome with a phone size and user agent | no phone attached | a real phone browser not tried |
| x86-64 processors | Rosetta | none here | real hardware is user-only |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| VMs `e834-a`, `e834-b`, `e834-m` | Yes | stopped and deleted by name | gone |
| VMs `linux-c`, `linux-d`, `mac-c` | No | left | — |
| Forwarder, key proxy, barrier, Nuxt dev server, caffeinate | Yes | stopped by their recorded process ids | no listener on my ports |
| Throwaway credentials, SSH key, phone credential, clones and builds under `~/.cache/e834-api/` | Yes | removed | 49 MB left: probe scripts, screenshots, logs |
| Test sharing node on port 29780 | No (not started by me this round) | left running | — |
| Ryan's app and nodes | No | untouched | |

## Observations (Not Failures)

- **Phone app.** It has no "Shared File System" group: its new-run sheet has its own folder list, where a share already
  in use shows as a folder. No requirement names the phone app. `fileShares` is on the phone list only because the phone
  build bundles the chat's menu.
- **Phone, wording of NAS-101.** A phone's stream upgrade is refused 403 `PHONE_ACCESS_ROUTE_REFUSED` (the gate's answer
  to every upgrade from a phone), not `NODE_ROUTE_NOT_PERMITTED` as the row in `docs/design/node_access_model.md` says.
- **CR-010, for implementation or delivery:** `autobyteus-server-ts/docs/modules/file_shares.md:24` says `fileShares` is
  "(owner only)"; phones may read it too.
- **Under 0.05 s on a Mac:** besides the removed saves, one edit at wait 0 got `ESTALE` once (rename-save).
- **Symlinks on a Mac** show mode 0755 where a local disk shows 0777.
- **A program standing in an ended share** (also after un-pairing) gets errors after 60 to 180 s on Linux (FU-834-10).

Round 1's questions Q1 to Q3 are decided (SR-009, SR-010).

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, only the user can check, or accepted: every AC proven. Only the user can check: **N-1** (blocks
  release), a real x86-64 computer, a real external USB disk, his own Tailscale account, a slow real network, a real
  phone. Accepted: DEC-834-21 (under 0.05 s), DEC-834-23 (writing many files on a Mac).
- Evidence decisions requested: QR-002, sent in this round, decided as DEC-834-23. None open.
- Preliminary classification: `None`
- Next recipient from `get_handoff_rules`: `/code_reviewer`
- Notes: one durable test added for proportional test-code review.
