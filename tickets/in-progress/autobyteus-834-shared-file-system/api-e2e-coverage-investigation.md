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
