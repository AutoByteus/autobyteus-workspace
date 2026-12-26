# Implementation Handoff

Status: **in progress**. Steps 1–3, 5, 6 of the design's Change Sequence and the DI-01 decision are implemented. **Step 4 waits for autobyteus-97** (not in `origin/personal` at `402992cdf6`; its branch passed code review at `791582d04e`). Code and test commits: `91d6daa465`, `fcab35e747`, `637a28b237`, `1353172609`. Not ready for review yet.

Paths are under the worktree `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-98-configure-switches-running`; `server/` is `autobyteus-server-ts/src/`, `orch/` is `server/application-orchestration/`.

## Upstream Artifact Package

All in `tickets/in-progress/configure-switches-running-98/`.

- Upstream review applicability: independent architecture review selected (Medium, High); Pass at ARCH-REV-005 and, on SR-008, ARCH-REV-006.
- Requirements doc: `requirements-doc.md` (SR-007, approved by the user 2026-12-26; SR-008 adds DEC-014)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-008 current)
- Design spec: `design-spec.md` (SR-008)
- Supplemental task artifacts: none
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework: none. The second round (step 4) started on the Solution Designer's notice that autobyteus-97 is merged.
- autobyteus-97 in `origin/personal` (`3fb004b0a4`) was checked against the design's Current-State Read before step 4: its three facts hold, and "failed, then at rest" is the order reached. No Design Impact.

## Current Implementation Summary

- Save and Reset in an application's Configure write the override and, in the same transaction, one "waiting switch" row per existing conversation (team: per member) whose launch fields the Save changed. Rows live in a new table `__autobyteus_conversation_switches` in the application's `platform.sqlite`.
- Right after the Save the rows are applied, at most four conversations at once. A live agent at rest is stopped, committed and started again in one lane turn, and its binding stays ATTACHED; a start that fails stores the old launch again. A busy agent keeps its row. The REST answer carries `conversationSwitches {switched, waiting, notSwitched[]}`, and Configure says it (computer and phone, English and Simplified Chinese).
- A model picked in a chat is saved in Configure for that agent or team member, and the other conversations follow.
- An open chat of a switched conversation gets a turn end without a turn, so it reads its page again and stays connected. A FAILED binding is no longer read as `ended`.
- DI-01: a single agent's run nobody has spoken in starts like a new one, in every chat.
- A waiting switch is applied by that same operation, at whichever comes first: the run comes to rest (not working and no background task; also after a failed turn), before the application's next input, before a reopen or Continue, and at the start or reload of the application. Shutdown stops following before the runs are quiesced.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: SR-005, SR-006, SR-007, SR-008
- Related architecture-review revision IDs: ARCH-REV-003, ARCH-REV-005, ARCH-REV-006
- Related code-review, API/E2E, delivery revision IDs: N/A
- Triggering finding IDs: N/A

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence: the change stayed inside the named owners; the reasons for High hold (a new stored record, live runs replaced while operations arrive, a changed REST answer, a changed pick). The escalation trigger was not met: no `@autobyteus/application-*` package changed, no existing stored shape changed, no ended Team is started for a Save.
- Selected route: `Code Review` (when complete)
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: see Known Risks

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001, UC-004, UC-005 | Save/Reset switches every existing conversation of the agent, hand-picked ones too | `orch/services/application-orchestration-host-service.ts` → `application-launch-save-service.ts` → `server/application-platform/launch-configuration/application-launch-configuration-service.ts` (override + rows) → `application-run-binding-continuation-service.ts` `applyWaitingSwitches` → `server/agent-execution/services/switch-quiet-run-as-owner.ts` | Implemented |
| UC-002 | Team: only the members whose launch changed | the same, rows per member → `application-execution-scope.ts` `saveMemberLaunch` → `AgentTeamRunManager.updateSelections` | Implemented |
| UC-003 | A working agent finishes, then switches | row kept, counted `waiting`; at rest: `server/runtime-management/domain/observed-run-lifecycle.ts` `AGENT_AT_REST` ← agent and team run reporters → `orch/services/application-run-observer-service.ts` `onAgentAtRest` → `application-run-binding-continuation-service.ts` `applyWaitingSwitches` | Implemented; a background task holds the switch until it ends |
| UC-006 | Cannot switch: old model, reason shown, tried with the next message | `switch-quiet-run-as-owner.ts` (way back); counts and reason; next message: `application-orchestration-host-service.ts` `sendRunInput` → `continuation.beforeInput` (never rejects; the message is taken either way) | Implemented |
| UC-007 | A restart keeps the waiting switch | rows persisted; `application-orchestration-recovery-service.ts` `resumeApplication` → `applyAllWaitingSwitches` (not awaited) | Implemented |
| UC-008, UC-013 | Nobody has spoken: the first message runs on the new model; no lost-session line | `standalone-agent-run-lifecycle-service.ts` `restoreStarted` asks `AgentConversationActivityInspector`; the inspector also counts Model Routing's request to its router | Implemented |
| UC-009 | A pick switches this conversation and is saved in Configure | `switchModel` → `launchSaveService.savePick` (only on `SWITCHED`) | Implemented; see Known Risks (pick taken back) |
| UC-010, UC-011 | No launch difference, no switch | `orch/domain/conversation-switch.ts` | Unit tested |
| UC-012 | Installed applications keep working | binding stays ATTACHED, known events only (`conversationChanged` → turn end) | Implemented |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- New, server: `orch/domain/conversation-switch.ts`, `orch/stores/application-conversation-switch-store.ts`, `orch/services/application-launch-save-service.ts`, `server/agent-execution/services/switch-quiet-run-as-owner.ts`, `standalone-activation-candidate-checks.ts` (moved out of the lifecycle service to keep it under the size limit).
- Step 4: `server/runtime-management/domain/observed-run-lifecycle{,-event}.ts`, the two run reporters, `application-run-observer-service.ts`, `application-run-binding-continuation-service.ts`, `application-orchestration-host-service.ts`, `application-orchestration-recovery-service.ts`, `application-platform/runtime/` (construction order; `stop()` disposes the triggers first).
- Page stream: `application-agent-stream-subscription.ts`, `application-agent-streaming-service.ts`, `application-agent-communication-session.ts` / `-service.ts`, `application-agent-conversation-service.ts`.
- Contract: `autobyteus-agent-presentation-contracts/src/application-conversation-switches.ts` and its tracked `dist/`.
- Web: `composables/useApplicationLaunchSetup.ts`, `utils/application/applicationSaveMessage.ts`, `ApplicationLaunchSetupPanel.vue`, `MobileApplicationConfigure.vue`, `localization/messages/{en,zh-CN}/applications.ts`.
- Sample: `applications/socratic-math-teacher/frontend-src/socratic-tutor-session.ts`.
- Docs: `GLOSSARY.md`, `docs/custom-application-development.md`, `autobyteus-web/docs/applications.md`, server `application_orchestration.md`, `application_communication_model.md`, `run_history.md`, `agent_runtimes.md`, `agent_memory.md`.

## Important Assumptions

- None beyond the design's.

## Known Risks

- **Accepted change from autobyteus-844 (DI-02, DEC-014):** a live agent's switch starts at once, so two picks without a message leave two rows, and a pick taken back starts a new session with a hand-over. A stopped conversation and a team member still take a pick back without trace.
- The plain start was read, not run, for Claude and the other external runtimes.
- On the phone, Configure now stays open after a Save that says something about conversations (the design asks for the message at the agent or team; the screen used to close at once).
- **The at-rest rule is applied literally:** it does not ask why a run came to rest. A stop by the application or in Studio cannot start a stopped run again, because the application's stops drop the observer first and Studio routes an application run's stop to the application host.
- At shutdown, a preClose hook ends native command processes before the triggers are disposed. A background task ending there could start one more attempt; either outcome leaves a consistent state (switched, then stopped by shutdown; or the row stays). No code for it.
- A switch that answers `waiting` although the binding is no longer working is tried once more after 1 s (bookkeeping that lags the status). If that fails too, the next input applies it.
- `application-orchestration-host-service.ts` is at 492 non-empty lines of 500.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Behavior Change
- Reviewed root-cause classification: Missing Invariant
- Reviewed refactor decision: Refactor Needed Now (the live case of `switchAgent`)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A` (DI-01 was, and is decided)
- Notes: —

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in touched files removed: `Yes` (ending an agent's binding for a switch, `renewLostSession`'s account-case question, a `null` branch in the continuation service)
- Dead code found elsewhere: none added
- Shared structures remain tight: `Yes`
- Design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Size guardrails: `Yes`. Largest files after the change: `application-orchestration-host-service.ts` 492 non-empty lines, `standalone-agent-run-lifecycle-service.ts` 467, `application-run-binding-continuation-service.ts` 431; the largest change to one file is 192 lines.
- Deviation from the design's file table: the sample counts `TEXT_DELTA` as well as `TURN_STARTED` as a seen turn, and ignores only a `TURN_COMPLETED` without one (a page that connects during an answer sees no `TURN_STARTED`).

## Persisted Data Transition Check

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows it: `Yes`. The first write creates the table; a reader without it answers no rows; a table that cannot be read is logged and stops neither a message nor the start.
- Migration: none. Deviation: none.

## Environment Or Dependency Notes

- No dependency change. A fresh worktree needs `pnpm -C autobyteus-server-ts prebuild` and `pnpm -C autobyteus-web exec nuxt prepare`; the two SDK `dist/` folders this leaves stay untracked.
- A built test server takes 70–200 s to answer on this machine (HDD, load); e2e files that start several at once can end in `TEST_SERVER_START_TIMEOUT`.
- Six test servers left running by my two phone probe runs (IMP-15) kept using the disk for three hours; I stopped them.
- `test:integration:prepare` and the phone probe's SDK build left untracked `dist/` folders in the worktree (`applications/brief-studio`, application devkit, frontend SDK, backend SDK, SDK contracts). Never commit them.

## Test Impact Plan

Written at `377b379941` (design; base `a7fef927d4`), before any code change; `memory` and `restart-resume` added with the DI-01 decision.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-runtime` | Application orchestration, execution scope, page stream and communication, conversation read | 1, 3, 4 |
| `app-config` | Save and Reset in Configure: stored rows, REST answer, its message in the web | 3 |
| `app-pages` | Configure's texts; the chat of an application during and after a switch | 3 |
| `app-sdks` | The sample application's page changes (`socratic-tutor-session.ts`) | — |
| `runtime-switch` | A new way to switch a live standalone run; a Team member saved for a Save | — |
| `agent-runs` | `StandaloneAgentRunLifecycleService` gets an owner operation and starts an unspoken run plainly; its observer reports a new phase (step 4) | 1, 4 |
| `memory` | The conversation activity inspector counts the router's request (DI-01) | — |
| `restart-resume` | A run nobody has spoken in is started plainly after a restart too (DI-01) | — |
| `teams` | `AgentTeamRunManager.updateSelections` gets a new caller; the team reporter (step 4) | 4 |
| `run-history` | `commitRunRuntimeSwitch` gets a new caller | 4 |
| `streaming`, `orgs`, `collaboration`, `conversation-view`, `phone` | Named by rule 4 (turn ends, run status); `phone` also shows Configure | 4 |
| `web-shell` | English and Chinese texts in `localization/messages` | — |
| `stream-contracts` | A type is added to `@autobyteus/agent-presentation-contracts` (its `dist/` is tracked) | — |
| `others` | Every ticket | — |

Unaffected areas:

- No runtime backend, system prompt or tool set changes: `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `agent-tools`, `mcp-and-tool-lists`, `skills`, `runtime-management`, `llm-providers`.
- No stored data of another feature changes owner or shape; the one new table is read only by application orchestration: `migrations`, `memory-sync`, `work-journal`, `context-files`, `user-files`, `projects`.
- Server composition and startup order do not change (the start trigger is inside application recovery): `server-lifecycle`, `remote-collaboration`.
- Features not touched: `composer`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `agent-definitions`, `agent-packages`, `file-explorer`, `workspaces`, `file-shares`, `terminal`, `app-catalog`, `computers`, `node-access`, `remote-access`, `extensions`, `settings`, `updates`, `ios-app`, `android-app`, `desktop-shell`, `message-gateway`, `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`, `build-release`.

Search (tracked files, `git grep`):

| Name Or Owner | What The Search Was | Tests Found |
| --- | --- | --- |
| `ApplicationRunBindingContinuationService`, `switchConversationModel`, `switchRuntimeInPlace` | owner and method names | `application-run-binding-continuation-service.test.ts`, `application-orchestration-host-service.test.ts`, `application-execution-scope.test.ts`, `application-agent-conversation-switch.e2e.test.ts`, `runtime-switch-failed-attempts.test.ts` |
| A pick ends an agent's binding (replaced) | `TERMINATED` in the switch e2e and unit test | SW-03 and the `status === "TERMINATED"` checks of the switch e2e; the live case of the unit test |
| `ended: true` for a `FAILED` binding (replaced) | `ended` in application and conversation tests | `application-agent-conversation.e2e.test.ts`, `application-agent-conversation-codex-failure.e2e.test.ts`, `application-agent-conversation-service.test.ts` |
| autobyteus-86's sentence (replaced) | the English and Chinese text | `ApplicationLaunchSetupPanel.newConversationsNote.spec.ts`, `MobileApplicationConfigure.spec.ts`, `tests/e2e/phone/mobile-applications-789-cases.mjs` |
| `upsertOverride`, `removeOverride`, `ApplicationLaunchOverrideStore`, the PUT/DELETE answer | owner names and the route | `application-launch-configuration-service.test.ts`, `application-launch-override-store.test.ts`, `application-launch-settings.e2e.test.ts`, `application-owner-actions*.test.ts`, `applicationSetupFixtures.ts`, `useApplicationLaunchSetup.spec.ts` |
| `ApplicationRunBindingStore.deleteBinding` | owner name | `application-run-binding-store.test.ts`, `application-run-binding-deletion.integration.test.ts` |
| `observeAgentRunLifecycle`, `ObservedRunLifecycleEvent` (step 4) | names | `agent-run-lifecycle-observation.test.ts`, `team-run-service.test.ts` |
| Restoring a run nobody has spoken in (replaced) | unit tests that restore from an empty memory folder | `standalone-agent-run-lifecycle-service.test.ts`, `standalone-session-renewal.test.ts`, `agent-conversation-activity-inspector.test.ts`, `agent-run-service.integration.test.ts` (found by running the integration suite: the search had covered unit tests only) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/application-orchestration/application-conversation-switch-store.test.ts` | `app-runtime` | `Add` | REQ-008, data contract | New table |
| `unit/application-orchestration/application-launch-save-service.test.ts` | `app-runtime` | `Add` | REQ-001, 002, 006, 010; AC-005, 006, 012, 013 | Which leaves, which bindings, counts, a pick into Configure |
| `unit/agent-execution/runtime-switch/switch-quiet-run-as-owner.test.ts` | `runtime-switch` | `Add` | REQ-003, 006; AC-006 | The lane steps and the way back |
| `ApplicationLaunchSetupPanel.conversationSwitches.spec.ts` | `app-config` | `Add` | REQ-006; AC-010 | The message after Save and Reset |
| `application-launch-configuration-service.test.ts`, `application-launch-override-store.test.ts`, `application-run-binding-store.test.ts` | `app-runtime` | `Needs Update` | data contract | Rows in the same transaction; the answer's shape; delete removes rows |
| `application-run-binding-continuation-service.test.ts` | `app-runtime` | `Needs Update` | REQ-001, 002, 004, 009 | The live case no longer ends the binding; waiting switches |
| `application-orchestration-host-continuation-entries.test.ts`, `application-execution-scope.test.ts` | `app-runtime` | `Needs Update` | — | Delegation; two new ports |
| `application-agent-stream-subscription.test.ts`, `application-agent-communication-session.test.ts` | `app-runtime` | `Needs Update` | REQ-007; AC-001, 014 | A turn end without a turn |
| `application-agent-conversation-service.test.ts`, the conversation e2e (CONV-03), the Codex failure e2e (CONV-C01) | `app-runtime`, `app-pages` | `Needs Update` | REQ-007; AC-015 | `ended` is no longer said for `FAILED` |
| `application-agent-conversation-switch.e2e.test.ts` | `app-pages` | `Needs Update` | REQ-009, 010 | A pick keeps the binding and saves Configure |
| three `integration/application-backend/*` tests | `app-runtime` | `Needs Update` | — | Constructor gained a port |
| `applications/socratic-math-teacher` page test | `app-sdks` | `Needs Update` | AC-014 | A turn end without a turn changes nothing |
| `useApplicationLaunchSetup.spec.ts`, the two Configure specs, phone cases 789 | `app-config`, `app-pages`, `phone` | `Needs Update` | REQ-005, 006; AC-010 | New sentence and messages |
| `standalone-agent-run-lifecycle-service.test.ts`, `standalone-session-renewal.test.ts` | `agent-runs` | `Needs Update` / `Replace` | REQ-011 | Fixtures get one spoken record; "nobody spoke" now means a plain start |
| `integration/agent-execution/agent-runs/agent-run-service.integration.test.ts` | `agent-runs` | `Needs Update` | REQ-011 | Its restored runs get one spoken record |
| `agent-conversation-activity-inspector.test.ts` | `memory` | `Needs Update` | REQ-011 | The router's request counts |
| `agent-run-lifecycle-observation.test.ts`, `team-run-lifecycle-observer.test.ts`, `team-run-service.test.ts`, `application-run-failure-reporting.test.ts`, `application-agent-account-move.test.ts` (step 4) | `agent-runs`, `teams`, `app-runtime` | `Needs Update` | REQ-003; AC-003 | Lists of told phases gain `AGENT_AT_REST`, after `FAILED` / `WAITING` only |
| `application-run-at-rest.test.ts` (step 4) | `app-runtime` | `Add` | REQ-003; AC-003, 015 | Turn end; a background task outlives the turn; failed, then rest; one Team member at rest while another works |
| `observed-run-lifecycle.test.ts`, the continuation, recovery, host and platform lifecycle tests (step 4) | `app-runtime` | `Needs Update` | REQ-003, 006, 008 | The signal and the four triggers |
| `tests/architecture/others/application-framework-boundaries.test.ts` (step 4) | `others` | `Needs Update` | — | The assembly result gained `bindingContinuation` |
| `application-agent-conversation-switch.e2e.test.ts` SV-01 to SV-05 (step 4) | `app-pages` | `Add` | AC-001, 003, 007, 015 | Waiting, failed, team member, restart, two Saves before a message |
| `application-agent-communication-ws.integration.test.ts`, `application-context-capabilities.integration.test.ts` (step 4) | `app-runtime` | `Needs Update` | — | Their empty `continuation` fake gained `beforeInput`. Found by running the integration folders: the search had not looked for empty fakes |
| All other tests of the picked groups | — | `Still Valid` | — | They assert nothing this changes |

- Selected to run: see Checks Run.

## Checks Run

Environment for every row: Linux 7.0, Node 22, `env -i` with a scratch HOME (`TMPDIR` short, umask 022); scripted runtimes, no keys, no live provider. Evidence is in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `node probes/implementation-switch-at-save.mjs <new folder>` (built server) | before and trial fix: `623f21caa5`; final: `637a28b237` | switch at Save of a bound run, spoken and unspoken | AC-016, REQ-011 | `Pass` | `IMP-01-*` | `IMP-01-probe-final.json`: 16 checks `"result": "Pass"`, `"error": null` (before the change S0, S2, S4 failed) |
| IMP-02 | observation while writing the switch e2e | `91d6daa465` | pick taken back | DEC-014 | `Pass` (accepted behaviour) | `IMP-02-pick-taken-back.md` | rows per switch of a live agent |
| IMP-03 | switch e2e with a restart control | `fcab35e747` | hand-over pending after a restart | FU-002 (pre-existing) | `Pass` (recorded) | `IMP-03-handover-repeated.md` | the control repeats it without any pick |
| IMP-04 | server `typecheck` gate | `1353172609` | server src and tests | — | `Pass` | `IMP-04-server-typecheck.log` | `production errors: 0; test-file errors: 760 in 261 files (baseline 760 in 261 files)` |
| IMP-05 | `vitest run tests/unit` (server: the `tests/unit` folder only; the rest of `test:unit` is IMP-17) | `637a28b237` | server units | all | `Pass` (two file-watcher tests fail in the whole run and pass alone) | `IMP-05-server-unit.log` | `Tests  2 failed \| 11080 passed`; rerun `Tests  10 passed (10)`; the machine's inotify limit (`EMFILE`) |
| IMP-06 | `vitest run tests/integration` (server, whole); then `test:integration:prepare` and the failed files | `637a28b237`; rerun with `1353172609` | server integration | all, REQ-011 | `Pass` | `IMP-06-server-integration.log` | whole run `26 failed \| 590 passed` (no package build, three restore fixtures, two 5 s timeouts); rerun `Tests  61 passed (61)` |
| IMP-07 | web `typecheck` gate | tree committed as `91d6daa465` | web | — | `Pass` | `IMP-07-web-typecheck.log` | `test-file errors: 84 in 34 files (baseline 84 in 34 files)` |
| IMP-08 | web whole Nuxt suite | `462e126f58` | web | REQ-005, 006 | `Pass` but for one base failure | `IMP-08-web-suite.log` | `server-setting-descriptions-catalog` is the one failed file (red on base, FU-910-08) |
| IMP-09 | sample app tests | tree committed as `91d6daa465` | `applications/socratic-math-teacher` | AC-014 | `Pass` | `IMP-09-sample-app.log` | `Tests  28 passed (28)` |
| IMP-10 | e2e `applications/app-pages`, `app-config` (built server); files that hit the server start limit rerun in smaller sets; final switch e2e alone | `91d6daa465` to `fcab35e747` | Configure, application chat, switch at Save and by pick | UC-001, 002, 005, 009, 012 | `Pass` | `IMP-10-e2e-applications.log` | `e2e-rest-3`: `32 passed (32)`; `e2e-switch-5`: `12 passed (12)`; gated Claude and Codex-failure files skipped |
| IMP-11 | built-server restart-resume, agent-runs, runtime-switch, turn-failure files | `91d6daa465` to `637a28b237` | runs restored, switched and handed over | REQ-003, 011 | `Pass` | `IMP-11-e2e-restart-and-switch.log` | every `TEST_SERVER_START_TIMEOUT` and the one model-list failure (no `claude` on PATH) passed on rerun; `e2e-members`: `5 passed (5)` |
| IMP-12 | usage-limit switch e2e (`RUN_USAGE_LIMIT_SWITCH_E2E=1`) | `fcab35e747`; UL-19 on `637a28b237` | application-owned usage-limit picker | DEC-005, UC-009 | `Pass` | `IMP-12-e2e-usage-limit.log` | 32 passed in `e2e-runs-2`, UL-19 `1 passed` in `e2e-ul19` |
| IMP-13 | catalog, contract-dist, licensing, artifact hygiene, web guards, secret gate, `check:module-cycles --ticket` | `91d6daa465` | repository gates | — | `Pass` | `IMP-13-gates.log` | cycles: `new reciprocal folder pairs: 0`; 3 membership findings, see below |
| IMP-14 | rendered check of Configure on the computer (real page, built server, probe-owned Nuxt; the Reset answer's counts injected) | `637a28b237` | `ApplicationLaunchSetupPanel.vue`, texts | REQ-005, 006 | `Pass` | `IMP-14-desktop-*` | green "1 conversation switched." and amber full message, English and Chinese |
| IMP-15 | rendered check on the phone (production `/mobile` bundle; the Save answer's counts injected) | `637a28b237` | `MobileApplicationConfigure.vue` | REQ-005, 006 | `Pass` | `IMP-15-phone-*` | `"sideways": 0`, `"en-closed": true`; MSP-86-1 itself passed in the same run |
| IMP-16 | the other scripted server e2e files of `agent-runs`, `run-history`, `restart-resume` and `memory` (26 files) | `1353172609` | runs restored, read and searched | REQ-011 | `Pass` | `IMP-16-e2e-run-restoring-groups.log` | `22 passed \| 3 skipped` of 26 files; `removed-skill-access-mode-history` exceeds its own 120 s (two server starts) and passes in 137 s in a copy with longer limits |
| IMP-17 | `vitest run tests/app-data-migrations tests/architecture tests/agent-work-journal tests/release`; then the three failed files and `tests/unit/application-agent-streaming` alone | `e10d51c1db`; rerun `850ed4bb66` | migrations, architecture rules, work journal, release scripts | all | `Pass` after one fix | `IMP-17-server-other-unit-folders.log` | whole run `2 failed \| 1094 passed` and one suite: the addressing-boundaries test read a line I had changed (fixed in `850ed4bb66`), two time limits on a busy disk; rerun `Tests  66 passed (66)` |
| IMP-18 | server `test:unit` (all four folders) | `bed77ac15d` | server units, migrations, architecture, work journal | all | `Pass` | `IMP-18-server-test-unit.log` | `Tests  12378 passed \| 10 skipped`, `Test Files  1350 passed \| 5 skipped` |
| IMP-19 | server `typecheck` gate | `360ab04319` (later: one test line removed) | server src and tests | — | `Pass` | `IMP-19-server-typecheck.log` | `production errors: 0; test-file errors: 760 in 261 files (baseline 760 in 261 files)` |
| IMP-20 | web `typecheck` gate on the merged tree | `dd13c17017` | web | — | `Pass` | `IMP-20-web-typecheck.log` | `test-file errors: 84 in 34 files (baseline 84 in 34 files)` |
| IMP-21 | switch e2e (built server); `-t "TM-01"` again after the last test edit | `360ab04319`; `bed77ac15d` | Save and pick against busy, failed, restarted, unspoken-on-the-new-runtime conversations, over the page's chat socket | AC-001, 003, 007, 015; DS-005, DS-006 | `Pass` | `IMP-21-e2e-switch.log` | `Tests  17 passed (17)`, with `SV-01` to `SV-05` |
| IMP-22 | the IMP-03 restart control again | `dd13c17017` source | hand-over after a restart, with autobyteus-959 | FU-002 | `Pass` | `IMP-22-handover-settled.md` | `TMP98 control {"handOver":false,"rows":1}` (was `true`) |
| IMP-24 | server integration: the application, run-history, agent, team, org, collaboration, memory, restart-resume, tool-list and runtime-execution folders, and the other files that import application or run-lifecycle code | `bed77ac15d`; the two fakes `50c9a4f422` | the integration suites reached by step 4 and the merge | all | `Pass` | `IMP-24-server-integration.log` | first run `2 failed \| 230 passed` (the two fakes), rerun `3 passed (3)`, the others `87 passed (87)` |

Module-cycle findings (disposition): the new server files join the existing large cyclic group only through type imports back to their owners (value imports are leaves); the folder edges `application-orchestration -> agent-execution`, `application-platform/execution -> runtime-management` and `application-platform/launch-configuration -> application-orchestration/domain` are in the design's ownership direction and add no reciprocal pair. No change needed.

- IMP-04 to IMP-07, IMP-13 and IMP-17 are the first round's results; IMP-18 to IMP-25 repeat them where step 4 or the merge reached them. IMP-08, 09, 14, 15 stand (no web, sample or Configure-page source changed after them on this ticket's side or in the base).
- Not run, and why: live Codex, Claude and AGY runtimes (gated; left to API/E2E); `platform-notice-identity.e2e` (needs live Claude); a browser look at the header of an open chat following a Save (the socket events and the page read are checked; the released chat's redraw is not changed here); other workspaces' suites (`autobyteus-ts` and the web's own are untouched by step 4).
- Base merged this round: `Yes`, `origin/personal` `5712e96675` (autobyteus-97, autobyteus-959) as `bc19279c48`.

### Rerun plan after the merge

- Merge commit `bc19279c48`; validated before it: `e10d51c1db`, with `850ed4bb66` for the one fix after it.
- Own: 75 files (`a7fef927d4..99dc923cfd`). Incoming: 274 files (`99dc923cfd..bc19279c48`). No lockfile, Prisma, migration or test-setup change incoming.
- Both: `GLOSSARY.md`, five server module documents, `application-run-access.ts` and `docs/custom-application-development.md`. The last is the only conflict: both rules kept; 97's "A failed run can work again" also names a conversation switched to another runtime or model.
- Cheap gates: IMP-19, IMP-20, IMP-23.
- Both, own and incoming: covered by the whole `test:unit` (IMP-18), the integration folders (IMP-24) and the end-to-end files (IMP-21, IMP-25). The whole unit set and not a selection: step 4 changes the run lifecycle signals and the application platform's wiring on top of 274 incoming files, so the reach cannot be bounded reliably.
- Stands: the web suite, the sample application's tests and the rendered checks.

## Frontend Rendered-Result Check

- Affected surfaces / journeys: an application's Configure on the computer and the phone: the standing sentence, and the message after Save or Reset.
- References: requirements REQ-005 and REQ-006; design "Configure's message".
- Reviewed: `ApplicationLaunchSetupPanel.vue`'s message line and colours, the phone's slot sections, the existing en and zh-CN application texts.
- Surface used: the real pages served by a built server, driven by the project's probes (`test:e2e:application-configuration`, `test:e2e:mobile-shell --cases=MSP-86-1`) with a temporary block that was not committed. The counts in the answer were injected, so each message could be shown without arranging its conversations.
- Inspected on the computer: all switched (green) and switched, waiting and refused together (amber), English and Chinese, 1440 px. No wrapping or alignment fault (IMP-14).
- Inspected on the phone: the same two messages at 390 and 360 px, English and Chinese: the message sits under its agent or team, wraps without sideways scroll, the save bar is gone, Configure stays open and Back closes it (IMP-15).
- Issues found and corrected: none in the rendered result.
- Not verified: a message produced by real waiting and refused switches in the rendered page (the server's counts are covered by the unit and e2e tests).

## Downstream Coverage Hints / Suggested Scenarios

- Save while a real Codex or Claude agent runs a background task: the switch must wait for the task, then happen by itself.
- Save while an agent works, then watch its open chat: the running answer completes on the old model, then the header names the new one without a reload.
- A Save on an application's agent at rest, with real Codex and Claude: the new runtime starts with no input, the open chat shows the new model, the next message is answered. Only scripted runtimes ran here, and people use these two.
- Another model of the same runtime (no row) and another runtime (one row and the hand-over): both are ordinary picks in Configure.
- A conversation nobody has spoken in on Claude (an application opens the chat, the user saves another model, then writes): the plain start was read, not run, for external runtimes.
- A runtime that is signed out, chosen in Configure: the conversation stays on its old model and Configure names the reason; the next Save after signing in switches it.
- The phone: Save in an application's Configure with a conversation to switch, read the message, go back to the application.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The requirement's acceptance criteria on a built node with real runtimes and a real browser (AC-001 asks for the web app and Chrome); this round used scripted runtimes.
- A switch that waits for a real background task of Codex or Claude to end.
