# Design Review Report — autobyteus-820 (Settings follows a switch; the switch form is Settings' model area)

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch/tickets/in-progress/autobyteus-820-settings-after-switch/requirements-doc.md` (Approved, SR-003; DEC-008 Product amendment)
- Upstream Investigation Notes: `…/investigation-notes.md` (E1–E13, all Read)
- Upstream Solution Revision Record: `…/solution-revision-record.md` (SR-001..SR-003)
- Reviewed Design Spec: `…/design-spec.md` (SR-003, one body)
- Supplemental Task Artifacts Reviewed: the behavior-defining Product spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/switch-model-settings-820/ui-ux-spec.md` (Approved, revision 262c1cb8, integrated bb5492ab; VIS-001..016 listed), `product-design-request.md`, `evidence/founder-*.png`
- Relevant Solution Revision IDs: SR-003 (SR-002 reviewed in ARCH-REV-001)
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: revision after ARCH-REV-001 (Fail, AR-001..004), handoff-architecture-review.md (SR-003)
- Prior Review Round Reviewed: ARCH-REV-001
- Latest Authoritative Round: ARCH-REV-002
- Current-State Evidence Basis: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-820-settings-after-switch`, branch `codex/autobyteus-820-settings-after-switch`, commit `2792354efb`, base `origin/personal` `631ac539d6` (0 commits behind on 2026-12-13). Server paths are under `autobyteus-server-ts/src/`, web paths under `autobyteus-web/`.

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
| UC-001 | Pass | Pass (two switch routes only, live-agent-root-of.ts; callers run-events-composition.ts:125, failed-turn-continuation-composition.ts:34-42) | Pass (DS-001; DS-003 desktop and phone) | Confirmed | — |
| UC-002 | Pass | Pass | Pass | Confirmed | — |
| UC-003 | Pass | Pass (E4, E5, E13) | Pass (DS-002 per-scope compare in both edit owners) | Confirmed | — (AR-001, AR-002 resolved); AR-005 Low for the delegated follow's order |
| UC-004 | Pass | Pass | Pass | Confirmed | — |
| UC-005 | Pass | Pass (E7, E9, E13) | Pass (phone `allowed`/`suggested` through `useRuntimeScopedModelSelection`) | Confirmed | — (AR-003 resolved) |
| UC-006 | Pass | Pass (E12; `AUTOMATIC_SWITCH_TASK_KIND` from the contracts package) | Pass | Confirmed | — |
| UC-007, UC-008 | Pass | Pass | Pass (an unrelated tree change compares equal and changes nothing) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| Product ui-ux-spec.md + VIS-001..016 | Pass | Pass (requirements Document status, design SR-002 section) | Pass | Pass (one body; DEC-008 amends the note wording, confirmed by Product) | Pass (DEC-007, DEC-008) | — |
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
| DS-002 Settings follows a launch change | Pass | Pass (re-read, compare per scope, act only on a change; both edit owners) | `existingRunConfigStore`, `delegatedLaunchDraftStore`; view state in the two containers | Primary (web) | Pass (AR-005 Low: when `followRowChanges` runs) |
| DS-003 switch form | Pass | Pass (desktop and phone) | TurnFailureSwitchPicker; RunSettingsCard / MobileRuntimeModelRows | Primary (web) | Pass |

One body; the note is a new state, separate from `reconciliationRequired`/`refreshNote` (AR-004 resolved).

## Boundary Encapsulation Verdict

| Boundary | Verdict | Notes |
| --- | --- | --- |
| Roots' switch classes (validation of `llmConfig`) | Pass | Roots stay unaware of trees, as for a Save |
| `RunSettingsCard` (model and settings rows everywhere) | Pass | `catalog`, `suggested` pass-throughs |
| `MobileRuntimeModelRows` | Pass | `allowed`/`suggested` filter through the one selection composable, no second source |

## Existing Capability / Subsystem Reuse Verdict

| Need | Decision sound | Verdict | Notes |
| --- | --- | --- | --- |
| Report a launch change | Pass | Pass | Reuses `ChildRowsFeed.rowChanged` (child-rows-feed.ts:31-41; `chainOf(run)` includes the run, delegation-index.ts:127; `containerOf` wired, collaboration-composition.ts:359) |
| Re-read Settings | Pass | Pass | `reloadCanonical` (existingRunConfigEditActions.ts:90-102) |
| Phone layout signal | Pass | Pass | Exists: `isMobileRemoteAccessRuntime()` (utils/remoteAccess/mobileRuntime, used by UserMessage.vue:109) |

## Ownership Overlap Verdict

| Item | Owners | Holds | Problem |
| --- | --- | --- | --- |
| Unsaved launch edits in an open Settings view | `existingRunConfigStore.followRunChange()` and `delegatedLaunchDraftStore.followRowChanges()`, one rule; the containers combine marks through `switchedUnderEditNote` | Pass | — (AR-002 resolved) |
| Who reports a launch change | Save (`launchSaved`) and switch (`launchChanged`), both to `rowChanged` | Pass | One report |

## Dependency Graph Verdict

No new server module edges (compositions → agent-collaboration exists). Web `conversation → run-settings` and `conversation → mobile/newRun` are component reuse, allowed. Composition order checked: `launchChanged` closes over `currentCollaboration` (build-studio-server.ts:292); `runEvents.startSwitching` (:347) and `composeFailedTurnContinuation` (:395) run after it, so the closure is set before use. `Pass`.

## Interface Boundary Verdict

| Interface | Verdict | Notes |
| --- | --- | --- |
| `switch_to.llm_config` (optional, nullable) | Pass | — |
| `launchChanged(rootIdentity)` | Pass | Both roots expose `rootIdentity` (root-team-run.ts:213; standalone-agent-run-root.ts:155); report on `switched` and `switched_not_posted` (the committed outcomes, agent-runtime-switch-request.ts) |
| `RunSettingsCard` `catalog`, `suggested` | Pass | — |
| `MobileRuntimeModelRows` `allowed`, `suggested` | Pass | AR-003 resolved |
| `followRunChange()`, `followRowChanges(rows)` | Pass | Per-scope compare with `existingAgentRunSelectionsEqual`; decision table complete |

## Shared Structures, File Mapping, Removal, Legacy

- Shared structures: `Pass`. `AUTOMATIC_SWITCH_TASK_KIND` moves to `autobyteus-collaboration-stream-contracts` (the server already depends on it, package.json).
- File mapping: `Pass` (both stores, the phone rows and composable, the note helper, contracts dist).
- Removal: `Pass` (`turnFailure.picker.explain`, the picker's own `ChatModelMenu` markup and chip).
- Legacy: `Pass` (an older client without `llm_config` behaves as today).

## Design Walk Verdict

`Pass`. My walks:

- UC-001/002, delegated Team copy member, no edit: report → `rowChanged` → the delegating run's held tree re-reads → the row shows the new launch and source.
- MP-001 (UC-007 with edits and an unrelated tree change): `followRunChange()` re-reads, every scope compares equal, nothing changes, Save stays enabled.
- UC-003, Team run: B switched, A edited → B applied in place, no note. B switched while B edited → B marked, line "B now uses …", Save disabled; Refresh drops B's edit and applies.
- MP-002 (delegated row with an edit, switched): `followRowChanges` sees the row's tree launch ≠ `originals[key]` → marked, note, Save disabled; Refresh drops it. This holds only when it compares the re-read rows (AR-005).
- UC-005 phone: `isMobileRemoteAccessRuntime()` → `MobileRuntimeModelRows` with `allowed`/`suggested` → only runnable runtimes/models, Suggested group first, help line.
- UC-002 router switch: `model_router` + `AUTOMATIC_SWITCH_TASK_KIND` → reason and source line, no "View decision".
- UC-004, UC-006, UC-008: hold. Org unit: escalation trigger at step 0.

## Material Premise Validation

### MP-001 — A run's tree changes while its Settings holds unsaved edits, without a launch change
- Related: REQ-003, UC-003, UC-007 (preserved), AC-004, AC-009.
- Trigger: a stopped run whose subtree changes without its own launch changing. Three ways: a delegated run below it, which has its own liveness (useDelegatedRunRows.ts "F-62"), delegates again; a held peer run's summary changes (run-status-service.ts:29); or a Team run follows its definition (`runPartsChanged`).
- Forward path: Task entries change → `DelegationIndex.entriesChanged` → `reportChildRows` for the delegating run and every ancestor (delegation-index.ts:177-190), or `runPartsChanged` for every ancestor (:140-148) → `ChildRowsFeed.changed` → `RUN_TREE_CHANGED` for the run → `treeRevision` → DS-002 `followRunChange()` with `dirty` true.
- Consequence: a false "This run now uses …" note and a disabled Save on a run whose launch is unchanged.
- Reachability: `Reachable`. Review consequence: AR-001, resolved in SR-003 (compare per scope).

### MP-002 — A delegated row has a pending edit when its run is switched
- Trigger: the delegating run's Settings is open; the copy is stopped, so its member row is editable; the person edits it, then switches that member from its failed-turn card (UC-001 covers stopped runs).
- Reachability: `Reachable`. Review consequence: AR-002, resolved in SR-003 (`followRowChanges`).

## Review Decision

`Pass`. One Low finding (AR-005, category 3), named for implementation to fix in passing. AR-001..AR-004 are resolved.

## Findings

### AR-005 — When `followRowChanges` runs is unstated
- Type: Design Impact (writing). Severity: Low, category 3.
- Protects: REQ-003, AC-004 (a delegated row with an edit).
- Problem: DS-002 says "on a revision change, both edit owners re-read … then compare", and passes `rows` to `followRowChanges`. For delegated rows the re-read is the tree store's own, also triggered by the notice. If `followRowChanges` runs on the revision watch, it compares the rows from before the re-read, finds no change, and the later rows are never compared.
- Required update (implementation, in passing): call `followRowChanges` from a watch on the held tree's rows (after the tree store's answer), not from the revision watch. Also: `MobileRunSettings` has no delegated rows today, so on the phone only `existingRunConfigStore` contributes marks.

## Prior Findings (ARCH-REV-001)

| Finding | Status | Verified in |
| --- | --- | --- |
| AR-001 | Resolved | DS-002 re-read + per-scope compare (`existingAgentRunSelectionsEqual`), decision table, DEC-008 note lines for Team/Org; walk row "UC-007 … (MP-001)" |
| AR-002 | Resolved | `delegatedLaunchDraftStore.followRowChanges()`, Ownership row, mapping row, spec tests |
| AR-003 | Resolved | `MobileRuntimeModelRows` `allowed`/`suggested` through `useRuntimeScopedModelSelection`; signal `isMobileRemoteAccessRuntime()` (mobileRuntime.ts:35) |
| AR-004 | Resolved | One body; note stated as new; handoff at SR-003 |
| Suggestion | Adopted | `AUTOMATIC_SWITCH_TASK_KIND` in collaboration-stream-contracts |

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 9.5 | AR-005 (Low) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 9.95 / 10. Pass bar met in every category (lowest 9.5).

## Classification

N/A (Pass).

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`); informational notice to Solution Designer.

## Residual Risks

- An Org unit's container path: an escalation trigger, checked at step 0 (`containerOf` is wired).
- An exception thrown after a committed switch but before the outcome returns (for example in the standalone root's notice post) skips the report; the next tree change or reopening shows the launch. This is not a finding.

## Latest Authoritative Result

- Review Decision: `Pass`.
- Material-Premise Gate: `Pass` (MP-001, MP-002 Reachable).
- Score: overall 9.95/10. Category below 10: 3 = 9.5 (AR-005, Low).
- Notes: the server design, the per-scope follow in both edit owners, and the desktop and phone forms are sound and verified in code. The founder's standing rule makes this Pass the design approval.
