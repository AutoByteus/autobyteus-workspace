# Handoff To Architecture Review: Token Usage Per Runtime And Model (autobyteus-687)

- Result: requirements `Approved`, design `Ready`, solution revision SR-021
- Classification: task size `Large`, architectural risk `High` (new stored source of truth for usage, a startup migration over every user's records, a changed live event contract between server and web), so architecture review is selected
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider/tickets/in-progress/token-area-per-provider`
- Worktree and branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/token-area-per-provider`, `codex/token-area-per-provider` (local, not pushed); base and finalization target `origin/personal`
- UI design: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/token-area-687/` (branch `personal`, commit `6d1adf32`)

## Round 2: What Changed Since ARCH-REV-001

All seven findings are accepted. `solution-revision-record.md`, entry SR-021, has one line for each. Please look above all at:

- **AR-001**: `RunUsageFeed` asks a new `ActiveCollaborationRootDirectory.rootOwning` (by `ownsAgentRun`), so a member that left but still works is included. An agent no live root owns gets the notice for its own run.
- **AR-002**: the answer is now `{ total, agents[] }` with every own agent, former ones included; the page shows its view's members. `allUnitRunsOf` is new, `unitRunsOf` is unchanged for the Team tab.
- **AR-005**: the app-data migration uses `coverage_start`. `server-runtime.ts` creates that record (l.158) before the app-data migrations run (l.187), so it always exists there.
- **Key names**: your suggestion is taken, with a small new read in `shared-vault-client.ts` (`heldList`).

These corrections were checked by reading code, not by running it.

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

`requirements-doc.md`, `data-contract.md`, `design-spec.md`; then `ui-ux-spec.md` where a screen matters. `investigation-notes.md` has the evidence, `solution-revision-record.md` the history, `follow-ups.md` what was left out.
