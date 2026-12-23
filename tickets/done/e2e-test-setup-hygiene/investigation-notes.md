# Investigation Notes · autobyteus-151 · e2e-test-setup-hygiene

## Initial Request And Clarifications

- Task **autobyteus-151**, "E2E and unit test setup hygiene from autobyteus-149", from /project_task_manager. It carries FU-001 (A), FU-002 (B) and FU-005 (C) of autobyteus-149. "Test setup only; no production code; no assertion changed, weakened or skipped." "If A turns up tests that currently depend on a real-network answer, report them instead of faking one."
- The user asked what the Task is and how it stops tests from quietly using the internet, and whether that is common practice and keeps test quality. The plan told to him: block outside requests by default and name the site; remember each refusal and fail the test file; tell the tests they run on an ordinary user's computer. He approved it (2026-12-21).
- 2026-12-22, Project Task Manager: repair both suites that fail on `personal` here too, with the same limits.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/e2e-test-setup-hygiene`, branch `codex/e2e-test-setup-hygiene`, created right after `git fetch origin personal`, fast-forwarded to `85b4d80282`.

## Host

Linux arm64 container that is an AutoByteus image (`/opt/autobyteus/system-level` exists), running as root. All e2e runs were under `env -i` with an empty HOME.

## Evidence

Paths are under `autobyteus-server-ts/` unless they start elsewhere.

| ID | Finding | Source |
| --- | --- | --- |
| E1 | Twelve e2e stand-ins pass each request they do not answer to the `fetch` they found: `helpers/agent-runtimes-e2e-harness.ts` `installVendorSourceStub` (nine suites and one node helper) and eleven suites with their own. All keep `globalThis.fetch` as it was when they were installed. Others already refuse unknown requests. | `git grep -nE "realFetch|originalFetch" -- tests/e2e` |
| E2 | `tests/setup/` files run before each test file. `test-launch-credential.ts` already uses that to make the `fetch` a test keeps the one that attaches the owner credential. | `vitest.config.ts`; `tests/setup/test-launch-credential.ts:14–19` |
| E3 | Outside requests recorded on base with a recorder at that same place (evidence/SD-02): the runtime and account suites reached npm, nodejs.org, x.ai and Antigravity hosts because the server acted as an image node. Two other files did, on every host: E5, E6. | evidence/SD-02 |
| E4 | On this host `agent-runtimes-graphql` (9 of 15), `agent-runtimes-running-agents` (1 of 4) and `runtime-account-switch-restart-built-server` (1 of 1) fail on base for the same reason. The node policy reads the marker once per process with `fs.existsSync`, its only reader. In-process servers ran the image's updates: after 60 s they install real runtimes into the test's data folder. | `src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.ts:5`, `:37–38`; evidence/SD-02 |
| E5 | **Reported, as the Task asks:** `autobyteus-anthropic-stored-config-edit-launch` sent `POST https://api.anthropic.com/v1/messages/count_tokens` with its synthetic key (the usage check of a saved key) and got Anthropic's real answer. No assertion depends on it: with the request failing, 7 of 7 pass. | `src/llm-management/provider-usage/anthropic-provider-usage.ts:7` |
| E6 | `peer-host-refused` reaches its own server as `http://lvh.me`, a public name that resolves to 127.0.0.1, on purpose. | `tests/e2e/remote-collaboration/peer-host-refused.e2e.test.ts:8–10` |
| E7 | Four files pin the node policy: three e2e suites with `tests/helpers/user-install-node-facts.ts` and `update-notifications-schema.test.ts` in its own form. `agent-runtimes-resolver.test.ts` switches the install mode per case, a different need. `agent-runtime-node-policy.test.ts:37–39` compares the policy with `fs.existsSync` of the marker, so it holds when that call says "absent". | `git grep -n agent-runtime-node-policy -- tests` |
| E8 | Seven suites, not ten, repeat the vault setup: `mcp-runtime-tool-matrix`, `mcp-http-auth-agent-tool-call`, `available-agent-runtimes-graphql`, `agy-skill-definition-changes-transport`, `github-private-repository-graphql`, `agent-runtime-update-notifications`, `github-credential-proxy-runtime-shells`. Four open the vault after the server starts; a real server opens it before (`src/server-runtime.ts:174–177`). Three others differ: `custom-provider-model-metadata` and `model-metadata-provenance` use a database a built server made, and `qwen-configuration-lifecycle` opens it in a child script. | `git grep -n "SecretVaultRuntime().initialize" -- tests/e2e` |
| E9 | With the AGY gate, `agy-failure-transport` (14), `agy-interrupt-resend-transport` (1) and `agy-native-image-multi-artifact-preview` (1) fail on base and with the change. The first two are recorded as outdated Team and Org stream expectations. | `tickets/done/turn-failure-error-and-continue/follow-ups.md` FU-007, FU-016; evidence/SD-03 |
| E10 | `standalone-error-termination-lifecycle` 2 of 2 fail on every host. Its fake lifecycle service has `terminateCollaborationRoot`, which no code calls; since `08b4565549` the service calls `terminateAsOwner`. | `src/agent-execution/services/agent-run-service.ts:190`; `standalone-agent-run-lifecycle-service.ts:157–172` |
| E11 | `model-metadata-provenance-graphql` fails in `beforeAll` with `SECRET_CONSUMER_NOT_AUTHORIZED`. Since autobyteus-779 (`deafd36340`) provider keys are saved only through the node's keyrings. | the suite's `:111` on base |
| E12 | With the trial (evidence/SD-01-trial.diff): evidence/SD-03. Every file touched passes; nothing goes outside; AC-001's removed answer fails the file and names the host. In that run the product turned the refusal into "no version", so without REQ-002 only a count assertion would have shown it. | evidence/SD-03 |
| E13 | `pnpm test:unit` with the trial: 1,290 files pass, 5 fail. Four fail the same with base's `vitest.config.ts`: `node-access-boundaries` (NAS-86, known as FU-912-04), `computer-kept` and `computer-agent-kept` (folder permissions do not stop root), `server-package-contents` (known; FU-004). The fifth, `tracked-imports`, only reports that the new files are not yet in git. | evidence/SD-03 |
| E14 | `pnpm typecheck` with the trial: PASS, production 0, tests 773 in 265 (the baseline). No unused name in a touched file. | evidence/SD-03 |
| E15 | E2E gates are `RUN_<name>=1`, with one exception, `SEARCH_MEMORY_LIVE_E2E=<runtime>`. | `git grep -hoE "RUN_[A-Z0-9_]+" -- tests/e2e`; `search-memory-default-tool-live.e2e.test.ts:76` |
| E16 | An install with `--ignore-scripts` leaves `node-pty` unbuilt and the sign-in tests time out ("Timed out waiting for interactive prompt"). `pnpm -C autobyteus-ts rebuild node-pty --pending=false` builds it; done in this worktree. | this worktree |

| E17 | (SR-003, AR-001) Of the `RUN_*` gates under `tests/e2e`, 31 belong to suites whose models and providers are all scripted here. One more, `RUN_CODEX_PROVIDER_RESTORE`, is scripted or live by its value. The first design listed two. | evidence/SD-04, evidence/AR-02 |
| E18 | (SR-003, AR-002) `openFixtureKeyrings` threw whenever a shared vault was selected, so it only ever opened the node's own vault. Three suites cleared the selection first, only to avoid that refusal: `-edit-launch`, `-resume` and `autobyteus-native-tool-search`. The header of `deepseek-harness-scripted-provider` says it skips when a vault is selected; no code does. A real server also turns off the key source of its environment before it opens the vault. | `tests/e2e/helpers/test-keyrings.ts` on base; `src/server-runtime.ts:54` |

## Cause

The stand-ins are right to pass the test's own requests on, but "everything else" includes the internet, and nothing below them says no. On an image host the tests take the host's marker as the node's own fact, so the server does what an image node does. Both are properties of the test process, not of one suite, so each per-suite repair (autobyteus-149's pins) leaves the next suite open. The two failing suites keep setup for interfaces that have changed.
