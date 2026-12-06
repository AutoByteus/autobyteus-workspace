# IMP-11 — search of the gated suites for exact tool lists and the removed early return
Command: grep -rlE 'toolInstances|enabledTools|tools/list|requestedToolNames' tests/e2e tests/integration tests/real-release; grep -rln 'applyDefinitionTools|replaceForRun|notifyToolsChanged|list_changed|applyToolExposure|replaceTools' tests; gated files = those with a RUN_* gate
Commit: 690eaaed10
Environment: macOS (Darwin 25.5.0)
Date: 2026-12-06
Check ID: IMP-11
---
## Files asserting exact tool lists (tests/e2e, tests/integration, tests/real-release)
tests/e2e/mcp/mcp-gateway-token.e2e.test.ts
tests/e2e/projects/project-task-boundaries.e2e.test.ts
tests/e2e/remote-access/request-origin-and-phone-routes.e2e.test.ts
tests/e2e/runtime/available-agent-runtimes-graphql.e2e.test.ts
tests/e2e/runtime/codex-agent-tools-empty-list.e2e.test.ts
tests/e2e/runtime/codex-standalone-send-message-global-routing.e2e.test.ts
tests/e2e/runtime/configured-skill-on-demand-loading.e2e.test.ts
tests/e2e/runtime/search-memory-default-tool-live.e2e.test.ts
tests/e2e/tool-management/mcp-http-auth-remote-server.e2e.test.ts
tests/e2e/tool-management/mcp-http-redirect-and-transport.e2e.test.ts
tests/integration/agent-execution/claude-session-manager.integration.test.ts
tests/integration/agent-execution/codex-thread-bootstrapper.integration.test.ts
tests/integration/agent-tools/mcp/agent-tools-mcp-routes.integration.test.ts
tests/integration/agent-tools/mcp/application-agent-tools-mcp-routes.integration.test.ts
tests/integration/application-backend/brief-package-team-prompt.integration.test.ts
tests/integration/application-backend/brief-studio-agent-tool-mcp.integration.test.ts
tests/integration/mcp-gateway/mcp-gateway-routes.integration.test.ts
tests/integration/tool-list-updates/tool-list-update-service.integration.test.ts

## Files touching apply/replace/list_changed (every layer)
tests/helpers/agent-tool-mcp-run-sessions-stub.ts
tests/helpers/session-renewal-wiring.ts
tests/integration/agent-collaboration/team-member-reopen-failure.integration.test.ts
tests/integration/agent-execution/single-run-unsent-input-failure.integration.test.ts
tests/integration/agent-tools/mcp/agent-tools-mcp-routes.integration.test.ts
tests/integration/background-task-notices/background-task-notice-service.integration.test.ts
tests/integration/restart-resume/restart-reminder-preface.integration.test.ts
tests/integration/tool-list-updates/tool-list-update-service.integration.test.ts
tests/unit/agent-execution/agent-run-background-task-status.test.ts
tests/unit/agent-execution/backends/acp/acp-tool-list-reopen.test.ts
tests/unit/agent-execution/backends/codex/codex-tool-list-reopen.test.ts
tests/unit/agent-execution/backends/immediate-tool-list-apply.test.ts
tests/unit/agent-tools/mcp/agent-tool-mcp-session-service.test.ts
tests/unit/agent-tools/mcp/scoped-agent-tool-mcp-session-authority.test.ts

## E2E files among them that mention RUN_* (project-task-boundaries only through the identifier NO_RUN_SIDE_TASK_PORTS: it is ungated and runs in IMP-10) and what they assert
### tests/e2e/projects/project-task-boundaries.e2e.test.ts
146:    expect(activate("unselected", []).descriptor.enabledTools).toEqual(platform);
148:    expect(activate("legacy-task-tool-name", ["create_or_update_task"]).descriptor.enabledTools).toEqual(platform);
151:    expect(selected.descriptor.enabledTools).toEqual(sessionTools);
302:      expect(selected.descriptor.enabledTools).toEqual([name, ...platform]);
### tests/e2e/runtime/codex-standalone-send-message-global-routing.e2e.test.ts
678:              enabledTools: [...agentToolsMcpConfig.enabled_tools],
### tests/e2e/runtime/codex-agent-tools-empty-list.e2e.test.ts
### tests/e2e/runtime/live-tool-list-updates.e2e.test.ts
147:    expect(notices(second).map((entry) => entry.content).join("\n")).toContain(`Now available: ${BETA}.`);

## Assessment
- No gated file asserts the removed early return (an unchanged definition giving no replace / no list_changed / no build) or a count of applies; none calls applyDefinitionTools or replaceForRun.
- The gated files assert the tools a run gets at activation and 'Now available' after a real change; this change does not alter activation, and a restored run's first re-resolution of unchanged names yields no notice (proved by the integration cases).
- Not run: they need real providers (RUN_LIVE_TOOL_LIST_E2E, RUN_CODEX_E2E, …); the ungated ones run in the server E2E suite (IMP-10).
