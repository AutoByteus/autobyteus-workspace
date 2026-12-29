# API/E2E Coverage Investigation

`T/` is this ticket's folder, `W/` is `autobyteus-web/`, `S/` is `autobyteus-server-ts/`.

## Investigation Meta

- Requirements Doc: `T/requirements-doc.md` (Approved, SR-001; SR-002 and SR-003 wording and DEC-005)
- Investigation Notes: `T/investigation-notes.md`
- Solution Revision Record: `T/solution-revision-record.md`
- Design Spec: `T/design-spec.md` (SR-003)
- Supplemental Task Artifacts: `T/solution-handoff.md`, `T/follow-ups.md`
- Design Review Report: `T/design-review-report.md`
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Implementation Handoff: `T/implementation-handoff.md`
- Implementation Revision Record: `T/implementation-revision-record.md`
- Code Review Report: `T/code-review-report.md`
- Code Review Revision Record: `T/code-review-revision-record.md` (CRR-003)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `T/api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002` (on completion)
- Current Investigation Round: 2
- Evidence decisions: DEC-006 (round 1: real Antigravity on a local model behind the fence)
- Trigger: `/code_reviewer`, source review of `IR-002` passed (CRR-003), HEAD `7ffed03cd9` (source and tests as
  `74e331956e`)
- Prior Investigation Reviewed: round 1 (`API-REV-001`, `Fail`, 81%: E2E-02); its sections are kept below and
  extended
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

A change of account on a runtime (Switch, a sign-in that now belongs to somebody else, Remove of an account still in
use) stops every agent of that runtime on another account. After this ticket AutoByteus continues, without a message
from anybody, those that were working (in a turn, starting, or waiting for a background task) and those whose last
turn had failed at the usage limit of the account that was left. Each is told once by an account change notice. An
idle agent is not started; a closed Task or an archived run is not started; an application's run is left to its
application. The switch still answers as soon as the stops ended. Desktop and phone texts say so, English and
Chinese. Server: `RuntimeAccountRestart`, `LimitStoppedRuns`, `RunWaker` and `RootWakeRule` (moved out of
`RestartResumer`), the notice, the hand-over reader's "delivered" rule; the GraphQL field `workingAgentsStopped`
is removed.

Round 2 (SR-005, SR-006, `IR-002`): usage-limit runs are looked for in the run history (Agent and Team rows neither
stopped nor archived, and the units of present Orgs), not among the loaded runs; an Org is opened before its agent is
continued; a person's Stop of a Team, a Team member or an Org writes `stopped_turn_failure.json` in the agent's memory
folder, and that failed turn is not continued, also when the Team or Org is used again (REQ-005, AC-006 extended).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-009.
- Real-use scenarios added from investigating the implemented behavior: E2E-02 (AutoByteus is closed or updated between
  the usage limit and the Switch), E2E-03 (the next account is at its limit too and the user switches again), E2E-04
  (the continued run cannot start), E2E-05 (the delegator is idle; a delegated run was given up).
- Scenarios that fit no listed use case: none.
- Scenarios the designer rejected (not tested): switch there and back within seconds; quit AutoByteus in the seconds
  between stop and notice; a message in the moments between the stop and the wake after the same person signed in
  again (DEC-005); continuing runs that failed for another reason.
- Added in round 2: E2E-07 (a stopped agent is used again, runs into the limit again, and the user switches), E2E-08
  (a delegated Team that went quiet and was unloaded), UI-02 (the Stop as the pages offer it).

## Independent Group Pick

Written before I opened the implementation handoff or the code review report, from the requirements, the design, the
changed files (`git diff --stat e1f0d68ee4 HEAD`), a search for removed and renamed names, and `TEST-CATALOG.md`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `runtime-management` | The switch: status service, account actions, GraphQL answer without `workingAgentsStopped`, desktop note | rule 3, rule 5 |
| `restart-resume` | The wake moved into `RunWaker`/`RootWakeRule`; three new owners | — |
| `agent-runs` | Conversation account comparison, notice sender, failed-turn records, the removed stopper | rule 3, rule 4 |
| `memory` | Hand-over reader's "delivered" rule; the recorder records the new sender | — |
| `runtime-switch` | Hand-over notice builder (new last line) and service | — |
| `collaboration` | `DelegationIndex.openLocalRuns`; delegated runs continued, delegators told | rule 4 |
| `teams` | Members stopped and continued | rule 4 |
| `orgs` | Org units stopped and continued; their history is the Org's | rule 4 |
| `streaming` | Stop, then a turn that starts by itself, on a page that is open | rule 4 |
| `run-history` | `RootWakeRule` reads history state; reload shows the notice | rule 4 |
| `conversation-view` | Label of the notice row | — |
| `phone` | Switch question and note texts | rule 3, rule 4 |
| `background-tasks` | An idle run is asked about background tasks before its stop | rule 4 |
| `llm-providers` | Model Routing claims the same failed turn; the new sender counts as a continue | — |
| `web-shell` | New localized strings in two languages | — |
| `app-runtime` | Server composition changed; applications' runs must not be continued | rule 4, rule 9 |
| `server-lifecycle` | `build-studio-server.ts` composes the new owner; `unit/compositions` builds it | rule 1, rule 9 |
| `migrations` | Named by rule 9 (composition changed); no migration added | rule 9 |
| `projects` | A closed Task blocks the wake; named by rule 9 | rule 9 |
| `remote-collaboration` | Startup e2e, named by rule 9 | rule 9 |
| `others` | Always | — |

Not picked: the `*-runtime` groups (no adapter code changed; the one shared edit, `conversation-account.ts`, keeps
`mayReopen`'s expression and is tested in `agent-runs`; the real programs are driven directly by the journeys below).
The other groups' features are not touched and no rule names them.

Union, after reading the Test Impact Plan. The two picks differ in one group only.

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `restart-resume`, `runtime-management`, `runtime-switch`, `agent-runs`, `memory`, `collaboration`, `background-tasks`, `conversation-view`, `streaming`, `run-history`, `teams`, `orgs`, `app-runtime`, `phone`, `web-shell`, `server-lifecycle`, `migrations`, `projects`, `remote-collaboration`, `others` | Both | Reuse the recorded unit, integration and web runs (REP-01); run the server e2e files of these groups that were not run (REP-03) |
| `llm-providers` | API/E2E only | Run its server unit, integration and e2e files (REP-02, REP-03). The implementation lists it as unaffected; Model Routing reads the same failed turn and the new sender counts as a continue, so its tests are cheap proof that nothing changed |

### Round 2 pick

Made from the round 2 source diff (`git diff 90d905fedb HEAD`), the requirements change and `TEST-CATALOG.md` before I
opened the handoff this round; written into this file afterwards.

| Group | Reason |
| --- | --- |
| `restart-resume` | Finder reads the history; `RunWaker` opens an Org; new `root-history.ts` |
| `runtime-management` | What a Switch continues; the three account e2e suites |
| `teams`, `orgs`, `agent-runs` | A person's Stop now writes a note; `TurnFailureStops` |
| `run-history` | The history rows decide which runs are looked for |
| `collaboration` | Delegated runs are found through the history; `openLocalRuns` removed again |
| `app-runtime` | `application-run-access.ts` and `process-run-supervisor.ts` refactor |
| `projects`, `server-lifecycle`, `remote-collaboration` | Compositions changed (catalog rule) |

`llm-providers` (mine only in round 1) is not touched by this round's diff: its round 1 result is reused. The
handoff's `IR-002` plan keeps the round 1 groups and adds nothing outside this pick.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 Agent working at a Switch | Changed | REQ-001, AC-001 | Prove it continues, on real programs |
| UC-002 Only a background task | Changed | REQ-002, AC-002 | Prove on real programs that report tasks |
| UC-003 Team, Org, delegated | Changed | REQ-003, AC-003 | Built server |
| UC-004 Idle, archived, closed | Refactored (stays off) | AC-004 | Prove no turn starts |
| UC-005 Stopped at the usage limit | Changed | REQ-005, AC-006 | Built server, scripted limit; also after a restart of AutoByteus |
| UC-006 Message before the wake | Passing through, one exception | AC-005, DEC-005 | Component and e2e |
| UC-007 Sign-in now somebody else / same person | Changed | AC-007 | Component and e2e |
| UC-008 Texts | Changed | AC-008 | Web specs and one look at each page, both languages |
| UC-009 Update restart | Refactored | AC-009 | Existing restart suites pass |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `RuntimeAccountRestart`, `LimitStoppedRuns`, `RunWaker`, `RootWakeRule`, hand-over reader | Unit and integration | Loading of runs after a restart; real program timing | Built server |
| API / transport / contract | Yes | `workingAgentsStopped` removed | GraphQL e2e | — | — |
| Frontend component / state | Yes | Switch note and phone texts, notice row label | Web specs | Rendering in Chinese after a real switch | Built web pages |
| Browser integration / user journey | Yes | Switch, then agents continue in an open page | Probes (IMP-26, 27) | Real program; live then reload | Built server and web page |
| Authentication / session / permissions | Yes | Which account a conversation belongs to | Stand-in e2e | A real program's own session on the new account | 498's fenced real-program run |
| Desktop renderer / web-equivalent UI | Yes | Same as browser | Same | Same | Same |
| Desktop shell / Electron-specific integration | No | No file under `W/electron` changed | — | — | — |
| Process / lifecycle | Yes | Stops followed by starts; restart between limit and Switch | Stand-in e2e | Real process exit and start | Real-program run; built server restart |
| Persisted-data transition | No | Design: `Not Affected` | — | — | — |
| Worker / queue / distributed coordination | Yes | At most 3 wake posts at once; delegated before delegator | Unit | — | Built server |
| External integration | Yes | Codex, Claude, Grok, Antigravity programs | Stand-ins | What the real program does with the notice and hand-over | Real programs behind the fence |

## Project Execution Discovery

- Assigned task worktree / workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/switch-continues-agents-959`
- Project type and runtime stack: pnpm monorepo; Node 22; server (Fastify, GraphQL, vitest), web (Nuxt, vitest), Electron shell, mobile web
- Project testing guideline: `TESTING.md` (root), test map `TEST-CATALOG.md`
- Conflicting, missing, or unclear project instructions: none found so far
- Changed build-input paths: `autobyteus-web/generated/graphql.ts` (`*/generated/**`), so the fresh-start build (REP-04) applies
- Required environment variables or secrets available: `N/A` for the planned cases; J-04 (optional) would use the test vault

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `AGENTS.md`, `TESTING.md` | Project rules | `env -i` with a temporary `HOME` for server e2e; serialize builds; built-server suites need `pnpm -C autobyteus-server-ts build`; no keys from `.env`; evidence carries no credential (`scripts/check_secrets.sh`) |
| `tickets/done/runtime-accounts-498/evidence/API-10-*` | The design's evidence path for AC-001 to 003 (E-20) | Real Codex, Claude, Grok programs under `sandbox-exec` (loopback only, the user's sign-ins and keychain unreadable), scripted model on loopback |
| `semantic-global/` | Node-wide rules | One heavy run at a time, `--maxWorkers=2`; never wait for load |

| Component / Dependency | Working Directory | Start / Setup Command | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- |
| Server build | worktree | `pnpm -C autobyteus-server-ts build` | exit 0, `dist/app.js` | — |
| Real-program journeys | `autobyteus-server-ts` | temporary test file under `tests/e2e/runtime/zz959/` (copy kept in `evidence/probes/`), deleted after the run | first turn answered | the test stops its runs and kills the background command it started |
| Built server in tests | `autobyteus-server-ts` | `test-support/live-e2e/test-runtime-bootstrap.mjs` (`startBuiltTestServer`, own data folder, free port) | health check of the helper | the helper's `stop`, `removeOwnedTestRuntime` |
| Real vendor programs | temporary home inside the fence | 498's wrapper (installed: claude 2.1.358, codex-cli 0.180.0, grok 2.0.25) | first turn answered | kill own process group; remove temporary home |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Two accounts of a runtime, synthetic | `agent-runtimes-fake-cli.mjs` signs in and reads; `codex-track-accounts` records which account a turn ran on | No real account is read or switched | Temporary home removed |
| Usage limit | Stand-in states `codex-turn=holdLimit`, `release-limit=complete` | A real limit cannot be produced on demand (AC-006 accepts a scripted one) | — |
| Org, Team, delegation | Public GraphQL and the node's agent tool server, as the existing tests do | Own data folder | Removed with the runtime root |

## Existing Durable Coverage Inventory

Paths under `S/tests/` unless they start with `W/`. I read the e2e diffs and the new unit tests' case list.

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `e2e/runtime/runtime-management/runtime-account-switch-agents` | Working agent continues once with hand-over; idle not woken; Team; Claude; limit-stopped agent and member; delegator and delegated runs; message during the stop | AC-001, 003, 004, 005, 006, 007 | Still Valid | Read in full (diff) | Reuse IMP-18; rerun only if I change it |
| `…/runtime-account-switch-every-runtime` | Each runtime (stand-ins) continues once; AGY background command; Claude interrupted command | AC-001, 002 | Still Valid | Diff read | Reuse IMP-24 |
| `…/runtime-account-switch-org-units` | Working Org agent and Org Team member continue | AC-003 | Needs Update: no case for an Org agent stopped at the limit | Read in full | Add E2E-01 |
| `…/runtime-account-switch-restart-built-server` | Restart between a Switch and the next message | AC-005 | Needs Update: no case for a restart between a usage limit and the Switch | Read in full | Add E2E-02 |
| `…/runtime-accounts-graphql`, `application-account-switch` | The answer's shape; application runs not continued | AC-008 | Still Valid | IMP-24, IMP-18 | Reuse |
| `unit/restart-resume/{runtime-account-restart,limit-stopped-runs,run-waker,account-change-notice,restart-resumer,running-run-restorer}` | Stops, who was working, finder, waker, notice text, restart | AC-001 to 006, 009; QR-001, 002 | Still Valid | Case names read | Reuse IMP-22 |
| `W/…/{SystemTaskNotificationSegment,MobileAccounts,AgentRuntimesManager}.spec.ts` | Label and texts, both languages | AC-008 | Still Valid | Diff read | Reuse IMP-28 |
| Probes `W/tests/e2e/phone/mobile-accounts-902-cases.mjs`, `W/tests/e2e/runtime-management/account-failure-cases.mjs` | Phone and desktop texts, notice row, limit card, second limit card | AC-006, 008 | Still Valid | IMP-13, 14, 26, 27 | Reuse |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REP-01 | UC-001 to 009; AC-001 to 009; QR-001 | No user sequence | unit, integration, web specs, typecheck, guards, probes | Reused | IMP-10 to 12, 16, 17, 19 to 24, 26 to 28 | Only two probe files changed after `66dd2bcc32`, and IMP-27/28 ran after that |
| REP-02 | UC-005 | No user sequence | `llm-providers` server unit and integration | Existing Test | `vitest run` of the group's server files | Group only I picked |
| REP-03 | AC-009 and regressions | No user sequence | server e2e files of the picked groups not in IMP-18 or IMP-24, with every gate whose model is scripted (usage limit, platform notice, background task, shutdown, routing) | Existing Test | built server, `env -i`, temporary `HOME` | The implementation left these to API/E2E |
| REP-05 | AC-002, AC-006 regressions | No user sequence | `background-task-status-count` with the scripted Antigravity case it asks for | Existing Test | its own run, because its setting would change other suites | Background tasks are what make an idle run count as working |
| REP-04 | Release build | No user sequence | fresh clone, frozen install, the release jobs' build commands | Temporary Probe | per `TESTING.md` Fresh-start build | A build proof, not a test |
| E2E-01 | UC-005, UC-003; AC-006 | UC-005, as written | real HTTP node, stand-ins | Durable | Org agent and Org Team agent fail at the limit, one more is stopped by the person; Switch; each of the first two continues once | Org agents at the limit are not covered end to end |
| E2E-02 | UC-005; REQ-005, AC-006 | Passed | built server, stand-ins | Durable | A single agent, a Team member, a delegated run and two Org agents fail at the limit; server restarts; Switch; each continues once | REQ-005 names runs "unloaded meanwhile"; no case restarts between the limit and the Switch |
| E2E-03 | UC-005; AC-006 "new account at its limit too" | Passed | real HTTP node, stand-ins | Durable | The continued agent hits the limit again; no second notice; user switches to a third account; continued once more | The no-loop half is proven in the desktop probe only; the next Switch is not covered |
| E2E-04 | UC-001; AC-001 "if its start fails" | Passed | real HTTP node, stand-ins | Durable | A working agent; the program cannot start a conversation after the Switch; the run shows the failure, no second try; the next message starts it | The error half of AC-001 is proven with fakes only |
| E2E-05 | UC-003, UC-004; AC-003 (d), AC-004 | Passed | real HTTP node, stand-ins | Durable | Delegator idle, one delegated run working, one given up (its Task cancelled) after it hit the limit; Switch; only the working one is continued | Idle delegator and closed Task are proven with fakes only |
| J-01 | UC-001, 002; AC-001, 002; QR-001, 002 | UC-001, UC-002, as written | real Codex program behind the fence, real server boundary in the test process | Journey | One agent mid-turn, one idle with a background command, one idle without; Switch; requests to the model, live frames, chat read again | Stand-ins cannot show what a real program does |
| J-02 | UC-001, 002; AC-001, 002 | UC-001, UC-002, as written | real Claude Code program behind the fence | Journey | As J-01 | Same |
| J-03 | UC-001; AC-001 | UC-001, as written | real Grok program behind the fence | Journey | As J-01 without the background agent (Grok reports no background tasks) | Same |
| J-AGY | UC-001, 002; AC-001, 002 (DEC-006) | UC-001, UC-002, as written | real `agy` behind the fence, fake key, local model server | Journey | As J-01 | DEC-006 |
| J-04 | UC-001 | UC-001, as written | real Codex program and a real model through a loopback relay that holds the test-vault key | Journey (optional) | Interrupted job of several steps; read whether the model finishes it | No criterion asks for a model's choice |
| UI-01 | UC-008; AC-008 | UC-008, as written | built desktop page and phone page, `en` and `zh-CN` | Journey | Switch question, note, notice row, with and without working agents | Chinese note after a switch was not looked at |
| P-01 | QR-002 | No user sequence | notices of J-01 to J-03 (asserted inside the journeys) | Temporary Probe | search for the accounts' emails and account folders | A measurement on real-run output |

### Round 2 cases

E2E-01 and E2E-03 to E2E-05 are run again with their suites (the finder and the waker changed). J-01 to J-03, J-AGY
and UI-01 are reused: of the wake path only the branch for a unit of an Org changed (`target.org`), the notice,
hand-over, web and texts did not; those journeys use single agents.

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REP-10 | UC-001 to 009; AC-001 to 009 | No user sequence | server unit, integration, typecheck, build, test catalog | Reused | IMP-33 to 35, 39, 47 to 50 | Since those runs only two test fakes changed (run in IMP-48 to 50), then ticket documents |
| REP-11 | AC-009 and regressions | No user sequence | 35 server e2e files that stop or restart runs and that IMP-37, 43, 46 did not run | Existing Test | built server, `env -i`, temporary `HOME` | The Stop and restart paths changed |
| REP-09 | regressions | No user sequence | module dependency check on the clean commit | Existing Test | `pnpm check:module-cycles --ticket` | `TESTING.md` |
| REP-05, REP-06, REP-08 | regressions | No user sequence | background task count suite (it stops a run), server typecheck and test catalog, source-reading checks | Existing Test | as round 1 | The Stop path and test files changed |
| REP-15, REP-16 | UC-005, UC-008; AC-006, AC-008 | No user sequence | the committed desktop Agent Runtimes probe (whole) and the phone probe's account cases | Existing Test | built server at HEAD | They render a Switch against the server whose finder changed |
| E2E-02 | UC-005; REQ-005, AC-006 | Passed | built server, restart | Durable (extended by implementation) | the restart suite | Round 1 failure; also the reviewer's shutdown with an Org Team member at the limit |
| E2E-06 | UC-005; REQ-005, AC-006 | Passed | real HTTP node | Existing Test (added by implementation) | the two Stop-before-Switch cases of the agents and Org-units suites | A Team member, a Team and an Org stopped by the person |
| E2E-07 | UC-005; REQ-005 "once per failure", AC-006 | Passed | real HTTP node, stand-ins | Durable | A member at the limit is stopped, the person presses Continue on the old account, the limit answers again; another member that hit the limit he has already sent on with Continue; Switch; only the first is continued, once | A note must hold one failed turn only; end to end nothing shows that a once-stopped agent is continued again |
| E2E-08 | UC-005, UC-003; AC-003, AC-006 | Passed | real HTTP node, stand-ins | Durable | An agent delegates to a Team; a member stops at the limit; the Team goes quiet and is unloaded; Switch; it is continued once, its delegator not | Delegated Teams have their own root and idle shutdown; only a delegated single Agent is covered |
| UI-02 | UC-005; REQ-005, AC-006 | Passed | built desktop page, built server, stand-ins | Temporary Probe | Stop a Team member and an Org that show the limit card, with the pages' own Stop controls; use both again; a second Org keeps a Team member at the limit, unstopped; restart; Switch: the second Org's page shows its member working; then Continue on the stopped ones | The reviewer's in-product check; no page journey has pressed these buttons before a Switch |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| E2E-02 | Agents stop at the account's usage limit; the user closes AutoByteus, or it restarts for an update; he opens it, switches the account | A user whose 5-hour or weekly limit is used up: the limit lasts hours, so closing the app or updating it before switching is ordinary; then he switches to go on | None beyond the normal use of each step: 0 | The limit is scripted by the stand-in; the restart is a real stop and start of the built server | Passed | — |
| E2E-03 | Switch because of the limit; the next account is at its limit too; he switches again | A user with several accounts, all heavily used | The second account also at its limit: 1 (the requirement's own error path) | Scripted limit, twice | Passed | — |
| E2E-04 | Switch while an agent works; the program on the new account cannot start | The vendor's service is briefly unavailable right after the switch | The failure falls on the restart: 1; AC-001 names it | The stand-in refuses to start a conversation | Passed | — |
| E2E-05 | A delegated run hits the limit; the delegator or user gives its Task up; another delegated run is working while the delegator waits idle; the user switches | A user running several delegated jobs who drops one | None beyond normal delegation use: 0 | Scripted limit | Passed | — |

Round 2:

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| E2E-02, E2E-06 | As UC-005, with a Stop, an app update or a restart between the limit and the Switch | A user whose limit is used up stops what he does not want to go on, or closes the app, and switches later | None beyond normal use of each step: 0 | Scripted limit; real stop and start of the built server | Passed | — |
| E2E-07 | Limit; the user stops the member; later tries Continue, hoping the limit has reset; the limit answers again; he switches account | A user who cannot tell when the limit resets, or tries once before switching | None: 0 | Scripted limit, twice | Passed | — |
| E2E-08 | An agent delegates to a Team; a member hits the limit; the Team sits idle past the grace and is unloaded; the user switches | Any delegated Team left for more than the idle grace while the limit lasts, which it does for hours | None: 0 | Scripted limit; the idle grace set to its minimum | Passed | — |
| UI-02 | As E2E-06 through the pages | The same user, on the desktop page | None: 0 | Scripted limit | Passed | — |

REP-16 result: all 15 phone cases pass, but the probe's verdict is `Fail` through its own teardown order; the base
commit fails the same way and a temporary swap passes. Out of scope: FU-008.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| E2E-01 | `S/tests/e2e/runtime/runtime-management/runtime-account-switch-org-units.e2e.test.ts` | Org agents' history is their Org's; the first end-to-end run found a defect only there |
| E2E-02 | `S/tests/e2e/runtime/runtime-management/runtime-account-switch-restart-built-server.e2e.test.ts` | The only boundary that shows which runs are loaded after a restart |
| E2E-03, 04, 05 | `S/tests/e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts` | Each keeps one acceptance clause proven on the real node |
| E2E-07, E2E-08 (round 2) | the same file | The note's limit to one turn and the delegated Team's own root are only proven with fakes |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None. The replaced `runtime-account-run-stopper.test.ts` was removed by the implementation and its cases are in `runtime-account-restart.test.ts`.

## Desktop Application Validation Plan

- Desktop framework / shell: Electron. No shell file changed.
- Instructions used: `TESTING.md`
- Web-equivalent behavior: all of it (server, renderer page, phone page)
- Shell-specific or lifecycle behavior: none changed
- Chosen approach: real programs against the server's real HTTP and WebSocket boundary; the built server with the built web page and phone page in a headless browser for the texts and the notice row
- Server/frontend setup: the existing test node helper and browser probes
- The running application is not touched: own data folder, own ports, temporary home

## Live Environment And Fixture Plan

- Order: build the server; only the vendor program runs inside the fence (`sandbox-exec`, loopback only, the user's
  sign-ins unreadable), the server runs outside it with a temporary home; two synthetic accounts are signed in through
  the stand-in; the real program answers from a scripted model on loopback.
- Fence checks before each run: an outside address is refused (EPERM); the user's sign-in files cannot be opened.
- Evidence: the scripted model's requests, live frames, the chat read again, process checks, and for the texts page
  screenshots.
- Cleanup: own processes and temporary home only.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A model's own choice after the notice (finishing the interrupted job) | The journeys script the model; no criterion asks for it (J-04 optional) | The model reads the notice and hand-over but does not finish the job | No | — |
| Real accounts and a real usage limit | The user's accounts are not switched without him; a limit cannot be produced on demand | Vendor-side behavior on a real second account | Yes | Listed for delivery |
| Packaged desktop, Android, iOS apps | No shell or native file changed | None material | No | — |
| Team or Org member's live notice label | Known follow-up FU-002 | Label only | No | Already recorded |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| Confirmed by E2E-02: after a restart of AutoByteus, a Switch does not continue an Org's agents that had stopped at the old account's usage limit. Orgs and their units are never recorded or brought back, and `LimitStoppedRuns` reads only loaded roots and open delegated runs | `Design Impact` (REQ-005, AC-006; DS-003 names those two sources only) | `evidence/API-E2E-02-limit-then-restart-then-switch.log`; `limit-stopped-runs.ts:49-52`, `running-run-record.ts` (`RECORDED_KINDS`), `running-run-recorder.ts` (`liveEntryRoots`) | Solution Designer, after failure-origin review |
| By reading the code only, not run: the same would hold for a Team whose coordinator was not running when AutoByteus closed | Same cause | `running-run-recorder.ts` (`liveEntryRoots`) | Same |
| CR-001: `S/docs/modules/agent_runtimes.md:258` still names `workingAgentsStopped` | Already routed by code review | code-review report | Implementation or delivery |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes` (added)
- Reroute Required Before Validation Execution: `No`
- Notes: the Antigravity evidence decision (DEC-006) arrived during round 1 and J-AGY follows it. Round 2 proceeds
  with the same decision. The row above about CR-001 is closed: `IR-002` corrected the sentence.
