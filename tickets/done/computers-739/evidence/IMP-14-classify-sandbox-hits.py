import fnmatch, subprocess, sys, re
root = sys.argv[1]
files = subprocess.run(['git','grep','-il','sandbox','--',".",":!tickets",":!**/tickets/**"],cwd=root,capture_output=True,text=True).stdout.split()
K = {
 'K1': ['autobyteus-server-ts/src/app-data-migrations/migrations/sandboxes-to-computers/*','autobyteus-server-ts/tests/app-data-migrations/sandboxes-to-computers/*','autobyteus-server-ts/tests/e2e/computers/sandboxes-migration-live.e2e.test.ts',
        'autobyteus-server-ts/src/app-data-migrations/migrations/peers-to-node-keys/*','autobyteus-server-ts/src/app-data-migrations/migrations/peer-private-network-provider/*',
        'autobyteus-server-ts/src/app-data-migrations/frozen/released-peers-file.ts','autobyteus-server-ts/src/app-data-migrations/app-data-migration-registry.ts',
        'autobyteus-server-ts/tests/app-data-migrations/peers-to-node-keys/*','autobyteus-server-ts/tests/app-data-migrations/peer-private-network-provider/*',
        'autobyteus-server-ts/tests/app-data-migrations/application-short-folders/*','autobyteus-server-ts/tests/app-data-migrations/collaborators-to-delegated-runs-v1/*',
        'autobyteus-server-ts/tests/app-data-migrations/delegated-copy-own-file-complete-v1/*','autobyteus-server-ts/tests/app-data-migrations/delegated-run-own-attachment-links/*',
        'autobyteus-server-ts/tests/app-data-migrations/extension-private-network-tailscale-id/*',
        'autobyteus-server-ts/tests/unit/agent-tools/computers/computer-tool-contract.test.ts','autobyteus-server-ts/tests/unit/computers/computer-images-and-records.test.ts'],
 'K2': ['autobyteus-web/tests/e2e/*','autobyteus-web/linux-install/*','autobyteus-web/electron/launch-profile/*','autobyteus-web/electron/server/isolatedBaselineEnv.json',
        'autobyteus-web/scripts/electron-launch/*','scripts/desktop-package/verify-layout.mjs','scripts/tests/test_desktop_release_beta.py','scripts/tests/test_release_channel_workflow_steps.py',
        'docs/isolated-app-instances.md','skills/autobyteus-isolated-app/SKILL.md','test-support/managed-desktop-identity/README.md','autobyteus-web/docs/linux-managed-desktop.md','autobyteus-web/docs/electron_packaging.md',
        'autobyteus-server-ts/src/computers/computer-manager.ts','autobyteus-server-ts/tests/e2e/computers/plain-computer-live.e2e.test.ts','autobyteus-server-ts/tests/unit/computers/computer-manager.test.ts','autobyteus-server-ts/docs/modules/computers.md',
        '.github/release-notes/release-notes.md','TESTING.md','GLOSSARY.md'],
 'K3': ['autobyteus-web/electron/browser/*','autobyteus-web/electron/shell/workspace-shell-window.ts','autobyteus-web/electron/preload.ts','autobyteus-web/electron/__tests__/*'],
 'K4': ['autobyteus-server-ts/src/agent-execution/backends/codex/*','autobyteus-server-ts/src/runtime-management/codex/*','autobyteus-server-ts/src/agent-execution/services/agent-run-restore-context-factory.ts',
        'autobyteus-server-ts/tests/*codex*','autobyteus-server-ts/tests/fixtures/codex-*','autobyteus-server-ts/docs/examples/codex_mcp_import.json','autobyteus-web/components/settings/CodexFullAccessCard.vue',
        'autobyteus-web/components/settings/__tests__/CodexFullAccessCard.spec.ts','autobyteus-web/docs/agent_execution_architecture.md',
        'README.md','autobyteus-server-ts/README.md','autobyteus-server-ts/src/services/server-settings-service.ts','autobyteus-server-ts/docs/modules/credential_proxy.md',
        'autobyteus-server-ts/tests/e2e/runtime/*','autobyteus-server-ts/tests/e2e/server-settings/server-settings-graphql.e2e.test.ts','autobyteus-server-ts/tests/setup/test-environment-isolation.ts',
        'autobyteus-server-ts/tests/unit/agent-execution/*','autobyteus-server-ts/tests/unit/model-routing/model-router-tools.test.ts','autobyteus-server-ts/tests/unit/services/server-settings-service.test.ts',
        'autobyteus-ts/docs/agent_processor_and_engine_design.md','autobyteus-ts/docs/terminal_tools.md','autobyteus-web/localization/messages/*/serverSettingDescriptions.ts','autobyteus-web/localization/messages/en/settings.ts',
        'autobyteus-web/tests/integration/codex-turn-lifecycle-native-to-live-projection.integration.test.ts']
        + ['autobyteus-server-ts/docs/modules/%s.md'%n for n in 'codex_integration deepseek_harness_runtime grok_build_runtime antigravity_cli_runtime agent_runtimes agent_execution agent_streaming agent_team_execution agent_tools_mcp_server agent_memory model_routing prompt_engineering skills workspaces'.split()],
 'K5': ['autobyteus-server-ts/src/api/rest/application-page-sandbox-policy.ts','autobyteus-server-ts/src/api/rest/application-pages.ts','autobyteus-server-ts/src/api/rest/application-backends.ts','autobyteus-server-ts/src/api/rest/application-bundles.ts','autobyteus-server-ts/src/api/rest/extensions.ts','autobyteus-server-ts/src/api/rest/node-files.ts','autobyteus-server-ts/src/api/rest/user-file-reply.ts','autobyteus-server-ts/src/api/rest/index.ts',
        'autobyteus-server-ts/tests/unit/api/rest/*','autobyteus-server-ts/tests/e2e/applications/*','autobyteus-server-ts/tests/e2e/node-files/*','autobyteus-server-ts/tests/architecture/application-framework-boundaries.test.ts','autobyteus-server-ts/tests/architecture/user-file-replies.test.ts','autobyteus-server-ts/tests/integration/api/rest/context-files.integration.test.ts',
        'autobyteus-web/components/applications/*','autobyteus-web/components/fileExplorer/*','autobyteus-web/services/extensions/extensionPageBridge.ts','autobyteus-web/demo/rest/*',
        'autobyteus-server-ts/docs/*/node_access_model.md','autobyteus-server-ts/docs/*/applications.md','autobyteus-server-ts/docs/*/application_backend_api_gateway.md','autobyteus-server-ts/docs/*/extensions.md','autobyteus-server-ts/docs/*/file_explorer.md','autobyteus-server-ts/docs/*/remote_access.md',
        'autobyteus-web/docs/application-bundle-iframe-contract.md','autobyteus-web/docs/applications.md','autobyteus-web/docs/content_rendering.md','autobyteus-web/docs/file_explorer.md','autobyteus-web/docs/remote_access.md','docs/custom-application-development.md','docs/android_mobile_access.md','docs/future-tickets/mobile-backend-authorization-hardening.md','GLOSSARY.md','autobyteus-android/*',
        'autobyteus-application-devkit/README.md','autobyteus-application-frontend-sdk/src/application-external-links.ts','autobyteus-application-sdk-contracts/src/application-page.ts',
        'autobyteus-server-ts/src/skills/services/configured-agent-skill-resolver.ts','autobyteus-server-ts/tests/real-release/voice-input-extension.real-release.test.ts',
        'autobyteus-web/components/settings/extensions/ExtensionPageFrame.vue'],
 'K6': ['autobyteus-android/*','autobyteus-ios/*','*/ios/*'],
 'K8': ['.gitleaks.toml'],
 'K7': ['autobyteus-ts/tests/integration/agent/run-bash-benchmark-flow.test.ts','autobyteus-server-ts/tests/fixtures/project-task-search/queries.json','test-results/*','*/test-results/*','frontend-execution-evidence/*','*/frontend-execution-evidence/*'],
}
out=[]
for f in files:
    cls=[k for k,pats in K.items() if any(fnmatch.fnmatch(f,p) for p in pats)]
    out.append((f, cls[0] if cls else '??'))
for f,c in out: print(f"{c}\t{f}")
