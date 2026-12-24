# Token Area Audit — autobyteus-687 (2026-12-01)

Put to the founder in the Solution Designer's conversation on 2026-12-01, before the fixes are sized.
How each finding was established: **Reproduced** (synthesized data, real catalog), **Read** (code), **Counted** (read-only aggregate counts on this node's database; no row changed, nothing enters tests or screenshots).
Evidence detail: `investigation-notes.md` (Source Log). Mock-up: `mockups/per-provider-meter.png` (synthesized data).

## A. The mixed case (the lead item)

| ID | Problem | How established |
| --- | --- | --- |
| P-01 | A run keeps one combined cost. As soon as two parts differ in price status (one priced, one without a price), every cost cell turns into "Mixed currencies/providers", although the dollar total exists in the record. | Reproduced (`token-usage-mixed-provider-reproduction.test.ts` A: status `mixed`, USD 2.10 hidden); Read (`token-usage-pricing-summary.ts`, `tokenUsageFormatting.ts`) |
| P-02 | The words are wrong: every price in AutoByteus is in USD, so currencies are never mixed. On this node, 108 of 2,885 runs show "Mixed"; 0 of them have mixed currencies; together they hide about USD 6,570 of computed cost. | Read (`supported-model-pricing.ts`); Counted |
| P-03 | Even a run that never switched can show "Mixed": a Claude Agent SDK end-of-turn top-up (compaction/helper calls) without a matched price marks the run's price status as mixed (45 of the 108). | Read (`token-usage-run-fold.ts` l.123-133); Counted |
| P-04 | When all parts are priced, a switched run shows one total; unit prices say "varies"; "Pricing details" names only the latest model. Nobody can see which provider cost what. | Reproduced (B); Read (`TokenUsageMeterPanel.vue`) |
| P-05 | Nothing stores usage per provider within a run: one row per run with lifetime totals; the daily statistics are per model but not per run; no per-call history exists (the old ledger table is empty). The PM's premise that "the ledger already keeps tokens and cost per runtime and model" holds for the daily statistics, not per run. Showing a split needs new stored data from now on; existing runs cannot be split afterwards. | Read (`schema.prisma`); Counted (ledger rows = 0); Reproduced (C) |
| P-06 | Team, Org and standalone roll-ups (with delegated copies) merge the same way: one member on an unpriced model turns the whole team's cost into "Mixed". The live team total in the web app does the same. | Read (`token-usage-cost-summary-aggregate.ts`; `tokenUsageMeterStore.ts` l.97-218) |
| P-07 | A standalone run's panel silently includes its delegated copies in tokens and cost, while "Latest prompt", latest model and runtime are the host's own. The panel does not say what it counts. | Read (`token-usage-run-aggregate.ts` roll-up; panel texts) |
| P-08 | The roll-up refreshes only when the host itself saves; while a delegated copy works, the host's totals stay stale (autobyteus-57, still open). | Read (`useTokenUsageWorkspaceScope.ts` l.168-179) |

## B. Prices and billing

| ID | Problem | How established |
| --- | --- | --- |
| P-09 | Models in use have no price: Antigravity `gemini-4-neon-medium` (318M tokens, through 2026-11-30), Claude `claude-fable-5-2` (238M, through 2026-11-30), Codex `gpt-6.2-astra` (November), `gpt-6.1-sol` (2.1B, October); Antigravity ids with an effort suffix (`gemini-3.8-flash-low/medium/high`, `gemini-3.7-flash-high`, `gemini-3.1-pro-high`, `claude-sonnet-5-5-medium`, `claude-opus-5-5-medium`) never match the price list (autobyteus-56 b, wider than reported). | Measured (price probe); Counted |
| P-10 | Codex cache-write tokens are not read (autobyteus-56 a, still open; always 0 in probes so far). | Read (`codex-thread-token-usage.ts` l.96-98) |
| P-11 | The Meter does not know whether a run is billed per token (API key) or by a subscription (Claude login, ChatGPT login). Every Codex and Claude run gets an API-list-price "Estimate". Only Claude runs carry "not a subscription charge"; Codex runs say nothing. So the premise "a subscription runtime shows no price today" does not hold. The runtimes do know at launch (Claude auth mode, Codex `account/read`, relay = API key); it is just not recorded with usage. | Read (`claude-sdk-spawn-environment.ts`, `codex-agent-runtime-strategy.ts`, panel) |
| P-12 | Claude Agent SDK helper calls (Haiku) are left out of totals and cost (an October decision, 0.03 % of spend) and nothing says so. Minor. | Read (token-meter-accuracy SR-003) |

## C. Token Statistics page

| ID | Problem | How established |
| --- | --- | --- |
| P-13 | Run details hides runs created today with the default range (end date read as 00:00 UTC, inclusive) — FU-005, still open. Also the default "today" is the UTC day, not the local day. | Read (`token-usage-run-repository.ts` l.95-110; `TokenUsageRunDetailsView.vue` l.131) |
| P-14 | Run details and the "by runtime/model" table count runs **created** in the period, with their lifetime totals; the Analytics view counts usage **observed** in the period (UTC days). Two parts of one page answer different questions for the same dates (FU-001). | Read (`statistics-provider.ts`, `token-usage-analytics-range-policy.ts`) |
| P-15 | The "by runtime/model" table puts a switched run, with all its tokens, into one "Mixed" row instead of splitting it across the models it used. | Read (`statistics-provider.ts`) |
| P-16 | Run details shows "$X mixed est." for the same runs the Meter shows as "Mixed currencies/providers" with no number: the two screens disagree. | Read (`tokenUsageStatisticsUi.ts`) |
| P-17 | The analytics breakdown shows one cache-write value, without the 5-minute and 1-hour split (FU-002, still open). | Read (`TokenUsageBreakdown.vue`) |

## D. Meter wording and formatting

| ID | Problem | How established |
| --- | --- | --- |
| P-18 | The card "TOTAL ESTIMATE" sits above a token count; tokens are measured, only the cost is an estimate. | Read (panel) |
| P-19 | Locale (autobyteus-89): tokens, costs and TPS already follow the app language (fixed in autobyteus-426, commit 8aa5647d58). Percentages still do not ("97.0%" in every language). | Read; git |

## E. Cleanup (autobyteus-50, last round)

R-1 dead Claude partial-stream path, R-2 one token-usage details type and mapper, R-3 split `tokenUsageMeterStore.ts` (496 of 500 lines), R-4 fold returns `contributes`: all still apply (Read).

## Proposed rounds (one ticket)

1. Per-provider Meter and honest labels: P-01–P-08, P-11, P-18 (needs new stored data per run and provider, additive).
2. Prices and Statistics: P-09, P-10, P-12–P-17, P-19.
3. Cleanup R-1–R-4.

## F. Added 2026-12-19: autobyteus-873 and F-004 of autobyteus-880

Base checked: `origin/personal` 90da83f64f. Evidence of other tickets is cited, not repeated.

| ID | Problem | How established |
| --- | --- | --- |
| P-20 | A Team member's usage reaches the page on two streams (since autobyteus-688) that share one "already seen" list (`tokenUsageMeterStore.ts` l.182, 271, 290). If the member's stream is first, the Team copy is dropped: "Latest prompt" stays old and the Team total misses the call. If the Team's is first, the member's own summary is never set | Reproduced by autobyteus-880 on this base (`probes/meter-stream-order.probe.spec.ts`, its README); code Read here |
| P-21 | After a reconnect the usage stays old until the next model call | Read (880 F-004; `applyAgentStreamSnapshot`) |
| P-22 | The "Compacted" note is lost on a reload, and the old figure then looks current | Read |
| P-23 | With API keys on AutoByteus's own runtime there is no spend per key and no limit a person can set; OpenAI and Google show nothing | Read (`llm-management/provider-usage/*`; 314 FU-001) |
| P-24 | A native refusal for lack of balance is never recognised as a usage limit: Kimi 429 "insufficient balance" ended as `LLM_PROVIDER_ERROR` without a kind; no card, proposal or switch. Native errors are marked `diagnostic`, so the existing late check (terminal errors only) would not react even if installed | Evidence `model-router-outcome-feedback/evidence/API-01-live.log`; Read (`llm-phase.ts` `classification`, `late-usage-limit-classification.ts` `isTerminalUnclassified`) |
| P-25 | A reached Anthropic spend limit reads as "unknown" in Runtimes although the free check reports it with its end date; only "credit balance" is recognised | Measured (`probes/anthropic-cap-free-read-probe.out`, test key, free call); Read (`anthropic-provider-usage.ts`) |
| P-26 | A failed native turn is reported as "completed": `observeAgentRunInputEvents` ignores `TURN_FAILED`, then sees `TURN_COMPLETED`. 14 source files use the outcome observer, command status and delegation handles among them | Evidence `API-03-router-failure.log` l.30; Read (`agent-run-input-lifecycle.ts`) |

Added to the cleanup (E) on 2026-12-19, from autobyteus-880 F-002: **R-5** remove `buildTokenUsageModelDisplayEntries`, its type `TokenUsageModelDisplayEntry` and its one test case ("keeps task raw/display entries aligned ..."). Checked on `origin/personal` d206c7f151: nothing else uses either. The test file's other four cases stay; they cover live functions. With it go imports and helpers that only it used.
