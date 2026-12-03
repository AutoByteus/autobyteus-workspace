# Implementation Handoff — agy-live-model-706 (autobyteus-706)

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/agy-live-model-706`, branch `codex/agy-live-model-706`, base `origin/personal` @ `ca6f2adb64`. Code and documents: the commits the handoff message names.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: direct route (Medium/Low), no architecture review. IR-001 → API/E2E; IR-002 (CRR-001 CR-001 Local Fix, with autobyteus-716 and -717 placed in this branch) stopped on a product finding, which the Solution Designer decided (SR-006, DEC-009): a product defect, filed as autobyteus-718 (FU-007), outside 706. The round then resumed; `get_handoff_rules` → `/api_e2e_engineer`
- Requirements doc: `tickets/in-progress/agy-live-model-706/requirements-doc.md` (SR-002: DEC-005, REQ-007, AC-009 place FU-002 in this ticket; SR-003: DEC-006, REQ-008, AC-010 place FU-004 in this ticket)
- Investigation notes: `tickets/in-progress/agy-live-model-706/investigation-notes.md`
- Solution revision record: `tickets/in-progress/agy-live-model-706/solution-revision-record.md` (SR-001, SR-002, SR-003)
- Design spec (required on every route): `tickets/in-progress/agy-live-model-706/design-spec.md`
- Supplemental task artifacts: `evidence/SD-agy-models-20261203.txt` (`agy models`); `follow-ups.md` (FU-001, FU-003 out; FU-002, FU-004 placed in this ticket)
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial)

## Current Implementation Summary

**One helper owns the live AGY model:** `autobyteus-server-ts/tests/e2e/helpers/agy-live-model.ts`.
- `AGY_LIVE_MODEL` = `process.env.AGY_E2E_MODEL?.trim() || "gemini-4-hydrogen-medium"`. `AGY_E2E_MODEL` is the only override.
- `requireOfferedAgyModel(graphql?)` is the preflight, run before any live run. It reads the server's Antigravity catalog (`providerModelCatalogSnapshots(runtimeKind: "antigravity_cli")`, which the product fills from `agy models`). A test with no server uses the product's own reader of `agy models` (`listAntigravityModels`). A model that is not offered throws (a failed test, never a skip): "The live AGY model '<m>' is not offered by the installed agy (offered: …). Run `agy models` and set AGY_E2E_MODEL to an offered model."
- `pickOfferedAgyModel(models)` is the same check for suites that already read the catalog.
- `expectAgyLaunch(launch, label)` requires `antigravity_cli` with that model. Otherwise it throws, naming what the run actually runs on and the launch's fallback (layer, runtime, model, reason, detail).
- `agentRunLaunch(graphql, runId)` reads a standalone run's launch from its resume config. A Team member's launch comes from `flattenE2eConfiguredAgentExecutions`, a copy's from its run tree row.
- 701's `delegated-copy-live-gate.ts` checks an AGY copy with `expectAgyLaunch` against the worker's model, so there is one owner of the comparison.

**Live paths moved to the helper:** every suite path that runs the real `agy`; the classification table below lists them.
- Removed: hard-coded AGY models, `AGY_E2E_TOOL_MODEL`, `TPS_LIVE_AGY_MODEL`/`TPS_LIVE_AGY_THINKING_MODEL`, and the first-offered pickers (`?? models[0]`). One of those was `agent-semantic-memory-live`, which chose AGY under Grok's first-offered rule.
- Scripted suites, the fixture CLI, historical-data fixtures and Gemini API suites are unchanged.

**FU-002, placed in this ticket (SR-002, DEC-005), in `agy-context-files-live`:**
- a file counts as opened from `view_file`/`AbsolutePath` or its CLI alias `read_file`/`Path` (shown since agy 1.5.15, `agy-native-tool-policy.ts:3-5`);
- the suite's streams wait for `CONNECTED` before sending (the rule since autobyteus-461).
- The suite's other assertions are unchanged.

**FU-004, placed in this ticket (SR-003, DEC-006), in `agy-background-task-live`:** its frame collector unpacks `SEGMENT_CONTENT_BATCH` into its items with `agentStreamFramesOf` (a batch is its items since autobyteus-461 SR-087). The suite's assertions are unchanged.

**Step 4 evidence (DEC-004):**
- a new scripted suite `agy-unoffered-model-user-view.e2e.test.ts` (UV-1 standalone start, UV-2 stopped-run resume);
- the delegated-copy path from the existing scripted `delegated-launch-config-defaults` (DLC-003/DLC-006);
- the named unit tests.

- Implementation cycle: `Initial`
- Implementation revision record: `tickets/in-progress/agy-live-model-706/implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-001` (IR-002); FU-005 = autobyteus-716, FU-006 = autobyteus-717

### IR-002 — CRR-001 CR-001 (four `AGY_LIVE=1` unit tests), autobyteus-716 and autobyteus-717; ended by a possible product finding

- **Result of IR-002:**
  - all four `AGY_LIVE=1` tests run on the shared model;
  - `agy-production-live` (2/2), `agy-mcp-team-live` (2/2) and `agy-image-input-live` (1/1) are green;
  - `agy-restore-live` passes every step but its last, which is autobyteus-718's reproduction (a product defect; the expectation is unchanged).
  - Commits: CR-001 `d6cfc028fa`; 716 `541993d75e`, `f3300473c8`; 717 `c2e01a1a5b`, `a683b7be84`, `5d93e52c86`; the 718 marker comment `8f14c009f1`.
- **CR-001 (commit `d6cfc028fa`):** `agy-production-live`, `agy-restore-live`, `agy-mcp-team-live` and `agy-image-input-live` (`tests/unit/agent-execution/backends/antigravity/`, live with `AGY_LIVE=1`) now take `AGY_LIVE_MODEL` and run `requireOfferedAgyModel()` in `beforeAll`. Without a server, that reads the product's `agy models`, which works from the unit folder (IMP-unit-live-red). `agy-image-input-live`'s second override (`AGY_LIVE_MODEL` from the environment) is gone. Their runs get the model directly, so there is no fallback launch to check. My IR-001 sweep for live paths covered only `tests/e2e`; it now covers all of `tests`, and the classification lists the four as live.
- **autobyteus-716 (FU-005; commits `541993d75e` and `f3300473c8`):** `agy-restore-live` releases the run's Agent Tools session, as the run manager does (`agent-run-manager.ts:173-176`). It does so after each stop and after the failed restore it expects; every assertion is unchanged.
  - With that, the test passes on Hydrogen through: the first turn (`ORIGINAL-AGY-4481`), the exact restore with the same provider ID and the revised definition ignored, the unchanged capsule, and the `AGY_WORKSPACE_CHANGED` refusal.
  - It still fails at its **last** step, the restore of an unknown conversation ID (below). **716 is therefore not green.**
- **autobyteus-717, more drift in a 706-touched file (the PM's standing rule; FU-008 and FU-009, both fixed in this branch, assertions unchanged):** `agy-mcp-team-live` wrote its evidence to an archived ticket folder (ENOENT before its assertions; commit `a683b7be84`). It also built its Agent Tools host without the process `send_message_to` dispatcher, which the composition root creates since SR-047 step 8, so the AGY member's real MCP call (right arguments) failed with "Internal error" (commit `5d93e52c86`: the test installs a dispatcher with no Task relations). Red, red, then green.
- **autobyteus-717 (FU-006; commit `c2e01a1a5b`):** `agy-image-input-live` counts the image as opened from `view_file` under either name (`view_file` or the CLI's `read_file`); every assertion is unchanged. Red (IMP-unit-live-image-input-red: four `read_file` steps, a right answer), then green (IMP-717-image-input-green).
- **The possible product finding:**
  - The test expects restoring an unknown AGY conversation ID to fail with `AGY_CONVERSATION_ID_CONFLICT` or `AGY_STARTUP_TIMEOUT`, the earlier CLIs' outcomes.
  - agy 1.5.22 answers at once with `{"event":"result","result":{"status":"ERROR","error":"conversation \"00000000-…\" not found"}}` (exit 1) before any `init` (IMP-agy-unknown-conversation-probe; no inference).
  - `AgyStreamProcess` rejects any event before `init` as `AGY_STREAM_BEFORE_INIT` (`agy-stream-process.ts:188`), so the CLI's reason is dropped.
  - The restore is still refused: nothing starts, and no other conversation is used. But a person whose AGY conversation is gone (for example after clearing agy's history) gets a generic code instead of "conversation not found".
  - Whether the product should map this result (and the test then expect it), or the test should simply also accept `AGY_STREAM_BEFORE_INIT`, is the Solution Designer's call. I did not change the expected error.
- **Decided (SR-006, DEC-009): a product defect, autobyteus-718 (FU-007).** agy 1.5.22's pre-init ERROR means the autobyteus-599 lost-session renewal for AGY never starts: the factory's "not found" branch (`agy-agent-run-backend-factory.ts:118-124`) is unreachable. 706 stays test-only.
  - **The expectation stays.** The step's red is autobyteus-718's reproduction: in `tests/unit/agent-execution/backends/antigravity/agy-restore-live.test.ts`, the test "restores the exact AGY conversation, immutable identity and workspace binding", at the expected-error assertion on lines 98-99 (`.rejects.toThrow(/AGY_CONVERSATION_ID_CONFLICT|AGY_STARTUP_TIMEOUT/)`).
  - Line 97 carries the comment "Red on agy >= 1.5.22 until autobyteus-718: …" (commit `8f14c009f1`; a comment only).
  - 716's session-release fix stays, and 716 closes with 706. Every step but that last one passes on Hydrogen.

## Suites Naming An AGY Model, Classified (REQ-002, AC-002)

| Suite (`autobyteus-server-ts/tests/e2e/…` unless named) | Class | Change | Gate / run |
| --- | --- | --- | --- |
| `runtime/agy-background-task-live` | live | constant; preflight in setup; each run's launch | `RUN_AGY_BACKGROUND_E2E`; sample (IMP-green-background-task); red run (IMP-red-retired) |
| `runtime/agy-background-task-updates-live` | live | constant; preflight; each run's launch | `RUN_AGY_BACKGROUND_E2E` |
| `runtime/agy-compaction-rotation-live` | live | constant; preflight; the run's launch | `RUN_AGY_COMPACTION_E2E` |
| `runtime/agy-context-files-live` | live | constant (its own `AGY_E2E_MODEL` default replaced); preflight; each run's and the Team member's launch; FU-002 fix | `RUN_AGY_CONTEXT_FILES_E2E`; sample (IMP-green-context-files); base red (IMP-base-context-files) |
| `runtime/agy-delegated-background-task (701)` | live | constant (was `gemini-4-neon-medium`); preflight; the copy's launch through 701's helper | `RUN_AGY_BACKGROUND_E2E` + `RUN_CLAUDE_E2E`; sample (IMP-green-delegated) |
| `runtime/agy-native-image-app-chat` | live | constant (two runs); preflight; each run's launch | `RUN_AGY_CAPABILITY_E2E` |
| `runtime/agy-native-image-codex-skill` | live (CLI directly, no server) | constant; preflight through the product's `agy models` reader; no fallback is possible (the model goes to the CLI) | `RUN_AGY_CAPABILITY_E2E` |
| `runtime/agy-runtime-stop-recovery-live` | live | constant; preflight; the standalone run's and the Team members' launches (the Org root's model is explicit: refused, not a fallback) | `RUN_AGY_RECOVERY_E2E` |
| `runtime/agy-team-inter-agent-roundtrip` | live | picker with `AGY_E2E_TOOL_MODEL` and first-offered removed; preflight; the Team members' launches | `RUN_AGY_E2E` |
| `runtime/agy-switch-back-live` | live | fragment picker (`flash-low`, else first offered) → `pickOfferedAgyModel` | `RUN_AGY_SWITCH_BACK_E2E` |
| `runtime/agy-native-tool-result-content-live` | live | `/low/`-or-first picker → `pickOfferedAgyModel` | `RUN_AGY_RESULT_CONTENT_LIVE_E2E` |
| `runtime/agy-capsule-tool-registry` | both | live CR-04: `/low/`-or-first → `pickOfferedAgyModel`; scripted CR-01..03 unchanged | `RUN_AGY_CAPSULE_TOOLS_LIVE_E2E` / `RUN_AGY_FAILURE_E2E` |
| `runtime/agent-initiated-collaborators` | live (AGY row of a multi-runtime table) | picker with `AGY_E2E_TOOL_MODEL` and first-offered → `pickOfferedAgyModel`; header | `RUN_AGY_E2E` |
| `runtime/available-agent-runtimes-live-agents` | live (AGY row) | same | `RUN_AGY_E2E` |
| `runtime/agent-semantic-memory-live` | live (AGY row) | pins + Grok's first-offered rule for AGY → `pickOfferedAgyModel` | `RUN_AGY_E2E` |
| `runtime/work-journal-live-runtimes` | live (AGY case) | fragment picker → `pickOfferedAgyModel` | `RUN_AGY_E2E` |
| `runtime/long-command-time-limits-live` | live (AGY cases) | hard-coded `gemini-3.8-flash-high` → preflight in each AGY case; each AGY run's launch | `RUN_LONG_COMMAND_LIMITS_E2E` |
| `runtime/token-meter-tps-live` | live (AGY cases) | `TPS_LIVE_AGY_MODEL`/`TPS_LIVE_AGY_THINKING_MODEL` removed → preflight in each AGY case | `RUN_TOKEN_TPS_LIVE_E2E` |
| `credential-proxy/github-credential-proxy-runtime-shells` | both | live `agy-live` cell: fragment-or-first → `pickOfferedAgyModel`; the scripted cell keeps the fixture model | `RUN_AGY_E2E` / `RUN_AGY_FAILURE_E2E` |
| `helpers/delegated-copy-live-gate (701)` | helper of live gates | an AGY copy is checked with `expectAgyLaunch` against the worker's model | — |
| `tests/unit/agent-execution/backends/antigravity/agy-production-live.test.ts` (IR-002, CRR-001 CR-001) | live (`AGY_LIVE=1`: the real agy, no server) | two hard-coded `gemini-3.8-flash-low` → `AGY_LIVE_MODEL`; preflight `requireOfferedAgyModel()` in `beforeAll` (the product's `agy models` reader); the model goes to the run directly, so no fallback launch exists to check | `AGY_LIVE=1` |
| `tests/unit/agent-execution/backends/antigravity/agy-restore-live.test.ts` (IR-002, CRR-001 CR-001) | live (`AGY_LIVE=1`: the real agy, no server) | hard-coded model → `AGY_LIVE_MODEL` (an unoffered explicit model is refused by the backend factory, `AGY_MODEL_UNAVAILABLE`, not a fallback); preflight `requireOfferedAgyModel()` in `beforeAll` (the product's `agy models` reader); the model goes to the run directly, so no fallback launch exists to check | `AGY_LIVE=1`; red IMP-unit-live-red, green IMP-unit-live-green |
| `tests/unit/agent-execution/backends/antigravity/agy-mcp-team-live.test.ts` (IR-002, CRR-001 CR-001) | live (`AGY_LIVE=1`: the real agy, no server) | hard-coded model → `AGY_LIVE_MODEL`; preflight `requireOfferedAgyModel()` in `beforeAll` (the product's `agy models` reader); the model goes to the run directly, so no fallback launch exists to check | `AGY_LIVE=1` |
| `tests/unit/agent-execution/backends/antigravity/agy-image-input-live.test.ts` (IR-002, CRR-001 CR-001) | live (`AGY_LIVE=1`: the real agy, no server) | `process.env["AGY_LIVE_MODEL"] ?? "gemini-3.8-flash-low"` (a second override) → `AGY_LIVE_MODEL`; preflight `requireOfferedAgyModel()` in `beforeAll` (the product's `agy models` reader); the model goes to the run directly, so no fallback launch exists to check | `AGY_LIVE=1` |

**Left unchanged** (AC-002: `git grep -n "gemini-3.8-flash" -- autobyteus-server-ts/tests` → `evidence/IMP-ac002-grep.txt`; every remaining hit is one of these):
- **Scripted** (`ANTIGRAVITY_CLI_COMMAND` set to a fixture CLI, from the environment under `RUN_AGY_FAILURE_E2E` or set by the suite; the fixture offers its own `gemini-3.8-flash-low`): every `projects/*` suite (including `project-change-feed`, `project-task-context-files-delegation`, `ad-hoc-task-delegation`, `task-closure-root-visibility`, `task-existing-copy-assignment`, `task-reactivation-root-visibility`: confirmed), `runtime/agy-native-image-step-output` (confirmed), every `*-transport`, `*-scripted-agy`, `*-built-server` AGY suite, `runtime-switch-live` and `runtime-switch-members-live` (their AGY step is the fixture), `search-memory-default-tool-live`, `mcp-*`, `background-task-status-count`, `agent-definitions/*`, `agent-org-runs/*`, `agent-team-*/*`, `app-data-migrations/*`, `model-routing/*`, `personal-settings/*`, `private-network/*`, `remote-collaboration/*`, `restart-resume/*`, `run-events/*`, `sandboxes/sandbox-live`, `agent-collaboration/message-sender-built-server`, `token-meter-tps-transport` (`agy-tps-cli.mjs`), `available-agent-runtimes-graphql` (fake CLI), and the shared helpers `built-studio-roots.ts`, `agy-runtime-error-fixture.ts`, `collaboration-root-harness.ts` (all their users are `RUN_AGY_FAILURE_E2E` suites; confirmed).
- **Historical data / not live:** `token-usage/agy-token-usage-upgrade-continuation` (a stored run's model), `tests/fixtures/agy-compaction/*`, and the unit tests that only pass a model id as a string to a converter or a pure function, never running `agy`: `agy-call-throughput`, `agy-compaction-checkpoint`, `agy-stream-event-converter`, `agy-turn-lifecycle`, `agy-stream-process`, `agy-native-tool-result-lifecycle`, `agy-native-argument-lifecycle`, and the other unit hits in `IMP-ac002-grep.txt` (config, pricing, usage-limit, runtime-switch and run-tree data). My first classification (IR-001) filed the four `AGY_LIVE=1` unit tests above under "unit tests" here: my live sweep covered only `tests/e2e` (CRR-001 CR-001); the sweep is now over all of `tests`.
- **Gemini API** (not `agy`; FU-001): `autobyteus-compaction-cache-reuse-live`, `autobyteus-native-output-limit-live`, `autobyteus-native-output-limit-recovery-live`, `llm-management/gemini-3-8-catalog-http`, `llm-management/model-metadata-provenance-graphql`, `media/gemini-speech-voice-tool`, `token-usage/gemini-native-pricing-graphql`, `server-settings/server-settings-graphql` (the speech model setting).
- **Outside `autobyteus-server-ts/tests`:** three `autobyteus-web/tests/e2e/agy-*-probe.mjs` scripts run the real `agy` with `AGY_E2E_TOOL_MODEL` and a first-offered fallback: FU-003 (not urgent).


## Answer: What A Person Sees When A Model Is Not Offered (REQ-005, AC-006)

**Not silent. Every path leaves a record, and none needs a product change (medium, as the Task comment rated it).** No run changed runtime without a record, so no product defect was reported.

| Path | What happens | What a person sees | Evidence |
| --- | --- | --- | --- |
| A new standalone run on a model the installed `agy` does not offer | Refused before anything starts | Via the API, the create's answer: `success: false`, `Error: AGY_MODEL_UNAVAILABLE: <model>` (a raw code). In the app, the launch form checks the model against the catalog first and shows `MODEL_UNAVAILABLE` before asking the server (`autobyteus-web/utils/teamRunLaunchReadiness.ts`, `teamLaunchReadinessCore.ts`) | UV-1: `evidence/IMP-uv.log`, `IMP-uv-agy-unoffered-model-user-view.json` |
| A stopped run whose saved model is retired, given a message | Refused before its runtime starts; the run keeps its own saved launch (no other runtime or model) | Its status turns `error` with "<agent> can't start: its saved model '<model>' is not offered by Antigravity CLI now. Stop it, then choose a runtime and model for <agent> in Settings."; the message's command ack is `accepted: false` (`ACTIVATION_FAILED`) with the same text; the Settings row of a stopped run says "No longer offered by {{runtime}}. Choose another model before this run resumes." (`localization/messages/en/runSettings.ts`) | UV-2: `evidence/IMP-uv.log`, `IMP-uv-agy-unoffered-model-user-view.json`; `IMP-uv-diag-run1.log` (the frames as sent) |
| A delegated copy whose (agent or Team) default is not offered | Falls back to the next usable layer: the delegator's launch, which can be another runtime (701 IMP-03: Claude) | Passively: the delegator's `delegate_task` result carries `launch_notes` ("unoffered: 'dlc-no-such-model' is no longer offered by Antigravity CLI, so it runs on Antigravity CLI / gemini-3.8-flash-low (inherited from the run). Choose another model in unoffered's settings to change it."; a runtime change reads "offline: its agent default Codex App Server / gpt-5.5 could not be used (…); it runs on Antigravity CLI / … (inherited from the run)."); the copy's row records its launch and the skipped layer (`source.fallbacks`: layer, runtime, model, reason, detail), shown in Settings as "{{layer}} {{model}} was not used: {{detail}}". The copy's own conversation has no notice. When no layer is usable, the delegation is refused and says what to do (DLC-006) | `evidence/IMP-dlc-copy-notes.log`, `IMP-dlc-copy-notes-delegated-launch-config-defaults.json`; 701 IMP-03's tree row (replayed in `tests/unit/e2e-helpers/agy-live-model.test.ts`); unit tests (`IMP-unit.log`) |

**Found in IR-002, a product defect outside 706 (autobyteus-718, SR-006 DEC-009):** when a run's AGY conversation no longer exists, agy 1.5.22 answers "conversation … not found" before `init`. The product reports that as the generic `AGY_STREAM_BEFORE_INIT`, so the autobyteus-599 lost-session renewal for AGY never starts. The resume is refused (nothing starts, no other conversation is used); the person sees a generic error instead of a renewal. Reproduction: `agy-restore-live.test.ts`, the test "restores the exact AGY conversation, immutable identity and workspace binding", assertion lines 98-99, red with `AGY_LIVE=1` (IMP-716-restore-unknown-conversation; the CLI's answer in IMP-agy-unknown-conversation-probe).

The founder's UX question (a notice in the copy's own conversation when it changed runtime) stays with the PM, as the requirements say. Nothing here makes it a defect: the change is recorded where the delegator and the Settings view read it.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `Low`
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: test code only; no product source changed (`git diff ca6f2adb64 -- autobyteus-server-ts/src` is empty).
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`:
  - one owner of the model and the comparison;
  - no suite-specific logic in the helper;
  - a failure is a thrown error, never a skip;
  - scripted paths untouched;
  - the preflight runs before any run in each live suite's setup, or inside the AGY case where a suite mixes runtimes, so another runtime's cases are not failed by AGY;
  - the server typecheck is at its baseline;
  - no credential in any evidence.
- New design impact or escalation trigger: `None`. No product defect was found: every unoffered-model path leaves a record (answer above).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | One constant, one override | `agy-live-model.ts` `AGY_LIVE_MODEL`; the live suites in the classification table | AC-001, AC-002 |
| BEH-002 | A live AGY suite fails when the model is not offered or a run/copy is elsewhere | `requireOfferedAgyModel`, `pickOfferedAgyModel`, `expectAgyLaunch`; 701 helper | AC-003 red run; AC-004 unit test with 701 IMP-03's record |
| BEH-003 | Product behavior read, unchanged | scripted UV-1/UV-2, DLC, unit tests | Answer above |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes` (FU-002 placed in scope by SR-002)

## Key Files Or Areas

- New: `tests/e2e/helpers/agy-live-model.ts`, `tests/unit/e2e-helpers/agy-live-model.test.ts`, `tests/e2e/runtime/agy-unoffered-model-user-view.e2e.test.ts`
- Changed: `tests/e2e/helpers/delegated-copy-live-gate.ts` and the 19 live suites in the classification table (all under `autobyteus-server-ts/`)

## Important Assumptions

- **Copies inside agents' turns:** a delegated copy can silently change runtime (a fallback), but a run or Team member created with an explicit model cannot: the product refuses it (UV-1, UV-2). So the launch check runs where the suite makes the run (standalone runs, Team members) and on every 701-helper copy. Copies created inside an agent's own turn in the multi-runtime collaboration suites (`agent-initiated-collaborators`, `available-agent-runtimes-live-agents`) are not checked per copy here; their AGY model source and preflight are.
- **Thinking tokens:** `token-meter-tps-live`'s API-L06 asserts thinking tokens above 0 on the shared model. A medium-effort Gemini 4 model thinks, but that suite was not in the sample.

## Known Risks

- Hydrogen-medium's compliance on exact tool calls: see the sample results.
- Each live AGY run adds conversations to the user's `agy` history (host login; stated in each evidence header).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix` (test)
- Reviewed root-cause classification: `Duplicated Policy Or Coordination`
- Reviewed refactor decision: `Refactor Needed Now` (the shared helper)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the helper owns the default, the override, the offered-model preflight and the launch comparison; pickers that decided by absence are gone.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (`AGY_E2E_TOOL_MODEL` not kept as an alias)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source files within size guardrails: `Yes` (helper 74 lines; no file grown past 500 by this change)
- Notes: —

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` · Follows it: `Yes` · Deviation: `None`

## Environment Or Dependency Notes

- **Runs:** macOS (Darwin 25.5.0), node 22.21.1, agy 1.5.22. Every run was under `env -i` with the allowlist `PATH HOME USER LOGNAME TMPDIR AUTOBYTEUS_TEST_VAULT`, plus its gates. Live runs used AGY on the host login with the real `HOME`, which adds their conversations to the user's `agy` history.
- **Start load:** the runner refused any start above a 1-minute load of 40, and records `uptime` before and after in each evidence header. One exception: the first scripted UV run (10 s, no inference) started at a load of 53, before I used the runner for scripted runs.
- **Evidence:** only in `evidence/`; raw outputs in the folder `/tmp/t706/`, removed by name before routing.

## Checks Run

Every run used the guarded runner (`env -i` allowlist; start refused above a 1-minute load of 40; `uptime` before and after in each evidence header). The only exception is IMP-uv-first. Live runs used AGY on the host login with the real `HOME`, adding their conversations to the user's `agy` history.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-typecheck | `pnpm -C autobyteus-server-ts typecheck` | code commit | node 22 | all changed tests; whole server | AC-008 | Pass | `evidence/IMP-typecheck.log` | `965 in 296 files (baseline 965 in 296 files)`, `[typecheck] PASS` |
| IMP-unit | `vitest run` the helper's unit test + `collaborator-launch-resolver*.test.ts`, `collaborator-admission.test.ts`, `run-model-selection-refusal.test.ts`, `launch-source-dto-projection.test.ts` | code commit | node 22 | `agy-live-model.ts`; product fallback/refusal | AC-001, AC-004, AC-006 | Pass | `evidence/IMP-unit.log` | `Test Files  8 passed (8)`, `Tests  56 passed (56)` |
| IMP-ac002-grep | `git grep -n "gemini-3.8-flash" -- autobyteus-server-ts/tests` | code commit | — | test tree | AC-002 | Pass (every hit classified) | `evidence/IMP-ac002-grep.txt` | 159 hits, none on a live path (classification above) |
| IMP-red-retired | `agy-background-task-live` with `RUN_AGY_BACKGROUND_E2E=1 AGY_E2E_MODEL=gemini-3.8-flash-high` | code commit | real agy 1.5.22 (only `agy models` read) | preflight | AC-003 | Fail (expected red) | `evidence/IMP-red-retired.log` | `The live AGY model 'gemini-3.8-flash-high' is not offered by the installed agy (offered: gemini-4-carbon-high, …)`; `Test Files  1 failed`; no run created |
| IMP-moved-context-files-red | `agy-context-files-live` (moved, before FU-002) | tree before the FU-002 fix | real agy, Hydrogen | suite | AC-005 | Fail (stale reads) | `evidence/IMP-moved-context-files-red*` | `expected undefined to be defined`; CF-003 `expected false to be true` |
| IMP-base-context-files | base `agy-context-files-live` (`ca6f2adb64`, temporary copy, never committed) with its own `AGY_E2E_MODEL=gemini-4-hydrogen-medium` | `ca6f2adb64` | real agy, Hydrogen | base suite | AC-009 (base red) | Fail (same as moved) | `evidence/IMP-base-context-files*` | the same three assertions |
| IMP-green-context-files | `agy-context-files-live`, `RUN_AGY_CONTEXT_FILES_E2E=1` | code commit | real agy, Hydrogen | suite + FU-002 fix | AC-005, AC-009 | Pass | `evidence/IMP-green-context-files*` | `Tests  3 passed (3)`; CF-001 frames `read_file {"Path": …}` counted as opened |
| IMP-sample-background-task-red | `agy-background-task-live`, `RUN_AGY_BACKGROUND_E2E=1` (before FU-004) | tree before the FU-004 fix | real agy, Hydrogen | suite | AC-005 | Fail (stale read; base collector) | `evidence/IMP-sample-background-task-red*` | SCN-001 `expected '' to contain 'NEXT_TURN_OK'`; next turn = `SEGMENT_CONTENT_BATCH` |
| IMP-green-background-task | same, after FU-004 | code commit | real agy, Hydrogen | suite + FU-004 fix | AC-005, AC-010 | Pass | `evidence/IMP-green-background-task*` | `Tests  3 passed (3)` (SCN-001, SCN-002 340 s, Stop) |
| IMP-green-delegated | 701 `agy-delegated-background-task`, `RUN_AGY_BACKGROUND_E2E=1 RUN_CLAUDE_E2E=1` | code commit | real agy + Claude delegator (vault, api-key) | 701 helper + `expectAgyLaunch` | AC-004, AC-005 | Pass | `evidence/IMP-green-delegated*` | `copyRuntimeKind: antigravity_cli`, `agyModel: gemini-4-hydrogen-medium`, `taskEndToOfflineMs: 60108`, `replyText: ALIVE` |
| IMP-uv | new scripted `agy-unoffered-model-user-view`, `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<fixture>` | code commit | fixture CLI, no inference | product refusal paths | AC-006 | Pass | `evidence/IMP-uv*` | `Tests  2 passed (2)`; UV-2 status `error` text "can't start: its saved model 'uv-retiring-model' is not offered by Antigravity CLI now…" |
| IMP-uv-first, IMP-uv-diag-run1 | the same file, earlier versions | working tree | fixture CLI | — | AC-006 | Fail (test read; diagnosed) | `evidence/IMP-uv-first.log`, `IMP-uv-diag-run1.log` | UV-2 waited for `RUN_MODEL_NOT_OFFERED`; `seen:` shows `AGENT_STATUS error` + `AGENT_COMMAND_ACK accepted:false ACTIVATION_FAILED`. IMP-uv-first started at a load of 52.96 |
| IMP-dlc-copy-notes | scripted `delegated-launch-config-defaults`, `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<fixture>` | code commit | fixture CLI, no inference | product fallback notes (unchanged suite) | AC-006 | Pass | `evidence/IMP-dlc-copy-notes*` | `Tests  3 passed (3)`; receipt `launch_notes` "… is no longer offered by Antigravity CLI, so it runs on …" |
| IMP-unit-live-red | `agy-restore-live` with `AGY_LIVE=1 AGY_E2E_MODEL=gemini-3.8-flash-high` (IR-002) | `d6cfc028fa` | real agy (only `agy models` read) | the four tests' preflight | CR-001, AC-003 | Fail (expected red) | `evidence/IMP-unit-live-red.log` | `The live AGY model 'gemini-3.8-flash-high' is not offered by the installed agy (offered: …)`; `Test Files  1 failed` |
| IMP-unit-live-green-restore | `agy-restore-live`, `AGY_LIVE=1`, before 716 | `d6cfc028fa` | real agy, Hydrogen | test harness | CR-001; 716 red | Fail (harness) | `evidence/IMP-unit-live-green-restore.log` | first turn right; restore `Agent Tools MCP run session '…' is already active` |
| IMP-unit-live-image-input-red | `agy-image-input-live`, `AGY_LIVE=1`, before 717 | `d6cfc028fa` | real agy, Hydrogen | test check | CR-001; 717 red | Fail (stale read) | `evidence/IMP-unit-live-image-input-red*` | `expected '[]' to contain …`; four `read_file` steps; result SUCCESS with `red`, `note-marker-4721` |
| IMP-716-restore-unknown-conversation | `agy-restore-live`, `AGY_LIVE=1`, after both 716 commits | `f3300473c8` | real agy, Hydrogen | test + product restore | 716 (every step but the last passes); the last step = autobyteus-718's reproduction | Fail at the last step only: the test "restores the exact AGY conversation, immutable identity and workspace binding", assertion lines 98-99 (autobyteus-718, a product defect, SR-006) | `evidence/IMP-716-restore-unknown-conversation.log` | `expected [Function] to throw error matching /AGY_CONVERSATION_ID_CONFLICT|AGY_STAR…/ but got 'AGY_STREAM_BEFORE_INIT'` (every earlier step passed). An earlier run of the same ID, after the first 716 commit only, failed at `AGY_WORKSPACE_CHANGED` with "already active"; its log was overwritten by this rerun (same ID), as `f3300473c8`'s message records |
| IMP-agy-unknown-conversation-probe | the real `agy` with the restore's argv and an unknown `--conversation` | — | agy 1.5.22, no inference | the CLI | — | Observation | `evidence/IMP-agy-unknown-conversation-probe.txt` | stdout `{"event":"result","result":{…"status":"ERROR",…"error":"conversation \"00000000-…\" not found"`, exit 1, before any `init` |
| IMP-717-image-input-green | `agy-image-input-live`, `AGY_LIVE=1`, after 717 | `8f14c009f1` | real agy, Hydrogen | test check + 717 fix | 717, CR-001 | Pass | `evidence/IMP-717-image-input-green.log` | `Tests  1 passed (1)` |
| IMP-unit-live-production-green | `agy-production-live`, `AGY_LIVE=1` | `8f14c009f1` | real agy, Hydrogen | test | CR-001 | Pass | `evidence/IMP-unit-live-production-green.log` | `Tests  2 passed (2)` |
| IMP-unit-live-mcp-team-red | `agy-mcp-team-live`, `AGY_LIVE=1`, before the 717 fixes | `8f14c009f1` | real agy, Hydrogen | test harness | CR-001; 717 (FU-008) red | Fail (stale evidence path) | `evidence/IMP-unit-live-mcp-team-red.log` | `ENOENT … tickets/in-progress/antigravity-cli-runtime-redesign-20260924/implementation-local-mcp-team-live.json` |
| IMP-unit-live-mcp-team-red-dispatcher | same, after the path fix | `a683b7be84` | real agy, Hydrogen | test harness | 717 (FU-009) red | Fail (no process dispatcher) | `evidence/IMP-unit-live-mcp-team-red-dispatcher*` | `send_message_to {"content":"MCP-MARKER-TEAM-5127","recipient_address":"/recipient"}` → `calling "tools/call": Internal error`; `expected [] to have a length of 1` |
| IMP-unit-live-mcp-team-green | same, after both 717 fixes | `5d93e52c86` | real agy, Hydrogen | test harness + the real AGY MCP call | CR-001; 717 | Pass | `evidence/IMP-unit-live-mcp-team-green*` | `Tests  2 passed (2)` (Team member and Org member deliver their marker) |
| IMP-typecheck-ir002 | `pnpm -C autobyteus-server-ts typecheck` | `5d93e52c86` | node 22 | all changed tests; whole server | AC-008 | Pass | `evidence/IMP-typecheck-ir002.log` | `965 in 296 files (baseline 965 in 296 files)`, `[typecheck] PASS` |
| IMP-ac002-grep (IR-002) | `git grep -n "gemini-3.8-flash" -- autobyteus-server-ts/tests` | after `d6cfc028fa` | — | test tree | AC-002 | Pass (every hit classified) | `evidence/IMP-ac002-grep.txt` | 161 hits; the antigravity unit hits are only `agy-call-throughput`, `agy-compaction-checkpoint`, `agy-stream-event-converter`, `agy-stream-process`, `agy-turn-lifecycle` (model id as a string) |


**DEC-001 confirmed:** `gemini-4-hydrogen-medium` made every exact tool call the samples asked for (701 gate: daemon via `run_command`, `ALIVE` reply; background task: daemon, continued work, Stop; context files: opened attachments). The Neon fallback was not needed.

- Base merged this round: `No`
- Not run, and why: IR-002: none of the four `AGY_LIVE=1` tests is left unrun (three green, `agy-restore-live` red only at autobyteus-718's step). IR-001: Live suites outside the DEC-003 sample were not run (typecheck only, Non-Goals): `agy-background-task-updates-live`, `agy-compaction-rotation-live`, `agy-native-image-*`, `agy-runtime-stop-recovery-live`, `agy-team-inter-agent-roundtrip`, `agy-switch-back-live`, `agy-native-tool-result-content-live`, `agy-capsule-tool-registry` (CR-04), the AGY rows of `agent-initiated-collaborators`, `available-agent-runtimes-live-agents`, `agent-semantic-memory-live`, `work-journal-live-runtimes`, `long-command-time-limits-live`, `token-meter-tps-live`, `github-credential-proxy-runtime-shells`. Any of them may carry the same kind of stale read the samples did (FU-002, FU-004); none was found by reading beyond those.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: test code only.

## Downstream Coverage Hints / Suggested Scenarios

- One live AGY suite per family on the API/E2E checkout, one at a time at load ≤ 40; a red run with a retired `AGY_E2E_MODEL` fails in setup.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- API/E2E validation of the sample and the scripted step-4 suite on its own checkout of the committed tree.
