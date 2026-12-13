# Investigation — autobyteus-820

## Investigation meta
- Solution Designer, 2026-12-13.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch`, branch `codex/autobyteus-820-settings-after-switch`, base `origin/personal` at 631ac539d6.
- Authorities read: requirements-engineering.md, finding-the-cause.md and ticket-scope.md for requirements; design-principles.md (read in this conversation for autobyteus-778) and the worktree's DESIGN.md for design.
- **Method:** every finding below is `Read` (source on the base commit). No run was reproduced yet. The founder's app, nodes and data were not touched, as the Task requires. The reproduction is the first implementation step (design-spec Sequence step 0), on an isolated node with scripted runtimes.

## Request
- **The Task:** Settings shows the old runtime and model after a switch. The founder's two screenshots are `evidence/founder-7-conversation.png` and `founder-8-settings.png`.
- **The founder, in this conversation:** the switch form (`evidence/founder-9-switch-form.png`) has no model settings and a different look from Settings. Fix both in this ticket, with a release.

## Screenshot facts (Read from the images)
- **E1** The two screenshots are of two different team runs. The conversation is of the implementation engineer of the team run titled "Release the new homepag…". Settings is of the implementation engineer of the team run titled "Installed apps must surviv…". Both team runs are rows under another run in the left tree, so they are delegated Team copies.
- **E2** The Settings card shows "Team default" as the source and the delegated-copy lock line "Stop this copy to change its model; its next message resumes it on the new model." (`runSettings.delegated.stopToChange`). So this is a delegated Team copy's member, read from the delegating run's tree rows.

## Source facts (Read)
- **E3** `autobyteus-web/components/workspace/config/ExistingRunConfigEditor.vue`:
  - Settings loads the run's own settings (`loadAgentCanonical` / `loadTeamCanonical`) when the selected run or the node binding changes (watch at :146-154). It loads again only after Stop, Save or Refresh (`existingRunConfigEditActions.reloadCanonical`).
  - The panel mounts with `v-else-if` and is keyed by the selected run (`RunConfigPanel.vue:17`), so each opening reads afresh.
  - A delegated run's rows come from the run tree (`useDelegatedRunRows.ts`, `trees.rowsOf`), which the server builds from each delegated run's own files (`run-tree-records.ts:61-101`, read fresh at each read).
- **E4** No code path re-reads an open Settings view on a runtime switch. Neither the web (`grep runtimeChanged|RUNTIME_SWITCH`: only the conversation's notice segment) nor the existing-run store follows one.
- **E5** `autobyteus-web/stores/runTreeStore.ts:43-137`: a held tree is re-read only on its run's `RUN_TREE_CHANGED` (`/ws/run-status`) or its view's `run_tree_changed`. `runStatusStore.ts:25`: `treeRevision` changes per held run on `RUN_TREE_CHANGED`.
- **E6** The server sends those notices only through `ChildRowsFeed` (`agent-collaboration/delegation/child-rows-feed.ts`), in two cases:
  - row changes in the `DelegationIndex`;
  - `rowChanged(run)` for "a saved launch" (`studio-run-model-config-service.ts:129,169` → `launchSaved` → `build-studio-server.ts:324`) and for peer summaries.
  An in-place runtime switch never calls it:
  - `RootTeamRun.switchAgentRuntime` → `TeamMemberRuntimeSwitch` / `TeamMemberRuntimeSwitchCommitter`;
  - `StandaloneAgentRunRoot.switchAgentRuntime`;
  - both reached through `compositions/live-agent-root-of.ts`'s per-kind `RootActions`, used by the usage-limit switch (`liveAgentRootOf`, `run-events-composition.ts:125`) and by the user's Switch and continue (`agentInputTargetOf`, `failed-turn-continuation-composition.ts`).
  **Conclusion:** a delegated run's tree row keeps the launch read before the switch, until the tree changes for another reason. Settings shows that row's old launch. The switch itself commits correctly into the run's own tree (`applySelectionToConfiguredMember`, `runtime-selection-rule.ts:162-189`), so its own Settings (not delegated) shows the new launch when it is opened afresh, but not while it is open (E4).
- **E7** The switch form (`autobyteus-web/components/conversation/TurnFailureSwitchPicker.vue`, autobyteus-83, commit 467b3fa333):
  - It uses `ChatModelMenu` with the node reading's catalog (only models that can run now) and a suggestion chip.
  - It has no settings rows, and submits `{runtimeKind, llmModelIdentifier}` only.
  - The wire `switch_to` (`autobyteus-agent-presentation-contracts/src/continue-turn-dtos.ts:8-11`, strict) has no settings.
  - The server passes `llmConfig: null` (`failed-turn-continuation.ts:99`). Both roots validate the new launch with `llmConfig: null`, which means the model's defaults (`team-member-runtime-switch.ts`, `standalone-in-place-runtime-switch.ts:99`). The standalone input type drops `llmConfig` (`InPlaceRuntimeSwitchInput.launch`).
- **E8** autobyteus-83's requirements (`tickets/done/turn-failure-error-and-continue/requirements-doc.md`, REQ-009/010, UC-013) ask only for the product's model menu with models that can run now, plus a suggestion. No requirement covered settings, so the gap is in that ticket's requirements, not a regression.
- **E9** Settings' own rows are `components/run-settings/RunSettingsCard.vue`:
  - `fields` selects rows; `model` uses `ChatModelMenu` with `lockedModels` to limit the list; `thinking` uses `ChatThinkingControl` over the model's schema, which holds reasoning effort, fast/service tier and the other settings.
  - `useRunSettingsPresentation().ensureCatalog(runtimeKind)` loads the schema.
  - A switch form can use this card with `fields: ['model','thinking']`. It needs only the suggestion chip, which `ChatModelMenu` already supports (`suggested`).
- **E10** The phone's `MobileRunSettings.vue` uses the same `useExistingRunConfigStore`, so it has E3/E4's behavior.
- **E11** The `switch_to` schema is shared by `autobyteus-team-stream-contracts` (`team-control-message-dtos.ts:34`) and `autobyteus-collaboration-stream-contracts` (`root-execution-view-dtos.ts:166`). The web sends it from `AgentStreamingService.ts` and `teamClientMessageFactory.ts`. The contract packages track `dist/`.

- **E12** (Read) Sources a switch records:
  - `runtime-selection-rule.ts:149-154` `inPlaceSwitchLaunchSource(cause)`: a person's switch (`cause` null) records `settings` (`SETTINGS_LAUNCH_SOURCE`). A Model Routing switch records `model_router` with `choiceReason` (the cause's reason, or "Chosen by the Model Router.") and `taskKind` "runtime switch" (`AUTOMATIC_SWITCH_TASK_KIND`). Otherwise it records `agent_history` or `node_fallback` (`RuntimeSwitchCause.chosenBy`).
  - It is used by both the Team committer and `standalone-in-place-runtime-switch.ts:74`.
  - The web shows `settings` with no origin text (`runMemberTree.ts:80`).
  - "View decision" comes from the delegator's decision locator for the row (`delegatedLaunchRows.ts:209`). The decision log holds delegation decisions; switches go to the separate `SwitchRecordLog`. So "View decision" beside a switch's `model_router` source would open the old delegation decision.

- **E13** (Read, for ARCH-REV-001):
  - `stores/delegatedLaunchDraftStore.ts:41-128` holds the delegated rows' unsaved edits (`edits`, `originals`, `dirty`, `edit`). `ExistingRunConfigEditor.vue` ORs it with `existingRunConfigStore.dirty`.
  - `components/mobile/newRun/MobileRuntimeModelRows.vue:54-60` takes `runtimeKind`, `llmModelIdentifier`, `seedModelIdentifier`, `llmConfig` and `disabled`, and lists runtimes and models through `useRuntimeScopedModelSelection`.
  - The phone signal is `utils/remoteAccess/mobileRuntime.ts:35` `isMobileRemoteAccessRuntime()`.
  - The existing refresh-required state is `reconciliationRequired` with `refreshNote` (`ExistingRunConfigEditor.vue:12,192`).
  - `RUN_TREE_CHANGED` also comes from re-delegation below and from peer summaries (review MP-001).

## Supplement inventory
- `evidence/founder-7-conversation.png`, `founder-8-settings.png`, `founder-9-switch-form.png`: the founder's screenshots; evidence only.

## Unknowns left to the reproduction (Sequence step 0)
- Whether the founder's Settings screenshot is a run that was ever switched (E1). The defect exists either way (E6), and the reproduction proves it on a delegated Team copy's member.
- Whether an Org unit's switch reaches the tree through `ChildRowsFeed.containerOf` (to be checked by the reproduction).
