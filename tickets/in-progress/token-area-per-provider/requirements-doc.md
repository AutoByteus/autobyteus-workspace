# Requirements Document

## Document Status

- Status: `Draft` (SR-001 basis approved; scope extended by the founder on 2026-12-14 with cost budgets, DEC-009; budget requirements to be written and approved)
- Current solution revision ID: `SR-001`
- Package identifier: `token-area-per-provider`
- Request / ticket: Project Task `autobyteus-687` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-01
- Approved by and reference: Solution Designer within the direction (user informed). Direction: Task autobyteus-687 description and comments; the founder in this conversation on 2026-12-01, after the audit: "obviously you cannot show like mixed provider cannot calculate stuff like this … it should basically just reflect the fact. Design the data contract first … agent can use the runtime, but it can switch runtime. Each runtime has their own like a token money. Reflect the real fact." Decisions made within that direction are DEC-001–DEC-005, DEC-007, DEC-008 (below), reported to the founder with the contract.
- Exact approved requirements baseline: this document at SR-001
- Behavior-defining supplements: `audit-report.md` (problem list P-01–P-19, evidence only); `mockups/per-provider-meter.png` (illustrative layout, synthesized data; not a final visual reference)

## Problem And Desired Outcome

- Problem: a run keeps one combined token and cost total. When an agent switches runtime or model, or one part has no price, every cost on the Token Meter turns into "Mixed currencies/providers", and nobody can see which runtime and model produced which tokens and which cost. Around it the token area has further gaps (audit P-01–P-19): unpriced models, roll-ups that do not say what they count, a Statistics page whose parts count different things, stale roll-ups, wrong or vague labels.
- Affected actors: the founder and any user reading the Token Meter or the Token Statistics page; the cost-budget feature (autobyteus-668), which will rest on per-runtime cost.
- Desired outcome: every figure is a stated fact. Tokens and cost are recorded and shown per runtime and model; what is measured, estimated, unpriced, or not billed per token is said in words; overall figures appear only where they are true.
- Observable definition of success: a run that switched runtime and model shows one row per runtime and model with its own tokens and cost, in the live panel, a reopened run, Team, Org and roll-up views; no "Mixed currencies/providers" text exists anywhere; the merged items are fixed or answered.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Current Behavior (evidence) | Desired Behavior | Preserved |
| --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001, SCN-002 | One combined total per run; any difference in price status makes every cost cell "Mixed currencies/providers" (P-01–P-04; reproduction A/B) | Per runtime-and-model rows with their own tokens, cost and billing; overall totals stated only where true | Token totals per run, "Latest prompt", TPS, compaction note |
| BEH-002 | System | SCN-001 | Usage is not stored per runtime and model within a run (P-05) | Usage is recorded per run per runtime and model from the moment the change ships | One lifetime record per run stays the run's authority for its totals |
| BEH-003 | User | SCN-003, SCN-004 | Team/Org/standalone roll-ups merge the same way; the panel does not say what it counts (P-06, P-07) | Roll-ups show the same per-runtime-and-model rows and say which runs they include | Membership of roll-ups (delegated copies, members) unchanged |
| BEH-004 | User | SCN-004 | A standalone roll-up refreshes only when the host saves (P-08) | It refreshes while its delegated copies work | — |
| BEH-005 | User | SCN-005 | Subscription runs show an API-list-price "Estimate" (only Claude says "not a subscription charge") (P-11) | Each row says how it is billed: API key, subscription (not billed per token), local, or unknown | API-price estimate stays available for comparison |
| BEH-006 | System | SCN-006 | Models in use have no price; Antigravity effort-suffixed ids never match; Codex cache writes are not read (P-09, P-10) | Prices for models with a public price; suffixes resolved to the priced model; Codex cache writes mapped | Catalog values follow official price pages (token-meter-accuracy REQ-011 ownership) |
| BEH-007 | User | SCN-007 | Statistics: today's runs hidden by default; parts count runs created vs usage observed; switched runs in one "Mixed" row; cost wording differs from the Meter; no 5m/1h cache-write split (P-13–P-17) | The page counts usage observed in the chosen period, per runtime and model, with the same wording as the Meter | Analytics coverage notes and UTC labelling |
| BEH-008 | User | SCN-001 | "TOTAL ESTIMATE" heads a token count; percentages ignore the app language (P-18, P-19) | Labels say what is measured and what is estimated; all Meter numbers follow the app language | Token, cost and TPS formatting already follow the app language |
| BEH-009 | Contract | — | Dead Claude partial-stream path; duplicated token details types and mappers; meter store at its size limit; fold internal used by the accumulator (R-1–R-4) | Removed / one owner each, with no behavior change | All Meter behavior |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Read a run's token usage and cost per runtime and model, live and reopened | SCN-001, SCN-002 |
| UC-002 | Read a Team, Org or standalone roll-up (with delegated copies) per runtime and model | SCN-003, SCN-004 |
| UC-003 | See how each part is billed (API key, subscription, local, unknown) and what has no price | SCN-005 |
| UC-004 | Price usage correctly for the models in use | SCN-006 |
| UC-005 | Read the Token Statistics page for a period | SCN-007 |
| UC-006 | Code cleanup R-1–R-4 without behavior change | — |

### Out Of Scope

- The token-cost budget that stops or switches a run (autobyteus-668).
- Correcting the Claude cost total to the SDK's own `costUSD` (needs the founder's own decision; not asked in this ticket unless he raises it).
- Several subscription accounts per provider (autobyteus-498).
- Per-call history storage; charts of usage within a run.
- Currencies other than USD: no price in the product uses another currency; the contract keeps a currency per row, nothing converts.

### Non-Goals

- Splitting usage recorded before this change by runtime and model (no per-call history exists, P-05).
- Matching a provider's invoice to the cent: costs stay estimates from AutoByteus price lists, and are labelled so.

### Preserved Behavior Boundary

"Latest prompt", its compaction marker and "Compacted" note (token-meter-accuracy D-1–D-13); TPS; live per-call updates for every run kind; existing lifetime token totals of every stored run (no stored total changes value); roll-up membership rules (REQ-006/REQ-009 of earlier tickets).

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Usage is recorded per run per **runtime model** (runtime, model provider, custom provider name when there is one, model, billing) with its own tokens (gross input, uncached, cache reads, cache writes 5m/1h, output, thinking), model calls, cost per component, currency, price status, first and latest use. | BEH-002 | Must | The founder: "each runtime has their own token money. Reflect the real fact." | Reproduction C (no such data today); contract prototype (design step 3) | Founder 2026-12-01; DEC-001 |
| REQ-002 | The Token Meter shows, for any run with usage, one row per runtime model, in order of first use, each with its tokens, cache-hit rate, output, model calls, billing and cost or the reason it has no cost. A run with one runtime model shows the same row. | BEH-001 | Must | Direction | Mock-up | DEC-002, DEC-003 |
| REQ-003 | Overall figures are shown only where true: token totals across rows; one cost total per currency over the rows billed by API key that have a price; the API-price figure of subscription rows shown separately as "not billed per token"; the tokens without a price stated as a count. No placeholder text replaces a known number. | BEH-001, BEH-005 | Must | Direction ("tokens add up; one total only when … a price is known") | All catalog prices are USD (P-02) | DEC-004, DEC-005 |
| REQ-004 | The text "Mixed currencies/providers" and the `mixed` cost status disappear from the product; a row's cost status is one of: priced, partly priced (named missing parts), no price (named reason), local (no API bill). | BEH-001, BEH-007 | Must | P-01–P-03, P-16 | Reproduction A | — |
| REQ-005 | Team, Org and standalone roll-ups (including delegated copies) show the same per-runtime-model rows summed over their runs, and say which runs they include (for example "this agent and 3 delegated runs"). | BEH-003 | Must | P-06, P-07 | Read | Direction |
| REQ-006 | A standalone roll-up updates while its delegated copies make model calls, without refetching on every call of every run (at most one refresh per roll-up in flight). | BEH-004 | Must | autobyteus-57 | Read (`useTokenUsageWorkspaceScope.ts`) | Merged item |
| REQ-007 | Each row states its billing: API key, subscription (not billed per token), local (no API bill), or unknown when the runtime cannot tell. | BEH-005 | Must | P-11 | Unclear per runtime until the contract prototype probes Claude auth mode and Codex `account/read`; "unknown" is the truthful state where a runtime cannot tell | DEC-005 |
| REQ-008 | Models used through the supported runtimes are priced when the provider publishes a price: missing catalog entries are added from official price pages; Antigravity effort-suffixed ids (`-low`, `-medium`, `-high`) resolve to their model's price; a model without a public price says so by name. | BEH-006 | Must | P-09; autobyteus-56 b | Price probe | DEC-008 |
| DEC-009 | Cost management (founder 2026-12-14): budgets per API key that stop or switch agents; hard limits per employee for companies | (a) budgets here, employee limits later; (b) everything here; (c) all after this ticket | The founder, 2026-12-14: "put the budgets in this ticket as well; we need to increase the scope of this ticket." Budgets are in scope (PM asked to merge autobyteus-668). Per-employee limits: still open with the founder | Founder | Decided (budgets in scope); employee limits open |
| DEC-010 | What one budget covers | per provider API key (all agents and runtimes using it); per agent; per run | Per API key: that is what the founder pays for ("if I'm using API key … the budget for example $200"); one key is shared by every runtime that bills it (Claude SDK in API-key mode and native AutoByteus both use the Anthropic key) | Founder | Needs user |
| DEC-011 | Budget period | per calendar month (resets on the 1st); a fixed amount until changed | Monthly: provider bills are monthly; option "no reset" for a one-off amount | Founder | Needs user |
| DEC-012 | At 100 % | stop only; stop and switch | Stop with a clear reason; then the same switch as a usage limit (autobyteus-646) when that setting is on: the Model Router picks another runtime, skipping the used-up key | Founder | Needs user |
| DEC-013 | Warning | none; at 80 %; set per budget | At 80 % by default, as a notice in the running agents and on the budget in Settings | Founder | Needs user |
| DEC-014 | Usage on a key that has no price (model not in the price list) | ignore; block; count as unknown | It cannot be counted: the budget says "N tokens on this key have no price and are not counted" | Solution Designer | Decided |
| REQ-009 | Codex cache-write tokens are read and priced when Codex reports them. | BEH-006 | Should | autobyteus-56 a | Codex 0.161 reports `cacheWriteInputTokens` (0 in all probes so far); meaning confirmed by a probe before mapping | — |
| REQ-010 | The Token Statistics page answers one question for a period: usage in it. Run details lists the runs that had usage in the period (not only those created in it) with their per-runtime-model figures, labelled as the runs' lifetime usage; the "by runtime and model" table counts usage observed in the period, split per runtime model and billing. Periods are whole UTC days, stated on the page as Analytics already does; the end day is included in full; the default range ends today. | BEH-007 | Must | P-13, P-14, P-15; FU-001, FU-005 | Read | DEC-007 |
| REQ-011 | The analytics breakdown shows 5-minute and 1-hour cache writes separately. | BEH-007 | Should | FU-002 | Read | Merged item |
| REQ-012 | Labels say what each figure is: tokens are "measured by the runtime"; costs are "estimated from AutoByteus price lists"; the token-total card is not called an estimate; Claude Agent SDK helper calls left out of totals are mentioned where the totals are explained. | BEH-008, BEH-005 | Should | P-12, P-18 | Read | — |
| REQ-013 | Every Token Meter and Token Statistics number, percentages included, follows the app language. | BEH-008 | Should | P-19; autobyteus-89 | Read | — |
| REQ-014 | Cleanup R-1–R-4 with no behavior change, done last. | BEH-009 | Should | autobyteus-50 | Read | Merged item |

## Acceptance Criteria

| AC ID | REQ | Scenario | Trigger | Expected Outcome | Alternate / Failure | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | SCN-001 | A synthesized run uses Claude Agent SDK Sonnet 5.5 (API key), then Codex GPT-6.1 Terra (subscription), then Antigravity Gemini 4 Neon (no price) | The live panel shows three rows in that order with each row's own tokens, calls, cache hit, output and cost / "not billed per token" / "No price — not in price list" | — | Server fold tests + web store/panel tests + desktop check with synthesized data |
| AC-002 | REQ-003, 004 | SCN-001 | Same run | Cards show token totals across rows; cost total = API-key priced rows only; subscription API-price figure shown apart; "2.31M tokens have no price"; no "Mixed" text anywhere | All rows priced and API key → one total, no notes | Panel tests; repository search for the removed text |
| AC-003 | REQ-001, 002 | SCN-002 | The run is reopened after an app restart | Same rows as live | A run whose usage predates the change shows one row "Before per-runtime recording" with its totals | Restart E2E with synthesized data |
| AC-004 | REQ-005 | SCN-003 | A synthesized Team: member A on Claude (API key), member B on Codex (subscription); and an Org with members on two runtimes | Team total and Org views show rows per runtime model summed over members and name the included runs | — | Server roll-up tests; web tests |
| AC-005 | REQ-005, 006 | SCN-004 | A standalone run delegates a copy that works on another runtime | The host's panel shows the copy's runtime model as a row, says it includes 1 delegated run, and updates while the copy works | — | Web composable test; desktop check |
| AC-006 | REQ-007 | SCN-005 | Runs with each billing kind | Each row's billing label matches how the runtime was authenticated | A runtime that cannot tell shows "billing unknown" | Per-runtime unit tests from the probes |
| AC-007 | REQ-008 | SCN-006 | Usage on `gemini-3.8-flash-low`, `gemini-4-neon-medium`, `claude-fable-5-2`, `gpt-6.2-astra` | Each is priced from its catalog entry, or the row names "no public price" | — | Price resolution tests |
| AC-008 | REQ-009 | SCN-006 | A Codex update with non-zero `cacheWriteInputTokens` | Cache writes appear in the Codex row and are priced | — | Converter test from a probe frame |
| AC-009 | REQ-010 | SCN-007 | A run created yesterday makes calls today; the Statistics page with today's range | The run appears in Run details (lifetime figures, labelled); the per-runtime-model table counts only today's usage; runs created today appear with the default range | — | Server statistics tests; web test |
| AC-010 | REQ-011 | SCN-007 | Usage with 5m and 1h cache writes | Breakdown shows both | — | Component test |
| AC-011 | REQ-012, 013 | SCN-001 | App language German and Chinese | Every number on the Meter and Statistics, percentages included, uses the app language; labels name measured vs estimated | — | Web tests (en, zh-CN, de) |
| AC-012 | REQ-014 | — | After R-1–R-4 | All token tests pass unchanged in meaning; the meter store is under 500 lines | — | Test suites |
| AC-013 | REQ-001–007 | SCN-001–005 | Founder's check in the desktop app with synthesized data | He confirms the per-runtime Meter reflects the facts | — | User verification |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal | Trigger | Steps | Expected Outcome | Validity | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | Person running an agent | See what a run spent per runtime | Opens the Token tab of a running agent that switched runtime/model (by hand, by usage-limit fallback autobyteus-646, or by Model Routing autobyteus-675) | Agent calls model A, then switches, calls model B | Rows per runtime model, live | Supported Normal Scenario | Founder's screenshot; 646 switched 12 runs on 2026-11-30 |
| SCN-002 | User | Same | Read a stored run | Reopens a run from history / after restart | — | Same rows as live | Supported Normal Scenario | — |
| SCN-003 | User | Same | Read a Team or Org total | Opens a Team or Org run with members on different runtimes | — | Rows summed over members | Supported Normal Scenario | Per-member runtime choice (runtime-switch-members) |
| SCN-004 | User | Same | Read a host run with delegated copies | Opens a standalone run that delegated Tasks | Copy works on its own runtime | Host roll-up shows the copy's rows, live | Supported Normal Scenario | Founder's screenshot (Project Task Manager tree) |
| SCN-005 | User | Same | Know whether usage is billed | Runs on Claude login / ChatGPT login / API key / local model | — | Billing per row | Supported Normal Scenario | P-11 |
| SCN-006 | System | Pricing | Price usage of the models in use | A model call on an Antigravity effort-suffixed id or a new model | — | Priced or named as unpriced | Supported Normal Scenario | P-09 |
| SCN-007 | User | Same | Review spending for a period | Settings → Token Statistics, a date range | — | Usage observed in the period per runtime model | Supported Normal Scenario | FU-001, FU-005 |

## UI, Interaction, And Experience Requirements

- Applicable: Yes. No Product Team design was requested; the layout follows the mock-up (`mockups/per-provider-meter.png`), illustrative only: totals on the cards, a "By runtime and model" table below, a row opens its own input breakdown and unit prices.
- Product decisions that need the user: none beyond DEC-006 (stored data).

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Requirement | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-001 | Reliability | Recording per runtime model happens in the same transaction as the run record; the two never disagree on totals | Fold tests: sum of rows = run record totals for runs recorded after the change |
| QR-002 | REQ-006 | Performance | Roll-up refresh: at most one fetch in flight per roll-up | Composable test |

## Data Continuity And Acceptable Loss

- Persisted data affected: Yes (rows per run per runtime model become the only store of usage; existing totals copied once into a "before" row, values unchanged; see data-contract.md M-1).
- Must be preserved: every existing run record and its totals; daily analytics facets.
- Acceptable: usage recorded before the change is not split per runtime model (shown as one "before per-runtime recording" row).
- Constraint (Task): a change to stored token data needs a backup and the founder's approval. The design adds data and changes none; DEC-006 asks his approval.

## External Contracts And Dependencies

| Contract / Dependency | Constraint | Uncertainty |
| --- | --- | --- |
| Claude Agent SDK auth mode (CLI login vs API key) | Billing per row (REQ-007) | Probe in the contract prototype |
| Codex app server `account/read` (ChatGPT vs API key); relay = API key | Billing per row | Probe |
| Antigravity, Grok Build billing | — | Unknown; "billing unknown" if they cannot tell |
| Official price pages (Anthropic, OpenAI, Google, xAI) | Catalog prices (REQ-008) | Some models may have no public price |

## Assumptions

| ID | Assumption | Validation | Status |
| --- | --- | --- | --- |
| ASM-001 | All catalog prices stay USD for this ticket | `supported-model-pricing.ts` | Verified |

## Decisions

| ID | Question | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | What is one row? | runtime only; runtime + model; + billing | Price lists are per model and billing differs per runtime login; the founder's "each runtime has their own token money" plus "reflect the real fact" → runtime + model provider + custom provider + model + billing | Solution Designer | Decided |
| DEC-002 | Card layout | cards per provider; totals + table | Totals stay on the cards; a table below, as in the mock-up | Solution Designer | Decided |
| DEC-003 | Row order | first use; cost | First use shows when the run switched; Statistics already sorts by cost | Solution Designer | Decided |
| DEC-004 | One cost total | always; never; per currency of priced billed rows | All prices are USD; a total over API-key priced rows is a true figure; unpriced tokens counted | Solution Designer | Decided |
| DEC-005 | Subscription rows | "no price"; API-price figure marked not billed | The API-price figure is a fact about the list price and useful for comparison; marking it "not billed per token" and keeping it out of the billed total keeps it true | Solution Designer | Decided |
| DEC-006 | Stored data: rows per run per runtime model become the only store of usage; existing totals move once into one "before" row per run (values unchanged), the run record's usage columns are dropped (data-contract.md M-1) | (a) M-1 as described; (b) keep record totals and add rows for new usage only (same usage stored twice) | (a): one store, one way to read every run; backup first | Founder (Task constraint on stored token data) | Needs user |
| DEC-007 | Statistics period meaning (FU-001) | runs created; usage observed | "Reflect the real fact": a period shows what was used in it; Analytics already counts that way | Solution Designer | Decided |
| DEC-008 | Antigravity effort suffix pricing | separate entries; strip suffix | Effort changes thinking amount, not the per-token price; resolve to the base model | Solution Designer | Decided (verify against Google's price page in design) |

## Traceability

| REQ | UC | BEH | AC | SCN |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-002 | AC-001, 003 | SCN-001, 002 |
| REQ-002 | UC-001 | BEH-001 | AC-001, 003 | SCN-001, 002 |
| REQ-003 | UC-001, 003 | BEH-001, 005 | AC-002 | SCN-001 |
| REQ-004 | UC-001, 005 | BEH-001, 007 | AC-002 | SCN-001 |
| REQ-005 | UC-002 | BEH-003 | AC-004, 005 | SCN-003, 004 |
| REQ-006 | UC-002 | BEH-004 | AC-005 | SCN-004 |
| REQ-007 | UC-003 | BEH-005 | AC-006 | SCN-005 |
| REQ-008 | UC-004 | BEH-006 | AC-007 | SCN-006 |
| REQ-009 | UC-004 | BEH-006 | AC-008 | SCN-006 |
| REQ-010 | UC-005 | BEH-007 | AC-009 | SCN-007 |
| REQ-011 | UC-005 | BEH-007 | AC-010 | SCN-007 |
| REQ-012 | UC-001, 003 | BEH-008, 005 | AC-011 | SCN-001 |
| REQ-013 | UC-001, 005 | BEH-008 | AC-011 | SCN-001 |
| REQ-014 | UC-006 | BEH-009 | AC-012 | — |

## Architecture Phase Input

- Contract first: the per-run per-runtime-model record, the summary payload and live event shape, the Statistics rows.
- Verify: billing detection per runtime (probes); how Claude SDK end-of-turn remainders are attributed to a runtime model; that the run record's totals equal the sum of rows.
- Rounds: (1) per-runtime-model contract, Meter, roll-ups, billing, labels; (2) prices, Codex cache writes, Statistics, locale; (3) cleanup R-1–R-4.

## Readiness Check

- Content ready for approval: Yes. Approval recorded within the direction (user informed); DEC-006 needs the founder and is asked with the data contract.
- Approved requirements package ready for architecture design: Yes (contract design may proceed; storage waits for DEC-006).
