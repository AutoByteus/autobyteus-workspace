# Implementation Handoff — autobyteus-882, Grok agent runs

Part two. The Switch implementation (IR-001/002) is merged. Historical handoff and evidence: d82f742a4e, tickets/done/grok-update-channels-882. Do not treat those results as proof that either vendor version can run an agent.

## Upstream Artifact Package

- [Solution handoff](handoff.md), [approved requirements](requirements-doc.md) SR-017, [investigation](investigation-notes.md), [design](design-spec.md) SR-017, [solution history](solution-revision-record.md) including SR-012 (hold on every release from personal), SR-014 replacing SR-013’s evidence decision and SR-015–017 provider turns, [follow-ups](follow-ups.md). No separate UI spec; AC-024 and the design's reader table govern the views.
- [Architecture report](design-review-report.md) and [rounds](architecture-review-revision-record.md): ARCH-REV-003 Pass and ARCH-REV-004 Pass on the SR-014 plan delta. [Sanitized shape](evidence/grok-2-agent-runs/usage-limits-signed-in-2x.txt), no account values in the fixture. [Code review](code-review-report.md) and [rounds](code-review-revision-record.md): CRR-003 Pass for IR-003/004 (a7fd98742f), CR-002/003 resolved. CR-001 still needs full real-version evidence. [API-REV-002](api-e2e-revision-record.md) Fail, CRR-004 Fail (dfc596938f) on APIF-001 / CR-004, Design Impact for background turns. [CRR-005](code-review-revision-record.md) Pass on IR-005 plan limits only (1613dadd14); CR-005 Low monthly titles to fix alongside this change.
- ARCH-REV-005/006 found AR-009/010 (names, goals, held messages). ARCH-REV-007 Pass at 7e24ce3b11: build SR-017 including AR-011 Low cleanup. [1.x](evidence/grok-2-agent-runs/self-started-turns-1x.txt), [2.x](evidence/grok-2-agent-runs/self-started-turns-2x.txt), [join prototype](probes/grok-2-agent-runs/join-own-turn-prototype.patch) and [review stress case](evidence/grok-2-agent-runs/review-join-stress.txt) inform the fix; not final source validation.

## Current Implementation Summary

Rework [IR-006](implementation-revision-record.md), SR-017, ARCH-REV-007. APIF-001 / CR-004: Grok's different names for one prompt now match. A message joins a Grok-started turn without waiting for the next goal turn, with its own response and usage. Stop covers joined messages. Implementation complete; **review and real-version confirmation pending**. No part-two DR.

Earlier work: Complete Grok account plan answers yield runtime-wide weekly or monthly limits; partial answers never invent a percentage. The launcher now reports an unexpected stop at any point in activation, distinct from a start AutoByteus cancels. Grok readiness now comes from the actual MCP list request. Every open reapplies the agent's instructions, approval policy, model and applicable effort. The runtime can report tokens without claiming a count of calls, and asks for limits by the method the CLI understands. The release checker requires both Grok lines as well as installed-version live results.

## Routing Classification

**Medium / High, confirmed → Code Review (SR-017 delta)**, also explicitly requested by the user. [Design classification](design-spec.md#task-size-and-architectural-risk): within the existing ACP, MCP and usage owners, but on every Grok start, a shared DeepSeek path, and the token accounting path. No escalation trigger: no vendor-version branch in a run, new storage or bypass of tool readiness. IR-006 changes shared in-memory ACP signals and turn timing but needs no new public API or runtime dependency. It fits the existing admission and memory paths. High remains appropriate for the shared turn lifecycle. Direct-route self-review N/A. No pass claimed for CR-001.

## Reviewed Behavior Implementation Trace

| UC | Implementation path | Evidence and limits |
| --- | --- | --- |
| 013, 014, 017, 021 | DS-001/002. Run factory → AcpSessionLauncher takes the scoped next read before spawn. MCP host/dispatcher signals only a valid tools/list, even empty; session service maps run to session and the ledger forgets both kinds of closed sessions. After options, wait at most 15 s, interrupted by close or exit. | IMP-28/29/34/45. See API-REV-002 for partial real evidence; full validation remains downstream. |
| 015, 016, 022 | Launcher sends sessionMeta on new/load/resume. Grok selects model first, then offered effort or the selected model's default from the open answer. No effort on models without one. A refused model fails the start. | IMP-28/29/34/42. Cross-version restore still needs real CLIs. |
| 023 | DeepSeek Harness reads the same configOptions from the open answer. No meta and no list wait. | IMP-29/34. |
| 018 | DS-005. Grok profile → queue signal, optional session-update hook, completion → ACP session → existing converter. Trailing UUID (otherwise whole name), bare UUID is client. One matching notice at most: reminder, objective, watched title or plain text. No history or user echo. Ends once even when start and end prefixes differ. | IMP-56–58; see API-REV-002 cases 12e/f for the original missing 2.x terminal. |
| 018 | DS-006. AgentRun claim → ACP backend live capability → joinTurn → session/prompt. Stale dispatch reclaims its FIFO place. AcpTurnPrompts assigns pending prompts and notes, waits for all answers and the end of any agent prompt in the turn. Failed messages prevail. Session repeats cancel only for new prompts in the stopped turn, not a hand-over. | IMP-57/57b/58; no AgentRun behavior change. Need real joins, Stop, continued goals and restart/resume. |
| 019 | DS-003. AcpAgentSession tracks positive call reports across turns of that session. Grok profile ignores empty calls and emits a positive turn total only without call usage, before completion. New session starts fresh. Record projection updates model/runtime and clears stale prompt/context, unlike a Claude remainder. Meter, analytics, cost breakdown and team store distinguish zero calls from no usage. | IMP-28/32/33/34/39/41; IMP-57/58 per-prompt usage in a shared turn. |
| 020 | DS-004. Only method-not-found advances from billing to account/usage on the existing connection. parseGrokAccountUsage validates the plan, formats the epoch-millisecond reset and rounds down remaining percentage. Only raw usedPercent ≥ 100 blocks the whole runtime, even with pay-as-you-go. Non-plan answers stay not reported; incomplete or unknown data throws the classified unreadable error. | IMP-48/49. Real scale check pending U-3. |
| 024 | Paired real-CLI suite started by API/E2E. Release smoke runs that suite once, checks an exact case per version, rejects missing/duplicate/failed/skipped results and ambiguous versions, labels installed Grok too. | API-08/09, IMP-30/40/42; not a release smoke run. |

Within approved scope: Yes. Existing Switch and channel discovery unchanged.

## Key Files Or Areas

IR-006: server only, 7e24ce3b11..a254021cdd.

- 48b8be8e45: agent-execution/backends/grok prompt signals and profile; ACP effects, session, new acp-turn-prompts.ts and backend. Unit, profile and admission tests, updated reopen refusal (AR-011) and four monthly titles in usage-limit-parsers.test.ts (CR-005). No change to plan logic.
- ca9b94df6b: only turn_completed ends a prompt; acp-grok-turn-replay.test.ts scripts the actual ACP connection and a fake process. d516e3fa5a adds a failing dispatch-window case. bb105d85a1 checks for a start refusal again after the last await; also corrects the two agent-execution/input comments (AR-011).
- a254021cdd: docs/modules/{agent_execution,grok_build_runtime,skill_update_notices}.md, fixture provenance. No E2E file or probe changed.

IR-005: b45ba86821 adds synthetic grok-plan-usage.json, provenance and parser/ACP cases. 4dcbd1db93 changes only the account parser in grok-usage-limits.ts and the Grok row in docs/modules/agent_runtimes.md. No change to 1.x billing, session behavior, plan spending, Settings components or model blocking policy. No data transition, new edge, dead parser branch or file-size pressure.

IR-004: 0eae05e15d adds the factory regression and release control. 1225b13b79 keeps the terminal error AcpAgentSession already creates for the list wait. AcpSessionLauncher.open uses it across initialize, new/load/resume, config and the wait without reading SDK strings. On intentional close, it checks the caller’s cancellation instead. Lost session and sign-in errors still go through their own classification. CR-003: clarified projection rules and removed obsolete readiness commentary in the GitHub skills harness. No new import edges, storage or UI changes.

IR-003:

- c09a8543ca: server agent-tools/mcp, agent-execution/backends, runtime-management and token-usage; four web readers, focused unit cases, scripted CLI/replay and affected setup/selector updates.
- 17d8ebd2cf: scripts/release_smoke.py and tests. aa9e2d7a34: web cases. 8bacc439cc: four server module docs and DeepSeek test shape. db50f5724d: locale-independent report-label check. eff7501cd0: retry/Claude controls. 364de51129: installed-version test and typed web fixture. 9613ab06ae: shrink only the server test baseline.

## Important Assumptions

A successful list is evidence of delivery, not proof the first request offers tools. Check the real request. A session reports calls with numbers or it reports only a turn total. Compare a tool turn against Grok's total at the first approved signed-in 2.x run; send any disagreement back to design, not an arithmetic workaround.

## Known Risks

- The CLI currently runs client messages in FIFO order ahead of its next own prompt. A future different pair of names with no shared trailing UUID would not match. Test both lines, including a terminal for every turn. Provider output for a handed-over prompt before the previous response has not been observed. New tools and their notice wait for the next input turn, not a join.

- U-3: the field shape is known; the scale is not proven. DEC-013/016 authorize API/E2E’s one pre-merge signed-in tool turn on plan quota only, plus limits reads. U-4/U-6 and the percentage check remain downstream. No user account accessed by implementation.
- [FU-001–005](follow-ups.md): server-image install channel, signed-in switch proof, 2.x manual compact label, price tier on a long total, and official SDK viability remain separate. Existing sessions with a now-unavailable model will surface Grok's refusal, not silently change model.

## Task Design Health Assessment Implementation Check

Bug Fix / Wrong Owner / No Refactor Needed beyond the reviewed replacement. Matched: yes. The local tool server knows whether it served the list; Grok session options alone select model and effort. The ACP session no longer maintains a status cache. Grok owns wire names and text. AcpTurnPrompts owns turn membership and readiness to end, not IO, IDs or cancellation. No design challenge.

## Legacy / Compatibility Removal Check

No fallback shim or legacy behavior retained. Removed old status effect/type/map/waiters, status interpreter, unavailable error, synthetic readiness flag, launch model/effort arguments and request fields. Updated help checks, minimum (1.0.48), fakes and documentation. Recording history preserved. Both limit methods are current vendor contracts. Removed old usage builder module in favor of one Grok usage module. Source and test search finds no old owners outside historical fixture explanations/recordings. No unrelated dead code found. Focused structures, no design deviation.

Removed ActivePrompt, PendingProviderPrompt, finishTurn and the unconditional ACP append refusal. No prefix allow-list, duplicate rule per origin or second queue in AgentRun. A refusal removes that request from messages waiting to run. A pending prompt and note transfer to this turn when another message joins before the outstanding answer.

Rechecked DESIGN.md and size pressure. Changed implementation files below 500 non-empty lines. ACP session 484 → 478 physical lines (213 cumulative changed lines vs d82f742a4e), separate prompt owner 77. Admission state, comments only, drops to 486 non-empty lines. Earlier store 497, meter panel 488. The larger domain, launch, factory, scoped authority and smoke files keep their own decisions. Read tracking is a separate 26-line owner; effort metadata is shared, not copied.

**IMP-36 disposition:** zero new reciprocal folder pairs. Existing large file group 410 → 409, reported for changed membership/edges. Accept launcher → MCP session-authority type (same direction as factory) and Grok session profile → launch profile value (one effort rule; AR-008, same direction as factory), per ARCH-REV-003. The other two edges are the rename of grok-build-call-usage → grok-build-usage: profile → builder value and builder → ACP context type already existed. No new reverse dependency.

**IMP-62 disposition:** ticket check, zero new reciprocal folder pairs. Existing server file group 410 → 410. Four edges as in IMP-36. Two new internal edges accepted: AcpAgentSession → AcpTurnPrompts (value, extracted turn membership in the same folder); AcpTurnPrompts → ACP profile (type-only AcpPromptNotice, no reference back to the session, no runtime cycle). No new cross-folder runtime dependency.

## Persisted Data Transition Check

IR-006: prompt identity, notices, counts, active and pending state are per session/turn. Existing notice and usage event shapes and readers only. No schema, history rewrite, migration or dual read.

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

[API-08](evidence/API-08-base.txt), fixture/evidence commit 5905e6adb4; I verified the receipt and no source diff from d82f742a4e. API/E2E ran the first case under env -i with a local model. Grok 1.0.116 carried instructions once, called list_available_agents and answered; 2.0.25 failed in createAgentRun with ACP_MCP_SERVER_NOT_READY. Expected red: 1 pass, 1 fail, 71.16 s. This reproduces CRR-001 / CR-001. At that point there was no independent code review pass.

### Updates and selections

- IMP-31 identified two additional inline launch objects in deepseek-harness-runtime.test.ts: Needs Update (AC-027), corrected and exercised IMP-34/37. Add Claude control in claude-sdk-call-usage-fold, retry in acp-tool-list-reopen, live override version check in test_release_smoke. Preserve the cost-component locale stub, test presence/absence independent of capitalization; type the team status fixture against its stream contract.
- Selected implementation checks: IMP-28–42. Scoped setup edits in existing integration/E2E files do not stand in for API/E2E validation. Recheck release/catalog rules on downstream suite expansion.

### IR-004 — Test Impact Plan for CRR-002

Planned on c4639074bf before changes. Local Fix, CR-002/003. Retain the IR-003 catalog pick and narrow reruns to changed behavior. Searched backend and test trees for ACP connection closed, ACP_SESSION_FAILED, ACP_TRANSPORT_CLOSED, ACP_AGENT_PROCESS_EXITED, stopped unexpectedly, stopped during activation and fixtureReportsMcp. No changes to the status protocol or views.

- acp-runtime, grok-runtime, agent-runs (UC-017, AC-021): Add real scripted process exits with requests pending in acp-agent-run-backend-factory, plus a deliberate release control. Remove a stale fixtureReportsMcp option at the same factory. Existing readiness, auth, refusal, lost session, close and timeout cases Still Valid.
- deepseek-runtime, restart-resume, skills, runtime-management (AC-019/027): shared startup/reopen, DeepSeek and neutrality cases Still Valid. No change to a running agent's error event or unrelated restart notice/model routing matches.
- token-usage and skills: CR-003 only comments, no behavior changed, reuse IMP-28/29/34. Real paired and broader cases remain with API/E2E.

### IR-005 — Test Impact Plan for SR-014

Planned on d18d07e4b7 before edits. Keep the cumulative catalog selection above. This delta changes only UC-020 / REQ-014 / AC-025: runtime-management and grok-runtime (parser, strategy and existing available-runtimes consumer), settings and routing read the same normalized fields. Cross-cut 10 (runtime availability): other runtime groups and app-config Still Valid, since no interface, routing policy, CLI version, start or registration is changed.

Searched tests and fake CLIs for parseGrokAccountUsage, parseGrokUsageLimits, _x.ai/account/usage, planUsage, grok-billing.json and grok-usage-limits. No moved/removed owner. Decisions:
- usage-limit-parsers.test.ts: Add weekly/monthly, raw exhaustion vs rounded display, pay-as-you-go, omissions, malformed and partial answers, privacy and reset units. Invent a plan fixture from the sanitized field shapes.
- grok-usage-limits-acp.test.ts: Needs Update to exercise the valid plan on the same connection in addition to the non-plan case; keep missing plan fields unreadable.
- available-agent-runtimes-service.test.ts and agent-runtimes-fake-cli.mjs: Still Valid; unknown and incomplete answers, 1.x billing and model blocking rules are unchanged. Rerun the service unit cases.
- Unaffected consumers and broader real checks stay downstream. No live call, APIF-001 work or change to the reviewer's probe.

### IR-006 — Test Impact Plan for SR-017

Before production edits at 7e24ce3b11. Keep IR-003's catalog groups. Delta: grok-runtime, acp-runtime, agent-runs, compaction, agent-tools, skills, runtime-management, restart-resume, runtime-switch, streaming, conversation-view, collaboration, teams, token-usage (new message timing and prompt signals, cross-cuts 1/3/4/7); DeepSeek and other runtime groups, app-config as controls for shared ACP/input types and capabilities. No schema, web, deployment or installation changes.

- Searched tests for ActivePrompt, pendingProviderPrompt, activeTurnOrigin, prompt_running, interpretGrokQueueChanged, interpretGrokTurnCompleted, sender, held input, provider-started turns, activeTurnAppend and old refusal code. Replace old holds in acp-self-started-turn-input. Update acp-tool-list-reopen and grok-build-session-profile. Preserve session/provider, compaction, tool, memory, skills, AgentRun/ledger, replay/load, unrelated definitions and DeepSeek assertions.
- Add AcpTurnPrompts cases and 2.x recorded-shape session scripts for AC-022/024, including refusal while an agent prompt runs for both origins, answered vs unrun messages, pending promotion and late notices, repeat Stop and 1.x handover. Add identity/text cases. Correct CR-005 monthly titles with AC-025 rerun.
- Grok real versions, runtime replay and live provider-input assertions: Needs Update by API/E2E (no old wait or assumption of three turns). Full real 1.x/2.x confirmation, including stress and goals, downstream. No live CLI from implementation.

Also add a deterministic wake after reaching the backend but before instruction publication finishes (IMP-57b → IMP-58). No change to admission policy or to the earlier preface and FIFO cases.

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

### IR-005 checks — SR-014

Same Darwin arm64, Node 22.23.1 / pnpm 10.28.2, disposable env for tests and compilers. The focused run used only invented plan data, the existing CLI fake and recorded shapes. The checkout already held another investigation's probe and SDK builds, so the two typechecks used a detached checkout of the exact source commit to avoid interfering with them.

| ID / receipt | Commit | Command or steps and affected code | AC | Result / look for |
| --- | --- | --- | --- | --- |
| [IMP-48](evidence/grok-2-agent-runs/IMP-48-limits-red.txt) | b45ba86821 | Server vitest run, plan parser and fake ACP tests, before production edit | 025 | Expected fail: 7 failures, 19 pass. Complete plan still threw UsageLimitsUnreadableError. |
| [IMP-49](evidence/grok-2-agent-runs/IMP-49-limits.txt) | 4dcbd1db93 | Same plus available-agent-runtimes-service | 025 | Pass 51: 22 parser, 4 ACP, 25 service. Weekly 37.5 used → 62 remaining. Monthly 99.5 and 100 used both show 0 left; only the second is exhausted. Reset preserves 876 ms. |
| [IMP-50](evidence/grok-2-agent-runs/IMP-50-setup.txt) | 4dcbd1db93 | Detached checkout, frozen offline install without lifecycle scripts | setup | Exit 0. Unbuilt application devkit bin warnings only; not a packaging check. |
| [IMP-51](evidence/grok-2-agent-runs/IMP-51-server-types.txt) | 4dcbd1db93 | Server pnpm typecheck | 025 | Pass, production 0; existing test baseline 845/274 |
| [IMP-52](evidence/grok-2-agent-runs/IMP-52-web-types.txt) | 4dcbd1db93 | Web pnpm typecheck incl. cross-package consumers | 025 | Pass, production 0; existing test baseline 85/35 |
| [IMP-53](evidence/grok-2-agent-runs/IMP-53-repo.txt) | 4dcbd1db93 | pnpm check:test-catalog; Python licensing and artifact hygiene | 029 | Pass 3,662 test files / 65 groups, exit 0 each |
| [IMP-54](evidence/grok-2-agent-runs/IMP-54-cycles.txt) | 4dcbd1db93 | pnpm check:module-cycles --ticket | architecture | Pass. Ticket mode vs origin/personal 279813a777, base d82f742a4e. Zero new reciprocal pairs, same four edges already accepted under IMP-36, none from this delta |

No base merge here. Target personal has advanced since d82f742a4e. Check the integrated tree after refresh. No real Grok, account, live model, signed-in or E2E run by implementation. The limits change cannot resolve APIF-001; [API/E2E](api-e2e-execution-coverage-report.md) still owns that evidence after separate review and recovery.

### IR-006 checks — SR-017

Initial failure as recorded in [API-REV-002, APIF-001](api-e2e-execution-coverage-report.md) and CRR-004: after real 2.x command completion the second turn never ends. Reused the original failing evidence, not a second run of a live or E2E suite. Replay the two different names and the separate note over stdio in IMP-57/58. All test/compile commands below use the temporary clean wrapper above. No base merge.

| ID / receipt | Commit | Command or steps and affected code | AC | Result / look for |
| --- | --- | --- | --- | --- |
| [IMP-55](evidence/grok-2-agent-runs/IMP-55-setup.txt) | 7e24ce3b11 | Server prepare:source | setup | Pass, shared packages and Prisma client. SDK dist outputs not committed. |
| [IMP-56](evidence/grok-2-agent-runs/IMP-56-turns.txt) | 48b8be8e45 | Server Vitest: prompts, profile, session, FIFO, reopen, limits | 022,025 | Pass 90 in 8 files. Monthly titles show 0, 99.5, 100 and 101 percent used (CR-005). Other files superseded by IMP-58. |
| [IMP-57](evidence/grok-2-agent-runs/IMP-57-replays.txt) | ca9b94df6b | Session replays through ACP and signal parser | 022,024 | Pass 26 in 2 files. 11 scripts: notes, goal continuation, waiting/joining, Stop, interrupted hand-over, refused requests in either origin, distinct usage keys, ready and next input. Included in IMP-58. |
| [IMP-57b](evidence/grok-2-agent-runs/IMP-57b-start-race-red.txt) | d516e3fa5a | Wake during backend instruction publication before sending | 022 | Red: the refusal omitted undeliveredRetryAsStart. No prompt had reached Grok. |
| [IMP-58](evidence/grok-2-agent-runs/IMP-58-server.txt) | bb105d85a1 | Server Vitest: final ACP/Grok, approval, compaction, throughput, memory, DeepSeek, neutrality, factory, admission, row order and AgentRun controls | 017–019,021–024,027,031 | Pass 284 in 21 files, including all 4 FIFO races. IMP-57b now forwards once into the provider turn. The three gaps in the prototype are covered by acp-turn-prompts.test.ts, with refusal and pending-note promotion also replayed through ACP. |
| [IMP-59](evidence/grok-2-agent-runs/IMP-59-server-types.txt) | a254021cdd | Server typecheck | 022,027 | Pass. Production 0 errors; existing tests 845 in 274 files, baseline unchanged. |
| [IMP-60](evidence/grok-2-agent-runs/IMP-60-web-types.txt) | a254021cdd | Web typecheck | 022,027 | Pass. Production 0 errors, cross-package 0; existing tests 85 in 35 files, baseline unchanged. |
| [IMP-61](evidence/grok-2-agent-runs/IMP-61-repo.txt) | a254021cdd | Catalog, licensing, artifact hygiene | 029 | All pass. 3,664 test files, 65 groups. |
| [IMP-62](evidence/grok-2-agent-runs/IMP-62-cycles.txt) | a254021cdd | pnpm check:module-cycles --ticket | architecture | Pass, no new reciprocal pairs, disposition above. Base d82f742a4e, target origin/personal 279813a777, 12 commits ahead of base. |

306 unique passing cases (284 + 22 parser cases in IMP-56). No live CLI, account, app, integration, E2E, smoke, full suite, merge or release here. Reuse earlier checks not reached by this delta. Recheck overlapping paths on integration.

## Frontend Rendered-Result Check

IR-006: Not Applicable. Backend only, no frontend or display logic changed. Verified the content, order and turn IDs of existing notification and usage events in fake-agent replays. Real stream and history checks stay downstream.

IR-004 and IR-005: no frontend changes. Server activation error and normalized readings only; IMP-39 remains applicable for token accounting. The new plan data still needs the signed-in comparison, not a visual inference from rounded amounts.

IMP-39, AC-024. Rendered the actual Vue components, adjacent cards, controls and localized English copy in an isolated headless Chrome page with component Tailwind CSS and synthetic store data. Blocked external requests. Inspected totals, spacing, label omission, table alignment and controls directly. No new UI elements or copy.

- [Token Meter 375](evidence/grok-2-agent-runs/IMP-39-Meter375.png) and [580](evidence/grok-2-agent-runs/IMP-39-Meter580.png): cards stack and then pair. 1,153 tokens, Grok Build and model visible; neither a report count nor a last-prompt reading invented. Enter expanded calculation details; click collapsed them.
- [Settings cost 960](evidence/grok-2-agent-runs/IMP-39-Cost960.png): input/output tables and estimate, no zero-count label. [Analytics 1080 tokens](evidence/grok-2-agent-runs/IMP-39-Tokens1080.png) → [Cost](evidence/grok-2-agent-runs/IMP-39-Analytics1080.png): clicking Cost changed the selected radio and chart units; neither view fell into the empty state.
- Width matched viewport in each case. No in-scope visual defect found. Synthetic pricing, dates and trend bucket are illustrative, not Grok measurements. Full app hydration, real stream, other locales and live teams not verified here.

## Downstream Coverage Hints And Executable Validation Still Required

1. **Code Reviewer first.** Review SR-015–017 delta 7e24ce3b11..a254021cdd for APIF-001 / CR-004 (REQ-012/015, AC-022, DEC-018), AR-011 and CR-005. Check both origins, joins at both dispatch boundaries, refusals, promoted pending notices, hand-over and Stop. Do not close CR-001 from unit tests.
2. **API/E2E after review** owns the rest of the real-version suite and stand-in, TESTING.md and catalog guidance (AC-029). Run both latest lines together under env -i in throwaway homes as gated above. No real credentials, founder installs, private sessions or paid calls. Preserve the exact case titles and GROK_VERSION_ROW interface. No skipped line or download failure can pass.
   - Adapt tests/e2e/runtime/grok-runtime/grok-build-runtime-replay.e2e.test.ts around 474, 508 and 536, its scripted rows and grok-build-live-runtime.e2e.test.ts around 404 and 460. Replace held-message/separate-turn expectations with same-turn forwards and answers when joining. Use bare UUIDs for client prompts. Update opt-in live assertions without running paid calls.
   - Repeat API-12e/f and 13b, extend grok-build-real-versions.e2e.test.ts using the approved probe scenarios: command wake and waiting/joining messages on both lines, with/without Stop; 2.x successive goals, two joined messages, goal continuation, watched output, note and per-prompt usage, no open turn at end. Exercise a later input. Reuse review-join-stress-case.ts as appropriate. Then full unfiltered pair; prototype evidence is not a pass.
3. Before merge: prove AC-017–024,026,031, including first request and tool use, team, new/restore/changed tools, 1.x → 2.x history with instructions once, explicit/default model-effort transitions, refusal, missing conversation, timeout/early exit and no 2.x service left behind, background/tool/permission/stop/skill/compact flows, real token reconciliation, zero and mixed reads and relay. Recheck AC-027 Grok and DeepSeek plus affected host/session integrations, scripted selectors, other runtimes and user journeys. AC-028 red is already captured. Reuse unchanged checks.
4. AC-025 / DEC-016: API/E2E runs one signed-in Grok 2.x turn with a tool before merge only with unused plan quota (no pay-as-you-go). Verify marker, tool and recorded total. Then compare raw usedPercent with the text of grok usage, not its JSON or the rounded Settings display. If still zero, compare again after smoke turns before tag. A discrepancy goes to design. Do not tag without proof.

## Delivery After Merge

**Hold every release from personal** pending checks and merge of this part (SR-012). Delivery owns RELEASE.md and AC-030: both real lines and installed signed-in rows with versions, no missing or failed row before tag. Confirm DEC-016 evidence, including U-3, before the tag. Then REQ-008, AC-015/016: one new beta for both parts and verification of the published beta. No stable release or deployment. Nothing merged, released or published by implementation.
