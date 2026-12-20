# Implementation Handoff — autobyteus-882, Grok agent runs

Part two. The Switch implementation (IR-001/002) is merged. Historical handoff and evidence: d82f742a4e, tickets/done/grok-update-channels-882. Do not treat those results as proof that either vendor version can run an agent.

## Upstream Artifact Package

- [Solution handoff](handoff.md), [approved requirements](requirements-doc.md) SR-010, [investigation](investigation-notes.md), [design](design-spec.md) SR-011, [solution history](solution-revision-record.md) including SR-012 (hold on every release from personal), [follow-ups](follow-ups.md). No separate UI spec; AC-024 and the design's reader table govern the views.
- High-risk route: [architecture report](design-review-report.md) and [rounds](architecture-review-revision-record.md), ARCH-REV-003 Pass, AR-008 Low accepted import. [Code review](code-review-report.md) and [rounds](code-review-revision-record.md), CRR-001 Fail, CR-001 High Requirement Gap. CRR-002 Fail, Local Fix CR-002/003, c4639074bf. CR-001 is fixed in source but still needs review pass and real validation. The fix is part two, not a change to Switch. P-1: [API-09](evidence/API-09-isolation.txt), ca72345964, gated Grok/XAI settings rejected before setup; P-2: API-08 below; P-3: no SDK output in the commit.

## Current Implementation Summary

Rework [IR-004](implementation-revision-record.md), SR-006–012, ARCH-REV-001–003, CRR-001/002, current findings CR-002/003. The launcher now reports an unexpected stop at any point in activation, distinct from a start AutoByteus cancels. No part-two API-REV or DR yet. Grok readiness now comes from the actual MCP list request. Every open reapplies the agent's instructions, approval policy, model and applicable effort. The runtime can report tokens without claiming a count of calls, and asks for limits by the method the CLI understands. The release checker requires both Grok lines as well as installed-version live results.

## Routing Classification

**Medium / High, confirmed → Code Review (delta after full review)**, also explicitly requested by the user. [Design classification](design-spec.md#task-size-and-architectural-risk): within the existing ACP, MCP and usage owners, but on every Grok start, a shared DeepSeek path, and the token accounting path. No escalation trigger: no vendor-version branch in a run, new storage or bypass of tool readiness. Direct-route self-review N/A. No pass claimed for CR-001.

## Reviewed Behavior Implementation Trace

| UC | Implementation path | Evidence and limits |
| --- | --- | --- |
| 013, 014, 017, 021 | DS-001/002. Run factory → AcpSessionLauncher takes the scoped next read before spawn. MCP host/dispatcher signals only a valid tools/list, even empty; session service maps run to session and the ledger forgets both kinds of closed sessions. After options, wait at most 15 s, interrupted by close or exit. | IMP-28/29/34/45. Real timeout, process cleanup, teams and relay still to validate. |
| 015, 016, 022 | Launcher sends sessionMeta on new/load/resume. Grok selects model first, then offered effort or the selected model's default from the open answer. No effort on models without one. A refused model fails the start. | IMP-28/29/34/42. Cross-version restore still needs real CLIs. |
| 023 | DeepSeek Harness reads the same configOptions from the open answer. No meta and no list wait. | IMP-29/34. |
| 018 | Tool projection, approval, stop, skills and compaction behavior preserved; provider-started prompt completes after the usage effect. | IMP-28/29; real vendor paths outstanding. |
| 019 | DS-003. AcpAgentSession tracks positive call reports across turns of that session. Grok profile ignores empty calls and emits a positive turn total only without call usage, before completion. New session starts fresh. Record projection updates model/runtime and clears stale prompt/context, unlike a Claude remainder. Meter, analytics, cost breakdown and team store distinguish zero calls from no usage. | IMP-28/32/33/34/39/41. |
| 020 | DS-004. Strategy tries billing then account/usage on method-not-found only, same process and deadline. Settings and routing share it. No data or unknown answers are not numbers. | IMP-28/34. No signed-in plan example yet. |
| 024 | Paired real-CLI suite started by API/E2E. Release smoke runs that suite once, checks an exact case per version, rejects missing/duplicate/failed/skipped results and ambiguous versions, labels installed Grok too. | API-08/09, IMP-30/40/42; not a release smoke run. |

Within approved scope: Yes. Existing Switch and channel discovery unchanged.

## Key Files Or Areas

IR-004: 0eae05e15d adds the factory regression and release control. 1225b13b79 keeps the terminal error AcpAgentSession already creates for the list wait. AcpSessionLauncher.open uses it across initialize, new/load/resume, config and the wait without reading SDK strings. On intentional close, it checks the caller’s cancellation instead. Lost session and sign-in errors still go through their own classification. CR-003: clarified projection rules and removed obsolete readiness commentary in the GitHub skills harness. No new import edges, storage or UI changes.

IR-003:

- c09a8543ca: server agent-tools/mcp, agent-execution/backends, runtime-management and token-usage; four web readers, focused unit cases, scripted CLI/replay and affected setup/selector updates.
- 17d8ebd2cf: scripts/release_smoke.py and tests. aa9e2d7a34: web cases. 8bacc439cc: four server module docs and DeepSeek test shape. db50f5724d: locale-independent report-label check. eff7501cd0: retry/Claude controls. 364de51129: installed-version test and typed web fixture. 9613ab06ae: shrink only the server test baseline.

## Important Assumptions

A successful list is evidence of delivery, not proof the first request offers tools. Check the real request. A session reports calls with numbers or it reports only a turn total. Compare a tool turn against Grok's total at the first approved signed-in 2.x run; send any disagreement back to design, not an arithmetic workaround.

## Known Risks

- DEC-013 open. No signed-in checks without approval. Without a recorded planUsage shape, return “could not be read” rather than guessing (U-3). Verify instructions marker and turn total before beta (U-6/U-4).
- [FU-001–005](follow-ups.md): server-image install channel, signed-in switch proof, 2.x manual compact label, price tier on a long total, and official SDK viability remain separate. Existing sessions with a now-unavailable model will surface Grok's refusal, not silently change model.

## Task Design Health Assessment Implementation Check

Bug Fix / Wrong Owner / No Refactor Needed beyond the reviewed replacement. Matched: yes. The local tool server knows whether it served the list; Grok session options alone select model and effort. The ACP session no longer maintains a status cache. No design challenge.

## Legacy / Compatibility Removal Check

No fallback shim or legacy behavior retained. Removed old status effect/type/map/waiters, status interpreter, unavailable error, synthetic readiness flag, launch model/effort arguments and request fields. Updated help checks, minimum (1.0.48), fakes and documentation. Recording history preserved. Both limit methods are current vendor contracts. Removed old usage builder module in favor of one Grok usage module. Source and test search finds no old owners outside historical fixture explanations/recordings. No unrelated dead code found. Focused structures, no design deviation.

Rechecked DESIGN.md and size pressure. All changed implementation files below 500 physical lines: largest store 497, meter panel 488, ACP session 484. The larger domain, launch, factory, scoped authority and smoke files keep their own decisions. Read tracking is a separate 26-line owner; effort metadata is shared, not copied.

**IMP-36 disposition:** zero new reciprocal folder pairs. Existing large file group 410 → 409, reported for changed membership/edges. Accept launcher → MCP session-authority type (same direction as factory) and Grok session profile → launch profile value (one effort rule; AR-008, same direction as factory), per ARCH-REV-003. The other two edges are the rename of grok-build-call-usage → grok-build-usage: profile → builder value and builder → ACP context type already existed. No new reverse dependency.

## Persisted Data Transition Check

[No Transition Needed](design-spec.md#persisted-data--state-transition-decision), directly usable, no migration. grok_acp_turn is a new open-text ingestion_kind with existing per_turn and gross_includes_cache semantics. Old rows untouched. IMP-28/34 cover mixed folds and Claude control; no storage or session-file rewriting.

## Environment Or Dependency Notes

Darwin arm64, Node 22.23.1, pnpm 10.28.x. Dependencies installed in this worktree; Prisma 5.22 and shared builds prepared locally. No dependency or lock change. Regenerate untracked SDK dist when needed with `pnpm -C autobyteus-server-ts prepare:shared`; builds only, never stage. Run the server integration preparation per package instructions before that suite.

Test commands use a temporary clean wrapper: `env -i PATH=… HOME=<new real path> TMPDIR=<temp> COREPACK_HOME=<pnpm cache> …`; temporary homes discarded. Synthetic inputs only. No live Grok, accounts, provider, running app, founder data, signed-in operation or release used here. The paired real suite must run separately with only PATH, temporary HOME/TMPDIR and RUN_GROK_VERSIONS_E2E=1.

## Test Impact Plan

IR-003, prepared before production changes at e686876e43. SR-010/011, ARCH-REV-003. TEST-CATALOG.md → pnpm --silent test-catalog:files for all 65 groups. Searched the 3,660 listed paths including gated tests, plus non-test helpers, fixtures, wrappers and docs. 186 distinct catalog paths from rg -l on:

Acp(Session|Agent|Mcp|Run)|newSessionMeta|mcpReadiness|mcp_status|server_status|FAKE_ACP_REPORT_MCP_READY|ACP_MCP_SERVER_|waitForMcp|grok-build-(mcp-readiness|call-usage|session-profile|capability|launch-profile)|grokBuild|GrokBuild|--reasoning-effort|1\.0\.41|runAcpExtensionRequest|GrokUsageLimits|_x.ai/billing|AgentTools?Mcp(RunSession|SessionService|Host|MethodDispatcher)|fake-(acp-agent|grok)|release_smoke|tokenUsageMeterStore|TokenUsageMeterPanel|TokenUsageCostBreakdown|TokenUsageAnalyticsView|applyTokenUsageContribution|grok_acp|usageReportCount|usageReportsCount|agent-run-token-usage|agent-runtimes-fake-cli|grok.*--model

Plus createAgentToolMcpSessionAuthorityFactory, describeForRun, agent-tool-mcp-run-sessions-stub, FAKE_GROK_VERSION, grokAcpFixturePath, --model and grok-build-usage. Also traced changed fields/constructor inputs and their callers in the full tree.

| Picked groups | Why / cross-cuts |
| --- | --- |
| grok-runtime, acp-runtime, deepseek-runtime, runtime-management, app-config | Startup, version, settings, limits, model, tools; 1,3,7,8,10 |
| autobyteus-runtime, claude-runtime, codex-runtime, antigravity-runtime, app-runtime | Shared ports, helpers, prompts and runtime readiness; 1,7,8,10 |
| agent-tools, mcp-and-tool-lists, agent-runs, teams, orgs, collaboration, run-history, restart-resume, runtime-switch, remote-collaboration | MCP session/host inputs and Grok restoration, delegation and scripted callers; 1,3,4,7 |
| token-usage, streaming, conversation-view, settings, phone, background-tasks, compaction | Turn end, usage record, reads and rendered pages; 3,4 |
| projects, skills, agent-packages, app-pages, run-settings, llm-providers, node-access, updates | Routing, relayed launches, version gates and shared fixtures; 3,7 |
| memory, composer, migrations, server-lifecycle | Search hits (other models, historical data or helper users), verify preserved behavior |
| build-release, others | Smoke, catalog and boundary checks |

Unselected:
- No files, workspace, terminal, machine or access changes: context-files, user-files, file-explorer, workspaces, terminal, computers, remote-access.
- No definitions, sync, journal or provider library change: agent-definitions, memory-sync, work-journal, ts-llm, ts-tools, ts-agent, ts-memory, ts-other.
- No catalog, SDK, platform shell, extension, gateway or stream schema change: app-catalog, app-sdks, ios-app, android-app, desktop-shell, web-shell, extensions, message-gateway, stream-contracts.

| Tests/owners | Decision | AC and reason |
| --- | --- | --- |
| Grok and ACP profiles, session, factory, self-started turns, tool reopen and skill-link cases | Replace | 017–022,027,031: observe tool-list read and session options instead of status notifications or launch args |
| MCP constructors in unit, integration and Codex empty-list tests, shared run-session stub | Needs Update | 017,021,027: pass read tracker/port, including app hosts |
| Scoped read, invalid list, teardown/reopen, DeepSeek and config selection | Add | 017–021,027,031: early, late, absent, scope/close, defaults and precedence |
| Grok launch profile, capability, limit strategy, parsers | Needs Update + Add | 025,027,031: minimum 1.0.48, reduced flags, method choice, unsupported answers |
| Grok fixture, release fake, agent runtime fake CLI and flag users in skills, switch, credential proxy, projects, probes and replays | Needs Update | 017–023,026–029: send tools/list, set options, form with turn totals; keep actual recordings |
| Model routing delegation and delegated launch defaults including shell wrapper | Replace | 027,031: identify sessions and model by protocol rather than argv; AGY unchanged |
| Grok usage, session, token-usage-model-call-fold, run fold, meter store/panel, cost breakdown and analytics | Add / Needs Update | 024: session guard, zero and total, Claude negative control, latest reading, zero-count displays |
| release_smoke and tests | Add / Needs Update | 030: real-version rows required in addition to signed-in rows |
| API/E2E-owned real-version suite, stand-in and testing rule | Add | 017–024,026,028,029,031: pre-fix comparison first; then both versions and cross-version restore |
| Obsolete message readiness and synthetic flag assertions | Stale / Remove | 021,027: not a signal |
| Remaining picked cases and hits | Still Valid | Tool contents, other runtimes and their --model, status transport, pricing, call throughput, stored migrations, navigation and application setup unchanged. Rerun architecture source readers on rename. |

### AC-028 — baseline before any production change (P-2)

[API-08](evidence/API-08-base.txt), fixture/evidence commit 5905e6adb4; I verified the receipt and no source diff from d82f742a4e. API/E2E ran the first case under env -i with a local model. Grok 1.0.116 carried instructions once, called list_available_agents and answered; 2.0.25 failed in createAgentRun with ACP_MCP_SERVER_NOT_READY. Expected red: 1 pass, 1 fail, 71.16 s. This reproduces CRR-001 / CR-001. No independent code review pass yet.

### Updates and selections

- IMP-31 identified two additional inline launch objects in deepseek-harness-runtime.test.ts: Needs Update (AC-027), corrected and exercised IMP-34/37. Add Claude control in claude-sdk-call-usage-fold, retry in acp-tool-list-reopen, live override version check in test_release_smoke. Preserve the cost-component locale stub, test presence/absence independent of capitalization; type the team status fixture against its stream contract.
- Selected implementation checks: IMP-28–42. Scoped setup edits in existing integration/E2E files do not stand in for API/E2E validation. Recheck release/catalog rules on downstream suite expansion.

### IR-004 — Test Impact Plan for CRR-002

Planned on c4639074bf before changes. Local Fix, CR-002/003. Retain the IR-003 catalog pick and narrow reruns to changed behavior. Searched backend and test trees for ACP connection closed, ACP_SESSION_FAILED, ACP_TRANSPORT_CLOSED, ACP_AGENT_PROCESS_EXITED, stopped unexpectedly, stopped during activation and fixtureReportsMcp. No changes to the status protocol or views.

- acp-runtime, grok-runtime, agent-runs (UC-017, AC-021): Add real scripted process exits with requests pending in acp-agent-run-backend-factory, plus a deliberate release control. Remove a stale fixtureReportsMcp option at the same factory. Existing readiness, auth, refusal, lost session, close and timeout cases Still Valid.
- deepseek-runtime, restart-resume, skills, runtime-management (AC-019/027): shared startup/reopen, DeepSeek and neutrality cases Still Valid. No change to a running agent's error event or unrelated restart notice/model routing matches.
- token-usage and skills: CR-003 only comments, no behavior changed, reuse IMP-28/29/34. Real paired and broader cases remain with API/E2E.

## Checks Run

2026-12-20, Darwin arm64. [Receipts](evidence/grok-2-agent-runs/) include exact command, file list, UTC time, version and HEAD. Server = autobyteus-server-ts, web = autobyteus-web. Vitest used one worker; web test:nuxt with --run. Raw local runner logs in /tmp/imp882-g2/IMP-*; the summarized evidence below is durable. No merge of the base this round (origin/personal d82f742a4e).

| ID / receipt | Commit | Command or steps and affected code | AC | Result / look for |
| --- | --- | --- | --- | --- |
| [IMP-28](evidence/grok-2-agent-runs/IMP-28-server.txt) | c09a8543ca | Server vitest run, launch/session, provider turns, reopen, MCP authority, fold, Grok profile and limits | 017–022,024–025,031 | Pass 77/8 files; reopen superseded by IMP-34 |
| [IMP-29](evidence/grok-2-agent-runs/IMP-29-adjacent.txt) | c09a8543ca | Server vitest run, process/MCP, skill links, missing session, compaction, discovery, capability and DeepSeek | 019,021–023,027,031 | Pass 128/14 |
| [IMP-30](evidence/grok-2-agent-runs/IMP-30-smoke.txt) | 17d8ebd2cf | python3 -B scripts/tests/test_release_smoke.py | 030 | Pass 26; expanded IMP-40 |
| [IMP-31](evidence/grok-2-agent-runs/IMP-31-server-type-red.txt) | 17d8ebd2cf | Server pnpm typecheck | 027 | Fail: two DeepSeek TS2353 despite two fewer ACP errors. Fixed in 8bacc439cc |
| [IMP-32](evidence/grok-2-agent-runs/IMP-32-web-red.txt) | 8bacc439cc | Web test:nuxt, MeterPanel, store, analytics, cost | 024 | Fail: 55 pass, cost expected “2 usage reports”; stub says “Usage reports”. Corrected assertion in db50f5724d |
| [IMP-33](evidence/grok-2-agent-runs/IMP-33-cost.txt) | db50f5724d | Web test:nuxt, CostBreakdown | 024 | Pass 4/4; no product change |
| [IMP-34](evidence/grok-2-agent-runs/IMP-34-reopen.txt) | eff7501cd0 | Server vitest run, retry, Claude metadata, DeepSeek runtime, limit parsers, ACP neutrality | 019,021,024–025,027 | Pass 41/5 |
| [IMP-35](evidence/grok-2-agent-runs/IMP-35-repo.txt) | eff7501cd0 | pnpm check:test-catalog; Python licensing and artifact hygiene | 029 | Pass 3,661 test files / 65 groups, exit 0 each |
| [IMP-36](evidence/grok-2-agent-runs/IMP-36-cycles.txt) | eff7501cd0 | pnpm check:module-cycles --ticket | architecture | Pass, 0 new pairs, 1 group disposition above; no later source edges |
| [IMP-37](evidence/grok-2-agent-runs/IMP-37-server-types.txt) | 364de51129 | Server pnpm typecheck:update-baseline | 027 | Pass, production 0; baseline 848 → 846 test errors / 274 files. Removed only acp-agent-session.test.ts |
| [IMP-38](evidence/grok-2-agent-runs/IMP-38-web-types.txt) | 9613ab06ae | Web pnpm typecheck incl Nuxt/Electron/build/cross-package | 024,027 | Pass, production 0; test baseline unchanged 85/35 |
| [IMP-39](evidence/grok-2-agent-runs/IMP-39-preview.txt) | eff7501cd0 | Isolated Vite/Vue render + Playwright Chrome, see below | 024 | Pass four surfaces/widths, no page errors |
| [IMP-40](evidence/grok-2-agent-runs/IMP-40-smoke-final.txt) | 364de51129 | Python smoke checker unit suite including actual fake CLI executable and missing executable | 030 | Pass 27/27 |
| [IMP-41](evidence/grok-2-agent-runs/IMP-41-store.txt) | 364de51129 | Web test:nuxt, typed team store case | 024 | Pass 23/23 |
| [IMP-42](evidence/grok-2-agent-runs/IMP-42-fake-sessions.txt) | 364de51129 | Local Python harness, two scripted CLIs and a loopback HTTP empty list | 027,029,031 | Pass, new/load/resume each read tools/list and accept model/effort; replay log recorded model x3 |

Production/test diff whitespace check clean. IR-003 unique unit selections: 240 server (77 + 128 + 41 − 6 superseded), 56 web, 27 smoke checker. Not a real-runtime, release or integrated validation claim.

### IR-004 checks — CR-002/003

Same clean test setup, server Vitest single worker. No base merge. Exact arguments and environment in the receipts.

| ID / receipt | Commit | Command or steps and affected code | AC | Result / look for |
| --- | --- | --- | --- | --- |
| [IMP-43](evidence/grok-2-agent-runs/IMP-43-shared.txt) | c4639074bf | Server pnpm prepare:shared | setup | Pass; three shared projects built |
| [IMP-44](evidence/grok-2-agent-runs/IMP-44-activation-red.txt) | 0eae05e15d | Server vitest run, factory regression only, before fix | 021 | Fail expected: all 4 received “ACP connection closed” |
| [IMP-45](evidence/grok-2-agent-runs/IMP-45-activation.txt) | 1225b13b79 | Server vitest run, factory, session, reopen, missing-session, DeepSeek and ACP neutrality | 019,021,027,031 | Pass 69/6 files. Factory 21 incl. initialize, new, option exit and deliberate release. Existing timeout/exit controls, refusal, auth, restore and reopen green. |
| [IMP-46](evidence/grok-2-agent-runs/IMP-46-server-types.txt) | 1225b13b79 | Server pnpm typecheck:update-baseline | 021,027 | Pass; production 0, test errors 846 → 845. Only the factory baseline fell 7 → 6 after obsolete option removal; committed 9188a65dad |
| [IMP-47](evidence/grok-2-agent-runs/IMP-47-catalog.txt) | 1225b13b79 | pnpm check:test-catalog | 029 | Pass 3,661 files / 65 groups |

Read the two corrected comments against the implementation. No fixtureReportsMcp references remain. IR-004 supersedes overlapping test results in IMP-28/29/34 and the prior server type gate. No other change to the checked paths; reuse prior unrelated results. No browser, real Grok, API/E2E or release checks this round.

## Frontend Rendered-Result Check

IR-004: no frontend changes. Shared server activation error only; IMP-39 remains applicable.

IMP-39, AC-024. Rendered the actual Vue components, adjacent cards, controls and localized English copy in an isolated headless Chrome page with component Tailwind CSS and synthetic store data. Blocked external requests. Inspected totals, spacing, label omission, table alignment and controls directly. No new UI elements or copy.

- [Token Meter 375](evidence/grok-2-agent-runs/IMP-39-Meter375.png) and [580](evidence/grok-2-agent-runs/IMP-39-Meter580.png): cards stack and then pair. 1,153 tokens, Grok Build and model visible; neither a report count nor a last-prompt reading invented. Enter expanded calculation details; click collapsed them.
- [Settings cost 960](evidence/grok-2-agent-runs/IMP-39-Cost960.png): input/output tables and estimate, no zero-count label. [Analytics 1080 tokens](evidence/grok-2-agent-runs/IMP-39-Tokens1080.png) → [Cost](evidence/grok-2-agent-runs/IMP-39-Analytics1080.png): clicking Cost changed the selected radio and chart units; neither view fell into the empty state.
- Width matched viewport in each case. No in-scope visual defect found. Synthetic pricing, dates and trend bucket are illustrative, not Grok measurements. Full app hydration, real stream, other locales and live teams not verified here.

## Downstream Coverage Hints And Executable Validation Still Required

1. **Code Reviewer first.** Recheck CR-002/003 from c4639074bf. CRR-002 accepted IMP-36 and P-1/2/3. Do not close CR-001 without the real-version results.
2. **API/E2E after review** owns the rest of the real-version suite and stand-in, TESTING.md and catalog guidance (AC-029). Run both latest lines together under env -i in throwaway homes as gated above. No real credentials, founder installs, private sessions or paid calls. Preserve the exact case titles and GROK_VERSION_ROW interface. No skipped line or download failure can pass.
3. Before merge: prove AC-017–024,026,031, including first request and tool use, team, new/restore/changed tools, 1.x → 2.x history with instructions once, explicit/default model-effort transitions, refusal, missing conversation, timeout/early exit and no 2.x service left behind, background/tool/permission/stop/skill/compact flows, real token reconciliation, zero and mixed reads and relay. Recheck AC-027 Grok and DeepSeek plus affected host/session integrations, scripted selectors, other runtimes and user journeys. AC-028 red is already captured. Reuse unchanged checks.
4. AC-025: plan data requires an approved signed-in reading. Keep U-3/U-4/U-6 and DEC-013 visible; do not infer a parser or substitute a provider. Compare the first authorized 2.x signed-in tool turn with its marker and total.

## Delivery After Merge

**Hold every release from personal** pending checks and merge of this part (SR-012). Delivery owns RELEASE.md and AC-030: both real lines and installed signed-in rows with versions, no missing or failed row before tag. Include first signed-in checks if not already done. Then REQ-008, AC-015/016: one new beta for both parts and verification of the published beta. No stable release or deployment. Nothing merged, released or published by implementation.
