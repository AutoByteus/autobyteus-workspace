# API/E2E Coverage Investigation

autobyteus-927 part 1: the tools `start_evaluation_instance` and `stop_evaluation_instance`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (at `bc1bc37d51`)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-047, SR-049, SR-050)
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `follow-ups.md`, `probes/implementation/`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-003)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-001)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (after the first result)
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: source review passed (CRR-001), 2026-12-29
- Prior Investigation Reviewed: `N/A`
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

An agent whose definition lists the two tools can start an evaluation instance (a second process of the same server
on 127.0.0.1 with its own temporary data folder), use it through its API with the returned credential file and
`nodeJsProgram`, and stop it. The instance reaches models with the accounts and keys in use in the app. The instance,
its folder and the chats its test runs made in the vendor programs' homes are removed: on stop, on a failed start,
when the builder's conversation ends, after 60 minutes without a record change, when the app closes, and at the next
start after a kill. At most six at once.

Acceptance criteria to prove: AC-012, AC-013, AC-023, AC-025 (REQ-012, REQ-013, REQ-016, REQ-007/009/023 as far as
instances go).

Evidence decisions (SR-050, received 2026-12-29):

- DEC-037: a real key copied into an instance is accepted as not tried. To prove with invented values: every kind of
  key copied; a run on AutoByteus and one on DeepSeek Harness reach a stand-in with exactly the copied key; a node
  that takes its keys from a second test node's shared Key Vault starts an instance with them, also with that node off.
- DEC-038: Windows is accepted as not tried for part 1 (condition of part 2). To do: the server in a Linux image with
  the image's way of installing runtimes, and the WSL image layer on top.

Safety rule from the same message: never start an instance from a node connected to the real test vault (it would
copy real keys). No test node of this round gets `AUTOBYTEUS_TEST_VAULT` pointing at it.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-002 and UC-008 (runtime and login), UC-007 (several at once), UC-009 (app closed or
  killed), UC-011 (stop or delete), UC-012 (normal chats unchanged), UC-014 (first test).
- Real-use scenarios added: builder as a member of a team (API-13); a tested package that is a team whose members
  delegate (API-11); old and new tested at once from one workspace (API-11).
- Scenarios that fit no listed use case: `None`.
- Rejected by the designer as technically possible but unsupported: a program a tested agent detaches completely
  (AC-012 known limit, E-45). Not tested.
- Known limit carried from CRR-001 (CR-003): Antigravity's `conversation_summaries.db` can keep a removed chat's ID,
  folder and first prompt; vendor databases are not to be edited. Recorded when seen, not counted against AC-012.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-014 first test | New | requirements-doc, design-spec | Prove with a real builder on a signed-in account (API-14) |
| UC-008 test not possible | New | REQ-012, AC-025 | Prove the missing login or key is named per runtime (API-09) |
| UC-002 runtime of the tested agent | New | REQ-013, AC-025 | Each runtime answers; added account used (API-10, API-11, API-17) |
| UC-007 several at once | New | design limit 6 | Six real instances, seventh refused (API-07) |
| UC-009 app closed or killed | New | AC-013 | Built app: force-quit during a test, restart, conversation goes on (API-15) |
| UC-011 stop or delete | New | AC-023 | Stop, delete, team stop (API-13) |
| UC-012 normal chats | Passing through | REQ-016 | Tool lists unchanged for agents without the tools (API-02, API-06) |
| Server stop on broken parent channel | Changed | design-spec | Reused IMP-01/02 |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `evaluation-instances/` | 58 unit tests (IMP-13) | Real processes, files, timers | Built server |
| API / transport / contract | Yes | two tools, native and MCP adapter | unit; platform-completeness | Vendor runtimes calling the tools over MCP | Live with real CLIs |
| Frontend component / state | No | no web file changed | IMP-07, IMP-17 | None | None |
| Browser integration / user journey | No | existing tool cards | — | None | None |
| Authentication / session / permissions | Yes | instance credential, runtime accounts, keys | unit | Real CLI sign-ins and account folders | Built server, real CLIs |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | Yes | server under Electron (`ELECTRON_RUN_AS_NODE`, `nodeJsProgram`), app quit and kill | IMP-11 (implementation) | Real builder; conversation after a kill | Isolated desktop app |
| Process / lifecycle | Yes | spawn, stop, sweep, parent channel | IMP-01..03, IMP-14 | 60 minutes on a real clock; 6+1 instances; delete and team stop | Built server |
| Persisted-data transition | No | only a new temporary folder | — | — | — |
| Worker / queue / distributed coordination | Yes | keys from another node's shared vault | none | DEC-037.3 | Two built servers |
| External integration | Yes | vendor programs' chat stores; Linux image runtimes | unit; IMP-11/12 (by name) | Leftover content; team member chats; Linux | Real CLIs; container |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927`, branch
  `codex/autobyteus-927-agent-evaluation-place`.
- Project type and runtime stack: pnpm monorepo; Fastify/TypeScript server, Electron desktop app, Node 22.
- Testing guideline: `TESTING.md` (repository root) and `TEST-CATALOG.md`.
- Conflicting instructions: design-spec said real keys through the test vault, TESTING.md rule 4 forbids importing
  them; settled by DEC-037.
- Changed build-input paths (`git diff --name-only 91535cd232..HEAD` against TESTING.md "Fresh-start build"): `None`
  (no manifest, lockfile, tsconfig, script, Prisma, docker or workflow file; the new `autobyteus-ts` imports are of a
  package the server already builds on). No fresh-start case. IMP-14 also built a clean archive on Linux.
- Required secrets available: `N/A` (invented keys; vendor CLIs use this computer's own sign-ins).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | testing rules | `env -i` with an allowlist for any server; never the user's app, data, node containers or CLI config; signed-in CLIs need real `HOME`, `USER`, `LOGNAME`; `CODEX_HOME` with a symlinked `auth.json`, AGY token copy only; stop what you started |
| `TEST-CATALOG.md` | groups and layers | `pnpm test-catalog:files <group>`; `pnpm check:test-catalog` |
| `implementation-handoff.md` | build workaround (FU-002) | the web type gate runs out of memory in this worktree; build the app by the other steps of `build:electron:mac` |
| `docs/isolated-app-instances.md` | desktop test instances | `pnpm isolated-app start|stop|list`, private data root |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build | `autobyteus-server-ts` | `pnpm build` | exists for this source | `dist/app.js` | — |
| Built server (test node) | per-run root `/private/tmp/api927/<run>` | `node dist/app.js --host 127.0.0.1 --port <free> --data-dir <root>` | allowlisted env; loopback; launch credential | `/rest/health` | signal the pid the run started |
| Desktop app | `autobyteus-web` | build steps without `typecheck`, then `pnpm --silent isolated-app start` | one heavy run at a time | backend URL healthy | `isolated-app stop <id>` |
| Linux image | repository root | `docker build -f autobyteus-server-ts/docker/Dockerfile.monorepo` then `docker/wsl/Dockerfile.wsl` | arm64 | container logs, health | `docker rm -f -v` of my own containers; images I built removed |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Tested packages (agents, a team) | small package folders written by the probe | per-run root | deleted with the root |
| Model stand-in | `probes/implementation/fake-model.mjs`, `tests/e2e/helpers/scripted-team-model.ts` | loopback only | process ends with the probe |
| Invented keys | public Key Vault API of the test node | never real values | die with the test data dir |
| Vendor sign-ins | this computer's own CLIs (default account) | real turns, small models; chats removed by the feature; my controls removed by exact ID | checked at the end |
| Added accounts | the app's account folders in the test data dir; `auth.json` symlinks, AGY token copy | user's own added accounts not touched | test data dir removed |

## Independent Group Pick

Note: I had read the whole implementation handoff, its Test Impact Plan included, before picking. The pick below was
made from the catalog and the diff, but it is not independent of that plan.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `evaluation-instances` | the feature | — |
| `server-lifecycle` | shutdown, composition, tool loader | 9 |
| `migrations`, `projects`, `nodes`, `remote-collaboration`, `app-runtime` | server composition | 9, 2 |
| `agent-tools`, `mcp-and-tool-lists`, `running-agent-updates`, `collaboration` | two new tools in the registry and the adapter list | 2 |
| the seven runtime groups (`autobyteus`, `codex`, `claude`, `antigravity`, `grok`, `deepseek`, `acp`) | the tools reach every runtime | 2 |
| `work-journal` | journal converters | — |
| `others` | always | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| all groups above | Both | reuse IMP-04/05/13 for unit and integration; add and run e2e under `evaluation-instances`; run the ungated e2e files of the other groups (API-06) |

### Group Evaluation

Filled after the cases run.

| Group | Test Files Now | Your Answer | Reason | The Plan's Answer | Where They Differ |
| --- | --- | --- | --- | --- | --- |
| `evaluation-instances` | 7 unit, 1 e2e | One feature | every file is about an instance: its tools, who may start and stop it, its folder, process, keys, records, chat removal, and (e2e) the whole on built servers | new group | the e2e folder and its one file were added by this round |
| `server-lifecycle` | as before; 3 changed by the implementation | One feature | the changed tests are about the server's stop (broken parent channel) and the tools registered at startup | still one feature | none |
| `others` | as before; 1 changed by the implementation | The catch-all it is | the changed test is the server-wide boundary guard it already held | still one feature | none |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/evaluation-instances/*` (6 files) | owner, process, keys and environment, records, chat removal, caller | AC-012/013/023/025 | Still Valid | IMP-13 | reuse |
| `tests/unit/agent-tools/evaluation-instances/*` | both tool forms, refusals | REQ-016 | Still Valid | IMP-13 | reuse |
| `tests/unit/shutdown/server-process-shutdown.test.ts`, `tests/e2e/shutdown/embedded-ipc-shutdown.e2e.test.ts` | broken parent channel stops the server | AC-013 | Still Valid | IMP-01/02 | reuse |
| `agent-tool-loader.test.ts`, `application-framework-boundaries.test.ts` | exact tool unit list | REQ-016 | Still Valid | IMP-04 | reuse |
| `agent-work-journal/.../platform-completeness.test.ts`, adapter-list tests | every tool has a converter and adapter | REQ-016 | Still Valid | IMP-04/05 | reuse |
| server e2e of the picked groups | tool lists, composition, startup | REQ-016 | Still Valid (to confirm by running the ungated ones) | — | API-06 |
| no e2e of evaluation instances | — | AC-012/013/023/025 | — | only probes exist | add DUR-01 |

## Planned Cases

Narrowest first.

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-009; AC-013 | No user sequence | server shutdown | Reused | IMP-01, IMP-02 | shutdown source unchanged since |
| API-02 | REQ-016 | No user sequence | unit, integration, journal, architecture layers of the picked groups | Reused | IMP-04, IMP-05 | later commits change only the feature's own files (API-03, API-04) |
| API-03 | AC-012, AC-013, AC-023, AC-025 | No user sequence | the feature's unit tests | Reused | IMP-13 (58 tests) | source unchanged since `6d5ade92b9` |
| API-04 | — | No user sequence | typecheck, module cycles, catalog, hygiene | Reused | IMP-06, IMP-09, IMP-10 | same |
| API-05 | UC-009, UC-011; AC-013, AC-023 | No user sequence | whole area on a built server, Linux, fake model | Reused | IMP-14 (28 checks) | source unchanged since |
| API-06 | UC-012; REQ-016 | No user sequence | ungated server e2e of the picked groups | Existing Test | `vitest run` on their `server-e2e` files under `env -i` | the implementation did not run these |
| API-07 | UC-007; design limit 6 | Passed | six real instances at once; the seventh refused | Temporary Probe | built server, six starts by runs, a seventh, stop one, start again | real processes; unit covers the rule durably |
| API-08 | UC-002, UC-014; AC-025, DEC-037.1/.2 | UC-014, as written | every kind of key copied; AutoByteus and DeepSeek Harness runs reach the stand-in with the copied key | Temporary Probe | built server; every keyring and custom providers with invented values; read each back from the instance; runs in the instance | needs dsh and a network preload; DUR-01 keeps the keyring and custom-provider part |
| API-09 | UC-008; AC-025 | UC-008, as written | the missing login or key is named in an instance, per runtime | Temporary Probe | built server with empty vendor homes and no keys; one run per runtime in the instance | needs vendor programs |
| API-10 | UC-002; AC-025 | Passed | added account in use (Codex, Grok, Antigravity; Claude as far as possible) | Temporary Probe | add and switch accounts on the test node; run in the instance; chats in the added folder, removed at stop | needs vendor programs and sign-ins |
| API-11 | UC-002, UC-007; AC-012, AC-025 | Passed | team with members on four vendor runtimes that use tools and delegate; old and new at once; content search after removal | Temporary Probe | built server, real default accounts; marker in files the agents write; after stop search names only | vendor behaviour; unit covers the removal rule |
| API-12 | UC-014; AC-012, AC-023 | Passed | the two tools called by a builder on each of Claude, Codex, Antigravity, Grok | Temporary Probe | one start and one stop per runtime | vendor MCP clients and their time limits |
| API-13 | UC-011; AC-023 | UC-011, as written | stop then delete; builder as team member, team stopped | Temporary Probe | built server, fake model | unit and IMP-03 cover stop; delete and team not yet |
| API-14 | UC-014; AC-012 | UC-014, as written | built desktop app, real builder on Claude with the subscription, no key | Journey | isolated app; builder calls start, runs a script with `nodeJsProgram` against the instance, stops | the criterion's own journey |
| API-15 | UC-009; AC-013, AC-023 | UC-009, as written | built app force-quit during a test; restart; the conversation goes on | Journey | isolated app; long command in the tested agent; kill the app; restart; send the next message | shell lifecycle |
| API-16 | UC-014; AC-023 | Passed | 60 minutes without a record change, real clock | Temporary Probe | built server; start, one run, then nothing for 62 minutes | constant timer; unit covers the rule durably |
| API-17 | UC-002; AC-025, DEC-038 | UC-002, as written | arm64 Linux image of this source with the image's way of installing runtimes; each runtime in an instance; removal | Temporary Probe | image build; runtimes installed by the node; programs pointed at a scripted model | needs a container and vendor installs |
| API-18 | UC-002; AC-025, DEC-038 | UC-002, as written | the WSL image layer on that image | Temporary Probe | build `Dockerfile.wsl` on API-17's image; start, run, stop, removal | same |
| API-19 | UC-002; AC-025, DEC-037.3 | Passed | keys from a second test node's shared Key Vault; also with that node off | Durable | two built servers; in DUR-01 | product path without real keys |
| API-20 | UC-002; AC-025 | No user sequence | Codex with the real default account answers in an instance (built app) | Reused | IMP-11 | this Mac's Codex account reached its usage limit later the same day; since IMP-11 only the chat-removal owner changed |
| API-21 | UC-009; AC-023 | Passed | an instance whose server dies by itself is removed, and the builder can test again | Temporary Probe | built server, fake model; start, kill the instance's process, then stop and start again | the design's row "the instance ended by itself" is covered by unit tests only |
| API-22 | UC-002, UC-014; REQ-016, AC-012 | Passed | a tested Grok agent whose command prints a long output: nothing of that output stays in the user's home after removal | Temporary Probe | built server, real Grok sign-in; one instance, one tested Grok agent, one long command; stop; search by content | Grok saves long tool output under a name of its own (seen in the API-12 builder chat); the removal goes by chat ID |
| DUR-01 | UC-014, UC-009; AC-012, AC-013, AC-023, AC-025 | UC-014, as written | built server, scripted model: start, run, stop, keys, shared vault, restart sweep | Durable | `tests/e2e/evaluation-instances/` | no durable test crosses the process boundary |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-07 | several pieces of work, each with an old and a new instance, a seventh is asked for | a user with several pieces of work going (UC-007); the builder asks for each | none; requirements name several at once, design names six | stand-in model; nothing timed | Passed | |
| API-10 | the user added an account, switched to it, asks for a test | a user with two subscriptions | none; REQ-012 and AC-025 name the added account | account sign-in prepared by the test instead of by the browser | Passed | |
| API-11 | the builder tests old and new of a team at once; members use their tools and pass work on; both removed | the builder during an improvement (UC-006, UC-007) | none | real models, small ones; prompts ask for the tool use | Passed | |
| API-12 | the builder, on whatever runtime the user chose, starts and stops an instance | REQ-013: the builder's runtime is the user's choice | none | prompt names the two calls | Passed | |
| API-16 | an instance is left without a stop and nothing happens | the builder ends its answer without stopping, or waits on the user | none; AC-023 names it | nothing; real clock | Passed | |
| API-15 (control) | while an agent's command runs the user force-quits the app, then opens it again; no evaluation instance | a user whose agent hangs or runs away | none | real Claude run; nothing timed; the app is launched again as `isolated-app` launches it, without first ending what is left | Passed | |
| API-21 | while a builder tests, the instance's server ends by itself; the builder goes on | a crash of the server, or the system ending it for memory with several running; the design names it | none beyond the crash | `kill -9` of the instance's process stands for the crash | Passed | |
| API-22 | the builder tests an agent on Grok; the agent runs a command (or reads a file) with a long output; the builder stops the instance | any agent that reads a large file or runs a build or a search | none | real Grok; the prompt names the command | Passed | |
| API-19 | a node uses another node's keys, then a test is asked for; also while that node is off | a user with a home server that shares its keys, switched off some day | one (the other node is off) | invented keys | Passed | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| DUR-01, API-19 | `autobyteus-server-ts/tests/e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts` | the only coverage that runs a real instance process, its keys and its removal |

Next round, with the fix: a durable case in `tests/unit/evaluation-instances/vendor-chat-removal.test.ts` for an output
file the vendor names itself. It needs the rule the fix chooses, so it is not written now.

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| DUR-01 | `TEST-CATALOG.md`, group `evaluation-instances` | add the e2e folder line | |

## Durable Coverage To Remove

`None`.

## Desktop Application Validation Plan

- Framework: Electron. Instructions: `TESTING.md`, `docs/isolated-app-instances.md`.
- Web-equivalent behavior: none changed. Shell and lifecycle behavior: server inside Electron, `nodeJsProgram`, quit,
  kill, crash, next start.
- Approach: the built app of this source in an isolated instance (API-14, API-15); quit and crash reuse IMP-11 where
  the source it exercised is unchanged, rerun if the journeys above show otherwise.
- No running desktop application is touched: private data root, own ports, processes ended by exact pid.

## Live Environment And Fixture Plan

- Startup: built server or isolated app per case; stand-in model on loopback where no real runtime is needed.
- Health: `/rest/health`.
- Identities: this computer's signed-in vendor CLIs (default account) for API-09..15 as planned; added-account folders
  in the test data dir.
- Evidence: probe logs with PASS/FAIL lines, process lists, folder listings, file names found by the content search
  (never their content), server logs.
- Cleanup: processes by pid, per-run roots, containers and images of my own names, vendor control chats by exact ID.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A real provider accepting a copied key | DEC-037 | low | No (accepted) | none |
| Windows app, WSL kernel, x64 | DEC-038 | low for part 1 | No (accepted) | condition of part 2 |
| A second, signed-in Claude identity as the account in use | the sign-in needs the user's browser and a second subscription; to be confirmed after API-10 | to be judged after API-10 | likely Yes | recorded with what API-10 proves |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| Grok saves a long tool output in `~/.grok/agent-host/projects/<workspace>/agent-tools/<own id>.txt`; the removal of test chats goes by chat ID and leaves it, against AC-012. The design's E-43 does not hold for it | `Design Impact` (preliminary) | `evidence/API-22-grok-long-output-stays.log` | Solution Designer, after failure-origin review |
| A force quit of the desktop app on macOS leaves the app's own server and the agents' programs running while nothing writes to the broken pipes, and the next launch fails with "address already in use". An evaluation instance goes on with that server | Not a reroute: pre-existing, without an instance too (API-15 control); the server managers are unchanged; known and deferred with the user's approval (`busy-quit-shutdown-orphan` FU-2) | `evidence/API-15-quit-and-force-quit-during-a-test.log` | follow-up FU-004 (Solution Designer) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: —
- Notes: load on this Mac is 35 on 10 cores; one heavy run at a time, the load recorded with timing results.

## Round 2 (source `556e7b04d2`, HEAD `976533fa2d`; trigger CRR-003)

What changed for validation: the user decided the app deletes nothing in the runtimes' own folders (DEC-040, AC-012
changed); a force quit is a named limit of AC-013 (DEC-039); the refusal `EVALUATION_INSTANCE_UNAVAILABLE` says why
(CR-001). Source diff `6d5ade92b9..556e7b04d2`: the chat removal is deleted, `remove()` ends the process and deletes the
folder, `instance.json` holds `{pid}`, the refusal and the stop tool's texts changed, one unused field left model access.

### Independent group pick (made before opening the round 2 handoff)

| Group | Reason |
| --- | --- |
| `evaluation-instances` | every changed behavior |
| `server-lifecycle` | the composition lost a dependency; runs at every Studio start |
| `agent-tools`, `mcp-and-tool-lists` | only texts of a tool description and a refusal changed |
| `others` | always |


The implementation handoff's Test Impact Plan, read after the pick, names the same groups. No group in only one pick.

### Prior failure

| Case | Round 1 | Now |
| --- | --- | --- |
| API-22 | Fail: Grok's long command output stayed in `~/.grok` after the removal | **Removed from the plan.** Its expectation (nothing of a test stays in the user's home) is no longer a requirement: DEC-040 and the changed AC-012 say the chats stay. Replaced by API-23, which expects the opposite |

### Plan per case

Reuse follows `reusing-test-results.md`: a result holds when the source changes since do not reach the code it exercises.

| Case | Round 2 | Why |
| --- | --- | --- |
| API-01, API-02, API-03 | Reused (IMP-25, IMP-27) | run on `556e7b04d2`; shutdown source unchanged |
| API-04 static (typecheck, module cycles, catalog, architecture) | Rerun | cheap; the reviewer asks for the project's typecheck after my test change |
| API-05 Linux built server | Through API-17 | the joined run on the new code (IMP-29) was Mac only, and the removal changed |
| API-06 ungated server e2e | Reused (round 1) | the diff removes one dependency from the composition and changes two texts; no other test names the tools (searched `tests/`); server start is exercised by IMP-29/30 and the reruns here |
| API-07, API-13 (limit, team stop, delete) | Rerun | every case ends in a removal |
| API-08, API-09 (keys copied, missing login) | Reused (round 1) | the model-access diff removes only the returned `antigravityHome`, which only the chat removal read; the instance's environment is built as before |
| API-10 (added account) | Rerun | the changed branch is the added Antigravity account; chats in added folders must now stay |
| API-11 (team, four vendors) | Reused for start, run and delegation; its removal part is replaced by API-23 | start and run source unchanged |
| API-12 (builder on each runtime) | Reused (round 1) | only the text of a tool description and a refusal changed; API-14 runs a real Claude builder on the new texts |
| API-14, API-15 (built app) | Rerun on a rebuilt app, force quit included | removal at stop, quit and next start changed |
| API-16 (60 idle minutes) | Reused (round 1) | the idle trigger and `newestChange` are unchanged; what runs after the trigger is the removal API-07/13 rerun |
| API-17 (Linux release image) | Rerun on a new image | removal changed; no Linux run of the new code exists |
| API-18 (WSL image layer) | Reused (round 1) | the layer differs in how programs are launched, and that source is unchanged; the removed code was platform-independent |
| API-19, DUR-01 | Reused (IMP-30: 4/4 on the built server) until DUR-01 changes; then run whole | |
| API-20 | Reused (IMP-11) | start and run path unchanged |
| API-21 (instance ends by itself) | Rerun | removal |

### New cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-23 | UC-002, UC-014; AC-012, AC-023, DEC-040 | Passed | tested agents on Claude, Antigravity, Grok and Codex write a chat and a long output; after the stop it is all still there, the instance's folder is gone and none of its processes is left | Temporary Probe | built server, this Mac's sign-ins (Codex: real program, scripted model, test `CODEX_HOME`); snapshot of the run's own vendor files and of the instance's process tree before the stop; compare after | the new AC-012 against the real runtimes; no vendor program has run on the new code |
| API-24 | UC-007; REQ-013, CR-001 | Passed | on a node that takes its models from another node's relay, the start is refused with that reason and nothing is left | Durable | DUR-01 case EVI-5: built server started with `AUTOBYTEUS_PROVIDER_RELAY_PEER`, builder on a custom provider (stays direct) calls the tool | the reason was seen with a faked `isRelayed` only; nothing covers that the composition passes the node's setting |
| API-25 | UC-009; AC-013, AC-023, DEC-040 | Passed | the app's server is killed while vendor agents in an instance are in the middle of a command: no process of the instance goes on, the next start deletes the folder, the chats stay | Temporary Probe | same probe as API-23, second instance: each tested agent runs a long `sleep`; `kill -9` of the node's server; watch the instance's process tree; start the node again | since round 1 only a stand-in model has run when the server was killed; an instance's vendor programs were never counted |
| API-26 | UC-002; AC-012 ("as after a normal chat") | Passed | what Codex and Grok do to their own files when their program ends, with no evaluation instance anywhere | Temporary Probe | `CONTROL=1 chats-stay.mjs grok_build,codex_app_server`: the same runs on the node itself, ended by the app's normal quit, then by a kill; in Linux, `codex-snapshot-control.mjs`: Codex's app-server alone | added when API-23 and API-25 found some of the two runtimes' own files gone or rewritten: it has to be known whether the app or the runtime does that |

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-23 | the builder tests agents on the vendor runtimes; they work and write their chats; the builder stops the instance | the builder at the end of every test (UC-014) | none | builder scripted; Codex's model scripted | Passed | |
| API-24 | an agent on a node inside a computer is asked to improve an agent and calls the start tool | a user who keeps agents in a computer With AutoByteus | none | the relay peer is a node ID nobody answers to: the refusal comes before anything reaches it; no pairing is made | Passed | |
| API-25 | while the builder's tests run, the app's server dies (a crash, the system ending it, a forced stop), then the app is started again | any user during a test; AC-013 names it | none beyond the crash | `kill -9` of the node's server stands for the crash; the tested agents' command is `sleep` | Passed | |
| API-26 | a user chats with a Codex or Grok agent, then quits the app, or the app dies; then starts it again | any user of these runtimes | none | the same scripted or prompted commands as API-23 and API-25 | Passed | |
| API-22 | (round 1) | | | | Drop | expects a behaviour DEC-040 removed |

Durable coverage this round: DUR-01 gains EVI-5 (API-24) and its file header names it; the catalog line needs no change.

Probe changes for the new AC-012: `long-output.mjs` becomes `chats-stay.mjs` (API-23, API-25); `team-and-chats.mjs` is
removed, because what it still asserted is that chats go (its start and delegation results, API-11, are in round 1's
evidence at `f737505770`); `added-account.mjs`, `journey.mjs` and `linux.mjs` expect the chats to stay. Every probe that
checks a removal looks at the instance's whole process tree, not only its server.
No durable guard for "vendor folders untouched": the app has no code left that reaches them, and without a vendor
runtime a test would plant files that no code names, so it could not fail.

Sign-ins and leftovers: API-23, API-25 and API-10 use this Mac's vendor folders, and their test chats now stay by design. After
the proof I remove the chats of my own runs by exact ID with the removal code of `6d5ade92b9`, saved outside the
repository, and the project folders named after my run folders. Vendor databases and logs are not edited.

### Group evaluation (round 2)

| Group | Test Files Now | Answer | Reason | The Plan's Answer | Where They Differ |
| --- | --- | --- | --- | --- | --- |
| `evaluation-instances` | 6 unit, 1 e2e | One feature | the removal test of the chats went with that code; what is left is about an instance: its tools, who may start and stop it, its folder, process, keys and records, and on built servers the whole, now with the refusal on a relayed node | new group, still one feature | none |

No other group gained, lost or moved a test file since round 1's evaluation.

## Round 3: the check on Windows (published `v1.5.22-beta.9`; Evidence Decisions DEC-038, DEC-044, then DEC-045 / SR-061)

What must be proven (`handoff-windows-pc-check.md`): with the published Windows build, the two tools under the Windows
app: start, one run and stop (AC-025 on Windows; AC-012 and AC-013 as far as they concern these), driven with the two
scripts of the merged evaluation skill (`autobyteus-agents` main, `1a98f08`). No source change is planned and none is
made here.

Surface, changed on 2026-12-30: first an isolated copy on the user's PC (planned, nothing run there but read-only state
queries); then, the PC having a fault after an app upgrade, a GitHub-hosted Windows machine (DEC-045): a throwaway
branch that holds only a workflow and test files, never merged. (DEC-046 then released the PC
for an upgrade fault and was withdrawn minutes later, another team being on it: nothing was changed on the PC.) The published installer is run silently on
`windows-2025` and the app started as it is (production profile: the machine is disposable and fresh). The app sets up
its WSL distribution from the published archive by itself. The script drives the app window's own session over the
app's debugging port, so the node's credential is never read; messages go over the same socket the chat uses. No key and
no sign-in: the model is a stand-in, added as a custom provider, that calls the tool a line of the message names and
otherwise answers with a fixed text. Before each run on GitHub the same script is rehearsed against a built app on this
Mac.

Reused, not repeated: everything rounds 1 and 2 proved on macOS and in the Linux image (limit of 6, idle removal, team
stop and delete, relayed node, keys copied, kill of the server, journey of a built app).

### New cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Expected |
| --- | --- | --- | --- | --- | --- | --- |
| API-32 | precondition (DEC-045 step 1) | No user sequence | WSL 2 on the runner images `windows-2025` and `windows-2022` | Temporary Probe | workflow: a small distribution imported with `--version 2`, `uname -r`, `wsl --list --verbose` | the output says whether it runs, on each image |
| API-27 | setup and identity of what is tested | No user sequence | published installer, installed program, published WSL archive | Temporary Probe | install the published installer; start the app; wait until its server answers | installer and installed `app.asar` hashes equal the published ones; the app sets up its distribution (WSL version 2) with no click and its window can call its server |
| API-28 | UC-002; AC-025, AC-012 | UC-002, as written | Windows app, its node in WSL, both tools through a real agent turn | Temporary Probe | the published `Agent Package Creator` (package imported from GitHub) calls `start_evaluation_instance` with a small package (one agent, one team); then `stop_evaluation_instance` | start answers `instanceId`, `address`, `credentialFile`, `nodeJsProgram`, `memoryFolder`, `agents`, `teams`, no `loadIssue`, no `keysNotCopied`; stop answers `{"stopped":true}`; the instance's process tree and folder are gone; the app has neither tested definition, and in its data only the builder's own conversation (and logs) names the test |
| API-29 | UC-002; AC-025 | UC-002, as written | the merged skill's `instance.mjs` and `scan-transcript.mjs`, at the path the app tells the agent, run by `nodeJsProgram` from the agent's terminal | Temporary Probe | `run`, `say`, `wait`, then `scan-transcript.mjs <memoryFolder> --allow … --marker …` | the two files equal those of `1a98f08`; `run` prints the run and its agent; `say` prints `sent`; `wait` prints the stand-in's answer; the run record is under `memoryFolder`; the scan reads at least one record, `0 findings`, exit 0 |
| API-30 | UC-007; REQ-013 | UC-007, as written | two instances of one node at once | Temporary Probe | start twice before any stop; one turn in each through the skill's scripts; stop both | two IDs and addresses; both answer; after the stops no process or folder of either |
| API-31 | UC-009; AC-013 | UC-009, as written | quit of the Windows app with an instance running, then the next start | Temporary Probe | start an instance, close the app's window, look at the Linux, start the app again, send a message to the same conversation | no instance process after the quit; no instance folder after the next start; the conversation answers |

No reality-check rows: each case is a listed use case as written, or no user sequence. Stood in for: the models of the
builder and of the tested agent. Scripted: which tool or command the builder calls next. Differs from the user's way:
the messages are sent by a script over the chat's socket, not typed; the installer runs silently.

Not planned: a vendor runtime with a real sign-in on Windows (no sign-in goes to the runner).

Durable coverage: none added. The check needs a Windows machine with WSL and the published installer; the script and
the workflow are kept with the evidence.

### What changed while running

- Run 1 (`52734538760`): the app's setup stopped at its first try. The script waited for the server without reading
  why. It now reads the setup's state and presses "Try again" as a user would (at most three times); the failed try is
  noted, not counted as a check of this ticket (FU-009).
- Run 2 (`52739765489`), 36 of 38: the app's quit stops the node's user's processes, and my stand-in model ran as that
  user. It now runs as `root`, like a provider outside the node, and a check says it is still up after the quit.
- Run 3 (`52741954829`), 38 of 38.


## Round 4: part 3, the page Agent Builder (source review passed, CRR-006)

Trigger: code reviewer, 2026-12-31. Source under test `311d46d559` (HEAD `4d3e9e19fb` adds ticket documents); part 3
starts at `d32360cd5f`. Basis: requirements REQ-001 to REQ-024 and REQ-026 as part 3 (SR-087), `design-spec-part-3.md`,
the Product Team's UI spec (`autobyteus-web-design` `623d5625`). Task size `Large`, risk `High`, route `Reviewed`.

### Independent Group Pick (written before reading the implementation handoff)

From the requirements, the part 3 design, `TEST-CATALOG.md` and the changed source paths:

| Group | Why |
| --- | --- |
| `agent-builder` | the new feature: record, lists, page |
| `agent-runs` | run creation records the start; `agentRunStore`, `AgentEventMonitor` |
| `teams` | Team run creation takes a title and the mark; `agentTeamRunStore`, `TeamWorkspaceView`; team title in the lists |
| `orgs` | the run list is split in two; Org runs stay in the ordinary one |
| `run-history` | the flag on history items, the listing limit, group archive, both web reads |
| `run-list` | two sets, two projections, rows, stored Team title, retired window |
| `composer` | the field and launch of New chat are shared with a second page |
| `run-settings` | the draft's editing rules moved to `runDraftEditing`; first model |
| `conversation-view` | `chatLaunchService`, `AgentEventMonitor` |
| `projects` | `chatDraftProjectChoice`, start under a Project, rule 9 |
| `web-shell` | menu item, right side tab row, navigation, localization, the new page |
| `settings`, `agent-packages` | `?source=` fills the address in |
| `phone` | the page is not offered there; lists as before |
| `user-action-requests` | waiting marks split between the menu's two places |
| `workspaces` | a folder's own history read; history mutations |
| `agent-definitions`, `model-routing` | launch defaults and launch controls now read the moved types |
| `evaluation-instances` | the refusal of a full node has new words (rule 3) |
| `server-lifecycle`, `migrations`, `app-runtime`, `nodes`, `remote-collaboration`, `collaboration` | the server composition composes one more part (rule 9) |
| `others` | every ticket |

Union after reading the handoff's Test Impact Plan:

| Group | In which pick | What API/E2E does with it |
| --- | --- | --- |
| `agent-builder` | Both | new durable server E2E and browser probe; built-app and real-model journeys |
| `agent-runs`, `teams`, `run-history`, `run-list`, `workspaces`, `evaluation-instances`, `server-lifecycle` | Both | the groups' server E2E files; unit and integration reused (IMP-34, 35, 42, 44) |
| `composer`, `run-settings`, `conversation-view`, `web-shell` | Both | existing browser probes of New chat and the lists; web units reused (IMP-54, IMP-64) |
| `orgs`, `projects`, `settings`, `agent-packages`, `phone`, `user-action-requests`, `model-routing`, `migrations`, `app-runtime`, `nodes`, `remote-collaboration`, `collaboration`, `others` | Both | repository evidence reused; covered in journeys where the page touches them (Settings link, phone, Workspaces) |
| `team-org-definitions`, `user-files`, `streaming`, `compaction`, `restart-resume`, `person-profile`, `build-release` | Implementation only | accepted into the union. Difference: the handoff also searched which tests import the changed pieces; my pick went by feature. Their web and server unit and integration evidence is in the whole-suite runs; `build-release` is the fresh-start build (R4-01); `restart-resume` gets the restart case (R4-04, R4-13) |
| `agent-definitions` | API/E2E only | `useDefinitionLaunchDefaults` changed; covered by the whole web unit suite (IMP-54) and by the builder's own default model in the journeys |

### Existing coverage for part 3 (round 4)

| Coverage | Decision | Evidence / action |
| --- | --- | --- |
| Web unit suite | Still Valid, reused | IMP-54 (8c4d4a098e: 8106 pass, 4 base reds FU-012/FU-014) and IMP-64 (32 specs on the content of `311d46d559`) |
| Server unit and integration | Still Valid, reused | IMP-34, IMP-35; source changed later is covered by IMP-42 and IMP-44 |
| Server E2E of run creation, history, archive, instances, startup | Still Valid, **never run for part 3** | run (R4-03) |
| Browser probes of New chat and the run list | Still Valid, **never run for part 3** | run (R4-05): New chat's draft rules were taken apart |
| Server E2E and browser probe for the page | **None exist** | add (R4-04, R4-06) |

### Planned Cases (round 4)

| Case ID | UC / AC | Reality check | Boundary | Kind | What runs | Why |
| --- | --- | --- | --- | --- | --- | --- |
| R4-01 | build inputs | No user sequence | release build | Temporary Probe | fresh clone outside `autobyteus_org`, frozen install, hygiene and licensing, desktop build (personal, mac arm64) | `generated/graphql.ts` changed; also gives the app under test |
| R4-02 | gates | No user sequence | types, codegen, catalog, cycles | Existing Test | both typechecks, `codegen:check`, `check:test-catalog`, module cycles `--ticket` | TESTING.md cheap gates |
| R4-03 | UC-012, UC-004, UC-009 | No user sequence | server over HTTP | Existing Test | server E2E folders of the picked groups, `env -i` | not run for part 3 |
| R4-04 | UC-002/003/004/007/009/011/012; AC-007, AC-008 | UC-*, as written | GraphQL, history reads, store file | Durable | new `tests/e2e/agent-builder/`: agent and team start with and without the mark, title, flag in both history reads, run tree of a delegating builder, 6-per-folder limit, archive-all, restart, delete, unreadable file | the stored fact and both reads have only unit coverage |
| R4-05 | UC-012 | UC-012, as written | New chat in a browser | Existing Test | `composer/*` probes that need no paid model or run on a stand-in, `run-list` probes | guard for the extraction |
| R4-06 | UC-001..004, 009, 011, 016; AC-001, 003, 008, 011, 015, 019, 021, 022 | UC-*, as written | page in a browser, real server, scripted model | Durable | new `autobyteus-web/tests/e2e/agent-builder/agent-builder-page-probe.mjs` | no browser probe exists for the page; keeps it guarded |
| R4-07 | UC-016, UC-001; AC-015, AC-001, AC-011, AC-022 | UC-*, as written | built app, real GitHub package | Journey | fresh instance: sentence, both links, import in Settings, field appears, tab | real shell and real package |
| R4-08 | UC-001; AC-001 | Passed | built app, no key, no sign-in chosen | Journey | first send on a fresh node without a provider key; same in New chat | named untried |
| R4-09 | UC-002, UC-006; AC-003, AC-004, AC-005, AC-006 | UC-*, as written | built app, real model | Journey | an agent used before is dragged in and sent; fingerprints of its files, memory, runs and workspaces; every output link opened after the instances are gone; keep it | AC-004, AC-006 named untried |
| R4-10 | UC-009; AC-009 | UC-009, as written | built app, real model | Journey | edit the agent, continue the conversation: "I changed it, test it again" | named untried |
| R4-11 | UC-008; AC-010 | Passed | built app, real model | Journey | ask for a test on a runtime with no login or key on this node | named untried |
| R4-12 | UC-002/003; AC-018 | Passed | built app without developer tools | Journey | create, evaluate, keep where only the app and `python3` can be used, as far as this Mac can emulate it; audit every command run | named untried |
| R4-13 | UC-001, UC-009; AC-019 | Passed | built app, two runtimes | Journey | Team builder, one member on another runtime, sent from the page, app restarted, reopened | named untried |
| R4-14 | UC-009, design limit 2 | Passed | released app and this build on one data folder | Journey | v1.5.23 makes runs; this build reads them; a builder conversation; v1.5.23 again; this build again | stored data with no migration |
| R4-15 | UC-012, UC-001 | Passed | web app on the Nuxt development server (`pnpm dev`) | Temporary Probe | added during the run: start `pnpm dev`, open `/`, New chat, Agent Builder, Agents, Workspaces; counter-check with the suspected cause removed | the first run of the new probe failed to start the app; the built app does not show this |
| R4-R1 | AC-007, AC-002, AC-005, AC-014, AC-016 | Reused | built app | Reused | IMP-52, IMP-55, IMP-58, IMP-62 (`b0a69cf9ee`, `8c4d4a098e`) | later commits only moved two pieces and removed unused members |

Test progress log needed: Yes.

### Reality Checks (round 4)

| Case ID | Whole sequence | Who, and why | Coincidences | What the test holds or scripts | Result |
| --- | --- | --- | --- | --- | --- |
| R4-08 | Installs the app, imports the package, opens Agent Builder, types a wish, sends; has no API key | a new user who wants his first agent | 0 | nothing held | Passed |
| R4-11 | Has an agent, asks the builder to test it with a runtime he has not set up | a user who compares runtimes (REQ-013 names this) | 0 | the node simply has no key | Passed |
| R4-12 | Uses only the downloaded app on a computer without developer tools; creates, evaluates, keeps | the user AC-018 names | 0 | the test hides Git, `gh` and Node from the app's processes | Passed |
| R4-13 | Gives the reviewer a runtime of its own on the page, sends, restarts the app later, opens the conversation | a user who has two subscriptions (AC-019, REQ-024) | 0 | nothing held | Passed |
| R4-14 | Updates the app, later installs the older one again, then updates again | design limit 2 names it | 0 | nothing held | Passed |
| R4-15 | A developer (or a browser test) starts `pnpm dev` and opens the app | the project's own development setup, TESTING.md | 0 | nothing held | Passed |

### Changed while running (round 4)

- R4-15 added (finding F-1). R4-05 and R4-06 need the development server, which F-1 breaks. They run a second time in the disposable clone with the one parameter renamed, to learn whether anything else is wrong behind it. Such a run is diagnostic: it is not sign-off, and they are run again after the fix.
- OB-2 below turned out to be F-1: the build only warns, the development server fails.
- R4-12: the restriction is a `sandbox-exec` profile around the built app (with `--no-sandbox`, since Chromium's own cannot nest in it). A new node's first chat with the created agent needed "Switch model", as on any node without a key.
- R4-13: a second message after the restart was added to the case, so that both members run again from the reopened conversation.
- R4-14: three mistyped "@" chats of mine on 1.5.23 stayed in the data; they are part of what this build read.
- The Solution Designer's merge notes (SR-088) arrived during the round. The round goes on with the branch as it is; the checks where 927 meets autobyteus-1050 belong after the merge.

### Observed on the way (round 4; true, but no case)

| ID | Observation | Why it is no case |
| --- | --- | --- |
| OB-1 | A conversation of a **single-agent** builder shows no rows for runs it delegates: `components/builder/BuilderWorkRows.vue` renders a team's execution tree only, and the same run's delegated rows (`AgentRunTaskRows`) exist only under Workspaces, which leaves builder runs out. A Team builder is not affected (its tree holds delegated rows). Read in code, not run | No builder that exists can delegate: neither agent of the AutoByteus package (`1a98f08`) has `delegate_task`. It would need another package or an own agent as builder that delegates; no requirement or use case names that |
| OB-2 (became F-1) | The desktop build prints `"actions" is not exported by "stores/semanticMemoryFolderStore.ts", imported by "components/chat/chatDraftModelControls.ts"`. The function parameter `actions` shadows the auto-import | No longer an observation: see R4-15 |

### Group Evaluation (round 4)

Groups with test files that part 3 (`d32360cd5f`..HEAD) or this round adds, changes or moves. The catalog check passes
with this round's two files (R4-02).

| Group | Test Files Now | Your Answer | Reason | The Plan's Answer | Where They Differ |
| --- | --- | --- | --- | --- | --- |
| `agent-builder` | 11 (9 by implementation, 2 by this round) | One feature | every file is about the page: the record of which runs were started there, how they are listed apart, their rows, the page, its builder choice and its field; this round's two prove the same over the built server and in a browser | new group (0 → 9) | only this round's two new files and their folders |
| `agent-packages` | 29 | One feature | the changed case is the packages screen with the address the page's link fills in | still one feature | none |
| `agent-runs` | 123 | One feature | creating, restoring and streaming agent runs | still one feature | none |
| `collaboration` | 149 | One feature | one store stand-in gained a field | still one feature | none |
| `composer` | 27 | One feature | the new spec is the field New chat's composer became, used by New chat and the page | still one feature | none |
| `conversation-view` | 50 | One feature | the launch of a draft into its conversation | still one feature | none |
| `evaluation-instances` | 7 unit, 1 e2e | One feature | one added case on what a full node answers | still one feature | none |
| `phone` | 63 | One feature | which features the phone leaves out, now also this page | still one feature | none |
| `run-history` | 93 | One feature | what the history lists and reads | still one feature | none |
| `run-list` | 53 | One feature | the run list's rows and their status | still one feature | none |
| `streaming` | 62 | One feature | a renamed fake in an existing case | still one feature | none |
| `teams` | 81 | One feature | team creation, store and view | still one feature | none |
| `web-shell` | 63 | One feature | menu, strip, tabs and texts of the shell; the added spec is the tool shell with the page's tab | still one feature | none |

## Round 5: rerun after the F-1 fix (source `27b9c9fb92`, HEAD `ba389c5d47`; source review Pass, CRR-008)

**Changed since round 4's commit** (`git diff --name-only 4d3e9e19fb..ba389c5d47`, outside `tickets/`): one source file,
`autobyteus-web/components/chat/chatDraftModelControls.ts` (IR-006: parameter `actions` renamed `draftActions`, one comment);
the rest is round 4's own test files and `TEST-CATALOG.md`. No server file, no build-input path, no new import.

**Independent group pick** (from the importers of the changed file): `composer` (the model and effort choice of a chat draft, used
by New chat and the page's field) and `agent-builder` (the page shows that field). IR-006's IMP-69 runs both groups' specs; no difference.

**Prior failure:** F-1 (R4-15 `Fail`, R4-06 `Fail`; R4-05 ran only as a diagnostic on a patched copy). These three run first, on the
committed code. Case IDs are reused; no new case.

| Case ID | Reality check | What runs this round |
| --- | --- | --- |
| R4-15 | Passed (round 4) | Fresh clone, `pnpm dev`: `/agents`, `/`, `/chat`, `/agent-builder`, `/workspace` and the served module's imports; `test:e2e:send-delivery --cases SDD-10` |
| R4-06 | UC-*, as written | `test:e2e:agent-builder` on the committed code |
| R4-05 | UC-012, as written | Browser probes: mention, run-expand, stop-generation, send-delivery (all cases), unlisted-open-run, dock; live: draft-rows, chat-entry, composer polish, menus |
| R5-01 | Passed | Added during the round: the builder's server tests (`tests/e2e/agent-builder`, unit tests of `agent-builder`) in a disposable `node:22` Linux container. Why: part 3 had run on this Mac only (environment fidelity 90% in round 4), and a Docker node is a Linux server |

Reality check of R5-01: a user who runs a node in Docker (the server release image is Linux) uses Agent Builder on that node; the
server there records and lists the builder's conversations. 0 coincidences, nothing held. Passed. No page run on Linux: the page is
the same renderer code in the desktop app's Chromium, and part 3 adds no platform switch, process start or platform path handling
to its 92 product source files (checked in the added lines).

**Reused, and why each still holds:**

- R4-01 (fresh-clone desktop build): no build input changed; IMP-67 ran `generate:electron` at `27b9c9fb92` with the warning gone.
- R4-02 (gates): web type gate IMP-68 and specs IMP-69 ran at `27b9c9fb92`; IMP-69 includes `RunDraftComposer.spec.ts`, which drives
  the model and effort choice that the renamed parameter serves. Server gates, catalog and cycles: nothing they read changed.
- R4-03, R4-04: no server file changed.
- R4-07 to R4-14 (built app), R4-R1: the source differs by one parameter name, with no behaviour change.
- Base results of the live probes that are red (FU-018): the base `92f0f92b86` is unchanged.

**AC-006** (`Requirement Gap`, CRR-007): decided during this round (DEC-066, SR-089, `505fbd85fd`, documents only). Proven by R4-09:
verdict, model, report. `Accepted Unverified Risk`: reaching each test's output from the answer, old next to new (FU-020, after the
beta). No check of this round changes it. For delivery: the release notes name it as a known limit.

**Paused** (the user's word, relayed by the Solution Designer): the branch is to be based on the newest `origin/personal` before
testing goes on. After the merge, this plan is redone for the merged commit: what to rerun comes from the merge's rerun plan, and
the checks where 927 meets autobyteus-1050 (SR-088) become part of the round.

## Round 5 resumed: merged code `bd54d4d0b7` (merge `e2ee412ae7`, brought in as `febb2ee0db`; 0 behind `origin/personal` `bca32134ed`)

### Merge rerun plan (the four groups of `reusing-test-results.md`)

Base `92f0f92b86`; the branch changed 163 files, `personal` 116, 11 in both. `personal` brought autobyteus-1047 (opt-in user
requests in the chat) and autobyteus-1050 (evaluation instances in a light sandbox).

| Group | What reruns | What is reused |
| --- | --- | --- |
| 1. Cheap whole-tree checks | `check:test-catalog`, `codegen:check`; fresh-start desktop build from a new clone (the merge changed `package.json` and the server's asset copy step); `pnpm dev` route load (R4-15: F-1 was a module fault only the development server showed, and the merge adds web modules) | SR-090: module cycles, server typecheck, web typecheck |
| 2. Files resolved by hand (`evaluation-instance-tool-contract.ts`, `AgentEventMonitor.vue`) | — | SR-090: 483 server unit tests; the whole web suite (8142 passed, 10 known reds) |
| 3. This ticket's tests whose code the base changed | R4-04 (`tests/e2e/agent-builder`), R4-06 (page probe), `tests/e2e/evaluation-instances` (this ticket's part-1 test, also changed by 1050); R4-05 probes that type and send through the composer (the base changed `AgentUserInputTextArea.vue` and `activeContextStore.ts`): mention, send-delivery, stop-generation, and live draft-rows, chat-entry, composer polish, menus | R4-05's run-expand, unlisted-open-run and dock probes: the run tree code did not change |
| 4. Incoming tests that reach code this ticket changed | `evaluation-instances` e2e (in group 3); the incoming phone cases that show run-list rows (this ticket moved an import in `mobileRunListRows.ts` and added a phone gate) → R5-04 | live suites of `user-action-requests` and real-runtime team tools: they test 1047's tool, which no builder asks for |

Where the two sides meet in behaviour (asked by the Solution Designer, `design-spec-part-3.md` "Meeting autobyteus-1050 At The
Merge"): R5-02 and R5-03.

**Stands:** R4-07, R4-08, R4-11, R4-13, R4-14, R4-R1 (their paths are reached by the reruns above or unchanged); R4-12 (AC-018):
the Mac sandbox uses only programs macOS ships (`sandbox-exec`, `dash`, `ps`, `pgrep`, `top`, `mktemp`; read in
`macos-sandbox.ts` and `macos-commands/`), so it adds no need for developer tools. A nested `sandbox-exec` cannot rerun it.

### Planned cases added or changed

| Case ID | UC / AC | Reality check | Kind | What runs |
| --- | --- | --- | --- | --- |
| R5-02 | UC-002, UC-006; AC-003, AC-004, AC-005; 927 meets 1050 | UC-002, as written | Journey, built app, real model | One evaluation started from the Agent Builder page: own agent dragged in and sent; while it runs, the instance processes are asked whether they are sandboxed; report; a follow-up answer to the keep question |
| R5-03 | UC-007, AC-007, DEC-065; 927 meets 1050 | Passed | Journey, built app, real model | Two builder conversations; the first is asked for a test on three example tasks (6 instances); the second asks for a test while it runs; the refusal, and that the second waits, tells the user and then runs |
| R5-01 | UC-012 | Passed | Existing Test on Linux | as planned before the merge, on the merged code |
| R5-04 | phone run list | No user sequence | Existing Test | `test:e2e:mobile-shell --cases=<the incoming request and archive cases>` |

Reality check of R5-03: a user starts an evaluation of one agent, which takes about twenty minutes, and meanwhile opens a second
conversation to have another agent tested; asking for three example tasks, old against new, is an ordinary request. IMP-43 saw
one conversation take all 6. 0 coincidences; nothing held or scripted, only the two requests. Passed.

**Changed while running (round 5):** the first try of R5-03 sent the second request after the first conversation had released its
6 instances (I was in a fixed pause while the node filled), so nothing was refused. Repeated: the second conversation's request
is sent by a script the moment 6 instance folders exist, after the first conversation was asked to compare again. Same requests
a user would type; only their timing is automated.
