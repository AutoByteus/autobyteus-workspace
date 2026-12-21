# Implementation Handoff — autobyteus-888

## Upstream Artifact Package

Initial IR-001, approved SR-006 only: [requirements](requirements-doc.md), [investigation](investigation-notes.md), [solution record](solution-revision-record.md), [design](design-spec.md), [handoff](solution-handoff.md). Page: autobyteus-web-design/tickets/done/runtime-account-choice-888/ui-ux-spec.md @ fd5fbcb0333ed5ac5a2c8dd5d8e9c12708024862 (UIS-001/002). Architecture report/record N/A (withdrawn). Medium / Low, direct; hold validation handoff until Solution Designer confirms model change.

## Test Impact Plan

Before edits on 17d60a693b: TEST-CATALOG.md reach rules 1,3,5,7,9,10; pnpm test-catalog:files plus repository-wide test search for removed setting names and symbols, relay, thread, sign-in/status, settings, migration, GraphQL, components and live Claude/shared helper owners (156 candidate paths including fixtures). Groups and disposition:

- runtime-management, settings, updates, web-shell, build-release: Replace switch manager cases with status/no-write and key states; Needs Update resolver and doubles, GraphQL document/types; Still Valid locale parity, install, sign-in, availability, notification, demo/build guards.
- codex-runtime, agent-runs, skills, restart-resume, runtime-switch: Add exact P-1; Replace local key fixtures with relayed names. Still Valid workspace config, renewal marker, unrelated failures, switch/history. No change to turn events.
- node-access, llm-providers, others, autobyteus-runtime, claude-runtime, antigravity-runtime, acp-runtime, grok-runtime, deepseek-runtime: Replace local choice with residual settings test; Needs Update grant and reader doubles, live Claude home and integration fixtures. Add loopback request proof. Still Valid native, paired routes, DeepSeek pass and missing-key coverage, runtime launches.
- migrations: Replace Claude copy assertions with deletion only; Stale / Remove save-failure retry of deleted step. Still Valid index/cleanup retries and completed IDs. server-lifecycle, projects, remote-collaboration, app-runtime, app-config: Still Valid startup, host and readiness; update changed doubles only.
- teams, orgs, collaboration, app-pages, computers, phone, streaming, run-history, mcp-and-tool-lists, agent-definitions, agent-packages, memory, agent-tools, token-usage, user-files, conversation-view: shared helper consumers and broad search hits. Still Valid unchanged contracts / unrelated names, Needs Update test-owned Claude launches wherever used. API/E2E owns executable suites incl Stale / Remove key-vault-runtime-tool and Grok key case; preserve Claude cache case. No edits to E2E by implementation.


Additional scope: provider-relays.test, relayed-launch-shapes, provider-relay integration and peer; the shared RelayAccess double; the C11 refused-start test now uses DeepSeek (real remaining local key route), not Codex. The released upgrade-path fixture loses the migration writer’s unused save. New live-claude-provider.test.ts belongs to runtime-management; Claude CLI integrations keep their live gates. Full hit command: `git grep -lE 'runtime-auth-setting|runtimeAuthChoice|hasRuntimeAuthChoice|RUNTIME_AUTH_SETTINGS|RuntimeAuth|authChoice|authOf|readAuth|AgentRuntimeAuth|keyRefused|usesOwnKey|onKeyRefused|codexConversationProvider|isUnresumableCodexThread|autobyteus_key_|AUTOBYTEUS_(CODEX|CLAUDE|GROK|ANTIGRAVITY)_AUTH|CLAUDE_AGENT_SDK_AUTH_MODE|account-choice|deepSeekKey|chooseAuth|account\.billed|ProviderRelayRunAccess|claude-auth|LabelSavedKeys|label-saved-keys|AgentRuntimeRow|AgentRuntimesManager|AgentRuntimeSignInReader|AgentRuntimeStatusService|processNodeRelayAccess|DefaultProviderRelayAccess|providerRelayAccessDouble|live-claude-home|LiveClaudeHome|codex-unresumable-thread|codexProviderRequestFields|CodexConversationProvider|AgentRuntime(Status|KeyProblem|Row)|useAgentRuntimes|ServerSettingsService|prepareRunProviderRelay|AgentRuntimes|[Mm]ixed-[Dd]elegation-[Ll]ive|live-claude|requireLiveClaudeKey|RUNTIME_RELAY|ProviderRelayAccess|CodexThread|keyLabel' -- '*tests*' ':!tickets'`. Also checked keyId in relay grants, ServerSettingMover and the new helper's callers. Already present but unrelated authentication errors, definition names, model-routing report and test labels stay. No stream/layout contract change.

Unpicked catalog groups:
- composer, run-settings, background-tasks, compaction, memory-sync, work-journal, context-files, file-explorer, workspaces, terminal: no input, storage, session handover or transcript changes.
- app-catalog, app-sdks, remote-access, extensions, ios-app, android-app, desktop-shell, message-gateway: no changes in these apps, containers, SDK types or node access model; the demo’s web operation check is in build-release.
- ts-llm, ts-tools, ts-agent, ts-memory, ts-other, stream-contracts: no library API or presentation event changes.

## Current Implementation Summary

[IR-001](implementation-revision-record.md), Initial. Source and tests `ce4b368274`, existing testing instructions for the new helper `23fc8f2c64`. Related SR-006. ARCH-REV, CRR, API-REV, DR and triggering findings: N/A. No deployment, release, real data access, user sign-in, paid request or changes to a running instance.

## Routing Classification

**Medium / Low confirmed** (design § Task Size And Architectural Risk). Removes one local credential branch across the routing owner, settings and its page/API; keeps the same default and C1 rules, key lifecycle and handover. No storage format, trust boundary or owner added to production. Shared loopback helper is test-only. Direct route, lightweight self-review complete. No escalation trigger. Delivery must coordinate server and web; do not cherry-pick only one side.

## Reviewed Behavior Implementation Trace

| UC / AC | Actual path and result | Proof / remaining work |
| --- | --- | --- |
| 011 / 015,021 | AgentRuntimeSignInReader.read → runtime when statusOf is null. AgentRuntimeStatusService → GraphQL agentRuntimes → useAgentRuntimes → AgentRuntimesManager / AgentRuntimeRow. Status only for the four, no choice, no vault list or write. | IMP-04/08/09/10. Independent page journey outstanding. |
| 012 / 016 | prepareRunProviderRelay → DefaultProviderRelayAccess.routeFor = direct; processNodeRelayAccess returns null locally at discovery too. No pass, key lookup or value read for these four, even with stored API-key choices. | IMP-03/06/08/09. Live runtime launches not claimed. |
| 013,018 / 017,019 | codex-relay-provider names only autobyteus_relay for API-key peer calls, checks saved beta prefix on resume. codex-unresumable-thread matches P-1 in typed RPC text and retains modelProviderNotConfigured. codex-thread-manager raises SavedRuntimeSessionMissingError before a turn; auth/network errors stay errors. Removed key-refusal-only kill path, kept terminal turn marking and sign-in retry. | IMP-02→03/08; verify exactly one handover, history and reply end-to-end. |
| 014 / 018 | Same direct start path for restored Claude, Grok, Antigravity; unchanged session identity and existing model checks. | No CLI session continuity or real model answer claimed here. |
| 015 / 020 | label-saved-keys-migration keeps the same ID 20261220_label_saved_keys, labels keys and moves Qwen/Vertex facts, then removes old settings (including the old Claude mode). Registry and ServerSettingMover no longer supply save. | IMP-02→03/08, retry and skip-version. |
| 016 / 022 | keyOf follows the local DeepSeek relay, describeKey → readKey → nullable AgentRuntime.key {label, problem}; structured shared-vault reasons localized. Unclassified local read failure leaves the other rows readable. RunKeys.keyFor still binds before granting DeepSeek’s pass. | IMP-03/08/09/10. |
| 017 / 023 | C1 still chooses login token or API key before local behavior. No local key on a relayed row. Native provider path and Key Vault page unchanged. | IMP-03/08 and synthetic relay checks. |
| Test-only / 024 | test-support/test-vault/live-claude-provider.mjs and .d.mts serve both plain Node probes and TS. tests/helpers/live-claude-home.ts opens the gated vault before changing HOME, delegates, restores and stops. Claude client, session manager and backend factory integration fixtures no longer request a relay. | IMP-06 synthetic upstream only. **E2E fixtures still to migrate** below. |

## Key Files, Assumptions And Risks

Paths in the table are under autobyteus-server-ts/src, its tests and autobyteus-web; see `git show --stat ce4b368274` for the file list. The docs are server docs/modules/{agent_runtimes,credential_proxy,secret_management}.md, web docs/settings.md and TESTING.md’s Claude example. Only a paired node’s policy can now substitute a relay for a signed-in runtime. Users previously relying solely on a key (including Claude stable) need to sign in or use the own runtime; a saved Antigravity model may no longer be offered. These are approved changes, not release approval. No changes to Model Routing, the founder's running sessions or the future multiple-account design (FU-002).

## Task Design Health, Legacy And Persisted Data

- Scope Guardrail respected. Cleanup plus bug fix confirmed: the setting selected an account that an existing conversation could not always follow, and the original matching logic missed the RPC prefix. No refactor or redesign needed. Checked owner boundaries, shared shapes, changed paths and tests; no new dead code elsewhere found, no compatibility layer or hidden test switch. No source file grown over 500 effective lines or delta over 220. No new module ownership.
- Removed runtime-auth-setting, preset descriptions and normalizer, auth data and toggle, auth-only CSS/events/fetches, both language entries, dead grant keyId and Codex callbacks. Common ProviderRelayAccessGrant replaces the redundant run shape. The beta prefix is **only** a record marker, not a way to make new key providers.
- Same-ID repair only. No replay for completed migrations or deletion pass for inert beta values. Existing generic custom settings semantics untouched. No new persisted data, deferred live repair, dual reads/writes or historical branches in current services.

## Checks Run

Exact commands/filters and full local log locations are in the linked evidence headers. All on 2026-12-21, macOS 26.5.2 arm64, Node 22.23.1 / pnpm 10.28.2, disposable HOME / env -i, one Vitest worker, fixtures or loopback only. No base merged during this round. W = 17d60a693b plus IR-001 working changes as committed in ce4b368274 (only use where unchanged, deltas below); C = 23fc8f2c64 (adds the helper example in TESTING.md). Counts overlap; not additive.

| ID, steps / evidence | Ref | Scope | Result / what to look for |
| --- | --- | --- | --- |
| [IMP-01](evidence/IMP-01-preparation.log) offline frozen install, sequential shared builds, Prisma and Nuxt prepare | 17d60a693b | environment | Pass; 1695 packages; skipped lifecycle scripts, bin links warned before builds, Nuxt duplicate-import warnings. |
| [IMP-02](evidence/IMP-02-red.log) tests first | 17d60a693b + tests only | 015/016/019/020/022 | Expected Fail; 11 server + 6 web cases. In particular P-1 returned CodexAppServerRpcError instead of SavedRuntimeSessionMissingError. |
| [IMP-03](evidence/IMP-03-runtime-unit.log) server unit, migration | W | launch, status, C1, resolver, resume, readiness, migration | Pass 20 files / 288. Settings file filter here missed the settings subfolder: covered in IMP-06/09. Final relay key-reading and resolver variants in IMP-09. |
| [IMP-04](evidence/IMP-04-web-unit.log) Nuxt component, catalogs, mobile demo checks | W | 015/022, locales and operations | Pass 3 files / 43. Final component rerun IMP-09. |
| [IMP-05](evidence/IMP-05-codegen.log) codegen:local | W | generated types | Pass, generated/graphql.ts committed. Checked by IMP-08. |
| [IMP-06](evidence/IMP-06-claude-unit.log) server unit | W | 024, Claude SDK, sign-in settings, Codex | Pass 16 files / 181; live-claude-provider.test uses real loopback + intercepted upstream, checks request target, bearer replaced, allowed methods and paths, error suppression, stream and empty home. No paid call. |
| [IMP-07](evidence/IMP-07-first-types.log) first type gates | W before corrections | test callers / row | Fail, resolved. Server +2: removed save and authChoice fixture inputs. Web: savingAuth still disabled Grok version switch; removed that guard. No baseline edits. |
| [IMP-08](evidence/IMP-08-migration-caller-codegen.log) server cases and web-generated-graphql-current | W | 016–023, app refusal and upgrade-path doubles, current-schema codegen:check | Pass 7 files / 80 including drift negative control and launch config after redundant relay check removal. No later schema changes. |
| [IMP-09](evidence/IMP-09-readers.log) final relay/reader unit + settings + Nuxt row | W | 015/016/021/022 | Relay 23 and resolver 6 passed. First settings test failed on missing mock configData; corrected it, then strengthened the assertion with actual values. Final 51 settings and 33 manager passed. RouterLinkStub resolves component-test-only warning. |
| [IMP-10](evidence/IMP-10-account-preview.log) Nuxt + isolated Chrome | W | 015/022 | Pass; 36 px Account rows wide, no horizontal overflow, version switch enabled, sign-in/cancel, vault via Enter, final browser errors 0. |
| [IMP-11](evidence/IMP-11-server-types.log) pnpm -C autobyteus-server-ts typecheck | C | server and test-support | Gate Pass, 0 production errors; existing 840 test errors / 272 files (baseline). |
| [IMP-12](evidence/IMP-12-web-types.log) pnpm -C autobyteus-web typecheck | C | app, Electron, scripts, cross-package | Gate Pass, 0 production errors; 85 test errors / 35 files (baseline). |
| [IMP-13](evidence/IMP-13-relay-integration.log) test:integration:prepare then narrow integration | C | DeepSeek + peer TLS/credentials via stand-ins, Claude resume check | Pass 18 relay cases in 2 files. Claude CLI integration 2 skipped by gate, **not** passes. |
| [IMP-14](evidence/IMP-14-guards.log) removed symbols, diff, test-catalog, licensing, hygiene, web/localization guards | C | cleanup, boundaries, coverage map | Pass, 3668 files, 65 groups, zero unresolved findings. No active choice reader; intentionally excludes pending E2E edits. |
| [IMP-15](evidence/IMP-15-architecture.log) architecture filters | C | migration isolation, provider composition, access, runtime labels | **Fail** 24 passed / 1 failed. Only FU-003, NAS-83…89. Confirmed by Solution Designer as known on personal, autobyteus-827 part B. No baseline change or waiver for other failures. |
| [IMP-16](evidence/IMP-16-demo-build.log) isolated iOS demo build | C | web operations | Pass; all 278 compiled operations handled or listed as unreachable. |
| [IMP-17](evidence/IMP-17-cycles.log) pnpm check:module-cycles --ticket | 31737445d0 | changes since unique merge base | Pass; target origin/personal 2591938857, base 0ba72e1eaa. No new reciprocal pairs, warnings or finding. |

## Environment Or Dependency Notes

Evidence through IMP-16 and the known-baseline row committed in 31737445d0. Existing Nuxt auto-import warnings and the localization audit’s Node module-type warning did not fail gates. Build-only artifacts created by the checks (five untracked SDK/devkit and Brief Studio dist directories) were moved to the local scratch area to leave a clean branch. Re-run `pnpm -C autobyteus-server-ts test:integration:prepare` before integrations; typechecks build their dependencies themselves. No dependencies or baseline files changed. No deployment, no interaction with the running app. Target personal has advanced since 0ba72e1eaa; integration/strict cycles belong downstream.

## Frontend Rendered-Result Check

UIS-001/002 (VIS-001–011). Nuxt dev on isolated loopback with the actual Account rows, manager, component styles, composable, catalogs, local icon plugin and mocked node/Apollo boundary, disposable Chrome profile. Inspected [EN wide](evidence/IMP-10-en-1440-normal.png), [ZH wide](evidence/IMP-10-zh-CN-1440-normal.png), [EN stacked](evidence/IMP-10-en-390-NO_KEY_IN_USE.png), [ZH stacked](evidence/IMP-10-zh-CN-390-VAULT_NOT_REACHABLE.png), [waiting](evidence/IMP-10-waiting.png). Sign-in dots and state text align with updates; checking, unknown, dash with accessible label, hint, label, missing key, all three connection problems, relay state, keyboard focus/Enter for Sign in and Open Key Vault, cancel/didn't finish and separate Grok version switch checked. Fixed fixture-only router/icon/data omissions, then reran after removing the stale disable guard. No in-scope visual defect left. This is not an integrated shell, the actual sign-in, a full browser probe, or the Key Vault destination page. No 498 screens. Fixture closed; Chrome not connected to any existing session.

## Downstream Coverage Hints / API And E2E Still Required

**Routing hold:** the normal Medium/Low direct rule applies only after the founder’s model switch is confirmed. No such confirmation at handoff. Returning IR-001 to Solution Designer as requested, not starting API/E2E. No paid calls, credentials, founder's home, sign-ins, active runs, or releases. Live Codex, if separately permitted, must use gpt-6.1-terra. Quota and a real Claude reply are not claimed. Keep only the known IMP-15 case separate.

1. API/E2E owns its investigation, test files, broader catalog runs and coverage verdict. No gated live suites, independent API/E2E journeys or package/release validation run here. Verify exact AC-017/018/019 session continuity, one marker and reply where appropriate (UC-013/018), direct launch with inert residue, DeepSeek reasons, C1 and UI via owned fixtures. Follow TESTING.md runtime launch and fresh-start requirements (generated/graphql.ts changed); raise an evidence decision for any live-only case that conflicts with the constraints. Do not treat skipped tests as evidence.
2. **Before running live tests**, migrate the E2E sources below; currently the old setting is inert. Remove runtime-management/key-vault-runtime-tool entirely and only the local provider-key turn from grok-build-real-versions. Use startLiveClaudeProvider({home, configDir, getKey}) from the shared .mjs for a built server: caller-owned empty dirs, gated vault-backed SecretValue callback in test process, provider.env for server, provider.stop() in finally; reuse through restarts. In-process integrations show startLiveClaudeHome / requireLiveClaudeKey / stop. Do not request providerRelay for local Claude. Specifically update test-support/live-e2e/live-e2e-harness.ts:createApiKeyClaudeClient together with real-e2e-provider-capabilities: it still asks prepareForRun for the old local grant. Retain the Claude cache billing test CPC-E2E-001 and companion checks using the helper. Sign-in mode cases must not silently use the founder’s account.
3. E2E search inventory at 31737445d0 (server and web tests/e2e); also check transitive consumers of the live harness and mixed-delegation helpers. These edits are deliberately left to the validation owner under implementation-engineer’s boundary, not a completed sweep of executable E2E tests. Repeat the removed-name scan including E2E after migration.

- `autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-conversation-claude-background-task.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/computers/computer-desktop-live.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/computers/computer-live.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/helpers/mixed-delegation-live.ts`
- `autobyteus-server-ts/tests/e2e/model-routing/blocked-router-live.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/restart-resume/running-runs-external-runtimes.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/runtime/agent-runs/lost-session-renewal-live.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/runtime/antigravity-runtime/agy-delegated-background-task.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-agent-effort-only-live.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-agent-streaming-session-lifecycle.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-delegated-background-task.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-prompt-cache-ttl-live.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/runtime/claude-runtime/claude-self-started-turn-lifecycle.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/runtime/runtime-management/key-vault-runtime-tool.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/secret-management/node-access/real-e2e-provider-capabilities.e2e.test.ts`
- `autobyteus-web/tests/e2e/llm-providers/model-list-journeys-probe.mjs`
- `autobyteus-web/tests/e2e/phone/mobile-conversation-order-live-cases.mjs`
