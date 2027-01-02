# Implementation handoff — autobyteus-1097, part A of 937

**IR-003 • Local fixes ready for targeted source review.** Provider organizations in the Key Vault. No budget or spending feature, no live-provider exercise, push, merge, deployment or release.

## Upstream Artifact Package

- Project project_a1377344-25db-482a-97cc-ecfdb0fb495a. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-937-spend-budgets`; branch `codex/autobyteus-937-spend-budgets`, target `origin/personal`, base 6db0e7a26c.
- This folder: `solution-handoff.md`, `requirements-doc.md` part A, `investigation-notes.md`, `data-contract.md` §§1, 2, 5, 7, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`. Approved SR-016 onward. ARCH-REV-002 passed SR-018; **IMP-F-001 → SR-019 / DEC-114 → ARCH-REV-003 Pass**. See `design-review-report.md` and `architecture-review-revision-record.md` (reviewer's local files). SR-020/021 are page clarifications, not a new structural decision.
- Product branch design/spend-budgets-937, eaa23a5e: `/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/spend-budgets-937/tickets/in-progress/spend-budgets-937/`, UI specification, copy and visual references. Apply A only and preserve the app where unspecified.

## Current Implementation Summary

IR-002 development commits: 97e3b6980b (strict presentation contract and generated declarations), fd592c91ad (library, vault, conversions, usage and server tests), 20bd198bdf (web, regenerated GraphQL, tests, terminology and docs), 1d1682aea1 (connected list test type), 36521b8348 (catalog). Review the product/test delta with `git diff fd728c9b47..36521b8348`. IR-001 stopped before product edits; its decision, reproduction and historical outcome are in the revision record, ab8c17e6dc and IMP-01. IR-002 handed off at 10513a2753.

**IR-003 — CRR-001, Full Review round 1, Fail / Local Fix.** See `code-review-report.md` and `code-review-revision-record.md` at 668bfa58af. Targeted review delta: `git diff 668bfa58af..8b4dafdd59`, plus this handoff, the revision record and IMP-13. No change to product behavior, schema, protocol, pages or approval basis. No API-REV or DR yet.

- **CR-001**: selected streaming and recorded decisions for all 63 files, including the server E2E and browser probe. Checked all changed catalog files against the updated plan.
- **CR-002**: selected computers and updated computer-live's leak-scan setup. It checks the selected organization's key metadata before resolving the ring. An unselected key cannot stand in for a missing one; failures resolving an expected key still propagate.
- **CR-003**: corrected the single-secret diagnostic (same error code) and held organization comment in RunKeys, usage attribution and relay comments, and the Agent Runtimes and DeepSeek Harness docs on key removal and held credentials.

## Routing Classification

**task_size: Large. architectural_risk: High.** Confirmed. Stored data, shared credentials, two-node protocol, event, usage and UI change together. Independent code review required. No low-risk bypass.

## Reviewed Behavior Implementation Trace

S = autobyteus-server-ts/src, K = S/secret-management/keyrings, M = S/app-data-migrations, L = autobyteus-ts/src/secrets, W = autobyteus-web. Results below are implementation checks, not end-to-end acceptance.

| UC | Approved behavior and actual path | Result |
| --- | --- | --- |
| 022 | Prisma migration + readiness, then M/registry → 20261220 label step → 20270102_provider_organizations → VaultRecords → VaultEntries. The source survives, IDs, order, choices and key facts carry across. K/NodeKeyrings opens own index before a saved connection except for testTarget. | IMP-02/03/04, including both failure boundaries and interrupted writes. Built upgrade remains. |
| 023 | W/VaultKeyList and VaultKeyField → keyVaultStore → keyVaultApi → S/api/rest/vault → KeyVault → NodeKeyrings → OwnKeyrings: PATCH exchanges/re-enters, DELETE …/key removes only the key. A keyless edit with a new key follows add-time validation, including Qwen check and Vertex serving config. | IMP-02/07/11. Organization, entry reservation, choice and active run survive. |
| 024 | Separate confirmation on the keyless row → DELETE …/organizations/:organizationId. OwnKeyrings removes the organization and clears a matching selection. A subsequent add creates a new ID. | IMP-02/07/11. No substitution or deletion of usage. |
| 025 | POST …/organizations with label and key. checkedLabel ignores whitespace/case for uniqueness; withOrganization selects the sole usable one only when there is no selection. New rows keep independent state. | IMP-02/07/11, SR-020/021. |
| 026 | PUT …/in-use with organizationId. OwnKeyrings or the connection's organizationChoices. The sharing node's own selection removes an override. Keyless Use refused, no Use button. | IMP-02/05/07. |
| 027 | VaultName → label-only PATCH → OwnKeyrings.update. No secret write or timestamp change. | IMP-02/07. |
| 028 | GeminiConfigurationService names the configured mode; status still drives Settings. RunKeys → SecretManagementService → NodeKeyrings.describe/resolve. No selection and selected-without-key are distinct. Refusals carry the provider and label into text, TurnFailureSegment and AgentRuntimeRow. | IMP-02/04/05/07. Held key until stop or refusal; no provider fallback. |
| 029 | L/SharedVaultClient → shared-vault-https + shared-vault-messages → S/api/rest/vault/shared-vault-routes → VaultSharing → OwnKeyrings. List drops held values on removal/change. A 404 refreshes, then selected() distinguishes KEY_REMOVED with label from a vanished override without a label. | IMP-02/05/11. Retained choice on reconnect; two built nodes still required. |
| 030 | RunKeys.heldOrganizationIdOf → UsageBillingResolver → enrichment → domain, SQL codecs and projections → TokenUsageDisplayNames → GraphQL and live event → tokenUsageRunSummaryMapper → usageFormatting and TokenUsageBreakdown. Groups by provider and organization ID. | IMP-02–09/11. Same ID still named without a key; removed and unreadable distinct. No change to amounts, digest, subscription or partly priced history. |
| 031 | Importer → OwnKeyrings.importSavedKeys restores the fixed entry's organization, even renamed/keyless, or adds one with a free Default label. | IMP-02/04. Another choice stays. |
| 032 | EvaluationInstanceModelAccess keeps its omission logic; EvaluationInstanceClient posts to organizations on the target. | IMP-02. Real instance remains downstream. |
| 033 | M/frozen/released-labelled-keys + label-saved-keys own the old format; tests and fixture setup no longer use a production label writer. | IMP-02: new, pre-label, interrupted cleanup and conversion. |

## Key Files Or Areas

- Follow DS-1 through DS-5 above. Two concrete consumers beyond the file table implement the same required DS-5 field: `autobyteus-agent-presentation-contracts/src/token-usage-presentation-dto.ts` (the strict live event would otherwise reject every new row) and W/services/agentStreaming/tokenUsageRunSummaryMapper.ts. No new message or alternate behavior. Updated all tracked contract build outputs. Web usage documents share two fragment definitions, plus the GraphQL test helper. The runtime sign-in `key` is a different field and stays.
- GLOSSARY, server secret, usage, LLM, instance and node-access docs and W/docs/settings.md updated. Kept application names in Others, runtime account feedback and older usage display. No new tabs, status kinds or polling. Checked source size and diff: no changed handwritten production file reaches 500 nonempty lines or exceeds 220 changed lines. Generated artifacts are mechanical.

## Important Assumptions and Known Risks

Only same-version connected nodes. No downgrade or automatic fallback. Original backup does not reflect later edits. Existing refresh/backoff and run binding still apply: this is not immediate revocation. Test-target resolution has no persisted connection. Before integrating, if another migration arrives first, revisit dates, predecessor classification and registry order. Never update a founder's node or use a live vault for this evidence.

## Task Design Health Assessment Implementation Check

Shared Structure Looseness confirmed: one ID identified both the lasting payer and the removable credential. Separating them inside OwnKeyrings and freezing the existing migration were both needed now. The record writer, key selector, config selection and credential owner retain distinct responsibilities. No compensating reader, new owner, scheduler or broad recovery layer. Healthy content refusal and owner-level decryption failure are now separately tested per DEC-114.

## Legacy / Compatibility Removal Check

Removed live label writer, old commands/routes, key-based payer names and old message shapes. A search for `keyId|key_id|keyChoices|vault.keyrings|heldKeyIdOf|keyNames|UsageKey|labelSavedKeys|KeyringIndexWriter|/keyrings/.*/keys`, old translations and selectors across source/tests found only historical fixtures/migrations, backup comments and unrelated names (e.g. phone application ID). The present vault and usage paths do not read either backup. No dual write, parser fallback or migration-order release edit.

## Persisted Data Transition Check

**Migration Required.** The one SQL transaction adds and fills provider_organization_id in daily facets and run runtime models. The label migration is the one startup-only vault prerequisite. A record-only port refuses non-vault text reads/writes; provider entries are checked for existence, not read. A single vault transaction adds vault.provider-organizations and, if connected, adds organizationChoices within vault.connection retaining keyChoices until its next ordinary save. Frozen read-back compares the result. A committed target skips conversion on retry. V1–10, C1–6, U1–3 are exercised in IMP-02. Healthy malformed content or write failure → FAILED, no partial write, missing-index state, retry next start. Unreadable encrypted entry → FAILED, vault CORRUPT by VaultEntries, not reset. No live conversion performed. FU-001 owns eventual backup retirement.

## Environment Or Dependency Notes

Darwin arm64, Node 22.23.1, pnpm 10.28.2, worktree-local frozen offline dependency linking without install scripts. Generated Prisma client and required SDK outputs locally. Untracked SDK build directories are not source. Checks serialized under env -i with PATH, scratch HOME, TMPDIR, LANG and Nuxt telemetry opt-out, no live suite gate. Tests used temporary stores, made-up labels, token amounts and synthetic fixtures. One heavy command at a time; used narrower checks at elevated machine load. No desktop profile or real node.

## Test Impact Plan

Before product edits, checked TESTING.md, TEST-CATALOG.md and package instructions; compared the ticket to 6db0e7a26c and enumerated groups by `pnpm -s test-catalog:files`. Searched tests and helpers, gated suites included, for changed service owners, names in the removal section, summary fields, routes, Gemini selection, shared requests, SQL and GraphQL fields, message labels, and vault selectors. Repeated after implementation, including strict stream consumers. Selections and group rules (IR-003 adds the missed streaming group and promotes computers from indirect to selected after CRR-001):

| Selected groups | Evidence or decision |
| --- | --- |
| secrets, ts-other, migrations | AC-114, V9/C5: keep read-secret-entry.test.ts (encrypted damage must be refused), mcp-secret-resolver and label migration recovery. No case combines those. Check the actual live port dependency VaultEntries.read with an in-memory store before implementing. Distinguish invalid record contents and damaged encrypted storage. Add the migration boundary case once decided. AC-110/115: update label migration tests and add predecessor, fixture and start/retry checks. AC-116 to 120, 111: update key lifecycle, held keys, shared client, problem text and KeyVault page assertions. |
| mcp-and-tool-lists, app-config, app-runtime | Preserve independent MCP and application resolution; compare before/after conversion failure. Keep existing consumers' tests. |
| server-lifecycle, projects, nodes, remote-collaboration, run-history, user-files, collaboration, context-files, phone | Startup and storage propagation per catalog rules 6 and 9: retain unrelated readers and startup cases, update schema readiness and impacted operations only. |
| token-usage, stream-contracts, agent-runs, conversation-view, app-pages | AC-122 and failure text: update usage identities, fixtures, GraphQL and displayed labels, retain amounts and saved conversations. |
| streaming | CR-001, UC-030 / AC-122: the strict usage event feeds tokenUsageRunSummaryMapper, so check the live stream consumers as well as the contract and reports. |
| computers | CR-002, UC-023: computer-live builds its leak scan from the shared vault list. A selection no longer implies a key. |
| llm-providers, ts-llm, media-tools, autobyteus-runtime, deepseek-runtime, runtime-availability, agent-runtimes-page | Preserve choice and status. Update Gemini selection and provider fixtures, key refusal and runtime label cases for AC-116/120. |
| evaluation-instances, node-access, integrations | Update route and message fixtures, preserve copy omissions, grants and relays. |
| settings, web-shell, build-release, others | Keep localization, app shell and iOS demo guards, migration architecture, generated types and whole-code checks. |

### Decisions

- **Needs Update**: test files and fixtures in `git diff --name-only fd728c9b47..36521b8348` that construct the changed owners, request shapes, selected IDs, summaries, DB rows, usage events, GraphQL results, displayed labels and selectors. Including existing server E2E and browser consumers (not run by implementation). Preserve their old behavior checks except removal now uses the intended route for each meaning. Preserve autobyteus-912 cases, updated probe interactions; cover label-only PATCH, key-only remove → retained selection → remove organization and focus after removal.
- **Replace**: lifecycle test-only label setup → empty current record via VaultEntries. Test released labeling through its migration instead. **Add**: provider-organizations-migration and provider-organization-usage-migration tests, plus cases within the existing vault, shared-client, Gemini, strict event, runtime row, failure card and page suites for AC-110/111/114–122. Four failures in the web meter and mapper identified the strict live event field; update that fixture, keep rejection of wrong fields. **Stale / Remove**: no suite removed.
- **streaming** (63 files): **Needs Update** for `autobyteus-web/services/agentStreaming/__tests__/tokenUsageRunSummaryMapper.spec.ts` (updated in IR-002): assert event/query parity with the organization payer. **Still Valid** for the other 41 web unit and 19 server unit files: dispatch, hydration, handlers, reconnection and stream delivery do not depend on the usage row fields. CRR-001 ran all 61 unit files; see Checks Run.
- **streaming**, remaining two files: **Still Valid** for `own-stream-turns-read-once.e2e.test.ts` (turns appear once across snapshot, reconnect, stop and restore) and `background-agent-renderer-contention-probe.mjs` (dispatch, navigation topology and latency under background traffic). Neither constructs or asserts a usage row. Keep both for API/E2E selection; neither ran here.
- **computers** (60 files): **Needs Update** for `autobyteus-server-ts/tests/e2e/computers/computer-live.e2e.test.ts` only. Resolve only the organization in use and only if its key is present; never substitute a different organization. **Still Valid** for the other 10 server E2E, 2 integrations, 24 server units, 21 web units and 2 probes: none infers a usable key from this selection. The `inUse` in computer-agent-kept is a computer command refusal. Outside this group the evaluation-instance reader checks keys in a freshly populated instance, not arbitrary shared selections.
- **Still Valid**: all other selected and indirect tests (including unchanged authentication, grants, other secrets, partially priced usage and sign-ins). Indirect shared-helper search also reached agent-tools, antigravity-runtime, background-tasks, claude-runtime, compaction, github-connection, grok-runtime, memory, orgs, running-agent-updates, runtime-accounts, runtime-switch, teams, updates, work-journal: no removed field asserted, keep these. Other groups have no changed owner, message, helper or persisted-data path. No new product feature separate from the vault.

### Group Evaluation

Listed the complete groups before and after with `pnpm -s test-catalog:files <ids>` (local files /tmp/imp1097.BWfDKm/{files,files-after,ir3files}). Counts are test files, not cases. Helpers do not get catalog entries. Except for the split described below, no file moves.

| Group | Before → after | Answer and reason |
| --- | --- | --- |
| migrations | 37 → 39 | Still one feature: released data transitions, adding vault and SQL fixture checks. |
| server-lifecycle | 51 → 51 | Still one: readiness is a start decision. |
| secrets | 26 → 32 | Received six library vault tests; storage, shared client and owner UI now cover the same secret lifecycle. |
| ts-other | 50 → retired | Mixed group. Reassigned existing folders only, no test-path change. Six go to secrets, one to node-access, five to skills. The other 38 form the next four groups. All 50 executed (IMP-05). |
| ts-multimedia | 0 → 16 | Media model clients/factories. |
| ts-prompt | 0 → 2 | Prompt construction. |
| ts-public-surface | 0 → 4 | Package and public boundary guarantees. |
| ts-utils | 0 → 16 | Shared library utilities, unit and integration. |
| skills | 43 → 48 | Library skill loading joins skill definitions and loading. |
| node-access | 29 → 30 | Address certificate fingerprint belongs with node admission and trusted reads. |
| stream-contracts | 24 → 24 | Still one: mutually dependent stream schemas; updated strict usage payload. |
| streaming | 63 → 63 | Still one: live update mapping, now the same payer as queries. |
| computers | 60 → 60 | Still one: running and controlling computers, including the live check that a computer receives no provider secrets. No move needed. |
| token-usage | 64 → 64 | Still one: accounting through storage, reporting, meter and statistics. |
| conversation-view | 56 → 56 | Still one: displayed turn including refusal card. |
| agent-runtimes-page | 11 → 11 | Still one: runtime account display. |
| runtime-availability | 19 → 19 | Still one: whether the runtime can run, including credential setup. |
| llm-providers | 36 → 36 | Still one: provider configuration/selection, including Qwen and Gemini. |
| autobyteus-runtime | 27 → 27 | Still one: native run continuity on resume. |
| deepseek-runtime | 8 → 8 | Still one: harness invocation while the selection changes. |
| evaluation-instances | 9 → 9 | Still one: provisioning an evaluation instance. |
| integrations | 18 → 18 | Still one: credentials via proxy and relays. |
| app-pages | 88 → 88 | Still one: app-visible behavior, including private diagnostics withheld. |
| remote-collaboration | 49 → 49 | Still one: delegation across nodes; key setup is incidental. |

## Checks Run

IR-002 evidence and this handoff were first committed in b471899ebb. IR-003 evidence was first committed in dc371d07a1; see `evidence/IMP-13-local-fix.txt`.

All pass rows are local, not claims about a deployed system. Commands, file lists or individual steps, environment, commit and output excerpts are in the named `evidence/` files. For pre-commit runs, the snapshot and commits that contain the exercised changes are distinguished. Later changes outside those checks did not change their outcomes. No base merge.

| ID / scope | Revision tested | Result and what to look for |
| --- | --- | --- |
| IMP-01 health investigation | efce8d605c | `IMP-01-vault-health.txt`: READY vs CORRUPT, investigated IR-001. Superseded as implementation proof by IMP-02. |
| IMP-02 focused server Vitest: schema, migration, keyrings, Gemini, relay, instance, billing | 1d1682aea1 | Pass, `IMP-02-vault.txt`: 117 tests / 12 files incl. 12 organization migration cases, 18 lifecycle cases and 5 labeling cases. AC-110/111/114–120, 122. |
| IMP-03 token projections, startup, migration boundaries and source schema/codegen | fd728c9b47 + pending usage/schema → fd592c91ad, 20bd198bdf | Pass, `IMP-03-usage.txt`: 127 / 22 incl. web-generated-graphql-current (positive byte check and negative control) and app-data-migration-boundaries. AC-110/122. |
| IMP-04 runner, registry order, auth, MCP, import, event and architecture consumers | 36521b8348 | Pass, `IMP-04-consumers.txt`: 112 / 13. AC-114/115/116/122 and preserved boundaries. |
| IMP-05 all former ts-other files, one worker | 36521b8348 | Pass, `IMP-05-library.txt`: 342 / 50 incl. shared-vault-client, key-problem, vault reader. AC-116/120. |
| IMP-06 three stream contract package suites and tracked dist | fd728c9b47 + pending → 97e3b6980b; dist at 97e3b6980b | Pass, `IMP-06-stream.txt`: 37 + 41 + 9; check:contract-dist PASS. AC-122. |
| IMP-07 six focused web suites, one worker | fd728c9b47 + pending → 97e3b6980b and 20bd198bdf | Pass, `IMP-07-web.txt`: 147 / 6 incl. KeyVault, AgentRuntimesManager, TurnFailureSegment, meter, mapper and breakdown. AC-111/116–122. |
| IMP-08 iOS demo source operation guard | 97e3b6980b + pending → 20bd198bdf | Pass, `IMP-08-demo.txt`: 10 / 1. Fragment consumers; not demo build. |
| IMP-09 server and web type gates | 1d1682aea1 | Pass, `IMP-09-types.txt`: zero production errors; existing test baselines exactly 711 / 242 files (server), 84 / 34 (web). No baseline update. |
| IMP-10 catalog, web boundary, localization guard and audit, licensing, artifact hygiene, module cycles | 36521b8348 (catalog before commit of that same change) | Pass, `IMP-10-gates.txt`: 3,843 files, 86 groups, zero unresolved findings. Ticket mode target and base origin/personal 6db0e7a26c against 36521b8348: zero new reciprocal pairs, no warnings to dispose. |
| IMP-11 narrow browser render and interactions | 36521b8348 | Pass, `IMP-11-render.txt` and `IMP-11-*.png`: four locale/width combinations, no console or page errors. AC-111/116/117/121/122, SR-020/021. |
| CRR-001 / streaming unit results reused | 10513a2753 | Pass per `code-review-report.md`, CR-001: 419 tests in 42 web files and 158 in 19 server files in a clean environment. No streaming change in IR-003. Includes the IMP-07 mapper suite; do not sum overlapping counts. |
| IMP-13 / test plan and catalog | 668bfa58af → 8b4dafdd59 | Pass: streaming 63 → 63, computers 60 → 60. All 48 changed catalog files in selected groups: “Changed files outside selected groups: 0”. |
| IMP-13 / computer selection guard | 668bfa58af → 8b4dafdd59 | Before: three wrong resolutions would be attempted. After: 6/6 synthetic selection cases pass, including “selected key removed, other available: 0 selected, expected 0 PASS”. Only the guard ran, not the live suite. |
| IMP-13 / server and repository checks | 8b4dafdd59 | Pass: 4 held-key and name tests, zero diagnostics in four changed TS files, diff check, catalog, licensing and hygiene. Ticket cycles against origin/personal, base and target 6db0e7a26c: zero new reciprocal folder pairs, no warnings. |
| IMP-13 / post-commit checks | dc371d07a1 | Diff check and tracked artifact hygiene passed; secret gate over 17 commits: “PASS (no secrets found)”. |

IR-003 reuses the other IR-002 checks: no behavior change beyond the test setup, no new operations or contracts and no base merge. With the one-minute load above 20, checked the exact TS delta rather than repeating the full IMP-09 gates. No live test or server started.

IMP-12, b471899ebb: the post-commit secret scan and tracked-file gates passed; `IMP-12-post-commit.txt` shows “PASS (no secrets found)”, artifact hygiene, licensing and catalog results after adding evidence.

Preparation and corrections: the isolated worktree needed the application SDK builds to print the schema, Nuxt prepare for unit tests, and additional workspace links for the server tests project. Regenerated the one GraphQL output from source via codegen:local --schema-file; independent source check in IMP-03. Fixed the live parser mismatch, parameterized choice fixture and connected-only list assertion found by tests/typechecking. Re-ran affected checks. Earlier narrow iterations are superseded, not additional pass counts. No test, baseline or permission gate was weakened.

## Frontend Rendered-Result Check

IR-003: Not applicable; no UI or interaction changed. IR-002: Inspected Chrome rendering of actual VaultManager and TokenUsageBreakdown with real store, app CSS, local icons and browser history in a temporary loopback Vite fixture. Mocked node/Apollo responses, no saved values. Compared with product references including VIS-001, 013 and the corrected Add rules. The fixture needed the app's translation binding and browser history rather than a memory-only router. These were harness corrections, not app changes.

- English and zh-CN, 1220×710 and 390×844. Checked two-column headings on the wide list, a single row without them, left alignment, no key vs masked dots, amber vs green selection, removal prompts, toast, re-entry focus and Enter save, Escape cancel, focus and persistence across two drafts, empty Default and connected read-only state. Add remains available wherever permitted. Only API keys, Others and Sharing. On narrow screens fields stack, actions remain reachable and there is no horizontal scrolling. The list's internal 8 px hit area extends into padding, not beyond the screen.
- Selected Organization in detailed usage. Two model rows with the same payer became a single Company group ($1.02), separate from a removed organization ($0.51). Checked both languages. These are fixture amounts, not measured provider spend.
- No visual defect found requiring divergence from the approved components. The outer navigation, native phone chrome/keyboard, full application and real server were not part of this fixture. Runtime and failure text, the meter and Qwen validation had rendered component tests, not separate interactive browser captures.

## Downstream Coverage Hints / Suggested Scenarios

- AC-110/114: use the real released ledger (`faithful-upgrade-ledger.ts`) and frozen writer on built, isolated nodes. Confirm original encrypted rows and usage columns, no key read during conversion, startup state and retry, restart and usable entries. Include both independent-secret outcomes. Test the December cleanup and an unconverted connection.
- AC-116/117/111/120: two built nodes with local override, running versus new runs, in-use key removal, refusal and same-ID re-entry, eventual organization deletion and no implicit switch. Check Gemini AI Studio refusal names the organization even if Express is configured, and no secret in errors, logs or metadata.
- AC-121/122: full Settings probe with wide and narrow pictures en/zh-CN, compare eaa23a5e A only; assert Add drafts, both removals, failure and runtime links, actual Token tab plus statistics before and after the upgrade, partly priced history, grouping and removed payer.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Targeted source review next; API/E2E owns coverage selection, authoring, execution, failure classification and confidence. Did not run the built-server upgrade, two-node tests, API/E2E suites, full app probes, integration build/suite, conversation-order run, full repo suites, demo build, release jobs or live tests. The selected unit, narrow library integration, source, type and component checks above do not substitute for them. Complete server integration prerequisites before the changed relay and SQL store/atomicity integration tests. No real data, real provider credentials, founder test node, release or rollout authorized. Start any server in a clean allowlisted environment and serialize heavy work.
