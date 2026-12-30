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
