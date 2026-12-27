# API/E2E Coverage Investigation: autobyteus-784, parts B, C and D

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-003)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md`
- Supplemental Task Artifacts: `handoff.md`, `follow-ups.md` (FU-001 to FU-006 at the start; FU-007 to FU-011 added by this round), `evidence/`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-002, Pass)
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md` (CRR-001, Pass, no findings)
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: Code Reviewer's pass, CRR-001
- Prior Investigation Reviewed: None
- Latest Authoritative Investigation: this file

Task size `Medium`, architectural risk `High`. Branch `codex/autobyteus-784-test-fixes`, HEAD `a4c3433326` (reviewed source at `88eea59460`, not pushed). The change is `git diff 0398aec419..HEAD -- . ':!tickets'` (35 files).

## Current Requirement And Design Basis

- **Part B (server).** While a run's own stop is ending its runtime, a read must take nothing from it: viewers stay connected and get the last events (REQ-001). It is still not given out as active, and no new runtime starts before the old one ended (REQ-002). `AgentRunActivationRegistry` reads `AgentRun.isTerminating()`; nothing else calls it.
- **Part C (web).** The model menu's runtime list scrolls; the side menu is one element beside the menu (REQ-003). The named probes pass when the product is right and fail on a broken behaviour, an unexpected browser error or an unknown request (REQ-004 to REQ-008).
- **Part D.** The phone probe closes the phones before the relay (REQ-004, REQ-005; AC-008).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 to UC-005.
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases): a team run stopped while a member's step runs (API-04); the same stop on each of the six runtimes (API-03), because only scripted Antigravity has run it.
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): None
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): none recorded.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed | P-1; BSV fails at the base | Prove on real programs that the view gets the end events while the run is read |
| UC-002 | Passing through | Registry retires as before when no stop is under way | Unit evidence, plus a real program killed (API-06) |
| UC-003 | Passing through | `getRetiredRun` answers a run being stopped; a send joins the finish | Prove with a real send right after Stop: one runtime at a time, message delivered |
| UC-004 | Changed | P-2; U03 | Probe, component tests, own planted faults |
| UC-005 | Changed | Task | Probe runs, both sides of each changed assertion |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Registry's answers during a stop | Unit tests of registry, run, manager | Each backend's own order of ending and last events | Real programs, scripted model |
| API / transport / contract | Yes | Frames a viewer gets during a stop; resume config `isActive` | BSV (scripted Antigravity) | Other five runtimes; team view | Server with real programs |
| Frontend component / state | Yes | `ChatModelMenu.vue` | Component specs | Real layout and pointer | Probe |
| Browser integration / user journey | Yes | Model menu; run view's end state | Composer menus probe | The web's own reads during a real Stop | Browser journey |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | Same web code | Probes | — | Probe |
| Desktop shell / Electron-specific integration | No | Electron untouched | — | — | — |
| Process / lifecycle | Yes | Stop, release, restart of a runtime | Unit tests | A second runtime beside the old one | Process sampling |
| Persisted-data transition | No | `Not Affected` | — | — | — |
| Worker / queue / distributed coordination | Yes | The run's dispatch queue carries the last events | Unit tests | Ordering with real event sources | API-03 |
| External integration | Yes | Six runtime programs | — | All of the above | claude 2.1.358, codex-cli 0.180.0, grok 2.0.25, dsh 0.3.0-rc.5, agy 1.6.4, native |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-784-test-fixes`
- Project type and runtime stack: pnpm monorepo; Node/TypeScript server (Fastify, GraphQL, WebSocket, Prisma); Nuxt web; Electron. Node 22.
- Project testing guideline path(s): `TESTING.md`, `TEST-CATALOG.md` (root; none closer to the changed code)
- Conflicting, missing, or unclear project instructions: none met
- Changed build-input paths: None (no path of the diff matches the Fresh-Start Build list)
- Required environment variables or secrets available: N/A (no real provider is called; keys are synthetic)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` "Environments, credentials and data" | Environment safety | `env -i`, temporary `HOME`; never the user's server or data; one heavy run at a time |
| `TESTING.md` "Test layers", "Choosing the path" | Commands | `pnpm test:e2e`; one file with `vitest run`; expand only for a stated reason |
| `TESTING.md` "Browser probes", "Evidence and cleanup" | Probes, evidence | Fresh `--output-dir`; no token or key in evidence; `scripts/check_secrets.sh` |
| `AGENTS.md` | Keys | Never read keys from `.env` or the environment |
| `tests/helpers/outside-request-guard.ts` | Scripted gates | Which `RUN_*` gates use no real provider |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server E2E | `autobyteus-server-ts` | `pnpm exec vitest run tests/e2e` under `env -i` with scripted gates | One file at a time | vitest summary | Own temp folders |
| Runtime programs | temp `HOME` per probe run | Wrappers point each program at the loopback model | `agy` under a `sandbox-exec` loopback-only profile | first reply to a scripted turn | Children end with the run; checked in `ps` |
| Clean clone (probes) | a new scratch folder | `git clone --no-local`; `pnpm install --frozen-lockfile`; server `prebuild`, `build`; `nuxt prepare` | Probes pick free ports | probe's own | Delete the clone |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Model behind the programs | `tests/e2e/helpers/scripted-team-model.ts`, copied and given a long-step action | Loopback only; synthetic keys | Temporary copy removed; source kept in evidence |
| Server and data root | `startStudioE2eRuntimeServer`, temp data dir, fixture keyrings | Never `~/.autobyteus` | Deleted after the run |

## Independent Group Pick

Written 2026-12-26 before opening the implementation handoff, its Test Impact Plan and the code review report, from the requirements (SR-003), the design (SR-003), `TEST-CATALOG.md`, `git diff 0398aec419..HEAD` and a search of the tests for the changed names. I had read the code reviewer's message, which summarizes what changed and what is untested.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `agent-runs` | The registry, `AgentRun`, its termination and the manager change | 4 (stop) |
| `streaming` | REQ-001 is about what a run's viewers receive during a stop | 4 |
| `run-history` | Reading a run (resume config, status projection) is the trigger of P-1 | 4 |
| `teams`, `orgs`, `collaboration` | Their members are agent runs stopped through the same owner; `ConfiguredAgentExecutionHandle.isStale` asks the manager | 4 |
| `app-runtime` | Application run status and host sessions read runs | 4 |
| `phone` | The phone shows a run's status and end; the phone probe's teardown changes | 4 |
| `conversation-view` | A step's end and the offline status are shown there; three probes change | 4 |
| `background-tasks` | The lost events are a background step's end | — |
| `projects` | BSV is there (Task DONE stops runs); one probe changes | — |
| `server-lifecycle` | A node shutdown must still list a run that is being stopped | — |
| `antigravity-runtime`, `autobyteus-runtime`, `claude-runtime`, `codex-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | REQ-001 holds for every runtime, and each backend ends its runtime and sends its last events its own way | — |
| `run-settings` | `ChatModelMenu` and its specs | — |
| `composer` | The composer menus and mention probes | — |
| `app-pages`, `extensions`, `user-files`, `workspaces` | Their probes change | 7 (probe fixtures) |
| `others` | Every ticket | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `agent-runs`, `streaming`, `run-history`, `teams`, `orgs`, `collaboration`, `app-runtime`, `phone`, `conversation-view`, `projects` | Both | Server unit reused (IMP-04, IMP-12); their stop-related server E2E files in API-02 |
| `run-settings`, `composer`, `user-files`, `workspaces`, `codex-runtime`, `app-pages`, `extensions`, `others` | Both | Component tests and probes reused (IMP-06, IMP-14); own checks API-08 to API-11 |
| `background-tasks`, `server-lifecycle`, `antigravity-runtime`, `autobyteus-runtime`, `claude-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | API/E2E only | Implementation left them out as not involved. A stop on any runtime passes the changed registry, so their stop-related scripted E2E files (API-02) and their unit and integration files that import a changed module (API-12) run |
| `llm-providers`, `runtime-switch`, `app-config` | Implementation only | Right to add: specs of theirs mount the model menu. The side menu's selector is used only by files IMP-06 and IMP-08 ran; reused |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Criteria | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `server/tests/unit/agent-execution/{agent-runs/agent-run,agent-runs/agent-run-manager,runtime/agent-run-activation-registry}.test.ts` | Read, claim, listing, release during a stop; a send joins the stop | AC-002 | Still Valid (added by implementation) | Read against REQ-002 | Reuse IMP-01, IMP-12 |
| `server/tests/e2e/projects/projects/background-step-stop-own-view.e2e.test.ts` | A viewer is told the step ended while the run is read | AC-001 | Still Valid | Unchanged; fails without the guard line (IMP-02) | Run at HEAD (API-01) |
| Other server E2E files that stop runs | A stop ends a run as before | REQ-002 | Still Valid | No assertion depends on a read retiring a run mid-stop | API-02 |
| `web/components/chat/__tests__/run-settings/ChatModelMenu.spec.ts` and the menu's other specs | Menu structure, side menu placement, pointer way, scroll closes | AC-003 | Still Valid (updated by implementation) | IMP-06, three mutants | Reuse |
| The probes of the design's table | As their "Changed Assertions" rows | AC-003 to AC-008 | Still Valid | IMP-08, IMP-10, IMP-13 to IMP-15 | Reuse, with own checks |

No test of the changed behaviour is stale: nothing is removed or renamed.

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001; AC-001, AC-002 | `UC-*, as written` | Server: stop with a view open | Existing Test + Reused | BSV five times at HEAD; registry and run unit tests reused (IMP-01, IMP-12); "fails at the base" reused (IMP-02) | BSV is cheap and the five passes predate the second base merge |
| API-02 | UC-001 to UC-003; REQ-002 | `No user sequence` | Server E2E of the picked groups | Existing Test | `vitest run <files>`, `env -i`, scripted gates: the picked files that stop a run | Changed during the run: planned as the whole suite, which the team rule does not allow with a catalog (the picked groups bound the run). A stop with a concurrent read is the only way into the changed branch |
| API-12 | REQ-002 | `No user sequence` | Server unit and integration of the groups only I picked | Existing Test | `vitest run <files>`: of those groups' 188 files, the 15 that import a changed module | Narrowed during the run from all 188: a file that imports no changed module is not reached by this change |
| API-03 | UC-001; REQ-001 | `Passed` | Server, real runtime programs, standalone run | Temporary Probe | Six runtimes: a long step running, view open, Stop; no reads / reads with the fix / reads with the base behaviour | Temporary: needs six installed programs and an AGY sandbox; BSV is the durable case |
| API-04 | UC-001; REQ-001 | `Passed` | Team run, team view | Temporary Probe | As API-03, a member's step running, stop the team | As API-03 |
| API-05 | UC-003; REQ-002 | `Passed` | Server: send during a stop | Temporary Probe | Six runtimes: Stop, then a message at once, and a message once the runtime has ended; sample the programs' processes | As API-03 |
| API-06 | UC-002; REQ-002 | `UC-*, as written` | A program that dies by itself | Temporary Probe | Kill the run's program; read; send | Behaviour unchanged; real process death |
| API-07 | UC-001; REQ-001 | `UC-*, as written` | Web run view | Journey | Real server and web, Stop from the page while a step runs | The web's own reads, not the probe's |
| API-08 | UC-004; AC-003, AC-004 | `UC-*, as written` | Model menu in Chrome, clean clone at HEAD | Existing Test + Temporary Probe | Composer menus probe U01 to U05, twice; then, in the clone only, a straight pointer move from a lower available row into its side menu (scripted Grok CLI on `PATH` for a second available runtime) | U03 enters the side menu sideways and crosses no row; the component spec proves the rule with events that have no position. Temporary: the clean environment gives the probe too few available runtimes |
| API-09 | UC-004, UC-005; AC-003, AC-005 | `No user sequence` | Probes' failing side | Temporary Probe | In the clone: own planted faults (pointer's way, side menu 20 px off, unknown socket, unknown operation at the probe's own server, console error in probes without the shell helper) | Faults IMP-08 and IMP-15 did not plant |
| API-10 | UC-005; AC-004, AC-006, AC-007, AC-008 | `No user sequence` | Probe runs | Reused | IMP-14 (AC-004, AC-006, AC-007), IMP-13 (AC-007), IMP-10 (AC-008) | Source unchanged since 04824805e2; no phone or fixture commit since 31ddb8e398; logs give each run's line |
| API-11 | — | `No user sequence` | Repository gates | Existing Test + Reused | Hygiene, licensing, catalog, secrets on my commit; typechecks reused (IMP-16) | Source unchanged since IMP-16 |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-03 | A user asks an agent for a long command, watches the run, presses Stop; the app reads the run while it stops | The user, to end a run; the app reads on a state change, the run list polls, a second window reads | None: the stop itself causes the read | The model is scripted. Reads come every few ms, so one surely falls in the window that a single real read hits by chance. The base variant replaces `isTerminating` to show what the fix prevents | Passed | — |
| API-04 | The same with a team: a member's long command, the team's view open, Stop on the team | The user | None | As API-03 | Passed | — |
| API-05 | A user presses Stop, then sends a message while the run is still stopping | The user changes their mind, or a second window or an agent sends | One: the message arrives during the stop (measured length in the result) | The model is scripted. The second timing waits for a read to say not active, then sends at once | Passed | — |

## Durable Coverage To Add

None: BSV and the unit tests hold the behaviour in the repository.

## Durable Coverage To Update

None planned.

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Startup order and commands: scripted model, program wrappers, server (`startStudioE2eRuntimeServer`), then the runs
- Environment choices that materially affect the run: `env -i`, temporary `HOME`, Node 22, synthetic keys, `agy` sandboxed to loopback
- Health / readiness checks: the first scripted reply of each runtime
- Seed data / fixtures: one agent and one team definition per runtime
- Test identities: none
- Requirement-linked journeys: API-03 to API-07
- Evidence to capture: frames after Stop, read results with times, mutation answers, command acknowledgements, process samples, model requests (tool names, not headers)
- Owned processes and temporary state to clean up: probe folder under `autobyteus-server-ts/tests/e2e/`, temp folders, clone, any child left

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Composer menus U06 (a message still reaches a model) | Needs a Claude sign-in for tests; the user's is never used | Low: the menu change does not touch sending; AC-004 lets it be reported apart | No | None |
| A real provider behind the programs | No real provider is needed: the change is in the server's run registry, after the model | Low | No | None |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| Four probes do not fail on a `console.error`: `fresh-run-auto-approval`, composer menus, extensions, and `diagram-zoom-viewer`. My first static check counted diagram zoom as failing on it: it records console errors, but only a page error fails it; the API-09 plant showed it. Judged: not a gap of this ticket. REQ-005 says a probe *still* fails, and these four never did | Follow-up: FU-005, FU-006, FU-010 | `IMP-15-planted-faults.log`, `API-09-planted-faults.log` | Solution Designer sends them |
| AC-003's "keeps the runtime it opened" holds for a move that reaches the side menu within the 90 ms hover wait, not for a slower one. The base component behaves the same on the same moves, and the criterion's note says the pointer's way "works today" and is to stay so | Not a reroute: preserved behaviour. Follow-up FU-008 | `API-08-composer-menus.log` | Solution Designer sends it |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: —
- Notes: the pick above was written before the handoff's plan was read.
