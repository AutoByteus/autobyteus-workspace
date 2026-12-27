# Implementation Handoff

Status: **ready for code review**, round 7 (IR-007: the newest `origin/personal` merged in, CR-009 and CR-010 closed). The behavior is that of IR-006: a Save stops a working agent, switches it and tells it to go on; nothing waits, nothing is stored and nothing goes back. The branch is not pushed. Code head: `435890c5bf` (`c9536fad06` the merge of `2aeb7975b7`, `edfc3dd529` CR-009, `435890c5bf` one test fixture; the commit that adds these documents follows). What IR-006 delivered and checked is below as it was; this round's difference is in **The merge (IR-007)** and in Checks Run IMP-58 onwards. Rounds 1 to 5: `git show 5fb72bfb3f:tickets/in-progress/configure-switches-running-98/implementation-handoff.md` and `implementation-revision-record.md`.

Paths are under the worktree `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-98-configure-switches-running`; `server/` is `autobyteus-server-ts/src/`, `orch/` is `server/application-orchestration/`.

## Upstream Artifact Package

All in `tickets/in-progress/configure-switches-running-98/`.

- Upstream review applicability: independent architecture review selected (Medium, High); Pass at ARCH-REV-015 on SR-017 (`518979d4ad`), round 15, 10/10, no open findings.
- Requirements doc: `requirements-doc.md` (SR-016; the user's changes of 2026-12-27 to DEC-001, DEC-011 and DEC-016)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-017 current)
- Design spec: `design-spec.md` (SR-017); it follows `autobyteus-server-ts/docs/design/runtime_switch.md`
- Supplemental task artifacts: none
- Design review report: `design-review-report.md` (its Residual Risks has notes for the implementation; committed with this round)
- Architecture review revision record: `architecture-review-revision-record.md` (committed with this round)
- Triggering rework: the user's change of what a Save does to a working agent (API/E2E round 2 stopped, `342f52c95c`; SR-014), then SR-015 to SR-017.
- Since IR-006: `code-review-report.md` (CRR-006 Pass) and `api-e2e-execution-coverage-report.md` (API-REV-003 Pass on `0352a63aeb`).

## Current Implementation Summary

- Save and Reset in an application's Configure write the override, then switch every existing conversation whose launch the Save changed, before the answer (four at once, in each binding's operation queue). Nothing is stored and nothing is tried again.
- An agent at rest is switched and gets no message. An agent at work (a turn, or a background task its runtime reports or names when asked for a second) is stopped, switched, and told to go on by a SYSTEM notice (`system.runtime_change`); the hand-over rides in front of it. A team member is stopped with the platform's "stop working and save".
- A switch refused before the stop stops nothing. One whose commit fails after the stop starts the old launch again and tells the agent to go on. A new runtime that does not start leaves the conversation on the new launch; the answer names it (`notStarted`).
- When a switch leaves a single agent's run down (new launch or old), the binding ends in the same queue operation, like any agent that stops: the backend is told `RUN_TERMINATED` (`runtime_terminated`), and the next message opens it again or shows why it cannot start. For a Save and a pick, for an `ATTACHED` and a `FAILED` binding.
- A refused message (`INPUT_REJECTED`) carries the reason, at most 500 characters.
- A model picked in a chat is saved in Configure for that agent or member, and the agent's other conversations follow as after a Save.
- A run nobody has spoken in starts like a new one, in every chat.
- The answer is `conversationSwitches {switched, notStarted[], notSwitched[]}`; Configure says it (computer and phone, English and Simplified Chinese). An open chat gets a turn end without a turn and reads its page again.
- Removed (design Removal Plan): the stored switch and its table, the rest signal (`AGENT_AT_REST`), the repetition, the way back, the `waiting` count, the `beforeInput` and start triggers, and their tests and docs. Files that had only these changes are as on `origin/personal`.

- Implementation cycle: `Rework` (the design changed)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-006`
- Related solution revision IDs: SR-014 to SR-017
- Related architecture-review revision IDs: ARCH-REV-012 to ARCH-REV-015
- Related code-review, API/E2E, delivery revision IDs: CRR-005; API-REV-001 (round 2 stopped without a result); N/A
- Triggering finding IDs: N/A (design change); AR-017 to AR-020 are answered in the design

## The merge (IR-007)

`origin/personal` at `2aeb7975b7` (v1.5.22-beta.1 and after): autobyteus-979 (an agent switches its runtime's account), autobyteus-978 (each application keeps its agents' memory in its own folder), autobyteus-204 (old data migrations retired), records of -109, -87 and -988.

- `restart-resume/runtime-account-restart.ts`: 979's asking agent (`restartAfterItsTurn`, `askedBy`) beside our `runWorkOf`, which is the same test with the same one-second limit as the code 979 was written against. `account-change-notice.ts` merged by itself: our `stoppedWorkLines` replaces the two sentences 979 left as they were.
- `application-account-switch.e2e.test.ts`: 979's version; it asserts what our change to it did.
- `GLOSSARY.md`: both texts. `docs/design-cases.md`: this ticket's case is now **91**, because 978 took 89 and 90. `design-spec.md` and `solution-revision-record.md` still say 89; they are Solution Designer's.
- autobyteus-978 was not in the merge instruction. Our switch reads a run's memory folder as the metadata gives it, which 978 now derives from where the record is, so the two fit. One test did not: 978's moved Claude run had a provider session and no conversation record, and a run nobody spoke with starts plain here (REQ-011), so its fixture now records one message, as a run that was spoken with has.
- autobyteus-204: nothing of this ticket uses what it removed (typecheck).

- Implementation cycle: `Rework` (merge of the base; text fixes). Current implementation revision ID: `IR-007`; code review CRR-006; API/E2E API-REV-003. No behavior or classification changes; `Medium`, `High`.

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence: inside the named owners; live runs are stopped and replaced while operations arrive, a changed REST answer, a changed pick. No stored shape changes any more (the table is gone); no `@autobyteus/application-*` package changes beyond DS-007 (built in IR-004).
- Selected route: `Code Review`
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001, UC-004, UC-005, UC-008 | Save/Reset switches every existing conversation of the agent, hand-picked ones too | `orch/services/application-orchestration-host-service.ts` → `application-launch-save-service.ts` → `server/application-platform/launch-configuration/application-launch-configuration-service.ts` (launch before and after) → `application-run-binding-continuation-service.ts` `switchToSaved` → `application-saved-launch-switches.ts` → `server/agent-execution/services/switch-bound-run-as-owner.ts` (bound run, in the run's lane) or the in-place commit (stopped run) | Implemented |
| UC-002 | Team: only the members whose launch changed | the same, per changed leaf, with the leaf's agent checked against the member's → `teamExecution.saveMemberLaunch` → `AgentTeamRunManager.updateSelections({one member, mayStop: "all"})` | Implemented; see Deviations |
| UC-003 | A working agent is stopped, switched, told to go on | `conversationRuns.workOf` before the stop; `switch-bound-run-as-owner.ts` stops with `interruptAndRelease` (10 s limit); `continueStopped` → `server/agent-execution/input/runtime-change-notice.ts`; a member: `releaseRuntimeForUserStop` with the same limit | Implemented |
| UC-006 | Cannot switch: the reason shown; not started: stays on the new launch | refusal before the stop (`checkRuntimeSwitch`); commit failure: old launch started again (`notStarted` when it does not start); run left down: `afterAgentSwitch` → `endWithoutRun` in the continuation service; refused message: `application-agent-communication-session.ts` | Implemented (AC-023) |
| UC-009 | A pick switches this conversation, is saved in Configure, and the others follow | `switchModel` → `switchBoundRunInPlace` (agent) or `switchMemberRuntime` (member) → `launchSaveService.savePick` → `upsertOverride` with `requireUsableModels: false` → `switchToSaved` for the other conversations; the SDK chat connects again (IR-004) | Implemented |
| UC-010, UC-011 | No launch difference, no switch | `orch/domain/conversation-switch.ts`; a run already on the launch is not stopped | Implemented |
| UC-012 | Installed applications keep working | binding stays `ATTACHED`, known messages only (`conversationChanged` → turn end) | Implemented; the one exception is the run left down (above) |
| UC-013 | Nobody has spoken: a plain start | `standalone-agent-run-lifecycle-service.ts` `activateOnce`, with or without a pending switch; `AgentConversationActivityInspector` counts Model Routing's request | Implemented (built in IR-004, kept) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- New, server: `agent-execution/services/switch-bound-run-as-owner.ts` (was `switch-quiet-run-as-owner.ts`), `agent-execution/input/runtime-change-notice.ts`, `orch/services/application-saved-launch-switches.ts` (was `application-waiting-switches.ts`), `docs/design/runtime_switch.md` (the Solution Designer's).
- Removed, server: `orch/stores/application-conversation-switch-store.ts`, `orch/services/application-waiting-switch-follow-up.ts`.
- Changed, server: `application-run-binding-continuation-service.ts`, `application-launch-save-service.ts`, host, recovery, reentry and observer services, execution scope and contracts, platform composition and lifecycle, `application-conversation-runs.ts` (`workOf`, `continueStopped`), `application-run-access.ts`, `agent-run-manager.ts` (`interruptAndRelease`, `interruptWithLimit`), `busy-runs.ts`, `configured-agent-execution-handle.ts`, `account-change-notice.ts` (shares `stoppedWorkLines`, its text unchanged), turn-failure records, memory accumulator, `application-agent-communication-session.ts`.
- Restored to `origin/personal`: the override and binding stores, `observed-run-lifecycle{,-event}.ts`, both lifecycle observers.
- Contract: `autobyteus-agent-presentation-contracts/src/application-conversation-switches.ts` and its tracked `dist/`.
- Web: `utils/application/applicationSaveMessage.ts`, `components/conversation/segments/SystemTaskNotificationSegment.vue`, `localization/messages/{en,zh-CN}/{applications,workspace}.ts`.
- Tests: see the Test Impact Plan. `tests/fixtures/codex-usage-limit-app-server.mjs` can be told to refuse threads.
- Docs: `GLOSSARY.md`, `docs/custom-application-development.md`, `autobyteus-web/docs/{applications,agent_execution_architecture}.md`, server `docs/modules/{application_orchestration,application_communication_model,run_events}.md`, `docs/design/codex_raw_event_mapping.md`.

## Deviations From The Design

- `teamExecution.saveMemberLaunch(teamRunId, memberAddress, launch)` has no `mayStop` argument (the design's interface table names one). Its only caller is the Save, which always stops; a pick switches a member by `switchMemberRuntime`. A parameter with one value was left out.

## Baseline Fixes (not caused by this change; TESTING.md Rule 9)

Done in earlier rounds (`689f0209dc`, `734a69223f`): two stale or too-short built-server tests. See the previous handoff.

## Important Assumptions

- None beyond the design's.

## Known Risks

- The secret gate passes now: API/E2E added one exact `.gitleaks.toml` entry for the made-up key in its probe (`59aaea7285`), a change to the gate that review should see.
- **No push or merge into `origin/personal` yet:** Solution Designer's hold of 2026-12-27 (`0b95d8c857`).
- **A Codex member with only a background command, whose save fails after its stop, gets no notice:** the Team's answer to a failed save does not say it was stopped, and its turn was over. Its next message reaches it.
- An agent stopped at work whose new runtime did not start does not go on by itself after a usable model is saved; it waits for a message (design Key Tradeoffs).
- A Save of a runtime that does not start leaves the conversations it reached stopped (DEC-011).
- A pick in one chat stops the same agent's other conversations that work (DEC-007).
- Claude and the other external runtimes: the plain start of an unspoken run was read, not run.
- The SDK with the chat's reconnect (0.7.1) is not published; the version step is the release's (`RELEASE.md`).
- `application-orchestration-host-service.ts` is at 486 non-empty lines of 500; `configured-agent-execution-handle.ts` is at 500 (4 changed lines).
- Follow-up recorded, for Solution Designer to send: FU-014 (`follow-ups.md`), a doubled period in the platform's "Could not stop a member" text. Configure's own message strips a reason's final period, so it is not doubled there.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Behavior Change
- Reviewed root-cause classification: Missing Invariant
- Reviewed refactor decision: Refactor Needed Now (the live case of `switchAgent`)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Notes: —

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in touched files removed: `Yes`; every name of the Removal Plan is gone from tracked source, tests and docs (`git grep`), and the unused-declaration scan reports nothing in this ticket's files (IMP-49)
- Dead code found elsewhere: none added
- Shared structures remain tight: `Yes`
- Design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Size guardrails: `Yes`. No changed source file is above 500 non-empty lines; no changed-line delta against `802029f87b` is above 220 (largest 205, the new `application-saved-launch-switches.ts`).

## Persisted Data Transition Check

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows it: `Yes`. No new record and no changed shape: overrides and run launches are written as before. The table `__autobyteus_conversation_switches` of this branch's earlier commits was never released; nothing reads it (only test data holds it).
- Migration: none. Deviation: none.

## Environment Or Dependency Notes

- No dependency change. A fresh worktree needs `pnpm -C autobyteus-server-ts prebuild` and `pnpm -C autobyteus-web exec nuxt prepare`; the untracked `dist/` folders (`applications/brief-studio`, application devkit, frontend SDK, backend SDK, SDK contracts) are never committed.
- A built test server takes 70–200 s to answer on this machine (HDD, load); other tickets' test runs were on it during this round.
- `pnpm -C autobyteus-web typecheck` and `pnpm check:contract-dist` rebuild the shared `dist/` folders: never beside a server test.

## Test Impact Plan

The picked groups are those of IR-002 to IR-004 (the previous handoff has the reasons): `app-runtime`, `app-config`, `app-pages`, `app-sdks`, `runtime-switch`, `agent-runs`, `memory`, `restart-resume`, `teams`, `run-history`, `codex-runtime`, `conversation-view`, `phone`, `web-shell`, `stream-contracts`, `others`. This round adds no group: SR-014 adds the stop of a member and the account-change notice text, both inside `agent-runs`, `teams`, `restart-resume`.

Search (`git grep` over tracked files) for every name removed or renamed: `AGENT_AT_REST`, `onAgentAtRest`, `WaitingSwitch`, `backgroundWorkOf`, `applyAllWaitingSwitches`, `beforeInput`, `goBack`, `switchQuietRun`, `ApplicationConversationSwitchStore`, `__autobyteus_conversation_switches`, `.waiting`, `stopForAccountChange` (of `AgentRunManager`), `interruptForAccountChange`.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/application-orchestration/application-conversation-switch-store.test.ts`, `application-run-at-rest.test.ts` | `app-runtime` | `Stale / Remove` | — | The store and the rest signal are gone |
| `unit/agent-execution/runtime-switch/switch-quiet-run-as-owner.test.ts` → `switch-bound-run-as-owner.test.ts` | `runtime-switch` | `Replace` | REQ-003, 006; AC-003, 023 | The new lane steps, `mayStop`, `interrupted`, `notStarted` |
| `application-run-binding-continuation-service.test.ts` | `app-runtime` | `Needs Update` | REQ-001 to 003, 006, 009; AC-023 | `switchToSaved`; the binding's end when the run is left down (pick and Save, `ATTACHED` and `FAILED`, failed commit, failed end); not ended for `stop_failed` or a member |
| `application-agent-communication-session.test.ts` | `app-runtime` | `Needs Update` | AC-023 | The refusal carries the reason, capped, or the fixed text |
| Launch save, picked-model save, host, recovery, reentry, journal recovery, observer, platform lifecycle and scope tests; `observed-run-lifecycle`, lifecycle observation, team observer and service tests | `app-runtime`, `agent-runs`, `teams` | `Needs Update` | — | Removed ports, triggers and phases |
| `agent-run-manager.test.ts`, `configured-agent-execution-handle.test.ts`, `flat-team-execution-manager-routing.test.ts` | `agent-runs`, `teams` | `Needs Update` | REQ-003 | Renamed stop; the member stop's limit |
| `turn-failure-records.test.ts`, `helpers/turn-failure-fakes.ts` | `agent-runs` | `Needs Update` | — | A failed turn is continued by the new notice too |
| `application-conversation-runs.test.ts` | `app-runtime` | `Needs Update` | REQ-003 | `workOf`, `continueStopped` |
| `standalone-agent-run-lifecycle-service.test.ts` | `agent-runs` | `Needs Update` | REQ-011 | The bound switch and the plain start |
| Integration: `team-run-follows-definition`, two `application-backend/*`, `application-run-visibility` | `teams`, `app-runtime` | `Needs Update` | — | Removed phases and ports |
| `application-agent-conversation-switch.e2e.test.ts`: SV-01, SV-07, SV-08 rewritten; SV-04 removed; SV-10, SV-11 added | `app-pages` | `Replace` / `Add` | AC-001, 003, 021, 023 | A Save stops and continues; a runtime that does not start, for an agent and a member |
| `application-conversation-switch-across-update.e2e.test.ts` | `app-pages` | `Stale / Remove` | AC-018, AC-019 withdrawn | It tested only the stored switch |
| `tests/fixtures/codex-usage-limit-app-server.mjs` | `codex-runtime` | `Needs Update` | — | `refuseThreads` for a runtime that does not start |
| Web: the four Configure specs and fixtures, `SystemTaskNotificationSegment.spec.ts` | `app-config`, `conversation-view` | `Needs Update` | REQ-005, 006; AC-010 | New texts, `notStarted`, the new sender's label |
| `architecture/others/application-framework-boundaries.test.ts`; `unit/application-orchestration/application-key-problem.test.ts`, `application-team-input-root-dispatch.test.ts`, `application-run-failure-reporting.test.ts`; `unit/application-agent-streaming/application-agent-account-move.test.ts` | `others`, `app-runtime` | `Needs Update` | — | Removed ports (`bindingContinuation`, `continuation`) and phase (`AGENT_AT_REST`) |
| `unit/application-platform/application-launch-configuration-service.test.ts` | `app-runtime` | `Needs Update` | REQ-006 | The configuration service's new answer; the cases of the waiting switches are gone |
| All other tests of the picked groups | — | `Still Valid` | — | They assert nothing this changes |
| IR-007: `integration/agent-execution/claude-runtime/claude-moved-application-run-resume.integration.test.ts` (978's) | `claude-runtime` | `Needs Update` | REQ-011 | A run to be resumed has a conversation |

- Selected to run: see Checks Run.

## Checks Run

Environment for every row: Linux 7.0, Node 22, `env -i` with a scratch HOME (`TMPDIR` short, umask 022); scripted runtimes, no keys, no live provider. Evidence is in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-45 | server `test:unit`; then the tracked-imports test again | `eac3eda3cb` (same tree) | server units, migrations, architecture, work journal | all | `Pass` (see note) | `IMP-45-server-test-unit.log` | `12502 passed \| 10 skipped`, `1 failed`: the untracked-import check, before the new files were tracked; then `2 passed (2)` |
| IMP-46 | server `typecheck` gate | `eac3eda3cb` (same tree) | server src and tests | — | `Pass` | `IMP-46-server-typecheck.log` | `production errors: 0; test-file errors: 759 in 261 files (baseline 759 in 261 files)` |
| IMP-47 | web specs: applications, app-config composables, mobile applications, conversation segments, localization, application utils | `eac3eda3cb` (same tree) | Configure's messages, the notice label | REQ-005, 006; AC-010 | `Pass` | `IMP-47-web-specs.log` | `Test Files  71 passed (71)`, `Tests  542 passed (542)` |
| IMP-48 | test catalog, licensing, artifact hygiene, secret gate | `eac3eda3cb` | repository gates | — | `Pass`, except the secret gate (`Fail`, see Known Risks) | `IMP-48-gates.log` | `3833 test files in 66 groups`, `leaks found: 1` (API/E2E's probe, commit `092a0d8f0e`; none in this round's commits) |
| IMP-49 | unused-declaration scan of the server; size of changed source files | `eac3eda3cb` | this ticket's source | — | `Pass` | `IMP-49-unused-and-size.log` | `of these in files this ticket changes: 0`; largest file 500 non-empty lines, largest delta 205 |
| IMP-50 | the two conversation-switch end-to-end files on the built server; the application file again after the fixture fix | `eac3eda3cb`; rerun `061119df04` | Save and pick against working, failed, stopped, unspoken and not-starting conversations, over the page's chat socket | AC-001, 002, 003, 005, 008, 011, 012, 016, 023 | `Pass` (see note) | `IMP-50-e2e-switch.log` | first run `22 passed (23)`, SV-08 failed in the scripted app server; then `22 passed (22)`, the standalone file `1 passed` in the first run |
| IMP-51 | `test:integration:prepare`; the 31 integration files that import a module this round changed | `061119df04` | orchestration, application backend, run history, agent and team runs | REQ-009 | `Pass` | `IMP-51-server-integration.log` | `29 passed \| 2 skipped (31)`, `161 passed \| 15 skipped` (the live LM Studio and Codex files) |
| IMP-52 | web `typecheck` gate; `check:contract-dist` | `061119df04` | web, Electron and cross-package types; contract `dist/` | — | `Pass` | `IMP-52-web-typecheck-contract.log` | `test-file errors: 84 in 34 files (baseline 84 in 34 files)`; `tracked dist/ of 3 contract packages matches` |
| IMP-53 | `check:module-cycles --ticket` | `eac3eda3cb` | module graph | — | `Pass` | `IMP-53-module-cycles.log` | `new reciprocal folder pairs: 0`; 3 membership findings, below |
| IMP-54 | the AC-016 probe on the built server (updated: S4 and S5 no longer expect the old launch back) | server build of `061119df04` | a run nobody has spoken in: switched, not started, then a usable launch | AC-016, REQ-011 | `Pass` | `IMP-54-probe-switch-at-save.log` | `checks: 16 passed, 0 failed` |
| IMP-55 | 16 built-server end-to-end files this round's changes reach (usage-limit picker, turn failures, Configure, application chat, run control, account change, restart notice, member stop, stop working and save) | `061119df04` | picks, Configure's Save, the interrupt limit, the shared stopped-work text, runs stopped and reopened | AC-003, 009, 012; UC-009 | `Pass` | `IMP-55-e2e-reached.log` | `13 passed` files (`150 passed \| 7 skipped`, live cases) and `3 passed` files (`34 passed`); the three failed once only because the scripted AGY command was not set |
| IMP-56 | rendered check of Configure on the computer: real built server and web app, headless Chrome; the Reset answer's counts injected by a temporary script | `061119df04` | `applicationSaveMessage.ts`, the message texts in `ApplicationLaunchSetupPanel.vue` | REQ-006; AC-010 | `Pass` | `IMP-56-desktop-*` | green "1 conversation switched." and amber full message, English and Chinese; `"inside":true`, `"sideways":0` |
| IMP-57 | rendered check of Configure on the phone: the production `/mobile` bundle on a real built server, headless Chrome; the Save answer's counts injected by a temporary block in the phone probe (`test:e2e:mobile-shell --cases=MSP-86-1`, restored afterwards) | `061119df04` | `applicationSaveMessage.ts`, the message texts, the phone's slot sections | REQ-006; AC-010 | `Pass` | `IMP-57-phone-*` | amber full message at 390 and 360 px, English and Chinese; `"overflow": 0`, `"sideways": 0` |

Module-cycle findings (disposition): the new server files join the existing large cyclic group only through type imports back to their owners (their value imports are one-way); the folder edges `application-orchestration -> agent-execution` and `application-platform/execution -> runtime-management` follow the design's ownership direction and add no reciprocal pair. No change needed.

- Base merged this round: `No`. `origin/personal` has moved since the merge base `802029f87b` with no server change.
- Earlier results (IMP-01 to IMP-44) were of the SR-013 design; this round replaces the code they ran on in every application path, so none of them is carried over for the Save, the pick or the application chat. Unchanged since and still standing: the SDK chat's tests (IMP-33, `agent-chat.ts` not touched), the sample application's tests (IMP-43).
- Not run, and why: live Codex, Claude and AGY runtimes and the gated LM Studio and Codex integration files (left to API/E2E; no key is used here); `application-agent-conversation-codex-failure.e2e` (needs the Codex program; the failed-run read it checks did not change this round); the end-to-end files of the picked groups that this round's changes do not reach; the whole web suite (the folders the change reaches ran: IMP-47). On a built server, a program that never answers the interrupt was not run: the limit is unit-tested for an agent (`agent-run-manager.test.ts`) and a member (`configured-agent-execution-handle.test.ts`).

### Merge round (IR-007)

Plan, after `reusing-test-results.md`: merged `2aeb7975b7`; validated before it `061119df04` (IMP-45 to IMP-57) and `0352a63aeb` (API/E2E round 3). (1) Whole-tree checks: IMP-58. (2) Files resolved by hand: in IMP-59 and IMP-60. (3) This ticket's tests whose code, fixtures or data the base changed, and (4) the base's tests of code this ticket changed: `merge-rerun-files` (42 server files: 3 source files changed on both sides, 31 and 16 by import), IMP-59 and IMP-60; the application conversation files added by hand in IMP-61 and IMP-62, because 978 moved the memory the hand-over reads. Everything else stands.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-58 | prebuild, server and web typecheck gates, server build, `check:contract-dist`, `check:module-cycles --ticket`, unused-declaration scan, catalog, licensing, hygiene, secret gate | `c9536fad06` to `435890c5bf` | the merged tree | — | `Pass` | `IMP-58-merge-gates.log` | server `production errors: 0`, test errors `712` = baseline; web `84` = baseline; `new reciprocal folder pairs: 0` (the 3 membership findings are those of IMP-53, disposition below); unused declarations in this ticket's files `0`; `secret gate: PASS (no secrets found)` |
| IMP-59 | the 35 unit and integration files of the rerun plan; then every unit, integration and architecture test the base added or changed; the fixed test again | `c9536fad06`; the fixture `435890c5bf` | account change, turn failures, run activation and switch, application runs, what 978, 979 and 204 test | REQ-009, REQ-011 | `Pass` (see note) | `IMP-59-merge-unit-integration.log` | first `1 failed \| 34 passed (35)`, `539 passed`: 978's moved run; incoming `85 passed \| 1 skipped` beside the same one; the fixed file `1 passed` |
| IMP-60 | built server: account switch (application, by agent ×3, across a restart), usage-limit switch, projects GraphQL | `435890c5bf` | 979's switch on our shared stop and notice | AC-009, AC-012 | `Pass` | `IMP-60-merge-e2e-accounts.log` | `36 passed \| 40 skipped`: the usage-limit file skips without its gate, two timing cases are macOS only; then that file with its gate `33 passed \| 5 skipped (38)`, the 5 need a live router or the wall-clock gate |
| IMP-61 | built server: the two conversation-switch files, application chat, run control, runs outside collaboration, Configure, Codex launch after import | `435890c5bf` | Save and pick on application runs whose memory is in the application's folder | AC-001, 003, 005, 011, 023 | `Pass` | `IMP-61-merge-e2e-applications.log` | `Test Files  7 passed (7)`, `Tests  60 passed (60)` |
| IMP-62 | the AC-016 probe on the merged build | `435890c5bf` | an unspoken application run: switched, not started, then started | AC-016, REQ-011 | `Pass` | `IMP-62-merge-probe-switch-at-save.log` | `checks: 16 passed, 0 failed` |

- Not run this round: the whole server and web suites (nothing calls for them); the other built-server files the base brought, which run code this ticket did not change; live runtimes; rendered checks (no rendered change; the one web edit is a sample text in a spec, `11 passed`).

## Frontend Rendered-Result Check

- Affected surfaces / journeys: the message Configure shows after Save or Reset (computer and phone); the notice row "Agent runtime or model changed" in an agent's conversation in the main app.
- References: requirements REQ-005, REQ-006; design "Configure's message" texts.
- Reviewed: `ApplicationLaunchSetupPanel.vue`'s message line and colors, the phone's slot sections (both unchanged this round), the account-change notice row beside which the new label sits.
- Surface used: real pages from a built server (computer: web dev server; phone: the production `/mobile` bundle). The counts in the answer were injected by temporary, uncommitted blocks, so each message could be shown without arranging its conversations.
- Inspected on the computer: all switched (green) and switched, not started and refused together (amber), English and Chinese, 1440 px; the text wraps inside its team's entry (IMP-56).
- Inspected on the phone: the longest message (switched, not started and refused together, amber), English and Chinese, at 390 and 360 px; it wraps inside the team's section with no sideways scroll, and the settings below stay in place (IMP-57).
- Issues found and corrected: none in the rendered result.
- Not rendered: the notice row's new label (one more sender in the row the account change already uses; its component test covers both languages, IMP-47). The application's ready-made chat is not changed this round.

## Downstream Coverage Hints / Suggested Scenarios

- A Save while a real Codex or Claude agent is in a long turn: the turn ends as stopped, a new turn starts by itself on the new model with the hand-over in front. Scripted runtimes only ran here.
- The same with a command in the background (real Codex terminal, real Claude background task), and with another model of the same runtime (no hand-over; the notice alone).
- A Save of a runtime that is signed out or missing, for a single agent: Configure names it, the backend gets one `RUN_TERMINATED`, the next message shows the reason, and it works after a usable model is saved. The same for a team member (no end; the refusal names the reason).
- A team with A and B at work and C at rest, Save for A and C: B's turn is not interrupted.
- The released SDK's chat through an interrupted turn, the new one and the hidden notice, live and after a reload.
- A person's Stop of a team member, and "stop working and save", on a runtime that does not answer the interrupt: they now return after the limit.
- The phone: Save with a conversation to switch, read the message.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The acceptance criteria on a built node with real runtimes and a real browser (AC-001, AC-003, AC-021, AC-023).
- AC-009 and AC-017 with an application built on the released SDK.
- The API/E2E probes of round 2 that expect a waiting switch are of the replaced design (`7c25f89624` names which results no longer count).
