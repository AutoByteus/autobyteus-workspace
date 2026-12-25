# Product Design Request: Token Meter, Spend Limits And Token Statistics (autobyteus-687)

- **Purpose:** New Request
- **From:** the Software Engineering Team's Solution Designer, for the founder
- **Founder's words**
  - 2026-12-21: "After you design the data contract, then dedicate a task to the product team to work on the UI ... send you back so that you can review the UI, and if it's logical and consistent, then I will ... do separate check."
  - On the Token Meter: "you cannot show like mixed provider cannot calculate stuff like this ... it should basically just reflect the fact ... Each runtime has their own token money."
  - On limits: "when I'm using my API I have a lot of worries ... I should be able to set ... the budget, for example $200 and when $200 is used up ... it should stop that agent ... and I'm able to switch."
  - On all of it: "We need to have a much more transparent one."
- **Engineering status:** requirements approved for design, data contract complete and tested with a prototype. Nothing is built.
- **What comes back:** an approved UI/UX specification with a runnable reference and final screenshots, covering the states below, with the copy in English and Simplified Chinese.
- **Who reviews:** the Solution Designer, against the logic below. Please send questions and the result to him (run `solution_designer_2b6e326ce3c54dd79c5954d438fd2bd0`). When his review passes, the founder looks at it himself.

## The Problem

A person who pays per token cannot see or limit what AutoByteus spends. When an agent used two models, the Token Meter shows "Mixed currencies/providers" in every cost field. On a subscription nobody worries about cost; with an API key everybody does. Nothing stops an agent today when an amount is used up.

**One principle for every screen:** each figure says what it is. Measured, estimated, not billed, no price, not reported and unknown are different things and must look and read differently. No figure is replaced by a placeholder when it is known, and none is shown when it is not.

## Where The Work Is

| Screen | Today | Code In `autobyteus-web` |
| --- | --- | --- |
| A. Token tab of an agent, a Team, an Org | Three cards, input breakdown, pricing details, "Latest prompt" | `components/workspace/usage/` |
| B. Settings, Key Vault, a provider's keys | Label, value, Use, add, remove | `components/settings/vault/` |
| C. Conversation | Card of a failed turn (key problems, usage limits), notices | `components/conversation/segments/TurnFailureSegment.vue` |
| D. Settings, Model Routing, runtimes available now | Limits, balance, models, blocked | `components/settings/model-routing/AvailableAgentRuntimeRow.vue` |
| E. Settings, Token Statistics | Analytics, run details, table by model | `components/settings/token-usage/` |

Current code: `origin/personal` 37759a4616 of `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`. The Key Vault and the failed-turn card changed on 2026-12-20; their accepted design is `autobyteus-web-design/tickets/done/vault-settings-779/` (revision 20). B, C and D extend it.

## What To Design

### A. Token tab

1. **One row per runtime and model**, in the order they were first used, the one in use now recognisable. Each row: runtime, model, how it was paid (per token, with the key's label when known; subscription; local; unknown), calls, input, cache hit, output, and its cost or why it has none.
2. **A row's details:** uncached input, cache hits, cache writes (5 minutes, 1 hour), output, thinking, each with tokens, unit price and cost.
3. **The totals.** Tokens add up over all rows. Money has up to three separate figures that must never look like one sum: billed per token; what subscription usage would cost at API prices, not billed; and usage whose billing is unknown. Plus "N tokens have no price". Most runs have one row and one figure: that case must stay simple.
4. **What the figures cover:** this agent only, this agent and 3 delegated runs, or 4 members and 2 delegated runs.
5. **Older usage:** a first row for what was recorded before this version, which cannot be split.
6. **"Latest prompt"** is the size at the last model call, and must say so. After a compaction the next call shows the new size; until then a live note says "Compacted - updates on the next model call". After a reload that note is gone, and the figure must still not read as the present size.
7. Cost is an estimate from AutoByteus's price lists; tokens are measured by the runtime. Today's card "Total estimate" over a token count is wrong.

### B. A key's spend and its limit

1. On each key of a model provider: its spend this month and since when, also without a limit.
2. Set, change, remove a limit: an amount in US dollars; every month, or no reset. None by default. A wrong amount is refused in place.
3. States: no limit, below, near (from 80 %), reached. With a limit: spent of amount, and when it starts again.
4. The owner must understand, without a manual, what is counted: agents' model calls on this node, estimated. Not counted: images, speech, video, usage without a price, other nodes using the same key. And that calls already running still finish, so a limit can be passed by a little.
5. Web-search keys have no limit. A key from another node's vault can have one, for what this node spends.
6. Limits on subscriptions do not exist.

### C. In the conversation

1. **Near the limit:** one notice, not blocking.
2. **Limit reached:** the agent has stopped. The card names provider, key label, limit and spend, and when it starts again. What a person can do: switch the agent to another runtime or model, use another key, raise the limit, wait. Changing the limit or key leads to the Key Vault; then Continue.
3. **With Model Routing on,** the existing proposal or automatic switch appears as for any usage limit. Nothing new to design except how the reason reads.
4. **The provider itself refuses** (no balance, its own spend limit): the existing usage-limit card, with the provider's reason and the date when known. It must be clear whose limit it is: the owner's or the provider's.
5. In an application, only the provider's name is shown, never the key's label.

### D. Runtimes available now

Per runtime or provider: blocked by whom and until when; for DeepSeek Harness and AutoByteus's providers also the key, its spend and its limit. "Not reported" and "unknown, because ..." stay distinct from "0" and from "no limit".

### E. Token Statistics

1. One question for the whole page: usage in the chosen period (UTC days, today included).
2. The table by runtime and model also shows how it was paid and with which key, with the same figures and words as the Token tab. The three kinds of money stay apart here too.
3. Run details lists runs that had usage in the period; their figures cover each run's whole life, and must say so.
4. Cache writes show 5 minutes and 1 hour separately.
5. **How much did I spend?** (added 2026-12-22) The total of the chosen period and the spend of each key, highest first. This is the first thing a person who pays per token looks for. Data: C-6, "Spend of the period".

## Data The Screens Have

`data-contract.md` is the authority: C-5 (Token tab), C-6 (Statistics), C-8 (a key's spend and limit), C-9 (limit reached, near), C-10 (runtimes), and section 5 for examples.

**Not available,** so please do not design for it: the provider's invoice or remaining credit, except where a balance is shown today; usage per single call or over time within a run; spend of other nodes; a split of older usage; limits per agent, run or employee; other currencies.

## Cases To Show (made-up data only)

1. One runtime on an API key. The most common case.
2. One runtime on a subscription.
3. AutoByteus's own runtime on the key "Company", then Codex on ChatGPT, then a model without a price.
4. One model on "Company", then on "Private".
5. A Team with members on different runtimes, and an agent with delegated runs.
6. A run with older usage, and one with a removed key.
7. A local model.
8. A key without a limit, at 40 %, at 82 %, reached, with unpriced usage, without a reset.
9. Limit reached with Model Routing off, asking, and automatic; and nothing else to switch to.
10. Provider refusal with and without a date.
11. Runtimes: free, blocked by the owner's limit, blocked by the provider, not reporting, unreadable.
12. Loading, no usage yet, and could not be loaded.

Each at desktop width, in the narrow side panel (the Token tab is often about 480 px wide) and on a phone. Numbers follow the app's language, English or Simplified Chinese, never the computer's.

## Yours To Decide

- Layout of the Token tab: table, list or cards, and how a row opens. `mockups/per-provider-meter.png` is my sketch of the content, not a design.
- Where spend and limit sit on a key without crowding the Key Vault page.
- Words. "Spend limit" is my term, to keep it apart from a provider's "usage limit". Propose better ones if you find them, the same in all five places.

If something here is illogical or cannot be shown well, say so: the requirements can still change.

## What I Will Check

- Every figure on every screen has a source in the contract, and the same fact reads the same everywhere.
- The three kinds of money are never added or confusable.
- Each case above is shown, with both languages.
- A person who worries about cost can answer from the screen: what did this cost, who paid, what is not counted, how much is left, why did my agent stop, what can I do now.
- Consistent with the accepted Key Vault, usage-limit card and Model Routing designs.

## Answers To Your Questions (2026-12-21)

1. **Languages:** English and Simplified Chinese only. AC-011 is corrected.
2. **Phone:** as you propose. C in the real phone app; A, B, D, E as the web layout at 390 px. Nothing is added to the phone app.
3. **Where a limit exists:** labelled keys of cloud model providers, Gemini and Qwen included, also from another node's vault. Not custom providers, web search or LM Studio.
4. **Settings, Agent Runtimes:** include it. When the key's limit is reached, the row shows it the way it shows other key problems, instead of the green "key in use".
5. **"Billed by API key" becomes "Billed per token".** Some usage costs per token without a key this node knows: Gemini through a Google Cloud project, a custom provider, a relay node. The key's label stands beside it when known.

## Answers Of 2026-12-22

- Source: 4f85e08da4. Only AutoByteus's own runtime and DeepSeek Harness spend on a Key Vault key (autobyteus-888). Your plan for cases 1, 3 and 4 is right.
- Settings, Agent Runtimes: DeepSeek Harness row only.
- A row "Billed per token" without a key's label is possible. No limit can cover it, and the row needs no text about that.
- Subscription rows do not name the account (the founder's decision in autobyteus-498).
- Later the same day: source is now c13b29eb61 (v1.5.20-beta.8). autobyteus-498 is in it and changed `TurnFailureSegment.vue` (account's email, signed-out state, reset date read live) and Settings, Agent Runtimes. The Token tab, Key Vault, runtimes list and Token Statistics are identical to 4f85e08da4.
- The card's title names who refused: "Anthropic usage limit reached", with the key below it. Its date belongs to the limit that stopped the turn. Runtimes shows both reasons when both limits block. After a provider's refusal, "use another key, then Continue" works (contract C-9 to C-11).
