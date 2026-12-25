# API/E2E Coverage Investigation: autobyteus-834 (Shared File System)

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (AC-001 to AC-023)
- Investigation Notes: `investigation-notes.md` (N-1 to N-9)
- Solution Revision Record: `solution-revision-record.md` (SR-007, SR-008)
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-file-system-834/ui-ux-spec.md` @ `0c0a91d7`; `probes/`, `evidence/`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-005, ARCH-REV-006)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001 to IR-004)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-004 Pass)
- Delivery Revision Record: N/A
- API/E2E Revision Record: created after the first result
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: code review pass (CRR-004), from `/code_reviewer`
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this document

Code under test: AutoByteus `7d07dfc871` (product code `6f62379da8`; only `docs/design-cases.md` and ticket files after it),
extensions `28cffb6`, file server `d2b23db`. Own clones and builds under `~/.cache/e834-api/`.

## Current Requirement And Design Basis

One computer shares one chosen folder; the owner's other own computers use it at the same path
(`/Volumes/autobyteus-files/<name>`) through the OS NFSv3 client, the bytes carried over the node-to-node connection by a
carrier process. One administrator step per computer. A missing storage computer pauses calls up to 5 s, then errors,
and comes back by itself. A run cannot start in a share that can't be used; the chat says why. Files in a share go to own
nodes by reference. Skills work in shared workspaces. The NFS Guide is removed.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-011.
- Real-use scenarios added from the implemented behavior: E06 (storage computer restarts with a clock some seconds off,
  from code review CR-003), E15 (a program on a connected Linux computer uses the root helper for other things, AC-007),
  R09 (the four live Codex tests the implementation changed but did not run).
- Scenarios that fit no listed use case: None.
- Scenarios the reviewers rejected as unsupported, not tested: C-6 to C-11 and C-16 to C-19 of the code review.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001, UC-002 share and connect, one step | New | AC-001 to AC-007 | Real computers: Linux VMs and a macOS VM |
| UC-003 work in the folder, menu | New | AC-008, AC-009, AC-015, AC-018, AC-021 | Real mounts, several computers |
| UC-004, UC-006 lost and back | New | AC-010 to AC-012, AC-022, REQ-011 | Real faults, real agents, page |
| UC-005 end | New | AC-013 | All four ways |
| UC-007 files by reference | New | AC-016 | Two real nodes |
| UC-008 skills in a shared workspace | New | AC-017, AC-023 | Real agents |
| UC-009 NFS tool retired | Removed | AC-019 | Gone from page and documents |
| UC-010, UC-011 copies, other extensions | Passing through | AC-020 | Existing suites |
| Restart resume of ordinary runs | Refactored | design DS, `server-runtime.ts` | Ordinary runs still come back |
| Workspace creation and run start | Changed | `run-folder-check.ts` | Ordinary folders unaffected |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | file shares, restart resume, run folder check | unit tests | behaviour with a real share | VMs |
| API / transport / contract | Yes | two REST routes, contract 5, GraphQL `fileShares` | unit, two-server e2e | real network path and relay | VMs, Headscale relay |
| Frontend component / state | Yes | workspace menu, extension card/dialogs | component tests, IMP-15 stand-in | real data and states | browser on a real node |
| Browser integration / user journey | Yes | Settings and chat journeys | none end to end | whole journey | browser on a real node |
| Authentication / session / permissions | Yes | own-node only, root helper, loopback port | unit, e2e | teammate node, real helper | VMs |
| Desktop renderer / web-equivalent UI | Yes | same web app | as above | — | browser |
| Desktop shell / Electron-specific | No | no Electron code changed | — | packaged carrier (IMP-09) | macOS VM (unsigned app) for N-1 prompts |
| Process / lifecycle | Yes | carrier child, file server child, mounts | unit | kill, restart, Off, Remove | VMs |
| Persisted-data transition | No | new files only | — | — | — |
| Worker / queue / distributed | Yes | two or three computers at once | file server Go tests | caches of several clients | three VMs |
| External integration | Yes | network program relay, OS NFS clients, `osascript` | stand-in relay | real relay, real macOS step | Headscale VMs, macOS VM |

## Project Execution Discovery

- Assigned workspace: the ticket worktree; execution in own clones under `~/.cache/e834-api/`.
- Project type: pnpm monorepo (Fastify/GraphQL server, Nuxt web), Node extension package, Go program.
- Testing guideline: `TESTING.md` (AutoByteus), `TEST-CATALOG.md`, `ext/TESTING.md`, `fs/TESTING.md`.
- Conflicting or unclear instructions: none.
- Changed build inputs: `autobyteus-server-ts/package.json`, `pnpm-lock.yaml` (`ws` to runtime dependencies). Fresh-start
  case: a production-only install of the built server in a VM (E00).
- Required secrets available: Yes (test vault; values never printed). The vault's Anthropic key is at its usage limit
  until 2027-01-01, so Claude Code runs on DeepSeek's Anthropic-compatible endpoint, as the implementation's probes did.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | project rules | env -i servers, test vault, Node 22, one heavy run, both typechecks |
| `probes/build-join/` | implementation's two-VM setup | VMs cannot reach each other: forwarder on 192.168.64.1; start nodes with `systemd-run`; no rapid `tart exec` polling |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Linux VMs `e834-a` (storage, kernel 7.0), `e834-b` (6.8), `e834-c` (7.0) | `~/.cache/mac-vm-834` | own clones of `linux-c`/`linux-d`, `tart run --no-graphics` | 192.168.64.22 to .24 | `tart exec uname -r` | `tart stop`, `tart delete` by name |
| macOS VM `e834-m` | same | clone of `mac-c`, `--vnc-experimental` | macOS 26 | VNC | same |
| Built server per VM | `~/j` in the VM | `start.sh` (`env -i`, own data folder, launch credential made in the VM) | port 8000 | `/rest/health` | `systemctl stop` |
| Web app | own clone | `nuxt dev` with the development proxy credential | Mac loopback | page loads | stop by PID |
| Provider key proxy | Mac | `vault-proxies.mjs` (keys stay on the Mac; VMs get a throwaway pass) | bridge address | 401 without pass | stop by PID |
| Headscale with its own DERP relay (E18) | Mac | release binary, private CA | 192.168.64.1 | `headscale nodes list` | stop by PID |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Own node credential | generated inside each VM | never copied out or printed | VM deleted |
| Agent definitions | GraphQL on the throwaway node | — | VM deleted |
| Provider keys | test vault, host proxy | never enter a VM | proxy stopped |

## Independent Group Pick

Written from `TEST-CATALOG.md` on 2026-12-23, before reading the implementation handoff's Test Impact Plan.
Basis: requirements, design spec, the diff `0b243f0d3e..7d07dfc871`, and which tests import the changed modules.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `file-shares` | The new feature: what a node knows of shares, refusal sentences, workspace menu group | — |
| `extensions` | Contract 5 and the `shared-file-system` role, card, dialogs, page bridge, stop hooks | behaviour changed (rule 3) |
| `remote-collaboration` | `ask`/`open` channel, carrier process, split peer gateway, files by reference | — |
| `node-access` | Two new routes under `/rest/remote/` | any new route |
| `collaboration` | A file in a share is sent by reference (`SentFile`, `accept`) | rules 1, 3 |
| `skills` | Skill links in `.skills` of a shared workspace; shared materializer changed | — |
| `restart-resume` | `server-runtime` now brings runs back through `RunsBackAfterRestart`, for all runs | rule 9 |
| `workspaces` | `WorkspaceManager` refuses a run folder that can't be used | rules 3, 4 |
| `claude-runtime`, `codex-runtime`, `grok-runtime`, `deepseek-runtime` | Each one's skill materializer or backend factory changed | — |
| `agent-runs`, `teams`, `orgs`, `run-history`, `app-runtime`, `streaming`, `conversation-view` | Every run start asks the new folder check; new refusal shown in chat; new composed inputs | rules 1, 4 |
| `composer`, `run-settings` | `ChatWorkspaceMenu` is used by the new-chat surface and the run settings card | — |
| `user-files` | The receiver opens a sent file at its original path in the share | — |
| `settings` | NFS Guide removed from the Nodes page; extension card says where it runs | rule 3 |
| `web-shell` | Localization strings added and removed (en, zh-CN) | — |
| `computers` | Extension item shape changed; the computer engine role reads it | rules 3, 5 |
| `agent-packages` | Private-skills test is built on the changed materializer | — |
| `file-explorer` | Creating a workspace now asks the folder check | rule 1 |
| `server-lifecycle`, `migrations`, `projects` | Server composition and startup order changed | rule 9 |
| `phone` | The phone app shows the same workspace menu; needs `fileShares` in the target's phone query list | after the merge |
| `build-release` | `ws` became a runtime dependency, lockfile, packaged carrier, module cycles, demo operations | — |
| `others` | Always run | — |

`vitest.config.ts` gained a setup file for every server test (rule 7), so the server picks amount to the whole server
suite.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `others`, `extensions`, `remote-collaboration`, `node-access`, `collaboration`, `workspaces`, `file-shares`, `skills`, `restart-resume`, `agent-runs`, `teams`, `orgs`, `run-history`, `app-runtime`, `server-lifecycle`, `migrations`, `projects`, `web-shell`, `phone`, `computers`, `build-release` | Both | Unit: reuse IMP-23 and IMP-14 (same code). Server e2e and integration: whole suites (R03, R04). Web unit: whole suite (R05). Phone menu after the merge |
| `claude-runtime`, `codex-runtime`, `grok-runtime`, `deepseek-runtime`, `streaming`, `conversation-view`, `composer`, `run-settings`, `user-files`, `settings`, `agent-packages`, `file-explorer` | API/E2E only | Server tests in R03, R04; web tests in R05; live Claude and Codex in the journeys |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/file-shares/`, `unit/api/graphql/file-shares/` | what a node knows; schema | REQ-004, 011 | Still Valid | IMP-23 | Reuse |
| `e2e/remote-collaboration/extension-channel-two-server.e2e.test.ts` | ask/open between two built nodes | AC-003, 004, 021 | Still Valid | IMP-24 | In R03 |
| `e2e/node-access/node-access-model.e2e.test.ts` | NAS-94 to 96 | AC-003 | Still Valid (renumber at merge) | IMP-24 | In R03 |
| `integration/.../codex-thread-bootstrapper.integration.test.ts` | live Codex thread setup with materializer | UC-008 | Still Valid | skipped by gate | Run live (R09) |
| `outgoing-shared-files`, `received-files` unit tests | references and copies | AC-016 | Still Valid | IMP-23 | Reuse; E10 adds real nodes |
| extensions `shared-file-system.test.mjs` | two parts joined, scripted program and mount | AC-001 to 007, 013 | Still Valid | IMP-37 | Reuse |
| file server Go tests | protocol | AC-008 to 013 | Still Valid | IMP-32, reviewer run | Reuse |
| removed `NfsGuideCard.spec.ts`, `nfsLauncherCommands.spec.ts` | the retired tool | AC-019 | Stale / Remove (done) | diff | — |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| R01 | Both typechecks | No user sequence | types | Reused | IMP-23 (server, `6f62379da8`), IMP-14 (web, `dfbd5f6a19`) | no code change since |
| R02 | Server unit suite | No user sequence | server | Reused | IMP-23 | `6f62379da8` is the last product code |
| R06 | AC-001 to 007, 013 | No user sequence | extension | Reused | IMP-37 | extensions head unchanged |
| R07 | AC-008 to 013 | No user sequence | file server | Reused | IMP-32 | file server head unchanged |
| R08 | module cycles, test catalog | No user sequence | repository | Reused | IMP-27 | no code change since |
| R03 | AC-003, 020, 021, union e2e | No user sequence | server e2e | Existing Test | `pnpm test:e2e` in own clone | implementation ran only a subset |
| R04 | union integration | No user sequence | server integration | Existing Test | `pnpm -C autobyteus-server-ts test:integration` | implementation did not run it |
| R05 | union web | No user sequence | web unit | Existing Test | whole web unit suite | implementation ran some folders |
| R09 | UC-008 with real Codex | No user sequence | codex runtime | Existing Test | the bootstrapper file with its live gate and the vault | changed, never run |
| R10 | AC-019, AC-015 | No user sequence | browser probes | Existing Test | extensions page, remote nodes page, composer menus probes | changed pages |
| E00 | fresh production install | UC-002, as written | built server in VMs | Journey | production install of my build from the lockfile; carrier starts | changed build inputs |
| E01 | UC-001, 002; AC-001, 006, 014, 015 | UC-001, as written | page on real nodes | Journey | install, share, connect from the page; refusals; one step per computer | real page and data |
| E02 | UC-003; AC-009 | UC-003, as written | three computers, 6.8 and 7.0 | Temporary Probe | locks, one file by two, save-over and append after a look, shorter saves and git on files not looked at; several rounds | needs several machines and real mounts |
| E03 | UC-003; AC-008, QR-002 | UC-003, as written | real mount, both kernels | Temporary Probe | git, 500 files, rename, exec bit, links, 200 MB, checksums, times | real mounts |
| E04 | UC-004; AC-022, REQ-011 | UC-004, as written | page, real Claude and Codex | Journey | storage computer goes offline mid-work; second agent; returns; same message | real agents |
| E05 | UC-006; AC-012 | UC-006, as written | kill and restart, agents running | Journey | kill connected node; restart; storage away variant; ordinary run also returns | real lifecycle |
| E05f | UC-004, UC-006; AC-012 (a helper program ends while AutoByteus stays up) | design scenario "UC-004, the carrier dies", and the file program restarted or mounted again as designed | two Linux VMs | Temporary Probe | kill the file program on the storage computer, the door on the connected computer, then the carrier; time calls and check saved files | designed recoveries with no test against real processes and mounts |
| E06 | UC-006; CR-003 | Passed | storage node restart with clock off | Journey | clock some seconds ahead (the offset that makes the node refuse: it compares the caller's time with its own start), restart; then 6 min off | real clocks |
| E07 | UC-005; AC-013 | UC-005, as written | Stop, Disconnect, Off, Remove | Journey | from the page, three computers, time each | real mounts |
| E07h | UC-005; AC-013 (quit, on the storage computer) | UC-005, as written | storage computer, its own path | Temporary Probe | stop AutoByteus normally on the storage computer, look at its own path and the files, start it again; time the removal | AC-013 names quit; E05b and E19 covered the connected side only |
| E08 | UC-004; AC-010 | UC-004, as written | storage away 3 s, 14 s, frozen | Temporary Probe | product running, file calls timed | real network cut |
| E09 | UC-004; AC-011 | UC-004, as written | shared disk pulled, another at same place | Temporary Probe | disk image on the storage VM | real disk |
| E10 | UC-007; AC-016 | UC-007, as written | two real nodes, real agent | Journey | send share file, outside file, both; not-connected node; link out of the share | real nodes |
| E11 | UC-008; AC-017 | UC-008, as written | shared workspace skills, two agents | Journey | agents on two computers; one ends; share/unshare meanwhile; off and on | real agents |
| E12 | UC-008; AC-023 | UC-008, as written | ordinary folder while off | Journey | extension off; agent with a skill in ordinary folder and in share | real product |
| E13 | UC-003, 004; AC-018, 021 | UC-003, as written | node during 1 GB copy; node's own blocking calls; both ways | Temporary Probe | event loop delay measured; two shares both ways | measurement |
| E14 | UC-002; AC-003, 004, 005 | UC-002, as written | teammate node, unpair, traffic, loopback port | Journey | teammate lists nothing; unpair closes; capture traffic; listening sockets | security |
| E15 | UC-002; AC-007 | UC-002, as written | Linux root helper | Temporary Probe | other paths, options, ports, names; replaced file before the step | real helper |
| E16 | UC-009; AC-019 | UC-009, as written | Nodes page, documents | Journey | page, old link, search | real page |
| E18 | UC-002; N-8 | UC-002, as written | real network program through a real DERP relay | Journey | Headscale with DERP; both nodes join with the program; share and work over it | real program, own control server |
| E19 | UC-001 to 006 on macOS; AC-006, 008, 010, 013; N-1 | UC-001, as written | macOS VM as connected and as storage computer | Journey | password window over VNC; mount; files; locks; ends; unsigned app prompts | real macOS |
| E20 | UC-003; AC-009 (a Mac as one of the computers) | Passed | macOS VM and two Linux VMs at once | Temporary Probe | the E02 rounds with the Mac as third computer; measured how late each computer sees another's change; commits one computer after another | AC-009 names macOS; added after E19 |
| E21 | UC-003, 004; AC-021 on macOS | UC-003, as written | macOS VM and a Linux VM, both ways | Temporary Probe | E13 on the Mac node: blocking calls at once on both, storage frozen, a real agent started there | AC-021 names macOS; E13 covered Linux only |
| E22 | UC-004; AC-011 with a Mac as storage computer | UC-004, as written | disk image on the macOS VM | Temporary Probe | force the shared disk out, put another of the same name there, put the first back | AC-011 names both systems; earlier Mac proof was the program alone (IMP-26) |
| E23 | UC-008; AC-017 on macOS | UC-008, as written | macOS VM, real Claude agent | Journey | a skilled agent on the Mac node in the connected folder | REQ-008 says every computer; E11 covered Linux only |
| E24 | UC-006; AC-012 on macOS | UC-006, as written | macOS VM, real Claude agent | Journey | force-kill AutoByteus on the Mac with an agent in the share, start it | the leftover-mount cleanup has its own Mac variant; E19 only stopped it gracefully |
| E25 | UC-002; AC-005 on macOS | No user sequence | macOS VM | Temporary Probe | listening sockets of the node and the file server | loopback only must hold on both systems |
| E26 | AC-008 to 013 on x86-64 (platforms darwin-x64, linux-x64) | No user sequence | the released x86 builds of the file server | Temporary Probe | the Go tests built for x86-64, run through Rosetta on the Mac and in a Linux VM | the extension lists x64 platforms and `stat_linux_amd64.go` is code only x86 runs; every computer used so far is arm64. There is no E17 |

- Test progress log needed: Yes (`api-e2e-test-progress.md`).

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| E06 | The owner's storage computer keeps a clock some seconds off; its AutoByteus restarts (update, reboot) while another computer is connected; the other computer keeps retrying | the owner, by updating or rebooting; a computer without working time sync | one: the clock is off | the clock is set back with time sync off; in real use such a drift lasts days | Passed | — |
| E20 | The owner's agents on two computers, one of them a Mac, work in one git repository in the shared folder; one commits, and the other commits right after | the owner's agents, as a team in one repository (UC-003; REQ-004 names git and several computers) | one: the second commit within about 3 s of the first (measured: the Mac sees another's change up to 3.1 s late) | the script starts the second commit at once; agents taking turns in a conversation usually take longer than 3 s, two working at once need not | Passed | — |

## Durable Coverage To Add

None planned. A defect found gets a regression test where one can hold it.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None beyond the implementation's removals.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| Signed app's macOS prompts (N-1) | signing is the release's | two page sentences | Yes (needs the release build) | before release |
| Phone workspace menu; node-access cases after merge | target has a new phone query list | menu empty on phone | No | after the merge (delivery) |
| Real x86-64 computer (E26 ran the x86-64 builds emulated, without mounts), real external USB disk, real slow network, real Tailscale account | not available | unknown | Yes | tell the founder |

## Ambiguities Or Reroute Triggers

None at the start.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Durable coverage will be added/updated/removed: No
- Reroute required before execution: No
- Notes: live Claude runs on DeepSeek's model; the behaviour under test is the agent program and AutoByteus, not the model.

## Round 2 (API-REV-002): after SR-010, IR-005 and the merge of `origin/personal`

- Trigger: source review pass CRR-006 (round 4), from `/code_reviewer`.
- Code under test: AutoByteus `a2b36d98ca` (merge `36575baa5d`), extensions `445864b`, file server `b8a0b9b`.
- What changed since round 1 (`7d07dfc871` / `28cffb6` / `d2b23db`): the Mac's mount options (extension), the door repeats an
  answer for 50 ms on macOS (file server), `fileShares` on the phone's query list and the merged base (AutoByteus). The
  ticket's own AutoByteus product code is otherwise the same.
- Requirements now: SR-009 and SR-010. AC-009 names the **edit** (read all, change a line, save all) and a git commit on a
  Mac that read or looked shortly before another computer's change. DEC-834-21 sets the one allowed window: an edit begun
  less than 0.05 s after the other's save. QR-002 unchanged: 500 small files within 5 s, 200 MB within 10 s.
- **What round 1 got wrong:** it marked AC-009 proven with no edit case. An edit on a Mac within about 3 s of another
  computer's save removed that save (AR-014). Round 1's probes saved over and appended but never read a file, changed it
  and saved it. Round 2 tests that shape first.

### Independent Group Pick (round 2)

Written from `TEST-CATALOG.md`, the changed requirements and design, and the diffs, before opening the implementation
handoff, its Test Impact Plan and its merge plan.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `file-shares` | The feature; `fileShares` is now on the phone's list | — |
| `phone` | The phone's workspace menu shows shares; base changed what a phone may ask | visible on the phone |
| `node-access` | NAS-99 to NAS-101 renumbered; base moved the phone list; `node-access-model` e2e resolved by hand | rule 3 |
| `remote-collaboration` | `extension-channel` and `peer-node-offer-resolver` tests resolved by hand; base changed pairing (944) | — |
| `extensions` | The private-network test helper (extension description) resolved by hand; GraphQL type changed on both sides | rule 5 |
| `file-explorer` | `search-content-http` e2e resolved by hand | — |
| `settings` | `NodeManager.vue` changed on both sides | — |
| `collaboration`, `user-files` | An integration test of each changed on both sides | — |
| `others` | Always | — |

Outside this catalog: the extensions repository's test file and the file server's Go tests (both changed).

Union after reading the handoff's Test Impact Plan and merge plan (IMP-41 to IMP-45): no group in my pick lacks a
recorded run or a planned case. `phone`, `node-access`, `file-shares`, `remote-collaboration`, `extensions` were run by
the implementation on the merge (IMP-42, 43, 44, 45); what those runs cannot show (the phone's menu rendered, the
node-access rules between real nodes) is E30 and E31.

### Planned Cases (round 2)

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| R11 | UC-003; AC-009 (the door's rule, CR-009) | No user sequence | file server, `internal/door` | Durable test added | add the reviewer's case to `repeated_test.go`; `go test`, `-race`, `vet`; remove the condition and see it fail | one half of the rule has no test |
| R06 | AC-001 to 007, 013 | No user sequence | extension | Reused | IMP-40 (`445864b`, same commit) | unchanged since |
| R07 | AC-008 to 013; the x86-64 builds (E26) | No user sequence | file server | Reused | IMP-39 (`b8a0b9b`, same commit; includes amd64 tests under Rosetta) | product code unchanged since |
| R12 | merge: typechecks, build, catalog, module cycles, codegen | No user sequence | repository | Reused | IMP-41 (`36575baa5d`; after it only ticket files) | |
| R02 | server unit and architecture suite | No user sequence | server | Reused | IMP-42 (same) | |
| R03 | e2e and integration where the merge's sides meet; two-server delegation | No user sequence | built server | Reused | IMP-43, IMP-44 (same) | |
| R05 | web specs of both sides | No user sequence | web | Reused | IMP-45 (same) | |
| E00 | production install of the merged server with the new extension and program | UC-002, as written | built server on the VMs | Journey | install from the lockfile; node up; carrier starts | new build inputs from the base |
| E01 | UC-001, 002; AC-001, 006 | UC-001, as written | page on real joined nodes | Journey | join, share, connect (two Linux, one Mac) on the merged server; mount options as the Mac reports them | base changed pairing; the mount options changed |
| E27 | UC-003; AC-009 (edit on a Mac), DEC-834-21, AR-016 | Passed | macOS VM connected, Linux VM saving | Temporary Probe | Linux saves (in place, by rename, delete and create, append); the Mac, which read, looked at or listed before, edits after 0 to 3 s; count removed saves and cut reads; evidence 14's saves on the Mac | the defect round 1 missed |
| E28 | UC-003; AC-009 (git on a Mac beside Linux) | Passed | same | Temporary Probe | Linux commits; the Mac, which looked at the repository just before, commits at once | AC-009 names it |
| E20 | UC-003; AC-009 (three computers at once, a Mac one of them) | UC-003, as written | Linux 7.0 storage, Linux 6.8, macOS | Temporary Probe | locks (with the Mac winning some), one file by two, save over, append, edits; several rounds | round 1's Mac rounds had no contested lock and no 6.8 with the new program |
| E03 | UC-003; AC-008, QR-002 on a Mac | UC-003, as written | real mount on the Mac | Temporary Probe | git, 500 small files, rename, exec bit, links, 200 MB also in small pieces, checksums, times, network delay measured | the Mac now asks about every file |
| E08 | UC-004; AC-010 on a Mac | UC-004, as written | Mac connected, storage away 3 s, 14 s, frozen | Temporary Probe | file calls timed | the Mac's options changed |
| E09 | UC-004; AC-011 with a Mac connected | UC-004, as written | shared disk pulled at the storage computer | Temporary Probe | disk image on the Linux storage VM; calls on the Mac | same; E22 (Mac as storage) stands, that side is unchanged |
| E21 | UC-003, 004; AC-021 on macOS | UC-003, as written | Mac node's own calls | Temporary Probe | blocking calls of the node at once, storage frozen, an agent started there | AC-021 names macOS |
| E29 | UC-002; AC-005, REQ-002 (another account on the Mac) | Passed | macOS, second account | Temporary Probe | the owner looks; the other account asks for the same file at once, repeatedly | the door now answers some questions itself |
| E30 | UC-003, UC-004; AC-015, AC-022 on the phone | UC-003, as written | paired phone, mobile page, real joined node | Journey | workspace menu shows the share; choose it; a real agent works there; storage away: the chat says why | the phone list changed in the merge |
| E31 | AC-003; NAS-99 to NAS-101 | No user sequence | real joined nodes | Temporary Probe | own node reaches the routes; a teammate's node, a phone, the owner credential and no credential are refused | run in-process only since the renumbering |
| E32 | UC-003; AC-009 (an edit and a commit on a Mac), AR-014; the handoff's "to repeat" list | UC-003, as written | real Claude agent on the Mac node, Linux laptop saving and committing | Journey | the agent reads a file, waits, the laptop changes and commits it, the agent edits with its edit tool and commits; both changes and both commits on the storage disk | added during the run: that list asks for it with an agent, E27/E28 use scripts |
| E33 | design: "Never in a log: tokens, the secret, file names of the user's files" | No user sequence | the three nodes' log files | Temporary Probe | search each node's logs on the node itself for the mounted token, the owner credential, the model key stand-in and names of files used in the share | added during the run: the VMs were about to be deleted and round 1 did not record this |

Round 1's other cases stand: E04 to E07h, E10 to E16, E18, E22 to E26. The product code they exercise did not change
(the extension's one changed line is the Mac's mount options; the door keeps nothing on Linux), and the merged base did
not change the private-network pairing that E18 used (`peer-pairing.ts` only orders addresses for an ordinary pairing,
which E01 covers).

### Reality Checks (round 2)

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| E27 | Two agents, one on a Mac, work on one file in the shared folder; the other saves; the Mac's agent, which read or listed it a moment before, reads it, changes a line and saves | the owner's agents working as a team in one folder (UC-003; AC-009 names it) | one: the Mac's edit begins within about 3 s of the other save | the script starts the edit a chosen time after the save ends; below 0.05 s only to measure DEC-834-21's window | Passed | — |
| E28 | Two agents commit in one repository in the shared folder, one right after the other, the Mac second | the same | one: within about 3 s | the script starts the Mac's commit at once | Passed | — |
| E29 | A second person has an account on the owner's Mac; a program of theirs looks at a file in the mounted share while the owner's agent works in it | a shared family or office Mac (REQ-002 names it) | two: a second account in use, and a question within 50 ms of the owner's | the script asks in a tight loop from both accounts | Passed | — |
| E32 | The owner's agent on a Mac reads a shared file; before it edits it, his agent on another computer saves and commits it; the Mac's agent edits and commits | two agents of one owner on one project (UC-003; AC-009 names it) | one: the other save falls between the read and the edit | the agent is told to run a command that waits, so the laptop's save falls there | Passed | — |

### Changes While Running (round 2)

- E32 and E33 were added (their rows above say why).
- QR-002: E03 measured 14.2 to 21.0 s for 500 small files on a Mac against "within 5 s". Sent to the Solution Designer as
  the reviewer asked; SR-011 (`9100e80d33`, DEC-834-23) restates it as 25 s on a Mac, without a design or build change.
  E03's result is judged against the restated text and was not repeated.
- E30: the phone app has no "Shared File System" group (its new-run sheet has its own folder list); the plan's "workspace
  menu shows the share" step does not exist there. No requirement names the phone app.

## Round 3 (API-REV-003): after SR-013, SR-014 and IR-006 (the two failures delivery found with the signed app)

- Trigger: source review pass CRR-009 from `/code_reviewer`.
- Code under test: extensions `b56bb72`, file server `3842a84`; AutoByteus is the released beta `1.5.21-beta.5`
  (its code is unchanged by this round; the ticket branch differs from that tag only outside the node).
- Guidelines read: AutoByteus `TESTING.md` (desktop: drive the packaged window over Chromium remote debugging; a
  refusal is judged by what a desktop user sees, in a disposable guest), extensions `TESTING.md`, file server `TESTING.md`.
- Changed behaviour: (N1-A) on a Mac, when `umount -f` leaves the folder mounted, `diskutil unmount force` follows, and a
  refused folder is unmounted before its stream ends; (N1-B) `check` refuses a folder on a network drive.
- What is left from before: API-REV-002's cases stand for everything else. The changed lines run only on an unmount and
  on `check`.

### Independent Group Pick (round 3)

Picked from the two diffs before reading the implementation handoff.

| Group | Why |
| --- | --- |
| extensions `tests/shared-file-system.test.mjs`, `pack-and-catalog` | the extension's server, page words and package changed |
| file server `go test ./...` (`internal/folder`) and the four platform builds | `check.go` changed |
| AutoByteus catalog groups (`file-shares` and others) | none: no AutoByteus code changed since API-REV-002 |

### Planned Cases (round 3)

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| R13 | AC-001, 013 | No user sequence | extension | Existing Test | `node --test` of the shared-file-system and package suites on `b56bb72`, or reuse | changed suite |
| R14 | AC-001 | No user sequence | file server | Existing Test | `go test ./...`, `vet`, four platform builds on `3842a84`, or reuse | changed check |
| R15 | UC-002 | No user sequence | packaging | Temporary Probe | fresh clones: pack the extension, build the programs, sign a test catalog | the build inputs of this round's run |
| E34 | UC-002; AC-006 | UC-002, as written | signed beta on a macOS VM with system protection on; Linux storage computer | Journey | install the app, install the extension from the test list, pair, connect | the setup every case below needs |
| E35 | UC-005; AC-013 (refused), REQ-009 | Passed | signed app | Journey | "Don't Allow", then Disconnect; time until the folder is gone | N1-A |
| E36 | UC-005; AC-013 (Turn off) | Passed | signed app | Journey | "Don't Allow", then Turn off; folder locked; Turn on | N1-A |
| E37 | UC-005; AC-013 (Remove) | Passed | signed app | Journey | "Don't Allow", then Remove | N1-A |
| E38 | UC-006, 005; AC-013 (quit) | Passed | signed app | Journey | "Don't Allow", quit AutoByteus, start it again, Disconnect | N1-A, the restart |
| E39 | UC-006; REQ-009 | Passed | signed app | Journey | refused and mounted, the app is force-quit, started again | what a killed node left is cleared with the same unmount |
| E40 | UC-005; AC-013 | Passed | signed app, System Settings | Journey | "Don't Allow", later allow, then Disconnect | asked for; delivery saw it stay stuck |
| E41 | UC-004, 005; AC-013, DEC-834-26 | Passed | signed app and storage computer | Journey | Mac refused: Stop sharing on the storage computer, several runs; storage lost, then Disconnect; time until gone | the 10 s case |
| E42 | UC-005; AC-013 | UC-005, as written | signed app with access | Journey | "Allow", then Disconnect, timed | regression of the normal path |
| E43 | UC-005; AC-013 | UC-005, as written | real Linux connected computer | Journey | connect, Disconnect, timed | asked for; Linux path unchanged |
| E44 | UC-001; REQ-001, AC-001 | Passed | signed app's page on the Mac | Journey | Share on an SMB and on an NFS drive (en, zh), with a name fault at once, through a link; a disk image is still shared | N1-B; SMB never tried |
| E45 | UC-001; REQ-001 | Passed | real Linux node with its page's action | Journey | Share on CIFS, NFS and SSHFS drives and through a link; a second local disk is still shared | N1-B on Linux |

### Reality Checks (round 3)

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| E35, E36, E37 | Connect on a Mac, macOS asks, the user presses "Don't Allow", later ends the connection or the extension | the owner; "Don't Allow" is macOS's highlighted button | none | the answer is clicked in the system's own window | Passed | — |
| E38 | The same, then he quits AutoByteus and opens it again | the owner | none | — | Passed | — |
| E39 | A refused folder is mounted; AutoByteus is force-quit or crashes; he opens it again | a crash or a force quit of a desktop app | one: the app ends without stopping | the app is killed | Passed | — |
| E40 | "Don't Allow", he reads the page's sentence, allows it in System Settings, then disconnects | the owner, following the page | none | — | Passed | — |
| E41 | A Mac that refused keeps the connection; on the other computer he presses Stop sharing, or that computer goes away | the owner with two computers | two: refused and kept, then ended elsewhere | the storage computer's network is cut for "lost" | Passed | — |
| E44, E45 | He picks a folder on his NAS to share | an owner with a network drive mounted | none | — | Passed | — |
| E46 | Disconnect or Turn off while macOS's question is still open | the owner, clicking behind a system alert | one | — | Drop | SR-014 asks for no evidence; AC-013's sentence does not name it |

### Changes To The Plan While Running (round 3)

- **Added E35b** (a second "Don't Allow" then Disconnect, from a reset permission) and **E36b** (the same for Turn off and
  on): the first failures came out of one session, so each was repeated from a clean refusal. Both reality checks are
  those of E35 and E36. Results in the report.
- **E37** was extended by installing the extension again and connecting, the step a user takes next; **E41** by pressing
  Dismiss, the only button the stopped row offers.
- Durable coverage: nothing added. The failures lie in how macOS and the node answer, which the extension's stand-ins do
  not model; the report's scorecard names what the stand-in should do, for the fix.
- E46 stayed dropped.


## Round 4 (API-REV-004): after SR-015, IR-007 and CRR-011 (the fix for F-01 to F-03)

- Trigger: source review pass CRR-011 from `/code_reviewer`.
- Code under test: extensions `fc0bbf5` (changed since `b56bb72`), file server `3842a84` (unchanged); AutoByteus is the
  released `1.5.21-beta.5` (the ticket branch changed only documents since round 3).
- Guidelines read: AutoByteus `TESTING.md`, extensions `TESTING.md` (with its Fresh-start build section).
- Changed behaviour (diff `b56bb72..fc0bbf5`): a connection is over once its folder is unmounted, a refused removal of
  the empty folder no longer fails it; a refused mount is `notAllowedHere` and tried again every 5 s; "Disconnect" beside
  "Connecting…"; `unmount` compares the mount's source; `drop` takes a connection up again when both unmounts fail.
  These run on every Disconnect and Dismiss, on both systems, not only on a refused Mac.

### Independent Group Pick (round 4)

Picked from the diffs, the changed requirements and the design before opening the implementation handoff.

| Group | Why |
| --- | --- |
| extensions `tests/shared-file-system.test.mjs`, `pack-and-catalog`, with the release job's commands on a fresh clone | the extension's server, page and package changed |
| file server `go test ./...` | none needed: unchanged since IMP-48 |
| AutoByteus catalog groups | none: no AutoByteus code changed |

### Planned Cases (round 4)

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| R16 | AC-001, 013, 014 | No user sequence | extension | Reused (IMP-54) | judge its log | changed suite |
| R17 | AC-001 | No user sequence | file server | Reused (IMP-48) | `3842a84` unchanged | — |
| R18 | UC-002 | No user sequence | build and packaging | Temporary Probe | fresh clone of `fc0bbf5`: `npm test`, `pack.mjs shared-file-system --expect-version 1.0.0` | a runner starts with nothing; the pack is what the VMs install |
| E50 | UC-002; AC-006 | UC-002, as written | signed app, protection on; Linux storage and connected computers | Journey | install the new build from a test list, pair, share, connect | setup for every case below |
| E35 | UC-005; AC-013, 014 | Passed | signed app | Journey | "Don't Allow", Disconnect; time until unmounted; row, record, folder | F-01 again |
| E35b | UC-005; AC-013, 014 | Passed | signed app | Journey | fresh refusal, Disconnect, Connect again at once | F-01 again, and the mount macOS then refuses |
| E36 | UC-005; AC-013 (Turn off), 014 | Passed | signed app | Journey | refused, Turn off (timed), Turn on | F-02, F-03 again |
| E36b | UC-005; AC-014 | Passed | signed app | Journey | refused, Turn off and at once Turn on, several times; count connections and door programs; read the log | reviewer's item 2; the source comparison |
| E37 | UC-005; AC-013 (Remove) | Passed | signed app | Journey | refused, Remove (timed), install again, connect | not run on this build by anyone |
| E38 | UC-005, 006; AC-013 (quit), 014 | Passed | signed app | Journey | refused, quit, start, Disconnect | failed in round 3 |
| E39 | UC-006; AC-013, 014 | Passed | signed app | Journey | refused and mounted, force-quit, start; row and button; Disconnect | failed in round 3 |
| E41 | UC-004, 005; AC-013 | Passed | signed app and storage computer | Journey | refused: Stop sharing on the storage computer (timed), then Dismiss | failed in round 3 |
| E47 | UC-005; AC-014 | Passed | signed app, System Settings | Journey | a mount macOS refused; allow in System Settings; do not press anything | reviewer's item 3 |
| E42 | UC-005; AC-013 | UC-005, as written | signed app with access | Journey | "Allow", files, Disconnect, Turn off and on (timed) | `unmount` and `drop` changed for every case |
| E43 | UC-005; AC-013 | UC-005, as written | real Linux connected computer | Journey | connect, files, Disconnect (timed) | `drop` changed |
| E48 | UC-006; AC-014 | Passed | signed app and Linux, storage computer off | Journey | the app starts while the storage computer is off; press the button beside "Connecting…" | new button, outside a refusal |
| E44, E45 | UC-001; AC-001 | (as round 3) | — | Reused | network drives refused: file server and `check` unchanged | — |

### Reality Checks (round 4)

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| E35 to E39, E41 | As in round 3 (reality checks there) | the owner | as there | as there | Passed | — |
| E47 | "Don't Allow", end the connection, connect again within the minutes macOS still refuses (or restart), the row says "Not allowed by macOS", he allows it in System Settings | the owner, following the page | none | the answer and the switch are clicked in macOS's own windows | Passed | — |
| E48 | The storage computer is switched off or asleep; he opens AutoByteus on the other one; the share says "Connecting…"; he presses "Disconnect" | the owner with two computers | none | the storage computer's VM is stopped or its network cut | Passed | — |
| E49 | Both `umount` and `diskutil unmount force` fail on a Disconnect | nobody: no real sequence known that leaves a forced unmount failing | would need me to break the system's tool | the tool itself | Drop | the stand-in suite covers the code (IMP-54); not proven on a real system |

### Changes To The Plan While Running (round 4)

- **E47 ran three times.** macOS let the mount through by itself before the switch could be flipped in the first two; the
  third had System Settings opened in advance, and there the mount was still refused when it was allowed.
- **E48** also ran with a storage computer that accepts and never answers, because with the machine powered off the
  forwarder closed at once and "Connecting…" lasted under a second. It did in both.
- **E49** stayed dropped. **E44, E45** reused. Durable coverage: nothing added; the extension's macOS stand-in now does
  what round 3 asked for (refuses `rmdir` and the next mount; streams end before `stop`).

