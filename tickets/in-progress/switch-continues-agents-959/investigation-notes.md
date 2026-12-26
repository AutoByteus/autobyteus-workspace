# Investigation Notes — autobyteus-959

## Investigation Meta

- Package: `switch-continues-agents-959`; Task `autobyteus-959`
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/switch-continues-agents-959`, `codex/switch-continues-agents-959`
- Base: `origin/personal` @ `e1f0d68ee4`; finalization target: `origin/personal`
- Bootstrap: done; dependencies installed
- Current solution revision: SR-006
- Authorities read (2026-12-26): `requirements-engineering.md`, `ticket-scope.md`, `reality-check.md`, the templates
- Architecture phase, authorities read (2026-12-26): `design-principles.md`, `DESIGN.md`, `design-examples.md` (Example 9, Case 8), the design template; `TESTING.md` in part
- Status: requirements and architecture phases complete

## Initial Request And Clarifications

The Task's text, with the user's words of 2026-12-26 (requirements, Problem). It leaves one question to the user: the agents that had already stopped at the usage limit.

## Findings

Paths under `autobyteus-server-ts/` unless named. "Read" = by reading the code.

| ID | Finding | Evidence | Established |
| --- | --- | --- | --- |
| E-1 | One stop serves every changed account: Switch, a finished sign-in on an existing account, a reading that finds another identity, Remove. It stops all live runs of the runtime that are on an outdated account, each through its owner, in parallel. It reads "busy" just before each stop and returns only counts. It starts nothing; the next message continues a run, with the hand-over text before it | `src/agent-execution/services/runtime-account-run-stopper.ts`; `src/runtime-management/agent-runtimes/runtime-account-actions.ts`; `runtime-handover` notice | Read; E-3 |
| E-2 | After an update the runs that were busy are woken: reminders are stored, delivered exactly once (by the wake or by the first other input), delegated runs before their delegators, at most 3 at once; closed, stopped and archived runs are skipped. Codex runs are asked for background tasks, at most 1 s | `docs/modules/restart_resume.md`; `src/restart-resume/*` | Read |
| E-3 | The user's switch of 2026-12-26 05:40: at least 4 agents logged `RUNTIME_ACCOUNT_CHANGED` only at their next message | Server log of his app (1.5.21-beta.14), read only | Measured |
| E-4 | A turn that fails at the limit leaves the run loaded with status `error` and a stored failure of kind `usage_limit`, with the account's identity when known. It is not busy. The switch stops it like the others. Continue on its card works after a switch (498 UC-006) and is claimed once per failure | `src/agent-execution/turn-failures/*`, `src/agent-collaboration/execution/services/failed-turn-continuation.ts` | Read |
| E-5 | A delegated run with status `error` counts as quiet and is unloaded after 10 minutes, so a later switch does not see it among the live runs | `DelegatedRunIdleShutdown`, `AUTOBYTEUS_TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_MS` | Read |
| E-6 | A stop cancels messages that still waited in the run's queue. This is the same for every stop of a root | `src/agent-execution/input/agent-run-input-admission-state.ts` `fenceForRootShutdown` | Read |
| E-7 | Texts that ask for a message: `settings.agentRuntimes … note.working`, `mobile.accounts.running.one/other`, in `en` and `zh-CN`; docs `autobyteus-web/docs/settings.md`, `remote_access.md` | `autobyteus-web/localization/messages/*` | Read |
| E-8 | How often the limit is hit: 1 of 13 failed turns in 199 active trace files of the last 10 days (archived parts not scanned) | Scan of the traces, read only | Measured |
| E-9 | An application's standalone run is started again by the stop itself, without input. An application's Team member is only stopped (corrected in SR-003) | `src/agent-execution/services/standalone-agent-run-lifecycle-service.ts:132`; `src/agent-collaboration/execution/backends/configured-agent-execution-handle.ts:238` | Read |

## Persisted Data And State Facts

- `restart-resume/restart-reminders.json`: `{ reminders: [{ root, agentRunId, place, cause, version, restartedAt, interruptedTurn }] }`. The reader is strict: an unknown `cause` makes the whole file invalid. An earlier release that reads a new cause (a downgrade) would lose the pending notices.

## Temporary Diagnostics

Two read-only scripts in `/tmp`, removed. Nothing was changed in the user's app, data or accounts. The architecture phase ran one throwaway prototype (E-14); its patch and test file were removed again.

## Supplemental Artifact Inventory

None.

## Architecture Investigation Findings

Paths under `autobyteus-server-ts/src/` unless named.

| ID | Finding | Evidence | Established |
| --- | --- | --- | --- |
| E-10 | The wake after an update is private to `RestartResumer` (`resumeEntries`, `resumeOne`): order along `delegatedFrom`, 3 at once, checks before and after the restore, post `onlyAsFirstInput`. Only its notice (`reminders.claim`/`settleClaim`, `buildRestartNotice`) belongs to a restart | `restart-resume/restart-resumer.ts:114-203` | Read |
| E-11 | The stopper gets its stop after construction (`bindStop`), because it is built first in the server file and its owners exist last. No run is live before the server listens, so building it late loses nothing | `agent-execution/services/runtime-account-run-stopper.ts:22`, `compositions/build-studio-server.ts:124,399,413` | Read |
| E-12 | One dispatch carries at most one platform notice and the hand-over comes first. A message tagged `platformInputPreface` (the restart notice) cannot carry the hand-over; one tagged `present_as_notice` (Continue's notice) can, and is shown as one row | `agent-execution/domain/agent-run-platform-notices.ts:36`, `agent-run-input-preface-dispatch.ts:15`, `agent-execution/turn-failures/continue-notice.ts` | Read; E-14 |
| E-13 | A failed turn has one owner for "one continue per failure" (`TurnFailureClaims`): claim, then `markContinued` or `release`; `markContinued` also ends a pending switch proposal. After a restart the traces answer it: the next turn begins with a notice of a sender in `CONTINUE_SENDER_IDS` | `agent-execution/turn-failures/turn-failure-claims.ts`, `turn-failure-records.ts:59`, `compositions/run-events-composition.ts` (`onContinued`) | Read |
| E-14 | **Prototype** on the built server with the stand-in Codex program, 3 + 2 cases, all as expected: a working single agent and a working Team lead (root still loaded) were stopped by Switch and continued by a `present_as_notice` post with `onlyAsFirstInput`. Each had one turn, on the new account, with hand-over and notice in one message; one notice row live, one after reload. A message sent right after the Switch went first, with the hand-over, and the automatic one was refused. The Switch answered in 162 ms | Temporary patch of `build-studio-server.ts` and a temporary test derived from `runtime-account-switch-agents.e2e.test.ts` | Run, 2026-12-26 |
| E-15 | A message sent while the old turn still runs (the same instant as the Switch) goes into the old turn or is cancelled with the queue, with its error shown, as at every stop (E-6). The stand-in program cannot take a message into a running turn, so there it failed | E-14's fourth case | Run |
| E-16 | The folder of a run holds `conversation_account.json` `{runtimeKind, conversationId, accountId, identityId?}`, written since 498. No file: an older conversation, or one without an account (provider relay) | `agent-execution/backends/shared/conversation-account.ts` | Read |
| E-17 | A run that is still starting is not in the live list. The Switch does not count it; its start is repeated on the new account with its message | `runtime-account-switch-agents.e2e.test.ts`, "a start that a Switch overtakes" | Read |
| E-18 | `workingAgentsStopped` has one reader, the desktop note. The phone does not ask for it | `autobyteus-web/components/settings/agent-runtimes/AgentRuntimeAccounts.vue:167`, `composables/mobile/useMobileAccounts.ts:183` | Read |
| E-19 | The delegation index has no method that lists all open local runs; `byRun` holds them | `agent-collaboration/delegation/delegation-index.ts` | Read |
| E-20 | 498 checked the Switch with the four real programs behind a network fence with a scripted model, so without anybody's accounts (`API-10-run.sh`), and later with the user's second accounts, signed in by him | `tickets/done/runtime-accounts-498/api-e2e-execution-coverage-report.md`, API-10*, API-13* | Read |
| E-21 | A new sign-in by the same person stops the runs of that account ("however it ended"), but account and identity stay the same, so the old conversation is opened again and there is no hand-over. The Sign in button shows only on a signed-out account | `runtime-management/agent-runtimes/runtime-account-actions.ts:93`, `conversation-account.ts:23`, `AgentRuntimeAccounts.vue:47`; e2e "the same person", `runtime-account-switch-agents.e2e.test.ts:312` | Read; found by ARCH-REV-001 |
| E-22 | A hand-over counts as delivered only by a `user` row. An input shown as a notice writes none, so the hand-over comes again at the run's next start. The notice row's `preface` holds the carried text, and only the hand-over is stored there | `agent-memory/services/runtime-handover-reader.ts:16`, `agent-execution/input/agent-run-input-rows.ts`, `autobyteus-ts/src/agent/message/platform-input-preface-metadata.ts:76` | Read; reproduced by the architecture reviewer (MP-002) |
| E-23 | `RunningAgents.isOutsideCollaboration` answers for live runs only. `createRunFailureFacts` answers owner and folder of stopped ones too | `running-agents.ts:52`, `compositions/run-failure-facts.ts:15` | Read |
| E-24 | The real `agy` 1.6.4 runs on a local model without a sign-in: `agy --settings '{"modelProvider":"gemini"}' -p ...` with `GEMINI_API_KEY=<fake>` and `GOOGLE_GEMINI_BASE_URL=http://127.0.0.1:<port>`, in a throwaway `HOME`. One request, `POST /v1beta/models/<model>:streamGenerateContent?alt=sse`, and the scripted reply came back. Not tried: a tool call, a background command, AutoByteus in between. AutoByteus starts it the same way for a relay key (`runtime-management/antigravity-relay-launch.ts`), but a relay run has no account, so a Switch does not touch it. For a Switch the settings and variables have to come from a wrapper given as `ANTIGRAVITY_CLI_COMMAND`, below the product's own account launch, which removes the key variables; the wrapper answers the sign-in and its status, as 498's adapter did for Grok 2 (API-10g2) | Probe, 2026-12-26, removed again | Run |

### After CRR-002 (SR-005)

| ID | Finding | Evidence | Established |
| --- | --- | --- | --- |
| E-25 | A restart loads only the Agent and Team runs a person started whose entry agent was running, never an Org's units (638 DEC-004). A user's stop writes `terminatedAt` in the run's history row, an archive `archivedAt`; a deleted run has no row; a restart changes neither. A unit of an Org has no row, its Org has. Delegated runs and runs another computer started have rows | `restart-resume/running-run-recorder.ts` (`liveEntryRoots`), `agent-run-service.ts:187`, `team-run-service.ts:321`, `agent-org-run-service.ts:234`, `agent-run-history-catalog-service.ts:128` | Read; E-26 |
| E-26 | **Prototype**, built server, stand-in Codex program: the finder took its roots only from the three history lists and the present Orgs' units. The red case (limit, restart, switch) passed: all five continued, the delegated one too. `runtime-account-switch-agents.e2e` 21 of 21, among them "one the person stopped does not", and with E-28 `...-org-units.e2e` 5 of 5 | Temporary patch of the finder, its composition and `build-studio-server.ts`, removed again; `dist` rebuilt from the committed source | Run, 2026-12-26 |
| E-27 | Cost on the user's own data (counts only, read only): 208 present roots, 0 present Orgs, 42 folders with an account file, no open limit failure; 0.3 s with a script. On the test node 3 ms for 6 roots | Script in `/tmp`, removed | Measured |
| E-28 | With E-26 alone, the two Org agents worked while their Org was not open: `getAgentOrgRootHistory.is_active` was `false`, and the open Org page got no frame about them. With `resolveOrRestore(Org)` before the unit's restore: `true`, 28 frames instead of 4. Two units of one Org were woken at the same time without trouble | Same prototype, with and without one line in `RunWaker` | Run, 2026-12-26 |
| E-29 | A person's Stop of one member (`stopTeamRunMember`; Settings, This agent) stores nothing. A Stop of a whole Team or Org sets `terminatedAt`; the next message to any of its agents restores it and sets it back to `null`. The stop for an account change is another command (`stop_for_account_change`) and reaches none of the three services' Stops | `team-run-service.ts:319,342`; `team-run-history-catalog-service.ts:98`; `agent-org-run-service.ts:223,234`; `flat-team-execution-manager.ts:136`; the first case found by ARCH-REV-003 | Read; E-30 |
| E-30 | **Prototype** on the implemented SR-003, real node, stand-in Codex program. Without the fix, one agent at the limit was started by the switch against the Stop in each of three cases: member stopped; Team stopped, then a message to its lead; Org stopped, then a message to one agent. With the small file: none, and a message to the member still started it. Both whole suites passed with it (29 of 29). Not run: Continue on a stopped member, and a restart in between | Temporary patch and test cases, removed again | Run, 2026-12-26 |

Not verified: that a real Codex ends its background terminals at the Switch. The design does not depend on it: the notice says to check. The API/E2E stage looks at it (AC-002).
