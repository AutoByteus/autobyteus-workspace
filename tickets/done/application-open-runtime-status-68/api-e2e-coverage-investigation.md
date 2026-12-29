# API/E2E Coverage Investigation

## Investigation Meta

Paths are relative to this ticket folder.

- Requirements Doc: `requirements-doc.md` (SR-006)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md` (SR-006)
- Supplemental Task Artifacts: `probes/`, `evidence/` (implementation), `follow-ups.md`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-004)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-001, Pass)
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: N/A (API-REV-001 will be the baseline)
- Current Investigation Round: 1
- Trigger: `/code_reviewer`, implementation review passed (urgent); task_size Medium, architectural_risk High
- Prior Investigation Reviewed: N/A (first round)
- Latest Authoritative Investigation: this file
- Commit under test: `3d3afbd332` (last code commit `e1d5853cd0`), base `aae0b37b50`

## Current Requirement And Design Basis

In AutoByteus, opening an application (page, Configure, phone list, Save, Reset, server start, install, update, reload) asks no agent runtime (REQ-001). Only the package, the saved choice and the application's own required settings keep it from opening (REQ-002, REQ-003). A runtime that cannot run an agent says so at the start or the first message, for an agent and a team member, and the same conversation works after sign-in (REQ-004, UC-005). A missing Codex reads as one plain sentence (REQ-005) and a `codex` that ends at once never ends the server (REQ-006). The notices and controls that only explained a runtime problem are removed (REQ-007). The standalone host's start still checks and refuses (REQ-008). No new text on any page; no persisted data.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 – UC-009.
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases): API-68-11 step "the person installs Codex, as the sentence tells him, and the same application starts" (the Codex client now remembers that a process ended; a new start must not inherit it).
- Scenarios that fit no listed use case: None.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): an application that reads `APPLICATION_SETUP_REQUIRED` to tell a signed-out runtime from other failures.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 phone opens an application | Changed | AC-001, AC-009 | Phone view against a built server with a runtime that never answers; before/after timing |
| UC-002 desktop page and Enter | Changed | AC-002, AC-009, AC-010 | Browser view with a runtime that never answers; before/after timing; saved-choice notice unchanged |
| UC-003 phone Applications list | Changed | AC-004, AC-011 | Signed-out runtime: no "Not set up"; invalid saved choice still marks |
| UC-004 application backend starts an agent | Changed | AC-003, AC-006, AC-007 | Real server: signed out, not installed, model gone, for agent and team member |
| UC-005 read the error, sign in, send again | Changed | AC-003 | Server test and a real Codex command line journey with screenshots |
| UC-006 Save, Reset, model pick | Changed | AC-005 | Counts of runtime programs and model lists |
| UC-007 server start, install, update, reload | Changed | AC-005 | Same counts |
| UC-008 standalone host start | Passing through | AC-008 | Real standalone process, signed out refuses with reason; signed in starts |
| UC-009 open a running application | Passing through | — | Existing application-page probes |
| Codex app-server client (every Codex run, not only applications) | Changed | REQ-005, REQ-006, TESTING.md "Runtime offers and agent launches" | An AutoByteus agent on the real Codex CLI: instructions reach the model, an AutoByteus tool runs, a reply arrives |
| `autobyteus-application-sdk-contracts` (`cause` removed) | Changed | design spec | SDK package tests, SDK verify on a fresh clone, contract-dist check |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | launch-configuration view disk-only; readiness asks only for selected (standalone) applications; Codex process-failure reading | unit tests, e2e | real-process standalone refusal | built server, standalone process |
| API / transport / contract | Yes | `ApplicationLaunchIssue.cause` removed; readiness no longer reports host issues in AutoByteus | unit, e2e | — | built server |
| Frontend component / state | Yes | readiness notice, setup panel, phone Configure, composables, locales | web unit | rendered state with a silent runtime | browser probe, phone probe |
| Browser integration / user journey | Yes | page → Enter; phone tap → page | 2 browser probes | before/after time; signed-out chat and agents area | built server + Chrome |
| Authentication / session / permissions | Yes | when "not signed in" is said (first turn), and recovery after Settings sign-in | e2e SU-03 (failure only) | recovery in the same conversation | server e2e; real Codex with stand-in |
| Desktop renderer / web-equivalent UI | Yes | same web code as above | web unit | as above | browser against built server |
| Desktop shell / Electron-specific integration | No | no file under `autobyteus-web/electron` changed | — | — | — |
| Process / lifecycle | Yes | a `codex` that ends at once; server must stay up | client unit test, ticket probe | many starts against the real server | built server |
| Persisted-data transition | No | none | — | — | — |
| Worker / queue / distributed coordination | No | none | — | — | — |
| External integration | Yes | Codex app-server client | unit with a fake process | real `codex` 0.180.0 | real CLI with a local stand-in model provider |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-68-application-open-runtime-status`, branch `fix/autobyteus-68-application-open-runtime-status` (not pushed).
- Project type and runtime stack: pnpm monorepo; server (Node 22, Fastify, Prisma), web (Nuxt), phone bundle served by the server, application SDK packages.
- Project testing guideline path(s): `TESTING.md` (root; the only one), `TEST-CATALOG.md`. `DESIGN.md`, `AGENTS.md` read.
- Conflicting, missing, or unclear project instructions: none found so far.
- Changed build-input paths: `autobyteus-application-sdk-contracts/src/{index.ts,execution-resources.ts}` (matches `autobyteus-*-contracts/**` and `autobyteus-application-*/**`). Fresh-start build case: API-68-22.
- Required environment variables or secrets available: N/A (no live provider key is needed; no paid model call is planned).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` Choosing the path, Test layers | impact-based selection | investigate, record, run the smallest proving set; reuse by impact |
| `TESTING.md` Runtime offers and agent launches | real CLI proof | a change to how agents run on Codex needs a real-CLI agent: instructions, one AutoByteus tool, a reply |
| `TESTING.md` Cheap gates, Fresh-start build | gates | both typechecks, contract-dist, licensing, hygiene, catalog, module cycles; fresh clone for build inputs |
| `TESTING.md` Environments | safety | `env -i` with temporary HOME; never the user's `~/.codex`, `~/.autobyteus` or running app; one server vitest per worktree at a time |
| `TEST-CATALOG.md` | groups | phone case IDs `MSP-68-n` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build (branch) | worktree | `pnpm -C autobyteus-server-ts build` | Node 22.23.2 (nvm path) | `dist/app.js` | — |
| Phone bundle | worktree | `pnpm -C autobyteus-web build:mobile-web` | served by the server at `/mobile` | probe pairs | — |
| Base build (`aae0b37b50`) | `scratch-68-api-e2e/base` (separate clone) | frozen install, server build, phone bundle, web build | used only for before/after and "test fails on base" | same | remove the clone after the run |
| Built test server | per test | `test-support/live-e2e/test-runtime-bootstrap.mjs` / `dist/app.js` | own data root, loopback port | health in helper | helper stops; kill by kept PID only |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Test applications (agent + team) | `tests/fixtures/application-configuration/build-package.mjs`; team of 3 made by adding two members to the built package | temporary folders only | removed by the test |
| Scripted runtimes | `tests/fixtures/agent-runtimes-fake-cli.mjs` | no account, no network | removed by the test |
| Real Codex for the journey | throwaway `HOME` and `CODEX_HOME`, `model_provider` = local stand-in, fake API key | the user's `~/.codex` is never read or written | shred the throwaway home |

## Independent Group Pick

**Slip, recorded:** I read the whole implementation handoff, its Test Impact Plan included, before writing this pick. The pick below is derived from the catalog, the diff (`git diff aae0b37b50..HEAD`) and searches for removed names and the changed fixture, not from the plan; it is still not blind.

Kinds of change from the catalog that apply: 1 (required input of a server owner: readiness now takes the host validator), 3 (behaviour removed), 7 (shared test fixture changed: the scripted CLI), 9 (composition of application services), 10 (launch readiness).

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `app-config` | setup view, launch readiness | 3, 10 |
| `app-runtime` | orchestration wiring, standalone host, starts from an application | 1, 3, 9 |
| `app-pages` | setup notice and panel, application pages | 3 |
| `app-sdks` | SDK contracts package changed | — |
| `codex-runtime` | Codex app-server client | — |
| `runtime-availability` | who asks for readiness | 10 |
| `agent-runtimes-page` | same readings; `useAgentRuntimes.ts`; scripted CLI | 7, 10 |
| `runtime-accounts` | scripted CLI | 7 |
| `phone` | phone list, opening, Configure | 3 |
| `web-shell` | locale messages removed | 3 |
| `server-lifecycle` | composition change | 9 |
| `claude-runtime`, `antigravity-runtime`, `grok-runtime`, `deepseek-runtime`, `autobyteus-runtime`, `acp-runtime` | readiness kind names every runtime group; their code is unchanged, so their unit folders are run and their gated live suites are not | 10 |
| `projects`, `run-settings`, `updates`, `llm-providers` | tests built on the scripted CLI | 7 |
| `others` | every ticket | — |

Not picked: `migrations`, `nodes`, `remote-collaboration` (kind 9 names their startup E2E; the change is one constructor argument inside application orchestration, no server start step, migration or node wiring), and all remaining groups (their code, fixtures and asserted names are untouched).

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `app-config`, `app-runtime`, `app-pages`, `codex-runtime`, `phone`, `agent-runtimes-page`, `runtime-availability`, `others`, `projects`, `run-settings`, `updates`, `llm-providers` | Both | unit, e2e and probes as in Planned Cases |
| `app-sdks` | API/E2E only | package tests and SDK verify on the fresh clone (API-68-22) |
| `web-shell` | API/E2E only | web unit (API-68-04) |
| `runtime-accounts` | API/E2E only | scripted server e2e (API-68-07) |
| `server-lifecycle`, other runtime groups | API/E2E only | unit folders (API-68-03); server-lifecycle e2e (API-68-07) |

### Group Evaluation

Evaluated after the cases ran, from each group's files and from running them. No test was moved.

| Group | Ticket's test changes there | Still exactly one feature? | Reason | Plan's answer (implementation handoff) |
| --- | --- | --- | --- | --- |
| `app-config` | implementation's updates; added `application-setup-asks-no-runtime-built-server.e2e`; updated the standalone configuration e2e and the setup probe | Yes | all configure or set up an application and read what it saved | Still one feature: agrees |
| `app-runtime` | implementation's updates; added the Codex-not-installed and sign-in-and-send-again e2e | Yes | how an application's agents start and answer on the server | Still one feature: agrees |
| `app-pages` | implementation's updates; two specs of removed behaviour deleted | Yes | the application's page, notice and setup panel | Still one feature: agrees |
| `codex-runtime` | implementation's client tests | Yes | the Codex app-server client | Still one feature: agrees |
| `phone` | implementation's updates; added `mobile-applications-68-cases.mjs`, updated the 781 cases and the shell probe | Yes | phone screens; the new module is the phone's Applications list and opening | Still one feature: agrees |
| `agent-runtimes-page` | implementation's update of RA-01/02 | Yes | Settings → Agent Runtimes rows with running agents | Still one feature: agrees |
| `others` | implementation's boundary count | Yes | whole-code rules | Still one feature: agrees |

Helpers and fixtures (`tests/e2e/helpers`, `tests/fixtures`, `test-support`) belong to no group. `pnpm check:test-catalog` with the new files: see the execution report, API-68-01.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/e2e/runtime/app-config/application-setup-without-default-runtime-{startup,import}.e2e.test.ts` and helper | signed-out default: setup readable, no runtime asked, first turn says not signed in (team member) | AC-003 part, AC-005 part | Still Valid | updated in this ticket | run |
| `tests/e2e/applications/app-config/application-launch-settings.e2e.test.ts` | signed-out AGY/Grok read runnable; start says why | REQ-003, REQ-004 | Still Valid | updated | run |
| `tests/e2e/applications/app-runtime/application-model-no-longer-offered-built-server.e2e.test.ts` | model gone: agent first turn, team member start | AC-007 | Still Valid | new in this ticket | run |
| `tests/e2e/applications/app-config/standalone-application-configuration.e2e.test.ts` | standalone host starts and serves | UC-008 | Needs Update | has no signed-out refusal | add API-68-13 |
| unit `application-definition-runtime-readiness.test.ts` | standalone checks selected applications (validator mocked) | AC-008 | Still Valid | IMP-03 | reuse |
| unit `codex-app-server-client{,-absent-program}.test.ts` | end at once, ENOENT, sentence | AC-006 | Still Valid | IMP-01, IMP-02 | reuse |
| `autobyteus-web/tests/e2e/app-config/application-setup-without-default-runtime-probe.mjs` | signed out: Enter on, no notice; unreadable choice | AC-004, AC-010 | Needs Update | no silent-runtime case | add API-68-15 |
| `autobyteus-web/tests/e2e/phone/mobile-applications-{781,789}-cases.mjs` | phone list, opening, Configure, Not set up | AC-004 | Still Valid | updated in this ticket | run |
| `tests/e2e/runtime/codex-runtime/codex-not-signed-in.e2e.test.ts` (gated) | real Codex signed out says so | AC-003 part | Still Valid | code path unchanged, client changed | run with `RUN_CODEX_E2E=1` (no login, no spend) |

All other test files the ticket changed are web and server unit specs, covered by API-68-02/03/04.

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-68-01 | all | No user sequence | repository | Existing Test | both typechecks, `check:contract-dist`, licensing, hygiene, `check:test-catalog`, `check:module-cycles --ticket` | gates |
| API-68-02 | AC-004, AC-006, AC-008, AC-010 | No user sequence | unit, integration | Reused | IMP-01, IMP-02 (on `1c83ab3471`), IMP-03, IMP-06, IMP-13, IMP-18, IMP-19 | since their commits only `codex-app-server-process-failure.ts` (one expression, covered by IMP-02 and IMP-18/19 on or after it) and one e2e comment changed |
| API-68-03 | picked groups | No user sequence | server unit | Existing Test | unit folders of the runtime groups, server-lifecycle, runtime-accounts, agent-runtimes-page, others | not in the implementation's runs |
| API-68-04 | picked groups | No user sequence | web unit | Existing Test | web-nuxt files of phone, web-shell, app-pages, app-config, agent-runtimes-page, runtime-availability, codex-runtime, runtime-accounts | IMP-13 covered changed folders only |
| API-68-06 | UC-001–UC-009, AC-003–AC-008 | No user sequence | built server | Existing Test | server e2e folders of `app-config`, `app-runtime`, `app-pages` on a fresh build of HEAD | application journeys through the real server |
| API-68-07 | picked groups | No user sequence | server e2e | Existing Test | `runtime-availability`, `agent-runtimes-page`, `runtime-accounts`, `server-lifecycle`, and the other scripted-CLI users (`projects`, `run-settings`, `updates`, `deepseek` scripted, and every other e2e file that imports the scripted CLI or its harness: model routing, running-agent updates, credential proxy, `antigravity`, `grok`). Their switch-gated suites that use only scripted command lines run too, switched on (`RUN_AGY_FAILURE_E2E`, `RUN_BUSY_STOP_NOW_E2E`, `RUN_NATIVE_STANDALONE_SHUTDOWN_E2E`); DeepSeek's needs `dsh`, which this host lacks | fixture and readiness reach |
| API-68-08 | UC-005 | UC-005, as written | real Codex CLI | Existing Test | `codex-not-signed-in.e2e.test.ts` and `application-agent-conversation-codex-failure.e2e.test.ts`, `RUN_CODEX_E2E=1`, throwaway `CODEX_HOME` (empty, or a synthetic key that the provider refuses: no spend) | real client after the change |
| API-68-10 | AC-005, UC-001, UC-006, UC-007 | UC-*, as written (the criterion names the list) | built server + scripted Codex | Durable | 2 applications, each a team of 3: server start, import, reload, two setup reads, Save, Reset; count Codex processes and `model/list`; then the same file on the base | exact shape of AC-005 is not covered |
| API-68-11 | AC-006, REQ-005, REQ-006, UC-004 | Passed | built server, real process | Durable | no `codex` program, then a 127 shim; 20 starts (agent and team); sentence without path; server answers; then Codex is installed and the same application starts and its turn begins; same file on the base | only the client has a repository test |
| API-68-12 | AC-003, UC-004, UC-005 | UC-005, as written | built server + scripted Codex | Durable | signed out; agent and team member start and send; `RUNTIME_NOT_SIGNED_IN` on the application's stream and in the run record; sign in with `startAgentRuntimeSignIn`; send again to the same binding; answer; same run; same file on the base | recovery is not covered |
| API-68-13 | AC-008, UC-008 | UC-008, as written | standalone host process | Durable | start signed out: exits with slot and reason; signed in: starts | only a mocked unit test today |
| API-68-14 | AC-001, AC-011, UC-001, UC-003 | UC-001, as written | phone view, built server | Durable | `MSP-68-1` Codex never answers: tap, page opens, content readable, Codex not started; `MSP-68-2` signed out: no "Not set up", tap opens; also on the base | the phone has no such case |
| API-68-15 | AC-002, UC-002 | UC-002, as written | browser, built server | Durable | probe case S07: Codex never answers: Enter on within 1 s of the setup, Enter opens | no silent-runtime case |
| API-68-16 | AC-004, AC-010, UC-009 | No user sequence | browser, built server | Existing Test | `app-config` probes; `application-full-mode`, `application-header-and-links`, `application-page-isolation` probes | pages that pass through the setup gate |
| API-68-17 | AC-001, AC-004 | No user sequence | phone | Existing Test | all `mobile-applications-*` cases | phone application screens |
| API-68-20 | AC-009 | No user sequence | built server base and branch | Temporary Probe | tap → page (phone) and page → Enter on → application (desktop); runtime at once, after 3 s, never (observe up to the base's own limit); `ensure-ready` separately | a measurement, not a regression assertion |
| API-68-21 | AC-003, UC-004, UC-005, TESTING.md real CLI | UC-005, as written | real Codex 0.180.0, stand-in provider, Chrome | Journey | probe application with the SDK chat: signed out → message → sentence in chat and in Agent activity (agent, then team member) → sign in under Settings → Agent Runtimes → send again → answer; stand-in records instructions and a tool call | real CLI, real screens, screenshots of both places |
| API-68-22 | release inputs | No user sequence | fresh clone | Existing Test | clone HEAD, frozen install, SDK workflow `verify` steps, server build, both typechecks, web guards; a second fresh clone for the desktop `Build Linux x64` job's steps up to packaging (guards, typecheck, `prepare-server`, `generate:electron`, `transpile-electron`, build scripts; added before the run) | build inputs changed |

- Test progress log needed: Yes.

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts, And How Long That Takes In Real Use | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-68-11 | On a node without Codex a person uses an application; the start fails; he presses again; he installs Codex in Settings → Agent Runtimes; he presses again | the application's user; he wants the agent's answer; the sentence tells him to install | 0 (20 repeated starts are the criterion's own number) | a missing program or the node's own "not installed" shim, which ends at once | Passed | — |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-68-10 | `autobyteus-server-ts/tests/e2e/applications/app-config/application-setup-asks-no-runtime-built-server.e2e.test.ts` | the ticket's central promise, counted at the real server |
| API-68-11 | `autobyteus-server-ts/tests/e2e/applications/app-runtime/application-codex-not-installed-built-server.e2e.test.ts` | a crash of the server must not return |
| API-68-12 | `autobyteus-server-ts/tests/e2e/applications/app-runtime/application-sign-in-and-send-again-built-server.e2e.test.ts` (scripted CLI gains a reply text) | the recovery now replaces the removed "Check again" |
| API-68-14 | `autobyteus-web/tests/e2e/phone/mobile-applications-68-cases.mjs` | renderer behaviour offered on the phone needs a phone case |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-68-13 | `standalone-application-configuration.e2e.test.ts` | add the signed-out refusal and signed-in start | real host process |
| API-68-15 | `application-setup-without-default-runtime-probe.mjs` | add S07 (silent runtime) | — |

## Durable Coverage To Remove

None. The removed sign-in-fix component and its specs were removed by the implementation and are verified by search (API-68-04).

## Desktop Application Validation Plan

- Desktop framework / shell: Electron.
- Testing guideline used: `TESTING.md` "Which layer proves the change".
- Web-equivalent behavior: the whole change (renderer components, composables, locales and server).
- Shell-specific or lifecycle behavior: none changed (no file under `autobyteus-web/electron`).
- Chosen validation approach: the web app in Chrome against a built server, and the phone client served by the server. This host has no C/C++ compiler, so no desktop package is built; nothing in the diff needs one.
- How the run avoids disturbing a running application: own data roots, loopback ports and temporary HOME; only processes I start are stopped.

## Live Environment And Fixture Plan

- Startup order: stand-in model provider → built server (own data root, `CODEX_APP_SERVER_COMMAND` wrapper, temporary `HOME`/`CODEX_HOME`, `DISPLAY` for the sign-in route) → web app → Chrome.
- Environment choices that matter: the wrapper turns `codex login` into `codex login --with-api-key` with a fake key on stdin, so the real CLI signs itself into the throwaway `CODEX_HOME` without a browser or an account. That `account/read` then reports signed-out before and signed-in after is checked first; if it does not, the journey records it and falls back.
- Evidence: screenshots of the chat, the Agent activity list and run view, the Settings row; stand-in request log (instructions present, tool call, reply); server log lines.
- Owned processes and temporary state: recorded PIDs; temporary folders removed through a path-pattern guard.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| Windows: the "not installed" reading of the Codex client | no Windows host | the ENOENT and exit-code reading may differ; the server-survives listener is platform-independent | No | record; delivery |
| Desktop package (Electron shell) | no changed shell code; no compiler on this host | none identified | No | — |
| A paid model on the user's account | not needed: the change is before any inference | none identified | No | — |

## Ambiguities Or Reroute Triggers

None so far. Note for the reader of AC-003's "agents area": an application's runs are left out of the run list unless "Show application runs" is on (off by default, existing behaviour); with default settings the person reaches the run through the application's **Agent activity**. API-68-21 proves it there.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: Yes
- Reroute Required Before Validation Execution: No
- Recommended Owner If Reroute Required: N/A
- Notes: urgent ticket; repository checks and builds first, then durable tests, then the journeys.
