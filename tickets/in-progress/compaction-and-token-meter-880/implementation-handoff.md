# Implementation Handoff — autobyteus-880

## Upstream Artifact Package

- Ticket: `tickets/in-progress/compaction-and-token-meter-880/`. All ticket links here are relative to that directory. Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/compaction-and-token-meter-880`, branch `codex/autobyteus-880-compaction-and-token-meter`, base and target `origin/personal` at `90da83f64f`.
- [Approved requirements](requirements-doc.md) SR-006 (SR-004 behavior plus post-merge beta), [investigation](investigation-notes.md), [solution revisions](solution-revision-record.md), [design](design-spec.md) SR-005. Approval of the design not required. [Synthetic probes](probes/README.md) are reproductions, not extra behavior. No design supplement.
- Large/High required independent architecture review. [Report](design-review-report.md) and [rounds](architecture-review-revision-record.md): ARCH-REV-003 **Pass** at `16a4ea661c`, AR-001…005 resolved; this supersedes the earlier route in handoff.md. IR-002 rework: [code review](code-review-report.md), [CRR-001](code-review-revision-record.md), round 1 Full Review, Fail / Local Fix (CR-001, CR-002). [Reviewer evidence](evidence/CRR-001-checks.txt) D/E is the failing baseline and isolated trial.

## Current Implementation Summary

Rework, [IR-002](implementation-revision-record.md). Related SR-001…006, ARCH-REV-001…003, CRR-001; API-REV and DR: N/A. Implemented D-1…6. Review `git show 631b7989f7` for the IR-002 delta (CR-001 docs and CR-002 test fixtures only); IR-001 implementation is `git diff 16a4ea661c..391f5440c9`. SR-006 affects Delivery only.

The native validator accepts even a one-token reduction beyond the trigger. Failure reporting uses the gate's actual retry decision. The meter now accepts one delivery per projection rather than one per page. Only the server records whether an old reading is still waiting for a replacement. A snapshot refreshes the summaries the stream feeds and the user has used.

## Routing Classification

- Task size: **Large**. Architectural risk: **High**. **Confirmed** against design §Task Size And Architectural Risk: history replacement, event sequencing, two required DTOs with dependent generated types, one persisted column and desktop/phone shared state. No change to formulas, cost or total behavior observed.
- Selected route: **Code Review**, not direct API/E2E. Direct-route lightweight review: Not Applicable. No escalation or new design impact.

## Reviewed Behavior Implementation Trace

| UC | Approved outcome | Production path and result | Evidence (implementation scope) |
|---|---|---|---|
| UC-001 | Keep a full valid summary if the context shrinks | Native planner unchanged → WorkingContextCompactionOutputValidator compares calibrated contexts for normal and partial → existing committer. Only no_recent retains input-plus-overhead limit. No-progress failure names both sizes. | IMP-01/02/06/14, including above-trigger suppression and three successful operations each at 0.8 and 0.2 |
| UC-002 | Explain the next attempt | CompactionThresholdGate computes min(observed + ceil(0.10 × trigger), input budget); MemoryManagerCompactionCoordinator stores and returns it through MemoryManager's existing typed boundary. PendingCompactionExecutor gives the same text to status and diagnostic. Already at cap after final response: before next request; no budget/settled: no invented size. | IMP-02/05/11/14 |
| UC-003 | Hold and retry preserved | Existing projected hard-limit branch, recovery and user retry, cannot_fit and stop unchanged | IMP-02/14 |
| UC-004 | Both copies, one contribution | tokenUsageMeterStore apply methods use separate run/Team sets. TPS first arrival only, revisions order summaries. A non-call zero-total event updates a member without touching the Team total. | IMP-01/05/06 |
| UC-005 | Keep ordinary run and roll-up behavior | Agent/Org intake → run summary. useTokenUsageWorkspaceScope still watches exact-run revision to refresh a standalone roll-up; reading and flag come from the host, never its copies. | IMP-04/05/11; live delay not measured |
| UC-006 | Durable note, accounting unchanged | TokenUsageEventEnrichmentTransformer appends compaction-completed-observation after completed native or compacted Claude status with stable operation ID. Persistence → accumulator → token-usage-run-fold digests → recordCompactionSinceLatestPrompt. No record or no reading: suppressed. Otherwise change only revision, persistedAt, digests and flag, not latestObservation. Applied readings clear it, calls without readings do not. Aggregate → strict summary/GraphQL → mapper → TokenUsageMeterPanel. | IMP-03/04/05/06/10/11; actual restart, offscreen and cross-window still needed |
| UC-007 | Reconnect without reload | Agent snapshot application, TeamStreamingService and agentOrgStreamingService → tokenUsageReconnectRead → requested/loaded projections in store. Exact runs (including delegated Team member), member reads bypass in-flight Apollo coalescing; higher revision wins. Standalone reads repeat sequentially on a new ask. Watched Team total bumps generation even on first-read failure with a null summary and repeats also on errors. No peer or unused reads. | IMP-05 (49 read cases plus panel and service tests); actual transport still needed |
| UC-008 | Identify invalid check privately | CompactionSummarizer forwards only a CompactionSummaryValidationError's fixed reason → executor → CompactionRuntimeReporter. No reply, prompt or tools in the added field. | IMP-14 |

UC-009 / REQ-009 / AC-011 (SR-006): one beta after validation, merge to personal and release-guide gates is for Delivery. No stable release authorized. No implementation delta.

Scope Guardrail: **Yes**. No live run edits, user data or trace access, paid provider calls, model substitution, publish, merge, release or rollout.

## Key Files Or Areas

- `d042e86f25` native memory, reporting, tests and docs. `391f5440c9` expands long-history tests and updates web architecture and Token Meter docs.
- `9610024d69` Agent presentation and Team summary schemas/tests, `6303f7e435` rebuilt their dist and dependent collaboration dist.
- `1dc73d4b83` server agent-execution/events, token-usage record, projections, SQL codec, Prisma and readiness, GraphQL, tests and docs/modules/token_usage.md.
- `5921a2f815` web usage query and generated types, store, services, handler and panel, tests and typed fixture. These commits form **one** versioned change; not independently deployable.
- `631b7989f7` corrects the native design text and expands the test schema in the two token-usage-run-records-v1 specs and org-family-migration-fixtures.ts. No change to production migrations, frozen copies, readers or test assertions.

## Important Assumptions And Known Risks

- App and server versions match (DESIGN.md rule 9). The migration does not infer a fact from traces. Duplicate handling uses the existing bounded idempotency history. A completion needs a native operation ID or Claude provider event ID/boundary key.
- R-001: the provider can measure a different size. A reading still over trigger suppresses proactive repeats until reset or hard limit. A low trigger can mean close successive compactions; a very small window could still hit the existing size-refusal path. U-001: original invalid provider replies remain unexplained. No live investigation.
- Reconnect can add one read per used member; roll-ups and Team totals can need another round if stale in flight. No polling. Platform and real event timing remain downstream risks. F-001/F-002 and the base-test failures F-003 stay in [follow-ups](follow-ups.md); F-003 already sent by Solution Designer.

## Task Design Health Assessment Implementation Check

Bug Fix with a small Behavior Change. Native: Local Implementation Defect. Meter: Shared Structure Looseness and Boundary Or Ownership Issue. **No Refactor Needed** beyond removing the page mark and separating intake state. Match: Yes; challenge: N/A. Both causes reproduced in IMP-01 and corrected in IMP-06. No new owner or second writer.

## Legacy / Compatibility Removal Check

- Compatibility mechanisms: None. Legacy behavior retained in scope: No. Removed the target rejection, old codes and episode fields (including unused target copies), page marks file, APIs, status-handler call and panel runtime condition.
- Touched-file dead code removed: Yes. Removed hasAnyUsage, both unused hydration predicates, getTeamRunSummaryState, sourceTokensFromPayload, TokenUsageFoldObservation; narrowed aggregate state, removed unused fetchGeneration and unconsumed unit-price DTO aliases/schema exports (same-version transport, no workspace users or documented independent API; both schemas remain internal). No new dead code elsewhere found.
- Shared structures tight: Yes, retry metadata only on failed_continue, completion fact only on the usage record and run summary. Shared principles reapplied: Yes. No deviations. Size guardrails: Yes; largest hand-written production file tokenUsageMeterStore.ts 478 nonblank lines, 167 changed; all within 500/220. Generated types and dist are generator-owned, not hand-edited.

## Persisted Data Transition Check

**Migration Required**, design §§Data Contract, Persisted Data / State Transition Decision. Follows the approved transition: Yes; deviations: None. Direct use/discard: N/A. Prisma startup migration `20261219120000_token_usage_compacted_since_latest_prompt` adds BOOLEAN NOT NULL DEFAULT false on token_usage_run_records, one statement with existing ledger and recovery. RUN_COLUMNS checks it before normal access. No historical branch, frozen copy edit or backfill. IMP-04 covers preservation of released values and reads through today's repository, missing-column refusal, recording, late duplicate, subsequent reading and unchanged accounting in temporary SQLite. IMP-17 exercises current target schemas for historical conversions. Operational startup/restart is independent validation.

## Environment Or Dependency Notes

Darwin arm64, Node 22.23.1, pnpm 10.28.2, worktree-local dependencies; synthetic fixtures, no provider credentials. No dependency or baseline updates. Heavy checks serial, Nuxt tests one worker. Temporary SDK build outputs kept outside git. Tests and typechecks regenerate what they need; do not stage SDK dist. All commands below run from the worktree root. `clean` in receipts means env -i with PATH, disposable HOME, TMPDIR and Corepack cache only.

## Test Impact Plan

Started pre-code, SR-005 / 16a4ea661c; expanded for operation, derived consumers and removed exports. Compared base, read catalog, listed files by layer with pnpm test-catalog:files (all group IDs), searched listed paths with rg -l -f (attached index below; includes gated tests), also rg across source, fixtures and snapshots. No new group. No changes to shared probe helpers: the TPS page is a private consumer of the summary.

| Group | Reason | Catalog cross-cut |
|---|---|---|
| ts-memory, ts-agent, compaction, autobyteus-runtime | acceptance, retry steps, status/error and diagnostics | 3, 4 |
| token-usage, stream-contracts, streaming, teams, orgs, collaboration, claude-runtime | fold, projections, event schemas, snapshots, duplicate delivery, context reading and note | 3, 5, 6 |
| agent-runs, run-history, phone, conversation-view, app-runtime | failure surface and reconnect; existing reads | 4, 6 |
| migrations, server-lifecycle, projects, remote-collaboration, user-files, context-files | stored usage column and startup; protect existing callers | 6, 9 |
| codex-runtime, antigravity-runtime, deepseek-runtime, grok-runtime | usage and exact-run consumers, protect readings without a note | 3, 5 |
| ios-app, build-release | generated web operation and demo coverage | 5 |
| others | shared guards and harnesses | always |

Unaffected (individual hits below remain candidates):

- No changes to providers, request formation or runtime selection: acp-runtime, runtime-management (existing enum only), runtime-switch, llm-providers, ts-llm.
- No changes to inputs, tools, persistent memory/sync, status policy or restart mechanisms: composer, run-settings, background-tasks, agent-tools, mcp-and-tool-lists, skills, memory, memory-sync, work-journal, restart-resume, ts-tools, ts-other.
- No package, project explorer, terminal or SDK feature change: agent-definitions, agent-packages, file-explorer, workspaces, terminal, app-catalog, app-config, app-pages, app-sdks.
- No connectivity, credential, shell, distribution or update mechanism change: computers, node-access, remote-access, extensions, settings, updates, android-app, desktop-shell, web-shell, message-gateway.

| Cases in the picked groups and search hits | Decision | Scope |
|---|---|---|
| probes, working-context-compaction-output-validator, compaction-threshold-gate, memory-manager-compaction-coordinator, llm-phase-compaction, agent-loop-event-sequence (ts-agent) | Needs Update | AC-001/003/004; removed limits and episode fields, outcome shape, user text |
| Long synthetic histories at multiple triggers; executor invalid reply and growth boundary; card text | Add | AC-001..005; committed history, tool pairs, retries, safe log |
| token-meter-context-readings migration, readiness, enrichment, accumulator | Add | AC-007/010; first save, replay, clock ordering, totals unchanged, stored defaults |
| Fold, repository and roll-up specs | Still Valid | token-usage: existing totals, pricing, idempotency; new fact covered through accumulator and migration specs |
| Stream contract fixtures, typed summary fixtures incl TPS | Needs Update | AC-006..010; required boolean |
| agentStatusHandler mark case; tokenUsageMeterStore and TokenUsageMeterPanel mark tests | Replace | AC-006..008; summary authority instead of page state, two stream orders |
| Hydration-only store APIs in specs | Needs Update | AC-009; assert actual readings and refresh |
| Snapshot handlers, reconnect reads and Team display | Add | AC-009; every projection and read state |
| agent-loop-event-sequence.test.ts.snap | Still Valid | ts-agent: held attempt wording stays, added a separate continuing-failure assertion |
| mobileBuildChecks, web-generated-graphql-current, source guards | Still Valid | build-release, others: demo operation coverage, generated and boundary checks |
| IR-002: token-usage-run-records-v1-app-data-migration.test.ts, token-usage-run-records-v1-source-token-decoding.test.ts | Needs Update | migrations, CR-002 / AC-010: two lists must build today's target before consolidating old ledger rows |
| IR-002: tests/helpers/org-family-migration-fixtures.ts → agent-org-history-candidate-safety.test.ts, agent-org-token-batch-boundaries.integration.test.ts, agent-org-exact-reference.integration.test.ts | Needs Update | migrations, CR-002 / AC-010: include the column in the shared fixture; rerun all three consumers, keep their assertions |
| All other files of picked groups and hits (runtime readings, provider-specific behavior, compaction plan and parser, status and recovery, history, stream dispatch, statistics, frozen migrations, startup, broader live, browser and harness tests) | Still Valid | unmodified behaviors; keep as regression coverage, run narrow relevant checks below; full journey, restart, phone, shared harnesses, broader gates and fresh clone with API/E2E |

IR-002 correction before editing (CRR-001): the original Still Valid catch-all missed the three fixed Prisma lists. Searched `rg -n '20261009120000_token_meter_context_readings|20261219120000_token_usage_compacted_since_latest_prompt|org-family-migration-fixtures' autobyteus-server-ts/tests`. Also found token-meter-context-readings-migration (already applies both) and claude-sdk-selected-model-graphql (only extracts the historical UPDATE against a migrated DB); no additional lists. No new group, helper callers outside migrations or runtime changes. CR-001: inspect both paragraphs of agent_memory_design.md against the validator. Seven unrelated registration checks are F-003; leave unchanged.

Selected: IMP-01 to IMP-16 below, plus IMP-17/18 for tests/app-data-migrations, docs and catalog in IR-002. IMP-14 extends the IMP-02 history spec. No obsolete test is kept just for an old API.

<details><summary>Search: removed names and affected owners; file candidates by group</summary>

```text
post_compaction_target_exceeded|partial_compaction_no_progress|failedAtObservedPromptTokens|postCompactionTargetTokens|settleFailed(Compaction)?Attempt|MemoryManagerCompactionCoordinator|Compaction(SummaryAttempt|ThresholdGate|RuntimeReporter|FailureOutcome|Summarizer|OutputValidator)|PendingCompactionExecutor|[Mm]emory compaction failed|tokenUsageCompactionMarks|isAwaitingPostCompactionReading|markCompactionCompleted|clearOnLiveModelCall|hasAnyUsage|needsAgentRunSummaryHydration|needsTeamMemberSummaryHydration|getTeamRunSummaryState|sourceTokensFromPayload|TokenUsageFoldObservation|TokenUsageUnitPrice(Summary|s)Dto|[tT]okenUsage(Meter(Store|Panel)|Run(Record|Summary|Fold|Aggregate)|EventEnrichment|TeamAggregate)|[lL]atest_?[pP]rompt_?[tT]okens|[aA]gentStatusHandler|[tT]eamStreamingService|[aA]gentOrgStreamingService|[aA]gentStreamSnapshot|token-usage-(run|current)|token_usage_run_records|token_usage_meter|run_summary_after_event
autobyteus-runtime: autobyteus-stream-event-converter.test.ts
codex-runtime: codex-compaction-token-reading.e2e.test.ts
codex-runtime: codex-agent-run-backend.test.ts
codex-runtime: codex-thread.test.ts
claude-runtime: claude-agent-compaction-rotation.e2e.test.ts
claude-runtime: claude-agent-streaming-session-lifecycle.e2e.test.ts
claude-runtime: claude-prompt-cache-ttl-live.e2e.test.ts
claude-runtime: claude-session-token-usage.test.ts
claude-runtime: claude-session.test.ts
antigravity-runtime: agy-token-usage-transport.e2e.test.ts
antigravity-runtime: agy-stream-event-converter.test.ts
deepseek-runtime: deepseek-harness-session-profile.test.ts
agent-runs: default-agent-run-event-pipeline-lifecycle.test.ts
streaming: TeamStreamingService.execution-address.spec.ts
streaming: TeamStreamingService.reconnect.spec.ts
streaming: TeamStreamingService.spec.ts
streaming: earlierHistory.spec.ts
streaming: pendingTray.spec.ts
streaming: agentInputStateHandler.spec.ts
streaming: agentStatusHandler.spec.ts
streaming: toolLifecycleOrdering.spec.ts
streaming: turnBlockContinuation.spec.ts
compaction: autobyteus-compaction-token-reading-live.e2e.test.ts
compaction: real-e2e-compaction-quality.e2e.test.ts
compaction: AgentCompactionLiveFlow.spec.ts
compaction: compactionCardPlacement.spec.ts
compaction: agentRootCompactionIntegration.spec.ts
compaction: nativeCompactionTermination.spec.ts
compaction: nativeOrgCompactionTermination.spec.ts
token-usage: token-meter-tps-live.e2e.test.ts
token-usage: token-meter-tps-transport.e2e.test.ts
token-usage: token-usage-runtime-graphql.e2e.test.ts
token-usage: agy-token-usage-upgrade-continuation.e2e.test.ts
token-usage: astra-fable-token-usage-accounting-graphql.e2e.test.ts
token-usage: claude-sdk-selected-model-graphql.e2e.test.ts
token-usage: gemini-native-pricing-graphql.e2e.test.ts
token-usage: gpt56-token-usage-accounting-graphql.e2e.test.ts
token-usage: token-usage-analytics-graphql.e2e.test.ts
token-usage: token-usage-ledger-graphql.e2e.test.ts
token-usage: token-usage-ledger-provider-semantics.e2e.test.ts
token-usage: token-usage-record-restart-graphql.e2e.test.ts
token-usage: token-usage-unit-prices-graphql.e2e.test.ts
token-usage: default-agent-run-event-pipeline-lifecycle.integration.test.ts
token-usage: statistics-provider.integration.test.ts
token-usage: token-usage-store.integration.test.ts
token-usage: token-usage-analytics-atomicity.integration.test.ts
token-usage: token-usage-record-repository.integration.test.ts
token-usage: model-call-throughput.test.ts
token-usage: token-usage-event-enrichment-transformer.test.ts
token-usage: token-usage-run-persistence-transformer-lifecycle.test.ts
token-usage: claude-sdk-call-usage-fold.test.ts
token-usage: claude-sdk-model-usage-reconciler.test.ts
token-usage: claude-sdk-usage-series-restart.test.ts
token-usage: token-usage-analytics-contribution.test.ts
token-usage: token-usage-compaction-ingestion.test.ts
token-usage: token-usage-model-call-fold.test.ts
token-usage: token-usage-pricing-summary.test.ts
token-usage: token-usage-run-fold.test.ts
token-usage: token-usage-unit-price-summary.test.ts
token-usage: token-usage-analytics-aggregation-policy.test.ts
token-usage: token-usage-run-accumulator.test.ts
token-usage: team-run-token-usage-rollup.test.ts
token-usage: TokenUsageMeterPanel.spec.ts
token-usage: useTokenUsageWorkspaceScope.spec.ts
token-usage: tokenUsageMeterStore.spec.ts
token-usage: token-meter-tps-probe.mjs
teams: team-agent-token-usage-event-transport.test.ts
teams: agentTeamRunStore.spec.ts
teams: agentTeamRunStore.streamRecovery.spec.ts
orgs: agentOrgStreamingService.spec.ts
orgs: agentOrgContextsStore.spec.ts
orgs: agentOrgInspection.spec.ts
orgs: agentOrgRetainedRecovery.spec.ts
orgs: agentOrgRouteAgent.spec.ts
collaboration: peer-run-stream-session.test.ts
run-history: useWorkspaceHistorySubjectActions.coldHistory.spec.ts
app-runtime: standalone-application-host-delegation.test.ts
app-runtime: standalone-application-host-lifecycle.test.ts
node-access: codex-login-token-relay-docker.e2e.test.ts
remote-collaboration: remote-delegation-two-server.e2e.test.ts
remote-collaboration: peer-agent-stream.test.ts
remote-collaboration: remote-run-view-provider.test.ts
migrations: team-run-v1-production-upgrade.e2e.test.ts
migrations: custom-provider-readable-id-startup-migration.e2e.test.ts
migrations: agent-org-token-batch-boundaries.integration.test.ts
migrations: agent-org-history-candidate-safety.test.ts
migrations: agent-org-units-late-predecessors.test.ts
migrations: delegated-run-own-attachment-links-app-data-migration.test.ts
migrations: delegated-runs-late-predecessors.test.ts
migrations: legacy-token-usage-run-fold.test.ts
migrations: legacy-token-usage-source-decoder.test.ts
migrations: token-usage-run-records-v1-app-data-migration.test.ts
migrations: token-usage-run-records-v1-source-token-decoding.test.ts
migrations: definition-nonmutation-startup.test.ts
migrations: app-data-migrations.test.ts
migrations: app-data-migration-runner.test.ts
migrations: server-runtime-app-data-migration-gate.test.ts
migrations: token-meter-context-readings-migration.test.ts
server-lifecycle: prisma-import-lifecycle.test.ts
server-lifecycle: app-data-capability-readiness.test.ts
server-lifecycle: token-usage-current-schema-readiness.test.ts
ts-agent: native-tool-search-live.test.ts
ts-agent: llm-phase-compaction.test.ts
ts-agent: llm-phase-memory-compaction-configuration.test.ts
ts-agent: llm-phase-summary-port.test.ts
ts-memory: accepted-compaction-builder-anthropic.test.ts
ts-memory: compaction-planning-budget.test.ts
ts-memory: compaction-summarizer.test.ts
ts-memory: compaction-threshold-gate.test.ts
ts-memory: memory-manager-compaction-coordinator.test.ts
ts-memory: pending-compaction-executor.test.ts
ts-memory: working-context-compaction-output-validator.test.ts
ts-memory: working-context-message-window-planner.test.ts
stream-contracts: agent-presentation-contracts.test.mjs
stream-contracts: token-usage-run-summary-dto.test.mjs
agent-loop-event-sequence.test.ts.snap (also searched unlisted files)

Additional owner/export sweep after implementation (same command; additional hits):
is(Run|StandaloneRun|TeamMember)SummaryInUse|firstObservedPromptTokens|diagnosticEmitted|failedOperationId|tokenUsageUnitPrice(Summary|s)DtoSchema|createTokenUsageCompactionMarks|TeamTokenUsageAggregateState|fetchGeneration|seenUsageKeys|TokenUsageRunSummary|tokenUsageRunSummaryMapper|TokenUsageRunRecordCodec|token-usage-(stats|run-record-codec|presentation-dto)|TokenUsageEventEnrichmentTransformer|AgentRunTokenUsage|tokenUsageReconnectRead|compaction-completed-observation|agentStreamSnapshotApplication|agent-run-token-usage|token-meter-tps.page|TokenUsageCurrentSchema|mobileBuildChecks|web-generated-graphql-current
autobyteus-runtime: autobyteus-anthropic-prompt-caching-live.e2e.test.ts
autobyteus-runtime: autobyteus-claude-5-5-live.e2e.test.ts
codex-runtime: codex-model-call-timing.test.ts
claude-runtime: claude-call-usage-tracker-throughput.test.ts
antigravity-runtime: agy-call-throughput.test.ts
grok-runtime: grok-build-live-runtime.e2e.test.ts
grok-runtime: grok-build-runtime-replay.e2e.test.ts
compaction: autobyteus-compaction-cache-reuse-live.e2e.test.ts
token-usage: token-usage-display-field-capturer.integration.test.ts
token-usage: token-usage-persistence-processor.test.ts
token-usage: agent-run-token-usage-provider-name.test.ts
token-usage: token-cost-calculator.test.ts
token-usage: token-usage-snapshot-delta-normalizer.test.ts
run-history: open-task-tree-upgrade-startup.e2e.test.ts
```
</details>

## Checks Run

Implementation scope only. Environment as above, 2026-12-19. Commands, complete file arguments and commits are at the top of each linked receipt. IMP-01…14 in `0b194aa6fe`; IMP-15/16 in `932a6da03c`; IMP-17/18 with IR-002. Full local output in `/tmp/imp880-work/<two-digit ID>` (not durable); receipts keep relevant output. The listed probes print rather than assert: classify what they showed, not their zero runner exit.

| ID | Command / steps | Commit | Code & criteria | Result | Evidence / look for |
|---|---|---|---|---|---|
| IMP-01 | Both probe copies per README, unique temporary log, one worker | 16a4ea661c | pre-fix UC-001/004 | **Fail** (expected reproduction) | [Before](evidence/IMP-01-probes-before.txt): two 30281 rows failed_continue; agentFirst after next call still teamCard 700080; teamFirst missing runCard |
| IMP-02 | clean pnpm -C autobyteus-ts exec vitest run, 8 paths, --maxWorkers=1 | d042e86f25 | validator, gate, coordinator, summarizer, executor, agent loop AC-001…005 | Pass | [Native](evidence/IMP-02-native.txt) 117 tests; both “rearms across three” and held retry. IMP-14 supersedes only the 5-test long-history file |
| IMP-03 | pnpm -C each of Agent presentation / collaboration / Team stream contracts test | 9610024d69 | strict schema, derived transports AC-006…010 | Pass | [Contracts](evidence/IMP-03-contracts.txt) 31 + 40 + 12; built output committed 6303f7e435 |
| IMP-04 | pnpm -C autobyteus-server-ts exec vitest run, 8 filters, --no-watch --maxWorkers=1 | 1dc73d4b83 | SQLite upgrade and readiness; enrichment, persistence, roll-up and Team transport AC-006/007/010 | Pass | [Server](evidence/IMP-04-server.txt) migration 20261219120000 and 50 tests, 9 files |
| IMP-05 | pnpm -C autobyteus-web test:nuxt, 7 filters, --run --maxWorkers=1 | 5921a2f815 | status, projections, TPS, panel, Org/Team and snapshot refresh AC-003/006…009 | Pass | [Web](evidence/IMP-05-web.txt) 159 tests including 49 reconnect and 24 panel |
| IMP-06 | IMP-01 again, synthetic second summary carries true in place of deleted page mark; read flag from summary | 5921a2f815 | AC-001/006 | Pass | [After](evidence/IMP-06-probes-after.txt) 308477 / 309226 / 303938; both orders 245776, reports 2, note false. Growth-only series now suppresses after success, see IMP-14 for real retries |
| IMP-07 | nice -n 15 pnpm -C autobyteus-server-ts typecheck | 5921a2f815 | server, native build and contracts | Pass | [Server types](evidence/IMP-07-server-types.txt) 0 production; test baseline unchanged 848/275 |
| IMP-08 | nice -n 15 pnpm -C autobyteus-web typecheck | 391f5440c9 | Nuxt, Electron, scripts, cross-package usage | Pass | [Web types](evidence/IMP-08-web-types.txt) 0 production; test baseline unchanged 85/35 |
| IMP-09 | pnpm check:contract-dist, concurrency 1 | 391f5440c9 | all tracked DTO builds | Pass | [Dist](evidence/IMP-09-tracked-dist.txt) 3 match |
| IMP-10 | clean pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others/web-generated-graphql-current.test.ts --no-watch | 391f5440c9 | source-schema codegen:check routine, AC-007/009 | Pass | [Codegen](evidence/IMP-10-codegen.txt) 1 test including changed-schema control |
| IMP-11 | clean temporary Nuxt component preview in headless Chrome, see below | 391f5440c9 | failure row, stale and next reading, AC-003/007/008 presentation | Pass | [Preview](evidence/IMP-11-preview.txt) two sizes, errors empty, three cleanup flags true |
| IMP-12 | NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/build-release/mobileBuildChecks.spec.ts --maxWorkers=1 | 5921a2f815 | demo source operation coverage | Pass | [Mobile](evidence/IMP-12-demo-operations.txt) 8 tests |
| IMP-13 | pnpm -C autobyteus-web: guard:web-boundary, guard:localization-boundary, audit:localization-literals | 5921a2f815 | web and localization constraints | Pass | [Boundaries](evidence/IMP-13-boundaries.txt) 3 passes, zero unresolved findings |
| IMP-14 | clean pnpm -C autobyteus-ts exec vitest run tests/unit/memory/compaction-long-tool-history.test.ts --maxWorkers=1 --reporter=verbose | 391f5440c9 | extended synthetic executor: above trigger, retry success and repeated refusal, privacy AC-001/003…005 | Pass | [Long history](evidence/IMP-14-long-history.txt) 7 tests, 986002 characters, 769,427 → 839,167 → 871,744 then held |
| IMP-15 | pnpm check:test-catalog; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py | 0b194aa6fe | catalog, licenses, paths | Pass | [Project](evidence/IMP-15-project.txt) 3 exit=0, 3661 tests in 65 groups |
| IMP-16 | pnpm check:module-cycles --ticket | 0b194aa6fe | committed ticket vs origin/personal, base 90da83f64f | Pass | [Cycles](evidence/IMP-16-cycles.txt) 0 new reciprocal pairs, two depth reports of one accepted dependency |
| IMP-17 | clean pnpm -C autobyteus-server-ts exec vitest run tests/app-data-migrations --no-watch --maxWorkers=1 --reporter=default; build backend SDK with dependencies and rerun four unloadable files | 631b7989f7 | CR-002, AC-010: all per-migration tests, including the three shared helper consumers | **Fail** (F-003 only); **Pass** for all 15 CR-002 cases | [Migrations](evidence/IMP-17-migrations.txt) 692 passing, 7 failing plus 4 SDK load errors → 17 further passes; total 709 passed, 7 known failures |
| IMP-18 | pnpm check:test-catalog; git diff --check; read native docs lines 199–220 against validator 107–124 | 631b7989f7 | CR-001/002, AC-001/010 | Pass | [Catalog and docs](evidence/IMP-18-catalog-docs.txt) 3661 tests in 65 groups, no whitespace errors, only no_recent checks the input budget for acceptance |

- IMP-17: the first invocation could not load four unrelated specs because the untracked application SDK contracts dist was absent. Built via `pnpm --filter '@autobyteus/application-backend-sdk...' run build` and reran only those four (all passed); moved temporary output out of the worktree. Compared full failed case names with CRR-001 checks D. All 15 column failures are gone. Only the seven F-003 registration-order cases remain, missing `20261216_remove_old_model_routing_logs`; their files and the registry match base 90da83f64f. No assertions relaxed. The separate NAS-80 failure in F-003 is outside this suite. Follow-up already sent; do not treat the whole suite as green.
- IMP-16 dispositions: depth 2 agent-execution/events → runtime-management; depth 3 agent-execution/events/processors → runtime-management. Both are compaction-completed-observation.ts:3 importing RuntimeKind; verified runtime-kind-enum.ts has no imports. ARCH-REV-003 accepted this exact edge; no new membership, no other warning.
- No base merge or rebase. No production changes after 5921a2f815. IR-001 later changed the native history spec, rechecked in IMP-14. IR-002 changes only the fixture lists and native docs; reuse IMP-02…16 for unchanged code, and CRR-001 checks A–H where applicable. No production source, generated code, build input or UI changed since those checks. No generated drift or baseline increases. No recommendation to repeat unchanged results. Integrated cycle mode and post-merge gates still required after integration.
- Not run: independent API/E2E, full suites, fresh builds, phone, real agent or paid/live checks. See below. Development subset runs superseded by listed checks; no product failure remains from implementation checks.

## Frontend Rendered-Result Check

IR-002: unchanged frontend; IMP-11 remains applicable. No new UI spec; design D-2, D-4…6 and AC-003/006…009 retain the existing failure row, muted reading and threshold. Reviewed the existing CompactionStatusRow/presentation helper, TokenUsageMeterPanel, TPS and Team rows, scope and localized labels. Used TESTING.md's browser fixture surface: temporary page based on the Token Meter TPS fixture, actual components and Pinia, synthetic data and mocked node bootstrap. The row and meter are **independent examples**, not a failed compaction setting the note.

- IMP-11 at 440×900 [waiting](evidence/IMP-11-before440.png) / [next](evidence/IMP-11-after440.png) and 320×900 [waiting](evidence/IMP-11-before320.png) / [next](evidence/IMP-11-after320.png). Clicked Compacted, Next, focused Calculation details and pressed Enter to open/close at both widths. Checked wrapping of the failure reason and retry size, card grouping, narrow stacked totals, intact threshold, no clipping and the grey 70.0% / note changing to blue 24.6% / no note. No visual correction needed.
- First two temporary harness trials failed the browser console check: no node answered the app's update-notifications WS and voice-input availability check. Added explicit stubs to the local preview only; rerun clean, route removed, Nuxt stopped, browser closed. The independent TPS probe may also need these stubs in fixture mode; inspect IMP-11 if using it. No committed probe runner executed. Team first-read failure → loading/unavailable (never zero) covered by IMP-05 component test, not manually verified on device. No Electron, live model, real reconnect or latency conclusion from this preview.

## Downstream Coverage Hints / Suggested Scenarios

- Ensure the above-trigger rule and low-configured-trigger evidence remain in review; do not reinstate a summary budget. Reuse IMP-02/14 for deterministic chains, user retry, privacy and working-context integrity.
- Exercise real stream fan-out, repeated/delayed copies and offscreen members; verify accounting, TPS and latest prompt separately. Include Claude completion with no immediate reading, native summary call, Codex direct reading, no reading, stale duplicate after the next call. Use synthetic scripted events only, not a provider substitution.
- Measure AC-008 **from next call completion to changed card** for Team member and standalone, not from compaction or by the fixture clock. Include reload/another window/restart and first-read failure plus stale/in-flight failure for each AC-009 projection, including delegated Team member and Org Team; Team total never zero by default.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Independent group pick and executable coverage are outstanding. In isolated test-owned data exercise migration startup/restart and real transport plus running-app journeys, affected phone surface (mobile-shell), remaining others including env -i conversation-order, and broader applicable suites per TESTING.md. Check demo build and required fresh-clone build coverage for generated, contract and Prisma changes. During validation: no workflow dispatch, publication, paid calls, private traces, live data edits or model substitutions. Escalate an unavailable check for an evidence decision instead of relaxing constraints. Delivery owns integration, integrated gates and the one approved beta (SR-006).
