# Handoff To Architecture Review: Token Usage Per Runtime And Model (autobyteus-687)

- Result: requirements `Approved`, design `Ready`, solution revision SR-023
- Classification: task size `Large`, architectural risk `High` (new stored source of truth for usage, a startup migration over every user's records, a changed live event contract between server and web), so architecture review is selected
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider`
- Worktree and branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider`, `codex/token-area-per-provider` (local, not pushed); base and finalization target `origin/personal`
- UI design: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/token-area-687/` (branch `personal`, commit `6d1adf32`)

## Round 4: What Changed Since ARCH-REV-003

You passed SR-022. It was built (IR-002) and passed source review (CRR-002). API/E2E round 1 then failed AC-002, and the code reviewer sent me the cause (CRR-003): **the contract counted tokens without a price wrongly** (API-F-002). A second finding (API-F-001) is in the page and is corrected with it. Everything else passed API/E2E.

- **The error:** C-5 counted only rows in which nothing has a price. When a model gets its price between two calls, its row has both, and the count fell to 0: really 259,000 in the run, 518,000 in the Team and in the period.
- **The change:** each row carries its own count, `unpriced_tokens`, written per call by the fold as a new column of C-1. One function decides which tokens count. Daily rows need no column. Earlier usage that was priced in part has no known count, and then neither has a sum that contains it.

Please look at:

1. `data-contract.md`: C-1, C-5, C-6, § 3 (which tokens of a call count), § 4 (M-1), the new rows of § 6
2. `design-spec.md`: `unpricedTokensOf` in the ownership map and the interface table; the shape inventory, rows 1 to 4; the last long point of "Guidance For Implementation"
3. DEC-030 in `requirements-doc.md`: where "part has no price" stands without a number. VIS-04 is kept as approved

- The column goes into the SQL migration of this ticket, because it is not released. The branch was never pushed.
- The rule was run against the real price calculator (`investigation-notes.md`, "After API/E2E Round 1"). The fold, M-1 and the page were checked by reading.
- Route after your pass: implementation of both findings, source review, API/E2E with API-15, API-16 and API-20.

## What It Does

Usage is stored and shown per runtime and model, with how it was paid and by which key. All sums are made on the server; the page reads them again when told. Prices are added for models that have none, and every call counts once.

## What The Founder Decided

He approved on 2026-12-23 (words in `requirements-doc.md`, Document Status): build it like the running design, and the update may move stored totals. The design does less than that: it only adds rows and changes no stored figure. Spend limits are another Task, autobyteus-937; nothing of `spend-limits/` belongs here.

## Please Look At

1. **The migration** (design spec, "Migration Plan"): additive SQL plus the app-data migration `token-usage-earlier-usage-rows`, its prerequisite, the capability it holds back, and how it classifies earlier migrations that use the same table. The old usage columns stay, unread (FU-004): a deliberate deviation from clean-cut removal.
2. **Who paid**: `UsageBillingResolver` as the one rule, with `RunKeys.heldKeyIdOf` and `NodeKeyrings.keyNames`.
3. **Sums**: the figures builder, `getAgentRunTokenUsageSummary` for any agent with what it delegated, and Team and Org answers with total and agents. Checked by reading code, not by a prototype.
4. **The notice**: `RUN_USAGE_CHANGED` through a new `RunUsageFeed` beside `ChildRowsFeed`.
5. **Run days** as a third small table, for "which runs had usage in this period".
6. **The removal plan**, above all the page's own adding-up.

## Checked, And Not Checked

- Contract prototype 7 of 7 and reproduction 3 of 3 (2026-12-23, `env -i`, made-up data). They prove the row identity, the sums and the two Claude names; not the migration, the web or the notice.
- Prices were read on official pages on 2026-12-23. `gemini-3.7-flash` was not found there. The cache write prices of Opus 5.6 and Sonnet 5.6 still need the pricing page.
- Codex has reported 0 cache writes in every probe so far.

## Limits That Stay In Force

- Only made-up data in tests and pictures; never the founder's token data, nodes, keys or settings. Test servers start under `env -i` with an allowlist.
- No billed call, release or deployment without his approval. No secrets in any file.
- One heavy run at a time.

## Read In This Order

`requirements-doc.md`, `data-contract.md`, `design-spec.md`; then `ui-ux-spec.md` where a screen matters. `investigation-notes.md` has the evidence, `solution-revision-record.md` the history (entry SR-023), `code-review-report.md` and `api-e2e-execution-coverage-report.md` the findings, `follow-ups.md` what was left out.
