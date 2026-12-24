# Investigation Notes

## Investigation Meta

- Package identifier: `token-area-per-provider`
- Request / ticket: Project Task `autobyteus-687` in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a` (delegated by `/project_task_manager`, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), 2026-12-01
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider`
- Repository mode: `Git`
- Task worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider` / `codex/token-area-per-provider`
- Resolved base remote / branch / revision: `origin/personal` @ `b835c56f5c` (fetched 2026-12-01)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created from refreshed `origin/personal`; ticket folder `tickets/in-progress/token-area-per-provider/`
- Bootstrap blocker: None
- Current solution revision ID: N/A (audit in progress)
- Authorities read (requirements reading gate; 2026-12-01): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`; repository `AGENTS.md`
- Investigation status: Audit in progress


## Initial Request And Clarifications

- Original request (Task autobyteus-687, founder's words read by the PM, 2026-12-01): "if you're switching between providers, then you just list the tokens that each provider took … for this provider, how much money and so on." His screenshot (not kept here: it showed his own workspaces, and this repository is public): every cost cell reads "Mixed currencies/providers".
- Dispatch comment (2026-12-01): one Task for all token work; the goal is transparency; audit the whole token area, report every problem with evidence and put the list to the founder before the fixes are sized; problems found go into this Task.
- Merged items: autobyteus-56 (Codex cache writes, pricing gaps), 57 (stale standalone roll-up), 307 (FU-005 end date, FU-002 cache-write split, FU-001 period meaning), 89 (one number locale), 50 (refactors R-1–R-4, last round).
- Constraints: synthesized test data only; test servers under `env -i` with an allowlist; stored-data change needs a backup and the founder's approval; no release without his word.

## Evidence Handling Note

- Reproductions use synthesized payloads and the real model catalog (no user data).
- To size the problem, read-only aggregate counts were taken from this node's `~/.autobyteus/server-data/db/production.db` (`sqlite3 -readonly`, counts and sums only, 2026-12-01). No row was changed and none of it enters tests, screenshots or the repository.
- The screenshot's run (309.43M gross input, Computer Use Operator) has no matching record on this node (no record with 187,313 thinking or 613,253 cache-write tokens; the newest `computer_use_operator_*` record is 24.8M). It was taken on another node or install; the mechanism is reproduced with synthesized data instead.

## Source Log

| Date | Type | Source / command | Finding |
| --- | --- | --- | --- |
| 2026-12-01 | Code | `autobyteus-server-ts/src/token-usage/projections/token-usage-pricing-summary.ts`, `token-usage-run-record-state.ts` `applyTokenUsageContribution` | One run record holds one merged `pricingSummary`; `apiCostStatuses` is a distinct-value summary, so two different statuses (e.g. `estimated` + `price_missing`) become `mixed`. Costs keep adding up regardless. |
| 2026-12-01 | Code | `token-usage-cost-summary-aggregate.ts` `buildTokenUsageCostSummaryAggregate` | Roll-ups (standalone with delegated copies, Team, Org) merge records the same way. Costs are nulled only when currencies differ. |
| 2026-12-01 | Code | `autobyteus-web/components/workspace/usage/tokenUsageFormatting.ts` `formatCost` | Status `mixed` returns the text "Mixed currencies/providers" for every cost cell, even when a cost number exists. |
| 2026-12-01 | Code | `autobyteus-web/stores/tokenUsageMeterStore.ts` l.97-218 | Live team aggregate also forces every cost to null when the status is `mixed`. |
| 2026-12-01 | Code | `autobyteus-ts/src/llm/supported-model-pricing.ts` `pricing()` | Every catalog price is USD (`currency: 'USD'`); no other currency exists in the product. |
| 2026-12-01 | Code | `prisma/schema.prisma` `TokenUsageRunRecord`, `TokenUsageAnalyticsDailyFacet` | Per-run storage is one row of lifetime totals with a merged identity summary. Daily facets are per UTC day x runtime/provider/model across all runs (no run id). |
| 2026-12-01 | Data (read-only) | `select count(*) from token_usage_ledger_events` = 0 | No per-call history exists; old runs cannot be split by provider after the fact. |
| 2026-12-01 | Data (read-only, aggregate) | `token_usage_run_records` counts | 2,885 run records; 108 show cost status `mixed`; **0** have mixed currencies; 16 used >1 runtime, 78 used >1 model. The 108 hold about USD 6,570 of computed cost that the Meter hides behind "Mixed currencies/providers". |
| 2026-12-01 | Data (read-only, aggregate) | mixed runs grouped by identity and missing dimension | 45 single-runtime single-model runs are "mixed" because a Claude SDK end-of-turn remainder had no price (`claude_sdk_selected_configured_price`); 41 because one model had no catalog entry (`model_not_found`). |
| 2026-12-01 | Code | `token-usage-run-fold.ts` l.123-133, `token-usage-run-accumulator.ts` | A `claude_sdk_result` remainder is priced only when the selected model row matched; otherwise `price_missing`, which mixes the run's status. |
| 2026-12-01 | Data (read-only, aggregate) | daily facets with non-`estimated` status | Unpriced models in use recently: Antigravity `gemini-4-neon-medium` (318M tokens, to 2026-11-30), Claude SDK `claude-fable-5-2` (238M, to 2026-11-30), Codex `gpt-6.2-astra` (Nov), `gpt-6.1-sol` (2.1B, Oct); Antigravity effort-suffixed ids (`gemini-3.8-flash-low/medium/high`, `gemini-3.7-flash-high`, `gemini-3.1-pro-high`, `claude-sonnet-5-5-medium`, `claude-opus-5-5-medium`). |
| 2026-12-01 | Measured | probe `TokenPriceConfigProvider.resolvePolicy` (temporary test, removed) | `claude-fable-5-2`, `gemini-3.8-flash-low`, `gemini-4-neon-medium`, `gpt-6.1-sol`, `gpt-6.2-astra` → `missing / model_not_found`; `claude-sonnet-5-5` $2/$10; `gpt-6.1-terra` $1/$5 (≤272K), $2 long context. |
| 2026-12-01 | Code | `codex-thread-token-usage.ts` l.96-98 | Codex cache-write tokens still not mapped (null) — autobyteus-56 (a) still open. |
| 2026-12-01 | Code | `runtime-management/claude/client/claude-sdk-spawn-environment.ts` (auth mode `cli` default / `api-key`); `codex-agent-runtime-strategy.ts` (`account/read`); `codex-app-server-launch-config.ts` (relay = API key) | The runtimes can tell login (subscription) from API key at launch, but nothing records it on usage. The Meter prices every Codex/Claude run at API list price; only Claude runs carry "Configured API-equivalent estimate — not a subscription charge." Codex runs carry no such note. |
| 2026-12-01 | Code | `useTokenUsageWorkspaceScope.ts` l.168-179 | Standalone roll-up refetch follows only the host's own exact-summary `revision`; a delegated copy's calls do not refresh it — autobyteus-57 still open. |
| 2026-12-01 | Code | `token-usage-run-repository.ts` l.95-110; `TokenUsageRunDetailsView.vue` l.131 | `runCreatedAt lte endDate` with a bare date (00:00 UTC) hides today's runs — FU-005 still open. The default end date is computed with `toISOString()` (UTC day), not the local day. |
| 2026-12-01 | Code | `statistics-provider.ts` | Run details and the per runtime/model table choose runs by creation time and show lifetime totals (FU-001). The per runtime/model table groups whole runs by merged identity: a switched run lands in a "Mixed" row with all its tokens. The Analytics view uses daily facets by observation day (UTC, stated in the UI). |
| 2026-12-01 | Code | `analytics/TokenUsageBreakdown.vue` l.137, 162, 201 | One cache-write value, no 5m/1h split — FU-002 still open. |
| 2026-12-01 | Code | `tokenUsageStatisticsUi.ts` `formatCostCell` | Statistics shows "$X mixed est." for the same status the Meter hides as "Mixed currencies/providers". |
| 2026-12-01 | Code/git | `tokenUsageFormatting.ts`; commit 8aa5647d58 (autobyteus-426 D-17) | Tokens, costs and TPS already use the app locale (autobyteus-89 mostly fixed). Percentages still use `toFixed` ("97.0%" in every language). |
| 2026-12-01 | Code | `TokenUsageMeterPanel.vue` l.84-123 | "TOTAL ESTIMATE" heads a token count; "Pricing details" names only the latest model; nothing says a standalone run's totals include delegated copies, while latest model/runtime/prompt are the host's own. |
| 2026-12-01 | Code | `claude-session.ts` l.403, `claude-text-segment-projector.ts` l.131/163; `team-agent-event.ts` l.38, `agent-presentation-event.ts` l.53; `tokenUsageMeterStore.ts` 496 lines | Refactors R-1–R-4 (autobyteus-50) all still apply. |

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Artifact |
| --- | --- | --- | --- | --- |
| `env -i PATH=$PATH HOME=$HOME npx vitest run tests/unit/token-usage/projections/token-usage-mixed-provider-reproduction.test.ts` (server) | A: Claude Sonnet 5.5 (priced) then Claude Fable 5.2 (no catalog price) in one run | status `mixed`, currency `USD`, total USD 2.10 present in the summary; the web formatter shows "Mixed currencies/providers" in every cost cell | Reproduced | `autobyteus-server-ts/tests/unit/token-usage/projections/token-usage-mixed-provider-reproduction.test.ts` |
| same | B: Claude Sonnet 5.5 then GPT-6.1 Terra, both priced USD | status `estimated`, one USD 0.45 total, unit prices "varies", no per-model split anywhere in the summary | Reproduced | same |
| same | C: identity after a switch | record keeps `modelIdentifiers: mixed`; no per-provider totals field exists | Reproduced | same |

- Temporary diagnostics: a price probe test (`tests/unit/tap-probe/price.test.ts`) was created, run and deleted.
- Reproduction for implementation: the reproduction test above asserts today's behaviour; the fix rewrites its expectations.

## Audit Problem List (P-*)

See requirements-doc.md once written; the list as reported to the founder on 2026-12-01 is in `audit-report.md`.

## Coordination Notes

- 2026-12-01, PM: v1.5.15-beta.6 is being cut from origin/personal; nothing is merged into origin/personal until the PM says the release is out. This ticket is in audit/design; no merge planned. Rebase on the new origin/personal before implementation.
- 2026-12-01, PM: beta.6 released (tag b0b34c8fe0; origin/personal 373d9e42cd); merge hold lifted. The branch is updated from origin/personal before implementation.
- 2026-12-02, PM: quiet window 13:30–14:15 CET (from 13:25 until the PM says it is over): no build, tsc, test, probe or live run in this ticket; reading, editing and git allowed.
- 2026-12-02, PM: quiet window over (13:57 CET). TESTING.md load rule: one heavy run at a time, no wait loops.
- 2026-12-03, PM: release freeze for v1.5.15-beta.8 — merge nothing into origin/personal until the PM ends it; branch work continues.
- 2026-12-03, PM: release freeze over (beta.8 published; origin/personal 251999bb7f).

## Founder Input 2026-12-14: Cost Management

- Words (voice): "we should rethink … token management, cost management now … for subscriptions user has no worries at all but when I'm using my API I have a lot of worries … I should be able to set … if I'm using API key … what is the budget for example $200 and when $200 is used up … it should stop that agent … and I'm able to switch … for companies … for employees … I need to set up a hard limit for the token usage."
- Facts checked (Read, 2026-12-14, origin/personal b8485fcf1b):
  - No budget or cost-limit feature exists (no code, no GLOSSARY entry); autobyteus-668 (token-cost budget) is a separate Task, unreadable from this Task; FU-646-01 (usage-limit-fallback-646 follow-ups) sketched a cost detector on the run event hub that publishes `cost_budget_reached` for the Model Router.
  - Provider keys live in the node's vault, one per provider (`provider.<name>.api-key`).
  - Provider relay (GLOSSARY): a relayed node holds no provider credential; its runtimes' calls go through its relay node, which attaches the key. This is where a company's key can sit while employees use relayed nodes: the only place a limit cannot be bypassed by the employee's own node. Whether the relay can read usage from the provider responses it forwards is not yet known (needs a probe).
  - Usage and cost are known only after a call (per-call usage); a limit can stop the next call, not the one already running.
- Classification: new behavior beyond the approved 687 scope (Out of Scope lists the budget, 668) → scope decision for the founder (DEC-009).

## Budget Investigation (2026-12-14, base origin/personal b8485fcf1b after rebase)

| Source | Finding |
| --- | --- |
| `tickets/done/usage-limit-fallback-646/design-spec.md` (C-1, DS-001–DS-005) | The run event hub (`run-events/run-event-hub.ts`) publishes kinds to listeners; `UsageLimitDetector` publishes `usage_limit_reached`; `RuntimeExhaustionView` keeps the exhausted runtimes/models that fallback and delegation skip; `UsageLimitSwitchListener` stops and switches a run (Model Router first, then history) when the fallback setting is on, else the run stays stopped with a notice. A used-up budget can be one more kind on this hub, and a key whose budget is used up can be "exhausted" in the same view. |
| `follow-ups.md` FU-646-01 | The founder's earlier sketch: cost detector on `TOKEN_USAGE_UPDATED` → `cost_budget_reached {agentRunId, runtime, spent, budget}` → stop or switch. |
| `secret-management/catalog/provider-credential-catalog.ts` l.25-40, 85-95 | One vault key per provider (`provider.anthropic.api-key`, `provider.openai.api-key`, `provider.grok.api-key`, `provider.google.ai-studio.api-key`, …); Claude Agent SDK in API-key mode uses `provider.anthropic.api-key`; provider relays attach the relay node's vault key. So "which key paid" is: this node's vault key for the provider, or a relay node's key. |
| `llm-management/provider-usage/*` | Provider balance reads exist for DeepSeek and Kimi (money balance) and Anthropic (only "credit balance too low"); OpenAI, Google, xAI report no balance. A budget cannot rely on provider-reported spend; it counts AutoByteus's price-list estimate. |
| Per-call usage (token-meter-accuracy D-1) | Cost is known after each model call; a budget can stop the next call, not the running one. |

## Scope Added 2026-12-17 And 2026-12-19

- 2026-12-17 (PM, founder's decision): autobyteus-873 merged in: autobyteus-314 FU-001, FU-004, FU-005 and autobyteus-778 FU-001. 2026-12-19 (PM, founder's decision): F-004 of autobyteus-880, web only, no migration for that fix.
- Findings: `audit-report.md` section F.
- Correction: autobyteus-314 (merged 2026-12-16) removed `RuntimeExhaustionView`; the Budget Investigation table above describes the code before it. Routing now reads blocked models live (`available-agent-runtimes`, `ModelBlock {until, by}`); `usage-limit-listener.ts` proposes or switches.
- Anthropic: `probes/anthropic-cap-free-read-probe.mjs` (test vault key, `env -i`, `count_tokens`: no model run, not billed) answered 400 `invalid_request_error`, "You have reached your specified API usage limits. You will regain access on 2027-01-01 at 00:00 UTC." This settles 778's open point: the free read does show a spend limit.
- Documentation read 2026-12-19: https://platform.claude.com/docs/en/api/rate-limits and /errors (customer limit 400; tier cap 429 without `retry-after`); https://platform.kimi.com/docs/api/errors (`exceeded_current_quota_error`, `rate_limit_reached_error`). Read through search summaries; the design confirms them on the pages.
- 880's earlier design for F-004 (`16a4ea661c`, `391f5440c9`) is a reference only; it used a stored column, which is out here (DEC-017). Its design case (Case 61) is added with this ticket's design.
- Checks on this base: the reproduction and the contract prototype pass (8 of 8).
- 2026-12-20, PM: release hold. No beta or stable from `personal` until the autobyteus-882 fix (Grok 2.x startup; `346594bde1` offers a switch to an incompatible Grok) is merged with passing checks, confirmed by the 882 coordinator. Before any release of this ticket, delivery checks that the hold is lifted. No release is being prepared here.
- 2026-12-20, PM: the autobyteus-882 release hold is lifted (v1.5.20-beta.4 shipped). This authorizes no new release; this ticket's own gates stand.

## Product Design (requested 2026-12-21)

- Delegated to `/product_team` with `product-design-request.md`: team run `product_team_9a038b61f3b74d618094b769e13ba6b1`, coordinator `product_ui_ux_designer_88f3f978ca5c4eaebd4f6715a400591f`. No Task ID (part of autobyteus-687).
- On return: review for logic and consistency against the request's "What I Will Check", the contract and the requirements; send findings back until it passes; then the founder checks.
- Facts found on 2026-12-21 (base 37759a4616): several labelled keys per provider (`secret-management/keyrings/`); `RunKeys.keyFor` is asked for every call paid by a key (`provider-client.ts` for the own runtime, `provider-relay-proxy-routes.ts` `forwardWithVaultKey` for the others) but gives out a held key without a check (`run-keys.ts`); a key problem already reaches the failed turn (`default-agent-run-event-pipeline.ts` l.36); a relay node reads no usage from calls it makes for others; media clients emit no usage; the page's per-call token and cost fields are read only by its own adding-up (`tokenUsageMeterStore.ts`, `tokenUsageUnitPriceSummary.ts`).

## Architecture Investigation (2026-12-23, base origin/personal 959f3da568)

Read this day: the team's `shared/design-principles.md`, `DESIGN.md`, the migration guideline, `docs/design-cases.md`, and the code named here.

| Source | Finding |
| --- | --- |
| `token-usage-run-accumulator.ts`, `token-usage-run-fold.ts`, `token-usage-run-record-state.ts` | One transaction per call; one place decides what a call adds. A Claude turn result that matches no model has no tokens |
| `app-data-migrations/migrations/{token-usage-run-records-v1,agent-org-flat-team-families-v1}`, guideline "Deployment order" | Both run after the SQL step and use `token_usage_run_records`: its columns cannot be dropped now. `pricing_summary_json` is the only unused column without a default |
| `run-keys.ts`, `agent-run-termination.ts` l.187-199, `agent-run-resource-manager.ts` l.137 | A run's key is released only after its last events are saved |
| `node-keyrings.ts`, `autobyteus-ts/src/secrets/shared-vault-client.ts` | With a connected vault, `view()` lists only that vault's keys, and none after a restart while it is not reachable: "not in the list" does not mean "removed" |
| Prototype W10 (`token-usage-runtime-model-contract-prototype.test.ts`), real tracker, result builder and fold | A Haiku run with a compaction records two model names, `claude-haiku-4-5-20251001` and `claude-haiku-4-5` |
| `child-rows-feed.ts`, `delegation-index.ts` l.193, 358, 371, `run-status-service.ts` l.359, web `runStatusFeed.ts` l.141-178 | A channel that tells every run above a change exists, with reconnect and hidden page handled. Corrected after ARCH-REV-001: `runOfAgent` (l.358) knows only runs that a Task entry names |
| `delegated-run-agents-reader.ts` | Finds an Org's delegated agents; its own agents need one more read. `agentsOf` reads a run's files, so it answers for a stopped run too |
| `agy-stream-event-converter.ts` l.183-207, `antigravity-model-catalog.ts` | Provider from the name's start; nobody owns the `-low`, `-medium`, `-high` ending |
| OpenAI prompt caching guide, https://developers.openai.com/api/docs/guides/prompt-caching (read through WebFetch) | "ordinary input" = input - cached - cache writes: writes are inside the input |
| https://developers.openai.com/api/docs/pricing, https://aistudio.google.com/docs/pricing (redirect from ai.google.dev), https://platform.claude.com/docs/en/models/fable-5-2/overview | Prices in `design-spec.md`, Guidance. Opus 5.6 and Sonnet 5.6 are not in the catalog either |
| Android and iOS packages | No token usage |

Tests run: contract prototype 7 of 7, reproduction 3 of 3 (`env -i`, made-up data). The spend-limit part of the prototype moved to `spend-limits/limit-prototype.ts.txt`.

### Supplements

`data-contract.md` (canonical contract), `audit-report.md`, `product-design-request.md`, `probes/`, `mockups/` (early, illustrative), `spend-limits/` (second ticket, autobyteus-937); UI design: `tickets/done/token-area-687/` in `/Users/normy/autobyteus_org/autobyteus-web-design`, branch `personal`, commit `6d1adf32`.

### After The Final UI Package (2026-12-23)

| Source | Finding |
| --- | --- |
| `ui-ux-spec.md` A-8 and the decision of 2026-12-22 | A member's figures include its delegated runs. `getTeamMemberSummary`, `AgentOrgMemberRunViewProjectionService.getTokenUsageSummary` return the member's own record only |
| `delegated-run-resolver.ts` l.51, l.89 | Only the agent that delegated a run can give it another Task: one delegator per run |
| `delegation-index.ts` l.224, l.326; `task-execution-resource-port.ts` l.21 | Every Task entry names `delegatorAgentRunId`; the index has the subtree of a run, not yet of an agent |
| `token-usage-run-aggregate.ts` `buildRollUpSummary` | A sum keeps the agent's own latest prompt and context already |
| `activeAgentWorkspaceTarget.ts` | Delegated agents and members opened inside another run are views of their own; today they read `getAgentRunTokenUsageSummary` |

### After Architecture Review Round 1 (ARCH-REV-001, 2026-12-23)

| Source | Finding |
| --- | --- |
| `active-collaboration-root-directory.ts`, `root-team-run.ts` l.234-238 and l.456-492, `live-agent-org-container.ts` l.151 | Live roots are registered with or without Tasks, until their agents have stopped and their last events are saved. An Org container claims no agent: its unit runs do |
| `org-container-directory.ts` l.230-248 | Former units are in the container file, and `containerOfSync` answers for them; `unitRunsOf` leaves them out on purpose for the Team tab |
| `task-statistics-tree-builder.ts` `teamRow` | Adds up only the records it is given |
| `server-runtime.ts` l.158 and l.187 | The coverage record is created before the app-data migrations run |
| `shared-vault-client.ts` l.54-57, l.94-106 | A failed list is not held back unless a key is held: each later `list()` waits again |

### After API/E2E Round 1 (API-REV-001, CRR-003, 2026-12-24)

| Source | Finding |
| --- | --- |
| `token-usage/projections/token-usage-run-record-state.ts` `addToRuntimeModelRow` | A row adds up all calls of its runtime model and keeps the price status `mixed`: how many tokens had no price is lost |
| `token-usage/projections/token-usage-analytics-contribution.ts` `costSignature`; `git log -S` | Price status and missing parts are in a daily row's identity since the first commit of the table (`f5be85b041`, 2026-08-22) and never changed: the count of a daily row follows from its tokens |
| `token-usage/pricing/token-cost-calculator.ts` | Names of the missing parts. With price steps and no reported input the first step's prices are used, so the output has a price. `price_missing` always means the whole call |
| `prisma/migrations/20261223120000_token_usage_runtime_models` | On the ticket branch only, not released: a column can be added in place |
| VIS-04, VIS-34, A-2, A-5, A-6a of the UI design | Earlier usage priced in part: the row says "part has no price"; the card above it has no line. In Run details the amber count stands under a run's amounts |
| Web `usageFormatting.ts`, `UsageMoneyFigures.vue`, `RuntimeModelUsageList.vue`, `RunRuntimeModels.vue` | Own copy of the server's rule in `groupFigures`; the remark exists only in the row's amount, which the only row of a run does not show |

Checked by running, 2026-12-24 (a throwaway test, removed; `env -i`, made-up data): the rule of the data contract, § 3, on 5,000 random calls through the real `TokenCostCalculator.applyPolicy`. It gives exactly the tokens that got no cost, for each call and for the sums of 65 daily-row identities. Not covered: `standard_input_tokens`, price steps, the fold, M-1 and the page; these were read in the code. The reviewer reproduced the wrong counts with the real functions (CRR-003).
