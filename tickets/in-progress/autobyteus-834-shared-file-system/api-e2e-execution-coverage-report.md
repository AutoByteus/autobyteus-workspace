# API/E2E Execution Coverage Report: autobyteus-834 (Shared File System)

**Result: Pass.** Final confidence **94.7%** (the 95% target is missed by 0.3; no category below 90%). Every acceptance
criterion is proven. What only the user can check, and three questions for the requirements owner, are at the end.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; source review pass CRR-004 from `/code_reviewer`; continued on `/solution_designer`'s request
  after the team was stopped
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: cases E05f, E07h and E20 to E26 were added while running (each is in
  Planned Cases with its reason). E05f, E07h and new measurements in E01 were added while writing this report, where the
  proof table showed a gap: a helper program crashing, AC-001's 10 s limits, AC-013 seen on the storage computer, and
  AC-014 at 390 px. There is no E17 (no case carries the number).
- Interruptions: the Mac itself restarted about 20:38Z on 2026-12-23 (E03 was run again); the team was stopped during the
  first E26 attempt (its log was empty; E26 was run again).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system/tickets/in-progress/autobyteus-834-shared-file-system/evidence/api-e2e/`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Not Applicable` (no durable test was added, changed or removed)

## Tested Builds And Environments

Commits: AutoByteus `7d07dfc871` (product code `6f62379da8`), extensions `28cffb6`, file server `d2b23db`.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | all three | Virtual machines on this Mac: `office` (stores) Ubuntu 24.04 kernel 7.0.0-44, `laptop` kernel 6.8.0-155, `study` kernel 7.0.0-44; arm64 | Production-only install of the built server, packed extension, built file server, Node 22; page in headless Chrome on my Nuxt dev server with a desktop-shell stand-in | Each node under `env -i` with its own data folder; the computers reach each other through a forwarder on the virtual bridge; 1440×900 and 390×844; English and Chinese |
| ENV-2 | all three | macOS 26.6.2 virtual machine `mac`, arm64, system protection off, unsigned; with ENV-1 computers | Same built server | Password window driven over VNC |
| ENV-3 | all three | ENV-1 `office` and `laptop` | Headscale 0.29.9 with its own relay; network program 0.2.0 through extension `private-network-tailscale` 1.1.0 | No Tailscale account or server |
| ENV-4 | AutoByteus `7d07dfc871` | This Mac | Own clones, Node 22 | `env -i`, scratch HOME, one heavy run at a time |
| ENV-5 | file server `d2b23db` | x86-64 emulated: Rosetta on the Mac; Rosetta for Linux in `office` | Go test binaries built for darwin/amd64 and linux/amd64 | arm64 kernel, no mounts |

Real agents: Claude Code (answered by DeepSeek's Anthropic-compatible endpoint, as the implementation's probes did) and
Codex (OpenAI), through a key proxy on the Mac. Keys came from the test vault and never entered a virtual machine.

## Cases

Evidence paths are inside the evidence folder. Cases not marked Reused were run by me.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R01 | typechecks | types | Reused: IMP-23, IMP-14 | — | Pass | — | — | Product and web code unchanged since |
| R02 | server logic | unit | Reused: IMP-23 | — | Pass | — | — | `6f62379da8` is the last product code. Its one known red (`NAS-86`) is named there |
| R03 | AC-003, 020, 021 | server e2e | `pnpm test:e2e` | ENV-4 | Pass | `R03-server-e2e.log` | `Tests  1 failed \| 777 passed \| 1126 skipped (1904)`, then `Tests  27 passed (27)` | 7 files failed on load, an unbuilt sample package and a full vnode table on this Mac; all 7 pass rerun. Skips are live-gated |
| R04 | union integration | server integration | `pnpm -C autobyteus-server-ts test:integration` | ENV-4 | Pass | `R04-server-integration.log`, `R04-base-failing-file.log` | `Tests  1 failed \| 618 passed \| 72 skipped (691)` | The one failure fails the same on the base (FU-834-06) |
| R05 | union web | web unit | whole web unit suite | ENV-4 | Pass | `R05-web-unit.log`, `R05-base-failing-file.log` | `Tests  1 failed \| 7527 passed \| 3 skipped (7531)` | The one failure fails the same on the base (FU-834-07) |
| R06 | AC-001 to 007, 013 | extension | Reused: IMP-37 | — | Pass | — | — | Extensions head unchanged |
| R07 | AC-008 to 013 | file server | Reused: IMP-32 | — | Pass | — | — | File server head unchanged |
| R08 | module cycles, test catalog | repository | Reused: IMP-27 | — | Pass | — | — | No code change since |
| R09 | UC-008 | live Codex thread setup | `codex-thread-bootstrapper.integration.test.ts` with its live gate | ENV-4 | Pass | `R09-codex-head.log`, `R09-codex-base.log` | `Tests  1 failed \| 3 passed (4)` in both | The three skill-link cases pass; D-19 fails the same on the base (FU-834-05) |
| R10 | AC-015, 019, 020 | browser probes | composer menus, remote nodes, extensions probes | ENV-4 | Pass | `R10-browser-probes.log`, `R10-voice-choice-reset.png` | `[probe] MN-C2 Pass`; `Pass E1 A key refused mid-dictation…` | The extensions probe needed one press repeated (temporary copy): Voice Input page, unchanged here (FU-834-08) |
| E00 | UC-002 | production install | `install.sh` then `start.sh` in three VMs | ENV-1 | Pass | `E00-production-install.log` | `install --frozen-lockfile --prod`; `up after 23s at 192.168.64.22` | `ws` is a runtime dependency; the carrier runs from this install |
| E01 | UC-001, 002; AC-001, 006, 014, 015 | page on real nodes | install, refusals, share, one step, connect; listing timed; screens at 390 px | ENV-1 | Pass | `E01-share-and-connect.log`, `E01-listing-time.log`, `E01-390-width.log`, `E01-*.png` | `laptop lists it 1821 ms after Share was asked`; `shared after the step in 1843 ms`; `share page: frame width 316, scroll width 316, elements past the edge 0`; `E01-390-laptop-zh-CN-step.png`: the command stays in its box, Copy beside it | |
| E02 | UC-003; AC-009 | three computers, kernels 6.8 and 7.0 | `E02-three-computers-script.py`, rounds | ENV-1 | Pass | `E02-three-computers.log`, `E02-three-computers-script.py` | `laptop: kernel 6.8.0-155-generic: checks 555, failures 0` (all 12 result lines 0: three full rounds, and a first one whose lock race did not overlap) | 200 lock files each won once |
| E03 | UC-003; AC-008, QR-002 | real mount | `E03-files-script.sh` on both kernels | ENV-1 | Pass | `E03-files-on-connected.log`, `E03-files-script.sh` | `output local vs share: same`; `200 MB written in .8777 s`; `500 small files written in 1.259 s` | Append to a read-only file goes through on 7.0: the accepted limit (SR-008) |
| E04 | UC-004; AC-022, REQ-011 | page, real Claude and Codex | storage computer goes offline mid-work, second agent, return | ENV-1 | Pass | `E04-agents-storage-away.log`, `E04-*.png` | `laptop sees unreachable after 6.312 s`; `“projects” on office can’t be reached. Check that it is on and connected, then try again.`; `laptop connected again after 1.079 s` | |
| E05 | UC-006; AC-012 | real kill and restart, agents running | stop, force-kill, force-kill with storage away, storage node killed, power cut | ENV-1 | Pass | `E05a-*.log` … `E05e-*.log`, `E05-*.png` | `active again after node up: {"ordinary":"0.6s","claude":"6.0s","codex":"6.0s"}`; `Running runs after the restart: 7 brought back, 0 skipped, 0 failed` | |
| E05f | UC-004, UC-006; AC-012 | one helper program killed, app stays up | `pkill -9` the storage file program, the door, the carrier | ENV-1 | Pass | `E05f-helper-crash.log` | `saves reported done: 171 \| missing or wrong on the storage disk: 0 []` | Door crash: 2 writes failed, working 0.9 s after; the other two: no failed call |
| E06 | UC-006; CR-003 | storage node restart, clock off | clock 20 s behind, 360 s behind, 25 s ahead | ENV-1 | Pass | `E06-storage-clock-behind.log`, `E06b-storage-clock-ahead.log` | `refused by this start: 48`; `study reads connected at 33.6s mounts 1`; `refused 154 stream requests over 77.1 s` | Reconnects by itself; never reads "not shared" |
| E07 | UC-005; AC-013 | page: Disconnect, Turn off, Stop sharing, Remove, with a program inside | from the page, timed | ENV-1 | Pass | `E07a-*.log` … `E07g-*.log`, `E07-*.png` | `study mount gone 0.1s after the press`; `laptop mount gone 0.2s after the press`; Turn off on storage: `errors 9 first ERR ls: cannot open directory '.': Input/output error 4.841104666` | E07e's lines with a negative time, and its whole Turn-off half, are void: the earlier Stop had ended the connections, so there was no mount to time. E07f is the valid repeat |
| E07h | UC-005; AC-013 quit and Turn off | storage computer's own path | normal stop (SIGTERM) and Turn off | ENV-1 | Pass | `E07h-storage-quit.log`, `E07h-storage-turn-off.log` | `round 1: link gone 0 s after the stop signal`; `files in the real folder unchanged: yes`; `own path gone 0.0 s after Turn off was asked` | The process takes 5.4 s to exit; the path is gone at once |
| E08 | UC-004; AC-010 | storage away 3 s, 14 s, frozen | two computers calling all the time | ENV-1 | Pass | `E08-storage-lost.log` | `frozen 30 s longest call 12.29 s`; `laptop saves reported done: 364 \| missing or wrong on the storage disk: 0 []` | |
| E09 | UC-004; AC-011 | disk deleted under the share; another in its place | `scsi_debug` disk | ENV-1 | Pass | `E09-disk.log`, `E09-*.png` | `first error 0.25s after (EIO)`; `laptop connected 7.8s after the disk was mounted again (no click)` | `saves reported done on the pulled share: 65 \| missing … 1` (see Q2) |
| E10 | UC-007; AC-016 | two real nodes, real agent | delegate with a shared file, mixed, unconnected node, link leading out | ENV-1 | Pass | `E10-files-by-reference.log`, `E10-*.png` | `is outside your workspace, so nothing was sent` | Teammate node: covered by `outgoing-shared-files.test.ts` in R02 (`is copied, and not asked about`) |
| E11 | UC-008; AC-017 | shared workspace, real agents | skills on two computers, one ends, share/unshare, off and on | ENV-1 | Pass | `E11-skills.log`, `E11-*.png` | `laptop agent: SL Skilled Laptop Skill LAPTOP-ALPHA`; `STUDY-ALPHA STUDY-BETA` | |
| E12 | UC-008; AC-023 | ordinary folder while off or unloadable | agent with a skill | ENV-1 | Pass | `E12-extension-off-or-broken.log`, `E12-*.png` | `Shared File System is off on this computer. Turn it on to use “projects”, then try again.` beside an ordinary agent answering `LAPTOP-ALPHA` | An extension update was not run live: an ordinary folder is answered before the extension is asked, and `file-shares.test.ts` covers "updating" |
| E13 | UC-003, 004; AC-018, 021 | node main thread | 1 GB copy; own blocking calls; both ways; frozen storage | ENV-1 | Pass | `E13-node-main-thread.log` | `"p99":14.721023` while writing 1 GB; `node calls while frozen: 38 \| longest 11.3 s` | |
| E14 | UC-002; AC-003, 004, 005 | security, real nodes | token, traffic capture and change, teammate, unpair | ENV-1 | Pass | `E14-security.log`, `E14-after-repair.png` | `mount, the token from mountinfo -> status=13`; `changed one bit in a chunk of 13043 bytes` then `closed #2 18800` | An agents' computer could not be run; the channel's unit test covers it |
| E15 | UC-002; AC-007 | Linux root helper | other paths, names, ports, options, a replaced setup file | ENV-1 | Pass | `E15-helper.log` | `helper refused (exit 64): 34 of 34`; `1 computed checksum did NOT match` | |
| E16 | UC-009; AC-019 | Nodes page, repository | page, old link, search | ENV-1 | Pass | `E16-nodes-page.log`, `E16-old-link-*.png` | `en /nodes \| mentions NFS: false` | Left in the repository: a note in `RELEASE.md` (history), a test of the old link, and a demo fixture's past run titled "Simplify the NFS Guide…", which I count as history |
| E18 | UC-002; N-8 | real network program through its relay | pair, share, work, relay frozen and stopped | ENV-3 | Pass | `E18-relay.log` | `300 MB written in 7.742 s and read back in 7.296 s \| sha … 1ce58f84a94bf28a` (same three times); `longest call 11.3 s` | |
| E19 | UC-001 to 006 on macOS; AC-006, 008, 010, 013; N-1 | macOS, both roles | password window, mount, files, loss, ends, restart, reboot | ENV-2 | Pass | `E19-macos.log`, `E19-*.png` | `after Cancel: windows 0`; `200 MB checksum: same; 500 files: same`; `frozen 30 s longest call 10.98 s` | The line `500 files still on the office disk: 498` is the expected count: the script moves one of the 500 away and removes one. N-1 stays open (unsigned app) |
| E20 | UC-003; AC-009 with macOS | Mac and two Linux VMs at once | E02 rounds with the Mac; change delay; commits in turn | ENV-2 | Pass | `E19-AC009-three-computers-mac.log` (+script), `E19-mac-sees-changes.log` (+script), `E19-mac-git-after-another.log` (+script) | `commits that delete or take back another computer’s work: 0 []`; `longest 3.1 s` | The nonzero failure counts are two effects of the Mac seeing changes late (Q1): 2 Mac commits refused per round, which the later count checks inherit, and one `r+` open refused in round 2. Files are named E19-* |
| E21 | UC-003, 004; AC-021 on macOS | Mac node and Linux node both ways | blocking calls, frozen storage, real agent | ENV-2 | Pass | `E21-mac-node-thread.log`, `E21-mac-agent.png` | `node calls while frozen: 37 \| longest 11.1 s` | |
| E22 | UC-004; AC-011, Mac stores | disk image forced out; another in its place | | ENV-2 | Pass | `E22-mac-disk.log` | `office connected again 2.9s after the disk was attached (no click)`; `saves reported done: 100 \| missing or empty on the disk after it came back: 0 []` | First errors are `Not a directory`, then `I/O error` |
| E23 | UC-008; AC-017 on macOS | real Claude on the Mac | skilled agent in the connected folder | ENV-2 | Pass | `E23-mac-skill.log`, `E23-mac-skill.png` | `The secret word of e834-alpha is MAC-ALPHA.` | |
| E24 | UC-006; AC-012 on macOS | app force-killed with an agent in the share | | ENV-2 | Pass | `E24b-mac-force-kill.log`, `E24-mac-force-kill.log`, `E24-mac-after-kill.png` | `the agent run is active again 9.5 s after the start` | E24's first try killed a 3 s old run, before the 2 s record held it |
| E25 | UC-002; AC-005 on macOS | listening sockets | `lsof` | ENV-2 | Pass | `E25-mac-ports.log` | `autobyteu 11633 127.0.0.1:49488` | The share program listens on a Unix socket only |
| E26 | AC-008 to 013, x86-64 | released x86 builds, emulated | Go tests for darwin/amd64 and linux/amd64 | ENV-5 | Pass | `E26-x64-darwin.log`, `E26-x64-linux.log` | `exit 0`; `exit 0 internal/nfs` (67 passed, 0 failed on each) | No mounts, emulated processor |

## Acceptance-Criteria Proof

| ID | Critical | Proven By Case IDs | Result | User-only or accepted part: what was tried |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | E01, E09, E22, R06, R07 | Proven | |
| AC-002 | No | R02, R05, R06 | Proven | Unit and component tests only, as the criterion's intent says; no real container or Windows run |
| AC-003 | Yes | E14, R02, R03 | Proven | |
| AC-004 | Yes | E14 | Proven | |
| AC-005 | Yes | E14, E25 | Proven | |
| AC-006 | Yes | E01, E05, E19 | Proven on virtual machines, as its intent says | What a signed app is asked is N-1, below |
| AC-007 | Yes | E15, R06 | Proven | |
| AC-008 | Yes | E03, E19, E26, R07 | Proven | |
| AC-009 | Yes | E02, E20 | Proven | See Q1 for what the Mac does besides |
| AC-010 | Yes | E08, E18, E19 | Proven | |
| AC-011 | Yes | E09, E22 | Proven | |
| AC-012 | Yes | E05, E05f, E24 | Proven | |
| AC-013 | Yes | E07, E07h, E19 | Proven | Turn off on the storage computer shows "Not reachable … until Shared File System is on again", the UI spec's wording for "off there" |
| AC-014 | No | R05, E01; Reused: IMP-15 | Proven | Component tests and rendered checks at both widths. I did not compare VIS-01 to VIS-64 image by image |
| AC-015 | No | R05, R10, E04, E21; Reused: IMP-15 | Proven | |
| AC-016 | Yes | E10, R02 | Proven | |
| AC-017 | Yes | E11, E23 | Proven | |
| AC-018 | No | E13 | Proven | |
| AC-019 | No | E16, R05 | Proven | |
| AC-020 | Yes | R03, R04, R05; Reused: IMP-37 | Proven | |
| AC-021 | Yes | E13, E21 | Proven | |
| AC-022 | Yes | E04, E12, R02 | Proven | |
| AC-023 | Yes | E12, R02 | Proven | "Updated" by unit test and code, not run live |
| N-1 (design; blocks release) | Yes | E19 | Only The User Can Check | Tried: the whole Mac journey in a virtual machine, unsigned, system protection off; only the password window appeared. It needs the release's signed app on a normal Mac |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 95% | E01 to E25 | "Update" not run live; screens not compared image by image | — |
| Changed-boundary execution directness | 75% | 95% | E01 to E25: built server, packed extension, real mounts and helper | Packaged desktop app not run end to end (carrier from it: IMP-09) | Release build check |
| Cross-boundary integration realism and mock gap | 50% | 95% | real agents, kernels, macOS, network program | Own control server instead of a Tailscale account; model endpoint stood in | The user's own network |
| Environment, configuration, identity, and fixture fidelity | 50% | 95% | ENV-1 to ENV-3: the systems and kernels the criteria name | One Linux distribution; virtual disks. Signed app and x86 hardware are user-only and not scored | — |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 96% | E04 to E09, E05f, E18, E22, E24 | The late errors of E07b (FU-834-10) | — |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | E01, E04, E07, E16, E19, R10 | Desktop's folder window stood in (it is the existing, tested `showFolderDialog`); shell unchanged | — |
| Durable regression coverage quality and relevance | 92% | 92% | R02, R03, R06, R07: logic, protocol and two-sided extension tests | No automated test runs the product against a real mount; kernel behaviour is guarded only by probes | A virtual-machine test (FU-834-11) |

- Overall post-repository confidence: **70.3%**
- Overall final confidence: **94.7%**
- Calculation method: simple average of the seven categories.
- Every critical acceptance criterion directly proven, apart from parts only the user can check: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `No` (94.7%). The gap is the durable-coverage category. Nothing run in
  this round can raise it; it needs a real-mount test with its own virtual machines (FU-834-11). No defect asked for a
  regression test.
- Confidence-limiting residual risks: that test gap; the three questions below; the user-only list; the merge with the
  target.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (done)
- Execution mode: `Worker or Distributed`, `Browser`, `Lifecycle`
- Gap addressed: repository tests use a scripted program and mount; only several real computers show mounts, several
  clients, loss, restarts and the page.
- Browser validation needed: yes; the whole journey is new and had no end-to-end run.

## Desktop Application Validation

- Approach: the changed screens are the web renderer, run in headless Chrome against built nodes with the desktop shell
  stood in. No file under `autobyteus-web/electron` changed. The desktop app was not run on this Mac: its node would
  run on Ryan's computer, where nothing may be mounted.
- Effect on any already-running desktop application: `None`
- Not directly proven: the signed, packaged app (user-only).

## Persisted-Data Transition Checks

- Approved decision: new records only; no existing record changes.
- Migration: none needed or observed. The records survived restarts, a force-kill and a power cut of the machines (E05).
- Version-specific or compatibility branch observed: `No`

## Compatibility / Legacy Scope Check

- Requirements or design introduce or tolerate backward compatibility: `No`
- Compatibility-only behaviour observed: `No`
- Durable coverage for compatibility behaviour: `No`

## Durable Coverage Changed In The Codebase

- Added, updated or removed this round: `No`
- Added or updated paths attached for test-code review: `Not Applicable`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Confidence Limitation |
| --- | --- | --- | --- |
| Desktop shell | stand-in object in the page | no desktop app on this Mac | native folder window not exercised |
| Network between computers | plain forwarder on the virtual bridge | the VMs are isolated | not a real slow or lossy network |
| Tailscale's service | Headscale with its relay | no account of the user's | his account is user-only |
| Claude's model | DeepSeek's Anthropic-compatible endpoint | the vault's Anthropic key is at its limit until 2027-01-01 | the agent program is real; the model is not Anthropic's |
| Physical disks | `scsi_debug` disk, macOS disk image | none attached | a real USB disk is user-only |
| x86-64 processors | Rosetta | none here | real hardware is user-only |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| VMs `e834-a`, `e834-b`, `e834-c`, `e834-m` | Yes | deleted by name | gone |
| VMs `linux-c`, `linux-d`, `mac-c` | No | left as they are | `linux-d` is the implementation's clone, noted "delete once validation is done" |
| Forwarders, key proxy, test sharing node, Nuxt dev server, Headscale | Yes | stopped | no process of mine left |
| Throwaway credentials, SSH key, Headscale CA and database, clones and builds under `~/.cache/e834-api/` | Yes | removed | 10 GB to 45 MB; probe scripts, screenshots and raw logs kept |
| Ryan's app and nodes, the Nuxt server on port 3927 | No | untouched | |

## Questions For The Requirements Owner

No criterion fails on these; they are limits the user is not told (FU-834-09).

- **Q1. Git on a connected Mac.** A commit right after another computer's commit can fail `cannot lock ref 'HEAD'` and
  succeeds on the next try (2 of 5 in each round; 1 of 20 repeated; 0 of 20 after a 4 s pause; 0 of 20 on Linux). The
  cause is the Mac seeing others' changes up to 3.1 s late, inside the design's "3 to 5 s". No work was lost. REQ-004
  says "git included"; the README does not mention it.
- **Q2. A pulled disk.** One of 65 saves reported done, made 0.26 s before the pull, was lost. DEC-834-10 names only a
  power cut, and REQ-005 says saved data is lost "only as DEC-834-10 says". The window is the designed one (on disk
  within a second); the wording does not name this case.
- **Q3. Letter case on a Mac.** On the Mac's usual disk, two names that differ only in case, made from Linux, are one
  file: the second write replaces the first. Not stated anywhere.

Also seen, not failures: a program still inside a folder after Disconnect on Linux gets its errors only after 60 to
180 s (FU-834-10); after sharing stops, a skill entry can stay in the folder pointing nowhere until a run replaces it.

## Integration With The Target (For Delivery)

Checked again today against `origin/personal` `3060fe3960` (115 commits past the merge base `0b243f0d3e`).

- Four conflicts, the same as in the code review report, none in product source:
  `autobyteus-server-ts/docs/design/node_access_model.md`,
  `autobyteus-server-ts/tests/e2e/file-explorer/search-content-http.e2e.test.ts`,
  `autobyteus-server-ts/tests/unit/remote-collaboration/remote-collaboration/peer-node-offer-resolver.test.ts`,
  `docs/design-cases.md`.
- The target's `phone-permissions.ts` still lacks `fileShares` in `PHONE_QUERIES`; Git does not report it. Without it the
  workspace menu is empty on the phone.
- Follow every step in `code-review-report.md`, "Integration With The Target".
- Run after the merge (not run now): the phone workspace menu and the node-access cases.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, or only the user can check: every AC proven. Only the user can check: **N-1** (what macOS asks the
  signed app; blocks release), a real x86-64 computer, a real external USB disk, his own Tailscale account, a slow real
  network.
- Evidence decisions requested: `None`
- Preliminary classification: `None`
- Next recipient from `get_handoff_rules`: `/code_reviewer`
- Notes: no durable test changed, so there is no test code to review.
