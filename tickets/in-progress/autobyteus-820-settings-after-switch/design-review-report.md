# Design Review Report — autobyteus-820 (Settings follows a switch; the switch form is Settings' model area)

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch/tickets/in-progress/autobyteus-820-settings-after-switch/requirements-doc.md` (Approved, SR-002)
- Upstream Investigation Notes: `…/investigation-notes.md` (E1–E12, all Read)
- Upstream Solution Revision Record: `…/solution-revision-record.md` (SR-001, SR-002)
- Reviewed Design Spec: `…/design-spec.md` (SR-002; section "SR-002: the approved UI" revises DS-002/DS-003)
- Supplemental Task Artifacts Reviewed: the behavior-defining Product spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/switch-model-settings-820/ui-ux-spec.md` (Approved, revision 262c1cb8, integrated bb5492ab; VIS-001..016 listed), `product-design-request.md`, `evidence/founder-*.png`
- Relevant Solution Revision IDs: SR-002 (SR-001 was held before review, never reviewed)
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete, SR-002 (handoff-architecture-review.md "SR-002 update")
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: ARCH-REV-001
- Current-State Evidence Basis: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch`, branch `codex/autobyteus-820-settings-after-switch`, commit `6d12c2490e`, base `origin/personal` `631ac539d6` (0 commits behind on 2026-12-13). Server paths are under `autobyteus-server-ts/src/`, web paths under `autobyteus-web/`.

## Routing Classification Review

- Task size: `Medium`. Architectural risk: `High` (a strict wire schema shared by two stream contracts and the web; a change report on the switch path of every root kind).
- Independent Architecture Review required by the classification: `Yes`.
- Classification evidence or correction required: none. Design approval is not `Pending` (standing rule); the UI is approved through DEC-007.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`.
- Approved requirements understood: after every in-place switch (person's or Model Router's, every run kind) the server reports the launch change as a Save does; every Settings view shows the current launch and source; open Settings follows a switch (in place without edits; with edits, keep them, show "This run now uses {{model}} ({{runtime}})." with Refresh, Save disabled); the switch form is Settings' own model and settings rows (desktop `RunSettingsCard`, phone `MobileRuntimeModelRows`), only models that can run now, the suggestion first and marked; `switch_to.llm_config` carries the chosen settings; source-line rules of DEC-006 / REQ-010; a beta release.
- Scope guardrail confirmed: UC-001..006 in scope; UC-007/008 preserved; 815/771/777, Model Routing policy and Settings redesign out.
- Every prospective blocking finding traceable to an approved UC/REQ/AC: `Yes`.
- Use cases missing from the design: none. Statements about existing code opened at their lines: E3–E12 hold.

| UC ID | Design Alignment | Current-State Evidence | Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Pass | Pass (two switch routes only: `liveAgentRootOf` and `agentInputTargetOf`, live-agent-root-of.ts; callers run-events-composition.ts:125, failed-turn-continuation-composition.ts:34-42) | Pass (DS-001, DS-003 desktop); phone form see AR-003 | Needs Correction | AR-003 |
| UC-002 | Pass | Pass (usage-limit switch through `LiveAgentRoots` → `liveAgentRootOf`) | Pass | Confirmed | — |
| UC-003 | Fail | Pass (E4, E5) | Fail: the follow rule fires on any tree change, and the delegated rows' pending edits are not covered | Needs Correction | AR-001, AR-002 |
| UC-004 | Pass | Pass | Pass | Confirmed | — |
| UC-005 | Pass (desktop) | Pass (E7, E9) | Phone rows' inputs undecided | Needs Correction | AR-003 |
| UC-006 | Pass | Pass (E12; `node.routing.decision` shown only for `model_router`, RunMemberRow.vue:53) | Pass | Confirmed | — |
| UC-007, UC-008 | Pass | Pass | Pass for the Save itself; a pending edit during an unrelated tree change: AR-001 | Needs Correction | AR-001 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| Product ui-ux-spec.md + VIS-001..016 | Pass | Pass (requirements Document status, design SR-002 section) | Pass | Pass with the design's SR-002 section; the DS-002/DS-003 bodies above it still describe SR-001 (AR-004) | Pass (DEC-007) | AR-004 |
| evidence/founder-*.png, product-design-request.md | Pass | Pass | Pass | Pass | Evidence | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Root cause explicit | Pass | E6: no switch path calls `ChildRowsFeed.rowChanged`; E4: open Settings never re-reads | — |
| Refactor decision | Pass | None needed; reuse of `RunSettingsCard` / `MobileRuntimeModelRows` | — |
| Reproduction | Pass | Sequence step 0, kept as the regression probe | — |

## Data Contract Verdict

| Record / Message | Meaning/Writer/Reader | Identities/Lifecycle | Checked against real deps | Verdict |
| --- | --- | --- | --- | --- |
| `switch_to.llm_config` | Pass | Pass | Pass: one schema owner, `continueTurnSwitchToSchema` (autobyteus-agent-presentation-contracts/src/continue-turn-dtos.ts:8); the team and collaboration stream contracts import it (team-control-message-dtos.ts:2,34; root-execution-view-dtos.ts:2,166) | Pass |
| `ContinueSwitchTo.llmConfig`, `InPlaceRuntimeSwitchInput.launch.llmConfig` | Pass | Pass | Pass: `AgentRuntimeSwitchRequest.launch.llmConfig` exists; both roots validate with `llmConfig: null` today (team-member-runtime-switch.ts:37; standalone-agent-run-root.ts:197 drops it) | Pass |
| Sources after a switch (DEC-006) | Pass | Pass | Pass (runtime-selection-rule.ts:142-154; tree rows carry `choiceReason`/`taskKind`, run-tree-records.ts launchSourceDtoOf) | Pass |

## Persisted-Data Transition Verdict

N/A: no stored shape changes; the committed launch already stores `llmConfig`.

## Spine Inventory Verdict

| Spine | Readable | Narrative | Owner | Attached | Verdict |
| --- | --- | --- | --- | --- | --- |
| DS-001 switch reports its change | Pass | Pass | `live-agent-root-of.ts` | Primary | Pass |
| DS-002 Settings follows its run | Pass | Fail: the trigger is "the run's tree changed", not "its launch changed"; delegated edits not on the spine | existingRunConfigStore | Primary (web) | AR-001, AR-002 |
| DS-003 switch form | Pass | Pass (desktop); phone inputs undecided | TurnFailureSwitchPicker / RunSettingsCard | Primary (web) | AR-003 |

Overlay: the DS-002 and DS-003 bodies, the Ownership and File mapping above the SR-002 section, and the handoff's "Documents"/"Design in short" still describe SR-001 (the existing refresh-required note; `ChatModelMenu` only; SR-001 documents). AR-004 (Low).

## Boundary Encapsulation Verdict

| Boundary | Verdict | Notes |
| --- | --- | --- |
| Roots' switch classes (validation of `llmConfig`) | Pass | Roots stay unaware of trees, as for a Save |
| `RunSettingsCard` (model and settings rows everywhere) | Pass | `catalog`, `suggested` pass-throughs |
| `MobileRuntimeModelRows` | Fail | See AR-003: its model source is internal (`useRuntimeScopedModelSelection`) |

## Existing Capability / Subsystem Reuse Verdict

| Need | Decision sound | Verdict | Notes |
| --- | --- | --- | --- |
| Report a launch change | Pass | Pass | Reuses `ChildRowsFeed.rowChanged` (child-rows-feed.ts:31-41; `chainOf(run)` includes the run, delegation-index.ts:127; `containerOf` wired, collaboration-composition.ts:359) |
| Re-read Settings | Pass | Pass | `reloadCanonical` (existingRunConfigEditActions.ts:90-102) |
| Phone layout signal | Pass | Pass | Exists: `isMobileRemoteAccessRuntime()` (utils/remoteAccess/mobileRuntime, used by UserMessage.vue:109) |

## Ownership Overlap Verdict

| Item | Owners | Holds | Problem |
| --- | --- | --- | --- |
| Unsaved launch edits in an open Settings view | `existingRunConfigStore` (own run: `dirty`, :97-105) and `delegatedLaunchDraftStore` (delegated rows: `edits`, `originals`, :42-128); the editor combines both (`draftStore.dirty \|\| delegatedDraft.dirty`, ExistingRunConfigEditor.vue:39, 374-386) | Fail | DS-002 gives the "follow a switch" rule to `existingRunConfigStore` only and says "delegated rows need nothing new". The second owner of edits is not covered (AR-002). |
| Who reports a launch change | Save (`launchSaved`) and switch (`launchChanged`), both to `rowChanged` | Pass | One report |

## Dependency Graph Verdict

No new server module edges (compositions → agent-collaboration exists). Web `conversation → run-settings` and `conversation → mobile/newRun` are component reuse, allowed. Composition order checked: `launchChanged` closes over `currentCollaboration` (build-studio-server.ts:292); `runEvents.startSwitching` (:347) and `composeFailedTurnContinuation` (:395) run after it, so the closure is set before use. `Pass`.

## Interface Boundary Verdict

| Interface | Verdict | Notes |
| --- | --- | --- |
| `switch_to.llm_config` (optional, nullable) | Pass | — |
| `launchChanged(rootIdentity)` | Pass | Both roots expose `rootIdentity` (root-team-run.ts:213; standalone-agent-run-root.ts:155); report on `switched` and `switched_not_posted` (the committed outcomes, agent-runtime-switch-request.ts) |
| `RunSettingsCard` `catalog`, `suggested` | Pass | — |
| `MobileRuntimeModelRows` for the switch form | Fail | "if the form needs a prop": it does; inputs unstated (AR-003) |
| `followRunChange()` | Fail | Its decision input is unstated (AR-001) |

## Shared Structures, File Mapping, Removal, Legacy

- Shared structures: `Pass`. Suggestion: the web hides "View decision" by comparing `taskKind` with the server's `AUTOMATIC_SWITCH_TASK_KIND` text ("runtime switch", runtime-selection-rule.ts:142). Exporting that value from the contracts package would keep the two in step.
- File mapping: `Pass` apart from AR-002/003's missing rows (`stores/delegatedLaunchDraftStore.ts`; the phone rows' props).
- Removal: `Pass` (`turnFailure.picker.explain`, the picker's own `ChatModelMenu` markup and chip).
- Legacy: `Pass` (an older client without `llm_config` behaves as today).

## Design Walk Verdict

`Fail`. My walks:

- UC-001/002, delegated Team copy member: switch commits → `launchChanged(team root identity)` → `rowChanged` → the copy's run and every run above → the delegating run's held tree re-reads → the member row shows the new launch and its source. Holds.
- UC-001, standalone / root Team member / Org unit: the root's own identity → `RUN_TREE_CHANGED` for the run (and the Org container through `containerOf`) → DS-002 re-reads. Holds; the Org unit stays an escalation trigger.
- **UC-007 with a pending edit and an unrelated tree change:** a person stops a run to change its model, edits (`dirty`), and a delegated run below it (still working) starts its own delegation, or a held peer run's summary changes, or the Team follows its definition. Each sends `RUN_TREE_CHANGED` for every run above (`chainOf`, delegation-index.ts:127-133; run-status-service.ts:29; `runPartsChanged`). DS-002 calls `followRunChange()`, which keeps the edits, shows "This run now uses {{model}} ({{runtime}})." and disables Save, although the run's launch did not change (AR-001).
- **UC-003 on a Team run:** a member is switched while the Team's Settings has edits. The note names one `{{model}} ({{runtime}})`; which member's, or the Team default, is not stated (AR-001).
- **UC-003 for the founder's case, a delegated copy member shown in the delegating run's Settings, with a pending edit on that row** (the copy stopped, so its row is editable; then the member is switched from its failed-turn card, which UC-001 allows for a stopped run): the tree re-reads; `delegatedLaunchDraftStore` keeps `edits[key]` and `originals[key]` from before the switch (setTargets only reloads options, :88-92). The row keeps showing the edit, no note appears, Save stays enabled and would overwrite the switch (AR-002; REQ-003, AC-004).
- **UC-005 on the phone:** `MobileRuntimeModelRows` takes `runtimeKind`, `llmModelIdentifier`, `seedModelIdentifier`, `llmConfig`, `disabled` (:54-60). Its runtimes and models come from `useRuntimeScopedModelSelection` (every enabled runtime, every model). Listing only what can run now, the "SUGGESTED" group in the Model sheet (VIS-014) and the "Suggested" help line (VIS-013) need inputs the design leaves as "if needed" (AR-003).
- UC-002, UC-004, UC-006, UC-008: hold.

## Material Premise Validation

### MP-001 — A run's tree changes while its Settings holds unsaved edits, without a launch change
- Related: REQ-003, UC-003, UC-007 (preserved), AC-004, AC-009.
- Trigger: a stopped run whose subtree changes without its own launch changing. Three ways: a delegated run below it, which has its own liveness (useDelegatedRunRows.ts "F-62"), delegates again; a held peer run's summary changes (run-status-service.ts:29); or a Team run follows its definition (`runPartsChanged`).
- Forward path: Task entries change → `DelegationIndex.entriesChanged` → `reportChildRows` for the delegating run and every ancestor (delegation-index.ts:177-190), or `runPartsChanged` for every ancestor (:140-148) → `ChildRowsFeed.changed` → `RUN_TREE_CHANGED` for the run → `treeRevision` → DS-002 `followRunChange()` with `dirty` true.
- Consequence: a false "This run now uses …" note and a disabled Save on a run whose launch is unchanged.
- Reachability: `Reachable`. Review consequence: AR-001.

### MP-002 — A delegated row has a pending edit when its run is switched
- Trigger: the delegating run's Settings is open; the copy is stopped, so its member row is editable; the person edits it, then switches that member from its failed-turn card (UC-001 covers stopped runs).
- Reachability: `Reachable` (narrow, but it is AC-004's member with an unsaved edit). Review consequence: AR-002.

## Review Decision

`Fail` — Design Impact. Three Medium findings (categories 5, 7, 11) and one Low (category 3).

## Findings

### AR-001 — Settings follows every tree change, not a launch change; the note's subject for a Team or Org run is unstated
- Type: Design Impact. Severity: Medium, category 11 (Design Walk).
- Protects: REQ-003 ("when it has unsaved edits, it keeps them and says the run changed"), UC-003, UC-007 (preserved Save), AC-004, AC-009.
- Problem: DS-002 watches the run's `treeRevision` and, with edits pending, always keeps them, shows "This run now uses {{model}} ({{runtime}})." and disables Save. `RUN_TREE_CHANGED` is sent for many changes that are not this run's launch: a delegated run below it changing its rows, a peer summary, a Team following its definition (MP-001). The SR-002 text says `followRunChange()` "reads the run before it decides whether to apply", but not what it compares. For a Team or Org run the canonical holds a default and per-member launches, and the note names one model and runtime without saying whose.
- Required update: state the decision input. After the re-read, compare the run's newly read launch(es) with the loaded canonical's original selection(s), per scope. Act only when they differ: clean → apply; edits → keep them, note, Save disabled. When nothing differs and the view is clean, it may refresh silently; when edits are pending, do nothing. For a Team/Org run, say what the note names (for example the changed member: "{{member}} now uses …", or the first changed scope), within the Product spec's sentence, or route the wording back to Product if it needs a new sentence.
- Recipient: Solution Designer.

### AR-002 — Pending edits on a delegated row are not covered by the follow rule
- Type: Design Impact. Severity: Medium, category 5 (Ownership Overlap And Reuse).
- Protects: REQ-003, AC-004 ("Settings is open on the member during the switch … with an unsaved edit, the edit stays, the note shows, Refresh shows the new values"), UC-001/UC-003 for a delegated copy member (the founder's case).
- Problem: open Settings has two owners of unsaved launch edits: `existingRunConfigStore` (the run's own scopes) and `delegatedLaunchDraftStore` (the delegated rows; `edits`, `originals`). The editor combines them for `dirty` and Save. DS-002 gives "follow a switch" only to the first and states that delegated rows need nothing new. When a delegated row with a pending edit is switched (MP-002), the tree row updates, but the draft keeps its edit and its pre-switch original: no note, Save enabled, and Save would overwrite the switch.
- Required update: name the owner and rule for delegated edits. When a row's launch in the re-read tree differs from `originals[key]` and the row has an edit, keep the edit, show the same note for that row (or the panel's note naming the row), and disable Save until Refresh, which drops the delegated edits too. Add `stores/delegatedLaunchDraftStore.ts` to the mapping and a spec test.
- Recipient: Solution Designer.

### AR-003 — The phone form's inputs are left "if needed"
- Type: Design Impact. Severity: Medium, category 7 (Interface Boundaries).
- Protects: REQ-004 ("only models that can run now … the suggestion first and preselected"), UC-005, AC-006, VIS-013, VIS-014.
- Problem: on the phone the form is `MobileRuntimeModelRows`, "if the form needs a prop for the catalog and suggestion". It does. Its props are `runtimeKind`, `llmModelIdentifier`, `seedModelIdentifier`, `llmConfig`, `disabled` (MobileRuntimeModelRows.vue:54-60). Its runtime list and model list come from `useRuntimeScopedModelSelection` (every enabled runtime and every model of it, :67-78). So it would list models that cannot run now, and has no "SUGGESTED" sheet group (VIS-014) or "Suggested" help line (VIS-013). The phone/desktop choice is also left to the implementation, though the signal exists (`isMobileRemoteAccessRuntime()`).
- Required update: state the phone rows' new inputs, matching the desktop card's `catalog` and `suggested`. That covers the allowed runtimes and models from the node reading, the suggestion as a first sheet group, and the help line. Say that the settings rows keep using the model's schema. Name the signal.
- Recipient: Solution Designer.

### AR-004 — The SR-002 section overlays a body that still describes SR-001
- Type: Design Impact (writing). Severity: Low, category 3.
- Problem: DS-002 above says the edits case "sets the existing refresh-required state"; the existing state is `reconciliationRequired` with `runSettings.existing.refreshNote` (ExistingRunConfigEditor.vue:192-198; ExistingRunSettings.vue:276), not the new sentence with Save disabled. DS-003, Ownership and the File mapping above omit the phone rows and `ChatModelMenu`'s Suggested group. The handoff's "Documents" and "Design in short" still describe SR-001.
- Required update: fold the SR-002 section into DS-002, DS-003, Ownership and the File mapping, so one text is authoritative. Say whether the note reuses the refresh-required state or is a new state.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 9.5 | AR-004 (Low) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 8 | AR-002 (Medium) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 8 | AR-003 (Medium) |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 8 | AR-001 (Medium) |

Overall: 9.4 / 10 (average of 11 categories). Pass bar not met (categories 5, 7, 11 at 8).

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- An Org unit's container path: an escalation trigger, checked at step 0 (`containerOf` is wired).
- An exception thrown after a committed switch but before the outcome returns (for example in the standalone root's notice post) skips the report; the next tree change or reopening shows the launch. This is not a finding.
- Suggestion: share `AUTOMATIC_SWITCH_TASK_KIND` with the web through the contracts package instead of repeating the text.

## Latest Authoritative Result

- Review Decision: `Fail` (Design Impact).
- Material-Premise Gate: `Pass` (MP-001, MP-002 Reachable).
- Score: overall 9.4/10. Categories below 10: 3 = 9.5 (AR-004), 5 = 8 (AR-002), 7 = 8 (AR-003), 11 = 8 (AR-001).
- Notes: the server design (DS-001, `switch_to.llm_config`) and the desktop switch form are sound and verified in code. The findings are in how open Settings decides it must follow, who owns delegated edits, and the phone form's inputs.
