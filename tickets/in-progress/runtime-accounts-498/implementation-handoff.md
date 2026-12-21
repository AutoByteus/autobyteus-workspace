# Implementation handoff — runtime-accounts-498

## Current Implementation Summary

**IR-001 · Design Impact · DI-001: first conversation on an added account is not shared and Remove deletes its vendor history.** No production code changed. The required starting point, the E-20 folder prototype, fails a supported sequence. This is a new finding, not the AR-013 wording correction.

- Initial cycle. Branch `codex/runtime-accounts-498`, source `37759a4616`, reproduction and evidence `139ad22cb5`. See implementation-revision-record.md.
- Basis: requirements-doc.md SR-004, investigation-notes.md E-16/E-20, solution-revision-record.md and design-spec.md SR-005. Independent architecture review Pass: design-review-report.md and architecture-review-revision-record.md ARCH-REV-003 round 3. UI: autobyteus-web-design @ 4b73aa7c VIS-001–026. CRR/API-REV/DR: N/A.
- Classification confirmed: task_size=Large, architectural_risk=High (design §Task Size And Architectural Risk; cross-runtime credential selection, history, activation and removal). Route: Solution Designer. No direct-route review.

## Reviewed Behavior Implementation Trace

| UC | Actual path and result |
| --- | --- |
| 002–004, 007 | E-20 add Work → simulate signed-in Use → prepare on launch → real Codex thread/start and completed turn → Use Default → thread/resume → Remove Work → thread/resume. IMP-01: fails when Default has no sessions directory; passes with an empty directory already present. |
| 001, 005–006, 008–010 | Not implemented or claimed. Waiting for the folder contract; no changes to preserved behavior or Scope Guardrail. |

## Key Files, Risk and Required Decision

SR-005 lines 408–409, 458, 601 prescribe writes **inside the account folder**, linking existing Default entries only and keeping vendor-made files. E-20 walk.mjs:13,16–18,25–26 skips a missing source even for the `always` list. When Work gets the first conversation, its `sessions` is an ordinary directory. Default cannot reopen that thread. The recursive deletion at :82 then deletes the only rollout. E-20's count at :98,111 checks only pre-existing Default entries, not a new conversation created on Work.

This is not a question of whether a provider accepts a different subscriber: an isolated local responder suffices. AC-005's work-journal renewal does not preserve the deleted vendor conversation (REQ-008, AC-009; acceptable loss: only the removed sign-in). No claim that AutoByteus's own run record was lost.

Please settle the writable location and preparation rule for **required** shared history when it does not yet exist, including what happens if sharing cannot be established. Authorizing preparation in the Default vendor store would change the approved write boundary; leaving the only copy in a removable account violates the retention requirement. Review the same assumption for Claude projects and Antigravity conversation entries; only Codex was proved. Default settings and credentials must remain untouched. Re-run the first-use and control paths against the revised design.

## Design Health, Compatibility and Persisted Data

Feature / No Design Issue Found / No Refactor Needed was the upstream assessment. New evidence challenges the planned persistent folder lifecycle, not the existing code. Routed as Design Impact under the cross-account reopen escalation trigger. Directly Usable — No Migration remains the intended transition; no migration, compatibility path, production change or size delta introduced. No outside-ticket follow-up. ASM-001–003 still open.

## Test Impact Plan

Initial inventory before code edits at 37759a4616. TESTING.md / TEST-CATALOG.md; search across all layers, including gated and UI tests (rg -l on *.{test,spec}.* outside archived tickets, mapped to catalog folders). Design SR-005.

| Picked groups | Reason / cross-cutting kind |
| --- | --- |
| runtime-management, claude-runtime, codex-runtime, acp-runtime, grok-runtime, antigravity-runtime, autobyteus-runtime, deepseek-runtime, app-config | Strategy/availability and launch inputs, backends, key routes (1, 3, 10) |
| agent-runs, runtime-switch, collaboration, teams, orgs, app-runtime, background-tasks, restart-resume, llm-providers, work-journal, skills | New dependencies, restore and quiet endings, model router (1, 4) |
| streaming, stream-contracts, conversation-view, run-history, phone, memory, ts-memory, projects, user-files, context-files, migrations | Failure label, stored trace and replay (4, 6) |
| settings, updates, web-shell, app-pages, build-release, server-lifecycle, remote-collaboration, node-access | GraphQL, iOS demo, update checks, startup composition, relay (3, 5, 9) |
| run-settings, token-usage, composer, computers, workspaces, mcp-and-tool-lists, agent-tools, ts-other, compaction, agent-packages | Additional name hits; check indirect fixtures for changed dependencies |
| others | Always, including cycles, tracked imports and codegen |

Unpicked: memory-sync, agent-definitions, file-explorer, terminal, app-catalog, app-sdks, remote-access, extensions, ios-app, android-app, desktop-shell, message-gateway, ts-llm, ts-tools, ts-agent: no changes to those features or boundary clients identified.

| Search terms / hit families | Decision | AC / reason |
| --- | --- | --- |
| AgentRuntime{Account,Status,SignIn,Strategy,Operation}, account, accountState, start/cancelAgentRuntimeSignIn, START/CANCEL_AGENT_RUNTIME_SIGN_IN, start/cancelSignIn, readSignIn, readUsageLimits, holdClient, runRuntimeCommand, RuntimeProcessOperation, AvailableAgentRuntimes, runtimeAvailabilityStore, AgentRuntimeRow, updateNotificationsStore, updateAutomationStore, UpdateChecksCard | Needs Update: status service, strategy, resolver, availability, AgentRuntimesManager, readOnly, update and runtime GraphQL fixtures expecting one account or old signatures; Add temp-home account lifecycle, mode, refusal, inherited env, page actions and statuses | 001–004, 009–013 |
| AgentRunBackend, RuntimeNotSignedIn, beginAcquire, CodexAppServerClientManager, CodexThread, ClaudeSdkClient, ClaudeSession, AcpSessionLauncher, AgyAgentRunBackend, listAntigravityModels, runAcpExtensionRequest, listModels, readUsage | Needs Update: client, thread, session and launcher test constructors/calls; Add slot separation, cleanup, per-launch account; Still Valid: existing user skills, relay, process and renewal guarantees | 004–006, 009–013 |
| StandaloneRootMessageDelivery, AgentRunManager, StandaloneAgentRunRoot, AgentRunCommandCoordinator, AgentRunService, AgentRunLifecycle, LiveAgentRoot, ConfiguredAgentExecutionHandle, TeamMemberRuntimeSwitch, RootTeamRun, ApplicationConversationRuns, ApplicationExecutionScope, ModelRouterAgent, buildStudioServer, resolveAgentRun, resolveCommandReadyAgentRun, BusyRun, BackgroundWork | Needs Update: direct constructors and input stubs; Add mover, concurrent team input, id resolution and Remove through roots; Still Valid: live-only notice and activation tests | 004–006, 008–009 |
| TURN_FAILED, TurnFailure, key_problem, AgentRunCanonicalFailureObserver, ExternalRuntimeMemoryWriter | Still Valid: unlabeled failures, saved traces. Add labeled standalone/member live, replay, continuation and card cases | 007–008, 010 |
| Remaining picked tests and incidental search hits | Still Valid: no change to unrelated functionality or prior semantics outside changed signatures | All |

First check: IMP-01, new-store first conversation vs existing-store control, from E-20 folder prototype. No real sign-in, sign-out or usage reads. Broad executable and API tests belong to API/E2E.

## Checks Run

| Check | Command / commit / environment | Scope | Result and evidence |
| --- | --- | --- | --- |
| IMP-01 | `bash /tmp/ra498/probe.sh` (full command in evidence), 37759a4616 + E-20, Darwin arm64, Node 22.23.1, codex-cli 0.179.0 | DS-002/004/007 folder contract, REQ-006/008 AC-005/009; no app or provider accounts | Fail, exit 1. evidence/IMP-01-first-conversation.mjs and .txt, commit 139ad22cb5. Compare `"rolloutPreserved":true` vs `"rolloutPreserved":false`. |

Setup: pnpm install --frozen-lockfile --offline completed. No base merge. No tests against real accounts. No production changes to typecheck, render, run unit suites, catalog or cycle gates against; reselect checks after design recovery. No API/E2E sign-off.

## Frontend Rendered-Result Check

Not reached. No UI implementation; page, actions, card, responsive states and translations remain unverified.

## Downstream Coverage Still Required

After design recovery, cover first use before Default has any history and reverse direction (start on an added account, resume on Default, remove the added account, reopen again), plus the planned checks above. Stand-in app-server results are not subscriber checks. All API/E2E coverage outstanding.
