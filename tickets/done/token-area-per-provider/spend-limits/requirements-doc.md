# Requirements Document

## Document Status

- Status: `Approved` for design and UI design, on the founder's instruction of 2026-12-21 (below). DEC-006 (moving stored totals, M-1) still needs his explicit word before it ships
- Current solution revision ID: `SR-016`
- Package identifier: `token-area-per-provider`
- Request / ticket: Project Task `autobyteus-687` (with autobyteus-56, 57, 89, 50, 307, 668 and 873 merged in, and F-004 of autobyteus-880)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-22
- Approved by and reference: Solution Designer within the direction, user informed. The founder, 2026-12-21, after the summary of SR-004: "you should first design ... the data contract. After you design the data contract, then dedicate a task to the product team to work on the UI ... send you back so that you can review the UI, and if it's logical and consistent ... [I] do separate check".
- Exact approved requirements baseline: SR-005, with the corrections of SR-006 and SR-007 and the addition of SR-008 (UC-019, from his own words of 2026-12-22), SR-012 (Spending tab, his decision of 2026-12-23), SR-013 (less on the screens, same facts) and SR-014 (the Spending tab shows only the keys he has, his decision of 2026-12-23). He did not answer DEC-006 by name, so it stays open
- Behavior-defining supplements: `data-contract.md` (SR-003, waiting with DEC-006; extended for UC-010 to UC-014 after approval). Evidence only: `audit-report.md`, `mockups/per-provider-meter.png` (illustrative)

## Problem And Desired Outcome

- Problem: a person who pays per token cannot trust or limit what AutoByteus spends. A run that used several runtimes or models shows "Mixed currencies/providers" instead of costs; some models have no price; a Team's figures can miss calls; nothing stops an agent when a chosen amount is spent; and when a provider itself refuses for lack of balance or a spend limit, AutoByteus's own runtime does not recognise it and can even report the failed turn as completed.
- Affected actors: people using API keys (first), people on subscriptions, agents and the Model Router that read the runtime list.
- Desired outcome: usage and cost are stated facts per runtime and model; spending per API key is visible and can be limited; a blocked key is recognised, explained and routed around; what is unknown is called unknown.
- Observable definition of success: AC-001 to AC-033.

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
| UC-010 | User | Settings: sets, changes or removes a spend limit for a provider's API key | The limit applies at once; the current spend and what it counts from are shown | No key stored: no limit offered. Invalid amount: refused in place | New | No current supported behavior (P-23) | REQ-018, 019 | Supported Normal Scenario; founder 2026-12-14, 2026-12-17 |
| UC-011 | System | Spend on a key reaches 80 % of its limit | A warning in the agents using it and on the limit | - | New | No current supported behavior | REQ-020 | Same |
| UC-012 | System | Spend on a key reaches its limit | No new model call starts on that key; its agents stop with a clear reason; they can be switched, by hand or by Model Routing | Nothing else can run: says so | New | No current supported behavior | REQ-021, 022 | Same: "it should stop that agent", "I'm able to switch" |
| UC-013 | User | Raises or removes the limit, for example after paying in more | The key can be used again; a stopped agent continues when asked | - | New | No current supported behavior | REQ-023 | Follows from UC-010, UC-012 |
| UC-014 | User | A person opens Runtimes; an agent calls `list_available_agent_runtimes` | Per provider key: spend, limit, blocked by whom and until when | Not reported or could not be read: says which | Changed | Balance for DeepSeek and Kimi; nothing on spend or a person's limit; an Anthropic spend cap reads as "unknown" (P-23, P-25) | REQ-024, 026 | Supported Normal Scenario |
| UC-015 | System | A provider refuses a native call because balance, quota or a spend limit is used up | Recognised as a usage limit: the usage-limit card, and Model Routing's proposal or switch | Nothing else can run: says so | Changed | Never recognised (P-24, autobyteus-314 F-314-01) | REQ-025, 027 | Supported Normal Scenario; evidence API-01-live.log |
| UC-016 | System | A provider refuses temporarily (too many requests, overload, server error) | Handled as today; never shown as blocked | - | Passing through | Ordinary provider error | Same as current | Supported Normal Scenario |
| UC-017 | System | A native turn fails (for example a provider 400) | Every reader of the turn's outcome gets "failed" | - | Changed | Readers get "completed" (P-26, autobyteus-314 F-314-02) | REQ-028 | Supported Normal Scenario; evidence API-03-router-failure.log |
| UC-018 | System | Usage limits and turn outcomes on Codex, Claude, Antigravity, Grok, DeepSeek Harness | - | - | Passing through | As today | Same as current | Founder: "Preserve existing behavior for other runtimes" |
| UC-019 | User | Settings, Key Vault, Spending: "how much did I spend?"; Token Statistics for another period | The total, and how much on each key | Usage without a price: said, not counted | New | No total and no figure per key exists | REQ-032 | Supported Normal Scenario; founder 2026-12-22: "I don't have any transparency how much I spend" |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| A limit per employee, enforced on a company's relay node | `Unclear` | The founder has not put it in (the Task: "only if he puts them in"); whether a relay can read usage from the replies it forwards is unproven | His word, then a probe (DEC-019) |
| A limit that is never exceeded by even one call | `Technically Possible but Unsupported/Contrived` | A call's cost is known only when it ends | Per-call usage, token-meter-accuracy |
| A spend limit for a runtime's own sign-in that bills per token (for example a Claude Console account) | `Unclear` | Its calls do not pass through AutoByteus, so the next call can't be refused. Such usage is shown as billed per token | The founder's word; it would need a stop after the fact |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-015, UC-017 and UC-019.

### Out Of Scope

- Limits per employee, per agent or per run.
- Limits on subscriptions (not billed per token; their own usage limits are already read).
- Reading or changing the spend limits in a provider's console.
- Correcting the Claude cost total to the SDK's `costUSD`; several accounts per provider (autobyteus-498); per-call history.
- Compaction itself (autobyteus-880).

### Non-Goals

- Matching a provider's invoice: costs are estimates from AutoByteus's price lists.
- Splitting usage recorded before this change (no per-call history exists).

### Preserved Behavior Boundary

UC-006, UC-016, UC-018; the meaning of "Latest prompt", the compaction marker and TPS; every stored run's lifetime totals; roll-up membership.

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
| REQ-005 | Team, Org and standalone roll-ups (including delegated copies) show the same per-runtime-model rows summed over their runs, and say which runs they include (for example "this agent and 3 delegated runs"). | UC-002 | Must | P-06, P-07 | Read | Direction |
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
| REQ-018 | The owner can set, change and remove one spend limit per labelled key of a cloud model provider on the Key Vault's **Spending** tab, which also shows what each key has spent, the keys of one provider together; while the limit is being set, it says that agents stop at it; the API keys tab stays as it was (not LM Studio, custom providers or web search): an amount in US dollars, as a total for the key that never starts again by itself; after paying in more he raises it, or sets a new one and lets "spent" start again from $0.00, in one step. A reset deletes no usage: Token Statistics and the Token Meter stay as they are. No limit is set by default. A key from another node's vault can be limited for what this node spends. | UC-010 | Must | "I should be able to set ... the budget, for example $200" | Keys have stable IDs and labels since autobyteus-779 (`keyring-index.ts`) | DEC-010, DEC-011, DEC-024 |
| REQ-019 | Spend on a key is the estimated cost of all model calls this node's agents made with it. Today these are AutoByteus's own runtime and DeepSeek Harness; the other runtimes use their own sign-in (autobyteus-888). Shown with it: that it is an estimate, the day it counts from when that lies inside the shown period, the tokens without a price, and that images, speech, video and other nodes are not counted. Subscription usage never counts. | UC-010, UC-014 | Must | A limit is only as honest as what it counts | With a normal API key, OpenAI, Anthropic, Google and xAI report no spend. Images, speech and video are not measured today (Read) | DEC-014, DEC-018, DEC-020 |
| REQ-020 | At 80 % of a limit, the agents using the key and the limit itself show a warning, once per limit amount, and again after a reset. | UC-011 | Should | Time to act before work stops | N/A | DEC-013 |
| REQ-021 | At the limit no new call starts with the key: not in running agents, new runs, delegated runs or applications, and not for images, speech or video. Calls already running finish, so the limit can be exceeded by one call per agent running at that moment; on Grok 2.x, which reports only at the end of a turn, by that turn. Each stopped agent names the key, the limit and the spend. | UC-012 | Must | "when $200 is used up ... it should stop" | Proven: every call paid by a key asks `RunKeys` first; the real Claude Agent SDK makes no further call after a refusal (`probes/claude-refused-call-probe.out`) | DEC-012 |
| REQ-022 | A key blocked by a limit is treated as a usage limit: Model Routing proposes or makes the switch according to its current setting and never offers the blocked key; with Model Routing off, the person switches by hand. | UC-012 | Must | "I'm able to switch" | Read: routing reads blocked models live since autobyteus-314 | DEC-012 |
| REQ-023 | The run can go on at once when the limit is raised or removed, the key is reset, or another key is put in use, without a restart. The same holds after a provider's own refusal. | UC-013 | Must | - | Prototype W9 | DEC-011 |
| REQ-024 | Runtimes and `list_available_agent_runtimes` show per provider key the spend, the person's limit, and whether it is blocked, by the person's limit, by the provider or by both, and until when. "Unknown" with its reason is always said. "Not reported" is said for a runtime's plan; an API provider that reports nothing has no line for it on the page, and the tool still says it. Settings, Agent Runtimes also says so on the DeepSeek Harness row. | UC-014 | Must | Founder's priority of 2026-12-17 | Read: `ModelBlock {until, by}`, "not reported" and "unknown: reason" exist | 873 |
| REQ-025 | On AutoByteus's own runtime, a provider's refusal for used-up balance, quota or spend limit is recognised as a usage limit, from the provider's status, error type and documented message; the reset date is shown when it is known. The failed turn names the provider that refused, and its key's label, so that it is not taken for AutoByteus's or the owner's limit. Too many requests, overload and server errors are not. An unclear refusal stays an ordinary provider error. | UC-015, UC-016 | Must | Blocking a working key is as wrong as missing a blocked one | Kimi: error types `exceeded_current_quota_error` and `rate_limit_reached_error` are distinct. Anthropic: a spend limit is a 400 with a documented message. Native errors carry status and code (Read) | 873 (314 FU-004, 778 FU-001) |
| REQ-026 | The free Anthropic check reports a reached spend limit as blocked, with the date access returns. | UC-014, UC-015 | Must | Today it reads as unknown | Measured 2026-12-19 with the test key: `count_tokens` answers 400 "... You will regain access on 2027-01-01 at 00:00 UTC." | 778 FU-001 |
| REQ-027 | A native usage limit gives the same card, proposal and switch as on other runtimes. | UC-015 | Must | Same event, same help | Evidence API-01-live.log | 873; 314 AC-021 |
| REQ-028 | A turn that failed is reported as failed to every reader of its outcome, and a later completion event of the same turn does not change that. | UC-017 | Must | A failed task must not look done | Evidence API-03-router-failure.log | 873 (314 FU-005) |
| REQ-029 | No key, account data or raw provider text appears in the list, the tool, the cards, logs or stored records. | UC-010 to UC-015 | Must | Founder: "Never expose keys" | Existing readers follow it | 873 |
| REQ-030 | A price that steps up with the prompt's size is chosen per model call. When a runtime reports only a turn total with its number of calls, the average call decides, and the calls are counted. | UC-004 | Must | A long Grok 2.x turn is priced too high today | Grok's turn report names `modelCalls` (autobyteus-882 evidence) | autobyteus-882 FU-004 |
| REQ-031 | A row, and Token Statistics, name the key that paid. A removed key is shown as removed. | UC-001, UC-003, UC-005 | Must | The owner knows whose money it was | Prototype W6 | Founder: "accurate usage and cost per key/provider" |
| REQ-032 | The Spending tab shows what each key in the Key Vault spent since counting began or since its last reset (it then says from which day); no total over the keys; removed keys are not on it. Token Statistics shows everything spent in any chosen period, removed keys and usage without a labelled key included, and per key when grouped by key. Over the same days a key's figure is the same in both. | UC-019 | Must | One place that answers "how much do I spend" | From the same daily rows as a key's spend | Founder, 2026-12-22 |

## Acceptance Criteria

| AC ID | REQ | Use-Case IDs | Trigger | Expected Outcome | Alternate / Failure | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | UC-001 | A synthesized run uses AutoByteus's own runtime with Sonnet 5.5 (key "Company"), then Codex GPT-6.1 Terra (subscription), then Antigravity Gemini 4 Neon (no price) | The live panel shows three rows in that order with each row's own tokens, calls, cache hit, output and cost / "not billed per token" / "No price — not in price list" | — | Server fold tests + web store/panel tests + desktop check with synthesized data |
| AC-002 | REQ-003, 004 | UC-001, UC-003 | Same run | Cards show token totals across rows; cost total = API-key priced rows only; subscription API-price figure shown apart; "2.31M tokens have no price"; no "Mixed" text anywhere | All rows priced and API key → one total, no notes | Panel tests; repository search for the removed text |
| AC-003 | REQ-001, 002 | UC-001 | The run is reopened after an app restart | Same rows as live | A run whose usage predates the change shows one row "Before per-runtime recording" with its totals | Restart E2E with synthesized data |
| AC-004 | REQ-005 | UC-002 | A synthesized Team: member A on AutoByteus's own runtime (key), member B on Codex (subscription); and an Org with members on two runtimes | Team total and Org views show rows per runtime model summed over members and name the included runs | — | Server roll-up tests; web tests |
| AC-005 | REQ-005, 006 | UC-002 | A standalone run delegates a copy that works on another runtime | The host's panel shows the copy's runtime model as a row, says it includes 1 delegated run, and updates while the copy works | — | Web composable test; desktop check |
| AC-006 | REQ-007 | UC-003 | Runs with each billing kind | Each row's billing label matches how the runtime was authenticated | A runtime that cannot tell shows "billing unknown" | Per-runtime unit tests from the probes |
| AC-007 | REQ-008 | UC-004 | Usage on `gemini-3.8-flash-low`, `gemini-4-neon-medium`, `claude-fable-5-2`, `gpt-6.2-astra` | Each is priced from its catalog entry, or the row names "no public price" | — | Price resolution tests |
| AC-008 | REQ-009 | UC-004 | A Codex update with non-zero `cacheWriteInputTokens` | Cache writes appear in the Codex row and are priced | — | Converter test from a probe frame |
| AC-009 | REQ-010 | UC-005 | A run created yesterday makes calls today; the Statistics page with today's range | The run appears in Run details (lifetime figures, labelled); the per-runtime-model table counts only today's usage; runs created today appear with the default range | — | Server statistics tests; web test |
| AC-010 | REQ-011 | UC-005 | Usage with 5m and 1h cache writes | Breakdown shows both | — | Component test |
| AC-011 | REQ-012, 013 | UC-001, UC-005 | App language English and Simplified Chinese (the two the app has), also on a computer set to German | Every number on the Meter and Statistics, percentages included, uses the app language; labels name measured vs estimated | — | Web tests (en, zh-CN; German system locale) |
| AC-012 | REQ-014 | UC-006 | After R-1 to R-5 | All token tests pass unchanged in meaning; the meter store is under 500 lines | — | Test suites |
| AC-013 | REQ-001–007 | UC-001, UC-002, UC-003, UC-010, UC-012 | Founder's check in the desktop app with synthesized data | He confirms the per-runtime Meter reflects the facts | — | User verification |
| AC-014 | REQ-015 | UC-007 | The same member event on both streams: member first, Team first, and each repeated | Both cards show the new prompt; the Team total counts one call each time | An older event arriving late changes nothing | Web store tests for all four orders, from autobyteus-880's probe |
| AC-015 | REQ-016 | UC-008 | Calls happen while the page is disconnected; it reconnects | Run, member and Team figures are current without a new call | Failed read: old values, no error card | Web stream tests; browser check |
| AC-016 | REQ-017 | UC-009 | Compaction, then a reload before the next call | Live: the note. After the reload: no note; "Latest prompt" shows the last recorded size | - | Panel tests |
| AC-017 | REQ-018 | UC-010 | Set $200 for OpenAI, change it, remove it; restart | Saved and applied at once; kept after a restart | No key: not offered; invalid amount refused | Settings tests; server tests |
| AC-018 | REQ-019 | UC-010, UC-014 | Two runtimes and an application bill one key; one call has no price; one run is on a subscription | Spend is the priced API-key usage only; unpriced tokens and the start date are stated | - | Server tests, synthesized usage |
| AC-019 | REQ-020 | UC-011 | Spend crosses 80 % | One warning, not repeated for that limit | - | Server and web tests |
| AC-020 | REQ-021 | UC-012 | Spend crosses the limit with two agents running on the key | Their current calls finish, no further call starts, both name key, limit and spend; a new run and a delegation on the key are refused with the same reason | Agents on other keys and on subscriptions go on | Built-server test with a local fake provider; no real charge |
| AC-021 | REQ-022 | UC-012 | The same with Model Routing on (automatic), on (ask) and off | Switched; a proposal; stopped for the person | Nothing else can run, automatic: the notice says "spend limit" when it is the owner's, and the card keeps its buttons | Built-server test |
| AC-022 | REQ-023 | UC-013 | $490 is reached; a new month starts; then the limit is raised to $990; in a second case it is reset and set to $590 in the middle of a day | Still stopped in the new month; after the raise, spent stays $490; after the reset, spent is $0.00 and only later calls count; calls go through without a restart; Token Statistics is unchanged | - | Server tests with a set clock |
| AC-023 | REQ-024, 026 | UC-014 | Keys that are free, blocked by the person's limit, blocked by the provider, not reporting, and unreadable | The tool shows the five states and Runtimes the same, except that a key that reports nothing has no line, with the source of the block and the reset date | - | Service, tool and web tests; the free Anthropic read with the test key |
| AC-024 | REQ-025 | UC-015, UC-016 | Recorded provider answers: Kimi no balance and rate limit; Anthropic spend limit, low credit, tier cap and rate limit; a 500 | Only the balance, quota and spend answers are usage limits; the reset date is shown when known | Unknown text: ordinary error | Classification tests from recorded shapes |
| AC-025 | REQ-027 | UC-015 | A native run meets a no-balance refusal | Usage-limit card, then proposal or switch | - | Built-server test with a fake provider; the live test of autobyteus-314 AC-021 extended to the native runtime, with a key that is already refused |
| AC-026 | REQ-028 | UC-017 | A native turn gets a provider 400, followed by its completion event | Command status, delegation handles, notices and applications all report failed | A turn that recovers and completes stays completed | End-to-end test; a check per reader |
| AC-027 | REQ-029 | UC-010 to UC-018 | All of the above | No key or account data in outputs, logs or the database; the usage-limit and lifecycle suites of other runtimes pass unchanged | - | Output scan; existing suites |
| AC-028 | REQ-030 | UC-004 | A Grok 2.x turn of 5 calls with 150,000 input tokens each | Priced at the step for 150,000, not 750,000; 5 calls counted | No call count: the turn total decides | Calculator and fold tests |
| AC-029 | REQ-031 | UC-001, UC-005 | A run whose key changed from "Company" to "Private"; "Company" is then renamed, later removed | Two rows with their labels; the new name; then "removed key" | - | Fold, summary and web tests |
| AC-030 | REQ-023, 025 | UC-013, UC-015 | Anthropic refuses the key "Company" for lack of balance; the owner puts "Private" in use and continues | The card says "Anthropic", "Company"; the next call uses "Private" | "Company" stays in use: refused again with the same reason | Built-server test with a fake provider |
| AC-031 | REQ-024, 025 | UC-012, UC-014, UC-015 | A turn failed on the provider's limit without a date; later the owner's limit blocks the same key | The old card shows no date; Runtimes shows both reasons, each with its own date | - | Web tests |
| AC-032 | REQ-032 | UC-019 | All since counting began, and all this month: $40 on Anthropic "Company", $5 on Anthropic "Private", $12 on OpenAI "Default", one ChatGPT subscription run | Spending: these three amounts, the two Anthropic keys together, then OpenAI. Token Statistics: $57 spent, the subscription apart, the same amounts when grouped by key | Period before the update: says from which day it counts | Server and web tests |
| AC-033 | REQ-023 | UC-013 | On the card of a stopped run: Change limit opens that key's field on the Spending tab; raise it, Back to Workspace | The same conversation is open, with the card and its Continue | Opened from elsewhere: Back to Workspace as today | Web test; desktop check |

## UI, Interaction, And Experience Requirements

- Applicable: Yes. Requested from the Product Team on 2026-12-21 (`product-design-request.md`). `mockups/per-provider-meter.png` only shows the content.
- Approval path: the Solution Designer reviews until it is logical and consistent; then the founder checks it himself.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Requirement | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-001 | Reliability | A run's rows and its record are written together | Fold tests |
| QR-002 | REQ-006, 016 | Performance | At most one roll-up read in flight per view | Composable test |
| QR-003 | REQ-021 | Reliability | Checking a limit reads no run history during a model call | Design review; test |
| QR-004 | all | Cost | No test or probe causes a provider charge without the founder's approval | Test gates |

## Data Continuity And Acceptable Loss

- Persisted data affected: Yes: the one-time step M-1 (`data-contract.md`, DEC-006), and new records for spend limits.
- Must be preserved: every run's totals and cost, value for value.
- Acceptable: usage from before the change has no split and no key, so spend on a key counts from the day the change is installed, and says so.
- F-004 (REQ-015 to REQ-017) needs no stored change.

## External Contracts And Dependencies

| Contract | Behavior | Evidence | Uncertainty |
| --- | --- | --- | --- |
| Anthropic spend limits | A limit the customer set answers 400 `invalid_request_error`; the monthly tier cap answers 429 without `retry-after` until the next month | https://platform.claude.com/docs/en/api/rate-limits, https://platform.claude.com/docs/en/api/errors; probe 2026-12-19 | Recognised by message text; a changed wording falls back to an ordinary error |
| Kimi errors | `exceeded_current_quota_error` (no balance) and `rate_limit_reached_error` (throttled) | https://platform.kimi.com/docs/api/errors | The sources give 429 and 403 for the first: judge by type |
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
| DEC-006 | Stored data: rows per run per runtime model become the only store of usage; existing totals move once into one "before" row per run (values unchanged), the run record's usage columns are dropped (data-contract.md M-1) | (a) M-1 as described; (b) keep record totals and add rows for new usage only (same usage stored twice) | (a): one store, one way to read every run; backup first | Founder (Task constraint on stored token data) | Needs user |
| DEC-007 | Statistics period meaning (FU-001) | runs created; usage observed | "Reflect the real fact": a period shows what was used in it; Analytics already counts that way | Solution Designer | Decided |
| DEC-008 | Antigravity effort suffix pricing | separate entries; strip suffix | Effort changes thinking amount, not the per-token price; resolve to the base model | Solution Designer | Decided (verify against Google's price page in design) |
| DEC-009 | Spend limits in this ticket? | - | The founder, 2026-12-14: "put the budgets in this ticket as well" | Founder | Decided |
| DEC-010 | What a limit covers | per labelled key; per provider; per agent; per run | Per labelled key: since autobyteus-779 a provider can hold several, and "Company" and "Private" are different money | Founder | Direction given 2026-12-14 and 2026-12-21; he checks it with the UI |
| DEC-011 | Period | monthly; a total | A total per key, no reset, no choice. Raised by hand after paying in more | Founder | His decision, 2026-12-23: he paid $500 and sets $490; "I don't think it's monthly limits ... next month maybe I don't have money anymore" |
| DEC-012 | At the limit | stop; stop, then switch | Stop with a reason, then exactly what Model Routing does at any usage limit | Founder | Proposed, with the approval |
| DEC-013 | Warning | none; 80 % | 80 % | Founder | Proposed, with the approval |
| DEC-014 | Usage without a price | ignore silently; block; state | Stated and not counted | Solution Designer | Decided |
| DEC-015 | What is a genuine block? | any 429; structured evidence only | Only balance, quota and spend answers, by status, type and documented message; a free check may confirm it. Everything unclear stays an ordinary error, because a wrongly blocked key stops working agents | Solution Designer | Decided |
| DEC-016 | Read again after a reconnect? (F-004) | wait for the next call; read | Read: an idle agent may make no call for hours | Solution Designer | Decided |
| DEC-017 | Keep the compaction note across a reload? (F-004) | store it; live only | Live only: storing needs new data for a hint. The name "Latest prompt" keeps the figure true without it. The founder accepted the live-only note on 2026-10-12 | Solution Designer | Decided |
| DEC-018 | A key is replaced or renamed | restart the count; go on | Go on: a changed value or label keeps the key, its spend and its limit. A new key starts at 0 without a limit | Solution Designer | Decided |
| DEC-019 | Limits per employee | now; later | Not in this ticket: not put in by the founder | Founder | Out unless he says otherwise |
| DEC-020 | Images, speech and video | count; refuse at the limit without counting; ignore | Refused at the limit and not counted, and the page says so: measuring them is a feature of its own | Solution Designer | Decided; measuring them is follow-up FU-001 |
| DEC-021 | Read the real spend from the provider? | estimate only; ask for an administrator key | Estimate. Anthropic and OpenAI report costs only to an organization's administrator key, which can also manage the account; asking for one is too much for a limit. Possible later as an optional check: follow-up FU-002 | Solution Designer | Decided |
| DEC-022 | How the agent stops | tell the agent to stop; stop it | The system stops it by refusing the next call. A message would need one more paid call, and an agent could ignore it. The person gets the reason | Solution Designer | Decided |
| DEC-023 | Two keys of one account | one limit each; one for both | One each: AutoByteus knows keys and their labels, not which account they belong to | Solution Designer | Decided |
| DEC-024 | Where spend and limits stand | beside each key; a tab of its own | A **Spending** tab in the Key Vault, its last tab (API keys, Others, Sharing, Spending), one line per key: spent and limit | Founder | His decisions, 2026-12-23: "better to put [it] on the last tab", "Why don't you use a separate tab?", "the separate tab can show how much money was being used", "Spending is good one" |
| DEC-025 | Money spent on removed and other keys, on the Spending tab | a row of its own; leave it out | Leave it out: the tab shows the keys he has. Token Statistics still counts it | Founder | His decision, 2026-12-23: "we basically just show what we have" |
| DEC-026 | After paying in more | raise the limit; reset; both | Both: raise it, or reset spent to $0.00 and set a new limit in one step. The tab then has no total over the keys, because they count from different days (Solution Designer, user informed) | Founder | His decision, 2026-12-23: "it should provide a reset ... I will come here to set the balance, to reset it ... then I set it to 590" |

## Traceability

The Requirements and Acceptance Criteria tables name their use cases; every in-scope use case has at least one of each. Earlier IDs BEH-001 to 009 and SCN-001 to 007 (SR-001) are replaced by UC-001 to UC-006.

## Architecture Phase Input

- The contract is complete (`data-contract.md`, SR-005). The page no longer adds up events (F-004, R-2, R-3).
- Native errors are marked `diagnostic`, and the late usage-limit check reacts only to `terminal` ones: installing it alone (314 FU-004's suggestion) would not work.
- Routing has kept no list of exhausted runtimes since autobyteus-314; it reads limits live. A person's limit must appear in that read.
- Search the app's texts for claims about cost and limits that this change makes false.
- Rounds: (1) per-runtime-model usage, Meter, F-004; (2) native refusals and failed turns; (3) spend limits, Runtimes and the tool; (4) prices, Statistics, language; (5) cleanup.

## Readiness Check

- Use cases, scope, requirements and acceptance criteria complete and linked: Yes
- Uncertain technology: none left without evidence (REQ-021 proven on 2026-12-21)
- Content ready for approval: Yes
- Approval recorded: Yes, for design and UI design. Open: DEC-006 before the change ships
