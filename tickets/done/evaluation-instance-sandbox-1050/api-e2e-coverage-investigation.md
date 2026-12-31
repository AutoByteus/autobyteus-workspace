# API/E2E Coverage Investigation: evaluation instances in a light sandbox (autobyteus-1050)

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (approved at `SR-001`; `SR-003` changes where criteria are proven)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (current `SR-008`)
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `probes/`, `solution-handoff.md`, `follow-ups.md`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (`IR-004`)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (`CRR-004`, Pass)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (after the first result)
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: `/code_reviewer`, CRR-004 Pass
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this document

All paths without a root are in this ticket folder or, for code, in `autobyteus-server-ts/` of the worktree
the ticket's worktree `evaluation-instance-sandbox-1050`.

## Current Requirement And Design Basis

An evaluation instance's server, its agents and all they start run in one light sandbox (`sandbox-exec` on the Mac,
`bwrap` on Linux, Docker and the Windows app's Linux). Inside: only own programs are listed or signalled; other
instances, the user's projects and AutoByteus data are closed; sign-ins, tools and network stay; each instance has its
own temporary folder; the start answers `workFolder`, and `withoutSandbox` with the reason when no sandbox can be made.
Source review passed; no finding open. `task_size=Medium`, `architectural_risk=High`.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-009.
- Real-use scenarios added from investigating the implemented behaviour: API-18 (a tested agent leaves a dev server
  running and the evaluator stops the instance); API-12 (login shells on a Mac whose own `~/.zprofile` runs
  `brew shellenv`).
- Scenarios that fit no listed use case: none.
- Rejected by the designer (not tested): a tested agent that tries to break out; reading the runtimes' old chats.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 start with sandbox and work folder | Changed | REQ-001, 005 | Real start on each system; tool text and answer used by a real evaluator |
| UC-002 programs | New | REQ-002 | From each real runtime's own shell tool, login shells included |
| UC-003 / UC-004 files, temporary folder, several at once | New | REQ-003, 004, 006 | Two instances at once with real agents, worktree, npm, test; refused neighbours |
| UC-005 / UC-007 results and removal | Changed | REQ-005, 007 | Read from outside; stop, app kill, restart leave nothing |
| UC-006 no sandbox possible | New | REQ-008 | Plain Ubuntu runner |
| UC-008 sign-ins, accounts, keys, packages | Passing through | REQ-004, 009 | Real runtimes and a real added account inside the sandbox |
| UC-009 refusals | Passing through | - | Existing EVI and unit cases |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | folders rule, sandbox forms, start sequence | unit, E2E (IMP-62, 65, 68) | what real runtimes need to read or run | live journeys |
| API / transport / contract | Yes | two answer fields, tool text | unit, E2E | whether an evaluator can follow the text | real evaluator |
| Frontend component / state | No | - | - | - | - |
| Browser integration / user journey | No | - | - | - | - |
| Authentication / session / permissions | Yes | what a runtime can read of its sign-in inside the sandbox | stand-in files | a real sign-in or added account not working | live runs per runtime |
| Desktop renderer / web-equivalent UI | No | - | - | - | - |
| Desktop shell / Electron-specific integration | Yes (packaging) | packaged app as the instance's program; new files copied by the build | IMP-22, 23, 31 | installed app; Linux app image; Windows | isolated desktop instance, Linux VM, Windows runner |
| Process / lifecycle | Yes | process started through a launch file | unit, EVI-1 to 3 | stop and kill with real agent trees | live journeys |
| Persisted-data transition | No | Not Affected | - | - | - |
| Worker / queue / distributed coordination | No | - | - | - | - |
| External integration | Yes | `sandbox-exec`, `bwrap`, vendor CLIs | unit/E2E on macOS 26 and one image | other hosts and versions | runners, VM, image |

## Project Execution Discovery

- Assigned task worktree: the worktree above, branch `codex/autobyteus-1050-evaluation-instance-sandbox`, HEAD `86f04f640e`
  (last source change `e84ecc8df1`); `origin/personal` `ccaac1c5e4` (one documentation commit ahead, no common file).
- Project type: pnpm monorepo; Node server (`autobyteus-server-ts`), Electron app (`autobyteus-web`), Docker image.
- Project testing guideline: `TESTING.md` (repository root); release rules `RELEASE.md`; catalog `TEST-CATALOG.md`.
- Conflicting or unclear instructions: none.
- Changed build inputs: `autobyteus-server-ts/scripts/copy-build-assets.mjs` -> the build-only release run (API-01).
  `autobyteus-server-ts/docker/**` and the workflows are unchanged, so no Server Docker build-only run.
- Required secrets: real-provider keys only from the test vault (`~/.autobyteus-test/vault-access-key`, sharing node on
  127.0.0.1:29780, to be started); signed-in Claude, Codex, Grok, Antigravity of this Mac (approved in AC-001 and the
  user's standing word of 2026-12-30). Available: Yes. No key goes to a runner (DEC-007).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | testing rules | `env -i` for server tests; one heavy run at a time; never the user's app, data or nodes; test-owned containers; isolated-app for desktop; disposable `CODEX_HOME` |
| `RELEASE.md` Secret Gate, Build-only release run | before first push; build step changes | `scripts/check_secrets.sh origin/personal..HEAD` (PASS, 26 commits); `pnpm release:test --ref <branch>` publishes nothing |
| `docs/isolated-app-instances.md` | desktop instances | `pnpm --silent isolated-app start --build`; own data root; HOME kept, `CODEX_HOME` passes through |
| `tests/e2e/evaluation-instances` header | E2E prerequisites | built `dist/`; stand-in model; invented keys |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Isolated desktop app of this branch | worktree root | `pnpm --silent isolated-app start --build` | own data root and ports | `start` answers | `isolated-app stop <id>` |
| Test vault sharing node | its own worktree | `~/.autobyteus-test/start-sharing-node.sh` | loopback | `/rest/health` | stop the PID I started |
| Test container | scratch | `docker run` with launcher rights, fresh volumes, 127.0.0.1 port | never the user's nodes or volumes | health | `docker rm -f -v` by name |
| Linux VM | scratch `mktemp` folder | Lima | throwaway | guest shell | delete VM and folder |
| GitHub runners | pushed branch, throwaway branch `e2e/1050-sandbox` | workflows | public repo, no secrets | run status | delete branch, runs, artifacts, caches |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Tested project `shop` with a heavy test and the "one heavy test at a time" rule | a new git repo in scratch | no user data | deleted |
| Agent packages (tested agent, inner evaluator) | written in scratch | - | deleted |
| Runtime sign-ins | this Mac's, `CODEX_HOME` disposable with login link | test chats stay in vendor homes (module document); remove only folders named after my scratch roots | disclosed |
| Added accounts | Codex: signed in with the vault's OpenAI key on stdin; Antigravity: copy of the token in the account's folder | never printed | accounts and copies removed with the data root |

## Persisted Data Transition Coverage Basis

- Approved decision: `Not Affected`.

## Independent Group Pick

Written from the requirements doc, the design spec, `TEST-CATALOG.md`, the changed-file list and a search of the tests,
before the implementation handoff and the code review report were opened.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `evaluation-instances` | The feature itself: sandbox, folders rule, launcher, two answer fields, tool text | — |
| `runtime-accounts` | `runtime-accounts.ts` changed (the accounts folder name became an exported constant the sandbox reads) | Changed owner |
| `server-lifecycle` | The server composition gives the evaluation composition one more input | Catalog rule 9 (server composition) |
| `build-release` | `scripts/copy-build-assets.mjs` ships the Mac command programs | Build input |
| `memory-sync` (two E2E files only) | Both run `copy-build-assets.mjs` | Found by the search for changed owners |
| `others` | Always | — |

Not picked, with the reason:
- The other groups of catalog rule 9 (`migrations`, `projects`, `nodes`, `remote-collaboration`, `app-runtime`): their
  startup tests would only show that the server still starts; the composition change is one argument, and every real
  server start in the picked groups composes it.
- Runtime groups (`claude-runtime`, `codex-runtime`, `grok-runtime`, `antigravity-runtime`, ...): no runtime code
  changed. How each real runtime works *inside* an instance is proven by live journeys, not by those suites.
- `agent-tools`, `mcp-and-tool-lists`: only one tool's description text changed; a search finds the two tool names only
  in the `evaluation-instances` tests.
- Web, phone, desktop-shell, Android, iOS groups: no web, Electron or mobile file changed.

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `evaluation-instances` | Both | Extend two unit cases (API-05, API-06), run at the end (API-07); live journeys |
| `server-lifecycle` | Both | Reused: IMP-10 (no file it drives changed since) |
| `runtime-accounts` | Both | Reused: IMP-10; live added accounts (API-14) |
| `others` | Both | Reused: IMP-32 to 38, 67; cheap gates after my test change (API-07) |
| `build-release` | API/E2E only | No test of the group drives `copy-build-assets.mjs`; the build itself is proven by API-01 and IMP-22 |
| `memory-sync` (two E2E files) | API/E2E only | Run them (API-08): they call `copy-build-assets.mjs` |

### Group Evaluation

| Group | Test Files The Ticket Adds, Changes Or Moves | One Feature Still? | Reason, From The Files And From Running Them | Compared With The Plan |
| --- | --- | --- | --- | --- |
| `evaluation-instances` | 7: `evaluation-instance-sandbox` and `sandbox-folders` added; the lifecycle E2E, `evaluation-instances`, `-process`, `-model-access` and `-tools` changed | Yes | 9 files in its 3 folders, each about one evaluation instance: the tool, its folder, process, environment, run records and sandbox. The sandbox has no use outside an instance (its code is `src/evaluation-instances/`), so it gets no group of its own. 84 tests and the 6 E2E cases run together (API-02, API-03) | Same answer as the code review's. No correction |

The implementation's Test Impact Plan picked the same groups without `build-release` and the two `memory-sync` files.
Both extra picks ran (API-01, API-08); nothing in the group map changes for them: `copy-build-assets.mjs` has no test
of its own, and the two E2E files only call it.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/evaluation-instances/evaluation-instance-sandbox.test.ts` | both forms' text, every way to `withoutSandbox`, what a program sees and reaches in the real sandbox | AC-004, 005, 006, 009 | Needs Update | only the home project and another work folder are written to; AC-005 says "nothing is written there" for every closed place | API-05 |
| `tests/unit/evaluation-instances/sandbox-folders.test.ts` | the folders rule, point by point | AC-005, 006 | Still Valid | code read | - |
| `tests/unit/evaluation-instances/evaluation-instances.test.ts` | start, refusals, removal | AC-008, 009 | Needs Update | refused starts check the main folder only; AC-008 names the temporary one too | API-06 |
| `tests/unit/evaluation-instances/evaluation-instance-{process,model-access,caller,run-records}.test.ts`, `tests/unit/agent-tools/evaluation-instances` | launcher, environment, text | AC-006, 007 | Still Valid | code read | - |
| `tests/e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts` EVI-1 to 6 | real built server, stand-in model, instance inside an instance | AC-004 to 009 | Still Valid | code read | reuse; run on macos-15 and Ubuntu runners |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | TESTING.md fresh start; REQ-004 (all targets still build and carry the new files) | No user sequence | release build on real runners | Existing Test | `scripts/check_secrets.sh`, push, `pnpm release:test --ref <branch>`; check the Mac commands are in the artifacts | build input changed |
| API-02 | UC-001 to UC-006; DEC-007 oldest macOS | No user sequence | sandbox tests on `macos-15` | Existing Test | runner: build, evaluation unit and E2E suites | every Mac check ran on macOS 26 |
| API-03 | UC-006; AC-009 "plain Ubuntu runner once" | UC-006, as written | `ubuntu-24.04` runner, AppArmor | Existing Test | runner: `bwrap` missing, then installed; suites; print the answer's reason | refusal by a real host |
| API-04 | REQ-004, QR-001 | No user sequence | time `prepare` adds | Temporary Probe | built modules, real home, Mac and Linux image, repeated | measurement |
| API-05 | UC-003, AC-005 | UC-003, as written | real sandbox | Durable | extend the unit case: writes into every closed place reach nothing | gap |
| API-06 | UC-007, AC-008 | UC-009, as written | start and removal | Durable | extend refused-start cases: temporary folder gone | gap |
| API-07 | gates after test changes | No user sequence | server | Existing Test | evaluation suites, `typecheck`, catalog, hygiene, module cycles | - |
| API-08 | build script users | No user sequence | server E2E | Existing Test | the two `memory-sync` E2E files | search hit |
| API-10 | UC-001, 003, 004, 005; AC-001, AC-007 | UC-004, as written | Mac, packaged app, real Claude evaluator and two Claude tested agents | Journey | evaluator gets only the task and an API helper; two instances run the same work at once | live proof |
| API-11 | UC-002, 003; AC-001, AC-004 | UC-002, as written | Mac, Codex, Grok, Antigravity inside instances | Journey | each runtime does the project task and runs the program and folder commands with its own shell tool | real shells |
| API-12 | UC-002; AC-004 login shells | Passed | each runtime's shell tool, `bash -lc`, `zsh -lc` | Journey | part of API-10 and API-11: `command -v`, `pgrep`, `mktemp` | a runtime may build its own `PATH` |
| API-13 | UC-001; AC-006 instance inside an instance | UC-001, as written | Mac, real agent in instance A starts B | Journey | A's agent starts B with a package from A's work folder, gets an answer, stops B | required live |
| API-14 | UC-008; AC-006 added account (R-2) | UC-008, as written | Mac, added Codex and Antigravity accounts in use | Journey | switch the node to the added account, start an instance, a turn answers | real added account |
| API-15 | UC-007; AC-008 | UC-007, as written | packaged app killed and started again | Journey | kill the app with instances running, start it, look for folders and processes | real lifecycle |
| API-16 | UC-003; AC-001, REQ-004 "a local web server and a browser work" | UC-003, as written | inside a Mac instance | Journey | part of API-11: `python3 -m http.server`, `curl`, headless browser | REQ-004 |
| API-18 | UC-003, 005; AC-008 one stop removes all | Passed | stop with a background server running inside | Journey | part of API-10/11: agent leaves `nohup` server; after the stop no folder is left; what happens to the server is recorded per system | process tree through a launch file. Expected result corrected during the run: AC-008 and REQ-007 speak of folders; the plan's first wording "after stop it is gone" was my assumption, not a criterion |
| API-20 | UC-001 to 005; AC-002, AC-004, AC-005 | UC-004, as written | Docker image with launcher rights, real Codex and AutoByteus agents | Journey | branch server package mounted; two instances at once | required live |
| API-21 | AC-010, AC-002 | UC-004, as written | Ubuntu 24.04 VM, installed app from the build-only image, real agents | Journey | install, start instances, same work; `sudo` refused | required live |
| API-22 | AC-003 | UC-004, as written | `windows-2025` runner, installed app, branch Linux archive, stand-in model | Journey | first start, two instances at once, programs, folders, stop | required live |
| API-23 | UC-001; an installed Mac app starts an instance | UC-001, as written | the signed build on this Mac, started with the environment Finder gives an app (`PATH=/usr/bin:/bin:/usr/sbin:/sbin`), real agents; API-13 and API-15 run in it | Journey | start instances from an agent, check they work, stop | changed from a macOS VM: DEC-007 names this Mac with real agents and AC-001 accepts the built app; what an installed app's start differs in is the environment, not where the program lies (`/Applications` and the build's folder are both outside what the sandbox closes) |

| API-30 | `server-lifecycle`, `runtime-accounts` and the lifecycle part of `others` | No user sequence | recorded implementation check | Reused | IMP-10 | since `d45c913213` only evaluation-instance files, a design document and the build script changed |
| API-31 | `others`: scripts, core, web, conversation order, native input history | No user sequence | recorded implementation checks | Reused | IMP-32 to IMP-36 | since `9debbd0313` nothing they drive changed |
| API-32 | `others`: source rules | No user sequence | recorded implementation check | Reused | IMP-67 | since `dac1f9ef9c` only two test files changed |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-12 | A tested agent's runtime runs a command through a login shell on a Mac whose owner has `brew shellenv` in `~/.zprofile` | Every agent whose runtime uses login shells; the file is this Mac's own | 0 | nothing | Passed | - |
| API-18 | A tested agent starts a local server to try its work and leaves it running; the evaluator reads the results and stops the instance | Tested agents start servers and often do not stop them | 0 | the test asks the agent to leave it running | Passed | - |

## Durable Coverage To Add

None beyond the updates.

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-05 | `tests/unit/evaluation-instances/evaluation-instance-sandbox.test.ts` | writes into the registered workspace, the node's data folder, `~/.autobyteus` and the other instance's temporary folder reach nothing | real sandbox |
| API-06 | `tests/unit/evaluation-instances/evaluation-instances.test.ts` | refused starts leave no temporary folder | - |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework: Electron; guidance `TESTING.md`, `docs/isolated-app-instances.md`.
- Web-equivalent behaviour: none changed (no UI).
- Shell-specific behaviour: the packaged app as the instance's program, where its files lie, close and restart.
- Approach: on the Mac, the signed build of the branch's release run as an isolated instance, once as Finder starts an
  app (API-23); on Linux, the built AppImage in a throwaway Ubuntu VM; on Windows, the installed app on a runner.
- The user's running app and data are never touched; the isolated app has its own data root and ports.

## Live Environment And Fixture Plan

- Order: push and remote runs first; then Docker, the Windows runner, the Mac journeys and the Linux VM as their
  artifacts came; one heavy run at a time.
- Evidence: the instances' raw traces and run records read from outside (not the models' summaries), tool answers,
  process lists from outside during overlap, folder listings before and after.
- Cleanup: every process, app, container, VM, branch, run, artifact and scratch folder I create.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| macOS 12 to 14 | no hosted runner, none here | low: a refused profile starts without a sandbox and says so | No | none (DEC-007 accepts) |
| Real vendor program inside WSL on a real Windows PC | the user's PC stays untouched; no key on a runner | low: same programs in the same sandbox form on Linux | No | DEC-007 accepts |
| Linux app put in place by its installer | the installer takes a signed release; a build-only run makes none | low: API-21 used the real AppImage with the installer's AppArmor profile text | No | the release itself |
| Linux x64 desktop app, x64 Docker image, Mac Intel app with real agents | no x64 Linux desktop or Intel Mac here | low: built by API-01; unit and E2E suites passed on Linux x64 (API-03) | No | none |

## Ambiguities Or Reroute Triggers

None at the start.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
