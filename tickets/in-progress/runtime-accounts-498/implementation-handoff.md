# Implementation handoff — runtime-accounts-498

## Current Implementation Summary and Upstream Package

**IR-002 · Design Impact · DI-002 and DI-003.** The revised history contract passes the focused first-use check. The failed-turn card can still report another account's reset. Settings also lacks the information required to render the approved API-key state. Not ready for code review, integration or use.

- Rework for DI-001, implementation-revision-record.md IR-001. Branch `codex/runtime-accounts-498`, base 37759a4616. Account manager and folder strategies 4e001802ed; unfinished wiring a2dd01a419. Evidence 139ad22cb5, 3183d9647a and 42c8efac2e.
- Authority: requirements-doc.md and design-spec.md SR-006, investigation-notes.md E-20/E-24, solution-revision-record.md including the Remove ordering addendum. Independent architecture Pass: design-review-report.md and architecture-review-revision-record.md ARCH-REV-004 round 4. UI: autobyteus-web-design @ 4b73aa7c tickets/done/runtime-accounts-498/ui-ux-spec.md, VIS-001–026. CRR/API-REV/DR N/A.
- Classification confirmed from design `Task Size And Architectural Risk`: task_size=Large, architectural_risk=High. Cross-runtime launch, recovery, account removal and persisted failure attribution still require those values. Route: Solution Designer. No direct-route review.

## Decisions Needed

**DI-002 — A failure label cannot select the reset time (UC-005/006, REQ-006/007, AC-007/008, DS-006, UXJ-007).** The only new stored fact in design-spec.md:230,312,408 is `account_label`. It identifies the account to a reader but not the usage reading belonging to the failed process. In autobyteus-web:

- `components/conversation/segments/TurnFailureSegment.vue:118–126` reads the reset on mount; DEC-010 deliberately does not store it.
- `services/runContinuation/nodeRuntimeReading.ts:11,33–40,49–61` shares a 30-second reading by node binding, then looks up the model's `blocked.until` by runtime and model only. Use does not change nodes. The server `available-agent-runtimes/available-agent-runtimes-service.ts:121–134,256–298` serves Model Routing; design-spec.md:103 limits this to the active account.
- IMP-03: after a Default failure (10:45 UTC), Work fails on immediate Continue (13:00 UTC), but the card reads 10:45. Invalidating gives Work 13:00. With the cache cleared again, remounting Default's failure while Work is active gives **13:00 for Default**. The same mismatch applies to in-flight work that finishes after Use. This tests the real cache and card expression with simulated readings, not a rendered screen.
- Invalidation alone cannot correct the last case. Labels are editable and reusable, and can be absent. The page limits (design:242) do not carry the server's model applicability or exhaustion decision. Do not duplicate model matching in the card.

Please specify the authoritative reset source and identity for live and replayed failures (including members), cache freshness across Use, and the unknown/removed/renamed and older-record cases. Reconcile this with DEC-010 and the active-only Model Routing boundary before extending a stored field or API. No new identity or reset field has been assumed.

**DI-003 — API-key notice (UC-009/010, AC-013).** Approved UXJ-009 (VIS-011, VIS-014, ui-ux-spec.md:196–200) hides the list and adds “Your accounts aren't used with an API key.” only if added accounts exist. Default alone keeps today's cell. Design-spec.md:316 says the file is not read for API key or relay. After restart the two API-key cases are indistinguishable. `runtime-account-readings.ts` currently avoids the read; do not infer state from an old UI session. Please settle whether local Settings alone may get a non-sensitive has-added-accounts indication, or resolve the copy condition with Product. Keep account selection/usage out of API-key launches; do not expose accounts on relays.

## Reviewed Behavior Implementation Trace

Paths below are checkpoints, not validated complete use cases. Within Scope Guardrail; no new product decision, unsupported platform enablement or migration.

| UC | Actual implementation path | Result |
| --- | --- | --- |
| 001 | AgentRuntimeStatusService → RuntimeAccountReadings → strategies; GraphQL AgentRuntime fields | Draft; readers, Settings and fixtures pending. |
| 002 | RuntimeAccountActions/status service → RuntimeAccounts → runtime-specific account-folders; scoped operation environment | Folder implementation; no account or sign-in actions tested. |
| 003 | Status service → Use → prepare and persist → launchFor; vendor launchers, Codex slots | Draft; IMP-04 covers preparation only, no UI. |
| 004–005 | AgentRunService input transition, member startForInput, live roots and RuntimeAccountRunMover with injected backgroundWorkOf, process account on backends | Draft; no new AgentRun inspection accessor. Concurrent input, quiet end, restart and busy-work checks pending. |
| 006 | Failure payload → trace, presentation DTO, replay, stream handler/segment label; Continue uses input lane | Blocked DI-002. Reset lookup unchanged; no card UI or regenerated contracts. |
| 007 | RuntimeAccountActions.signOutAndRemove: assertRemovable → assertHistoryShared → endIdleRunsOn → sign-out → delete | Ordering updated. IMP-04 proves manager-level retention only. Refusal and full orchestration untested. |
| 008 | Runtime account failure helpers and not-signed-in error path | Draft, no presentation checks yet. |
| 009–010 | Default launch passthrough, auth/relay gating via runtime-read-account and service reading | Not regression-tested. API-key page blocked DI-003. |

## Design Health, Compatibility and Risks

Feature / No Design Issue Found / No Refactor Needed challenged on the two data contracts above, not on the need to retain conversations. Directly Usable — No Migration (design:327): new file, optional trace label. No shim, migration or version-specific fallback introduced. Old trace handling needs tests. No unrelated follow-up identified. ASM-001–003 remain the user's checks.

Production checkpoint is **not build-ready**. Complete constructor/fixture changes, failure wire and generated artifacts, status freshness, operation races and teardown, startup ordering, member readiness and error paths, client GraphQL, UI, translations, test updates and cleanup after design recovery. No completion claim for old behavior removal, dead code, structural tightness or guardrails. IMP-05 flags three in-scope splits before review: configured-agent-execution-handle.ts 484→504, standalone-agent-run-lifecycle-service.ts 499→521, root-team-run.ts 500→503 nonblank lines. No source delta above 220 lines. Reapply design rules before review.

IMP-05 module dispositions for rework: remove the service/action and folder registry/strategy file cycles by separating shared types from implementations. Recheck both unchanged depth-2 and depth-3 folder groups: existing catalog/launch owners need account selection but should not depend on status-service internals. No new reciprocal folder pair. Re-run the ticket check on completed code and the integrated check after base integration.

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

### SR-006 / IR-002 Test Impact Plan update

Same groups and search as IR-001. Add AC-014 to the runtime-management and CLI group checks above. First: IMP-02 (MP-004), real agy with throwaway home, fresh Default, account symlinks, no real credentials, local Gemini responder. Inspect creation of the database and both sidecars by path metadata only. Also check the existing-store control. If confirmed, cover shared directories, missing DB, concurrent preparation, wrong links, refusal before ending runs, and initial conversation resume before/after Remove. Existing settings-link behavior stays valid.

IR-002 additional search: nodeRuntimeReading, readNodeRuntimes, resetOf, forgetNodeRuntimeReading, TurnFailureSegment. conversation-view: Still Valid for legacy trace, scope, model and unknown cases. Add IMP-03, same runtime/model with distinct blocked deadlines in two accounts, immediate Continue and replay. No frontend or wire-format recovery beyond approved design until the owner settles the reset source.

## Checks Run

| Check | Command / commit / environment | Scope | Result and evidence |
| --- | --- | --- | --- |
| IMP-01 | `bash /tmp/ra498/probe.sh` (full command in evidence), 37759a4616 + E-20, Darwin arm64, Node 22.23.1, codex-cli 0.179.0 | DS-002/004/007 folder contract, REQ-006/008 AC-005/009; no app or provider accounts | Fail, exit 1. evidence/IMP-01-first-conversation.mjs and .txt, commit 139ad22cb5. Compare `"rolloutPreserved":true` vs `"rolloutPreserved":false`. |
| IMP-02 | `env -i PATH="$PATH" python3 tickets/in-progress/runtime-accounts-498/evidence/IMP-02-agy-history.py`, fd3d09f28c, Darwin arm64, agy 1.6.1 | MP-004 SQLite placement only, disposable home, synthetic configuration | Probe exit 0. evidence/IMP-02-agy-history.txt: `"linkIntact":true`, DB, -wal and -shm in Default, Work empty for missing and existing targets. Unlinked control in Work. CLI exited 1 before model call; no turn success claimed. |
| IMP-03 | `node tickets/in-progress/runtime-accounts-498/evidence/IMP-03-reset-source.cjs`, fd3d09f28c, Darwin arm64, Node 22.23.1 | Card lookup, real web module, stub Apollo; same model, two accounts | Fail exit 1. evidence/IMP-03-reset-source.txt: rows with `"queries":1` on Work and `"queries":3` on Default show opposite deadlines. |
| IMP-04 | `bash tickets/in-progress/runtime-accounts-498/evidence/IMP-04-codex-first-use.sh`, 4e001802ed, Darwin arm64, Node 22.23.1, codex-cli 0.179.0 | Strict isolated TS compile of manager and IMP-01 session driver with production folder code and local responder | Pass exit 0. evidence/IMP-04-codex-first-use.txt: `"resumeAfterRemove":"found","rolloutPreserved":true` for both initial states. DI-001 resolved at this boundary. |
| IMP-05 | `pnpm check:test-catalog`, `pnpm check:module-cycles`, `pnpm check:module-cycles --ticket`, nonblank line counts; 3183d9647a vs 37759a4616, Darwin arm64 Node 22.23.1 pnpm 10.28.2 | Catalog and source checkpoint | evidence/IMP-05-checkpoint.txt: 3665 tests OK; integrated comparison exit 2 (origin/personal 673baca1f7 not contained in HEAD). Ticket-only exit 0, `new reciprocal folder pairs: 0`; four advisory groups and three size overruns above. |

Setup: pnpm install --frozen-lockfile --offline. No base integration. No real-account actions. No workspace build/typecheck, unit suites, full integration, UI inspection, codegen or API/E2E validation: contract decisions outstanding and dependent code incomplete.

## Frontend Rendered-Result Check

Not reached. Only the label in the stream protocol, handler and segment type was started. IMP-03 checks the lookup, not a render. Settings, card, translations, actions, responsive and accessibility states remain unverified.

## Downstream Coverage Still Required

After design recovery, exercise immediate Continue on another exhausted account, an old process failing after Use, member and standalone reloads, missing/renamed/removed accounts, cold API-key states and relay isolation. Retain AC-014, bad-link refusal before any idle end, parallel preparation, concurrent member inputs and the test impact plan. No API/E2E sign-off; local stand-ins do not constitute subscriber tests.
