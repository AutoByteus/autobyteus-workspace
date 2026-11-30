# Implementation Handoff — test-maintenance-546, Round B (REQ-009, REQ-015)

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/test-maintenance-546-round-b`, branch `codex/test-maintenance-546-round-b`, base `origin/personal` @ `445f5f2c9f`. Paths are relative to the worktree.

## Upstream Artifact Package

- Route: `task_size=Medium`, `architectural_risk=Low`, direct (no architecture review).
- Requirements: the archived Round A ticket's `tickets/done/test-maintenance-546/requirements-doc.md`. Round B covers REQ-009 and REQ-015 (SR-001, SR-003).
- Design: `tickets/in-progress/test-maintenance-546-round-b/design-spec.md` (SR-004). Revision record: `solution-revision-record.md`.
- Follow-ups: `follow-ups.md` (FU-B01..FU-B06, all pre-existing on base).

## Current Implementation Summary

- Implementation cycle: `Initial`, revision `IR-001` (`implementation-revision-record.md`), related to SR-004.
- No Design Impact was found:
  - no product client calls either removed field;
  - every caller's purpose stays on a product path or the shared helper.
- The one file that cannot move, the `test-support/native-input-history` harness, was already broken on base for another reason. It is FU-B01, not a stop.

### Server (product)

- `src/api/graphql/types/agent-run.ts`: the `restoreAgentRun` mutation and its `RestoreAgentRunResult` GraphQL type are removed. `AgentRunService.restoreAgentRun` stays: the product reaches it through `resolveAgentRun` and the command coordinator.
- `src/api/graphql/types/agent-run-collaboration.ts`: the `agentRunCollaborationMemberProjection` query and its `AgentRunCollaborationMemberProjectionPayload` are removed.
- `src/standalone-agent-run-root/services/standalone-root-member-view-projection-service.ts` is deleted. Its `set…`/`get…` process lookup and its wiring are removed from `compositions/collaboration-composition.ts`. `peerMemberProjection` and `CollaborationMemberNotFoundError` keep their other users.
- Docs:
  - `docs/modules/standalone_agent_run_root.md`: a peer child opens by its own identity through `/ws/peer-run`;
  - `docs/features/artifact_file_serving_design.md`: the removed service is no longer named.

### Web

- `generated/graphql.ts` was regenerated with `codegen:local` (32 lines removed). `codegen:check` reports it current.

### Callers: one rule, one shared helper

The new helper is `tests/e2e/helpers/restore-agent-run.ts`:

- `restoreStoppedAgentRun(runId)`: for suites whose server runs in the test's process. It restores without input through `getStudioAgentRunService().restoreAgentRun`, the same service the resolver called. It returns `{ success, message, runId }`, so each case keeps its assertions.
- `restoreAgentRunByMessage({ url, runId })`: for separate-process (built `dist/app.js`) suites. It restores as the app does, with the user's message on `/ws/agent/<id>`. It resolves with the message's `AGENT_COMMAND_ACK`: accepted, or rejected with the refusal's code (`ACTIVATION_FAILED`) and text.

| File | Used | Choice | Note |
| --- | --- | --- | --- |
| `tests/unit/api/graphql/types/agent-run.test.ts` | mutation | resolver case deleted with the resolver | other 2 cases kept |
| `tests/e2e/helpers/e2e-run-history-services.ts` | service | removed service no longer set | — |
| `tests/e2e/helpers/collaboration-root-harness.ts` | mutation | `restoreStoppedAgentRun` (in-process) | `reopenRoot`; users: delegation-forest-restore |
| `tests/e2e/helpers/built-studio-roots.ts` | mutation | `restoreAgentRunByMessage` (built) | an agent root is now restored like Team/Org roots, by a message; users: closed-run-attachments, open-task-tree-upgrade-startup |
| `agent-definitions/agent-package-definitions-live-refresh` | mutation | `restoreStoppedAgentRun` | — |
| `projects/own-stream-turns-read-once` | mutation | `restoreStoppedAgentRun` | — |
| `run-history/large-run-activation-timing` | mutation | `restoreStoppedAgentRun` | `restoreMs` now times the service call (no HTTP) |
| `runtime/agent-runtime-graphql` | mutation | `restoreStoppedAgentRun` | its local `restoreAgentRun` wraps the helper |
| `runtime/agent-semantic-memory-live`, `agy-compaction-rotation-live`, `agy-failure-transport`, `agy-native-image-multi-artifact-preview`, `agy-native-tool-arguments-transport`, `autobyteus-anthropic-prompt-caching-live`, `autobyteus-anthropic-stored-config-resume`, `autobyteus-native-tool-search`, `deepseek-harness-live`, `deepseek-harness-scripted-provider`, `grok-build-compaction-live`, `grok-build-live-runtime`, `mcp-run-session-cleanup`, `search-memory-default-tool-live`, `work-journal-restore-transport`, `workspace-skill-links-live` | mutation | `restoreStoppedAgentRun` (in-process) | Mechanical: the same result object, the same assertions. deepseek-scripted keeps its refusal text check (`KEY_MISSING_TEXT`). |
| `app-data-migrations/append-only-message-logs-startup` | mutation (built) | product path | The hub's message right after (the driver's `call`) restores it. Its `accepted: true` is the resume check. |
| `app-data-migrations/task-agent-own-run-startup` | mutation name (built) | deleted | `restoreRefused` was dead: never called, and both mutations it named are gone |
| `projects/delegated-copy-project-folder` | mutation (built) | `restoreAgentRunByMessage` | `managerCalls` sends before `CONNECTED`, so the restore stays explicit |
| `run-history/stopped-run-model-config-graphql` | mutation (built) | `restoreAgentRunByMessage` | **Meaning:** the restore now carries a message (a turn). The case still asserts active plus `RUN_ACTIVE` editability afterwards. |
| `run-history/removed-remote-provider-saved-selection-graphql` | mutation (built) | `restoreAgentRunByMessage` | The refusal now arrives as the rejected ack's text (`ACTIVATION_FAILED`). The same `can't start: its saved model …` assertions pass. |
| `runtime/claude-agent-effort-only-live` | mutation (built) | product path | The resumed turn's own message restores the run, so the CLI session start stays inside the counted window. `turn()` now waits for `CONNECTED` (a stopped run's session reads its stored conversation first). Not run here: live Claude. |
| `restart-resume/restart-reminder-built-server` | mutation (built) | product path | Every one of the 10 restores was followed by the case's own message on the run's stream; that message restores it. `restore` is removed. |
| `projects/ad-hoc-task-delegation`, `collaboration-model-contract`, `delegated-copy-model-change`, `delegated-launch-config-defaults`, `delegated-team-lazy-member-activation`, `task-closure-root-visibility`, `task-copy-idle-lifetime`, `task-existing-copy-assignment`, `task-reactivation-root-visibility`, `teammate-delivery-task-closure-race` | member query | own-run reads | Local children were already read by their own run (`delegatedConversation`). The agent-root branch could only reach the removed query, which threw `CollaborationMemberNotFoundError` for a local child. It now throws the same plainly. |
| `remote-collaboration/remote-delegation-two-server` | member query (peer) | `/ws/peer-run`, as the web reads it | `storedThroughAlpha(runId)` returns the session snapshot's stored conversation (DS-003, N-405, the stopped-delegator read). With beta down (RC-37) the stream answers `ERROR` without a snapshot within the bound. |
| `autobyteus-web/tests/e2e/projects-left-navigation-probe.mjs` | mutation | product path | `restoreAgent` sends the user's message on `/ws/agent`, as its `restoreTeam` already did |
| `autobyteus-web/tests/e2e/task-closure-tree-probe.mjs` | mutation | product path | `restoreRoot` handles an agent root like Team/Org roots (message on its stream) |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` | member query | read removed | `storedHas`'s member read only threw for local children (swallowed). Its entries are already covered by `getRunProjection` and `getTeamMemberRunProjection`. |
| `tests/integration/*` and `tests/unit/agent-execution/*`, `services/agent-streaming/*`, `e2e/agent/agent-command-correlated-status` | service (or mock) | unchanged | they call or mock `AgentRunService.restoreAgentRun`, which stays |
| `test-support/native-input-history/…integration.test.ts` | member query (mock) | unchanged, FU-B01 | already broken on base (a removed web module) |

### REQ-015: the file-preview probe

`autobyteus-web/tests/e2e/event-monitor-file-preview-probe.mjs`:

- **How the copy opens:** the selected agent is a member of a Team copy the Org's director delegated. It now opens as its own Team run, through the product's Team route (`workspaceExecutionKind=team&workspaceExecutionRunId=…&workspaceExecutionAgentRunId=…`), which loads the Team's resume config and then its member's projection. This is what the copy's tree row `openTarget` does.
- **What the probe answers:**
  - `GetTeamRunResumeConfig`: a stopped Team, with `liveSequenceId: null` and `baseChangeSequence: 0`;
  - `GetTeamMemberRunProjection`: the selected agent's conversation with its file links;
  - `GetTeamMemberFileChanges`.
- **Where the copy's tree comes from:** the shared fixture's recorded copy (`taskBearingOrgFixture` `team-task`: its members' run ids, definitions and launch snapshot), addressed from its own root. Round A's fixture loading (`loadWebModule`) therefore stays in use.
- **N-006:** it starts a held metadata read on the pending copy, then makes a normal member navigation to that copy's `/worker`. The Org's own `/director` cannot open in the Org view from a fixture-only Org, which is why N-001 failed in Round A.
- **Removed (dead after the change):**
  - the Org-view answers (`GetAgentOrgRunInspection`, the Org `GetRunTree`, `GetAgentOrgMemberRunProjection`, `GetAgentOrgMemberFileChanges`);
  - `recordedOrg`, the `runTreeFixtures` load and the Org `navigate`.
- **Kept:** Round A's instance-stop repairs (`listedBefore`, `stopOwnedInstances`, signal handlers).
- **Wait condition:** the opened agent. The app takes the Team link off the URL once it has opened it.
- **Result:** N-001..N-009 pass 2 of 2 on this worktree's packaged build (run 3 and the stability run 4). No page errors, and the instance and fixture are removed.

## Routing Classification

- `Medium` / `Low`: `Confirmed`. Removing the fields has no product client (grep checked; the web typecheck and `codegen:check` pass).
- Selected route: `API/E2E` (direct). Lightweight self-review: `Yes`.

## Behavior Trace

| Requirement | Result |
| --- | --- |
| REQ-009: fields, service and wiring removed; docs | `grep -rn "restoreAgentRun\b" src/api autobyteus-web` and `grep -rn "agentRunCollaborationMemberProjection\|StandaloneRootMemberViewProjection"` find nothing outside `tickets/` except FU-B01's mock |
| REQ-009: callers on product paths or the shared helper | the table above; the runs are in Checks Run |
| REQ-015 | N-001..N-009 pass (IMP-B7) |

## Legacy / Compatibility / Size

- No compatibility path: the schema change is a clean cut, per DESIGN rule 9.
- Dead code removed: the projection service and its lookup; the dead `restoreRefused`; the probe's Org-view fakes.
- Persisted data: `Not Affected`.

## Environment Notes

- Installed per TESTING.md: `pnpm install --frozen-lockfile`, `prebuild`, `nuxt prepare`, `test:integration:prepare`.
- Built: the server `dist` (built by `codegen:local` and again for the base comparisons), the web `build:mobile-web`, and the packaged app (by the file-preview probe's `--build`).
- **Base comparisons:** made by stashing the Round B changes in this worktree, rebuilding the base `dist`, running, then restoring the changes and rebuilding. The working tree was checked after each restore.
- All suites ran in `env -i` with `PATH HOME LANG TMPDIR`. AGY suites used `ANTIGRAVITY_CLI_COMMAND=<worktree>/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs`.
- Load ranged 34–240.
- No instance was left. The only one listed, `iso-62641-58dd`, is older and not mine.

## Checks Run

| Check ID | Command | Criteria | Result | Evidence | Look For |
| --- | --- | --- | --- | --- | --- |
| IMP-B1 | resolver unit test | REQ-009 | Pass 2/2 | `evidence/IMP-B1-unit-resolver.log` | `Tests  2 passed (2)` |
| IMP-B2 | built-server suites: append-only, task-agent-own-run, removed-remote-provider, stopped-run-model-config, restart-reminder (`RUN_RESTART_REMINDER_E2E=1`) | REQ-009 | Pass (restart-reminder 8 passed, 4 skipped as before) | `IMP-B2-built-server-suites.log` | `2 passed`, `3 passed`, `2 passed`, `5 passed`, `8 passed \| 4 skipped` |
| IMP-B3 | in-process suites (AGY fake, scripted DeepSeek, native tool search) and the harness users | REQ-009 | Pass | `IMP-B3-in-process-suites.log` | every file `passed`; agy-failure-transport `24 passed \| 1 skipped` (browser gate) |
| IMP-B4 | 10 projects suites (`RUN_AGY_FAILURE_E2E=1`), plus base runs of the 2 that fail | REQ-009 | 8 Pass; 2 fail on one Org case each, identically on base (FU-B02, FU-B03) | `IMP-B4-projects-conversation-reads.log` | base `× Agent Org root…`, `× EXC-E2E-003…` |
| IMP-B5 | remote-delegation-two-server | REQ-009 | Pass 62/62 | `IMP-B5-remote-two-server.log` | `✓ RC-31…`, `✓ RC-43…`, `✓ RC-37…` |
| IMP-B6 | web probes: projects-left-navigation 11/11; task-closure-tree (branch ×2, base); mobile-shell (full, then base for the 9 failures, MSP-109 alone) | REQ-009 | Pass, except failures that occur on base too (FU-B04, FU-B05) | `IMP-B6-web-probes.log` | `PLN-11: Pass`; BR-016 Pass; base fails the same BR and MSP cases; `MSP-109 Pass` alone |
| IMP-B7 | file-preview probe on a packaged build of this worktree | REQ-015 | Pass, N-001..N-009, 2/2 | `IMP-B7-file-preview-probe.log` | runs 3 and 4: all `Pass`, `pageErrors=[]`, `dataRootRemoved=True` |
| IMP-B8 | `codegen:check`; web and server typechecks; server `test:unit`; integration (agent-execution, agent, run-history, standalone root) | REQ-009 | Pass (unit: 2 time out at 5 s under load and pass with a longer timeout, FU-B06) | `IMP-B8-checks.log` | `is current`; `85 in 35 (baseline 85 in 35)`; `972 in 299 (baseline …)`; `9303 passed`; `200 passed \| 38 skipped` |

**Not run here** (live providers or CLIs). These changed only by the mechanical helper call that passes in about 20 suites:

- `agent-runtime-graphql` (LM Studio, Codex, Claude);
- `agent-semantic-memory-live`;
- `agy-compaction-rotation-live`;
- both Anthropic live suites;
- `claude-agent-effort-only-live`: **its restore moved into the resumed turn**. Worth a live run: it checks one session start with `xhigh`.
- `deepseek-harness-live`;
- both Grok suites;
- `search-memory-default-tool-live`;
- `workspace-skill-links-live`;
- `large-run-activation-timing` at its full size. It was run with its gate and its default size.

## Frontend Rendered-Result Check

`Not Applicable`: no product UI changed. The probes drive the real UI.
