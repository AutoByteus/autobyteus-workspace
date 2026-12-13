# Design Spec — Settings follows a switch; the switch form is Settings' model area (autobyteus-820)

## Solution and approval basis
- **Revision:** SR-003. It resolves ARCH-REV-001 (on SR-002): AR-001..004 and the suggestion. The Product UI is folded into the body; there is no overlay section any more.
- **Requirements:** [requirements-doc.md](requirements-doc.md), Approved at SR-002.
  - The behavior-defining supplement is the Product-owned spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/switch-model-settings-820/ui-ux-spec.md` with VIS-001..016, approved under DEC-007, plus the Product amendment for the note of another agent (DEC-008).
- **Design approval:** the founder's standing rule is that an architecture-review Pass counts as his design approval. ARCH-REV-002 passed SR-003 (9.95/10, 2026-12-13). AR-005 (Low) is to be fixed in implementation: `followRowChanges` runs on the held tree's rows after the re-read.
- **Investigation:** [investigation-notes.md](investigation-notes.md), E1–E13. Every finding is `Read`; the reproduction is Sequence step 0.
- **Authorities read:**
  - design-principles.md;
  - the worktree's DESIGN.md (rules 7, 9 and 13);
  - GLOSSARY.md ("delegated run", never "copy" in new texts);
  - docs/design-cases.md (a case is added).

## Current-state read
- **How Settings gets a launch.** Settings reads a run's launch from one of two places:
  - the run's own settings (`GetAgentRunResumeConfig` / `GetTeamRunResumeConfig`, `existingRunConfigStore`), loaded once per opening (E3);
  - for a delegated run, the delegating run's tree row (`runTreeStore`, built from that run's own files at each read), re-read on `RUN_TREE_CHANGED` (E5).
- **Who owns unsaved edits.** They have two owners: `existingRunConfigStore` for the run's own scopes, and `delegatedLaunchDraftStore` for delegated rows (`edits`/`originals` per `DelegatedTargetKey`, E13). The editor ORs both for dirty and Save.
- **When the server sends a tree notice** (E6):
  - A Settings Save (`launchSaved` → `ChildRowsFeed.rowChanged`) sends one.
  - So do changes unrelated to a launch: a delegated run below re-delegating, a peer summary, a Team following its definition.
  - An in-place runtime switch sends none. Its two routes are `liveAgentRootOf` (usage limit) and `agentInputTargetOf` (failed-turn continuation), both in `compositions/live-agent-root-of.ts`.
- **The switch form** is autobyteus-83's `TurnFailureSwitchPicker` (`ChatModelMenu`, no settings rows). The wire `switch_to` and the server (`llmConfig: null`) carry no settings (E7). Settings' rows:
  - desktop: `RunSettingsCard` (Model with `ChatModelMenu`; Thinking with `ChatThinkingControl` over the model's schema);
  - phone: `MobileRuntimeModelRows`, whose runtimes and models come from `useRuntimeScopedModelSelection`, which lists every enabled one (E9, E13).

## Task size and risk
- **task_size: Medium**, about 30 files.
- **architectural_risk: High:** a shared strict wire schema, the switch path of every root kind, and two edit owners.
- **Escalation triggers:** go back to the Solution Designer if any of these happens:
  - Step 0 does not reproduce the stale row.
  - An Org unit's switch does not reach the trees that hold it.
  - `MobileRuntimeModelRows` cannot be limited to the allowed list without duplicating `useRuntimeScopedModelSelection`.

## Data contract
| Message | Boundary | Field | Meaning | Written by | Read by |
| --- | --- | --- | --- | --- | --- |
| `switch_to` (in `CONTINUE_TURN`) | Web → server; one schema owner, `continueTurnSwitchToSchema` in `autobyteus-agent-presentation-contracts` (src and tracked dist), imported by the team and collaboration contracts | `runtime_kind`, `llm_model_identifier`; **`llm_config`: object, optional, nullable** | The chosen settings. Absent or null means the model's defaults, as today. | Picker → `switchToWire` | `readSwitchTo` → `FailedTurnContinuation` |
| `ContinueSwitchTo`, `InPlaceRuntimeSwitchInput.launch` | In process | `llmConfig` | as above | | the roots' switch validation and commit |
| `AUTOMATIC_SWITCH_TASK_KIND` | Server and web (suggestion) | `"runtime switch"` | The task kind of a Model Routing switch's `model_router` source. It moves to `autobyteus-collaboration-stream-contracts` (`launch-source-dtos.ts`, src and dist), beside the source DTO. | `runtime-selection-rule.ts` imports it | web "View decision" rule |

- **Validation:** `TeamMemberRuntimeSwitch` and `StandaloneInPlaceRuntimeSwitch` validate with `request.launch.llmConfig` where they pass `null` today. Their refusal path is unchanged (REQ-005). The automatic switch keeps `null` (REQ-006).
- **Persisted data:** none new; no migration. An older client without `llm_config` keeps today's behavior. DESIGN.md rule 9 makes no promise from new clients to old servers.

## Spines
### DS-001: a committed switch reports its launch change (server)
In `live-agent-root-of.ts`, the `RootActions.switchAgentRuntime` of each kind does the following:
1. It calls the root as today.
2. On `switched` or `switched_not_posted`, it calls `launchChanged(root.rootIdentity)`.
3. `launchChanged` is `CollaborationComposition.rowChanged`, the same report a Save makes. `ChildRowsFeed` notifies the run, every run above it and the Org container.

`liveAgentRootOf(resolved, launchChanged)` and `agentInputTargetOf(resolved, agentRunId, dirs, launchChanged)` take it. `run-events-composition.ts` and `failed-turn-continuation-composition.ts` pass `currentCollaboration.rowChanged`; both run after the collaboration exists (build-studio-server.ts:292, 347, 395).

### DS-002: Settings follows a launch change (web), and only a launch change
- **Signal.** `useFollowRunLaunchChanges()` is used by `ExistingRunConfigEditor.vue` and `MobileRunSettings.vue`. While Settings shows a run, it holds that run on `/ws/run-status` and watches the run's `treeRevision` (`runStatusStore`).
- **Re-read, then compare per scope (AR-001).** On a revision change, both edit owners re-read without applying, then compare each scope's newly read launch with the loaded original:
  - `existingRunConfigStore.followRunChange()` re-reads the run's own settings and compares per scope: the agent `/`, each Team or Org scope address.
  - `delegatedLaunchDraftStore.followRowChanges(rows)` compares each delegated row's tree launch (the tree store re-reads on the same notice) with `originals[key]` for keys with edits (AR-002).
  - A scope's launch is its runtime, model and settings (`existingAgentRunSelectionsEqual`).
- **Decision per scope:**
| Scope after the re-read | Owner action |
| --- | --- |
| Launch unchanged | Nothing; notices unrelated to a launch change nothing (MP-001). |
| Changed, no unsaved edit on it | Apply in place: the new original and draft (own run), or nothing (a delegated row without an edit already shows the tree's new launch). |
| Changed, with an unsaved edit on it | Keep the edit. Mark the scope `switchedUnderEdit` with the new launch's model and runtime. Save is disabled while any scope is so marked. Refresh drops the marked scopes' edits and applies the current launch. |

- **The note** is new, separate from the existing refresh-required state (`reconciliationRequired` with `refreshNote`, which stays for its own cases). There is one note per view, with one Refresh:
  - The lines follow DEC-008, Product's amendment:
    - a standalone agent run: "This run now uses {{model}} ({{runtime}})." (the approved sentence);
    - a Team or Org run: always "{{name}} now uses {{model}} ({{runtime}})." (zh-CN "{{name}} 现在使用 {{model}}（{{runtime}}）。"), also for the agent on screen;
    - several agents: one line each, the agent on screen first, then member-tree order, with a single Refresh.
  - On desktop, the note is the existing warning note line in `ExistingRunSettings` (where `refreshNote` shows), with Refresh after the last line. On the phone, it is a new amber row above the rows in `MobileRunSettings`, with the lines stacked and Refresh at the right of the first line.
  - Names are the agent names Settings already shows (`unsavedNames` rule).
- **The owner** of the combined view state ("any scope marked", the note lines) is `ExistingRunConfigEditor` for desktop and `MobileRunSettings` for the phone. Each combines the two stores, as the editor already does for dirty. A small shared helper, `switchedUnderEditNote(ownMarks, delegatedMarks, shownKey)`, builds the lines once for both.

### DS-003: the switch form is Settings' model area (web)
- **Signal for phone or desktop:** `isMobileRemoteAccessRuntime()` (`utils/remoteAccess/mobileRuntime.ts`), the phone shell's existing signal (AR-003).
- **Desktop** (UXJ-001, VIS-001..008):
  - `RunSettingsCard` with `fields: ['model','thinking']`. The thinking row shows each of the model's settings, for example Fast mode.
  - New optional props `catalog` (the node reading's list of what can run now) and `suggested`, passed to `ChatModelMenu`.
  - The "Suggested" chip shows while the suggestion is chosen.
  - `ChatModelMenu` shows a "Suggested" group above the runtimes when given `suggested`.
  - The card is at most 32rem wide. Cancel and then "Switch and continue" sit under the rows, at the right; in the empty case Cancel is alone.
- **Phone** (VIS-013, 014):
  - `MobileRuntimeModelRows` gains optional `allowed: readonly ChatModelOption[] | null` and `suggested: ChatModelOption | null`.
  - With `allowed`, its runtime and model sheets list only those runtimes and models, through `useRuntimeScopedModelSelection`'s existing filtering, extended by an allow-list input rather than a second source.
  - With `suggested`, the model sheet has a "Suggested" group first, and the Model row's help line says "Suggested" while it is chosen.
  - Cancel keeps its size on the left; "Switch and continue" fills the rest of the row.
- **Both:**
  - The values are the selected option plus `llmConfig`: `null` until the user changes a setting, which means the defaults; a model change resets it to `null`, as Settings does.
  - Submit emits `{runtimeKind, llmModelIdentifier, llmConfig}`.
  - The explanation line `turnFailure.picker.explain` is removed. Every other text stays.
- **Source line** (UXJ-003, DEC-006, REQ-010): "View decision" is hidden when the source is `model_router` with `taskKind === AUTOMATIC_SWITCH_TASK_KIND` (from the contracts package), in `RunSubjectCard.vue` and `RunMemberRow.vue`. A person's switch records `settings` and shows no line.

## Ownership
| Concern | Owner |
| --- | --- |
| Reporting a committed switch | `live-agent-root-of.ts` (the one translation both routes use) |
| Own-run edits under a switch | `existingRunConfigStore.followRunChange()` |
| Delegated-row edits under a switch | `delegatedLaunchDraftStore.followRowChanges()` |
| The combined note, Save and Refresh | `ExistingRunConfigEditor` (desktop), `MobileRunSettings` (phone), through `switchedUnderEditNote` |
| Model and settings rows | `RunSettingsCard` (desktop), `MobileRuntimeModelRows` (phone) |
| The switch form's loading, list, suggestion and buttons | `TurnFailureSwitchPicker` |
| Validating requested settings | the roots' switch classes |

## Dependency rules
- No new server module edges.
- On the web, `conversation → run-settings` and `conversation → mobile/newRun` are new and allowed: a component reusing the shared settings rows.

## File mapping
| Path | Change |
| --- | --- |
| `autobyteus-agent-presentation-contracts/src/continue-turn-dtos.ts` + tracked `dist/` | `llm_config` |
| `autobyteus-collaboration-stream-contracts/src/launch-source-dtos.ts` + tracked `dist/` | `AUTOMATIC_SWITCH_TASK_KIND` |
| `autobyteus-server-ts/src/run-history/domain/runtime-selection-rule.ts` | import the constant |
| `autobyteus-server-ts/src/services/agent-streaming/continue-turn-command.ts` | read `llm_config` |
| `autobyteus-server-ts/src/agent-collaboration/execution/services/failed-turn-continuation.ts` | pass `llmConfig` |
| `autobyteus-server-ts/src/agent-team-execution/services/team-member-runtime-switch.ts` | validate with it |
| `autobyteus-server-ts/src/agent-execution/services/standalone-in-place-runtime-switch.ts`, `standalone-agent-run-root/domain/standalone-agent-run-root.ts` | `llmConfig` in the input; validate with it |
| `autobyteus-server-ts/src/compositions/live-agent-root-of.ts`, `run-events-composition.ts`, `failed-turn-continuation-composition.ts` | `launchChanged` |
| `autobyteus-web/services/runContinuation/continueTurnTypes.ts`, `components/conversation/segments/TurnFailureSegment.vue`, `services/agentStreaming/AgentStreamingService.ts`, `teamClientMessageFactory.ts` | carry `llmConfig` |
| `autobyteus-web/components/conversation/TurnFailureSwitchPicker.vue` | the desktop and phone rows, layout and buttons |
| `autobyteus-web/components/run-settings/RunSettingsCard.vue`, `components/chat/ChatModelMenu.vue` | `catalog`, `suggested`, chip, "Suggested" group |
| `autobyteus-web/components/mobile/newRun/MobileRuntimeModelRows.vue`, `composables/useRuntimeScopedModelSelection.ts` | `allowed`, `suggested` |
| `autobyteus-web/stores/existingRunConfigStore.ts` (and its actions file) | `followRunChange()`, per-scope marks, Save disabled while marked, Refresh |
| `autobyteus-web/stores/delegatedLaunchDraftStore.ts` | `followRowChanges()`, marks, Save disabled, Refresh |
| `autobyteus-web/composables/runSettings/useFollowRunLaunchChanges.ts` (new), `utils/runSettings/switchedUnderEditNote.ts` (new) | the signal; the note lines |
| `autobyteus-web/components/workspace/config/ExistingRunConfigEditor.vue`, `components/run-settings/ExistingRunSettings.vue`, `components/mobile/views/MobileRunSettings.vue` | wire the follow, the note and Save |
| `autobyteus-web/components/run-settings/RunSubjectCard.vue`, `RunMemberRow.vue` | the "View decision" rule |
| `autobyteus-web/localization/messages/{en,zh-CN}/{runSettings,turnFailure}.ts` (+ generated) | the note texts; remove `picker.explain` |
| `docs/design-cases.md` | the case: two places that pick a model share one control; every path that commits a launch reports it; a follow rule compares what changed |
| Tests | server: the report on each outcome, `llm_config` parse, validation with settings. Web specs: picker rows (desktop and phone), the allow-list, per-scope follow (unchanged, changed without edit, changed with edit) for both stores, the note lines, "View decision". The browser probe (REQ-008) against VIS-001..016. |

## Change sequence
0. Reproduce on an isolated node with scripted runtimes: a delegated Team copy's member is switched with Switch and continue, and its Settings and tree row keep the old launch. The probe stays as the regression test.
1. The contracts (field and constant) and their dist; the server passes and validates settings.
2. DS-001, the report.
3. DS-002, the per-scope follow for both stores, and the note.
4. DS-003, the form on desktop and phone, and the "View decision" rule.
5. Tests, docs and the design case.

## Design walk
| Case | Result |
| --- | --- |
| UC-001, delegated Team copy's member, no edit | DS-001 → the tree row is re-read → Settings shows the new launch (VIS-006); DS-003 carries settings |
| UC-001, a stopped delegated row with an edit (MP-002) | `followRowChanges` marks it; the edit stays, the note shows and Save is disabled; Refresh drops it (AR-002) |
| UC-001, standalone run or root Team member | DS-001 → DS-002 re-reads its own settings and compares per scope |
| UC-002 | Same report; `model_router` source with no "View decision" |
| UC-003, Team run, member B switched while member A has edits | B changed, no edit: applied. A unchanged: nothing. No note. |
| UC-003, Team run, B switched while B has edits | Note line "B now uses …" (also when B is shown, DEC-008); Save disabled |
| UC-007 with pending edits and an unrelated tree change (MP-001) | The re-read compares equal; nothing changes and Save stays enabled (AR-001) |
| UC-004 | Fresh reads of the run's settings and the tree |
| UC-005, desktop and phone | DS-003 (VIS-001..008, 013, 014) |
| UC-006 | Current values beside the existing lock line |
| UC-008 | Unchanged |

## Review findings resolution (ARCH-REV-001)
| Finding | Resolution |
| --- | --- |
| AR-001 | Re-read, then compare per scope; act only on a changed launch; a note line per changed scope with edits, naming the agent (DEC-008) |
| AR-002 | `delegatedLaunchDraftStore.followRowChanges()`, same rule; mapping and spec tests |
| AR-003 | `MobileRuntimeModelRows` `allowed` and `suggested` inputs through the existing selection composable; the signal is `isMobileRemoteAccessRuntime()` |
| AR-004 | Folded: one body, the note stated as new, the handoff updated |
| Suggestion | `AUTOMATIC_SWITCH_TASK_KIND` in the contracts package |

## Risks
- An Org unit's container path (escalation trigger).
- One extra settings read per tree notice while Settings is shown (cheap).
