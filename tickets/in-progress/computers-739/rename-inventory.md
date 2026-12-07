# Rename Inventory: sandbox → computer (autobyteus-739)

The founder (2026-12-07): "renaming should be complete … then we don't leave any confusing names, concepts in the
project." This is REQ-001's checklist. Found with `git grep -i` on `personal` `127bc64358` (tickets excluded), then
classified by meaning. The implementation re-runs the search at the end; every hit must be in "Kept" below or gone.

## Renamed: our concept (AutoByteus's disposable sandbox node → computer)

| Area | What | Count / where |
| --- | --- | --- |
| Server code | `src/sandboxes/*` → `src/computers/*` (manager, docker, folders, pairing, platform, process binding, records store, settings); `src/agent-tools/sandboxes/*` → `src/agent-tools/computers/*`; `agent-tools/mcp/providers/sandbox-tools-mcp-adapter-provider.ts`; `agent-work-journal/rendering/platform/sandbox-tool-converters.ts`; their wiring and every other server file naming the concept | 29 files under `autobyteus-server-ts/src` |
| Server tests | unit, integration and the live E2E `tests/e2e/sandboxes/*` | 21 files under `autobyteus-server-ts/tests` |
| Agent-facing | tool names, descriptions, refusal codes `SANDBOX_*` → `COMPUTER_*` | (in the above) |
| Wire | GraphQL `PeerNodeGql.sandbox` → `computer`; `autobyteus-web/generated/graphql.ts` regenerated | server resolver + web |
| Stored | peers row `sandbox: true` → `computer: true`; `sandboxes/sandboxes.json` → `computers/computers.json`; `sandboxes/<id>/` → `computers/<id>/`; `.env` key `AUTOBYTEUS_SANDBOX_IMAGE` → `AUTOBYTEUS_COMPUTER_NODE_IMAGE` | through the sealed migration (data-contract §3.4) |
| Docker-side | labels `autobyteus.sandbox`, `autobyteus.sandbox.host` → `autobyteus.computer`, `autobyteus.computer.host`; container names `autobyteus-<sandboxId>` → `autobyteus-<computerId>`; IDs `sbx_…` → `cmp_…` | new computers only; old ones removed by the migration |
| Web UI | the peer chip "sandbox" in Settings → Nodes (`NodeRow.vue`, key `row.sandboxLabel`) → "computer"; `remoteCollaborationStore.ts` field; setting description `settings.server.description.AUTOBYTEUS_SANDBOX_IMAGE` (en, zh-CN); the "VNC Viewer" tab → "Computers" (DEC-009) | `autobyteus-web` |
| Electron comments | `baseServerManager.ts`, `embeddedServerLaunchConfig.ts`, `platformServerEnvironment.spec.ts` ("its sandboxes start from the same server image") | 3 files |
| Docs | `docs/modules/sandboxes.md` → `computers.md`; `docs/modules/README.md`; `remote_collaboration.md`; `credential_proxy.md` line 59; `node_access_model.md` NAS-44, NAS-46 (and the new computer routes); `autobyteus-web/docs/settings.md`; `GLOSSARY.md`; `TESTING.md` (the sandbox live check) | |
| Skills repository | `autobyteus-sandboxes/` → `autobyteus-computers/` (PR) | `AutoByteus/autobyteus-skills` |
| Base image | `AUTOBYTEUS_NODE_PROFILE=mobile-safe` → `CHROMIUM_NO_SANDBOX=1` | `AutoByteus/browser-docker` `start-chrome.sh` |
| This ticket | folder and branch `computers-739` → `computers-739` | done 2026-12-07 |

## Kept: other meanings of "sandbox" (not our concept)

Revised 2026-12-07 for ARCH-REV-001 AR-004. **The final search gate (design Change Sequence step 8):** run
`git grep -il sandbox` outside every `tickets/` folder; every hit must be one of the meanings below, and no hit may
name our concept. The list of meanings is complete; the path patterns are where each is known to occur. A hit in
a path not listed is allowed only when its lines are one of these meanings, and the implementation adds its path
to that row. The implementation records the classified hit list (path → meaning) here as the gate's evidence.

| # | Meaning | Path patterns (known) |
| --- | --- | --- |
| K1 | **The sealed migration's old names**: the migration that renames our concept must name what it renames, and released migrations keep the names of their time | `autobyteus-server-ts/src/app-data-migrations/migrations/sandboxes-to-computers/**`, `tests/app-data-migrations/sandboxes-to-computers/**`; the earlier migrations and their frozen shapes: `src/app-data-migrations/migrations/peers-to-node-keys/**`, `…/peer-private-network-provider/**`, `src/app-data-migrations/frozen/released-peers-file.ts`, their registry comments in `app-data-migration-registry.ts`, and their tests `tests/app-data-migrations/{peers-to-node-keys,peer-private-network-provider}/**` |
| K2 | **Chromium's own process sandbox** (`--no-sandbox`, `CHROMIUM_NO_SANDBOX`, `CHROME_DEVEL_SANDBOX`, SUID sandbox, "No usable sandbox") | browser-docker `start-chrome.sh`, its tests and README; `autobyteus-web/tests/e2e/**` (Playwright/Chromium launch args), `autobyteus-web/linux-install/**`, `autobyteus-web/electron/launch-profile/**`, `autobyteus-web/electron/server/isolatedBaselineEnv.json`, `autobyteus-web/scripts/electron-launch/**`, `scripts/desktop-package/verify-layout.mjs`, `scripts/tests/test_desktop_release_beta.py`, `scripts/tests/test_release_channel_workflow_steps.py`, `docs/isolated-app-instances.md`, `skills/autobyteus-isolated-app/SKILL.md`, `test-support/managed-desktop-identity/README.md`, `autobyteus-web/docs/{linux-managed-desktop,electron_packaging}.md` |
| K3 | **Electron's renderer sandbox** (`webPreferences.sandbox`) | `autobyteus-web/electron/browser/**`, `electron/shell/workspace-shell-window.ts`, `electron/preload.ts`, `electron/__tests__/**` |
| K4 | **Agent runtimes' own filesystem sandboxes**: Codex (`CODEX_APP_SERVER_SANDBOX`, `sandbox_workspace_write`, `CodexSandboxMode`), DeepSeek Harness (dsh `workspace-write`), Grok Build sandbox settings, Antigravity, Claude permission modes, and the run-restore of these settings | `autobyteus-server-ts/src/agent-execution/backends/codex/**`, `src/runtime-management/codex/**`, `src/agent-execution/services/agent-run-restore-context-factory.ts`, `tests/**/codex*`, `tests/fixtures/codex-*`, `tests/fixtures/codex-compaction/**`, `docs/modules/{codex_integration,deepseek_harness_runtime,grok_build_runtime,antigravity_cli_runtime,agent_runtimes,agent_execution,agent_streaming,agent_team_execution,agent_tools_mcp_server,agent_memory,model_routing,prompt_engineering,skills,workspaces}.md` (their runtime-sandbox lines), `docs/examples/codex_mcp_import.json`, `credential_proxy.md` §Codex, web `CodexFullAccessCard.vue` and runtime settings components, `autobyteus-web/docs/agent_execution_architecture.md` |
| K5 | **Iframe and CSP sandboxes** (application pages, extension pages, HTML previews, user-file replies, node files) | `src/api/rest/{application-page-sandbox-policy,application-pages,application-backends,application-bundles,extensions,node-files,user-file-reply}.ts`, `src/api/rest/index.ts` comments, their tests (`tests/unit/api/rest/**`, `tests/e2e/applications/**`, `tests/e2e/node-files/**`, `tests/architecture/{application-framework-boundaries,user-file-replies}.test.ts`, `tests/integration/api/rest/context-files.integration.test.ts`), web `components/{applications,fileExplorer}/**`, `services/extensions/extensionPageBridge.ts`, `demo/rest/**`, docs `node_access_model.md` (CSP rows), `applications.md`, `application_backend_api_gateway.md`, `extensions.md`, `file_explorer.md`, `remote_access.md`, web docs `application-bundle-iframe-contract.md`, `applications.md`, `content_rendering.md`, `file_explorer.md`, `remote_access.md`, `docs/custom-application-development.md`, `docs/android_mobile_access.md`, `docs/future-tickets/mobile-backend-authorization-hardening.md`, `GLOSSARY.md` application-page and extension-page entries, `autobyteus-android/**` (HTML preview frame) |
| K6 | **Mobile OS app sandboxes** (iOS, Android) | `autobyteus-android/**`, iOS sources and docs |
| K7 | **Test fixtures and recorded output that use the word in their own sense**: the benchmark folder `ops/sandboxes`; search-test queries; recorded logs | `autobyteus-ts/tests/integration/agent/run-bash-benchmark-flow.test.ts`, `autobyteus-server-ts/tests/fixtures/project-task-search/queries.json`, `test-results/**`, `frontend-execution-evidence/**` |
| K8 | **History**: finished tickets, delivery records, released release notes | every `tickets/` folder (outside the search), `autobyteus-delivery-records`, `release-notes` of released versions |

Everything else that names the concept moves to "Renamed" and is renamed. Server source files that hold both
meanings (for example `server-settings-service.ts`, `agent-tool-loader.ts`, `default-agent-tool-mcp-adapter-providers.ts`,
`credential-proxy-host.ts`, `provider-relay-refusals.ts`, `peer-*.ts`, `build-studio-server.ts`,
`node-update-routes.ts`, `configured-agent-skill-resolver.ts`, `remote-collaboration-settings.ts`) are classified
line by line.

## Final search (design Change Sequence step 8), recorded by the implementation

Run on `codex/computers-739` at `e180c02607`, 2026-12-07: `git grep -il sandbox -- . ':!tickets' ':!**/tickets/**'` → **230 files**, every one classified; **0 unclassified**.
The full list (meaning → path, one per line) is [rename-search-classified.txt](rename-search-classified.txt).

| Meaning | Files |
| --- | --- |
| K1 the migrations' names, and the checks that the old names are gone | 19 |
| K2 Chromium's process sandbox | 80 |
| K3 Electron's renderer sandbox | 6 |
| K4 agent runtimes' filesystem sandboxes | 68 |
| K5 iframe and CSP sandboxes | 46 |
| K6 mobile OS sandboxes | 1 |
| K7 fixtures and recorded output | 9 |
| K8 history | 1 |

Paths found in a meaning's lines outside its known patterns (added to the rows above by meaning):

- K1: the migration ID `20261207_sandboxes_to_computers` in the other migrations' order tests
  (`tests/app-data-migrations/{application-short-folders,collaborators-to-delegated-runs-v1,delegated-copy-own-file-complete-v1,delegated-run-own-attachment-links,extension-private-network-tailscale-id}/**`);
  `docs/modules/computers.md` § "Upgrade from sandboxes" (what the migration renames);
  `tests/e2e/computers/sandboxes-migration-live.e2e.test.ts` (the migration's live test seeds old data); and AC-001's checks that an old
  name no longer works: `tests/unit/agent-tools/computers/computer-tool-contract.test.ts` (`sandboxId` is an unsupported
  argument), `tests/unit/computers/computer-images-and-records.test.ts` (the old setting key and record shape are not read).
- K2: `src/computers/computer-manager.ts`, `tests/unit/computers/computer-manager.test.ts` and
  `tests/e2e/computers/plain-computer-live.e2e.test.ts` and web `tests/e2e/computers-panel-probe.mjs` (`CHROMIUM_NO_SANDBOX`),
  `docs/modules/computers.md` lines 86–87, `.github/release-notes/release-notes.md` (Ubuntu's browser sandbox),
  `TESTING.md` (Chromium's sandbox in the isolated-app rule).
- K4: `README.md` and `autobyteus-server-ts/README.md` § "Runtime Sandbox Overrides", `src/services/server-settings-service.ts`,
  `tests/setup/test-environment-isolation.ts`, `tests/e2e/runtime/**`, `tests/e2e/server-settings/server-settings-graphql.e2e.test.ts`,
  `tests/unit/{agent-execution/**,model-routing/model-router-tools.test.ts,services/server-settings-service.test.ts}`,
  `autobyteus-ts/docs/{agent_processor_and_engine_design,terminal_tools}.md`, web `localization/messages/*/{serverSettingDescriptions,settings}.ts`
  (Codex settings), `autobyteus-web/tests/integration/codex-turn-lifecycle-native-to-live-projection.integration.test.ts`.
- K5: `autobyteus-server-ts/README.md` line 69 (CSP), `autobyteus-application-devkit/README.md`,
  `autobyteus-application-frontend-sdk/src/application-external-links.ts`, `autobyteus-application-sdk-contracts/src/application-page.ts`,
  `src/skills/services/configured-agent-skill-resolver.ts` (application bundles), `tests/real-release/voice-input-extension.real-release.test.ts`,
  web `components/settings/extensions/ExtensionPageFrame.vue`.
- K8: `.gitleaks.toml` (autobyteus-581's allow-list entries for its ticket evidence); `computers.md` line 4 and
  `GLOSSARY.md` "Computer" (autobyteus-581's sandbox nodes as history).

A phrase search for the concept (`sandbox node(s)`, `sandbox peer(s)`, `*_sandbox`, `sandboxId`, `sbx_`,
`autobyteus.sandbox`, `SANDBOX_*` codes and settings, `sandboxes.json`, `sandbox: true`, `sandboxLabel`) outside the
migrations finds only K1/K8 lines above, and Electron's `sandbox: true` (K3). One concept line it found was renamed:
`GLOSSARY.md` "Relayed node" ("a sandbox" → "a computer's node").
