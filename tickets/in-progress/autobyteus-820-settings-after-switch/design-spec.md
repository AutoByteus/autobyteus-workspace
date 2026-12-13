# Design Spec — Settings follows a switch; the switch form is Settings' model area (autobyteus-820)

## Solution and approval basis
- **Revision:** SR-002: the UI parts revised to the approved Product UI/UX spec (see "SR-002: the approved UI" at the end). SR-001 was put on hold before review.
- **Requirements:** [requirements-doc.md](requirements-doc.md), Approved at SR-001: the Task's direction plus the founder's words in this conversation (2026-12-13).
- **Design approval:** the founder's standing rule is that an architecture-review Pass counts as his design approval. He asked for "your reasonable solution design".
- **Investigation:** [investigation-notes.md](investigation-notes.md), E1–E11. Every finding is `Read`; the reproduction is Sequence step 0.
- **Authorities read:**
  - design-principles.md (read in this conversation for autobyteus-778);
  - the worktree's DESIGN.md (rules 7, 9 and 13 apply);
  - GLOSSARY.md ("delegated run", never "copy" in new texts);
  - docs/design-cases.md (a case is added, below).

## Current-state read
- **How Settings gets a launch.** Settings shows a run's launch from one of two readers:
  - the run's own settings (`GetAgentRunResumeConfig` / `GetTeamRunResumeConfig`), loaded once per opening (E3);
  - for a delegated run, the delegating run's tree row (`runTreeStore`, built from that run's own files at each read), re-read only on a `RUN_TREE_CHANGED` notice (E5).
- **When the server sends that notice** (E6):
  - Sent: a stopped run's Settings Save (`launchSaved` → `ChildRowsFeed.rowChanged`).
  - Not sent: an in-place runtime switch, whether automatic at a usage limit or the user's Switch and continue.
  - Both switch routes pass through one per-kind translation, `compositions/live-agent-root-of.ts`:
    - `liveAgentRootOf` serves the usage-limit switch;
    - `agentInputTargetOf` serves the failed-turn continuation.
- **The two failures.**
  - A delegated run's row keeps its old launch.
  - An open Settings view never re-reads its run (E4).
- **The switch form** (E7, E8):
  - It is autobyteus-83's `TurnFailureSwitchPicker`: a `ChatModelMenu` with no settings rows.
  - The wire `switch_to` and the server (`llmConfig: null`) carry no settings.
  - Settings' own rows are `RunSettingsCard` (E9). Its model row is the same `ChatModelMenu`, and its Thinking row (`ChatThinkingControl`) covers every model setting in the schema.

## Task size and risk
- **task_size: Medium.** About 25 files across server, one contracts package (src and tracked dist) and the web.
- **architectural_risk: High.**
  - It changes a strict wire schema shared by two stream contracts and the web.
  - It adds a change report to the switch path of every root kind.
- **Escalation triggers:**
  - Step 0 does not reproduce the stale row.
  - An Org unit's switch does not reach the trees that hold it.
  - `ChatModelMenu` inside `RunSettingsCard` cannot take the node reading's catalog and the suggestion.
  Any of these goes back to the Solution Designer.

## Data contract
| Message | Boundary | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- |
| `switch_to` (inside `CONTINUE_TURN`) | Web → server, agent and team/org streams (`continueTurnSwitchToSchema`, `autobyteus-agent-presentation-contracts`) | `runtime_kind`, `llm_model_identifier` (existing); **`llm_config`: object, optional, nullable** (new) | The settings the user chose for the new model. Absent or null means the model's defaults, as today. | `TurnFailureSwitchPicker` via `switchToWire` | `continue-turn-command.ts` `readSwitchTo` → `FailedTurnContinuation` |
| `ContinueSwitchTo` (domain) | In process | adds `llmConfig: Record<string, unknown> \| null` | as above | `readSwitchTo` | `FailedTurnContinuation` → `AgentRuntimeSwitchRequest.launch.llmConfig` (field exists) |
| `InPlaceRuntimeSwitchInput.launch` | In process (standalone) | adds `llmConfig` | as above | `StandaloneAgentRunRoot.switchAgentRuntime` | `StandaloneInPlaceRuntimeSwitch` validation and commit |

- **Validation:** both roots validate the new launch with `request.launch.llmConfig` where they pass `null` today:
  - `TeamMemberRuntimeSwitch`;
  - `StandaloneInPlaceRuntimeSwitch`.
  The validator's verdict is the existing refusal path (`inPlaceSwitchRefusal`): a value the model refuses fails before anything changes (REQ-005). Model Routing's automatic switch keeps sending `llmConfig: null` (REQ-006).
- **Persisted data:** none new. The committed launch already stores `llmConfig`. No migration.
- **Compatibility:** an older client that sends no `llm_config` keeps today's behavior. DESIGN.md rule 9 makes no promise from new clients to old servers.

## Spines
- **DS-001: a switch reports its change.**
  1. `RootActions.switchAgentRuntime` in `live-agent-root-of.ts` (both routes).
  2. The root switches and commits, as today.
  3. On outcome `switched` or `switched_not_posted` (a committed launch), it calls `launchChanged(rootIdentity)` = `CollaborationComposition.rowChanged`, the same report a Settings Save makes.
  4. `ChildRowsFeed.changed` runs for the run and every run above it (and the Org container), which publishes `run_tree_changed` and `RUN_TREE_CHANGED`.
  The identity is the root's own: the same `create*RootExecutionIdentity` a Save uses for that run kind. An Org unit is a standalone root of its own, whose container is reached through `containerOf`, to be checked at step 0.
- **DS-002: Settings follows its run.**
  1. A new `useFollowRunLaunchChanges()` (`autobyteus-web/composables/runSettings/`) is used by both Settings containers: `ExistingRunConfigEditor.vue` and `MobileRunSettings.vue`.
  2. It holds the loaded run on `/ws/run-status` while Settings shows it. Desktop already holds it through `useDelegatedRunRows`; the phone gets the same hold.
  3. It watches `runStatusStore`'s `treeRevision` of `existingRunConfigStore.loadTarget`'s run. On a change it calls a new store action, `followRunChange()`:
     - nothing dirty and nothing in flight: `reloadCanonical()` (the existing loader);
     - otherwise: it keeps the edits and sets the existing refresh-required state, whose note offers Refresh (DEC-004).
  4. Delegated rows need nothing new: the tree store re-reads on the same notice.
- **DS-003: the switch form.**
  1. `TurnFailureSwitchPicker` renders `RunSettingsCard` with `fields: ['model','thinking']`.
  2. Its `values` are the selected option plus its `llmConfig` (`null` until changed, which means the model's defaults, as Settings shows them).
  3. It passes the node reading's `catalog` and `suggested`.
  4. A model change sets `llmConfig: null`, the same rule as Settings (`ExistingRunConfigEditor.vue:358-363`). A Thinking change sets `llmConfig`.
  5. Submit emits `{runtimeKind, llmModelIdentifier, llmConfig}`, then `switchToWire` → `llm_config`.
  `RunSettingsCard` gains two optional pass-through props, `catalog` and `suggested`, which go to its `ChatModelMenu`, and shows the existing "Suggested" chip when `suggested` equals the value. The picker's own chip, `ChatModelMenu` use and model row markup are removed, so there is one model area in the product.

## Ownership
- **`live-agent-root-of.ts`** owns the report: it is the one translation both switch routes use. The roots stay unaware of trees, as they are for a Save.
- **`existingRunConfigStore`** owns how Settings follows a change (`followRunChange`); the composable only wires the signal for both containers.
- **`RunSettingsCard`** owns the look and behavior of the model and settings rows everywhere. `TurnFailureSwitchPicker` owns only the loading, the list of models that can run now, the suggestion, and its buttons.
- **The roots' switch classes** own the validation of the requested settings.

## Dependency rules
- No new module edges on the server.
  - `compositions → agent-collaboration/delegation` (`RootExecutionIdentity`) exists.
  - Web `conversation → run-settings` (`RunSettingsCard`) is new and allowed: a component reusing a shared settings component.

## File mapping
| Path | Change |
| --- | --- |
| `autobyteus-agent-presentation-contracts/src/continue-turn-dtos.ts` + tracked `dist/continue-turn-dtos.*` | `llm_config` optional, nullable; rebuild dist |
| `autobyteus-server-ts/src/services/agent-streaming/continue-turn-command.ts` | `readSwitchTo` reads `llm_config` (object or null; anything else is invalid, as today) |
| `autobyteus-server-ts/src/agent-collaboration/execution/services/failed-turn-continuation.ts` | `ContinueSwitchTo.llmConfig`; pass it in `launch` |
| `autobyteus-server-ts/src/agent-team-execution/services/team-member-runtime-switch.ts` | validate with `request.launch.llmConfig` |
| `autobyteus-server-ts/src/agent-execution/services/standalone-in-place-runtime-switch.ts`, `standalone-agent-run-root/domain/standalone-agent-run-root.ts` | `InPlaceRuntimeSwitchInput.launch.llmConfig`; validate with it |
| `autobyteus-server-ts/src/compositions/live-agent-root-of.ts` | `launchChanged` after a committed switch, for both functions |
| `autobyteus-server-ts/src/compositions/run-events-composition.ts`, `failed-turn-continuation-composition.ts`, `build-studio-server.ts` | pass `launchChanged: (run) => currentCollaboration.rowChanged(run)` |
| `autobyteus-web/services/runContinuation/continueTurnTypes.ts` | `llmConfig` in `ContinueTurnSwitchTo` and `switchToWire` |
| `autobyteus-web/components/conversation/TurnFailureSwitchPicker.vue` | `RunSettingsCard` with model and thinking rows |
| `autobyteus-web/components/conversation/segments/TurnFailureSegment.vue` and the stream services that send `CONTINUE_TURN` (`AgentStreamingService.ts`, `teamClientMessageFactory.ts`) | carry `llmConfig` |
| `autobyteus-web/components/run-settings/RunSettingsCard.vue` | `catalog`, `suggested` props; suggested chip |
| `autobyteus-web/stores/existingRunConfigStore.ts` (or `existingRunConfigEditActions.ts`) | `followRunChange()` |
| `autobyteus-web/composables/runSettings/useFollowRunLaunchChanges.ts` (new) | the signal for both containers |
| `autobyteus-web/components/workspace/config/ExistingRunConfigEditor.vue`, `components/mobile/views/MobileRunSettings.vue` | use it |
| `docs/design-cases.md` | a case: two places that pick a model must share one control; a launch change must be reported by every path that commits one |
| Tests | server unit tests (report on each outcome, `llm_config` parse, validation with settings); web specs (picker rows, follow on revision, dirty case); the browser probe of REQ-008 |

## Change sequence
0. **Reproduce first**, on an isolated node with scripted runtimes: a delegated Team copy's member fails a turn and is switched with Switch and continue. Record its Settings and tree row showing the old launch, before any fix. Also check whether the founder's Settings case, an unswitched run, still shows its own launch. The probe stays as the regression test.
1. Contract field and dist; the server passes and validates settings.
2. The `launchChanged` report.
3. Web: Settings follows its run.
4. Web: the switch form.
5. Tests, docs and the design case.

## Design walk
| Use case | Result |
| --- | --- |
| UC-001, delegated Team copy's member | DS-001 reports → its tree row is re-read → Settings shows the new launch; DS-003 carries the settings |
| UC-001, standalone run / root Team member | DS-001 reports for the root → DS-002 re-reads its own settings |
| UC-002 | Same report through `liveAgentRootOf`; `llmConfig` stays null |
| UC-003 | DS-002: re-read, or refresh-required with the edits kept |
| UC-004 | The tree and the run's own settings are read fresh from the server's files |
| UC-005 | DS-003 |
| UC-006 | The values are current (DS-001/002); the lock line is the existing text, which names no model |
| UC-007, 008 | Unchanged (a Save already reports) |

## Risks
- `RUN_TREE_CHANGED` triggers a re-read of Settings for any tree change of the run, not only a launch change. That is cheap (one query) and only while Settings is shown.
- An Org unit's container path (escalation trigger).

## SR-002: the approved UI (Product spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/switch-model-settings-820/ui-ux-spec.md`)
The UI must match the approved spec and its references VIS-001..016. These points revise DS-002 and DS-003; the server design (DS-001, `switch_to.llm_config`) is unchanged.

- **DS-003, the switch form (UXJ-001, UXJ-004):**
  - **Desktop:** the form is `RunSettingsCard` with the model and thinking rows.
    - The thinking row shows each of the model's settings rows, for example Fast mode, as Settings does.
    - `RunSettingsCard` takes the node reading's `catalog` and `suggested`, and shows the "Suggested" chip while the suggestion is chosen; the chip wraps under the menu on a narrow row.
    - `ChatModelMenu` shows a "Suggested" group above the runtimes.
    - The card is at most 32rem (512 px) wide. Cancel and then "Switch and continue" sit right under the rows, at the card's right. In the empty case, Cancel is alone at the right.
  - **Phone:** the form is the phone Settings' rows, `components/mobile/newRun/MobileRuntimeModelRows.vue`, as `MobileRunSettings.vue` uses them, with their bottom sheets.
    - "Suggested" is the Model row's help line.
    - Cancel keeps its size on the left; "Switch and continue" fills the rest of the row.
    - The picker chooses the desktop or phone rows by the same layout signal the conversation already uses for the phone shell; the implementation names it.
  - The line "Switches this run to the model you pick, then continues the failed turn." is removed (`turnFailure.picker.explain`).
  - Kept: "Switch and continue", "Cancel", the loading and empty texts, and every outcome text.
- **DS-002, Settings follows a switch (UXJ-002, UXJ-003):**
  - No edits: the values update in place (`reloadCanonical`). A running run's rows stay locked. A delegated copy keeps its lock line.
  - With unsaved edits: the edits stay and Save is disabled. A note with Refresh says "This run now uses {{model}} ({{runtime}})." (zh-CN "此运行现在使用 {{model}}（{{runtime}}）。").
    - On desktop it is the existing amber note line in `ExistingRunSettings`.
    - On the phone it is a new amber row with the same sentence and Refresh, above the rows of `MobileRunSettings.vue`.
    - The store keeps the newly read launch's model and runtime for the note: `followRunChange()` reads the run before it decides whether to apply.
  - Refresh replaces the edits with the run's current values.
- **Source line (UXJ-003, DEC-006, REQ-010):** a person's switch shows none. A Model Router switch shows its reason at the top of the card and "Model Router · runtime switch" under the rows, never "View decision". The web hides "View decision" for a source whose `taskKind` is the automatic switch's ("runtime switch"); the delegation's decision locator stays for every other source.
- **File mapping additions:**
  - `components/chat/ChatModelMenu.vue` (the "Suggested" group);
  - `components/mobile/newRun/MobileRuntimeModelRows.vue` (if the form needs a prop for the catalog and suggestion);
  - `components/mobile/views/MobileRunSettings.vue` (the note row);
  - `components/run-settings/RunSubjectCard.vue`, `RunMemberRow.vue` (View decision rule);
  - `localization/messages/{en,zh-CN}/{runSettings,turnFailure}.ts`.
- **Tests:** the browser probe (REQ-008) compares against VIS-001..016 on desktop (1440×900) and phone (412×915) widths.
