# API/E2E Coverage Investigation: autobyteus-910 (agents keep computers)

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-013; round 1 read SR-011)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (DS-005 not built; not in scope)
- Supplemental Task Artifacts: `follow-ups.md`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-003)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-001)
- API/E2E Revision Record: created after the first result
- Current API/E2E Revision ID: API-REV-002
- Current Investigation Round: 2 (its plan is the Round 2 section below; the sections after it are round 1's and still hold except where Round 2 says otherwise)
- Round 2 trigger: code review pass CRR-003 on IR-002 (HEAD `bf2d6a0410`, only source commit since round 1: `e5dec70f34`)
- Round 1 trigger: code review pass CRR-001 on IR-001; branch `codex/autobyteus-910-agent-kept-computers` at `f5d73616c7`, last source or test commit `e57f6d014c`, base `2adb47d78c`
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

## Round 2 (IR-002, CRR-003, SR-013)

- Basis: requirements and design SR-013 (DS-006, DEC-017); design review ARCH-REV-006 and ARCH-REV-003; CRR-002 (failure origin), CRR-003.
- Changed source since round 1: `computer-browser-close.ts` (new), `computer-kept.ts` `stop` (closes the browser of a `ready` computer before `docker stop`, 10 s limit, stops anyway), an exported constant, two comments, a comment in `managedComputersStore.ts`, `docs/modules/computers.md`. Restart is Stop then Start; the idle stop calls the same `stop`.
- Not in scope: a login made just before AutoByteus quits, Restart now, or the engine's Off or Update (FU-910-11, DEC-017).
- No base merge. No web behavior change (the web edit is a comment), so round 1's browser probes and desktop journey still hold.

### Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Steps | Status |
| --- | --- | --- | --- | --- | --- |
| API-01 to API-04 | AC-001, AC-002, AC-003 | real engine | Durable (MKC-01 to MKC-04) | as round 1; MKC-01 also records how long the stop took | Rerun: API-02 and API-04 failed on the lost sign-in |
| API-14 (new) | UC-006, UC-011; AC-001, DEC-017 | real engine, user's routes | Durable (MKC-05) | a new sign-in with its own cookie, then at once the user's Stop; the same, then at once the user's Restart; open pages before and after recorded | New: DS-006's other paths |
| API-15 (new) | DS-006 "browser does not answer"; DEC-017 | real engine | Durable (MKC-06) | the computer's Chromium is frozen (`SIGSTOP` from the test VM); `stop_computer` still stops it, after the 10 s limit, with the warning; it starts again with a working browser | New: only fakes prove the fallback |
| API-05 | group pick | server E2E of the `computers` group | Existing Test | the group's server E2E files, `env -i`, no live gates | Rerun: the changed code is this group's |
| API-12 | gates | repository | Existing Test | server typecheck, `check:test-catalog`, `git diff --check` | Rerun: new test code |
| API-06 to API-11 | UC-007, UC-009, AC-008 | real Docker, browser, desktop | Reused | round 1 results | temporary computers never reach `KeptComputers.stop`; web unchanged |
| API-16 (added during execution) | UC-006, UC-011; AC-001, DEC-017 | real engine, computer With AutoByteus from the published server image | Durable (MKC-07, gated by `COMPUTER_ENGINE_LIVE_E2E_RELEASE_IMAGE`) | user creates it; sign-in, at once the user's Stop; sign-in, at once `stop_computer` | New: the closing script had run on this image only by itself (DES-01), never through the node |
| R-01 | AC-001 to AC-013 | unit, integration, web, gates | Reused | IMP-01 to IMP-22 | IMP-19 to IMP-22 reran what `e5dec70f34` reaches |
| API-13 | diagnostic | real engine | Not rerun | round 1 | its question is answered; API-02, API-04, API-14 prove the fix |

### Coverage decisions

- `computer-engine-shared-kept-live.e2e.test.ts`: the login test site gets one cookie per named sign-in (a later check could otherwise pass on an older, already saved cookie); MKC-05 and MKC-06 added.
- SKL-06 keeps its 35 s wait. Removing it is the reviewer's suggested adaptation, but the SKL suite cannot run here (it needs older pinned downloads and two node images built with Docker), and MKC-05 runs the same user's Stop on the same `KeptComputers.stop`.
- Changed during execution: a computer With AutoByteus was first listed as not run (needs node images built with Docker). The published server image makes it runnable, so API-16 was added. MKC-05 was also run once with the closing switched off in the scratch build, to see it fail.
- Residual after this round, accepted as not run: the idle stop (30 minutes; same `stop`; a login is long written by then).

## Current Requirement And Design Basis

- `stop_computer` (by ID or name) stops a computer that stays, keeping what a user's Stop keeps; already stopped succeeds; refused with `COMPUTER_IN_USE` while it starts or a command runs or waits; temporary and other owners refused.
- `create_computer { name }` makes a plain computer that stays, owned by the user; returns only when ready; named `sharedFolders` are whole list entries by name (either writing).
- At most 8 computers can stay; at most 4 run.
- The Computers tab refreshes when a computer tool call settles; kept computers show only in the desktop app.
- Test repairs and one settings CSS change (AC-010 to AC-013).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-011.
- Real-use scenarios added from the implemented behavior:
  - UC-005/UC-006: an agent signs in in the computer's browser and calls `stop_computer` **right away** (a real agent does not wait). The existing 808 case waits 35 s after a sign-in before the user's Stop.
  - UC-002/UC-007: the user has the Computers tab open on the run while the agent creates and stops the named computer.
  - UC-006: an agent writes where it is by default (`$HOME` of its commands and the workspace), not only in the desktop user's home.
- Scenarios that fit no listed use case: None.
- Rejected scenarios not tested: turning a temporary computer into one that stays; an agent deleting a computer that stays.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001, UC-003 (run, concurrent use) | Changed | `computer-manager.ts` counts commands | Real-engine in-use refusal and command completion |
| UC-002 (agent stop) | New | design, `stop_computer` | Server tests (reused) + real engine |
| UC-004, UC-010 (refusals) | New | design | Server tests (reused) |
| UC-005 (named create) | New | design | Server tests (reused) + real engine |
| UC-006 (later run, restart) | New | requirements | Real engine with node restart |
| UC-007 (Computers tab, Settings) | Changed | `ComputersPanel.vue`, store limit 8 | Component tests (reused), panel probe, live panel with a real stop |
| UC-008 (failed or interrupted start) | New | design | Server tests with held steps (reused) |
| UC-009 (temporary create) | Passing through | unchanged | Real-engine temporary creation; `plain-computer-live` |
| UC-011 (user's own actions) | Passing through | unchanged | User's Stop during a command on the real engine |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | manager, kept, temporary, shared folders | unit and integration (IMP-03, IMP-06) | real Docker timing | real engine |
| API / transport / contract | Yes | tool contract, MCP adapter, views | contract and server tests | a real run calling the tools | real engine with scripted agent |
| Frontend component / state | Yes | `ComputersPanel.vue`, store, tool result utils | component tests (IMP-08) | real activity events from a real run | live panel |
| Browser integration / user journey | Yes | Computers tab refresh | none live | refresh from a real tool call | desktop app |
| Authentication / session / permissions | Yes | agent may stop only kept, not temporary; app agents refused | server tests | none beyond those | — |
| Desktop renderer / web-equivalent UI | Yes | panel, settings text classes | component tests, IMP-13 screenshots with stubbed data | rendered state from real data | desktop app |
| Desktop shell / Electron-specific integration | No | no `electron/` change | — | — | — |
| Process / lifecycle | Yes | kept computer across node restart | server tests | real container across restart | real engine |
| Persisted-data transition | No | records format unchanged; `maxKept` 4 to 8 | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | Computer Engine (Lima, Docker) calls | fakes | real engine behavior, browser cookie flush at stop | real engine |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-910-agent-kept-computers`
- Execution clone for engine runs: `/private/tmp/910e` (shallow clone of the branch at `f5d73616c7`; `pnpm install --frozen-lockfile` and server build passed). The engine needs a node data root of at most 65 bytes, which the worktree path cannot give.
- Project type: pnpm monorepo; Node server (vitest), Nuxt web, Electron desktop.
- Testing guideline: `TESTING.md`; test catalog `TEST-CATALOG.md`.
- Conflicting or unclear instructions: none.
- Changed build-input paths (`git diff --name-only 2adb47d78c..HEAD`): none. The fresh-start build case does not apply. No new import of another workspace package.
- Secrets needed: N/A. No provider key and no model call: agents are the scripted AGY fixture.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | project rules | `env -i` for E2E and probes; one heavy run at a time; test-owned data only; no test containers left |
| header of `computer-engine-shared-kept-live.e2e.test.ts` | live engine suite | gate `RUN_COMPUTER_ENGINE_LIVE_E2E=1`, `COMPUTER_ENGINE_LIVE_E2E_PACKAGE`; data root at most 65 bytes |
| `helpers/test-engine-host.mjs` | engine for computer live suites | installs an engine into two folders, prints `COMPUTER_LIVE_E2E_*`, `--remove` deletes it |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Test node with real engine | `/private/tmp/910e` | started by the vitest case (`EngineTestNode`) | own data root, HOME, LIMA_HOME; downloads Lima, Docker and the 1.1 GB image | extension `ready`; computer `ready` | Remove in `afterAll` (machine stop and delete by exact folder) |
| Test engine for live suites | `/private/tmp/910e` | `test-engine-host.mjs --remove` | own folders under `/private/tmp/910e-mine` | prints settings | SIGTERM |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Login test page | the 808 suite's own loopback site (`/login`, `/check`) | random token, loopback only | closed by the suite |
| Extension catalog | `TestExtensionCatalog` (test-signed) | local | stopped by the suite |
| Agent | scripted AGY evaluator (`CALL_TOOL:`) | no model call | run data in the test data root |

Safety: never Ryan's AutoByteus, his computer "Reseach", his VM or his Docker. A blocking `docker` shim is first on PATH of every run that does not use the test engine's own Docker. In the desktop app the embedded server takes the login shell's `PATH`, which puts the host's `docker` before the shim; there the test node's settings file sets `DOCKER_HOST` to a socket that does not exist (the node drops inherited `DOCKER_*` and sets the engine's own for its calls).

## Independent Group Pick

Note: I had read the whole implementation handoff, its Test Impact Plan included, before writing this pick. The pick is made from the diff and the catalog's rules, but it is not blind to that plan.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| computers | feature changed | — |
| agent-tools | tool contract, manifest and native tools changed | tools a run gets |
| mcp-and-tool-lists | MCP adapter and tool list changed | tools a run gets |
| collaboration, app-runtime | tool lists; app agents' refusals | tools a run gets |
| autobyteus-, codex-, claude-, antigravity-, acp-, grok-, deepseek-runtime | tool lists | tools a run gets |
| work-journal | computer tool converters changed | — |
| conversation-view | computer tool cards | — |
| web-shell | localization changed | — |
| settings | `pages/settings.vue` changed | — |
| node-access | repaired access tests (AC-010 to AC-012) | — |
| others | always | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| computers, agent-tools, work-journal, web-shell, conversation-view, mcp-and-tool-lists, collaboration, app-runtime, runtime groups, others, node-access, settings | Both | server E2E files run (API-05); web probes (API-07 to API-10); unit, integration and web nuxt reused from the implementation |
| server-lifecycle | Implementation only | its server E2E files run in API-05 |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts` (SKL-01 to SKL-12) | 808 shared folders and user-made kept computers on a real engine | REQ-001, REQ-004 (same rules as the user's) | Still Valid; misses agent creation and agent stop | only `TOOLS` changed by this ticket; SKL-09 lets an agent run in a kept computer but never create or stop one | Add a separate case group (API-01 to API-04). SKL-01 to SKL-12 need older pinned downloads and two node images built with Docker; not rerun: the ticket does not change engine, mounts or update paths |
| `tests/e2e/computers/plain-computer-live.e2e.test.ts` | temporary computers against a real Docker | UC-009 | Needs Update (done by implementation: `name: null`) | diff | Run on a test engine (API-06) |
| `tests/unit/computers/computer-agent-kept.test.ts`, `computer-kept.test.ts`, `computer-manager.test.ts`, `shared-folders.test.ts`, `computer-tool-contract.test.ts` | named creation, agent stop, held-step races, limits, refusals | AC-001 to AC-007, AC-009 | Still Valid | read by code review; IMP-06 | Reused |
| web `ComputersPanel.spec.ts`, `managedComputersStore.spec.ts`, `computerToolResult.spec.ts` | tab refresh, limit 8, card | AC-008 | Still Valid | IMP-08 | Reused |
| `autobyteus-web/tests/e2e/computers/computers-panel-probe.mjs` | Computers tab rendering with a stubbed node | UC-007 | Still Valid | no panel markup it reads changed | Run (API-07) |
| `vnc-live-probe.mjs`, `nodes-docker-address-probe.mjs` | node desktop of a Docker node; node addresses | — | Out Of Scope | the diff changes neither; both need a node image built with Docker | Not run |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | UC-005, AC-001, AC-005 (either writing) | real engine, agent tool calls | Durable (MKC-01) | agent creates "Marketing computer" with folder `tax-2025` of listed `Tax 2025`; writes in `$HOME`, the desktop home and the workspace; signs in; stops at once | critical, never run |
| API-02 | UC-002, UC-006, AC-002 | real engine | Durable (MKC-02) | another run uses it by name: same files, still signed in; stop by ID; stop again; next command starts it | critical |
| API-03 | UC-003, UC-011, AC-003 | real engine | Durable (MKC-03) | run B's command runs; run A's stop is refused; command finishes; stop succeeds; user's Stop works during a command | critical; only held-step fakes so far |
| API-04 | UC-006, AC-001 restart | process lifecycle | Durable (MKC-04) | SIGTERM and start the node; listed stopped; a new run uses it by name: files and login | critical |
| API-05 | group pick | server E2E | Existing Test | all server E2E files of the picked groups, `env -i`, no live gates | catalog rules |
| API-06 | UC-009 | real Docker of a test engine | Existing Test | `plain-computer-live.e2e.test.ts` with `test-engine-host.mjs` | test changed by this ticket |
| API-07 | UC-007 | browser | Existing Test | `computers-panel-probe.mjs` with the test engine's Docker | requested by code review |
| API-08 | conversation-view | browser | Existing Test | the five conversation-view probes | requested |
| API-09 | web-shell | browser | Existing Test | `display-size-text-probe.mjs` | requested |
| API-10 | settings, mcp-and-tool-lists | browser | Existing Test | `turn-failure-desktop-probe.mjs --settings=all`; `delegated-launch-defaults-probe.mjs` cases AFS-001..003, AFS-729, SSR-001..004, TLU-001 | requested |
| API-11 | UC-002, UC-007, AC-008 | desktop app, real engine | Journey | packaged desktop instance (test-owned data root) with the Computers tab open on a run; the agent creates a named computer, then calls `stop_computer`; the tab shows Stopped; screenshots, rendered look of the named computer | only a unit test covers the refresh |
| API-12 | gates | repository | Existing Test | `pnpm check:test-catalog`, server typecheck of the changed test | new test code |
| API-13 (added during execution) | UC-005/UC-006, AC-001 | real engine: node tool calls, user's Stop, and container level | Temporary probe | find what loses a fresh sign-in after API-01/02/04: stop by the agent and by the user at once and after 45 s; stop variants inside the container | failure analysis for API-02 and API-04 |
| R-01 | AC-001 to AC-013 server and web | unit, integration, web nuxt, typechecks, guards | Reused | IMP-01, IMP-02, IMP-03+05, IMP-06, IMP-08, IMP-09, IMP-10, IMP-12, IMP-16, IMP-17 | no source or test change after `e57f6d014c`; code review changed no file |

- Test progress log needed: Yes (`api-e2e-test-progress.md`)

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-01 to API-04 | `autobyteus-server-ts/tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts`, a second `describe` (MKC-01 to MKC-04) with its own node | no test creates or stops a kept computer by an agent on a real engine; needs only the current engine package, not the 808 older pins or node images |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework: Electron with an embedded node.
- Guidance: `TESTING.md` isolated instance (`pnpm --silent isolated-app`).
- Web-equivalent behavior: panel content and refresh.
- Shell-specific behavior: kept computers are shown only when the desktop bridge exists, so a plain browser cannot show this.
- Approach: isolated packaged instance built from the clone, own data root, driven over CDP.
- Update after the first launch: the app's server (Electron, BoringSSL) cannot decode the EC certificate the test catalog helper makes with the macOS `openssl` (LibreSSL 3.3.6), so the journey serves the same test catalog with an RSA certificate. Server E2E runs use system Node, which reads both.
- Update after the second launch: the scripted agent's `CALL_TOOL` reports no tool step, so a run shows no `stop_computer` activity. For this journey only, the scratch clone's copy reports the MCP step as AGY does. The journey measures the tab twice: with the screen connected, and disconnected with the stop sent just after the tab's periodic request, which isolates the refresh on the settled call.
- No disturbance: separate app instance, data root and HOME; the running AutoByteus is not touched.

## Live Environment And Fixture Plan

- API-01 to API-04: one vitest run; order MKC-01 to MKC-04 on one node; evidence: value-free JSON per case in `evidence/`.
- API-06, API-07: one test engine, then stopped and removed.
- API-11: isolated app; engine installed from a test-signed catalog; scripted agent.
- Owned processes and state to clean up: test nodes, engines' VMs, `/private/tmp/910e`, `/private/tmp/910e-mine`, browser processes of probes.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Real model agents choosing from the tool texts | no model call planned; texts are read, behavior is scripted | low to medium (REQ-008) | No | none planned |
| Linux x64 engine; Windows | no such host used in this run; no platform code changed | low | No | — |
| Live provider runtime E2E files of the runtime groups | gated; need real CLIs and keys; this change only adds a tool to the list | low | No | — |
| `computer-live`, `application-computers-live`, other node-image suites; `vnc-live`, `nodes-docker-address` probes | need a node image built with Docker; computers With AutoByteus and node desktop are not changed | low | No | — |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added: Yes
- Reroute Required Before Validation Execution: No
- Notes: the handoff's known base failures (FU-910-06 to FU-910-08) are not investigated again.
