# Test Catalog

Every test of this repository belongs to one group below. A group is one product feature; its folders hold only its
tests. `others` holds the checks that read the whole code base and runs on every ticket. TESTING.md ("Choosing the
path", "Using the test catalog") says how a ticket uses this catalog and where each role records its plan.

## How to use

- **Pick groups.** Read the ticket's requirements and design, then this catalog. Pick every group whose feature the
  change touches, and every group that "Changes that reach other features" names for this kind of change. Then search
  all tests for every name the change removes or renames and every changed owner; a test the search finds is a
  candidate whatever its group.
- **List and run their tests.** `pnpm test-catalog:files <group>...` prints each picked group's test files under their
  layer key; TESTING.md "Test layers" gives the command of each key.
- **Keep it true.** `pnpm check:test-catalog` (seconds) refuses a test file that no folder line covers, and every
  malformed line or group. A new test goes into its group's folder, with a name that says what it proves; a new feature
  gets a new group in the same ticket. Each time you add, change or move a test, evaluate its group: does it still hold
  exactly one feature? If not, split, merge, rename or move in the same ticket (TESTING.md, "Keeping the catalog true").

**A test file** is any of these, outside `tickets/` and any `/tickets/` folder: a `*.test.*` or `*.spec.*` file
(`js`, `jsx`, `ts`, `tsx`, `mjs`, `mts`); a `*.type-test.ts` (compiled by its package's `test`); a `*.node-test.mjs`
(`node:test`); a `.mjs` under `autobyteus-web/tests/e2e/` outside `fixtures/` and `helpers/` (a browser probe or a
phone case module); a `test_*.py`; a `*_test.go`; a `*Tests.swift` under `autobyteus-ios/` (XCTest); a `*Test.kt` under
`autobyteus-android/app/src/test/` or `autobyteus-android/app/src/androidTest/` (JUnit).

**The format** of each group, under `## Groups`:

```markdown
### `<id>`: <title>
- Proves: <what its tests prove>
- Needed when: <which changes need it>
- Code: <where the feature's code lives>
- Folders:
  - `<repository-relative folder>/`
```

- A group id holds only `a-z`, `0-9` and `-`, and is unique. Every group has at least one folder line.
- A folder line names an existing folder, ending in `/`, and covers every test file under it, sub-folders included. All
  of those tests belong to its group, and it covers at least one.
- **Lines never nest.** A folder whose sub-folders hold tests of different groups gets no line and keeps no test file of
  its own: its tests sit in one sub-folder per group (`<folder>/<group>/`). A test added straight into such a folder
  is refused by the check; move it into its group's sub-folder, or into a folder with a line.

## Changes that reach other features

Most changes need only their own feature's groups. These kinds of change also reach the
groups listed, because tests there build, assert or read the changed thing:

1. **A required input of a server owner** (a manager, supervisor, root run, host or delivery
   class, its factory or its options) is added, removed or now enforced: every group whose
   tests construct that owner. Typically `agent-runs`, `teams`, `orgs`, `collaboration`,
   `app-runtime` (standalone application hosts, application orchestration), `run-history`.
   For Codex thread configuration include `running-agent-updates`: mid-run workspace skill tests also build it.
2. **The tools a run gets** (exposure rules, default or platform-given tools, collaboration
   tools): every runtime group (`*-runtime`), `agent-tools`, `mcp-and-tool-lists`, `running-agent-updates`, `collaboration`, `projects`,
   `app-runtime`; tests assert exact tool lists.
3. **A behavior removed or replaced** (a limit, refusal, status, error code, default, route,
   or the shape of a field): every group with a test that asserts the old behavior. For a
   Settings section rename include `app-pages`: an application's required-extensions notice links to Settings.
4. **Run status, turn ends, stop or failure** (what a run reports when it ends, fails or is
   stopped): `agent-runs`, `streaming`, `run-history`, `run-list`, `teams`, `orgs`, `collaboration`,
   `app-runtime` (application run status, host sessions), `phone`, `conversation-view`.
5. **Shared GraphQL types, schema documents or API plumbing**: every group whose server or
   web tests use those types (definitions, packages, projects, run files, runtimes).
6. **Where data is stored or who owns it**: every read path: `run-history`, `projects`,
   `user-files`, `collaboration`, `context-files`, `phone`, plus `migrations`.
7. **Shared test infrastructure** (server e2e helpers, `test-support`, the browser-probe
   fixtures and mocks in `autobyteus-web/tests/e2e`): every group with tests built on it.
   A change to the web probe fixture reaches every probe.
8. **A runtime's system prompt**: every runtime group (`*-runtime`) and `agent-runs`.
9. **Startup order, migrations run at start, or the server composition**: `server-lifecycle`,
   `migrations`, `projects`, `nodes` and `remote-collaboration` (startup e2e), `app-runtime`.
10. **Runtime availability, registration or readiness**: `runtime-availability`,
    `agent-runtimes-page` (it shows the same readings), every runtime group (`*-runtime`),
    `app-config` (launch readiness), and `runtime-accounts` when it changes how a sign-in is read
    or an account is chosen.

## Groups

### `autobyteus-runtime`: AutoByteus native runtime
- Proves: The native agent runtime in the server: turns, tools, long turns, output limits, prompt caching, native tool search.
- Needed when: Changes to the native runtime, its server backend, or autobyteus-ts behaviour it exposes.
- Code: `autobyteus-server-ts/src/agent-execution/backends/autobyteus`; autobyteus-ts (as the native runtime uses it)
- Folders:
  - `autobyteus-server-ts/tests/e2e/applications/autobyteus-runtime/`
  - `autobyteus-server-ts/tests/e2e/runtime/autobyteus-runtime/`
  - `autobyteus-server-ts/tests/integration/agent-execution/autobyteus-runtime/`
  - `autobyteus-server-ts/tests/unit/agent-execution/backends/autobyteus/`

### `codex-runtime`: Codex runtime
- Proves: The Codex app-server runtime: sign-in, turns, interrupts, compaction, history titles, teams on Codex, its app-server client and its settings.
- Needed when: Changes to Codex integration or anything all runtimes share that Codex implements.
- Code: `autobyteus-server-ts/src/agent-execution/backends/codex`; `autobyteus-server-ts/src/runtime-management/codex`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/codex-runtime/`
  - `autobyteus-server-ts/tests/integration/agent-execution/codex-runtime/`
  - `autobyteus-server-ts/tests/integration/runtime-execution/`
  - `autobyteus-server-ts/tests/integration/runtime-management/codex/`
  - `autobyteus-server-ts/tests/integration/services/codex-runtime/`
  - `autobyteus-server-ts/tests/unit/agent-execution/backends/codex/`
  - `autobyteus-server-ts/tests/unit/runtime-management/codex/`
  - `autobyteus-web/components/settings/__tests__/codex-runtime/`
  - `autobyteus-web/tests/e2e/codex-runtime/`
  - `autobyteus-web/tests/integration/codex-runtime/`

### `claude-runtime`: Claude Agent SDK runtime
- Proves: The Claude runtime: sessions, streaming, interrupts, self-started turns, monitor tool, teams on Claude, its SDK client and its settings.
- Needed when: Changes to Claude integration or shared runtime behaviour.
- Code: `autobyteus-server-ts/src/agent-execution/backends/claude`; `autobyteus-server-ts/src/runtime-management/claude`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/claude-runtime/`
  - `autobyteus-server-ts/tests/integration/agent-execution/claude-runtime/`
  - `autobyteus-server-ts/tests/integration/runtime-management/claude/`
  - `autobyteus-server-ts/tests/integration/services/claude-runtime/`
  - `autobyteus-server-ts/tests/unit/agent-execution/backends/claude/`
  - `autobyteus-server-ts/tests/unit/agent-execution/input/claude-runtime/`
  - `autobyteus-server-ts/tests/unit/runtime-management/claude/`
  - `autobyteus-web/components/settings/__tests__/claude-runtime/`

### `antigravity-runtime`: Antigravity (AGY) runtime
- Proves: The AGY runtime: its CLI, transport, tools, skills, images, compaction rotation, failures, teams on AGY.
- Needed when: Changes to AGY integration or shared runtime behaviour.
- Code: `autobyteus-server-ts/src/agent-execution/backends/antigravity`; `autobyteus-server-ts/src/runtime-management/antigravity-*.ts`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/antigravity-runtime/`
  - `autobyteus-server-ts/tests/unit/agent-execution/backends/antigravity/`
  - `autobyteus-server-ts/tests/unit/runtime-management/antigravity/`
  - `autobyteus-web/tests/e2e/antigravity-runtime/`

### `acp-runtime`: ACP runtime protocol
- Proves: The Agent Client Protocol layer that the ACP-based runtimes share: the connection, agent capabilities, sessions, self-started turns, tool calls.
- Needed when: Changes to the ACP layer, or to a runtime built on it.
- Code: `autobyteus-server-ts/src/agent-execution/backends/acp`; `autobyteus-server-ts/src/runtime-management/acp`
- Folders:
  - `autobyteus-server-ts/tests/unit/agent-execution/backends/acp/`
  - `autobyteus-server-ts/tests/unit/runtime-management/acp/`

### `grok-runtime`: Grok Build runtime
- Proves: The Grok Build runtime: live runtime, launch profile, usage limits, replay, compaction and real stable and unified agents against a local model (see the header of `grok-build-real-versions.e2e.test.ts`).
- Needed when: Changes to Grok integration, offered versions or channels, or shared runtime behaviour.
- Code: `autobyteus-server-ts/src/agent-execution/backends/grok`; `autobyteus-server-ts/src/runtime-management/grok`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/grok-runtime/`
  - `autobyteus-server-ts/tests/unit/agent-execution/backends/grok/`
  - `autobyteus-server-ts/tests/unit/runtime-management/grok/`
  - `autobyteus-web/utils/__tests__/grok-runtime/`

### `deepseek-runtime`: DeepSeek harness runtime
- Proves: The DeepSeek harness runtime, standalone and in collaboration.
- Needed when: Changes to the DeepSeek harness or shared runtime behaviour.
- Code: `autobyteus-server-ts/src/agent-execution/backends/deepseek-harness`; `autobyteus-server-ts/src/runtime-management/deepseek-harness`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/deepseek-runtime/`
  - `autobyteus-server-ts/tests/unit/agent-execution/backends/deepseek-harness/`
  - `autobyteus-server-ts/tests/unit/runtime-management/deepseek-harness/`
  - `autobyteus-web/utils/__tests__/deepseek-runtime/`

### `runtime-availability`: Runtimes: availability, sign-in and models
- Proves: What can run on a node now, asked the same way of every runtime: which runtimes are installed and signed in, read from each runtime within its time bounds, the models and usage limits they report, and whether a launch can use them.
- Needed when: Adding a runtime, or changing availability, how a runtime's version, sign-in, models or usage limits are read, or the launch check; for the CLI, sign-in or client of one runtime pick that runtime's group.
- Code: `autobyteus-server-ts/src/available-agent-runtimes`; `autobyteus-server-ts/src/launch-preferences`; `autobyteus-server-ts/src/runtime-management` (its own files, and `strategies`, `usage-limits`, `runtime-version.ts` and `runtime-command-runner.ts` in `agent-runtimes`); `autobyteus-web/components/settings/model-routing/AgentRuntimesNowSection.vue`; `autobyteus-web/stores/runtimeAvailabilityStore.ts`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/runtime-availability/`
  - `autobyteus-server-ts/tests/unit/agent-tools/agent-runtimes/runtime-availability/`
  - `autobyteus-server-ts/tests/unit/available-agent-runtimes/`
  - `autobyteus-server-ts/tests/unit/launch-preferences/`
  - `autobyteus-server-ts/tests/unit/runtime-management/runtime-availability/`
  - `autobyteus-web/components/settings/model-routing/__tests__/runtime-availability/`
  - `autobyteus-web/stores/__tests__/runtime-availability/`
  - `autobyteus-web/tests/e2e/runtime-availability/`

### `agent-runtimes-page`: Agent Runtimes page
- Proves: Settings → Agent Runtimes: each runtime's row and its checks, and the row's actions (Sign in, Update, channel switch) with their terminal, progress and refusals.
- Needed when: Changes to that page, its GraphQL API, its status service, or the vendor processes it runs; pick `runtime-installs` too for how an update installs, `runtime-accounts` for its accounts.
- Code: `autobyteus-server-ts/src/runtime-management/agent-runtimes` (the status service, vendor processes and sign-in terminal); `autobyteus-server-ts/src/api/graphql/types/agent-runtimes.ts`; `autobyteus-web/components/settings/agent-runtimes`; `autobyteus-web/composables/settings/useAgentRuntimes.ts`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/agent-runtimes-page/`
  - `autobyteus-server-ts/tests/unit/api/graphql/agent-runtimes-page/`
  - `autobyteus-server-ts/tests/unit/runtime-management/agent-runtimes/`
  - `autobyteus-web/components/settings/agent-runtimes/`
  - `autobyteus-web/composables/settings/`
  - `autobyteus-web/tests/e2e/agent-runtimes-page/`

### `runtime-accounts`: Runtime accounts
- Proves: Several accounts per runtime, their sign-ins, Switch, and what running agents, teams and applications do at a Switch.
- Needed when: Changes to accounts, signing in to one, or switching; pick `restart-resume` too when the stops or continuations change.
- Code: `autobyteus-server-ts/src/runtime-management/runtime-accounts`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/runtime-accounts/`
  - `autobyteus-server-ts/tests/unit/agent-tools/agent-runtimes/runtime-accounts/`
  - `autobyteus-server-ts/tests/unit/runtime-management/runtime-accounts/`
  - `autobyteus-web/components/settings/__tests__/runtime-accounts/`
  - `autobyteus-web/tests/e2e/runtime-accounts/`

### `runtime-installs`: Runtime installs and updates
- Proves: Installing and updating the agent runtimes, version order, the update offer, and a node's own installs (store, shims, rollback, the automatic switch; on a real image node in the gated `agent-runtime-node-installs-container.e2e.test.ts`).
- Needed when: Changes to how runtimes are installed or updated, or to the image's agent runtimes.
- Code: `autobyteus-server-ts/src/runtime-management/agent-runtime-installs`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/runtime-installs/`
  - `autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/`

### `runtime-switch`: Runtime switch and handover
- Proves: Switching a run's or team members' runtime and model, handover notices, switch-back.
- Needed when: Changes to switching runtimes or models on a run.
- Code: `autobyteus-server-ts/src/runtime-handover-notices`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/runtime-switch/`
  - `autobyteus-server-ts/tests/unit/agent-collaboration/runtime-switch/`
  - `autobyteus-server-ts/tests/unit/agent-execution/domain/runtime-switch/`
  - `autobyteus-server-ts/tests/unit/agent-execution/runtime-switch/`
  - `autobyteus-server-ts/tests/unit/agent-team-execution/runtime-switch/`
  - `autobyteus-server-ts/tests/unit/runtime-handover-notices/`
  - `autobyteus-server-ts/tests/unit/standalone-agent-run-root/runtime-switch/`
  - `autobyteus-web/components/conversation/__tests__/runtime-switch/`
  - `autobyteus-web/tests/e2e/runtime-switch/`

### `agent-runs`: Agent runs: lifecycle
- Proves: Starting, sending to, stopping, interrupting and failing an agent run; run events; turn failures; standalone runs.
- Needed when: Changes to how a run starts, receives messages, ends or fails.
- Code: `autobyteus-server-ts/src/run-events`; `autobyteus-server-ts/src/standalone-agent-run-root`; autobyteus-web/{components,services,composables,utils,stores}/ named eventmonitor, rootexecution, runcontinuation, runinterrupt, runopen, runstatus; autobyteus-server-ts/src/agent-execution (outside backends/<runtime>); `autobyteus-server-ts/src/agent-execution/backends/shared`; `autobyteus-web/services/{runOpen,runStatus,runInterrupt,runContinuation,eventMonitor,rootExecution}`
- Folders:
  - `autobyteus-server-ts/tests/e2e/agent-run/`
  - `autobyteus-server-ts/tests/e2e/agent/`
  - `autobyteus-server-ts/tests/e2e/projects/agent-runs/`
  - `autobyteus-server-ts/tests/e2e/run-events/`
  - `autobyteus-server-ts/tests/e2e/runtime/agent-runs/`
  - `autobyteus-server-ts/tests/integration/agent-execution/agent-runs/`
  - `autobyteus-server-ts/tests/integration/agent/`
  - `autobyteus-server-ts/tests/unit/agent-execution/agent-runs/`
  - `autobyteus-server-ts/tests/unit/agent-execution/backends/shared/agent-runs/`
  - `autobyteus-server-ts/tests/unit/agent-execution/domain/agent-runs/`
  - `autobyteus-server-ts/tests/unit/agent-execution/events/agent-runs/`
  - `autobyteus-server-ts/tests/unit/agent-execution/input/agent-runs/`
  - `autobyteus-server-ts/tests/unit/agent-execution/prompt/agent-runs/`
  - `autobyteus-server-ts/tests/unit/agent-execution/runtime/`
  - `autobyteus-server-ts/tests/unit/agent-execution/services/`
  - `autobyteus-server-ts/tests/unit/agent-execution/shared/agent-runs/`
  - `autobyteus-server-ts/tests/unit/agent-execution/turn-failures/`
  - `autobyteus-server-ts/tests/unit/api/graphql/types/agent-runs/`
  - `autobyteus-server-ts/tests/unit/run-events/`
  - `autobyteus-server-ts/tests/unit/standalone-agent-run-root/agent-runs/`
  - `autobyteus-web/components/workspace/agent/__tests__/agent-runs/`
  - `autobyteus-web/services/eventMonitor/__tests__/agent-runs/`
  - `autobyteus-web/services/rootExecution/`
  - `autobyteus-web/services/runContinuation/`
  - `autobyteus-web/services/runInterrupt/`
  - `autobyteus-web/services/runOpen/`
  - `autobyteus-web/services/runStatus/`
  - `autobyteus-web/stores/__tests__/agent-runs/`
  - `autobyteus-web/tests/e2e/agent-runs/`
  - `autobyteus-web/types/agent/__tests__/agent-runs/`
  - `autobyteus-web/utils/__tests__/agent-runs/`

### `streaming`: Live run streaming
- Proves: The server's run streams and the web's live stream handling: event mapping, ordering, followers, reconnect, hydration.
- Needed when: Changes to what a run streams to the window or how the window applies it.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named agentstreaming, livestreamlifecycle, runhydration; `autobyteus-server-ts/src/services/agent-streaming`; `autobyteus-web/services/{agentStreaming,liveStreamLifecycle,runHydration}`
- Folders:
  - `autobyteus-server-ts/tests/e2e/projects/streaming/`
  - `autobyteus-server-ts/tests/unit/services/agent-streaming/streaming/`
  - `autobyteus-web/demo/__tests__/streaming/`
  - `autobyteus-web/services/agentStreaming/`
  - `autobyteus-web/services/liveStreamLifecycle/`
  - `autobyteus-web/services/runHydration/`
  - `autobyteus-web/stores/__tests__/streaming/`
  - `autobyteus-web/tests/e2e/streaming/`

### `conversation-view`: Conversation view
- Proves: How a run's conversation renders: messages, markdown, code, math, tool cards, response blocks, activity rows.
- Needed when: Changes to how messages or tool calls look in the conversation.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named activity, chat, conversation, highlighting, progress, text, tools
- Folders:
  - `autobyteus-web/components/chat/__tests__/conversation-view/`
  - `autobyteus-web/components/conversation/__tests__/conversation-view/`
  - `autobyteus-web/components/conversation/segments/`
  - `autobyteus-web/components/progress/__tests__/conversation-view/`
  - `autobyteus-web/components/tools/__tests__/conversation-view/`
  - `autobyteus-web/components/workspace/__tests__/`
  - `autobyteus-web/components/workspace/agent/__tests__/conversation-view/`
  - `autobyteus-web/composables/__tests__/conversation-view/`
  - `autobyteus-web/composables/chat/__tests__/conversation-view/`
  - `autobyteus-web/services/__tests__/conversation-view/`
  - `autobyteus-web/services/chat/`
  - `autobyteus-web/stores/__tests__/conversation-view/`
  - `autobyteus-web/tests/e2e/conversation-view/`
  - `autobyteus-web/utils/__tests__/conversation-view/`
  - `autobyteus-web/utils/activity/`
  - `autobyteus-web/utils/highlighting/`
  - `autobyteus-web/utils/text/`

### `composer`: Composer and input
- Proves: The message composer: drafts, mentions, menus, attachments in the composer, voice input, send delivery.
- Needed when: Changes to typing, sending or drafting a message.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named agentinput, runsubmission, voiceinput
- Folders:
  - `autobyteus-web/components/agentInput/`
  - `autobyteus-web/components/chat/__tests__/composer/`
  - `autobyteus-web/components/voiceInput/`
  - `autobyteus-web/composables/__tests__/composer/`
  - `autobyteus-web/composables/agentInput/`
  - `autobyteus-web/composables/voiceInput/`
  - `autobyteus-web/services/runSubmission/`
  - `autobyteus-web/stores/__tests__/composer/`
  - `autobyteus-web/tests/e2e/__tests__/composer/`
  - `autobyteus-web/tests/e2e/composer/`
  - `autobyteus-web/utils/__tests__/composer/`

### `run-settings`: Run settings and model choice
- Proves: Launch settings, model selection and model config, existing-run config edits, run settings panels.
- Needed when: Changes to how a run's model or settings are chosen or edited.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named launch-config, run-settings, runconfigediting, runsettings
- Folders:
  - `autobyteus-server-ts/tests/e2e/run-settings/`
  - `autobyteus-web/components/chat/__tests__/run-settings/`
  - `autobyteus-web/components/launch-config/`
  - `autobyteus-web/components/run-settings/`
  - `autobyteus-web/components/workspace/config/`
  - `autobyteus-web/composables/__tests__/run-settings/`
  - `autobyteus-web/composables/chat/__tests__/run-settings/`
  - `autobyteus-web/composables/runSettings/`
  - `autobyteus-web/services/runConfigEditing/`
  - `autobyteus-web/stores/__tests__/run-settings/`
  - `autobyteus-web/tests/e2e/run-settings/`
  - `autobyteus-web/types/agent/__tests__/run-settings/`
  - `autobyteus-web/utils/__tests__/run-settings/`
  - `autobyteus-web/utils/chat/`
  - `autobyteus-web/utils/runSettings/`

### `background-tasks`: Background tasks
- Proves: Background tasks of agents: status, counts, panel, notices, delegated background tasks.
- Needed when: Changes to background tasks or their display.
- Code: `autobyteus-server-ts/src/background-task-notices`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/background-tasks/`
  - `autobyteus-server-ts/tests/integration/background-task-notices/`
  - `autobyteus-server-ts/tests/unit/agent-execution/background-tasks/`
  - `autobyteus-server-ts/tests/unit/agent-execution/domain/background-tasks/`
  - `autobyteus-server-ts/tests/unit/api/graphql/background-tasks/`
  - `autobyteus-web/components/progress/__tests__/background-tasks/`
  - `autobyteus-web/composables/__tests__/background-tasks/`
  - `autobyteus-web/stores/__tests__/background-tasks/`
  - `autobyteus-web/tests/e2e/background-tasks/`
  - `autobyteus-web/utils/__tests__/background-tasks/`

### `compaction`: Context compaction
- Proves: Compaction of a run's context: gates, rotation, cache reuse, token reading, compaction cards.
- Needed when: Changes to compaction or its display.
- Code: see its folders
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/compaction/`
  - `autobyteus-server-ts/tests/e2e/secret-management/compaction/`
  - `autobyteus-server-ts/tests/unit/agent-execution/compaction/`
  - `autobyteus-web/components/progress/__tests__/compaction/`
  - `autobyteus-web/components/settings/__tests__/compaction/`
  - `autobyteus-web/components/workspace/agent/__tests__/compaction/`
  - `autobyteus-web/services/eventMonitor/__tests__/compaction/`
  - `autobyteus-web/stores/__tests__/compaction/`

### `token-usage`: Token usage and meter
- Proves: Token usage records, statistics, analytics, token meter and throughput.
- Needed when: Changes to token counting or the token views.
- Code: `autobyteus-server-ts/src/token-usage`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/token-usage/`
  - `autobyteus-server-ts/tests/e2e/token-usage/`
  - `autobyteus-server-ts/tests/integration/token-usage/`
  - `autobyteus-server-ts/tests/unit/agent-customization/processors/persistence/`
  - `autobyteus-server-ts/tests/unit/agent-execution/domain/token-usage/`
  - `autobyteus-server-ts/tests/unit/agent-execution/events/token-usage/`
  - `autobyteus-server-ts/tests/unit/token-usage/`
  - `autobyteus-web/components/settings/__tests__/token-usage/`
  - `autobyteus-web/components/settings/token-usage/`
  - `autobyteus-web/components/workspace/usage/`
  - `autobyteus-web/composables/__tests__/token-usage/`
  - `autobyteus-web/stores/__tests__/token-usage/`
  - `autobyteus-web/tests/e2e/token-usage/`

### `user-action-requests`: Asking the user in an agent's chat
- Proves: Tool selection, asking, replacing and closing requests, the list feed, recommendations, reviews, answer messages and the form.
- Needed when: Changes to `request_user_action`, waiting for user input, sending answers or marking waiting agents.
- Code: `autobyteus-server-ts/src/{agent-tools/user-action,user-action-requests}`; `autobyteus-web/{components/conversation/userAction,components/userAction,composables/userActionRequests,services/userActionRequests,utils/userActionRequests}`; the user action stores
- Folders:
  - `autobyteus-server-ts/tests/e2e/user-action-requests/`
  - `autobyteus-server-ts/tests/unit/user-action-requests/`
  - `autobyteus-web/stores/__tests__/user-action-requests/`
  - `autobyteus-web/tests/e2e/user-action-requests/`

### `agent-tools`: Agent tools: host and shared rules
- Proves: How the server gives agents its tools: the tool host and sessions, results, long command limits, the browser tools.
- Needed when: Changes to the tool host, to the form of tool results or to the browser tools. A tool of one feature is in that feature's group.
- Code: `autobyteus-server-ts/src/agent-tools/{browser,mcp,search}`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/agent-tools/`
  - `autobyteus-server-ts/tests/e2e/tools/`
  - `autobyteus-server-ts/tests/integration/agent-tools/`
  - `autobyteus-server-ts/tests/unit/agent-tools/browser/`
  - `autobyteus-server-ts/tests/unit/agent-tools/mcp/`

### `mcp-and-tool-lists`: MCP and tool lists
- Proves: MCP servers and gateway, and the list of tools the user manages.
- Needed when: Changes to MCP or tool management; for the tools of a running agent pick `running-agent-updates`.
- Code: `autobyteus-server-ts/src/mcp-gateway`; `autobyteus-server-ts/src/mcp-server-management`; autobyteus-web/{components,services,composables,utils,stores}/ named mcp
- Folders:
  - `autobyteus-server-ts/tests/e2e/mcp/`
  - `autobyteus-server-ts/tests/e2e/runtime/mcp-and-tool-lists/`
  - `autobyteus-server-ts/tests/e2e/tool-management/`
  - `autobyteus-server-ts/tests/integration/mcp-gateway/`
  - `autobyteus-server-ts/tests/integration/mcp-server-management/`
  - `autobyteus-server-ts/tests/unit/api/graphql/converters/mcp-and-tool-lists/`
  - `autobyteus-server-ts/tests/unit/mcp-gateway/`
  - `autobyteus-server-ts/tests/unit/mcp-server-management/`
  - `autobyteus-web/components/tools/__tests__/mcp-and-tool-lists/`
  - `autobyteus-web/stores/__tests__/mcp-and-tool-lists/`
  - `autobyteus-web/utils/mcp/`

### `running-agent-updates`: Running agents: skill and tool updates
- Proves: What a running agent gets and is told when its skills or its tool list change: noticing the change, all eligible notices with the next input, the new tools on every runtime, after a restart.
- Needed when: Changes to skill update notices, tool list updates, or how a runtime takes a new tool list.
- Code: `autobyteus-server-ts/src/skill-update-notices`; `autobyteus-server-ts/src/tool-list-updates`; `autobyteus-server-ts/src/compositions/platform-notice-sources.ts`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/running-agent-updates/`
  - `autobyteus-server-ts/tests/integration/skill-update-notices/`
  - `autobyteus-server-ts/tests/integration/tool-list-updates/`
  - `autobyteus-server-ts/tests/unit/agent-execution/backends/running-agent-updates/`
  - `autobyteus-server-ts/tests/unit/agent-execution/running-agent-updates/`
  - `autobyteus-server-ts/tests/unit/skill-update-notices/`
  - `autobyteus-server-ts/tests/unit/tool-list-updates/`
  - `autobyteus-web/tests/e2e/running-agent-updates/`

### `skills`: Skills
- Proves: Skill definitions, sources, linking, on-demand loading.
- Needed when: Changes to skills; for what running agents are told pick `running-agent-updates`.
- Code: `autobyteus-server-ts/src/skills`; autobyteus-web/{components,services,composables,utils,stores}/ named skills; `autobyteus-ts/src/skills`
- Folders:
  - `autobyteus-server-ts/tests/e2e/runtime/skills/`
  - `autobyteus-server-ts/tests/e2e/skills/`
  - `autobyteus-server-ts/tests/integration/skills/`
  - `autobyteus-server-ts/tests/unit/agent-execution/backends/shared/skills/`
  - `autobyteus-server-ts/tests/unit/agent-execution/backends/skills/`
  - `autobyteus-server-ts/tests/unit/api/graphql/errors/`
  - `autobyteus-server-ts/tests/unit/skills/`
  - `autobyteus-web/components/skills/`
  - `autobyteus-web/composables/chat/__tests__/skills/`
  - `autobyteus-web/pages/__tests__/skills/`
  - `autobyteus-web/stores/__tests__/skills/`
  - `autobyteus-web/tests/e2e/skills/`
  - `autobyteus-web/utils/skills/`
  - `autobyteus-ts/tests/unit/skills/`
  - `autobyteus-ts/tests/integration/skills/`

### `memory`: Agent memory
- Proves: Agent memory, semantic memory, memory search, the memory views and journal store.
- Needed when: Changes to memory or its views.
- Code: `autobyteus-server-ts/src/agent-tools/memory`; `autobyteus-server-ts/src/agent-episodic-catalog`; `autobyteus-server-ts/src/agent-memory`; `autobyteus-server-ts/src/memory-search`; autobyteus-web/{components,services,composables,utils,stores}/ named memory
- Folders:
  - `autobyteus-server-ts/tests/e2e/memory/memory/`
  - `autobyteus-server-ts/tests/e2e/runtime/memory/`
  - `autobyteus-server-ts/tests/integration/agent-memory/`
  - `autobyteus-server-ts/tests/unit/agent-episodic-catalog/`
  - `autobyteus-server-ts/tests/unit/agent-execution/prompt/memory/`
  - `autobyteus-server-ts/tests/unit/agent-memory/`
  - `autobyteus-server-ts/tests/unit/agent-tools/memory/`
  - `autobyteus-server-ts/tests/unit/api/graphql/converters/memory/`
  - `autobyteus-server-ts/tests/unit/api/graphql/types/memory/`
  - `autobyteus-server-ts/tests/unit/api/memory/`
  - `autobyteus-server-ts/tests/unit/memory-search/`
  - `autobyteus-web/components/memory/`
  - `autobyteus-web/pages/__tests__/memory/`
  - `autobyteus-web/stores/__tests__/memory/`
  - `autobyteus-web/tests/e2e/memory/`
  - `autobyteus-web/tests/stores/memory/`

### `memory-sync`: Memory sync
- Proves: Syncing memory between nodes.
- Needed when: Changes to memory sync.
- Code: `autobyteus-server-ts/src/memory-sync`
- Folders:
  - `autobyteus-server-ts/tests/e2e/memory-sync/`
  - `autobyteus-server-ts/tests/unit/memory-sync/`
  - `autobyteus-web/components/settings/__tests__/memory-sync/`

### `work-journal`: Work journal
- Proves: The agent work journal: rendering, services, restore.
- Needed when: Changes to the work journal.
- Code: `autobyteus-server-ts/src/agent-work-journal`
- Folders:
  - `autobyteus-server-ts/tests/agent-work-journal/perf/`
  - `autobyteus-server-ts/tests/agent-work-journal/rendering/work-journal/`
  - `autobyteus-server-ts/tests/agent-work-journal/services/`
  - `autobyteus-server-ts/tests/e2e/memory/work-journal/`
  - `autobyteus-server-ts/tests/e2e/runtime/work-journal/`

### `agent-definitions`: Agent definitions
- Proves: Agent definitions, customization, built-in agents, avatars, definition problems, definition pages, and the user's own changes to a package's agent, team or org (personal settings).
- Needed when: Changes to how agents are defined or edited, or to personal settings.
- Code: `autobyteus-server-ts/src/agent-customization`; `autobyteus-server-ts/src/agent-definition`; `autobyteus-server-ts/src/built-in-agents`; `autobyteus-server-ts/src/personal-settings`; autobyteus-web/{components,services,composables,utils,stores}/ named agents, definitions
- Folders:
  - `autobyteus-server-ts/tests/e2e/agent-definitions/agent-definitions/`
  - `autobyteus-server-ts/tests/e2e/personal-settings/`
  - `autobyteus-server-ts/tests/e2e/prompts/`
  - `autobyteus-server-ts/tests/integration/agent-definition/agent-definitions/`
  - `autobyteus-server-ts/tests/unit/agent-customization/processors/prompt/`
  - `autobyteus-server-ts/tests/unit/agent-customization/processors/response-customization/`
  - `autobyteus-server-ts/tests/unit/agent-customization/processors/security-processor/`
  - `autobyteus-server-ts/tests/unit/agent-definition/`
  - `autobyteus-server-ts/tests/unit/api/graphql/types/agent-definitions/`
  - `autobyteus-server-ts/tests/unit/api/rest/agent-definitions/`
  - `autobyteus-server-ts/tests/unit/built-in-agents/`
  - `autobyteus-server-ts/tests/unit/personal-settings/`
  - `autobyteus-web/components/agents/`
  - `autobyteus-web/components/definitions/`
  - `autobyteus-web/composables/__tests__/agent-definitions/`
  - `autobyteus-web/stores/__tests__/agent-definitions/`
  - `autobyteus-web/tests/e2e/agent-definitions/`
  - `autobyteus-web/tests/integration/agent-definitions/`
  - `autobyteus-web/tests/stores/agent-definitions/`
  - `autobyteus-web/utils/catalog/__tests__/agent-definitions/`

### `agent-builder`: Agent Builder
- Proves: Which runs were started on the Agent Builder page (the stored record), how the web keeps them apart from the other runs, their rows below the menu item (which stand, members, deleting), and the page itself: which builder does the work, the field and the first message it sends, the tab Builder with the agents and teams, and what a conversation shows without a builder.
- Needed when: Changes to the Agent Builder page, its record, its conversations or its rows.
- Code: `autobyteus-server-ts/src/builder-pages`; autobyteus-web/{components,services,composables,utils,stores}/ named agentBuilder, builder
- Folders:
  - `autobyteus-server-ts/tests/e2e/agent-builder/`
  - `autobyteus-server-ts/tests/unit/agent-builder/`
  - `autobyteus-web/components/builder/__tests__/`
  - `autobyteus-web/composables/__tests__/agent-builder/`
  - `autobyteus-web/stores/__tests__/agent-builder/`
  - `autobyteus-web/tests/e2e/agent-builder/`

### `app-builder`: App Builder
- Proves: The apps built on this node, their current work and which conversation gets a request. Opening apps from conversations and the Apps tab. Delegated work and stopping it on delete.
- Needed when: Changes to a builder page, project and app matching, message links, delivery into an existing conversation, or delegated rows.
- Code: `autobyteus-server-ts/src/builder-pages`; autobyteus-web/{components,services,composables,utils,stores}/ named appBuilder, builder, builtApps, applicationLink, sendDraftToRun
- Folders:
  - `autobyteus-web/components/appBuilder/__tests__/`
  - `autobyteus-web/stores/__tests__/app-builder/`

### `agent-packages`: Agent packages
- Proves: Agent packages and package definitions: import, reload, listing.
- Needed when: Changes to agent packages.
- Code: `autobyteus-server-ts/src/agent-package-definitions`; `autobyteus-server-ts/src/agent-packages`; autobyteus-web/{components,services,composables,utils,stores}/ named agentpackages
- Folders:
  - `autobyteus-server-ts/tests/e2e/agent-definitions/agent-packages/`
  - `autobyteus-server-ts/tests/integration/agent-definition/agent-packages/`
  - `autobyteus-server-ts/tests/integration/agent-package-definitions/`
  - `autobyteus-server-ts/tests/unit/agent-package-definitions/`
  - `autobyteus-server-ts/tests/unit/agent-packages/`
  - `autobyteus-server-ts/tests/unit/api/graphql/types/agent-packages/`
  - `autobyteus-web/components/settings/__tests__/agent-packages/`
  - `autobyteus-web/services/agentPackages/`
  - `autobyteus-web/stores/__tests__/agent-packages/`
  - `autobyteus-web/utils/agentPackages/`

### `team-org-definitions`: Team and org definitions
- Proves: What a team or org is made of: its definition files, creating, editing and deleting one, its members, roles and handoffs, what a definition is refused for, the team and org pages.
- Needed when: Changes to team or org definitions, their pages or their checks; for running one pick `teams` or `orgs`.
- Code: `autobyteus-server-ts/src/agent-team-definition`; `autobyteus-server-ts/src/agent-org-definition`; `autobyteus-server-ts/src/collaboration-definition-admission`; autobyteus-web/{components,services,composables,utils,stores}/ named agentorgdefinition, agentorgs, agentteams
- Folders:
  - `autobyteus-server-ts/tests/e2e/agent-team-definitions/`
  - `autobyteus-server-ts/tests/integration/agent-team-definition/`
  - `autobyteus-server-ts/tests/integration/collaboration-definition-admission/`
  - `autobyteus-server-ts/tests/unit/agent-org-definition/`
  - `autobyteus-server-ts/tests/unit/agent-team-definition/`
  - `autobyteus-server-ts/tests/unit/collaboration-definition-admission/`
  - `autobyteus-web/components/agentOrgs/`
  - `autobyteus-web/components/agentTeams/`
  - `autobyteus-web/pages/__tests__/team-org-definitions/`
  - `autobyteus-web/services/agentOrgDefinition/`
  - `autobyteus-web/stores/__tests__/team-org-definitions/`
  - `autobyteus-web/tests/e2e/team-org-definitions/`
  - `autobyteus-web/tests/integration/team-org-definitions/`

### `teams`: Agent teams: runs
- Proves: Team runs: launch, members, membership changes, team streams, team views.
- Needed when: Changes to running a team; for the definition pick `team-org-definitions`.
- Code: `autobyteus-server-ts/src/agent-team-execution`; autobyteus-web/{components,services,composables,utils,stores}/ named teamexecution
- Folders:
  - `autobyteus-server-ts/tests/e2e/agent-team-runs/teams/`
  - `autobyteus-server-ts/tests/e2e/projects/teams/`
  - `autobyteus-server-ts/tests/e2e/runtime/teams/`
  - `autobyteus-server-ts/tests/integration/agent-team-execution/`
  - `autobyteus-server-ts/tests/unit/agent-team-execution/container/`
  - `autobyteus-server-ts/tests/unit/agent-team-execution/membership/`
  - `autobyteus-server-ts/tests/unit/agent-team-execution/services/`
  - `autobyteus-server-ts/tests/unit/agent-team-execution/teams/`
  - `autobyteus-server-ts/tests/unit/api/graphql/types/teams/`
  - `autobyteus-server-ts/tests/unit/services/agent-streaming/teams/`
  - `autobyteus-web/components/workspace/team/`
  - `autobyteus-web/services/teamExecution/`
  - `autobyteus-web/stores/__tests__/teams/`
  - `autobyteus-web/tests/e2e/teams/`
  - `autobyteus-web/types/agent/__tests__/teams/`
  - `autobyteus-web/utils/__tests__/teams/`

### `orgs`: Agent orgs: runs
- Proves: Org runs: launch, containers and their units, saved settings, org views.
- Needed when: Changes to running an org; for the definition pick `team-org-definitions`.
- Code: `autobyteus-server-ts/src/agent-org-execution`; autobyteus-web/{components,services,composables,utils,stores}/ named agentorgexecution
- Folders:
  - `autobyteus-server-ts/tests/e2e/agent-org-runs/`
  - `autobyteus-server-ts/tests/e2e/runtime/orgs/`
  - `autobyteus-server-ts/tests/integration/agent-org-execution/`
  - `autobyteus-server-ts/tests/integration/api/rest/orgs/`
  - `autobyteus-server-ts/tests/unit/agent-org-execution/`
  - `autobyteus-server-ts/tests/unit/api/graphql/types/orgs/`
  - `autobyteus-server-ts/tests/unit/services/agent-streaming/orgs/`
  - `autobyteus-web/components/workspace/org/`
  - `autobyteus-web/services/agentOrgExecution/`
  - `autobyteus-web/stores/__tests__/orgs/`
  - `autobyteus-web/tests/e2e/orgs/`
  - `autobyteus-web/utils/__tests__/orgs/`

### `collaboration`: Collaboration and delegation
- Proves: Delegation, collaborators, task agents, inter-agent messages and their streams, and the agent tools for them (delegate, message, list agents, handoff rules).
- Needed when: Changes to delegating work or agents talking to each other.
- Code: `autobyteus-server-ts/src/agent-collaboration`; `autobyteus-server-ts/src/agent-communication`; `autobyteus-server-ts/src/services/team-communication`; `autobyteus-server-ts/src/agent-tools/{agent-communication,agent-discovery,delegated-agents,task-delegation}`; autobyteus-web/{components,services,composables,utils,stores}/ named agentcollaboration, collaboration, collaborationmessages, collaborators, peerruns
- Folders:
  - `autobyteus-server-ts/tests/e2e/agent-collaboration/`
  - `autobyteus-server-ts/tests/e2e/agent-team-runs/collaboration/`
  - `autobyteus-server-ts/tests/e2e/projects/collaboration/`
  - `autobyteus-server-ts/tests/e2e/runtime/collaboration/`
  - `autobyteus-server-ts/tests/integration/agent-collaboration/`
  - `autobyteus-server-ts/tests/integration/api/collaboration/`
  - `autobyteus-server-ts/tests/unit/agent-collaboration/collaboration/`
  - `autobyteus-server-ts/tests/unit/agent-collaboration/collaborators/`
  - `autobyteus-server-ts/tests/unit/agent-collaboration/delegation/`
  - `autobyteus-server-ts/tests/unit/agent-collaboration/execution/`
  - `autobyteus-server-ts/tests/unit/agent-collaboration/message-sender/`
  - `autobyteus-server-ts/tests/unit/agent-collaboration/running/`
  - `autobyteus-server-ts/tests/unit/agent-communication/`
  - `autobyteus-server-ts/tests/unit/agent-execution/collaboration/`
  - `autobyteus-server-ts/tests/unit/agent-execution/prompt/collaboration/`
  - `autobyteus-server-ts/tests/unit/agent-team-execution/collaboration/`
  - `autobyteus-server-ts/tests/unit/agent-tools/agent-discovery/`
  - `autobyteus-server-ts/tests/unit/agent-tools/delegated-agents/`
  - `autobyteus-server-ts/tests/unit/agent-tools/task-delegation/`
  - `autobyteus-server-ts/tests/unit/agent-tools/team-communication/`
  - `autobyteus-server-ts/tests/unit/api/graphql/collaboration/`
  - `autobyteus-server-ts/tests/unit/api/rest/collaboration/`
  - `autobyteus-server-ts/tests/unit/services/agent-streaming/collaboration/`
  - `autobyteus-server-ts/tests/unit/services/team-communication/`
  - `autobyteus-web/components/collaboration/`
  - `autobyteus-web/components/workspace/collaboration/`
  - `autobyteus-web/composables/agentCollaboration/`
  - `autobyteus-web/demo/__tests__/collaboration/`
  - `autobyteus-web/services/agentCollaboration/`
  - `autobyteus-web/services/collaborationMessages/`
  - `autobyteus-web/services/collaborators/`
  - `autobyteus-web/services/peerRuns/`
  - `autobyteus-web/stores/__tests__/collaboration/`
  - `autobyteus-web/tests/e2e/collaboration/`
  - `autobyteus-web/utils/collaboration/`
  - `autobyteus-web/utils/collaborators/`

### `run-history`: Run history
- Proves: Stored runs: their records, projections and history lists on the server, reopening a run, and the web's reading of them.
- Needed when: Changes to what a run stores, or to reading or reopening it; for how runs are listed pick `run-list`.
- Code: `autobyteus-server-ts/src/run-history`; autobyteus-web/{components,services,composables,utils,stores}/ named runhistory
- Folders:
  - `autobyteus-server-ts/tests/e2e/run-history/`
  - `autobyteus-server-ts/tests/e2e/workspaces/run-history/`
  - `autobyteus-server-ts/tests/integration/run-history/`
  - `autobyteus-server-ts/tests/unit/api/graphql/run-history/`
  - `autobyteus-server-ts/tests/unit/api/graphql/types/run-history/`
  - `autobyteus-server-ts/tests/unit/run-history/`
  - `autobyteus-web/composables/runHistory/`
  - `autobyteus-web/graphql/`
  - `autobyteus-web/stores/__tests__/run-history/`
  - `autobyteus-web/tests/e2e/run-history/`
  - `autobyteus-web/tests/integration/run-history/`

### `run-list`: Run list and run tree
- Proves: The web's run list and run tree: rows, groups, order, status, folding, archive, tasks under a run.
- Needed when: Changes to how runs are listed in the sidebar, including disclosure motion in both builder lists (test:e2e:run-expand-motion).
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named runlist, runtree; `autobyteus-web/components/workspace/history`
- Folders:
  - `autobyteus-web/components/runList/`
  - `autobyteus-web/components/workspace/history/`
  - `autobyteus-web/composables/__tests__/run-list/`
  - `autobyteus-web/stores/__tests__/run-list/`
  - `autobyteus-web/tests/e2e/run-list/`
  - `autobyteus-web/utils/__tests__/run-list/`
  - `autobyteus-web/utils/runTree/`

### `restart-resume`: Restart and resume
- Proves: Runs surviving a server restart and resuming.
- Needed when: Changes to restart and resume.
- Code: `autobyteus-server-ts/src/restart-resume`
- Folders:
  - `autobyteus-server-ts/tests/e2e/projects/restart-resume/`
  - `autobyteus-server-ts/tests/e2e/restart-resume/`
  - `autobyteus-server-ts/tests/integration/api/rest/restart-resume/`
  - `autobyteus-server-ts/tests/integration/restart-resume/`
  - `autobyteus-server-ts/tests/unit/restart-resume/`
  - `autobyteus-web/stores/__tests__/restart-resume/`
  - `autobyteus-web/utils/__tests__/restart-resume/`

### `context-files`: Context files
- Proves: Files attached to runs: upload, storage, any file type, sizes.
- Needed when: Changes to attaching files to a run.
- Code: `autobyteus-server-ts/src/context-files`; autobyteus-web/{components,services,composables,utils,stores}/ named contextfiles
- Folders:
  - `autobyteus-server-ts/tests/e2e/context-files/`
  - `autobyteus-server-ts/tests/e2e/runtime/context-files/`
  - `autobyteus-server-ts/tests/integration/api/rest/context-files/`
  - `autobyteus-server-ts/tests/unit/agent-execution/input/context-files/`
  - `autobyteus-server-ts/tests/unit/context-files/`
  - `autobyteus-web/composables/__tests__/context-files/`
  - `autobyteus-web/stores/__tests__/context-files/`
  - `autobyteus-web/tests/e2e/context-files/`
  - `autobyteus-web/utils/contextFiles/__tests__/context-files/`

### `user-files`: User files and artifacts
- Proves: File replies, user file routes, a file of this node read by its path, published artifacts, run file changes, stored media, file previews.
- Needed when: Changes to files an agent produces or the user opens.
- Code: `autobyteus-server-ts/src/node-files`; `autobyteus-server-ts/src/agent-tools/published-artifacts`; `autobyteus-server-ts/src/services/media-storage-service.ts`; autobyteus-web/{components,services,composables,utils,stores}/ named download, eventmonitorfilepaths, pdf; `autobyteus-server-ts/src/services/{published-artifacts,run-file-changes,reference-files}`; autobyteus-server-ts/src/api/rest (user files)
- Folders:
  - `autobyteus-server-ts/tests/e2e/node-files/`
  - `autobyteus-server-ts/tests/e2e/projects/user-files/`
  - `autobyteus-server-ts/tests/integration/api/user-files/`
  - `autobyteus-server-ts/tests/integration/services/user-files/`
  - `autobyteus-server-ts/tests/unit/agent-execution/domain/user-files/`
  - `autobyteus-server-ts/tests/unit/agent-execution/events/user-files/`
  - `autobyteus-server-ts/tests/unit/agent-tools/published-artifacts/`
  - `autobyteus-server-ts/tests/unit/api/rest/user-files/`
  - `autobyteus-server-ts/tests/unit/node-files/`
  - `autobyteus-server-ts/tests/unit/services/published-artifacts/`
  - `autobyteus-server-ts/tests/unit/services/reference-files/`
  - `autobyteus-server-ts/tests/unit/services/run-file-changes/`
  - `autobyteus-server-ts/tests/unit/services/user-files/`
  - `autobyteus-web/components/workspace/agent/__tests__/user-files/`
  - `autobyteus-web/composables/__tests__/user-files/`
  - `autobyteus-web/stores/__tests__/user-files/`
  - `autobyteus-web/tests/e2e/user-files/`
  - `autobyteus-web/utils/download/`
  - `autobyteus-web/utils/eventMonitorFilePaths/`
  - `autobyteus-web/utils/pdf/`

### `media-tools`: Media tools
- Proves: The agents' image, audio and speech tools and the default media models.
- Needed when: Changes to generating media.
- Code: `autobyteus-server-ts/src/agent-tools/media`; `autobyteus-server-ts/src/multimedia-management`; `autobyteus-web/components/settings/MediaDefaultModelsCard.vue`
- Folders:
  - `autobyteus-server-ts/tests/e2e/media/`
  - `autobyteus-server-ts/tests/unit/agent-tools/media/`
  - `autobyteus-web/components/settings/__tests__/media-tools/`

### `file-explorer`: File explorer
- Proves: The file explorer: browsing, live refresh, saving, streaming.
- Needed when: Changes to the file explorer.
- Code: `autobyteus-server-ts/src/file-explorer`; autobyteus-web/{components,services,composables,utils,stores}/ named fileexplorer, fileexplorerstreaming; `autobyteus-server-ts/src/services/file-explorer-streaming`
- Folders:
  - `autobyteus-server-ts/tests/e2e/file-explorer/`
  - `autobyteus-server-ts/tests/integration/file-explorer/`
  - `autobyteus-server-ts/tests/unit/api/websocket/file-explorer/`
  - `autobyteus-server-ts/tests/unit/file-explorer/`
  - `autobyteus-server-ts/tests/unit/services/file-explorer-streaming/`
  - `autobyteus-web/components/fileExplorer/`
  - `autobyteus-web/services/fileExplorerStreaming/`
  - `autobyteus-web/stores/__tests__/file-explorer/`
  - `autobyteus-web/tests/e2e/file-explorer/`
  - `autobyteus-web/utils/fileExplorer/`

### `workspaces`: Workspaces
- Proves: Workspaces: folders, selection, workspace views and layout.
- Needed when: Changes to workspaces.
- Code: `autobyteus-server-ts/src/workspaces`; autobyteus-web/{components,services,composables,utils,stores}/ named workspace
- Folders:
  - `autobyteus-server-ts/tests/e2e/workspaces/workspaces/`
  - `autobyteus-server-ts/tests/unit/agent-execution/backends/shared/workspaces/`
  - `autobyteus-server-ts/tests/unit/api/graphql/converters/workspaces/`
  - `autobyteus-server-ts/tests/unit/api/rest/workspaces/`
  - `autobyteus-server-ts/tests/unit/workspaces/`
  - `autobyteus-web/components/chat/__tests__/workspaces/`
  - `autobyteus-web/components/folderPicker/__tests__/workspaces/`
  - `autobyteus-web/components/workspace/agent/__tests__/workspaces/`
  - `autobyteus-web/composables/workspace/`
  - `autobyteus-web/pages/__tests__/workspaces/`
  - `autobyteus-web/services/workspace/`
  - `autobyteus-web/stores/__tests__/workspaces/`
  - `autobyteus-web/tests/e2e/workspaces/`
  - `autobyteus-web/utils/__tests__/workspaces/`
  - `autobyteus-web/utils/workspace/`

### `file-shares`: Shared File System
- Proves: One computer's chosen folder used by the owner's other nodes at the same path: what a node knows about the file shares, what it says when one can't be used, how it reads the file server's answers, the query the chat's workspace menu reads, and the menu's Shared File System group.
- Needed when: Changes to file shares or to the chat's workspace menu. A change to files by reference, to skills in a shared workspace or to the start or return of a run in a share also needs `collaboration`, `skills`, `restart-resume`.
- Code: `autobyteus-server-ts/src/file-shares`; `autobyteus-server-ts/src/compositions/file-shares-composition.ts`; `autobyteus-server-ts/src/api/graphql/types/file-shares.ts`; `autobyteus-web/stores/fileSharesStore.ts`; `autobyteus-web/components/chat/ChatSharedFolderOptions.vue`
- Folders:
  - `autobyteus-server-ts/tests/unit/api/graphql/file-shares/`
  - `autobyteus-server-ts/tests/unit/file-shares/`
  - `autobyteus-web/components/chat/__tests__/file-shares/`

### `terminal`: Terminal
- Proves: The terminal: sessions, transport.
- Needed when: Changes to the terminal.
- Code: `autobyteus-server-ts/src/services/terminal-streaming`; `autobyteus-server-ts/src/api/websocket/terminal.ts`
- Folders:
  - `autobyteus-server-ts/tests/e2e/terminal/`
  - `autobyteus-server-ts/tests/integration/terminal/`
  - `autobyteus-server-ts/tests/unit/services/terminal/`
  - `autobyteus-web/components/workspace/tools/__tests__/terminal/`
  - `autobyteus-web/composables/__tests__/terminal/`
  - `autobyteus-web/utils/__tests__/terminal/`

### `projects`: Projects and project tasks
- Proves: Projects, project tasks and the agent tools for them, task search, project manager views and navigation.
- Needed when: Changes to projects or tasks.
- Code: `autobyteus-server-ts/src/agent-tools/project-tasks`; `autobyteus-server-ts/src/projects`; autobyteus-web/{components,services,composables,utils,stores}/ named projects
- Folders:
  - `autobyteus-server-ts/tests/e2e/projects/projects/`
  - `autobyteus-server-ts/tests/integration/projects/`
  - `autobyteus-server-ts/tests/unit/agent-execution/shared/projects/`
  - `autobyteus-server-ts/tests/unit/agent-tools/project-tasks/`
  - `autobyteus-server-ts/tests/unit/api/graphql/projects/`
  - `autobyteus-server-ts/tests/unit/api/graphql/types/projects/`
  - `autobyteus-server-ts/tests/unit/projects/`
  - `autobyteus-web/components/projects/`
  - `autobyteus-web/composables/projects/`
  - `autobyteus-web/services/projects/`
  - `autobyteus-web/stores/__tests__/projects/`
  - `autobyteus-web/tests/e2e/projects/`
  - `autobyteus-web/utils/projects/`

### `app-catalog`: Applications: packages and listing
- Proves: Application packages, bundles, listing, install, replace, remove.
- Needed when: Changes to installing or listing applications.
- Code: `autobyteus-server-ts/src/application-bundles`; `autobyteus-server-ts/src/application-packages`
- Folders:
  - `autobyteus-server-ts/tests/e2e/applications/app-catalog/`
  - `autobyteus-server-ts/tests/integration/application-packages/`
  - `autobyteus-server-ts/tests/unit/api/graphql/types/app-catalog/`
  - `autobyteus-server-ts/tests/unit/application-bundles/`
  - `autobyteus-server-ts/tests/unit/application-packages/`
  - `autobyteus-web/stores/__tests__/app-catalog/`
  - `autobyteus-web/tests/e2e/app-catalog/`

### `app-runtime`: Applications: engine and backend
- Proves: The application engine, platform, backends, workers, storage, orchestration and application agents.
- Needed when: Changes to how applications run on the server.
- Code: `autobyteus-server-ts/src/application-agent-communication`; `autobyteus-server-ts/src/application-agent-streaming`; `autobyteus-server-ts/src/application-agent-tools`; `autobyteus-server-ts/src/application-backend-api-gateway`; `autobyteus-server-ts/src/application-engine`; `autobyteus-server-ts/src/application-orchestration`; `autobyteus-server-ts/src/application-platform`; `autobyteus-server-ts/src/application-storage`; `autobyteus-server-ts/src/standalone-application-host`
- Folders:
  - `autobyteus-server-ts/tests/e2e/applications/app-runtime/`
  - `autobyteus-server-ts/tests/integration/application-backend/`
  - `autobyteus-server-ts/tests/integration/application-orchestration/`
  - `autobyteus-server-ts/tests/integration/application-platform/`
  - `autobyteus-server-ts/tests/unit/api/rest/app-runtime/`
  - `autobyteus-server-ts/tests/unit/application-agent-communication/`
  - `autobyteus-server-ts/tests/unit/application-agent-streaming/`
  - `autobyteus-server-ts/tests/unit/application-agent-tools/`
  - `autobyteus-server-ts/tests/unit/application-backend-api-gateway/`
  - `autobyteus-server-ts/tests/unit/application-backend/`
  - `autobyteus-server-ts/tests/unit/application-engine/`
  - `autobyteus-server-ts/tests/unit/application-orchestration/`
  - `autobyteus-server-ts/tests/unit/application-platform/`
  - `autobyteus-server-ts/tests/unit/application-storage/`
  - `autobyteus-server-ts/tests/unit/services/agent-streaming/app-runtime/`
  - `autobyteus-server-ts/tests/unit/standalone-application-host/`

### `app-config`: Applications: configuration and launch
- Proves: Application configuration, launch settings, setup without a default runtime.
- Needed when: Changes to configuring or launching an application.
- Code: `autobyteus-server-ts/src/application-platform/configuration`
- Folders:
  - `autobyteus-server-ts/tests/e2e/applications/app-config/`
  - `autobyteus-server-ts/tests/e2e/runtime/app-config/`
  - `autobyteus-server-ts/tests/integration/application-configuration/`
  - `autobyteus-server-ts/tests/unit/api/rest/app-config/`
  - `autobyteus-web/composables/__tests__/app-config/`
  - `autobyteus-web/tests/e2e/app-config/`

### `app-pages`: Applications: pages and windows
- Proves: Application pages, the Applications page, full mode, links, running applications, the desktop application window, and how the application SDK's ready-made parts behave in a page: the chat's looks and dictation, the computer viewer's controls, keys and Maximize.
- Needed when: Changes to how applications appear to the user.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named application, applications, links, runningapplications; `autobyteus-application-frontend-sdk/src/agent-chat/`, `…/src/computer-viewer/`
- Folders:
  - `autobyteus-server-ts/tests/e2e/applications/app-pages/`
  - `autobyteus-server-ts/tests/e2e/runtime/app-pages/`
  - `autobyteus-server-ts/tests/unit/api/graphql/app-pages/`
  - `autobyteus-server-ts/tests/unit/api/graphql/types/app-pages/`
  - `autobyteus-server-ts/tests/unit/api/rest/app-pages/`
  - `autobyteus-server-ts/tests/unit/api/security/`
  - `autobyteus-server-ts/tests/unit/api/websocket/app-pages/`
  - `autobyteus-web/components/applications/`
  - `autobyteus-web/components/settings/__tests__/app-pages/`
  - `autobyteus-web/composables/applications/`
  - `autobyteus-web/electron/links/`
  - `autobyteus-web/pages/__tests__/app-pages/`
  - `autobyteus-web/services/runningApplications/`
  - `autobyteus-web/stores/__tests__/app-pages/`
  - `autobyteus-web/tests/e2e/app-pages/`
  - `autobyteus-web/utils/application/`

### `app-sdks`: Application SDKs and samples
- Proves: The application SDK packages, devkit, contracts and the sample applications.
- Needed when: Changes to an application SDK, the devkit or a sample application.
- Code: `autobyteus-application-*`; `autobyteus-create-app/`; `applications/`
- Folders:
  - `applications/`
  - `autobyteus-application-backend-sdk/`
  - `autobyteus-application-devkit/`
  - `autobyteus-application-frontend-sdk/`
  - `autobyteus-application-sdk-contracts/`

### `computers`: Computers
- Proves: Computers and desktops: the engine, VMs, desktop streams, application computers, the node desktop (VNC).
- Needed when: Changes to computers.
- Code: `autobyteus-server-ts/src/application-computers`; `autobyteus-server-ts/src/computers`; `autobyteus-server-ts/src/desktop-streams`; `autobyteus-server-ts/src/node-desktop`
- Folders:
  - `autobyteus-server-ts/tests/e2e/applications/computers/`
  - `autobyteus-server-ts/tests/e2e/computers/`
  - `autobyteus-server-ts/tests/e2e/node-desktop/`
  - `autobyteus-server-ts/tests/integration/application-computers/`
  - `autobyteus-server-ts/tests/integration/desktop-streams/`
  - `autobyteus-server-ts/tests/unit/api/rest/computers/`
  - `autobyteus-server-ts/tests/unit/api/websocket/computers/`
  - `autobyteus-server-ts/tests/unit/application-computers/`
  - `autobyteus-server-ts/tests/unit/computers/`
  - `autobyteus-server-ts/tests/unit/desktop-streams/`
  - `autobyteus-server-ts/tests/unit/node-desktop/`
  - `autobyteus-web/components/settings/__tests__/computers/`
  - `autobyteus-web/components/settings/sharedFolders/`
  - `autobyteus-web/components/workspace/tools/__tests__/computers/`
  - `autobyteus-web/composables/__tests__/computers/`
  - `autobyteus-web/stores/__tests__/computers/`
  - `autobyteus-web/tests/e2e/computers/`
  - `autobyteus-web/tests/integration/computers/`
  - `autobyteus-web/utils/__tests__/computers/`

### `evaluation-instances`: Evaluation instances
- Proves: A temporary second server for testing agents: the two tools, who may start and stop one, its folder, environment, keys and sandbox, and every way it is removed.
- Needed when: Changes to evaluation instances, or to what an instance gets from the node: the environment rules, runtime accounts, keys, the run records or the run history it reads, and what the sandbox closes and opens (registered workspaces, where the node's program and data lie).
- Code: `autobyteus-server-ts/src/evaluation-instances`; `autobyteus-server-ts/src/agent-tools/evaluation-instances`
- Folders:
  - `autobyteus-server-ts/tests/e2e/evaluation-instances/`
  - `autobyteus-server-ts/tests/unit/agent-tools/evaluation-instances/`
  - `autobyteus-server-ts/tests/unit/evaluation-instances/`

### `node-access`: Node access
- Proves: Who may do what on a node: access rules, route permissions, access codes, owner credentials, reachable addresses.
- Needed when: Changes to who may do what on a node. Any new route.
- Code: `autobyteus-server-ts/src/node-access`; `autobyteus-server-ts/src/server-addressing`; autobyteus-web/{components,services,composables,utils,stores}/ named nodeaccess; `autobyteus-web/electron/nodeAccess`; `autobyteus-ts/src/node-certificate`
- Folders:
  - `autobyteus-server-ts/tests/e2e/node-access/`
  - `autobyteus-server-ts/tests/unit/node-access/`
  - `autobyteus-server-ts/tests/unit/server-addressing/`
  - `autobyteus-web/components/settings/nodes/__tests__/node-access/`
  - `autobyteus-web/composables/__tests__/node-access/`
  - `autobyteus-web/electron/nodeAccess/`
  - `autobyteus-web/services/__tests__/node-access/`
  - `autobyteus-web/stores/__tests__/node-access/`
  - `autobyteus-web/utils/__tests__/node-access/`
  - `autobyteus-ts/tests/unit/node-certificate/`

### `secrets`: Secrets and the Key Vault
- Proves: Stored secrets: the vault, provider credentials, importing keys, sharing them with other nodes, the test vault, the Key Vault page.
- Needed when: Changes to how a secret is stored, read, imported or shared.
- Code: `autobyteus-server-ts/src/secret-management`; `autobyteus-web/components/settings/vault`; `autobyteus-ts/src/secrets`
- Folders:
  - `autobyteus-server-ts/tests/e2e/secret-management/secrets/`
  - `autobyteus-server-ts/tests/unit/secret-management/secrets/`
  - `autobyteus-server-ts/tests/unit/services/secrets/`
  - `autobyteus-web/components/settings/__tests__/secrets/`
  - `autobyteus-ts/tests/unit/secrets/`

### `remote-access`: Remote access and phone pairing
- Proves: Remote access, phone pairing and access codes, including the computer's Phone Setup.
- Needed when: Changes to reaching a node from another device, or to setting that up in Phone Setup.
- Code: `autobyteus-server-ts/src/remote-access`; autobyteus-web/{components,services,composables,utils,stores}/ named phoneaccess, qr, remoteaccess
- Folders:
  - `autobyteus-server-ts/tests/e2e/remote-access/`
  - `autobyteus-server-ts/tests/unit/remote-access/`
  - `autobyteus-web/components/settings/phone/`
  - `autobyteus-web/services/qr/`
  - `autobyteus-web/stores/__tests__/remote-access/`
  - `autobyteus-web/utils/phoneAccess/`
  - `autobyteus-web/utils/remoteAccess/__tests__/remote-access/`

### `nodes`: Nodes and the private network
- Proves: The user's nodes and how they reach each other: the Nodes page, node list and node switching, the private network, own VPN, updating a node.
- Needed when: Changes to the Nodes page, connecting or updating a node, or the private network.
- Code: `autobyteus-server-ts/src/private-network`; `autobyteus-server-ts/src/node-update`; `autobyteus-web/electron/nodeAutoUpdate`; `autobyteus-web/types/node.ts`; `autobyteus-web/components/settings/nodes`; `autobyteus-web/electron/privateNetwork`; autobyteus-web/stores/ named node, ownVpn, privateNetwork
- Folders:
  - `autobyteus-server-ts/tests/e2e/private-network/`
  - `autobyteus-server-ts/tests/integration/private-network/`
  - `autobyteus-server-ts/tests/unit/node-update/`
  - `autobyteus-server-ts/tests/unit/private-network/`
  - `autobyteus-web/components/settings/__tests__/nodes/`
  - `autobyteus-web/components/settings/nodes/__tests__/nodes/`
  - `autobyteus-web/electron/application/__tests__/nodes/`
  - `autobyteus-web/electron/nodeAutoUpdate/`
  - `autobyteus-web/electron/privateNetwork/`
  - `autobyteus-web/pages/__tests__/nodes/`
  - `autobyteus-web/services/__tests__/nodes/`
  - `autobyteus-web/stores/__tests__/nodes/`
  - `autobyteus-web/tests/e2e/nodes/`
  - `autobyteus-web/tests/integration/nodes/`
  - `autobyteus-web/types/__tests__/nodes/`
  - `autobyteus-web/utils/__tests__/nodes/`

### `remote-collaboration`: Remote collaboration
- Proves: Agents of different nodes working together: pairing peers, remote runs, delegation and messages between nodes.
- Needed when: Changes to runs, delegation or messages that cross nodes.
- Code: `autobyteus-server-ts/src/remote-collaboration`; autobyteus-web/{components,services,composables,utils,stores}/ named nodecollaboration; `autobyteus-web/components/workspace/remote`
- Folders:
  - `autobyteus-server-ts/tests/e2e/remote-collaboration/`
  - `autobyteus-server-ts/tests/unit/api/rest/remote-collaboration/`
  - `autobyteus-server-ts/tests/unit/remote-collaboration/remote-collaboration/`
  - `autobyteus-web/components/workspace/remote/`
  - `autobyteus-web/services/nodeCollaboration/`
  - `autobyteus-web/stores/__tests__/remote-collaboration/`
  - `autobyteus-web/tests/e2e/remote-collaboration/`
  - `autobyteus-web/tests/integration/remote-collaboration/`

### `extensions`: Extensions
- Proves: Extensions, what an extension gives agents (its tools on both tool routes and its skills, for the agents that have it ticked), the voice input extension.
- Needed when: Changes to extensions, the extension contract, or the tools an extension declares.
- Code: `autobyteus-server-ts/src/extensions`; `autobyteus-server-ts/src/declared-agent-tools` (applications declare tools in the same form: `application-agent-tools`); autobyteus-web/{components,services,composables,utils,stores}/ named extensions
- Folders:
  - `autobyteus-server-ts/tests/e2e/extensions/`
  - `autobyteus-server-ts/tests/integration/extensions/`
  - `autobyteus-server-ts/tests/real-release/`
  - `autobyteus-server-ts/tests/unit/api/rest/extensions/`
  - `autobyteus-server-ts/tests/unit/extensions/`
  - `autobyteus-web/components/settings/__tests__/extensions/`
  - `autobyteus-web/components/settings/extensions/`
  - `autobyteus-web/services/extensions/`
  - `autobyteus-web/stores/__tests__/extensions/`
  - `autobyteus-web/tests/e2e/extensions/`
  - `autobyteus-web/tests/integration/extensions/`
  - `autobyteus-web/utils/__tests__/extensions/`

### `integrations`: Integrations and the credential proxy
- Proves: Connecting an outside service for agents: the integration catalog and page, connections, git and API calls through the credential proxy, provider relays.
- Needed when: Changes to integrations, the credential proxy or a provider relay.
- Code: `autobyteus-server-ts/src/credential-proxy`; autobyteus-web/{components,services,composables,utils,stores}/ named integrations
- Folders:
  - `autobyteus-server-ts/tests/e2e/credential-proxy/`
  - `autobyteus-server-ts/tests/integration/credential-proxy/`
  - `autobyteus-server-ts/tests/unit/credential-proxy/`
  - `autobyteus-web/components/integrations/`
  - `autobyteus-web/tests/e2e/integrations/`
  - `autobyteus-web/utils/integrations/`

### `github-connection`: GitHub connection
- Proves: The node's own GitHub connection: private repositories for agent packages and skills, access rules, rate limits, the connection line.
- Needed when: Changes to how the node reads GitHub, or to agent packages or skills from private repositories.
- Code: `autobyteus-server-ts/src/integrations/github`; `autobyteus-web/components/github`
- Folders:
  - `autobyteus-server-ts/tests/e2e/github-connection/`
  - `autobyteus-server-ts/tests/unit/github-connection/`
  - `autobyteus-web/components/github/`
  - `autobyteus-web/tests/e2e/github-connection/`

### `llm-providers`: LLM providers and models
- Proves: Providers, API keys in use, custom providers, the model lists and which model a run may use (server and web).
- Needed when: Changes to providers or models.
- Code: `autobyteus-server-ts/src/llm-management`; autobyteus-web/{components,services,composables,utils,stores}/ named catalog; `autobyteus-web/components/settings/providerApiKey`
- Folders:
  - `autobyteus-server-ts/tests/e2e/llm-management/`
  - `autobyteus-server-ts/tests/unit/agent-execution/input/llm-providers/`
  - `autobyteus-server-ts/tests/unit/agent-execution/llm-providers/`
  - `autobyteus-server-ts/tests/unit/api/graphql/types/llm-providers/`
  - `autobyteus-server-ts/tests/unit/llm-management/`
  - `autobyteus-web/components/settings/providerApiKey/`
  - `autobyteus-web/composables/__tests__/llm-providers/`
  - `autobyteus-web/tests/e2e/llm-providers/`
  - `autobyteus-web/tests/stores/llm-providers/`
  - `autobyteus-web/utils/__tests__/llm-providers/`
  - `autobyteus-web/utils/catalog/__tests__/llm-providers/`

### `model-routing`: Model Routing
- Proves: The Model Router: its settings, choosing a runtime and model for a start or at a usage limit, switch proposals, the request log.
- Needed when: Changes to Model Routing or to what happens at a usage limit.
- Code: `autobyteus-server-ts/src/model-routing`; `autobyteus-server-ts/src/agent-tools/model-routing`; `autobyteus-web/components/settings/model-routing`
- Folders:
  - `autobyteus-server-ts/tests/e2e/model-routing/`
  - `autobyteus-server-ts/tests/unit/model-routing/`
  - `autobyteus-web/components/settings/model-routing/__tests__/model-routing/`
  - `autobyteus-web/tests/e2e/model-routing/`

### `embeddings`: Embeddings
- Proves: The embedding models: downloads, the index, nearest search, the Embedding settings.
- Needed when: Changes to embeddings; for what searches with them pick `memory` or `projects`.
- Code: `autobyteus-server-ts/src/embeddings`; `autobyteus-web/components/settings/embedding`
- Folders:
  - `autobyteus-server-ts/tests/e2e/projects/embeddings/`
  - `autobyteus-server-ts/tests/integration/embeddings/`
  - `autobyteus-server-ts/tests/unit/embeddings/`
  - `autobyteus-web/components/settings/embedding/`
  - `autobyteus-web/tests/e2e/embeddings/`

### `settings`: Settings
- Proves: Server settings and the Settings pages.
- Needed when: Changes to settings.
- Code: `autobyteus-server-ts/src/services/server-settings*`; autobyteus-web/{components,services,composables,utils,stores}/ named settings
- Folders:
  - `autobyteus-server-ts/tests/e2e/server-settings/`
  - `autobyteus-server-ts/tests/integration/services/settings/`
  - `autobyteus-server-ts/tests/unit/api/graphql/types/settings/`
  - `autobyteus-server-ts/tests/unit/services/settings/`
  - `autobyteus-web/components/settings/__tests__/settings/`
  - `autobyteus-web/composables/__tests__/settings/`
  - `autobyteus-web/pages/__tests__/settings/`
  - `autobyteus-web/tests/integration/settings/`
  - `autobyteus-web/tests/stores/settings/`
  - `autobyteus-web/utils/__tests__/settings/`

### `person-profile`: Person profile
- Proves: The user's own name and picture: saving them, who may read them, where they show.
- Needed when: Changes to the profile or the user's picture.
- Code: `autobyteus-server-ts/src/person-profile`; `autobyteus-web/components/settings/profile`
- Folders:
  - `autobyteus-server-ts/tests/e2e/person-profile/`
  - `autobyteus-server-ts/tests/unit/api/rest/person-profile/`
  - `autobyteus-server-ts/tests/unit/person-profile/`
  - `autobyteus-web/components/settings/profile/`
  - `autobyteus-web/components/workspace/agent/__tests__/person-profile/`
  - `autobyteus-web/stores/__tests__/person-profile/`
  - `autobyteus-web/tests/e2e/person-profile/`

### `updates`: Updates
- Proves: Update notifications and the Notification Center, the desktop updater, the About page.
- Needed when: Changes to updates of the app; for updating a node pick `nodes`.
- Code: `autobyteus-server-ts/src/update-notifications`; autobyteus-web/{components,services,composables,utils,stores}/ named updatenotifications, updater; `autobyteus-web/stores/capabilities`; `autobyteus-web/components/notifications`; `autobyteus-web/components/settings/AboutSettingsManager.vue`
- Folders:
  - `autobyteus-server-ts/tests/e2e/update-notifications/`
  - `autobyteus-server-ts/tests/unit/api/graphql/updates/`
  - `autobyteus-server-ts/tests/unit/update-notifications/`
  - `autobyteus-web/components/notifications/`
  - `autobyteus-web/components/settings/__tests__/updates/`
  - `autobyteus-web/electron/application/__tests__/updates/`
  - `autobyteus-web/electron/updater/`
  - `autobyteus-web/services/updateNotifications/`
  - `autobyteus-web/stores/__tests__/updates/`
  - `autobyteus-web/stores/capabilities/`

### `migrations`: Data migrations
- Proves: App data migrations and client data migrations, their order and upgrade paths.
- Needed when: Any change to stored data or a migration.
- Code: `autobyteus-server-ts/src/app-data-migrations`; `autobyteus-server-ts/src/app-data-migrations`; `autobyteus-web/client-data-migrations`
- Folders:
  - `autobyteus-server-ts/tests/app-data-migrations/`
  - `autobyteus-server-ts/tests/e2e/app-data-migrations/`
  - `autobyteus-server-ts/tests/integration/app-data-migrations/`
  - `autobyteus-server-ts/tests/release/`
  - `autobyteus-server-ts/tests/unit/api/graphql/types/migrations/`
  - `autobyteus-server-ts/tests/unit/app-data-migrations/`
  - `autobyteus-server-ts/tests/unit/migrations/`
  - `autobyteus-server-ts/tests/unit/startup/migrations/`
  - `autobyteus-web/client-data-migrations/`
  - `autobyteus-web/components/settings/__tests__/migrations/`
  - `autobyteus-web/stores/__tests__/migrations/`
  - `autobyteus-web/utils/contextFiles/__tests__/migrations/`

### `server-lifecycle`: Server start, stop and core
- Proves: Server startup, shutdown, configuration, logging, compositions, API core, utilities.
- Needed when: Changes to server start-up, shutdown or shared server plumbing.
- Code: `autobyteus-server-ts/src/config`; `autobyteus-server-ts/src/startup`; `autobyteus-server-ts/src/shutdown`; `autobyteus-server-ts/src/logging`; `autobyteus-server-ts/src/compositions`; `autobyteus-server-ts/src/utils`; `autobyteus-server-ts/src/persistence`; `autobyteus-server-ts/src/{app.ts,server-runtime.ts,index.ts}`; autobyteus-server-ts/src/api (GraphQL and REST plumbing; feature resolvers belong to their feature)
- Folders:
  - `autobyteus-server-ts/tests/e2e/shutdown/`
  - `autobyteus-server-ts/tests/e2e/startup/`
  - `autobyteus-server-ts/tests/integration/api/server-lifecycle/`
  - `autobyteus-server-ts/tests/integration/utils/`
  - `autobyteus-server-ts/tests/unit/api/graphql/converters/server-lifecycle/`
  - `autobyteus-server-ts/tests/unit/api/graphql/server-lifecycle/`
  - `autobyteus-server-ts/tests/unit/api/server-lifecycle/`
  - `autobyteus-server-ts/tests/unit/compositions/`
  - `autobyteus-server-ts/tests/unit/config/`
  - `autobyteus-server-ts/tests/unit/logging/`
  - `autobyteus-server-ts/tests/unit/server-lifecycle/`
  - `autobyteus-server-ts/tests/unit/shutdown/`
  - `autobyteus-server-ts/tests/unit/startup/server-lifecycle/`
  - `autobyteus-server-ts/tests/unit/utils/`

### `phone`: Phone app
- Proves: The phone shell and its cases: every phone screen, sheet and flow.
- Needed when: Changes visible on the phone.
- Code: `autobyteus-web/components/mobile`; `autobyteus-web/composables/mobile`; autobyteus-web mobile shell
- Folders:
  - `autobyteus-web/components/conversation/__tests__/phone/`
  - `autobyteus-web/components/mobile/`
  - `autobyteus-web/components/workspace/agent/__tests__/phone/`
  - `autobyteus-web/composables/__tests__/phone/`
  - `autobyteus-web/composables/mobile/`
  - `autobyteus-web/display/`
  - `autobyteus-web/middleware/`
  - `autobyteus-web/pages/__tests__/phone/`
  - `autobyteus-web/stores/__tests__/phone/`
  - `autobyteus-web/tests/e2e/__tests__/phone/`
  - `autobyteus-web/tests/e2e/phone/`
  - `autobyteus-web/utils/__tests__/phone/`
  - `autobyteus-web/utils/mobile/`
  - `autobyteus-web/utils/remoteAccess/__tests__/phone/`

### `ios-app`: iOS app (native wrapper)
- Proves: The native wrapper's core logic, its hosted transport-security decision and its simulator UI smoke.
- Needed when: Changes to `autobyteus-ios/`, or to a phone screen or the demo build its UI tests drive.
- Code: `autobyteus-ios/`
- Folders:
  - `autobyteus-ios/AutoByteusMobileAppHostedTests/`
  - `autobyteus-ios/AutoByteusMobileCoreTests/`
  - `autobyteus-ios/AutoByteusMobileUITests/`

### `android-app`: Android app (native wrapper)
- Proves: The Android wrapper's connection, pairing, media, web-shell policies and data migration on the JVM, and its window, insets, downloads and media player on a device.
- Needed when: Changes to `autobyteus-android/`, or to a phone screen its device tests drive.
- Code: `autobyteus-android/`
- Folders:
  - `autobyteus-android/app/src/androidTest/`
  - `autobyteus-android/app/src/test/`

### `desktop-shell`: Desktop app shell
- Proves: The Electron shell: launch profiles, embedded browser, local files, server process, the server start and stop screens; on Windows, the app's own AutoByteus in WSL (first-start setup and the download of its Linux system, start, stop, port check).
- Needed when: Changes to the desktop app outside applications and updates, including the Windows setup and start screens.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named browser, launch-profile, local-file-protocol, server, shell; autobyteus-web/electron (outside updater and application windows); `autobyteus-web/components/windowsSetup`
- Folders:
  - `autobyteus-web/components/server/`
  - `autobyteus-web/components/windowsSetup/__tests__/desktop-shell/`
  - `autobyteus-web/components/workspace/tools/__tests__/desktop-shell/`
  - `autobyteus-web/electron/__tests__/`
  - `autobyteus-web/electron/application/__tests__/desktop-shell/`
  - `autobyteus-web/electron/browser/`
  - `autobyteus-web/electron/launch-profile/`
  - `autobyteus-web/electron/local-file-protocol/`
  - `autobyteus-web/electron/server/`
  - `autobyteus-web/electron/shell/`
  - `autobyteus-web/electron/windows/__tests__/desktop-shell/`
  - `autobyteus-web/shared/`
  - `autobyteus-web/stores/__tests__/desktop-shell/`
  - `autobyteus-web/tests/e2e/desktop-shell/`
  - `autobyteus-web/tests/integration/desktop-shell/`

### `web-shell`: Web shell, layout and localization
- Proves: Layout, navigation, panels, common components, localization, display size.
- Needed when: Changes to the window's frame, navigation or texts.
- Code: autobyteus-web/{components,services,composables,utils,stores}/ named app, common, layout, popover, tabs; `autobyteus-web/{layouts,pages,localization,components/layout,components/common}`
- Folders:
  - `autobyteus-web/__tests__/`
  - `autobyteus-web/components/__tests__/`
  - `autobyteus-web/components/app/`
  - `autobyteus-web/components/common/`
  - `autobyteus-web/components/layout/`
  - `autobyteus-web/components/tabs/`
  - `autobyteus-web/composables/__tests__/web-shell/`
  - `autobyteus-web/composables/layout/`
  - `autobyteus-web/composables/popover/`
  - `autobyteus-web/demo/__tests__/web-shell/`
  - `autobyteus-web/layouts/`
  - `autobyteus-web/localization/`
  - `autobyteus-web/pages/__tests__/web-shell/`
  - `autobyteus-web/plugins/`
  - `autobyteus-web/stores/__tests__/web-shell/`
  - `autobyteus-web/tests/e2e/web-shell/`
  - `autobyteus-web/utils/__tests__/web-shell/`
  - `autobyteus-web/utils/layout/`

### `message-gateway`: Message gateway
- Proves: The message gateway package.
- Needed when: Changes to the message gateway.
- Code: `autobyteus-message-gateway`
- Folders:
  - `autobyteus-message-gateway/`

### `ts-llm`: autobyteus-ts: LLM
- Proves: LLM clients and provider adapters in autobyteus-ts.
- Needed when: Changes to autobyteus-ts LLM code.
- Code: `autobyteus-ts/src/llm`
- Folders:
  - `autobyteus-ts/tests/integration/llm/`
  - `autobyteus-ts/tests/unit/llm/`

### `ts-tools`: autobyteus-ts: tools
- Proves: Tool definitions, schemas, parsing and execution in autobyteus-ts.
- Needed when: Changes to autobyteus-ts tools.
- Code: `autobyteus-ts/src/tools`
- Folders:
  - `autobyteus-ts/tests/integration/tools/`
  - `autobyteus-ts/tests/unit/tools/`

### `ts-agent`: autobyteus-ts: agent core
- Proves: The agent loop, events and handlers in autobyteus-ts.
- Needed when: Changes to the autobyteus-ts agent core.
- Code: `autobyteus-ts/src/{agent,events}`
- Folders:
  - `autobyteus-ts/tests/integration/agent/`
  - `autobyteus-ts/tests/integration/events/`
  - `autobyteus-ts/tests/unit/agent/`
  - `autobyteus-ts/tests/unit/events/`

### `ts-memory`: autobyteus-ts: memory
- Proves: Memory and working context in autobyteus-ts.
- Needed when: Changes to autobyteus-ts memory.
- Code: `autobyteus-ts/src/memory`
- Folders:
  - `autobyteus-ts/tests/unit/memory/`

### `ts-multimedia`: autobyteus-ts: multimedia
- Proves: Media model selection and provider client behavior in autobyteus-ts.
- Needed when: Changes to media clients, models or their factories.
- Code: `autobyteus-ts/src/multimedia`
- Folders:
  - `autobyteus-ts/tests/unit/multimedia/`

### `ts-prompt`: autobyteus-ts: prompt construction
- Proves: Building prompts from templates.
- Needed when: Changes to prompt templates or their builder.
- Code: `autobyteus-ts/src/prompt`
- Folders:
  - `autobyteus-ts/tests/unit/prompt/`

### `ts-public-surface`: autobyteus-ts: public surface
- Proves: The package exposes only the intended runtime surface.
- Needed when: Changes to the package manifest, public exports or provider boundaries.
- Code: `autobyteus-ts/package.json`; `autobyteus-ts/src`
- Folders:
  - `autobyteus-ts/tests/integration/public-surface/`
  - `autobyteus-ts/tests/unit/package/`
  - `autobyteus-ts/tests/unit/ts-other/`

### `ts-utils`: autobyteus-ts: shared utilities
- Proves: The utility functions shared by the library's consumers.
- Needed when: Changes to the shared utility layer.
- Code: `autobyteus-ts/src/utils`
- Folders:
  - `autobyteus-ts/tests/integration/utils/`
  - `autobyteus-ts/tests/unit/utils/`

### `stream-contracts`: Stream contract packages
- Proves: The collaboration, team-stream and presentation contract packages.
- Needed when: Changes to a contract package.
- Code: `autobyteus-collaboration-stream-contracts`; `autobyteus-team-stream-contracts`; `autobyteus-agent-presentation-contracts`
- Folders:
  - `autobyteus-agent-presentation-contracts/`
  - `autobyteus-collaboration-stream-contracts/`
  - `autobyteus-team-stream-contracts/`

### `build-release`: Build, packaging and release
- Proves: Desktop packaging, server package contents, release checks, the download mirror, module cycles, development scripts.
- Needed when: Changes to builds, packaging or release scripts.
- Code: `autobyteus-server-ts/src/distribution`; `scripts/`; `autobyteus-web/scripts`; release workflows
- Folders:
  - `autobyteus-server-ts/docker/`
  - `autobyteus-server-ts/tests/architecture/build-release/`
  - `autobyteus-server-ts/tests/unit/distribution/`
  - `autobyteus-server-ts/tests/unit/scripts/build-release/`
  - `autobyteus-web/linux-install/`
  - `autobyteus-web/scripts/__tests__/build-release/`
  - `autobyteus-web/scripts/electron-e2e/__tests__/`
  - `autobyteus-web/scripts/electron-launch/__tests__/`
  - `autobyteus-web/scripts/isolated-app/__tests__/`
  - `autobyteus-web/tests/integration/build-release/`
  - `scripts/application-sdk/`
  - `scripts/desktop-package/`
  - `scripts/development/`
  - `scripts/tests/`

### `others`: Others (always run)
- Proves: Checks that read the whole code base: architecture rules, boundary guards, test helpers.
- Needed when: Every ticket.
- Code: `autobyteus-server-ts/tests/architecture`; boundary guards; test helpers
- Folders:
  - `autobyteus-server-ts/tests/architecture/others/`
  - `autobyteus-server-ts/tests/integration/others/`
  - `autobyteus-server-ts/tests/unit/e2e-helpers/`
  - `autobyteus-server-ts/tests/unit/secret-management/others/`
  - `autobyteus-server-ts/tests/unit/setup/`
  - `autobyteus-server-ts/tests/unit/test-setup/`
  - `autobyteus-ts/tests/unit/others/`
  - `autobyteus-web/scripts/__tests__/others/`
  - `autobyteus-web/tests/e2e/others/`
  - `autobyteus-web/tests/integration/others/`
  - `scripts/module-cycles/`
  - `scripts/test-catalog/`
  - `test-support/`
