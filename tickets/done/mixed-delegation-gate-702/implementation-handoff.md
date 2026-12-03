# Implementation Handoff — mixed-delegation-gate-702 (autobyteus-702)

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/mixed-delegation-gate-702`, branch `codex/mixed-delegation-gate-702`, base `origin/personal` @ `f50a80e57e`. Code commit `c85c60874a` (unchanged in IR-002); documents and evidence in the latest commit on the branch (the handoff message names it).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: direct route (Medium/Low), no architecture review. IR-001 ended in a `Design Impact` (AC-010 for UC-002, M-C), decided by the Solution Designer in SR-002 / DEC-007 (option b); IR-002 records it (documents only), so `get_handoff_rules` → `/api_e2e_engineer`
- Requirements doc: `tickets/in-progress/mixed-delegation-gate-702/requirements-doc.md` (SR-001)
- Investigation notes: `tickets/in-progress/mixed-delegation-gate-702/investigation-notes.md`
- Solution revision record: `tickets/in-progress/mixed-delegation-gate-702/solution-revision-record.md` (SR-001)
- Design spec (required on every route): `tickets/in-progress/mixed-delegation-gate-702/design-spec.md` (SR-001)
- Supplemental task artifacts: Collaboration Model §2.3 (CM-1..CM-13); 701's IMP-02 (base red of the same pattern, in the 701 delivery archive); `follow-ups.md` (FU-001)
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial)

## Current Implementation Summary

The 935-line suite is replaced by two files on 701's helper, under the Collaboration Model:

- **`tests/e2e/runtime/mixed-task-delegation.e2e.test.ts`** (154 lines) holds UC-001 and UC-004, per runtime.
- **`tests/e2e/runtime/mixed-task-delegation-approval-and-team.e2e.test.ts`** (225 lines) holds UC-002 per runtime and UC-003 on Claude.
- **The delegator** is always a standalone Claude agent (haiku, `api-key` mode on the test vault, throwaway `CLAUDE_CONFIG_DIR`). It delegates to a catalog worker whose default launch is the runtime under test.
- **Each runtime has its own gate:** `RUN_CLAUDE_E2E`, `RUN_CODEX_E2E`, `RUN_DEEPSEEK_E2E`. A skipped case names its reason in its title.

The cases:
- **UC-001:**
  - the copy replies on the delegator's stream (`INTER_AGENT_MESSAGE`);
  - it goes offline 58–90 s after its quiet streak began;
  - an unrelated standalone run's `send_message_to` by the copy's run ID is refused with `TARGET_AGENT_RUN_NOT_ACTIVE`, and the copy has no non-offline status for 5 s after;
  - the delegator's message by run ID wakes the copy, which replies `RECALLED <its recall code>`.
- **UC-004:**
  - the delegator is stopped (`terminateAgentRun`) while the copy is idle, and the copy's status does not change in the 10 s after;
  - the copy then idles out on its own grace period;
  - a message on the delegator's stream restores the delegator, whose message by run ID wakes the copy with its recall code.
- **UC-002:**
  - the delegator runs with `autoExecuteTools: false`;
  - the copy's first tool call that asks for approval is held for grace + 15 s, with no `offline`;
  - the call is then approved, along with the later ones, and the copy's message reaches the delegator.
  - The held call depends on the runtime. Claude allows a run's enabled Agent Tools without asking (`agent_tools_enabled`), so its copy writes a file with its native Write. Codex and AutoByteus ask for their Agent Tools: Codex for `send_message_to`, AutoByteus for its tool search first.
- **UC-003:**
  - the copy is a catalog Team (`lead` coordinator with `delegate_task`, and `mate`), each member with its own default launch;
  - the coordinator messages `mate`, delegates a grandchild (a catalog agent with its own default launch) and acks;
  - the Team goes offline as a whole: every member that was live goes offline after its last busy status, at most 5 s apart, one grace period after the Team went quiet;
  - the delegator's message to the coordinator's run ID wakes it, with the recall code;
  - after the second shutdown, the grandchild's message to the coordinator by run ID wakes it, and the message is in the coordinator's own stored conversation (`getTeamMemberRunProjection`).

**Helper extensions** (`delegated-copy-live-gate.ts`, 325 lines; the same capability, with options):
- `worker.team` for a Team copy: `copyRunId` is the coordinator, plus `copyTeamRunId`, `copyAgentRunIds` and `copyRecord`;
- `delegator.autoExecuteTools: false` (the delegator approves its own, test-dictated calls);
- `sendToDelegator`;
- `statusesOf(agentRunId)` and `subscribeStatuses(kind, runId)` for any run;
- `approveCopyTool`, `denyCopyTool` and `approveLaterCopyTools`;
- `startStandaloneAgent` and `openAgentStream`, the same pieces for a run that is not a copy (the delegator, the unrelated sender, the grandchild's stream).
- `LiveStatus` gains `agentRunId`. 701's two gates are unchanged and typecheck.

**Shared file setup:** `tests/e2e/helpers/mixed-delegation-live.ts` (155 lines):
- the runtime gates and their skip reasons;
- one server per file, with the vault, the Claude CLI and the 60 s grace period;
- each runtime's launch: Codex `gpt-6.1-terra` at medium; AutoByteus with DeepSeek's catalog `deepseek-v4-flash`;
- worker instructions, and reads of inbound messages and tool outcomes;
- the quiet-streak start and the receipts.
- The Codex gate refuses unless `CODEX_HOME` is set and is not `~/.codex`.

**Doc:** `docs/modules/codex_integration.md` Validation Notes (701 FU-005) now say what the suite proves, its gates and credentials, which runtimes were run, and that LM Studio was not run and why.

- Implementation cycle: `Rework` (IR-002: records SR-002 / DEC-007; documents only, no code change and no run)
- Implementation revision record: `tickets/in-progress/mixed-delegation-gate-702/implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Verdict Per Runtime (REQ-008, AC-011)

**The delegated-copy path works today on Claude, Codex and the AutoByteus runtime** (merged base `f50a80e57e`, product unchanged). Every case each runtime runs is green:

| Runtime (model) | UC-001 reply, idle shutdown, refused unrelated wake, wake by the delegator | UC-004 delegator stop stops nothing; restored delegator wakes the copy | UC-002 a copy waiting for approval is not shut down | UC-003 Team copy as a whole; grandchild wakes its coordinator |
| --- | --- | --- | --- | --- |
| Claude (haiku) | Works (IMP-02): offline 60.5 s after quiet; refused `TARGET_AGENT_RUN_NOT_ACTIVE`; woke in 4.7 s with `RECALLED <code>` | Works (IMP-02): no status change in 10 s after the stop; offline 60.5 s after quiet; woken in 5.4 s | Works (IMP-12): Write held 75.1 s, no status change; reply 1.3 s after approval | Works (IMP-06): both members offline 0.65 s apart, 61.8 s after the Team was quiet; woken with its recall code; grandchild's message in the woken coordinator's conversation 5.1 s after it was sent |
| Codex (`gpt-6.1-terra`, medium) | Works (IMP-07): offline 60.1 s; refused; woke in 8.7 s | Works (IMP-07): unaffected by the stop; offline 60.1 s; woken in 9.9 s | Works (IMP-10): `send_message_to` held 75.0 s; delivered 57 ms after approval | Not run on Codex (Claude only, by design) |
| AutoByteus (`deepseek-v4-flash`) | Works (IMP-13): offline 60.0 s; refused; woke in 2.1 s | Works (IMP-13): unaffected; offline 60.0 s; woken in 5.6 s | Works (IMP-11): `search_tools` held 75.1 s; reply 1.1 s after approval | Not run (Claude only) |
| LM Studio | Not run (DEC-002): a run would load `qwen3.6-35b-a3b` into the owner's LM Studio; it needs the owner's OK to load it just-in-time and unload it after | Not run | Not run | Not run |

**Shown able to fail** (AC-010, mutations on Claude, each reverted):
- M-A red (IMP-14);
- M-B red (IMP-15);
- M-D red (IMP-19);
- M-E red (IMP-20);
- **M-C stays green** (IMP-16 to IMP-18). Decided in SR-002 / DEC-007 (option b): UC-002's ability to fail rests on its red on the base, by reading, like every case (the Task's bar is "a mutation or red-on-base"), and on its `offline` observation, the same read M-A, M-D and M-E turned red. The three layers are defense in depth, not a defect: no follow-up. IMP-16..18 stay as the evidence of the finding.

### IR-001 Design Impact (decided in SR-002 / DEC-007, option b): AC-010 for UC-002 (M-C) — "pending approval is work" is held by three layers

- **What the design asked:** a temporary mutation that makes pending approval no longer count as work turns UC-002 red (AC-010; the design leaves the owning line to the implementer and calls a green mutation a Design Impact).
- **First M-C:** arm the idle timer on `TOOL_APPROVAL_REQUESTED`, and drop the termination guard's active-turn check (`IMP-16-M-C-first.diff`). UC-002 stayed green (IMP-16).
  - Logged (IMP-17): the canonical `AGENT_STATUS running` that `LifecycleStatusEventTransformer` puts before the next event (`TOKEN_USAGE_UPDATED`) cancels the timer at once.
  - Layer 1: a turn waiting for approval reports `running`, and `DelegatedRunIdleShutdown.watch` cancels on it (`delegated-run-idle-shutdown.ts:48-51`).
- **Revised M-C:** the watch also stops cancelling while an approval is pending (`IMP-18-M-C-revised.diff`). The idle check now fires while the approval waits and logs `dispatch=false interrupt=false turn=IDENTIFIED pending=false`.
  - Layer 2, the termination guard's `activeTurn.kind !== "NONE"` (`agent-run-termination.ts:80`), is bypassed by the mutation.
  - Layer 3 still refuses: `tryQuiesceIfAlreadyQuiescent` needs no unresolved input (`agent-run-input-admission-state.ts:393-396, 507-509`), and the delegated Task's input stays unresolved until its turn ends. UC-002 stayed green (IMP-18).
- **So:** no approval-specific mutation can make UC-002 red. Only a mutation that lets an in-flight turn be shut down (all three layers) could, and that is no longer the asserted rule. Its settle step also refuses unresolved input (`agent-run-input-admission-state.ts:431-433`, it throws).
  - This is not a gate defect: UC-002 asserts the observable rule (no `offline` while waiting, IMP-10/11/12).
  - It is not a product defect: the rule holds.
- **Options for the Solution Designer:**
  - (a) Accept a broad mutation: no cancel while an approval is pending, no active-turn guard, and the input admission reported quiescent while an approval is pending. It proves that UC-002 sees a shutdown during a waiting turn. It may fail at the settle step instead of shutting down cleanly, and it is a "turn in flight is work" mutation, not an approval one.
  - (b) Restate AC-010 for UC-002: its ability to fail is shown by the same `offline` observation that M-A/M-D/M-E prove the cases read, plus the recorded three-layer finding (IMP-16 to IMP-18) instead of a red run.
  - (c) Keep AC-010 and treat the redundancy as a design question for the product (why three owners for one rule), outside this test-only ticket.
- **What I did and didn't do (IR-001):** I ran no mutation beyond the two M-C attempts.
- **SR-002 / DEC-007 decision: option (b).** (a) was not taken: it mutates three places and may throw at settle, so it would test the mutation, not the gate. No run was made for this decision (IR-002 is documents only).

## Removed Assertions And Why (REQ-006, AC-009)

| Removed | Why | Replaced by |
| --- | --- | --- |
| Team root with `/${runtime}_worker` members, delegated to by its coordinator (`startTeam`, `defineTeam`, `memberConfig`) | Refused by CM-1 (no delegation inside one's own Team) | A standalone delegator delegating to catalog workers (701's helper, REQ-001) |
| Waits for `TASK_EXECUTION_STARTED` | Nothing emits it since autobyteus-461 | The copy found in the delegator's `runTree` |
| `rootTeam.taskExecutions` in the root's stored tree, and "no task-record files" | CM-8: the delegating run stores nothing about its delegated runs | The run tree read through `runTree` (built in memory from the Task entries) |
| `getTeamRunExecutionCheckpoint.hasOpenExecutionWork` / `getAgentOrgExecutionCheckpoint` | Asked of the Team/Org root that no longer holds the copies | The copy's own statuses (`/ws/run-status`) |
| LIVE-005 "stopping the root stops every child" | CM-7: stopping a delegating run stops nothing it delegated to | UC-004 |
| Replies read as `TEAM_COMMUNICATION_MESSAGE` on a Team stream | The copy is not in the delegator's Team; a reply is read on the receiver's own stream (TESTING.md Rule 12) | `INTER_AGENT_MESSAGE` on the delegator's stream |
| `normalizeOrgFrame`, `startOrg` (Org-root LIVE-003) | The Org root was only a host for the Team copy and grandchild; the delegator's root kind is covered by the scripted `task-copy-idle-lifetime` | UC-003 with a standalone delegator |
| `expectNoRetiredTaskSurface` (`TASK_DELEGATION_EVENT`, `submit_task_result`, `review_task_result`), `SYSTEM_TASK_NOTIFICATION` counts | No current reader: these tools and events were removed, and unit tests own tool lists | — |
| `toolResult`, `callToolVia`, `waitForMessageAfter`, `invocationId`, `readRootTree` | Team-root plumbing | Helper reads (`toolOutcome`, `inboundMessage`, `until`) |
| The all-three-at-once gate and the LM Studio default model | Each runtime runs on its own; LM Studio would load a model into the owner's LM Studio (DEC-002) | Per-runtime gates |
| `CODEX_APP_SERVER_APPROVAL_POLICY=untrusted` | Not needed: a Codex run with manual approval asks for its Agent Tools (IMP-10 ran without it) | — |

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `Low`
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: test code and one doc section only (`git diff --stat f50a80e57e c85c60874a`); `git diff f50a80e57e c85c60874a -- autobyteus-server-ts/src` is empty; the mutations were temporary and reverted.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Direct API/E2E` (IR-001's Design Impact went to the Solution Designer and was decided in SR-002 / DEC-007)
- Lightweight implementation self-review completed for the direct route: `Yes`. Checked:
  - no case assertion in the helper;
  - each file is under 500 lines;
  - every wait is a bounded, labelled condition wait (`until`). The fixed waits are only the AC-003 5 s and AC-008 10 s observation windows and UC-003's 5 s settle after the coordinator's offline;
  - cleanup closes sockets, stops the runs (Team runs by their team run ID) and deletes the definitions (Team definitions too);
  - no credential in any log, receipt or evidence (grep of `evidence/`);
  - 701's gates typecheck.
- New design impact or escalation trigger: `None` open. IR-001's Design Impact (AC-010 for UC-002, M-C) was decided in SR-002 / DEC-007: option (b).
  - ASM-001 held: each copy's launch has `autoExecuteTools: false` (IMP-09, IMP-10, IMP-11, IMP-12).
  - ASM-002 held: the grandchild was delegated by the Team copy's coordinator, on its own default launch (IMP-06).
  - No red on unmutated code had a product cause.
  - The first M-C stayed green from a wrong mutation point (IMP-16, IMP-17); the revised M-C stayed green too (IMP-18): the Design Impact.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | Copies made through catalog delegation | Helper `startDelegatedCopy` (Agent and Team) | AC-001 checked by the helper in every case (tree row, delegator, runtime) |
| BEH-002 | Idle shutdown; wake by the delegator with conversation | Product `DelegatedRunIdleShutdown`; case UC-001 | Green on all three runtimes; M-A red |
| BEH-003 | Unrelated message refused, wakes nothing | Product `CrossRunMessageDelivery` / router; case UC-001 | Green on all three runtimes; M-B red |
| BEH-004 | Pending approval is work | Product watch and termination guard; case UC-002 | Green on all three runtimes; M-C green twice (IMP-16, IMP-18): three-layer defense in depth; ability to fail by base red and the `offline` read (SR-002 / DEC-007) |
| BEH-005 | Team copy idles out as a whole; grandchild wakes its delegator | Product `DelegatedTeamIdleShutdown`; case UC-003 | Green on Claude; M-D red (IMP-19) |
| BEH-006 | Delegator's stop stops nothing; restored delegator wakes the copy | Product (CM-7); case UC-004 | Green on all three runtimes; M-E red (IMP-20) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-server-ts/tests/e2e/runtime/mixed-task-delegation.e2e.test.ts` (rewritten)
- `autobyteus-server-ts/tests/e2e/runtime/mixed-task-delegation-approval-and-team.e2e.test.ts` (new)
- `autobyteus-server-ts/tests/e2e/helpers/delegated-copy-live-gate.ts` (extended)
- `autobyteus-server-ts/tests/e2e/helpers/mixed-delegation-live.ts` (new)
- `autobyteus-server-ts/docs/modules/codex_integration.md` (Validation Notes)
- `autobyteus-server-ts/typecheck-baseline.json` (967 → 965: the old suite's two errors are gone)

## Important Assumptions

- **Pre-start `offline`:** `/ws/run-status` answers a copy `offline` until its run is observed (701). Every check reads statuses from a later mark: the reply, the probe, the stop.
- **UC-003's received-message check:** the coordinator's own stored conversation is read for the grandchild's token. Only that message carries it. The coordinator's relay to the delegator is recorded, not required: haiku did not relay it in IMP-04 or IMP-06.

## Known Risks

- **Model compliance:** the cases depend on models making the exact calls asked (`send_message_to` with exact JSON). Failures name the last frames and the copy's timeline.
- **AGY:** not a runtime here (the out-of-scope AGY models belong to autobyteus-706).
- **Codex auth link:** Codex runs with a throwaway `CODEX_HOME` that links the login's `auth.json`. A token refresh by Codex writes through the link, as for every Codex live suite (TESTING.md).
- **701's gates:** their helper changed (options added, the delegator now made by `startStandaloneAgent`). Their behavior is meant to be identical and they typecheck, but they were not rerun live here.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix` (test)
- Reviewed root-cause classification: `Legacy Or Compatibility Pressure`
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now` (the rewrite)
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: the split is by case group. The file-level setup shared by both files lives in `mixed-delegation-live.ts`, which the design spec did not name: two files need the same server, gates and reads (Principle 11), and the helper must stay free of case concerns.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No` (table above)
- Dead code in the touched files and modules removed (Core Principle 7): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (helper 325, setup 155, file 1 154, file 2 225 lines)
- Notes: —

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- **Runs:** every live run was one at a time on macOS (Darwin 25.5.0), node 22.21.1, codex-cli 0.173.0, under `env -i` with the allowlist `PATH HOME USER LOGNAME TMPDIR AUTOBYTEUS_TEST_VAULT`, plus the gates and `MIXED_DELEGATION_E2E_EVIDENCE_DIR`. Codex runs also had `CODEX_HOME=/tmp/t702/codex-home`, a throwaway folder whose only content from me is a link to `~/.codex/auth.json` (checked for existence, never read).
- **Start load:** the runner read the 1-minute load itself and refused to start above 40. `uptime` before and after is in each evidence header.
- **Untouched:** nothing of the user's `~/.claude`, `~/.codex` config, LM Studio models, app, data, nodes or Docker.
- **Lost setup logs:** another team's `rm -f /tmp/*.log` removed my loose setup logs (install, prebuild, an early typecheck). They held no case result. Every run's log is in `/tmp/t702/` (a folder) and was copied into `evidence/` right after the run. The typecheck was rerun into evidence (IMP-01).

## Checks Run

Each live run: one at a time, under `env -i` with the allowlist (Environment notes), started only at a 1-minute load of 40 or less (the runner refused otherwise); the header of each evidence log has the command, tree and `uptime` before/after. Environment for all: macOS Darwin 25.5.0, node 22.21.1; the delegator is Claude haiku in `api-key` mode. Each run's receipts sit next to its log as `IMP-NN-…-uc-00N-<runtime>.json`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | `c85c60874a` | load 40.08 after | helper, setup, both files; whole server | AC-012 | Pass | `evidence/IMP-01-typecheck.log` | `[typecheck] PASS`; `965 in 296 files (baseline 965 in 296 files)` |
| IMP-02 | file 1 (`mixed-task-delegation.e2e.test.ts`), `RUN_CLAUDE_E2E=1` | = `c85c60874a` for the files it exercises | load 19.87 → 25.52 | helper, setup, file 1 | AC-001..004, AC-008 (claude) | Pass | `evidence/IMP-02-claude-uc001-uc004-green*.{log,json}` | `Tests  2 passed | 4 skipped (6)`; receipts `quietToOfflineMs` 60474 / 60470, `changedByStop: []`, `RECALLED RECALL_CLAUDE_…` |
| IMP-03 | file 2 (`mixed-task-delegation-approval-and-team.e2e.test.ts`), `RUN_CLAUDE_E2E=1` | tree before the UC-002/UC-003 fixes | load 25.32 → 25.25 | file 2 | AC-005, AC-006, AC-007 | Fail (test defect) | `evidence/IMP-03-claude-f2-red-hold*` | `expected 74998 to be greater than or equal to 75000` (setTimeout 2 ms early; the hold is now a condition wait) |
| IMP-04 | file 2 (`mixed-task-delegation-approval-and-team.e2e.test.ts`), `RUN_CLAUDE_E2E=1` | tree before the fixes | load 37.26 → 40.42 | file 2 | AC-007 | Fail (test defect) | `evidence/IMP-04-claude-f2-red-relay*` | `waiting for the coordinator, woken by the grandchild, relays its report` (haiku did not relay; it woke: `initializing` 22:25:17Z) |
| IMP-05 | file 2 (`mixed-task-delegation-approval-and-team.e2e.test.ts`), `RUN_CLAUDE_E2E=1` | tree before the fixes | load 25.54 → 51.28 | file 2 | AC-006 | Fail (test defect) | `evidence/IMP-05-claude-f2-red-latest*` | second shutdown: the unrestored mate's `latest: null` (read since the mark); product facts right |
| IMP-06 | file 2 (`mixed-task-delegation-approval-and-team.e2e.test.ts`), `RUN_CLAUDE_E2E=1` | UC-003 = `c85c60874a`; its UC-002 superseded by IMP-12 | load 31.10 → 41.85 | helper (Team worker), file 2 | AC-006, AC-007 (claude); ASM-002 | Pass | `evidence/IMP-06-claude-uc002-uc003-green*` | UC-003 receipt `offlineSpreadMs` 653, `quietToOfflineMs` 61803 / 60576, `RECALLED RECALL_TEAM_…`, `receivedAfterMs` 5061, `grandchildLaunch: claude_agent_sdk` |
| IMP-07 | file 1 (`mixed-task-delegation.e2e.test.ts`), `RUN_CODEX_E2E=1 CODEX_HOME=<throwaway>` | = `c85c60874a` for file 1 | load 37.31 → 37.76 | file 1 on Codex | AC-001..004, AC-008 (codex) | Pass | `evidence/IMP-07-codex-uc001-uc004-green*` | `Tests  2 passed`; `copyRuntimeKind: codex_app_server`, `quietToOfflineMs` 60051 / 60050, `RECALLED RECALL_CODEX_…` |
| IMP-08 | file 2 (`mixed-task-delegation-approval-and-team.e2e.test.ts`), Codex | tree before the ASM-001 diagnostics | load 37.52 → 48.94 | file 2 on Codex | AC-005 | Fail (test defect) | `evidence/IMP-08-codex-uc002-asm001.log` | `ASM-001 does not hold on codex: the copy ran send_message_to without approval` |
| IMP-09 | file 2 (`mixed-task-delegation-approval-and-team.e2e.test.ts`), Codex (diagnostic) | tree with the diagnostics | load 29.07 → 26.52 | file 2 on Codex | AC-005; ASM-001 | Fail (test defect, diagnosed) | `evidence/IMP-09-codex-uc002-diag.log` | launch `"autoExecuteTools":false`; steps `TOOL_EXECUTION_STARTED` then `TOOL_APPROVAL_REQUESTED`; `Blocked: write_file tool is unav…` |
| IMP-10 | file 2 (`mixed-task-delegation-approval-and-team.e2e.test.ts`), Codex | = `c85c60874a` for the Codex path | load 36.98 → 53.16 | file 2 on Codex | AC-005 (codex); ASM-001 | Pass | `evidence/IMP-10-codex-uc002-green*` | `copyLaunchAutoExecuteTools: false`, `approvalTool: send_message_to`, `heldMs` 75030, `statusesWhileWaiting: []` |
| IMP-11 | file 2 (`mixed-task-delegation-approval-and-team.e2e.test.ts`), `RUN_CLAUDE_E2E=1 RUN_DEEPSEEK_E2E=1 -t UC-002` | AutoByteus path = `c85c60874a`; Claude path before its native-write step | load 20.25 → 34.79 | file 2 on Claude and AutoByteus | AC-005 | AutoByteus Pass; Claude Fail (test defect) | `evidence/IMP-11-uc002-claude-red-autobyteus-green*` | autobyteus `approvalTool: search_tools`, `heldMs` 75053; claude `send_message_to completed without approval` with `TOOL_APPROVED` and no request (FU-001) |
| IMP-12 | file 2 (`mixed-task-delegation-approval-and-team.e2e.test.ts`), `RUN_CLAUDE_E2E=1 -t UC-002` | = `c85c60874a` | load 23.07 → 27.65 | file 2 on Claude | AC-005 (claude); ASM-001 | Pass | `evidence/IMP-12-claude-uc002-green*` | `approvalTool: Write`, `heldMs` 75050, `statusesWhileWaiting: []`, `replyAfterApprovalMs` 1278 |
| IMP-13 | file 1 (`mixed-task-delegation.e2e.test.ts`), `RUN_DEEPSEEK_E2E=1` | = `c85c60874a` | load 28.87 → 30.54 | file 1 on AutoByteus/DeepSeek | AC-001..004, AC-008 (autobyteus) | Pass | `evidence/IMP-13-autobyteus-uc001-uc004-green*` | `model: deepseek-v4-flash`, `quietToOfflineMs` 60044 / 60016, `RECALLED RECALL_AUTOBYTEUS_…` |
| IMP-14 | file 1 (`mixed-task-delegation.e2e.test.ts`) `-t 'UC-001 claude'` under M-A | `c85c60874a` + `IMP-14-M-A.diff` (reverted) | load 39.01 → 54.03 | file 1 vs. mutated `delegated-run-idle-shutdown.ts` | AC-010 (UC-001) | Fail (expected red) | `evidence/IMP-14-m-a-red.log`, `IMP-14-M-A.diff` | `Timed out after 210000 ms waiting for claude: the copy's idle shutdown` |
| IMP-15 | file 1 (`mixed-task-delegation.e2e.test.ts`) `-t 'UC-001 claude'` under M-B | `c85c60874a` + `IMP-15-M-B.diff` (reverted) | load 16.11 → 16.83 | file 1 vs. mutated `cross-run-message-delivery.ts` | AC-010 (UC-001 refusal) | Fail (expected red) | `evidence/IMP-15-m-b-red*` | `unrelatedOutcome.type: TOOL_EXECUTION_SUCCEEDED`; `wokenByUnrelated: [idle@3918, initializing@3918, running@3918, idle@5525]` |
| IMP-16 | file 2 (`mixed-task-delegation-approval-and-team.e2e.test.ts`) `-t 'UC-002 claude'` under the first M-C | `c85c60874a` + `IMP-16-M-C-first.diff` (reverted) | load 15.71 → 13.60 | file 2 vs. mutated watch and termination guard | AC-010 (UC-002) | **Pass (red expected; decided SR-002 / DEC-007: evidence of the three-layer finding)** | `evidence/IMP-16-m-c-first-green*` | `Tests  1 passed` |
| IMP-17 | IMP-16 with temporary logging | `c85c60874a` + `IMP-17-M-C-first-diag.diff` (reverted) | load 15.53 → 22.68 | same | AC-010 (UC-002) | Pass (diagnosis) | `evidence/IMP-17-m-c-first-diag.log` | `M702DIAG watch  TOOL_APPROVAL_REQUESTED` then `AGENT_STATUS running` (cancel); no `M702DIAG quiescent` line |
| IMP-18 | file 2 (`mixed-task-delegation-approval-and-team.e2e.test.ts`) `-t 'UC-002 claude'` under the revised M-C | `c85c60874a` + `IMP-18-M-C-revised.diff` (reverted) | load 21.46 → 26.29 | file 2 vs. mutated watch (no cancel while waiting) and guard | AC-010 (UC-002) | **Pass (red expected; decided SR-002 / DEC-007: evidence of the three-layer finding)** | `evidence/IMP-18-m-c-revised-green*` | `M702DIAG quiescent dispatch=false interrupt=false turn=IDENTIFIED pending=false`; not shut down (input admission not quiescent) |
| IMP-19 | file 2 (`mixed-task-delegation-approval-and-team.e2e.test.ts`) `-t UC-003` under M-D | `c85c60874a` + `IMP-19-M-D.diff` (reverted) | load 18.78 → 18.62 | file 2 vs. mutated `delegated-team-idle-shutdown.ts` | AC-010 (UC-003) | Fail (expected red) | `evidence/IMP-19-m-d-red.log`, `IMP-19-M-D.diff` | `Timed out after 210000 ms waiting for first: the Team copy's idle shutdown` |
| IMP-20 | file 1 (`mixed-task-delegation.e2e.test.ts`) `-t 'UC-004 claude'` under M-E | `c85c60874a` + `IMP-20-M-E.diff` (reverted) | load 17.61 → 26.26 | file 1 vs. mutated `terminateAgentRun` resolver | AC-010 (UC-004) | Fail (expected red) | `evidence/IMP-20-m-e-red*` | `changedByStop: ["offline@6"]` |

After every mutation: `git diff -- autobyteus-server-ts/src` is empty (0 lines, checked after each run).

**Reuse within the round:** between the greens and `c85c60874a` only file 2's UC-002 changed (the gated step; the Codex approval-policy stub dropped): IMP-12 is Claude's UC-002 on the final code; IMP-10 (Codex) and IMP-11 (AutoByteus) ran the final Codex/AutoByteus path (`gatedStep` is empty for them); UC-003 (IMP-06) and file 1 (IMP-02, IMP-07, IMP-13) did not change after their runs.

- Base merged this round: `No`
- Not run, and why:
  - **Base red, by reading (DEC-004):** the base suite cannot start without LM Studio. Its first delegation goes to a member of its own Team (`mixed-task-delegation.e2e.test.ts` at `f50a80e57e`, lines 316-325 and 494-496), which CM-1 refuses (`catalog-delegation.ts:102-108`). 701 IMP-02 reproduced that refusal live for the same pattern, and the suite then waits for the removed `TASK_EXECUTION_STARTED` (503-505).
  - **LM Studio:** not run (DEC-002). A run would load `qwen3.6-35b-a3b` into the owner's LM Studio; it needs the owner's OK to load it just-in-time and unload it after.
  - **701's two gates:** not rerun live (helper refactor; typecheck only).

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: test code and a doc section, no rendered frontend.

## Downstream Coverage Hints / Suggested Scenarios

- Rerun each file per runtime on the API/E2E checkout (one live run at a time, started at a load of 40 or less). Claude covers both files' cases; Codex and DeepSeek skip UC-003.
- Per SR-002: rerun 701's Claude gate (`claude-delegated-background-task.e2e.test.ts`) once on the final commit, since the helper changed, and judge whether the AGY gate needs a run (it uses the same helper paths; its model default is `gemini-4-neon-medium`).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- API/E2E validation of both files on its own checkout of the committed tree.
- Per SR-002: one live run of 701's Claude gate on the final commit (the helper changed); a judgement on whether the AGY gate needs one.
