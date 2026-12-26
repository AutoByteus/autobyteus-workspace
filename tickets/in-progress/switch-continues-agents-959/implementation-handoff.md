# Implementation Handoff — autobyteus-959

The Test Impact Plan was written before the first code change; the other sections were completed with the implementation.

## Upstream Artifact Package

All in `tickets/in-progress/switch-continues-agents-959/`.

- Upstream review applicability and handoff-rule result: independent architecture review selected (Medium / High); passed, `ARCH-REV-004` for `SR-006`
- Requirements doc: `requirements-doc.md` (approved by the user, `SR-001`)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md`
- Supplemental task artifacts: `solution-handoff.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: `code-review-report.md`, `code-review-revision-record.md`
  (`CRR-002`: `CR-002`, `CR-001`); `api-e2e-execution-coverage-report.md` (`API-REV-001`, `E2E-02`)

## Current Implementation Summary

After a change of the account a runtime uses, AutoByteus now continues by itself the agents that were working when it
stopped them, and the agents that had stopped at the old account's usage limit. It tells each with one platform notice,
"Account change".

- The wake of stopped runs is its own owner, `RunWaker`, with `RootWakeRule` (step 1; update restarts use it unchanged).
- `RuntimeAccountRestart` replaces the two account stoppers: it stops every outdated run as before, notes which were
  working, finds the limit-stopped runs (`LimitStoppedRuns`), and wakes both after the stops ended.
- The hand-over that a notice carries counts as delivered, and the hand-over says an interrupted step was cut off.
- The switch answers only `notStopped`; the field `workingAgentsStopped` is gone. Texts on desktop and phone say that
  stopped agents continue by themselves.
- (`IR-002`, step 6) The finder takes its runs from the history (`RootHistory`), so it answers the same after a restart,
  and an Org is opened before its unit is woken.
- (`IR-002`, step 7) A person's Stop of a Team run, of one member or of an Org run notes the failed turn it ended
  (`TurnFailureStops`); the finder leaves that turn alone, also when the Team or Org is used again.

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-001` to `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-001` to `ARCH-REV-004`
- Related code-review revision IDs: `CRR-001`, `CRR-002`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-002`, `CR-001`, `AR-007`

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: 42 source files against base `e1f0d68ee4`, all inside existing
  areas; eight new server files, two removed. It starts agents by itself while others are stopped, moves the wake used
  after every update, removes a GraphQL field and (`IR-002`) writes a new file at a person's Stop.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. No escalation trigger of the design fired. One departure from step 7
  is under Important Assumptions, for review.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | A working agent continues by itself on the new account | `RuntimeAccountRestart.restartOutdatedRuns` -> `RunWaker.wake` with `AccountChangeNotices` | Done |
| UC-002 | The same for an agent that waits for a background task | `RuntimeAccountRestart.stopNotingWork` (`inspectBackgroundWork`, 1 s) | Done; real runtimes not run |
| UC-003 | Team and Org members and delegated runs; a delegator learns which continue | `RunWaker` order by `delegatedFrom`; `WakeTarget.org` for a unit of an Org (its history answers; the Org is opened first) | Done |
| UC-004 | An idle agent stays stopped | Not a target of the wake | Preserved |
| UC-005 | Runs stopped at the old account's limit continue, also after a restart; one a person stopped does not | `RootHistory.present` -> `LimitStoppedRuns.find` (`isTurnFailureStopped`), claim through `TurnFailureClaims` -> `RunWaker`; the Stop: `TeamRunService`, `AgentOrgRunService` -> `TurnFailureStops.record` | Done; with a scripted limit |
| UC-006 | A message first: one turn, with the hand-over, no second message | `onlyAsFirstInput`; `runtime-handover-notice-builder.ts` | Done |
| UC-007 | New sign-in or removed account: the same; the same person goes on in the old conversation | `RuntimeAccounts.onOutdated` -> the same owner | Done |
| UC-008 | A closed Task, a stopped or archived run is not started | `RootWakeRule` before and after the restore | Done |
| UC-009 | An update restart is as before | `RestartResumer` -> `RunWaker` | Preserved; existing suites pass. See FU-003 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

All under `autobyteus-server-ts/src/` unless said otherwise.

- `restart-resume/runtime-account-restart.ts`, `limit-stopped-runs.ts`, `account-change-notice.ts`: new.
- `restart-resume/run-waker.ts`, `root-wake-rule.ts`: the wake, moved out of `restart-resumer.ts`.
- `restart-resume/root-history.ts` (`IR-002`, new): a root's stored state and the runs that are present; built in
  `compositions/restart-resume-composition.ts`.
- `agent-execution/turn-failures/turn-failure-stops.ts` (`IR-002`, new): the Stop's note and its only reader; built in
  `process-run-supervisor.ts`, given to `TeamRunService` and `AgentOrgRunService`.
- `agent-execution/runtime/application-run-access.ts` (`IR-002`): `createApplicationRunAccess`, moved out of the
  supervisor so that it stays under 500 lines (`AR-007`).
- `compositions/runtime-account-restart-composition.ts`: new; wired in `build-studio-server.ts`.
- `agent-team-execution/services/team-run-service.ts`, `agent-org-execution/services/agent-org-run-service.ts`
  (`IR-002`): the accepted Stop calls `TurnFailureStops.record`.
- `agent-memory/services/runtime-handover-reader.ts`: a notice row with a `preface` delivers the hand-over.
- `runtime-handover-notices/services/runtime-handover-notice-builder.ts`: the new last line.
- `agent-execution/`: the sender `system.account_change`, `CONTINUE_SENDER_IDS`, `isConversationOnAnotherAccount`.
- Removed: `agent-execution/services/runtime-account-run-stopper.ts`, `compositions/runtime-account-run-stopper.ts`.
- `autobyteus-web/`: `SystemTaskNotificationSegment.vue` (label), `AgentRuntimeAccounts.vue`, texts en and zh-CN,
  the mutation and generated type.
- Documents: `docs/modules/{restart_resume,agent_runtimes,agent_memory,run_history,run_events}.md`, `GLOSSARY.md`,
  `autobyteus-web/docs/{settings,remote_access}.md`.

## Important Assumptions

- **A unit of an Org has no history row of its own**, so the rule "not if its root was stopped or archived" is asked of
  its Org's row (`WakeTarget.org`, set by the account restart; named `historyRoot` in `IR-001`, designed as `org` since
  `SR-005`). An update restart was left as it is (AC-009); it has the same gap (FU-003).
- **One departure from the design (step 7), for review.** The design has `terminateTeamRunAsOwner` note every Team run it
  stopped. It does so only for a Team run that is not a unit of an Org. An Org's container stops its Team units through
  the same method, also at a server shutdown (`stopAllAgentOrgRuns` -> `AgentOrgContainer.stop` -> `stopUnit` ->
  `teamRuns.terminateTeamRun`), which is nobody's Stop; noting there left a member of an Org's Team uncontinued after a
  restart, against REQ-005 and AC-006 (checked: IMP-41). The person's Stop of an Org is noted by
  `AgentOrgRunService.terminate`, for all its units. No client stops a unit Team run alone: an Org Team member's Stop
  button stops the Org run.
- The notice is true for a switch and for a new sign-in by the same person (REQ-002; `ARCH-REV-002`).
- DEC-005: after such a sign-in, a message that comes before the wake is not told of stopped background tasks. Nothing
  is built for it.

## Known Risks

- Not proven with real vendor programs: every check uses stand-in programs and synthetic sign-ins. The usage-limit
  path and delegated runs were not in the prototype either (investigation E-14).
- Many runs woken at once start at most 3 at a time; if the new account is at its limit too, each shows its own card.
- A unit whose Org cannot be read is judged by its own missing row and is not continued; the log says so.
- Every account change now reads the three history lists and each present Org's file, and then one small account file
  for every agent of every present run that is not live; traces are read only where the account differs. Not measured on
  a large history.
- A person's Stop now reads, for each agent of the stopped Team or Org, the end of its traces before it answers.
- A Team or Org stopped before this version has no note, so its failed turn would be continued once it is used again
  (design, "Persisted Data"; the investigation found none open in the user's data).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Behavior Change`
- Reviewed root-cause classification: `Missing Invariant`
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now`
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`, but for the one departure under Important
  Assumptions
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: both refactors are done (`RunWaker`; one late-composed owner instead of `bindStop`).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (both stoppers, the text
  `note.working`, the field `workingAgentsStopped`; in `IR-002` `DelegationIndex.openLocalRuns` and its test, so
  `delegation-index.ts` is as on base)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails (no file taken over `>500` or grown while already over it by this change; files already over it and not grown added to `follow-ups.md`; `>220` assessed/acted on): `Yes`
- Notes: the largest changed files are `build-studio-server.ts` (497 non-empty lines), `process-run-supervisor.ts`
  (494, was 500) and `team-run-service.ts` (427). The next change to either of the first two should split it.

## Persisted Data Transition Check (When Applicable)

- Approved decision (`Not Affected`/`Directly Usable — No Migration`/`Discard or Rebuild`/`Migration Required`): `Not Affected`
  (no stored shape changes; `SR-006` adds one new file in an agent's memory folder, `stopped_turn_failure.json`)
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: `N/A`
- Migration implementation and focused checks, only when `Migration Required`: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- No dependency or lockfile change.
- The integration suites and `agent-runtimes-running-agents` need `pnpm test:integration:prepare` once. In `IR-002`
  the `dist/` folders it added (Brief Studio, application devkit, frontend SDK) were deleted at the end; the two
  untracked SDK `dist/` folders that were in the worktree before stay, uncommitted.
- The built-server suites need `pnpm -C autobyteus-server-ts build`.
- Server suites ran under `env -i` with a temporary `HOME`.

## Test Impact Plan

Written on `4086f82284`, before any code change.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `restart-resume` | The wake moves out of `RestartResumer`; the account restart, the limit finder and the notice live here | — |
| `runtime-management` | What a switch does and answers; the Agent Runtimes page; the server e2e of account switches | 3, 5, 7 |
| `runtime-switch` | The hand-over gets one more line; when a hand-over counts as delivered changes | 3 |
| `agent-runs` | Run stop for an account change; turn failures that count as continued; notice senders; a conversation's account | 4 |
| `memory` | The hand-over reader; the recorder of the new notice sender | — |
| `collaboration` | Members and delegated runs are stopped and continued; `DelegationIndex.openLocalRuns()` | 4 |
| `background-tasks` | A run that only waited for a background task now continues (AC-002) | — |
| `conversation-view` | A new notice row with its own label | 4 |
| `streaming` | Run stop and a run that starts again by itself | 4 |
| `run-history` | Run status after a stop and a wake | 4 |
| `teams` | Team members stop and continue | 4 |
| `orgs` | Org members and units stop and continue | 4 |
| `app-runtime` | Application runs are stopped and never woken; the server composition changes | 4, 9 |
| `phone` | The texts at the switch | 3 |
| `web-shell` | Localization catalogs change | — |
| `server-lifecycle` | The server composition changes | 9 |
| `migrations` | The server composition changes | 9 |
| `projects` | The server composition changes; a closed Task stops the wake | 9 |
| `remote-collaboration` | The server composition changes | 9 |
| `others` | Always | — |

Unaffected areas:

- No runtime backend, its availability, its tools or its system prompt changes: `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `agent-tools`, `mcp-and-tool-lists`, `skills`, `llm-providers`, `compaction`, `token-usage`
- No definitions, packages or launch settings change: `agent-definitions`, `agent-packages`, `run-settings`, `app-catalog`, `app-config`, `app-pages`, `app-sdks`, `settings` (the Agent Runtimes page's tests are in `runtime-management`)
- No files, terminals or workspaces change: `context-files`, `user-files`, `file-explorer`, `workspaces`, `file-shares`, `terminal`, `composer`
- No node access, computers, extensions, updates or packaging change: `computers`, `node-access`, `remote-access`, `extensions`, `updates`, `build-release`, `message-gateway`, `desktop-shell`, `ios-app`, `android-app`
- No stored shape and no memory transfer or journal rendering change: `memory-sync`, `work-journal`, `stream-contracts`
- `autobyteus-ts` is not changed: `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`

Search: every name the change removes or renames, and every owner it changes. Tests are under `autobyteus-server-ts/tests/` or `autobyteus-web/`.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `workingAgentsStopped` | `git grep -l -E <name> -- <test trees>` | `e2e/helpers/runtime-accounts-e2e-node.ts`; `e2e/runtime/runtime-management/runtime-account-switch-{agents,every-runtime,org-units,restart-built-server}`, `runtime-accounts-graphql`; `unit/runtime-management/agent-runtimes/runtime-accounts.test.ts`; web `AgentRuntimesManager.spec.ts` |
| `workingStopped`, `stopOutdatedRuns` | same | `helpers/runtime-account-fixtures.ts` (`accountStatusFixture`, used by the status service and resolver tests); `runtime-account-run-stopper.test.ts`; `agent-runtimes-resolver.test.ts`; `runtime-accounts.test.ts` |
| `RuntimeAccountRunStopper`, `composeRuntimeAccountRunStopper`, `bindStop` | same | `runtime-account-run-stopper.test.ts` |
| `RootHistoryState`, `RestartResumer`, `restart-resumer`, `resumeAfterRestart` | same | `unit/restart-resume/{restart-resumer,running-run-restorer,runs-back-after-restart}.test.ts`, `unit/migrations/server-runtime-app-data-migration-gate.test.ts` |
| `composeRestartResume`, `composeAgentRuntimeStatus` | same | `agent-runtimes-resolver.test.ts` |
| `readPendingRuntimeHandover`, `runtime-handover-reader` | same | `unit/agent-memory/runtime-handover-reader.test.ts`, `standalone-session-renewal.test.ts`, `org-units-remote-files-and-renewal.test.ts`, `unit/runtime-handover-notices/runtime-handover-notice-{service,transition}.test.ts`, `host-session-renewal-wiring.test.ts` |
| The hand-over's text (`buildRuntimeHandoverNoticeText`, "did not refuse it") | same | `runtime-handover-notice-{builder,transition}.test.ts`; e2e `lost-session-renewal-built-server`, `runtime-account-switch-{agents,every-runtime}`, `runtime-switch-members-built-server` |
| `conversation-account` | same | `unit/agent-execution/backends/shared/agent-runs/conversation-account.test.ts` |
| `CONTINUE_SENDER_IDS`, `RECORDED_SYSTEM_NOTICE_SENDER_IDS` | same | none by name; behavior tests: `turn-failure-records.test.ts`, `runtime-memory-system-task-notification.test.ts` |
| `DelegationIndex` (a new method only) | same | the delegation tests and their helpers; none stubs the whole class by shape |
| `composeRunEvents`, `runtime-limit-reading` | same | `unit/compositions/runtime-limit-reading.test.ts` (not changed) |
| The changed texts | `git grep -n -E "Agents use \|will stop\.\|a message to continue\|智能体从下一条\|个运行中的智能体"` | web `MobileAccounts.spec.ts`, `AgentRuntimesManager.spec.ts`; probes `tests/e2e/phone/mobile-accounts-902-cases.mjs`, `tests/e2e/runtime-management/account-failure-cases.mjs` |
| `note.working`, `note.switched` | same | none by key |
| `SystemTaskNotificationSegment` | `git grep -l` | `components/conversation/segments/__tests__/SystemTaskNotificationSegment.spec.ts`, `services/eventMonitor/__tests__/agent-runs/recentEventMonitorWindow.spec.ts` (not changed) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/agent-execution/agent-runs/runtime-account-run-stopper.test.ts` | `agent-runs` | `Replace` by `unit/restart-resume/runtime-account-restart.test.ts` | AC-001, 002, 004; QR-001 | Its subject becomes `RuntimeAccountRestart`; the stop cases stay |
| `unit/restart-resume/run-waker.test.ts` | `restart-resume` | `Add` (wake cases moved from `restart-resumer.test.ts`, plus the account change's use) | AC-003, 004, 009 | The wake has its own owner |
| `unit/restart-resume/restart-resumer.test.ts` | `restart-resume` | `Needs Update` | AC-009 | Keeps the record and reminder cases |
| `unit/restart-resume/limit-stopped-runs.test.ts` | `restart-resume` | `Add` | AC-006; application runs left out | New finder |
| `unit/restart-resume/account-change-notice.test.ts` | `restart-resume` | `Add` | AC-001, 002, 003, 007; QR-002 | Text variants, message metadata, claim of a failure |
| `unit/restart-resume/running-run-restorer.test.ts` | `restart-resume` | `Needs Update` (import path) | AC-009 | `RootHistoryState` moves |
| `unit/agent-memory/runtime-handover-reader.test.ts` | `memory` | `Needs Update` | AC-005 | A notice row with a `preface` delivers the hand-over |
| `unit/agent-memory/runtime-memory-system-task-notification.test.ts` | `memory` | `Needs Update` | AC-001 | Records the new sender |
| `unit/agent-execution/turn-failures/turn-failure-records.test.ts` | `agent-runs` | `Needs Update` | AC-006 | The new sender continues a failure |
| `unit/agent-execution/backends/shared/agent-runs/conversation-account.test.ts` | `agent-runs` | `Needs Update` | AC-006, 007 | `isConversationOnAnotherAccount` |
| `unit/agent-collaboration/delegation/delegation-index.test.ts` | `collaboration` | `Needs Update` | AC-006 | `openLocalRuns()` |
| `unit/runtime-handover-notices/runtime-handover-notice-builder.test.ts` | `runtime-switch` | `Needs Update` | AC-005 | The new last line |
| `runtime-handover-notice-{service,transition}.test.ts`, the three renewal tests | `runtime-switch` and others | `Still Valid`, confirmed by running | AC-005 | They read the rule; a `user` row still delivers |
| `runtime-accounts.test.ts`, `agent-runtimes-resolver.test.ts`, `helpers/runtime-account-fixtures.ts` | `runtime-management` | `Needs Update` | AC-008; QR-001 | The answer's shape |
| e2e `runtime-account-switch-agents` | `runtime-management` | `Needs Update` and `Add` cases | AC-001, 004, 005, 007 | A working agent now continues (the design's reproduction) |
| e2e `runtime-account-switch-every-runtime` | `runtime-management` | `Needs Update` | AC-001, 002 | Same |
| e2e `runtime-account-switch-{org-units,restart-built-server}`, `runtime-accounts-graphql`, `helpers/runtime-accounts-e2e-node.ts` | `runtime-management` | `Needs Update` | AC-003, 008 | The field is gone; working runs continue |
| e2e limit case in `runtime-account-switch-agents` (an agent, a Team member, one the person stopped) | `runtime-management` | `Add` | AC-006 | Real HTTP node, scripted limit. An application's run is covered by `limit-stopped-runs.test.ts` |
| e2e delegated case in the same file: delegator and delegated run working; a delegated run at the limit, unloaded | `runtime-management` | `Add` | AC-003, 006 | The real `delegate_task` call; added during implementation |
| e2e `application-account-switch` | `runtime-management` | `Still Valid`, confirmed by running | AC-008; out of scope preserved | Application runs are not continued |
| `run-waker.test.ts`, `runtime-account-restart.test.ts`: a unit of an Org | `restart-resume` | `Add` | AC-003 | Added after IMP-15 showed no Org agent was continued |
| e2e `lost-session-renewal-built-server`, `runtime-switch-members-built-server` | `agent-runs`, `runtime-switch` | `Still Valid`, confirmed by running | AC-005 | They look for a sentence that stays |
| web `AgentRuntimesManager.spec.ts`, `MobileAccounts.spec.ts` | `runtime-management`, `phone` | `Needs Update` | AC-008 | Texts and the answer's shape |
| web `SystemTaskNotificationSegment.spec.ts` | `conversation-view` | `Needs Update` | AC-001 | The label of the new sender |
| probes `mobile-accounts-902-cases.mjs`, `account-failure-cases.mjs` | `phone`, `runtime-management` | `Needs Update` | AC-008 | Old texts |
| All other tests of the picked groups | as picked | `Still Valid` | — | No name, text or shape they assert changes |

### `IR-002` (steps 6 and 7)

Planned from the design before the change. The picked groups stay; `run-history` and `orgs` now also cover the
history reading and the Stop.

| Name Or Owner | Tests Found (`git grep` over `autobyteus-server-ts/tests`) |
| --- | --- |
| `WakeTarget.historyRoot` -> `org` | `unit/restart-resume/{run-waker,runtime-account-restart}.test.ts` |
| `RootHistoryState` (moved), `composeRestartResume` | `unit/restart-resume/{run-waker,restart-resumer,running-run-restorer}.test.ts` |
| `DelegationIndex.openLocalRuns` (removed again), `delegations` of the finder and its composition | `delegation-index.test.ts`, `limit-stopped-runs.test.ts`, `runtime-account-restart.test.ts` |
| `new TeamRunService` (a required `turnFailureStops`) | 11 unit and integration files; the fake is `NO_TURN_FAILURE_STOPS` in `helpers/run-routing-fakes.ts` |
| `terminateTeamRunAsOwner`, `stopTeamRunMember`, `AgentOrgRunService.terminate` | `owner-and-routed-stop.test.ts`, `agent-org-run-service-history-order.test.ts`, `application-execution-scope.test.ts`, the account e2e suites |
| `createApplicationRunRows`, `createApplicationConversationRuns` (wiring moved), `new ProcessRunSupervisor` | none by name; `process-run-supervisor-ownership.test.ts`, the application tests |

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/restart-resume/root-history.test.ts` | `restart-resume` | `Add` | AC-003, 006 | The class: the three states, and the runs that are present |
| `unit/agent-execution/turn-failures/turn-failure-stops.test.ts` | `agent-runs` | `Add` | AC-006 | The note: written for an open failure only, never throws, unreadable is no note |
| `unit/restart-resume/limit-stopped-runs.test.ts` | `restart-resume` | `Needs Update` and `Add` | AC-006 | The finder asks the history; a noted turn is left alone, an earlier note is not |
| `unit/restart-resume/run-waker.test.ts`, `runtime-account-restart.test.ts` | `restart-resume` | `Needs Update` and `Add` | AC-003 | `org`; the Org is opened first; a stopped Org is not opened |
| `owner-and-routed-stop.test.ts`, `agent-org-run-service-history-order.test.ts` | `agent-runs`, `orgs` | `Add` cases | AC-006 | An accepted Stop notes, a refused one and a unit's stop do not |
| e2e `runtime-account-switch-agents` | `runtime-management` | `Add` case | AC-006 | A stopped member, and a Team used again; his message and Continue still start it |
| e2e `runtime-account-switch-org-units` | `runtime-management` | `Add` case | AC-003, 006 | A stopped and reused Org; a stopped Org stays closed |
| e2e `runtime-account-switch-restart-built-server` | `runtime-management` | `Needs Update` (the reproduction of `E2E-02`, extended) | AC-003, 006 | After a restart: every stopped-at-the-limit run continues, none the person stopped; an idle coordinator |

- Selected to run: see Checks Run.

## Checks Run

All on the ticket branch. Excerpts are in `evidence/`, each with its full command and date.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-00 | `pnpm test:integration:prepare` | `4086f82284` | macOS arm64, Node 22, `env -i` | integration prerequisites | — | Pass | `evidence/IMP-00-prepare.log` | `exit 0` |
| IMP-01 | restart unit and integration files, before any change | `4086f82284` | macOS arm64, Node 22, `env -i` | `restart-resume` | AC-009 baseline | Pass | `evidence/IMP-01-restart-baseline.log` | `Tests  86 passed (86)` |
| IMP-02 | built-server restart suites with their gates, before any change | `4086f82284` | macOS arm64, Node 22, `env -i` | update restart | AC-009 baseline | Pass (4 live skipped) | `evidence/IMP-02-restart-built-baseline.log` | `12 passed | 4 skipped` |
| IMP-03, IMP-04 | restart files after the wake moved; then with the moved cases | step 1, `4e1fe10629` | macOS arm64, Node 22, `env -i` | `RunWaker`, `RootWakeRule`, `RestartResumer` | AC-009 | Pass | `evidence/IMP-03-restart-after-move.log`, `evidence/IMP-04-restart-step1.log` | `86 passed`, `90 passed` |
| IMP-05, IMP-06 | `pnpm typecheck`; built-server restart suites | `4e1fe10629` | macOS arm64, Node 22, `env -i` | server | AC-009 | Pass | `evidence/IMP-05-typecheck-step1.log`, `evidence/IMP-06-restart-built-step1.log` | `production errors: 0`, `12 passed | 4 skipped` |
| IMP-07 | vitest: restart-resume, agent-memory, hand-over notices, turn failures | step 2, `b22dcf2db8` | macOS arm64, Node 22, `env -i` | notice, reader rule, hand-over text | AC-005, AC-006 | Pass | `evidence/IMP-07-step2-units.log` | `Tests  406 passed (406)` |
| IMP-08, IMP-09 | `pnpm typecheck`; vitest over the seven changed server areas | step 3, `ccc85b288c` | macOS arm64, Node 22, `env -i` | account restart and its callers | AC-001 to AC-008 | Pass | `evidence/IMP-08-typecheck-step3.log`, `evidence/IMP-09-step3-units.log` | `Tests  1016 passed (1016)` |
| IMP-10, IMP-11, IMP-12 | web specs of the changed areas; web `pnpm typecheck`; generated GraphQL is current | step 4, `c31b808e22` | macOS arm64, Node 22, `env -i` | web | AC-008 | Pass | `evidence/IMP-10-web-step4-specs.log`, `evidence/IMP-11-web-typecheck.log`, `evidence/IMP-12-generated-graphql-current.log` | `Tests  649 passed (649)`; test errors at baseline |
| IMP-13 | phone probe, `MSP-902-1` to `15` | `c31b808e22` + probe edits | macOS arm64, Node 22, `env -i` | phone texts, notice row, limit run | AC-008 | Fail (1 of 15: the probe's own assertion) | `evidence/IMP-13-phone-account-cases.log` | `MSP-902-4 Fail`, the other 14 `Pass` |
| IMP-14 | phone probe, `MSP-902-4` again after the assertion was corrected | `c31b808e22` + probe edits | macOS arm64, Node 22, `env -i` | the same | AC-008 | Pass | `evidence/IMP-14-phone-account-cases.log` | `MSP-902-4 Pass` |
| IMP-15 | vitest: five server account e2e suites | `c31b808e22` + tests | macOS arm64, Node 22, `env -i` | account change on a real HTTP node, stand-in programs | AC-001 to AC-008 | Fail (6 of 36) | `evidence/IMP-15-e2e-accounts.log` | four Org cases: `its root is no longer in history` (a defect, fixed in `ceb7208570`); two test mistakes, fixed |
| IMP-16, IMP-17 | `pnpm typecheck`; `pnpm run build:full` | the tree of `ceb7208570` | macOS arm64, Node 22, `env -i` | server | — | Pass | `evidence/IMP-16-typecheck-org-fix.log`, `evidence/IMP-17-build-server.log` | `production errors: 0`, `exit 0` |
| IMP-18 | vitest: agents, Org units, restart built-server and application account e2e suites | the tree of `9fe458e199` | macOS arm64, Node 22, `env -i` | the same, with the fix; delegated runs; Org units | AC-001 to AC-008 | Pass | `evidence/IMP-18-e2e-accounts-after-fix.log` | `Tests  39 passed (39)` |
| IMP-19 | `pnpm check:module-cycles --ticket` | `66dd2bcc32` | macOS arm64, Node 22, `env -i` | folder dependencies | — | Pass (3 findings, below) | `evidence/IMP-19-module-cycles.log` | `result: no new reciprocal folder pair` |
| IMP-20, IMP-21 | web boundary and localization guards; `pnpm check:test-catalog` | `66dd2bcc32` | macOS arm64, Node 22, `env -i` | web texts; the catalog | — | Pass | `evidence/IMP-20-web-guards.log`, `evidence/IMP-21-test-catalog.log` | `exit 0`, `OK` |
| IMP-22 | vitest: every server unit file of the picked groups (795) | `66dd2bcc32` | macOS arm64, Node 22, `env -i` | server | AC-001 to AC-009 | Pass (1 skipped) | `evidence/IMP-22-server-unit-picked.log` | `795 passed (795)`, `6502 passed | 1 skipped` |
| IMP-23 | vitest: every server integration file of the picked groups | `66dd2bcc32` | macOS arm64, Node 22, `env -i` | server | AC-001 to AC-009 | Pass | `evidence/IMP-23-server-integration-picked.log` | `58 passed | 6 skipped`, `257 passed | 16 skipped` |
| IMP-24 | vitest: the other account and runtime e2e suites and the two built-server restart suites, gates on | `66dd2bcc32` | macOS arm64, Node 22, `env -i`, built server, stand-in programs | `runtime-management`, update restart | AC-001, 002, 008, 009 | Pass (4 live skipped) | `evidence/IMP-24-e2e-runtime-management-and-restart.log` | `8 passed (8)`, `52 passed | 4 skipped` |
| IMP-25 | desktop probe `test:e2e:agent-runtimes-settings` | `66dd2bcc32` | macOS arm64, Node 22, `env -i`, built server, stand-in programs | Agent Runtimes page, failure card | AC-006, AC-008 | Fail (1 case: the probe's own missing release) | `evidence/IMP-25-desktop-agent-runtimes-probe.log` | `Fail ARP-card` |
| IMP-26 | the same, after the probe was corrected | `c073a56041` | the same | the same | AC-006, AC-008 | Pass | `evidence/IMP-26-desktop-agent-runtimes-probe.log` | `Pass ARP-card`, `exit 0` |
| IMP-27 | phone probe, `MSP-902-2` and `MSP-902-5` on the final build | `fa91cfd0f1` | macOS arm64, Node 22, `env -i`, built server, stand-in programs | phone texts, notice row, failure card | AC-006, AC-008 | Pass | `evidence/IMP-27-phone-account-cases.log` | `MSP-902-2 Pass`, `MSP-902-5 Pass` |
| IMP-28 | vitest: every web spec of the picked groups (517) | `fa91cfd0f1` | macOS arm64, Node 22, `env -i` | web | AC-008 | Pass (2 files skipped) | `evidence/IMP-28-web-unit-picked.log` | `515 passed | 2 skipped (517)`, `4442 passed | 8 skipped` |
| IMP-29 | `pnpm test:conversation-order` | `fa91cfd0f1` | macOS arm64, Node 22, `env -i` | recorder, stored history, web feed | preserved conversation order | Fail (8 of 85, all fail on base: IMP-30) | `evidence/IMP-29-conversation-order.log` | `8 failed | 77 passed (85)` |
| IMP-30 | the failing file again, with the ticket's 31 changed or removed server and web source files put back to the base | `e1f0d68ee4` sources | the same | the same | — | Fail (the same 8) | `evidence/IMP-30-conversation-order-on-base.log` | `8 failed | 3 passed (11)` |
| IMP-31 | `pnpm test:native-input-history` | `fa91cfd0f1` | the same | a harness that imports a module removed before this ticket | — | Fail (does not load; its files are as on base) | `evidence/IMP-31-native-input-history.log` | `Failed to resolve import` |
| IMP-32 | `pnpm typecheck` with steps 6 and 7 | before the test updates, on `7af18de991` | macOS arm64, Node 22, `env -i` | server | — | Fail (7 test files not yet updated) | `evidence/IMP-32-typecheck-sr006.log` | `767 … (baseline 760` |
| IMP-33 | vitest: restart-resume, turn failures, agent runs, Orgs, Teams, compositions, delegation, collaboration services (159 files) | the tree of `b91da7da13` (before a test's formatting and the e2e and document edits) | macOS arm64, Node 22, `env -i` | server units | AC-003, AC-006, AC-009 | Pass | `evidence/IMP-33-units-sr006.log` | `Tests  1204 passed (1204)` |
| IMP-34 | `pnpm typecheck` | the tree of `b91da7da13` | macOS arm64, Node 22, `env -i` | server | — | Pass | `evidence/IMP-34-typecheck-sr006-with-tests.log` | `production errors: 0`, test errors at baseline |
| IMP-35 | `pnpm run build:full` | the tree of `b91da7da13` | macOS arm64, Node 22, `env -i` | server | — | Pass | `evidence/IMP-35-build-server-sr006.log` | `exit 0` |
| IMP-37 | vitest: the account e2e suites of agents, Org units and restart (built server) | the tree of `b91da7da13` | macOS arm64, Node 22, `env -i` | account change on a real HTTP node, stand-in programs; delegated runs, Org units, restart | AC-003, AC-006, REQ-005 | Pass | `evidence/IMP-37-e2e-switch-restart-sr006.log` | `3 passed (3)`, `30 passed (30)` |
| IMP-39 | `pnpm check:test-catalog` | the tree of `b91da7da13` | macOS arm64, Node 22, `env -i` | the catalog | — | Pass | `evidence/IMP-39-test-catalog-sr006.log` | `exit 0` |
| IMP-40, IMP-41 | `build:full` without the unit condition of `terminateTeamRunAsOwner`, then the restart case | `b91da7da13` with that condition removed | macOS arm64, Node 22, `env -i` | the one departure from the design | REQ-005, AC-006 | Fail, as expected: the Org Team member is not continued | `evidence/IMP-40-build-without-unit-check.log`, `evidence/IMP-41-restart-case-without-unit-check.log` | `"Org Team member": 0` |
| IMP-42 | `pnpm run build:full` with the condition back | the tree of `b91da7da13` | macOS arm64, Node 22, `env -i` | server | — | Pass | `evidence/IMP-42-build-server-restored.log` | `exit 0` |
| IMP-44 | `pnpm check:module-cycles --ticket` | `b91da7da13` | macOS arm64, Node 22, `env -i` | folder dependencies | — | Pass (3 findings, below) | `evidence/IMP-44-module-cycles-sr006.log` | `result: no new reciprocal folder pair` |
| IMP-43 | vitest: the other account e2e suites, the application account switch and the two built-server restart suites, gates on (9 files) | the tree of `b91da7da13` | macOS arm64, Node 22, `env -i`, built server, stand-in programs | `runtime-management`, application runs, update restart, the moved supervisor wiring | AC-008, AC-009 | Fail: 8 files pass (4 live skipped); 1 did not start (the Brief Studio package was not built in this worktree) | `evidence/IMP-43-e2e-rest-of-account-and-restart-sr006.log` | `1 failed | 8 passed (9)`, `Brief Studio importable package missing` |
| IMP-45, IMP-46 | `pnpm test:integration:prepare`, then the suite that had not started | `b91da7da13` | macOS arm64, Node 22, `env -i`, built server, stand-in programs | Agent Runtimes running-agent count, application launch readiness | preserved behavior | Pass | `evidence/IMP-45-prepare-sr006.log`, `evidence/IMP-46-e2e-running-agents-after-prepare.log` | `Tests  4 passed (4)` |
| IMP-47 | vitest: every server unit file of the picked groups and the two new files (797) | `b91da7da13` | macOS arm64, Node 22, `env -i` | server | AC-001 to AC-009 | Fail: 1 of 6515 (a fake team manager without `getManagedTeamRun`), 1 skipped | `evidence/IMP-47-server-unit-picked-sr006.log` | `1 failed | 796 passed (797)`, `N-302` |
| IMP-48 | the failed file again, with the fake completed | the tree of `74e331956e` | macOS arm64, Node 22, `env -i` | the same | — | Pass | `evidence/IMP-48-remote-team-run-starter-after-fake.log` | `Tests  5 passed (5)` |
| IMP-49 | vitest: every server integration file of the picked groups | the tree of `74e331956e` | macOS arm64, Node 22, `env -i` | server | AC-001 to AC-009 | Pass | `evidence/IMP-49-server-integration-picked-sr006.log` | `58 passed | 6 skipped`, `257 passed | 16 skipped` |
| IMP-50 | `pnpm typecheck` with the two completed fakes | the tree of `74e331956e` | macOS arm64, Node 22, `env -i` | server | — | Pass | `evidence/IMP-50-typecheck-after-fakes.log` | `production errors: 0`, test errors at baseline |

IMP-19 findings (disposition: accepted): new edges inside groups that were already cyclic (`restart-resume` to
`model-routing`, `runtime-management`, `agent-execution`; `compositions` to `agent-collaboration/domain`), mostly
type imports, all within the design's Dependency Rules. No new reciprocal folder pair.

IMP-44 findings (disposition: accepted): as IMP-19, new edges inside already-cyclic groups; this round adds
`RootHistory`'s imports of the history catalogs and the container port, and `agent-org-execution/services` to
`agent-execution/turn-failures` (a type). All within the design's Dependency Rules; `turn-failure-stops.ts` adds no
edge out of its folder. No new reciprocal folder pair.

`74e331956e` changes two test fakes only (the second is in the integration list, `IMP-49`), so the other 796 unit
files of `IMP-47` and the e2e runs hold.

`IMP-36` was stopped by me before it finished (my new Continue case sent its command without `switch_to`); `IMP-37` is
the run of the corrected files. `IMP-38` was the module check before the commit, which it cannot read.

- Base merged this round: `No`
- In `IR-001`, changes after `66dd2bcc32` were to the two probe files only. `IR-002` changes server code, so its
  server checks were run again (`IMP-32` on). The web checks (IMP-10 to 14, 25 to 28) were not run again: no web
  source or spec has changed since; what the probes render from the server is covered again by `IMP-37` and `IMP-43`.
- IMP-29 and IMP-31 are red on the base and are not this ticket's: follow-ups FU-004 and FU-005. Both were already
  recorded before this ticket (autobyteus-953 FU-004, autobyteus-823 FU-001).

- Not run, and why:
  - Real Codex, Claude or other vendor programs and accounts, and a real usage limit: the user's accounts are not to be
    touched. Left to API/E2E with test accounts.
  - Server e2e of the picked groups beyond the account, runtime-management and restart suites (collaboration, agent
    runs, teams, Orgs, app runtime and so on): broader coverage, left to API/E2E.
  - Web probes other than the two above, and phone probe cases outside `MSP-902-*`.
  - Gated live tests (real providers).
  - Electron main-process tests and the `autobyteus-ts` files of the `others` group: no such code changed.
  - The packaged desktop app and the Android and iOS apps.

## Frontend Rendered-Result Check

- `IR-002` changes no web or phone file and no rendered text: `Not Applicable` for this round. What follows is the
  `IR-001` check.
- Affected surfaces / journeys: the note after a switch on the Agent Runtimes page (desktop) and on the phone's
  Accounts; the phone's switch question; the new "Account change" row in a conversation; the failure card of a run that
  is continued by the platform.
- Approved UI/UX, interaction, requirement, or design references: `requirements-doc.md` (AC-008), `design-spec.md`.
- Existing design system, shared components, and adjacent product surfaces reviewed: the existing platform notice row,
  failure card, account note and switch question are reused. No new component, layout or style.
- Testing guideline or development / preview instructions and rendered surface used: the two probes above, each
  rendering the built web app against a built server with stand-in runtime programs; their screenshots were read.
- States, layouts, viewports, and interactions inspected: phone: the switch question, its largest text size, the note
  after the switch, a continued run's chat. Desktop: the note after a switch while an agent works; the card before and
  after it is continued; the notice row; the second limit card with its buttons; a message typed afterwards.
- Visual or interaction issues found and corrected: none in the product. Two probe mistakes were corrected (IMP-25,
  and the phone case now reads the card only after the card has read the accounts).
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-13, IMP-14, IMP-26,
  IMP-27. Not looked at: the changed note in Chinese after a real switch (the text exists and the Chinese page cases
  pass), dark mode, and a Team or Org member's live conversation (its notice label is FU-002).

## Downstream Coverage Hints / Suggested Scenarios

- A real Codex or Claude account pair (test accounts only): switch while an agent is mid-turn and while one waits for a
  background task, then read what the agent does with the notice. Stand-ins cannot show this (AC-001, AC-002).
- A real usage limit is rare to produce; a scripted one is what AC-006 accepts.
- An Org with a working agent and a working Team member: the defect found here (IMP-15) was only in Org units.
- A switch to an account that is also at its limit: one card per agent, no loop.
- A switch immediately followed by a message to one stopped agent: one turn, one hand-over.
- In the product: stop a Team member (and an Org member, which stops the Org) that shows the limit card, use the Team
  or Org again, then switch: it stays stopped, and its Continue still starts it. Restart the app between the two once.
- A server shutdown with an Org's Team member at the limit, then a restart and a switch: it continues.
- When reading a failure card after a chat was reopened, wait until it shows the account's name: before that it shows
  its ordinary "continue later" line for a moment (unchanged behavior).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- Real runtimes and test accounts for AC-001 and AC-002; the executable product (desktop and phone).
- An independent group pick and coverage investigation.
