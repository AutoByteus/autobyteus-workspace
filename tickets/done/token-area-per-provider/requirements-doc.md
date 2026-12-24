# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-024`
- Package identifier: `token-area-per-provider`
- Request / ticket: Project Task `autobyteus-687` (with autobyteus-56, 57, 89, 50 and 307 merged in, and F-002 and F-004 of autobyteus-880, FU-004 of autobyteus-882; 668 and 873 go to the second ticket)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-23
- Approved by and reference: Solution Designer within the direction, user informed. The founder, 2026-12-21, after the summary of SR-004: "you should first design ... the data contract. After you design the data contract, then dedicate a task to the product team to work on the UI ... send you back so that you can review the UI, and if it's logical and consistent ... [I] do separate check".
- The founder's final approval, 2026-12-23, after the report that asked him (1) to build it like the running design and (2) whether the update may move the stored totals after a backup: "if you think its consistant and the data model is clean now. im satisfied as well you can go on with your work. you have good recommendation"
- Exact approved requirements baseline: SR-019. Built on SR-005, with the corrections of SR-006 and SR-007 and the addition of SR-008 (UC-019, from his own words of 2026-12-22), SR-012 (Spending tab, his decision of 2026-12-23), SR-013 (less on the screens, same facts) and SR-014 (the Spending tab shows only the keys he has, his decision of 2026-12-23); reduced by SR-017 (the split); words and earlier usage per SR-018. SR-019 adds no behavior beyond two texts for rare cases (an unreadable key name; days before the update in Run details). SR-020 writes into REQ-005 and AC-005 what the approved screens already say of a member's figures; SR-021 the same for AC-009 (a Team is listed whole, as in the approved reference); SR-023 writes into AC-002 the case that API/E2E round 1 found, with DEC-030. No screen and no text changes
- **The founder's word for the merge and a beta release, 2026-12-24**, to the Solution Designer: "Can you write into the requirement and then notify the delivery, ask the delivery engine to do a beta release?". It answers two questions: may this be merged into `personal` (he could look first, or say so if the Solution Designer's check is enough for him), and does he want a release. He did not say that he looked at the test copy himself. It covers this ticket's merge and one beta release, not a stable release
- Behavior-defining supplements: `data-contract.md` (SR-023, approved with the above); the UI design, `tickets/done/token-area-687/` in `/Users/normy/autobyteus_org/autobyteus-web-design`, branch `personal`, commit `6d1adf32`. Evidence only: `audit-report.md`, `mockups/per-provider-meter.png` (illustrative)

## Problem And Desired Outcome

- Problem: a person who pays per token cannot trust what AutoByteus says it spends. A run that used several runtimes or models shows "Mixed currencies/providers" instead of costs; some models have no price; a Team's figures can miss calls.
- Affected actors: people using API keys (first), people on subscriptions, agents and the Model Router that read the runtime list.
- Desired outcome: usage and cost are stated facts per runtime and model; the key that paid is named; what is unknown is called unknown.
- Observable definition of success: AC-001 to AC-016 and AC-027 to AC-029.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Opens the Token tab of a run that used one or more runtimes or models, live or reopened | Sees one row per runtime model with its own tokens and cost | Usage from before the change: one row that says so | Changed | One combined total; "Mixed currencies/providers" (P-01 to P-05) | REQ-001 to 004, 012, 013 | Supported Normal Scenario; founder's screenshot |
| UC-002 | User | Opens a Team, an Org or a run with delegated copies | Rows summed over the included runs, with what is included; live while they work | - | Changed | Same mixing; contents not stated; stale while copies work (P-06 to P-08) | REQ-001, 004 to 006 | Supported Normal Scenario |
| UC-003 | User | Reads a cost | Sees how it is billed: API key, subscription, local, unknown | No price: says so and why | Changed | Billing not recorded (P-11) | REQ-003, 007, 012 | Supported Normal Scenario |
| UC-004 | System | A model call is priced | Priced from the catalog | No public price: named as such | Changed | Gaps (P-09, P-10) | REQ-008, 009 | Supported Normal Scenario |
| UC-005 | User | Settings, Token Statistics, a period | Usage observed in the period per runtime model | - | Changed | P-13 to P-17 | REQ-010, 011, 013 | Supported Normal Scenario |
| UC-006 | Contract | Code cleanup | No visible change | - | Refactored | R-1 to R-5 | Same as current | - |
| UC-007 | System | A Team member's model call; the page receives it on the member's stream and on the Team's stream, in any order, possibly repeated | The member's card shows the newest "Latest prompt" and the Team total counts the call once | - | Changed | With the member's stream first, the Team copy is dropped: card stays at the old value, Team total misses the call (P-20, Reproduced by autobyteus-880) | REQ-015 | Supported Normal Scenario; both streams since autobyteus-688 |
| UC-008 | System | The page reconnects after a lost connection | The usage shown is read again | The read fails: the old value stays until the next update | Changed | Old values stay until the next call (P-21) | REQ-016 | Supported Normal Scenario |
| UC-009 | User | Looks at "Latest prompt" after a compaction | Live: the note "Compacted - updates on the next model call". After a reload: the figure still says which moment it describes | - | Changed | Note lost on reload, the old figure then looks current (P-22) | REQ-017 | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-005 and UC-007 to UC-009.

### Out Of Scope

- Spend limits, the Spending tab, stopping agents at a limit, a provider's refusal on AutoByteus's own runtime, and a failed turn reported as completed: the second ticket, autobyteus-937 (`spend-limits/README.md`).
- Correcting the Claude cost total to the SDK's `costUSD`; several accounts per provider (autobyteus-498); per-call history.
- Compaction itself (autobyteus-880).

### Non-Goals

- Matching a provider's invoice: costs are estimates from AutoByteus's price lists.
- Splitting usage recorded before this change (no per-call history exists).

### Preserved Behavior Boundary

UC-006; everything about usage limits, turn outcomes and Runtimes on every runtime; the meaning of "Latest prompt", the compaction marker and TPS; every stored run's lifetime totals; roll-up membership.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Usage is recorded per run per **runtime model** (runtime, model provider, custom provider name when there is one, model, billing) with its own tokens (gross input, uncached, cache reads, cache writes 5m/1h, output, thinking), model calls, cost per component, currency, price status, first and latest use. | UC-001, UC-002 | Must | The founder: "each runtime has their own token money. Reflect the real fact." | Reproduction C (no such data today); contract prototype (design step 3) | Founder 2026-12-01; DEC-001 |
| REQ-002 | The Token Meter shows, for any run with usage, one row per runtime model, in order of first use, each with its tokens, cache-hit rate, output, billing and cost or the reason it has no cost; the opened row adds model calls, the parts of input and output, and prices. A run with one runtime model shows the same row. | UC-001 | Must | Direction | Mock-up | DEC-002, DEC-003 |
| REQ-003 | Overall figures are shown only where true: token totals across rows; one cost total per currency over the rows billed per token that have a price; the API-price figure of subscription rows shown separately as "not billed per token"; the tokens without a price stated as a count. No placeholder text replaces a known number. | UC-001, UC-003 | Must | Direction ("tokens add up; one total only when … a price is known") | All catalog prices are USD (P-02) | DEC-004, DEC-005 |
| REQ-004 | The text "Mixed currencies/providers" and the `mixed` cost status disappear from the product; a row's cost status is one of: priced, partly priced (named missing parts), no price (named reason), local (no API bill). | UC-001, UC-002, UC-005 | Must | P-01–P-03, P-16 | Reproduction A | — |
| REQ-005 | Team, Org and standalone roll-ups (including delegated copies) show the same per-runtime-model rows summed over their runs, and say which runs they include (for example "this agent and 3 delegated runs"). A member's own figures include what it delegated. | UC-002 | Must | P-06, P-07 | Read | Direction |
| REQ-006 | A standalone roll-up updates while its delegated copies make model calls, without refetching on every call of every run (at most one refresh per roll-up in flight). | UC-002 | Must | autobyteus-57 | Read (`useTokenUsageWorkspaceScope.ts`) | Merged item |
| REQ-007 | Each row states its billing: billed per token (with its key when one is known), subscription (not billed per token), local (no API bill), or unknown when the runtime cannot tell. | UC-003 | Must | P-11 | Measured for Claude (`apiKeySource`) and Codex (`account/read`), `data-contract.md`; Antigravity and Grok cannot tell: "unknown" | DEC-005 |
| REQ-008 | Models used through the supported runtimes are priced when the provider publishes a price: missing catalog entries are added from official price pages; Antigravity effort-suffixed ids (`-low`, `-medium`, `-high`) resolve to their model's price; a model without a public price says so by name. | UC-004 | Must | P-09; autobyteus-56 b | Price probe | DEC-008 |
| REQ-009 | Codex cache-write tokens are read and priced when Codex reports them. | UC-004 | Should | autobyteus-56 a | Codex 0.161 reports `cacheWriteInputTokens` (0 in all probes so far); meaning confirmed by a probe before mapping | — |
| REQ-010 | The Token Statistics page answers one question for a period: usage in it. Run details lists the runs that had usage in the period (not only those created in it) with their per-runtime-model figures, labelled as the runs' lifetime usage; the "by runtime and model" table counts usage observed in the period, split per runtime model and billing. Periods are whole UTC days, stated on the page as Analytics already does; the end day is included in full; the default range ends today. | UC-005 | Must | P-13, P-14, P-15; FU-001, FU-005 | Read | DEC-007 |
| REQ-011 | The analytics breakdown shows 5-minute and 1-hour cache writes separately. | UC-005 | Should | FU-002 | Read | Merged item |
| REQ-012 | Labels say what each figure is: tokens are "measured by the runtime"; costs are "estimated from AutoByteus price lists"; the token-total card is not called an estimate; Claude Agent SDK helper calls left out of totals are mentioned where the totals are explained. | UC-001, UC-003 | Should | P-12, P-18 | Read | — |
| REQ-013 | Every Token Meter and Token Statistics number, percentages included, follows the app language. | UC-001, UC-005 | Should | P-19; autobyteus-89 | Read | — |
| REQ-014 | Cleanup R-1 to R-5 with no behavior change, done last. | UC-006 | Should | autobyteus-50 | Read | Merged item |
| REQ-015 | Every view counts each model call exactly once and shows the newest reading, whichever stream delivers it first and however often it is delivered. | UC-007 | Must | A wrong Team total is a wrong fact | Reproduced: one shared seen-set drops the second stream's copy | autobyteus-880 F-004 |
| REQ-016 | After a reconnect, the usage on screen is read again without waiting for the next model call. | UC-008 | Must | Stale figures look current | Read: one place applies the state after a connect | DEC-016 |
| REQ-017 | "Latest prompt" is the size at the last model call; the label says so by its name. The "Compacted" note shows live and is not kept across a reload. | UC-009 | Should | The figure stays true after a reload without new stored data | N/A | DEC-017 |
| REQ-029 | No key, account data or raw provider text appears in the figures, logs or stored records. | UC-001 to UC-009 | Must | Founder: "Never expose keys" | Existing readers follow it | 873 |
| REQ-030 | A price that steps up with the prompt's size is chosen per model call. When a runtime reports only a turn total with its number of calls, the average call decides, and the calls are counted. | UC-004 | Must | A long Grok 2.x turn is priced too high today | Grok's turn report names `modelCalls` (autobyteus-882 evidence) | autobyteus-882 FU-004 |
| REQ-031 | A row, and Token Statistics, name the key that paid. A removed key is shown as removed; a key whose name cannot be read now is not called removed. | UC-001, UC-003, UC-005 | Must | The owner knows whose money it was | Prototype W6 | Founder: "accurate usage and cost per key/provider" |

## Acceptance Criteria

| AC ID | REQ | Use-Case IDs | Trigger | Expected Outcome | Alternate / Failure | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | UC-001 | A synthesized run uses AutoByteus's own runtime with Sonnet 5.5 (key "Company"), then Codex GPT-6.1 Terra (subscription), then Antigravity Gemini 4 Neon (no price) | The live panel shows three rows in that order with each row's own tokens, calls, cache hit, output and cost / "not billed per token" / "No price — not in price list" | — | Server fold tests + web store/panel tests + desktop check with synthesized data |
| AC-002 | REQ-003, 004 | UC-001, UC-003 | Same run | Cards show token totals across rows; cost total = API-key priced rows only; subscription API-price figure shown apart; "2.31M tokens have no price"; no "Mixed" text anywhere | All rows priced and API key → one total, no notes. One model with calls before and after it got a price: the count has exactly the tokens without one, in the run, its Team or Org, and Token Statistics; a period never counts fewer than one of its days. An amount for a part of the tokens never stands without the count, or "part has no price" where the count is not known (DEC-030) | Panel tests; repository search for the removed text |
| AC-003 | REQ-001, 002 | UC-001 | The run is reopened after an app restart | Same rows as live | A run whose usage predates the change shows one row with its totals: named when it used one runtime and model, else "Earlier usage"; on a local model "No bill" | Restart E2E with synthesized data |
| AC-004 | REQ-005 | UC-002 | A synthesized Team: member A on AutoByteus's own runtime (key), member B on Codex (subscription); and an Org with members on two runtimes | Team total and Org views show rows per runtime model summed over members and name the included runs | — | Server roll-up tests; web tests |
| AC-005 | REQ-005, 006 | UC-002 | A standalone run delegates a copy that works on another runtime | The host's panel shows the copy's runtime model as a row, says it includes 1 delegated run, and updates while the copy works. The same for a member of a Team or Org: the copy counts in that member's figures, and the members add up to the total | — | Web composable test; desktop check |
| AC-006 | REQ-007 | UC-003 | Runs with each billing kind | Each row's billing label matches how the runtime was authenticated | A runtime that cannot tell shows "billing unknown" | Per-runtime unit tests from the probes |
| AC-007 | REQ-008 | UC-004 | Usage on `gemini-3.8-flash-low`, `gemini-4-neon-medium`, `claude-fable-5-2`, `gpt-6.2-astra` | Each is priced from its catalog entry, or the row names "no public price" | — | Price resolution tests |
| AC-008 | REQ-009 | UC-004 | A Codex update with non-zero `cacheWriteInputTokens` | Cache writes appear in the Codex row and are priced | — | Converter test from a probe frame |
| AC-009 | REQ-010 | UC-005 | A run created yesterday makes calls today; the Statistics page with today's range | The run appears in Run details (lifetime figures, labelled; a Team with all its members that have usage, also when only one worked in the period); a run used before and after the period but not in it does not appear; the per-runtime-model table counts only today's usage; runs created today appear with the default range | — | Server statistics tests; web test |
| AC-010 | REQ-011 | UC-005 | Usage with 5m and 1h cache writes | Breakdown shows both | — | Component test |
| AC-011 | REQ-012, 013 | UC-001, UC-005 | App language English and Simplified Chinese (the two the app has), also on a computer set to German | Every number on the Meter and Statistics, percentages included, uses the app language; labels name measured vs estimated | — | Web tests (en, zh-CN; German system locale) |
| AC-012 | REQ-014 | UC-006 | After R-1 to R-5 | All token tests pass unchanged in meaning; the meter store is under 500 lines | — | Test suites |
| AC-013 | REQ-001–007 | UC-001, UC-002, UC-003, UC-005 | Founder's check in the desktop app with synthesized data | He confirms the per-runtime Meter reflects the facts | He may accept it on the team's check instead. He did so on 2026-12-24 by asking for the beta release (Document Status) | User verification |
| AC-014 | REQ-015 | UC-007 | The same member event on both streams: member first, Team first, and each repeated | Both cards show the new prompt; the Team total counts one call each time, also in a Team that never delegated | An older event arriving late changes nothing | Web store tests for all four orders, from autobyteus-880's probe |
| AC-015 | REQ-016 | UC-008 | Calls happen while the page is disconnected; it reconnects | Run, member and Team figures are current without a new call | Failed read: old values, no error card | Web stream tests; browser check |
| AC-016 | REQ-017 | UC-009 | Compaction, then a reload before the next call | Live: the note. After the reload: no note; "Latest prompt" shows the last recorded size | - | Panel tests |
| AC-027 | REQ-029 | UC-001 to UC-009 | All of the above | No key or account data in outputs, logs or the database; the usage-limit and lifecycle suites of other runtimes pass unchanged | - | Output scan; existing suites |
| AC-028 | REQ-030 | UC-004 | A Grok 2.x turn of 5 calls with 150,000 input tokens each | Priced at the step for 150,000, not 750,000; 5 calls counted | No call count: the turn total decides | Calculator and fold tests |
| AC-029 | REQ-031 | UC-001, UC-005 | A run whose key changed from "Company" to "Private"; "Company" is then renamed, later removed | Two rows with their labels; the new name; then "removed key" | The vault node is not reachable: the row says that the name is not available now | Fold, summary and web tests |

## UI, Interaction, And Experience Requirements

- Applicable: Yes. Requested from the Product Team on 2026-12-21 (`product-design-request.md`). `mockups/per-provider-meter.png` only shows the content.
- Approval path: the Solution Designer reviews until it is logical and consistent; then the founder checks it himself.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Requirement | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-001 | Reliability | A run's rows and its record are written together | Fold tests |
| QR-002 | REQ-006, 016 | Performance | At most one roll-up read in flight per view | Composable test |
| QR-004 | all | Cost | No test or probe causes a provider charge without the founder's approval | Test gates |

## Data Continuity And Acceptable Loss

- Persisted data affected: Yes: the one-time step M-1 (`data-contract.md`, DEC-006). It copies; it changes and deletes nothing.
- Must be preserved: every run's totals and cost, value for value.
- Acceptable: usage from before the change has no split and no key, so the amount per key counts from the day the change is installed, and says so. For days before it, a run is listed on every day between its first and last use, and the page says so.
- F-004 (REQ-015 to REQ-017) needs no stored change.

## External Contracts And Dependencies

| Contract | Behavior | Evidence | Uncertainty |
| --- | --- | --- | --- |
| Claude SDK `apiKeySource`, Codex `account/read` | How a run is billed | `data-contract.md` | Antigravity and Grok: unknown |

## Assumptions

| ID | Assumption | Validation | Status |
| --- | --- | --- | --- |
| ASM-001 | All catalog prices are USD | `supported-model-pricing.ts` | Verified |

## Decisions

| ID | Question | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | What is one row? | runtime only; runtime + model; + billing | Price lists are per model and billing differs per runtime login; the founder's "each runtime has their own token money" plus "reflect the real fact" → runtime + model provider + custom provider + model + billing | Solution Designer | Decided |
| DEC-002 | Card layout | cards per provider; totals + table | Totals stay on the cards; a table below, as in the mock-up | Solution Designer | Decided |
| DEC-003 | Row order | first use; cost | First use shows when the run switched; Statistics already sorts by cost | Solution Designer | Decided |
| DEC-004 | One cost total | always; never; per currency of priced billed rows | All prices are USD; a total over API-key priced rows is a true figure; unpriced tokens counted | Solution Designer | Decided |
| DEC-005 | Subscription rows | "no price"; API-price figure marked not billed | The API-price figure is a fact about the list price and useful for comparison; marking it "not billed per token" and keeping it out of the billed total keeps it true | Solution Designer | Decided |
| DEC-006 | Stored data: rows per run per runtime model become the only store of usage; existing totals move once into one "before" row per run (values unchanged), the run record's usage columns are no longer used (data-contract.md M-1) | (a) M-1 as described; (b) keep record totals and add rows for new usage only (same usage stored twice) | (a): one store, one way to read every run. SR-019: the old columns are kept unread instead of dropped, which is safer for updates from older versions and is itself the backup | Founder (Task constraint on stored token data) | Decided 2026-12-23, his words in Document Status |
| DEC-007 | Statistics period meaning (FU-001) | runs created; usage observed | "Reflect the real fact": a period shows what was used in it; Analytics already counts that way | Solution Designer | Decided |
| DEC-008 | Antigravity effort suffix pricing | separate entries; strip suffix | Effort changes thinking amount, not the per-token price; resolve to the base model | Solution Designer | Decided (verify against Google's price page in design) |
| DEC-016 | Read again after a reconnect? (F-004) | wait for the next call; read | Read: an idle agent may make no call for hours | Solution Designer | Decided |
| DEC-017 | Keep the compaction note across a reload? (F-004) | store it; live only | Live only: storing needs new data for a hint. The name "Latest prompt" keeps the figure true without it. The founder accepted the live-only note on 2026-10-12 | Solution Designer | Decided |
| DEC-018 | A key is replaced or renamed | restart the count; go on | Go on: a changed value or label keeps the key and its usage. A new key starts at 0 | Solution Designer | Decided |
| DEC-027 | One ticket or two | all in one; token figures first | Two: this ticket makes the token figures true, a second one adds limits, the Spending tab and provider refusals (`spend-limits/`) | Founder | His decision, 2026-12-23: "it's better to first fix the token meter problem", "let's only work on this" |
| DEC-028 | The words for the kinds of money | "Billed per token", "at API prices"; "API cost", "API-equivalent cost" | On screen: "API cost"; "Subscription, API-equivalent cost"; "Billing unknown, API-equivalent cost"; the totals line is only "Input · Output · Cache hit"; its tooltip says that it covers all model calls so far. Where this document says "billed per token" or "not billed per token", it means the kind of money, not the text. The contract's value stays `per_token` | Founder | His remarks, 2026-12-23: "Billed per token, kidding me? ... per million of token"; "equivalent API prices for subscription" |
| DEC-029 | Details of a row | always closed; always open; open with one row | Open when there is exactly one row, closed with several: most conversations use one model, and the founder missed the details | Solution Designer, user informed | Decided 2026-12-23 |
| DEC-030 | Earlier usage that had a price only in part: its count is not known | show the known part; show 0; say that a part has no price | "part has no price", without a number, under every amount that contains it, with one exception: a run's card with several rows, where the row right below says it (approved picture VIS-04). A number that is too small would be false | Solution Designer | Decided 2026-12-24 |
| DEC-031 | Release | merge only; beta release; stable release | A beta release with this ticket, after the merge into `personal` | Founder | His word, 2026-12-24 (Document Status) |

## Traceability

The Requirements and Acceptance Criteria tables name their use cases; every in-scope use case has at least one of each. Earlier IDs BEH-001 to 009 and SCN-001 to 007 (SR-001) are replaced by UC-001 to UC-006.

## Architecture Phase Input

- The contract is complete (`data-contract.md`, SR-019). The page no longer adds up events (F-004, R-2, R-3).
- Search the app's texts for claims about cost that this change makes false.
- Rounds: (1) per-runtime-model usage, Meter, Statistics (they read the same records), F-004; (2) prices, language; (3) cleanup.

## Readiness Check

- Use cases, scope, requirements and acceptance criteria complete and linked: Yes
- Uncertain technology: none left without evidence
- Content ready for approval: Yes
- Approval recorded: Yes
