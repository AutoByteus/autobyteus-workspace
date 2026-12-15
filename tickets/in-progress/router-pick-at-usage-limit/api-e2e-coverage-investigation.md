# API/E2E coverage investigation — autobyteus-771

Round 1, API-REV-001, Large / High, branch codex/router-pick-at-usage-limit, base 940936fd26. Requirements-doc DEC-001…021, investigation-notes G/H, solution-revision-record through SR-017, design-spec SR-016 V1–25/W1–18, docs/model-routing-contract.md §§1–9. FU-001 folded into scope.

## Independent Group Pick

Before implementation plan comparison, from TEST-CATALOG.md and the source diff:

- llm-providers, settings, runtime-management, run-settings, runtime-switch: modes, proposal, peer catalog and settings, application of the launch.
- collaboration, remote-collaboration, agent-tools, mcp-and-tool-lists, work-journal, agent-definitions: explicit choices, pending lifecycle, notice, router tool replacement and stored trace readers.
- agent-runs, teams, orgs, run-history, streaming, conversation-view, phone, web-shell, app-runtime, app-config, app-pages: root coverage, failed turn, tap, display, app ownership.
- autobyteus-runtime, antigravity-runtime, codex-runtime, claude-runtime, grok-runtime, acp-runtime, deepseek-runtime: shared tools and classification consumers (catalog 2,4,8,10).
- restart-resume, server-lifecycle, projects, migrations, context-files, user-files, memory: stored roots, pending Task and references, restart, semantic memory and trace changes (catalog 1,6,9).
- node-access, remote-access: new peer request, phone access. build-release, ios-app, android-app: generated GraphQL and demo/mobile screen consumers. others always.
- Search across groups for old tool names, requests, knowledge, history query, modes, owner inputs, exact lists and peer refusals. Unaffected: composer/background-tasks/compaction/token-usage (no input or metering changes), skills/memory-sync/agent-packages (no sync or loading changes), terminals/files/workspaces (no workspace management changes), app-catalog/app-sdks/computers/extensions (no installation/SDK changes), desktop-shell/updates/message-gateway (no native or gateway change), ts-* and stream-contracts (no library/stream schema changes).

## Authority and discovery

Architecture review report + revision record ARCH-REV-008 builds on 006. Implementation handoff & revision record IR-002, code review report & revision record CRR-002 Pass (CR-001…005). Review S-01 task members especially important; S-04 unapproved network edge excluded, W7 recovery included. No product supplement. SR-017 clarifies partial explicit refusal, clock and live options. Base is the implementation refresh, no merge here. 88ee610ef6 → 10449ca7ab only ticket files. Other roles' uncommitted docs not staged.
Union includes all extended handoff picks. Extra groups above screened for indirect callers, not whole suites: native wrappers/SDKs, file IO, migrator, CLI implementations and core auth unchanged; test their affected interfaces via app, phone, tool, trace and peer paths. No stream contract package change. No compatibility branch approved: prior switch fields optional on read, old journal converters read-only, knowledge file untouched, no migration; new pending and proposal files need restart checks.

AGENTS.md, autobyteus-server-ts/AGENTS.md, autobyteus-web/AGENTS.md; sole TESTING.md (catalog, impact, Rules 1–12, mobile production, build inputs). TEST-CATALOG.md rules 1–10. Server vitest.config.ts serial forks, DB setup and owner attachment; package scripts and gate headers below. Execute at worktree root on Node 22, pnpm 10, env -i PATH HOME=resolved-temp TMPDIR USER LANG + explicit test flags only. Never live node or user DB. One heavy run at a time; check load. Test-owned loopback roots, launch credentials, pairNodes, synthesized definitions/history, scripted AGY/Codex/LM Studio. Live opt-in via test-vault status and gated isolated Claude only; never deliberately exhaust an account. Discard temporary roots and processes; keep sanitized evidence.

## Inventory and planned cases

Search: git diff --name-only 940936fd26...HEAD and git grep across tests incl. gates, probes and fixtures for old submissions, request text, knowledge, enabled defaults, fallback query, owner inputs, exact tool lists, runtime_model local refusal and NO_DEFAULT_RUNTIME / MODEL_ROUTER_FAILED. Existing production readers, settings, app ownership, new logs, old journal trace coverage, schema and binding tests still valid as revised in IR-002. Late live-agent LR-3 uses configured router for a local delegation, no old submission; keep. No wholesale deletion. Stale tests excluded from broader runs until rewritten.

|Case|Scope and trigger|Decision and proof|
|---|---|---|
|API-00|All UCs; IMP-04…14 as applicable|Reuse unchanged scoped unit, component, schema, gates and rendered fixture results where not superseded, particularly IMP-10/11/12/14. CR-001/005 mocks not proof of actual stored lookup. V15–18,20–21,25 validation/ownership/readers.|
|API-01|UC-004 MR-01…09/778 V11,15,16,18 W9,18|Update model-routing-delegation and agy-failure-cli to Runtime request, agent/settings and one MCP answer. Check real same-node launch, uncovered members only, no card, failures and tool exposure.|
|API-02|UC-007/008 W1–8,10–17 DEC-021|Update remote-delegation-two-server stale refusal/explicit cases; add paired launch card, peer report, member suggestions, missing model, action/notice and recovery via GraphQL and captured peer traffic. Include stopped/deleted sender.|
|API-03|UC-001–003/005 V1–10,12,13,22–24|Update usage-limit-switch-built-server and peer-run modes, fixture answers, live gate and timing. Add manual proposal, switch attribution and next request; silent/queued clocks from failed turn, leave no automatic record while off. Update turn-failure-continue-built-server to actual root and turn query. Cover return hops with restart per Rule 10.|
|API-04|UC-001/002 REQ-002|Live gated router with settings, real switch and manual choice on replayed Codex terminal limit; record inference separately from injected failure.|
|API-05|UC-006 V14,19|Built-server application ownership, no auto switch, shared proposal even on auto, use application service boundary; 844 owns panel.|
|API-06|UC-001/003/005 REQ-006 S-01|Add actual task Team under standalone, Org task agent and task Team member reads, history vs asking/ready, stopped Team.|
|API-07|UC-001–008 renderer/client|Update model-routing-decisions, switch-settings-model and switch-settings-cases. Real Chrome desktop and production mobile-shell cases: shared polls, edits, first tap, peer settings and stale model; language/width checks.|
|API-08|Regression/build|Affected integration (including delegation-runtime-schema), others, both typechecks, catalog, codegen, licensing, hygiene, module cycles --ticket on clean commit, demo spec and demo build. Generated/graphql.ts triggers fresh clone frozen desktop macOS unsigned release build + Prisma and terminal verification. Signing and other platforms runner-only.|
|API-09|Real desktop journey|Isolated worktree app via isolated-app, verify card/action and stop own instance. No shell change; don't substitute browser results for app proof.|

Proceed; durable additions/updates above; no reroute yet. Diagnose failures at actual boundary first. Product failures go to focused review, with incomplete cases explicitly carried. Evidence decisions for missing critical proof go to Solution Designer.

API-02P (within API-02): while the host is above the testing guideline's load threshold, run one small source-level diagnostic through RemoteDelegation, TaskDelegation, PeerClient, RemoteDelegationReceiver, CollaboratorLaunchResolver and the tool serializer. In-memory transport and catalog; no substitute for pairing. Temporary only: RC-771A in the durable paired suite is the regression boundary; RC-771B is its positive card control.

API-02T: extend API-02P to enter with raw arguments through parseDelegateTaskInput / TaskDelegationToolService and validate the offered model with RuntimeChoiceCheck. Contrast a wrong member (ordinary invalid choice) with a valid but incomplete choice. Keep as a reproducible probe, not a second permanent test of RC-771A.

API-02C: lightweight Vitest collection only for the two added paired cases; verify the filter before the built-server run. The temporary source tests already demonstrate a contract failure, so this is not intended to substitute for paired behavior.

## Round 2 — API-REV-002

CRR-003 classified F-771-01 as CR-006, now IR-003 and targeted CRR-004 Pass, same SR-017 and large/high. No base merge. 96872e5107..685bfede4c changes only remote-delegation.ts for the explicit refusal, test, docs and evidence. Same groups and scope. Reuse API-00 and MR-01/02 local (no remote path); IMP-15 reran API-02T red/green, IMP-16 covers the service/control; IMP-17 gates before further test changes. Recheck API-02P, then paired RC-03/771A/771B, stale rewrites and all carried cases per inventory. Avoid heavy work above the host limit. Test-owned SDK outputs from round 1 valid for this source probe; built node checks need fresh integration prepare. No product edits.

RC-04/26/39/41 old direct refusals for an uncovered launch now expect a pending id plus the original reason from the wire or card, per DEC-016/019. RC-09's "Omit node" is obsolete per DEC-017; retain its no-file-transfer guard by using an incomplete runtime/model pair, keep valid choices in paired cases. RC-40/41 require explicit auto-approve on to preserve their direct-launch purpose. MR-05 uses a future reset. Add API-03D: narrow deadline check between SwitchProposals, FallbackChooser, actual router, queue and durable proposal store; model a cold router not ready by deadline alongside a silent warm control (AR-002, V2, V22). A doubles-only elapsed spy on choose doesn't verify that policy reaches startup.

API-03W: confirm API-03D without simulated time. Same production router/startup, chooser, service and durable log, with a controlled unresolved createAgentRun. At the 40 s card read simulate the recorder call after committing the displayed value. This isolates attribution before/after the delayed write. It does not claim a live provider delay or actual Switch action.

## Round 3 — API-REV-003

CRR-005 → IR-004 cb7ab28b17 → CRR-006 targeted Pass b97312175c. Same SR-017 scope/groups and classifications. ModelRouter.carry and queue changed. API-03D/W exact reruns in IMP-18/19 reused, plus IMP-20 gates on IR-004. Retain unaffected API-02P/T. Refresh routed MR-02 because carry changed. Start with current integration prerequisites then RC-03/771A/771B, stale rewrites and follow-through. UL-14 usage-limit silence now expects the deadline-specific reason; delegation silence unchanged.

Round 3 detail: UL-17 proves a person accepts via WS, UL-18A/B/C actual delegate_task then send_message_to under agent and Org (both failure kinds), UL-19 imported application probe, UL-20 late classification + changed setting + subsequent feedback + unchanged automatic answer, UL-21 interrupted router and actual READY read at ≥40 s. RC-771C–G add W3/4/5/6/7/8/11/12/15/16 to A/B; RC-20 is a whole-suite audit. MSP-771-1: new production mobile-shell case with a dedicated paired peer, peer-only Codex reasoning setting, two screens, phone edit and first launch. Synthetic inference except UL-16, never a deliberate live exhaustion.

## Next round notice — SR-018 (in architecture review)

Solution Designer reports that autobyteus-844 landed on origin/personal 9498dbb4fc first. The above results are for **pre-merge IR-004**. When the integrated implementation arrives, recheck F-771-03 first. Re-inventory 844's tests and reuse its SR-005/009/010 evidence except where the sides meet. Add API-05 integrated app validation for UC-006, REQ-003/004/006: rerun UL-19 and ownership across both bindings, V26 agent + V27 Team member compare the app read with settled GraphQL using correct execution root, ID, failed turn and settings; V28 open at failure +10 s with a controlled answer +25 s and assert no interim history answer, with the cap based on failure +40 s (DEC-022); V29 use the real app switch command and verify attribution after commit, no record before/refused, edited and accepted choices; V30 off uses shared history. Check null/unlisted, dropped record failure, member switched_not_posted, absent turn, and auto on never acting for either type. Recheck merge impacts only; the other observed results do not depend on 844's picker. No pre-merge proof substitutes for those app cases.

## Round 4 — API-REV-004

CRR-007 → IR-005 cd1ba29615 → CRR-008 Pass. Inspect IMP-21/22/23, reuse the exact demo reruns and unchanged gates. No changes to server, operation text or UI vs API-REV-003. The shared checkout has already merged personal for SR-018 (3e086fe96e); isolate IR-005 f5f6300786 in a private clone. Same groups and server evidence; prioritize a gated UL-16, production phone + desktop MSP-771-1, settings + decisions, peer audit, V22, remaining gates incl. generated/graphql.ts desktop build input, isolated app. Run final fresh-start, isolated build and app checks on integrated review when available to avoid packaging obsolete bits. Add V31 (standalone host immediate history and switch without recording), DEC-023 router tools to the SR-018 integration list for SR-019. No advance pass on integration.

### SR-020 impact and integrated fixture inventory

6ef24ec75f integrated implementation not yet handed off. Existing 844 built Studio application-agent-conversation-switch.e2e.test.ts covers SW-01…07, TM-01/02 with LM Studio, scripted Codex limit, binding continuation + refusal; standalone-conversation-switch.e2e.test.ts covers isolated standalone. Extend where 771 meets them; do not infer Studio from standalone. DEC-023 + DEC-024: after integration review rerun MR-08 template list (search_memory, run_bash + proposal but no collaboration), and live UL-16 on revised agent instructions. V32: disposable test server only, synthesize journal via an earlier fixture turn, build memory index via startMemoryIndexing and check memorySearch (as in search-memory-default-tool-live). Ask the live router for a summary of earlier work; verify search, summary and no knowledge write until approval. Then approve, check the named semantic-memory file and next routing request. No user's node or journals.

## Round 4 integrated update

CRR-009 (full re-audit) on IR-006 6ef24ec75f, handoff 9be06f04c3. Basis ARCH-REV-010/011 SR-018…020, DEC-022…024; SR-021 onward **not** in this source. Merge 3e086fe96e from 9498dbb4fc includes 844. Prior plan plus above inventory (app-pages/app-runtime, memory, agent-definitions). Respect quiet window before further execution. Keep the same round as no result was handed off in between. Reuse IMP-24…30 for three conflict dispositions, 465 server + 57 web + 20 SDK, typechecks on reviewed source, repo gates, 282-operation compiled demo, and Chrome SDK picker only. Rerun server test typecheck for our subsequent additions; one fresh-start for the actual candidate, not an already-superseded merge. API-07 retry with the real AGY MCP call emitted in step_update ACTIVE/DONE (CALL_TOOL only echoes assistant text). Include MSP-778 after extracting common fixture behavior. API-02 built pair and API-03 continuation reruns on integrated root/launcher, API-05 integrated cases, API-04 live and knowledge as planned above. Same private clone; re-install frozen and rebuild after updating to reviewed revision.

### Pending post-CRR-009 scope

SR-021/022 DEC-025 in progress; wait for its own handoff. On review, add V33–36 to API-03/04/07: watch the real SYSTEM_TASK_NOTIFICATION frame and matching agentRunHistoryPage frame after automatic switches to a native and external runtime (UL-03, UL-20, UL-16), compare details to switch/event records and absence of metadata on ordinary notices. UL-14 silent history fallback. SW-crew live and reopened production phone plus desktop automatic explanation, reason, chooser, settings and original continuation. V36 ordinary reader with prior synthesized trace, no legacy reader. Recheck merge impacts only.
