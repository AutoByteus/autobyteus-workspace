# SD-03 · Results with the trial (SD-01), autobyteus-151

Base `85b4d80282`, 2026-12-22 UTC, this image host, every run under `env -i` with an empty HOME, `--maxWorkers=2`. **No file reported a refused request in any run below**, except in the AC-001 run, where that is the point. The request recorder of SD-02 ran too: it was empty after each run (it was not read after the first one, whose files the guard covers).

## Touched suites and their neighbours

| Test file | Result |
| --- | --- |
| e2e/agent/standalone-error-termination-lifecycle.e2e.test.ts | **failed** 2 failed |
| e2e/remote-collaboration/peer-host-refused.e2e.test.ts | 1 passed |
| unit/compositions/application-packages-composition.test.ts | 2 passed |
| unit/compositions/conversation-switch-sources.test.ts | 2 passed |
| unit/compositions/failed-turn-continuation-composition.test.ts | 3 passed |
| unit/compositions/host-definition-services.test.ts | 3 passed |
| unit/compositions/late-application-host.test.ts | 1 passed |
| unit/compositions/live-agent-root-of.test.ts | 17 passed |
| unit/compositions/native-command-shutdown.test.ts | 2 passed |
| unit/compositions/required-host-owners.test.ts | 7 passed |
| unit/compositions/run-failure-facts.test.ts | 2 passed |
| unit/compositions/run-status-agents.test.ts | 3 passed |
| unit/compositions/runtime-limit-reading.test.ts | 1 passed |
| unit/compositions/studio-application-profile-order.test.ts | 1 passed |
| unit/compositions/studio-file-watch-exit.test.ts | 2 passed |
| unit/compositions/studio-preclose-order.test.ts | 1 passed |
| unit/compositions/update-notifications-composition.test.ts | 4 passed |
| unit/setup/outside-request-guard.test.ts | 17 passed |
| unit/setup/test-environment-isolation.test.ts | 6 passed |
| unit/update-notifications/agent-runtime-rollback-notifications.test.ts | 1 passed |
| unit/update-notifications/update-automation-settings-service.test.ts | 13 passed |
| unit/update-notifications/update-check-request-budget.test.ts | 2 passed |
| unit/update-notifications/update-check-scheduler.test.ts | 4 passed |
| unit/update-notifications/update-checks-capability-service.test.ts | 2 passed |
| unit/update-notifications/update-notification-outcomes.test.ts | 13 passed |
| unit/update-notifications/update-notification-service.test.ts | 19 passed |
| unit/update-notifications/update-notification-store.test.ts | 5 passed |
| unit/update-notifications/update-pass.test.ts | 15 passed |
| e2e/runtime/autobyteus-runtime/autobyteus-anthropic-stored-config-edit-launch.e2e.test.ts | 7 passed |
| unit/runtime-management/agent-runtime-installs/agent-runtime-node-installs.test.ts | 31 passed |
| unit/runtime-management/agent-runtime-installs/agent-runtime-node-policy.test.ts | 13 passed |
| unit/runtime-management/agent-runtime-installs/grok-node-channels.test.ts | 7 passed |
| unit/runtime-management/agent-runtime-installs/home-script-install.test.ts | 7 passed |
| unit/runtime-management/agent-runtime-installs/node-installs-files.test.ts | 13 passed |
| unit/api/graphql/runtime-management/agent-runtimes-resolver.test.ts | 7 passed |
| unit/api/graphql/updates/update-notifications-schema.test.ts | 5 passed |
| e2e/agent/standalone-error-termination-lifecycle.e2e.test.ts | 2 passed |
| e2e/integrations/github-private-repository-graphql.e2e.test.ts | 1 passed |
| e2e/llm-management/custom-provider-model-metadata-graphql.e2e.test.ts | 3 passed |
| e2e/llm-management/gemini-3-8-catalog-http.e2e.test.ts | 1 passed |
| e2e/llm-management/model-metadata-provenance-graphql.e2e.test.ts | 3 passed |
| e2e/llm-management/on-demand-stored-models-startup.e2e.test.ts | 1 skipped |
| e2e/llm-management/qwen-configuration-lifecycle-graphql.e2e.test.ts | 1 passed |
| e2e/personal-settings/package-personal-settings.e2e.test.ts | 7 passed |
| e2e/personal-settings/personal-tools-in-runs.e2e.test.ts | 7 skipped |
| e2e/update-notifications/agent-runtime-update-notifications.e2e.test.ts | 3 passed |
| e2e/update-notifications/update-notifications-live.e2e.test.ts | 12 passed |
| e2e/runtime/mcp-and-tool-lists/mcp-http-auth-agent-tool-call.e2e.test.ts | 8 skipped |
| e2e/runtime/mcp-and-tool-lists/mcp-runtime-tool-matrix.e2e.test.ts | 6 skipped |
| e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts | 6 skipped |
| e2e/runtime/runtime-management/agent-runtimes-graphql.e2e.test.ts | 15 passed |
| e2e/runtime/runtime-management/agent-runtimes-running-agents.e2e.test.ts | 4 passed |
| e2e/runtime/runtime-management/agent-runtimes-sign-in-before-check.e2e.test.ts | 3 passed |
| e2e/runtime/runtime-management/application-account-switch.e2e.test.ts | 14 passed |
| e2e/runtime/runtime-management/available-agent-runtimes-graphql.e2e.test.ts | 7 passed |
| e2e/runtime/runtime-management/available-agent-runtimes-live-agents.e2e.test.ts | 12 skipped |
| e2e/runtime/runtime-management/runtime-account-first-sign-in.e2e.test.ts | 4 passed |
| e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts | 15 passed |
| e2e/runtime/runtime-management/runtime-account-switch-every-runtime.e2e.test.ts | 4 passed, 1 skipped |
| e2e/runtime/runtime-management/runtime-account-switch-org-units.e2e.test.ts | 3 passed |
| e2e/runtime/runtime-management/runtime-account-switch-restart-built-server.e2e.test.ts | 1 passed |
| e2e/runtime/runtime-management/runtime-accounts-graphql.e2e.test.ts | 7 passed |
| e2e/runtime/runtime-management/runtime-capability-graphql.e2e.test.ts | 4 passed |

In the t1 run `standalone-error-termination-lifecycle` failed because the trial still passed an empty validator; the t2 run is the final code.

## Scripted gates: RUN_CLAUDE_RESTORE_LOOPBACK=1; RUN_AGY_FAILURE_E2E=1 with agy-shell-env-probe-cli.mjs

| Test file | Result |
| --- | --- |
| e2e/runtime/claude-runtime/claude-keyed-session-restore.e2e.test.ts | 1 passed |
| e2e/runtime/antigravity-runtime/agy-skill-definition-changes-transport.e2e.test.ts | 2 passed, 1 skipped |

RUN_AGY_FAILURE_E2E=1 with agy-failure-cli.mjs, the suites outside the AGY folder: `mcp-runtime-tool-matrix` 1 passed, 5 skipped; `mcp-http-auth-agent-tool-call` 2 passed, 6 skipped; `agent-package-definitions-live-refresh` 10 passed.

Not run: `github-credential-proxy-runtime-shells`, which needs the test vault and real GitHub.

## RUN_AGY_FAILURE_E2E=1 with agy-failure-cli.mjs, 26 files (the same three fail on base)

23 files passed, 3 failed. Tests: {"skipped":26,"passed":57,"failed":16}.

- failed: e2e/runtime/antigravity-runtime/agy-failure-transport.e2e.test.ts (10 passed, 14 failed, 1 skipped)
- failed: e2e/runtime/antigravity-runtime/agy-interrupt-resend-transport.e2e.test.ts (2 passed, 1 failed)
- failed: e2e/runtime/antigravity-runtime/agy-native-image-multi-artifact-preview.e2e.test.ts (1 passed, 1 failed)

## Every other in-process e2e file, no gate

180 files passed, 0 failed. Tests: {"skipped":578,"passed":373}.


## Every other e2e file (built servers and other processes), no gate

147 files passed, 2 failed. Tests: {"passed":282,"skipped":433,"failed":2}.

- failed: e2e/app-data-migrations/node-vocabulary-stored-names-startup.e2e.test.ts (3 skipped)
- failed: e2e/app-data-migrations/remove-built-in-project-task-manager-startup.e2e.test.ts (2 passed, 2 failed)

Both fail the same with base's `vitest.config.ts`: `node-vocabulary-stored-names-startup` needs the `sqlite3` program, which this container lacks; `remove-built-in-project-task-manager-startup` E-002/E-004 rely on folder permissions and the tests run as root. Both are recorded in earlier tickets.

## AC-001: the Grok answer removed from `installVendorSourceStub` (restored afterwards)

```
failed e2e/runtime/runtime-management/agent-runtimes-graphql.e2e.test.ts 14 passed, 1 failed Requests to hosts this test file does not answer: GET https://x.ai/cli/unified/latest
passed e2e/runtime/runtime-management/runtime-accounts-graphql.e2e.test.ts 7 passed 
```

## Unit suite, `pnpm test:unit`

Test files: 5 failed, 1290 passed, 5 skipped (1300). Tests: 4 failed, 11576 passed, 20 skipped.

- `tracked-imports`: the new files were not in git yet; 2/2 pass once they are staged.
- with base's vitest.config.ts: architecture/build-release/server-package-contents.test.ts: 5 skipped
- with base's vitest.config.ts: architecture/others/node-access-boundaries.test.ts: 3 passed, 1 failed
- with base's vitest.config.ts: unit/computers/computer-agent-kept.test.ts: 20 passed, 1 failed
- with base's vitest.config.ts: unit/computers/computer-kept.test.ts: 27 passed, 1 failed
- with the trial's: architecture/build-release/server-package-contents.test.ts: 5 skipped
- with the trial's: architecture/others/node-access-boundaries.test.ts: 3 passed, 1 failed
- with the trial's: unit/computers/computer-agent-kept.test.ts: 20 passed, 1 failed
- with the trial's: unit/computers/computer-kept.test.ts: 27 passed, 1 failed

The four are known: NAS-86 (FU-912-04), folder permissions as root, and `npm pack` output over 1 MiB in a built checkout.

## Static checks

- `pnpm typecheck`: PASS, production 0, tests 773 in 265 files (the baseline).
- `tsc -p tsconfig.tests.json --noUnusedLocals --noUnusedParameters`: nothing in a touched file.
- `tracked-imports.test.ts` 2/2, `e2e-node-credential-paths.test.ts` 4/4.
