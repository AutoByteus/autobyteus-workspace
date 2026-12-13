# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-003, approved; UC-001..008, REQ-001..010, AC-001..010, DEC-001..008)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (cited by the design; read where the design pointed)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-003)
- Design Spec Reviewed As Context: `design-spec.md` (SR-003: DS-001..003, data contract, dependency rules, file mapping, design walk)
- Supplemental Task Artifacts Reviewed As Context: Product UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/switch-model-settings-820/ui-ux-spec.md` (VIS-001..016, DEC-007) and the DEC-008 amendment
- Relevant Solution Revision IDs: SR-003
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002 Pass; AR-001..005)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (commit c2b6f6d3b0; product 9aad078bc4, evidence 4d7aa76705)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: the implementation engineer's IR-001 source review request (Medium / High)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Failure-origin fields: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`. A new server publication on both switch routes, a new web follow path across two stores, and a wire field added to a shared contract.
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. The classification matches the change (81 product files, +815/-206; the largest file delta is about 80 lines).

## Review Scope

- Changed implementation and behavior reviewed: base 631ac539d6 to product 9aad078bc4. Every changed source file across the three contract packages, the server and the web:
  - the contracts' `llm_config` and `AUTOMATIC_SWITCH_TASK_KIND`;
  - the server's report on commit (`switchReportingTo`), the settings passed through validation and commit, and the three stream handlers' `switchChoiceOf`;
  - the web's follow composable, the store follow and refresh code, the held-row follow, the note helper, the picker on desktop and phone, the allow-list in `useRuntimeScopedModelSelection`, the active icons and `hasRoutingDecision`;
  - localization, the phone icon bundle and `docs/design-cases.md`.
- Tests: the changed server and web specs, read for coverage of the design's test list.
- Explicit exclusions:
  - the two unstaged architecture-review ticket edits;
  - the untracked app SDK and brief-studio dist folders;
  - the tracked contract `dist` output, compared only through IMP-04-final (src and dist match);
  - the API/E2E-owned probes (`mobile-turn-failure-cases.mjs`, `turn-failure-demo-probe.mjs`), which are carried forward below.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. Problem 1: Settings stays stale after an in-place switch, whether manual (Switch and continue) or automatic (the usage-limit switch). Delegated rows read their launch from the delegating run's tree, and a switch never sent `rowChanged`. Problem 2: the switch form lacks Settings' model and settings rows, and `switch_to` carries no settings.
- Design spec's use cases and production paths verified against the implementation: yes, see the table.
- Design review report and round confirmed: ARCH-REV-002 Pass. AR-005 (follow on the held rows after the tree is published) is implemented, at `ExistingRunConfigEditor.vue:274-276` with `useDelegatedRunRows.heldRows`.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none
- Remaining material ambiguity: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001/002 (switch, then Settings follows; standalone and Team) | Confirmed | <ul><li>`live-agent-root-of.ts:20-23`: `switchReportingTo` calls `launchChanged(root.rootIdentity)` only on `switched` or `switched_not_posted`. Refusals don't report.</li><li>Both routes are wired at `:28-39`: the failed-turn continuation (`agentInputTargetOf`, `:76-82`) and the automatic switch (`liveAgentRootOf`, `:53-56`).</li><li>`build-studio-server.ts:348/396` pass `currentCollaboration.rowChanged`. It is a `const` (`:292`), and `rowChanged` is an arrow property (`collaboration-composition.ts:406`).</li><li>`child-rows-feed.ts:31` notifies the run's chain and its container.</li><li>Web: `useFollowRunLaunchChanges` watches `treeRevisionOf`, and `existingRunConfigStore.followRunChange` (`:127`) reads again and compares per scope (`existingRunLaunchFollow.ts:38-68`).</li></ul> | — |
| UC-003 (Team or Org member switched while it has edits) | Confirmed | <ul><li>`followRunLaunches.keepEdit` keeps the edit and marks the scope only when its saved launch changed. An unrelated scope's edit never blocks a clean update (`:41-49`).</li><li>Save is blocked at `existingRunConfigStore.ts:105`, `ExistingRunConfigEditor.vue:407/415` and `delegatedLaunchDraftStore.ts:67/163`.</li><li>Refresh drops only the marked scopes' edits (`refreshMarkedLaunches`, `:71-80`; `delegatedLaunchDraftStore.refreshSwitched`, `:141`).</li><li>The note follows DEC-008 (`switchedUnderEditNote.ts`).</li></ul> | — |
| UC-004 (delegated agent switched) | Confirmed | <ul><li>Delegated rows come from the held tree (`useDelegatedRunRows.heldRows`).</li><li>`followRowChanges` (`delegatedLaunchDraftStore.ts:133`) compares each edit's first-seen original with the row's newly published original (AR-005).</li><li>Covered by `ExistingRunConfigEditor.savedSnapshot.spec.ts` ("follows a delegated launch only after the held tree reread").</li></ul> | — |
| UC-005 (switch form: model plus settings, desktop and phone) | Confirmed | <ul><li>Desktop: `RunSettingsCard` with fields `['model','thinking']`, the node's catalog and the suggestion (`TurnFailureSwitchPicker.vue:74-81`).</li><li>Phone: `MobileRuntimeModelRows` with `allowed` and `suggested` (`:62-73`). The signal is `isMobileRemoteAccessRuntime()`. The allow-list has one source, `switchableModels`, and filters in `useRuntimeScopedModelSelection.ts:180/198-199`.</li><li>Settings stay null until edited, and a model change resets them on both forms (`TurnFailureSwitchPicker.vue:127-132`; `MobileRuntimeModelRows.updateModel` and `updateRuntimeKind`).</li><li>Submit sends `{runtimeKind, llmModelIdentifier, llmConfig}`.</li></ul> | — |
| UC-006 (settings sent and applied) | Confirmed | <ul><li>`continue-turn-dtos.ts:11`: `llm_config` is a nullish record of JSON values.</li><li>`switchToWire` parses with the shared schema, and all three stream clients use it: `AgentStreamingService.ts:301`, `TeamStreamingService.ts:177`, `agentOrgStreamingService.ts:230`.</li><li>The server maps it with `switchChoiceOf` (`llm_config ?? null`) and validates the requested settings (`standalone-in-place-runtime-switch.ts:99`, `team-member-runtime-switch.ts:37`). The Team commit stores the canonical selection (`:55`).</li><li>The automatic switch keeps `llmConfig` null (unchanged).</li></ul> | — |
| UC-007 (automatic-switch source line) | Confirmed | <ul><li>`hasRoutingDecision` (`runMemberTree.ts:95`) hides "View decision" for `model_router` with `AUTOMATIC_SWITCH_TASK_KIND`, in both `RunSubjectCard` and `RunMemberRow`.</li><li>The constant now lives in the collaboration contracts, and the server rule imports it from there.</li></ul> | — |
| UC-008 (active icons) | Confirmed | <ul><li>`modelOptions.ts` writes both names as literals, and `ChatModelOptionControl` and `RunSettingsCard` use `activeIcon`.</li><li>`bolt-solid`, `adjustments-horizontal-solid` and `exclamation-triangle` are all in `phone-icon-bundle.json` (checked by parsing the bundle at 9aad078bc4).</li></ul> | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry Surface | Shape | Forward Path | Expected Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-001..004, AC-001..005 | System + User | usage-limit listener, or a user's Switch and continue | the run's launch changes in place while Settings is open | failed-turn card; automatic switch | Normal | `switchReportingTo`, `rowChanged`, `RUN_TREE_CHANGED`, `followRunChange` or `followRowChanges` | Settings shows the new launch; with edits, a note, Save disabled, Refresh | requirements UC-001..004; design DS-001/002 | Supported Normal Scenario | Use |
| SC-2 | UC-003/004, DEC-004/008 | User | a person with unsaved edits on the switched agent | keep editing after seeing the note instead of pressing Refresh | Settings row menus | Explicit Edge | `changeDelegated`, then `delegatedLaunchDraftStore.edit` | the person's chosen value is shown and kept | UI spec TR-008 (note with Refresh or Cancel; edits kept); the row menus stay enabled | Supported Explicit Edge Scenario | Use |
| SC-3 | UC-005/006 | User | the user on the failed-turn card | pick a model and settings, then switch | the switch form on desktop and phone | Normal | picker, `switchToWire`, `switchChoiceOf`, validation, commit | the chosen settings are validated and committed | REQ/AC-006..008 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | After a switch marks a delegated row, choosing its pre-switch launch again deletes the edit, the first-seen original and the mark. The row then shows the switched launch, not the user's choice. | SC-2, DEC-004 (edits kept) | The person edits copy X (A to C), the run switches X to B, and the person picks A again instead of pressing Refresh. | <ul><li>`edit()` compares against `originals[key]`, which is still the pre-switch value A (`delegatedLaunchDraftStore.ts:124`), and deletes edit, original and mark.</li><li>`draftOf` falls back to the held row (`ExistingRunConfigEditor.vue:266`), so the menu shows B.</li><li>The person's choice is silently dropped. Picking A a second time works, because `originals` is then seeded from B.</li></ul> | code at 9aad078bc4; no spec covers it | Promote | This ticket | CR-001, Low (category 1). It is visible and recoverable, and nothing wrong is saved. |
| C-2 | In the own store, a marked scope stays marked if the person edits it to equal the switched launch, so the note and the Save block stay until Refresh. | DEC-008 ("a line only for an agent whose launch changed and that has unsaved edits") | The person matches the new launch exactly, settings included, by hand instead of pressing Refresh. | The note stays; Refresh clears it. No wrong value is shown or saved. | `existingRunLaunchFollow.ts:41-49`; there is no unmark on edit | Reject | — | The exact-match hand edit, with the same settings, is contrived next to the offered Refresh, and nothing incorrect results. |
| C-3 | The phone note names a scope that isn't open by its address segment, while the desktop uses the Org role. | DEC-008 | A phone draft with a marked scope that isn't open | The phone edits only the open scope's rows, so a scope that isn't open has no edit and can't be marked. | `MobileRunSettings.vue:140`; `runMemberTree.ts:357/405` | Reject | — | Not reachable. |
| C-4 | `followRunChange` returns early during Save or reconciliation, and the pending flag is already cleared, so a notice arriving then is not followed again. | SC-1 | A switch commits during the person's own Save | Save then reconciles with a fresh read. A switch on a saved inactive run concurrent with that run's Save needs artificial timing. | `useFollowRunLaunchChanges.ts:23-33`; `existingRunConfigStore.ts:127-129` | Reject | — | Contrived concurrency. The reconciliation read already covers the result. |
| C-5 | The shared `RunSettingsCard` carries `turn-failure-*` test ids when given a `catalog`. | naming contract | — | They are test hooks, only set from the switch's own input, and keep the existing probe selectors stable. | `RunSettingsCard.vue:7/468-472` | Reject | — | No problem caused; a preference. |
| C-6 | `readSwitchTo` now refuses unknown keys, using the shared strict schema. | data contract (DS data contract) | a client sending extra keys | The shared schema is strict by design; web clients build the shape with the same schema. | `continue-turn-command.ts` | Reject | — | Intended; one owner for the shape. |
| C-7 | The note order is own scopes first, then delegated rows. | DEC-008 ("then member-tree order") | Several marked agents | Delegated copies are their own section, after the members (`ExistingRunConfigEditor.vue` view `delegated`), so this is the screen order. | `ExistingRunConfigEditor.vue:328-345` | Reject | — | Matches the displayed tree order. |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass, with CR-001 (Low) | All UC rows traced above; refusals don't report; the automatic switch keeps null settings; the per-scope rules are unchanged, changed-clean or changed-under-edit; the Org container is reached through `containerOf` (IMP-02). CR-001 is the one edge. | CR-001 |
| Matches behavior-defining supplements | 1 | Pass | <ul><li>DEC-008 wording in en and zh-CN.</li><li>Desktop: the note is in the warning line with Refresh after it (`ExistingRunSettings.vue`).</li><li>Phone: an amber row with `role="alert"` and Refresh at the right.</li><li>The explanation line is removed.</li><li>The empty state shows Cancel only.</li><li>The suggestion chip on desktop; on the phone, the suggested model is listed first and the help text sits under Model.</li><li>IMP-11 previews.</li></ul> | — |
| Data contract followed | 2 | Pass | <ul><li>`llm_config` is optional and nullish, so old clients are unaffected.</li><li>One web shape (`ContinueTurnSwitchTo`) is converted once in `switchToWire`; the server reads `?? null`.</li><li>`metadataSelection` moved to a single owner (`existingRunLaunchFollow.ts`), removing two copies.</li></ul> | — |
| Persisted-data transition | 2 | N/A | No stored shape changes. The Team commit stores the canonical selection through the existing `replaceSelection`. | — |
| Reusable owned structures | 2 | Pass | The note helper is shared by desktop and phone; the picker reuses Settings' rows instead of owning a second form. | — |
| Shared-structure tightness | 2 | Pass | `ModelOption.activeIcon` replaces a computed name; `allowed` is a `Pick` of `AgentRunConfig` keys. | — |
| Data-flow spine preserved | 3 | Pass | DS-001's spine is switch, commit, report, `rowChanged`, tree notice, then follow. The report sits on the root boundary both routes share, not in each caller. | — |
| Off-spine concern clarity | 3 | Pass | The follow subscription is one composable; marks live with each draft owner. | — |
| Design health preserved | 4 | Pass | The design's owners are kept: `ExistingRunConfigEditor` and `MobileRunSettings` combine the two stores, and each store owns its own marks. | — |
| Ownership boundaries (P10) | 4 | Pass | <ul><li>The publication has one owner (`rowChanged`); no second notifier is added.</li><li>Allow-list filtering lives in the existing selection composable, not a phone copy (AR-003).</li></ul> | — |
| Existing capability reuse | 4 | Pass | Reuses `RunSettingsCard`, `MobileRuntimeModelRows`, `watchHeldRuns`, `refreshAgentResumeConfig`, `readRunConfig` and the planner factories. | — |
| Repeated coordination | 4 | Pass | The Save block is checked at the store level and once in the editor's combined `canSave`/`save`. | — |
| No unjustified duplication | 4 | Pass | `metadataSelection` is de-duplicated, and both streams use `switchChoiceOf`. | — |
| Empty indirection | 4 | Pass | `switchReportingTo` adds the report; `readRunLaunches` dispatches by kind; neither is a pass-through. | — |
| Authoritative Boundary Rule | 4 | Pass | The editor talks to the two stores, not their internals. The follow helpers are internal to `existingRunConfigStore`. | — |
| Dependency graph (P11) | 5 | Pass, with warnings recorded and reasons that hold | <ul><li>IMP-10 (`check:module-cycles --ticket 9aad078bc4`): 0 new reciprocal pairs, no server or package-direction change.</li><li>Two web cyclic-group warnings (depth 2: 92 to 94; depth 3: 94+6 to 109) come from planned edges: `conversation → run-settings` and `conversation → mobile/newRun` (design Dependency Rules), `mobile → utils/runSettings` (the note helper), `composables/runSettings → services/runStatus` (the hold, per DS-002), and type and label imports from `composables/chat`.</li><li>No reverse import of the picker. I did not re-run: the load was 54.</li></ul> | — |
| Visible dependencies (P13) | 5 | Pass | `launchChanged` is passed into `liveAgentRootOf` and `agentInputTargetOf`; no lookup with a fallback. | — |
| Interface clarity | 6 | Pass | `followRunChange`, `followRowChanges(rows)`, `refreshSwitched` and `switchedUnderEditNote(own, delegated, shownKey, modelLabel)` each take one explicit subject. | — |
| SoC and file responsibility | 7 | Pass | The new `existingRunLaunchFollow.ts` keeps the store under 500 lines and has one concern. | — |
| File placement | 7 | Pass | Composable in `composables/runSettings`, helper in `utils/runSettings`, constant in the collaboration contracts. | — |
| Flat vs over-split | 7 | Pass | — | — |
| Naming (P9) | 8 | Pass | "switchedUnderEdit", "followRunChange" and "launchChanged" each have one meaning and are used consistently on both sides. | — |
| Patch-on-patch | 9 | Pass | The type-only cycle from 298247ef77 was fixed by reshaping the code (`Pick<AgentRunConfig>`), not with a wrapper. | — |
| Test scenarios clear | 11 | Pass | <ul><li>Server: report per outcome, `llm_config` parse, validation with settings.</li><li>Web: picker on desktop and phone, allow-list, own-store follow (unchanged, clean, under edit, Refresh), held-row follow, notes, "View decision".</li></ul> | — |
| Fixtures reusable | 11 | Pass | — | — |
| No stale tests | 11 | Pass for in-scope specs | The picker spec's explanation assertion was removed. The probe selectors are API/E2E-owned and carried forward. | — |
| API/E2E readiness | 11 | Pass | See the carry-forward list under Residual Risks. | — |

## Source File Size And Structure Audit

All changed implementation-source files are at or under 500 non-empty lines; files over 300 are listed. No delta exceeds 220.

| Source File | Before | After | `>500` | `>220` delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-web/stores/existingRunConfigStore.ts` | 469 | 495 | Pass | Pass (+26) | Pass (follow logic moved out) | Pass | — | — |
| `autobyteus-web/components/workspace/config/ExistingRunConfigEditor.vue` | 435 | 469 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/compositions/build-studio-server.ts` | 427 | 427 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/utils/runSettings/runMemberTree.ts` | 392 | 396 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/services/agentStreaming/protocol/messageTypes.ts` | 379 | 380 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/standalone-agent-run-root/domain/standalone-agent-run-root.ts` | 364 | 364 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/services/agent-streaming/agent-team-stream-handler.ts` | 309 | 310 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/stores/existingRunLaunchFollow.ts` (new) | 0 | 75 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | `llm_config` is optional by contract, not a compatibility branch. |
| No legacy old-behavior retention | Pass | The picker's own `ChatModelMenu` markup and chip are removed; there is no fallback to the old form. |
| Dead code removed | Pass | <ul><li>`turnFailure.picker.explain` is removed from both catalogs, the component and its spec.</li><li>The duplicate `metadataSelection` copies are removed.</li><li>`turnFailure.picker.groupAria` was already unused at the base, so it is not this change.</li></ul> |

## Dead / Obsolete / Legacy Items Requiring Removal

None in product source. `tests/e2e/turn-failure-demo-probe.mjs:114` still asserts the removed explanation; it is an API/E2E-owned probe and is carried forward.

## Docs-Impact Verdict

- Docs impact: `Yes`, done. `docs/design-cases.md` case 53 was added.
- Why: the switch form and Settings' follow behaviour changed.
- Files or areas likely affected: delivery's docs sync confirms.

## Additional Material Premise Validation

None. The upstream AR-001..005 decisions are confirmed by the implementation (AR-005 at `ExistingRunConfigEditor.vue:274-276`).

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 9.5 | CR-001 (Low) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 10.0 (9.95 rounded). Every category meets the 9.2 bar.

## Findings

### CR-001: Low, category 1

- **Protects:** UC-004 and DEC-004 (edits are kept when a switch happens), through candidate C-1 and scenario SC-2.
- **Problem:**
  - `delegatedLaunchDraftStore.ts:124` decides that an edit is "back to the original" by comparing it with `originals[key]`, which is the launch first seen when the edit began.
  - After `followRowChanges` marks the row because the run switched (A to B), choosing A again matches that stale baseline. Lines 125-127 then delete the edit, the original and the mark.
  - The row falls back to the held row's switched launch B (`ExistingRunConfigEditor.vue:266`), so the person's choice is dropped and the menu shows B.
  - Picking A again works, because `originals` is then seeded from B.
  - Nothing wrong is saved, and the effect is visible.
  - The own store doesn't have this problem: it compares against the newly saved original.
- **Required action:** in `edit()`, when the key is marked in `switchedUnderEdit`, compare against the marked (current) launch instead of `originals[key]`, or re-base `originals[key]` to the published launch when it marks. Add one store or editor spec case: an edit, then a switch, then the pre-switch value picked again.
- **Proportionality:** a small fix inside the owning store, with no structural change.
- **Classification:** `Local Fix`, owned by implementation. It is passed as Low; fix it in this ticket's next implementation touch, or with the API/E2E round if implementation re-enters.

## Follow-ups

- Follow-ups this review added: None

## Classification

- No failing classification. Review passes with one Low (CR-001, `Local Fix`, implementation).

## Recommended Recipient

- Pass goes to `/api_e2e_engineer` (primary pass rule), with an informational note to `/implementation_engineer`.

## Residual Risks

Carried to API/E2E, from the implementation handoff:

1. **REQ-008 isolated browser and real switch matrix:**
   - runs: delegated Team member, delegated agent, standalone, root Team, Org unit;
   - switches: automatic and manual;
   - Settings: visible and reopened, refresh and restart, phone Configure;
   - lock and source lines;
   - accepted settings in real execution and in the stored launch;
   - invalid settings refused before commit;
   - unchanged Continue, refusal and post-commit-failure texts.
2. **Full E2E, Nuxt and phone shell runs**, which are not claimed by implementation.
3. **Probe selectors:**
   - `tests/e2e/mobile-turn-failure-cases.mjs` `holdScriptedModel` (~247) and its callers (~374/478/564) still target the desktop menu, row and chip. They should use the phone Runtime and Model sheets.
   - `tests/e2e/turn-failure-demo-probe.mjs:114` pins the removed explanation.
   - Check the desktop probe at about 319/340 for the empty state, where Cancel is the only action.
4. **Outstanding implementation-side checks**, for the next slot the load rule allows:
   - the whole server `test:integration`;
   - `pnpm check:contract-dist` with a rebuild;
   - the full `pnpm -C autobyteus-web typecheck` wrapper with a fresh preparation.
5. **CR-001 (Low):** the browser matrix may exercise the case of choosing the pre-switch launch again while a delegated row is marked.
6. Each tree notice adds one settings read while Settings is open (design risk, accepted).

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0 (9.95). Category 1 is 9.5 (CR-001, Low); all others are 10.
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: Full Review at product 9aad078bc4. I re-ran no heavy checks: the load was 54, and the recorded IMP-01..11 evidence covers the reviewed code.
