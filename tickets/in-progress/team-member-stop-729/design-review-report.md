# Design Review Report — autobyteus-729 (SR-005)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/team-member-stop-729/requirements-doc.md` (Approved; SR-005: REQ-011 extended for several Teams, AC-026 new, REQ-015 delivered by autobyteus-863)
- Upstream Investigation Notes: `tickets/in-progress/team-member-stop-729/investigation-notes.md` (A-01…A-56; A-39 corrected)
- Upstream Solution Revision Record: `tickets/in-progress/team-member-stop-729/solution-revision-record.md` (SR-005)
- Reviewed Design Spec: `tickets/in-progress/team-member-stop-729/design-spec.md` (SR-005, commit def5a256e4)
- Supplemental Task Artifacts Reviewed: the Product Team's `ui-ux-spec.md` (design repo `personal` e068727a: "Several Teams in one Save (desktop only)", `confirm.titleOfTeam` in EN and zh-CN); `follow-ups.md` (FU-729-08 new); `handoff-architecture-review-sr005.md`; the Solution Designer's def5a256e4 message (DC-08 reused from autobyteus-863)
- Relevant Solution Revision IDs: SR-004, SR-005
- Architecture Review Revision Record: `tickets/in-progress/team-member-stop-729/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer, SR-005 revised after ARCH-REV-001 (e852383e95), then the DC-08 reuse change (def5a256e4)
- Prior Review Round Reviewed: 1 (`ARCH-REV-001`, Fail, 9.3)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: worktree `codex/autobyteus-729-team-member-stop` at def5a256e4 (base `origin/personal` f16a53a1cc). `origin/personal` is now 074271268c. In the design's area, `git diff --stat HEAD origin/personal` shows only this ticket's own SR-002 files (`run-status-service.ts`, `task-run-control.ts`) and the voice-input stores, which the design does not touch. Plus autobyteus-863's `RunSettingsCard.vue` / `ChatModelMenu.vue` / `docs/settings.md`, which the design now reuses.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: unchanged from ARCH-REV-001; SR-005 adds a fence sequence over several members, which keeps the risk High.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None. The design's user approval is `Not required`; the REQ-011/AC-026 change is recorded as "a detail within the direction, founder told".

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes (as ARCH-REV-001). Added in SR-005:
  - REQ-011: one delegator Save over several Team copies confirms one Team at a time, in row order, with "(k of n)" in the title (AC-026).
  - REQ-015: delivered on personal by autobyteus-863.
- Relevant existing behavior and evidence confirmed: Yes. The new A-48…A-56 were opened at their lines; see below.
- Scope guardrail confirmed: Yes. Application Teams stay out of scope (requirements :91; design :111); the application refusal of the Save "stays" (design :650, :664).
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity: None.
- Use cases missing from the design: none. The several-Teams Save is now traced (DS-005 step 7; AC-026).
- Statements about existing code, opened at their lines:
  - **A-39 (corrected) / the fence sequence.** `AgentActivationFence.run` (`configured-agent-execution-support.ts:9-31`) waits once for a pending activation, then holds the fence. `ensureReady` waits on a held fence and then activates on the then-current `execution` (`configured-agent-execution-handle.ts:265-273`). The stops and `replaceSelection` do not take the fence. A second activation that starts after the one wait is caught by `tryPrepareTerminationIfQuiescent` (null) or by the in-fence `isStopped()` re-check, which gives `MEMBERS_WORKING`. Confirmed.
  - **A-50: no lock → fence path, verified.** `commitMessageAppend`'s `prepare` is synchronous. The recipient input reservation (`root-communication-engine.ts:357`) runs before the append (`:379`), outside the root lock. `readConsistent` is a synchronous reader. `commitTaskActivation` has no caller. A member's activation takes the root lock (`commitPlatformBindingChange`) only while the Save does not hold it, because the fences are taken before the lock. With the fences in address order, two Saves cannot deadlock. Confirmed.
  - A-51/A-52 (`TeamMemberControl`; `checkStoppedSelections` with no caller): confirmed. `TeamRun.directAgentControl` (`team-run.ts:33`), `FlatTeamRunBackend` (`flat-team-run-backend.ts:33`), `FlatTeamExecutionManager.directAgentControl` (`:148`) and `RootTeamRun`'s `memberControl` (`root-team-run.ts:197`) exist as the design types them.
  - **A-54: false in what it is used for.** "The service already has `applicationRuns.ownerOfRun`" is true (`team-run-history-service.ts:136-138`). But `ownerOfRun` (`application-run-owners.ts:23-36`) returns the owner whenever a lookup exists, live or not. The Save's refusal and today's resume-config override use `hasLiveRunOwnership` (`application-run-ownership-service.ts:74`, true only for a nonterminal binding; `studio-run-model-config-service.ts:56-67, 141-155`). See AR-007.
  - autobyteus-863 (04ad2a2354, merge 13a824c19e on `origin/personal`): `RunSettingsCard.vue` `:drill-in="nested || !!catalog"` → `drill-in`, with `RunSettingsCard.modelMenu.spec.ts`. That is DC-08 exactly. Confirmed.

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-002 | Changed | Pass | Pass | Pass (DS-001, DS-002) | Confirmed | — |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-004 | New | Pass | Pass | Pass (fenced live Save, DS-003) | Confirmed | — |
| UC-005 | Changed | Pass | Pass | Pass (DS-007 with `directlyEdited`) | Confirmed | — |
| UC-006 | Changed | Pass | Pass | Pass (DS-006) | Confirmed | — |
| UC-007 | Changed | Pass | Pass | Pass (DS-005 step 7 for several Teams). Stopped application Team: the resume config would lock it (AR-007) | Needs Correction | AR-007 |
| UC-008 | New | Pass | Pass | Pass (fences; `directlyEdited`; several Teams) | Confirmed | — |
| UC-009 | New | Pass | Pass | Pass (AC-026) | Confirmed | — |
| UC-010 | Passing through / New | Pass | Pass | Pass | Confirmed | — |
| UC-011 | New | Pass | Pass | Pass (a delivery waits on the fence and activates on the new launch) | Confirmed | — |
| UC-012 | New | Pass | Pass | Pass (the phone shows a single Team) | Confirmed | — |
| UC-013 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-014 | Passing through | Pass | Pass | Pass (V-1 verify-first) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| Product `ui-ux-spec.md` + `visual-references/` (e068727a) | Pass | Pass | Pass | Pass (the several-Teams section and `confirm.titleOfTeam` match REQ-011, AC-026 and DS-005 step 7) | Pass | — |
| `follow-ups.md` (FU-729-08: the switch's window) | Pass | Pass | Pass | Pass | Pass | — |
| autobyteus-863 delivery (DC-08) | Pass | Pass | Pass | Pass in the design. The requirements' REQ-015 row names the spec `RunSettings.modelMenu.spec`; the file is `RunSettingsCard.modelMenu.spec.ts` (Residual Risks) | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | design-spec "Task Design Health Assessment" | — |
| Root-cause classification is explicit and evidence-backed | Pass | unchanged | — |
| Refactor decision is explicit | Pass | unchanged | — |
| Refactor decision is supported by the design sections | Pass | unchanged | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `stopTeamRunMember` / `StopTeamRunMemberResult` | Pass | Pass | Pass | Pass | Pass | Pass |
| `updateTeamRunSelections` input / result (`MEMBERS_WORKING`, `MEMBER_STOP_FAILED`) | Pass | Pass | Pass | Pass | Pass | Pass |
| `editability` (Team rule) / resume config `modelConfigEditability` | **Fail**: "application-owned (`RUN_ACTIVE`)" is now read from `ownerOfRun`, which is true for a stopped application Team too. The Save accepts that Team (`hasLiveRunOwnership` false); the resume config would call it not editable | Pass | Fail (the stopped application Team case) | Fail (A-54) | Pass | **Fail: AR-007** |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Team run execution tree | `Not Affected` | Pass | Pass | N/A | Pass | Written only by `commitExecutionTreeMutation` inside the fences |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Governing Owner? | Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Off Main Line? | Secondary Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Return/Event | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass (plan → fences in address order → stops → re-check → commit → `replaceSelection` → release in reverse) | Pass | N/A | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Bounded local | Pass | Pass | N/A | Pass | Pass (step 7 is driven by `ExistingRunConfigEditor.save`) | Pass | Pass | Pass |
| DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-007 | Bounded local | Pass | Pass | N/A | Pass | Pass (`directlyEdited`; Save-off owned by the stores' `canSave`) | Pass | Pass | Pass |
| DS-008 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-009 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Public Entry Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `RootTeamRun` (`executeAgentCommand`, `saveLaunches`) | Pass | Pass | Pass | Pass | — |
| `existingTeamModelConfigDraft` | Pass | Pass | Pass | Pass | — |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Serialize the live Save per member | Pass | Pass (the activation fence; the precedent 5dd930d8be) | N/A | Pass | — |
| A live application Team is not editable | Pass | **Fail** | No | **Fail: AR-007** | The owner already exists and is the right one: `StudioRunModelConfigService.getTeamRunResumeConfig` (`:56-67`) sets `isActive: true, modelConfigEditability: {editable:false, reason:"RUN_ACTIVE"}` when `hasLiveRunOwnership`. It is the only reader of the history service's Team resume config (`build-studio-server.ts:330`; GraphQL `team-run-history.ts:95`; `teamRunModelOptions`). The design adds a second, wider input instead |
| Model menu drill-in (DC-08) | Pass | Pass (reused from autobyteus-863) | N/A | Pass | — |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Team change → members | `existingTeamModelConfigDraft` | One owner | Pass | — |
| Stop + commit + swap | the switch; `TeamLaunchSave` | Separate owners | Pass | The switch keeps its window (FU-729-08) |
| Save-off | `existingRunConfigStore.canSave`; `delegatedLaunchDraftStore.changesAllowed` | One owner per store | Pass | — |
| "Application-owned" for a Team's editability | `studio-run-model-config-service.ts:56-67` (`hasLiveRunOwnership`, live only); planned `team-run-history-service.ts` (`ownerOfRun`, any liveness) | Not noticed | **Fail** | Two owners with two meanings; the wider one locks a stopped application Team. AR-007 |
| node → selection | `memberSelectionOf` | One owner | Pass | — |
| Member stop client | `agentTeamRunStore.stopTeamRunMember` | One owner | Pass | — |

## Dependency Graph Verdict

The module graphs of ARCH-REV-001 are reused: the base is unchanged in the area.

SR-005's new edges:
- `services/team-launch-save.ts → backends/team-run-backend.ts` (`TeamMemberControl`): one-way.
- `backends/team-run-backend.ts → agent-collaboration/execution/domain/configured-agent-execution.ts` (`Pick<RetainedAgentExecutionControl, …>`): one-way at depths 2–3. `flat-team-execution-manager.ts` already imports from the same module.
- Web `components/workspace/config/ExistingRunConfigEditor.vue → stores/*`: existing direction.

No new reciprocal pair. AR-007's correction removes an edge rather than adding one.

| Common Dependency Break | Adds Or Extends It? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | above | — | Pass |
| An edge back against a spine | No | — | — | Pass |
| Lower module on a higher one | No | — | — | Pass |
| A boundary bypass | No | — | — | Pass |
| A hidden dependency | No | — | — | Pass |
| An edge no spine uses, or a missing edge | No | — | — | Pass |

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `stopTeamRunMember(teamRunId, memberRunId)` | Pass | Pass | Pass | Low | Pass |
| `updateTeamRunSelections({teamRunId, selectionPatches, stopWorkingMemberAddresses})` | Pass | Pass | Pass | Low | Pass |
| `RootTeamRun.saveLaunches` | Pass | Pass | Pass | Low | Pass |
| `TeamMemberControl` (switch keeps `TeamMemberSwitchControl`) | Pass | Pass | Pass | Low | Pass |
| `teamScopeEditable({teamEditable, teamLive, scope, directlyEdited})` | Pass | Pass | Pass | Low | Pass |
| Store Save callers `({index,total}) → saved \| cancelled \| refused` | Pass | Pass | Pass | Low | Pass |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Allocation Clear? | Decision Sound? | Supports Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| server `agent-team-execution` | Pass | Pass | Pass | Pass | — |
| server `run-history` | Pass | Fail for the application input (AR-007) | Pass | Scored in AR-007 | — |
| web `services/runConfigEditing`, `utils/runSettings`, `stores`, views | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Evaluated? | File Choice Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `memberSelectionOf`, `settingSummary`, `TeamMemberControl` | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Controlled? | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `UpdateTeamRunSelectionsResult` | Pass | Pass | Pass | N/A | Pass | — |
| `teamChange` (one at a time) | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers listed: `Pass`. Vocabulary: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular? | Matches Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `services/team-launch-save.ts`, `team-launch-save-plan.ts` | Pass | Pass | Pass | Pass | — |
| `backends/team-run-backend.ts`, `flat-team-execution-manager.ts`, `flat-team-run-backend.ts`, `team-run.ts` | Pass | Pass | Pass | Pass | — |
| `run-history/services/team-run-history-service.ts` | Pass | Fail for the `applicationOwned` input (AR-007) | — | Scored in AR-007 | — |
| `components/workspace/config/ExistingRunConfigEditor.vue` | Pass | Pass | N/A | Pass | Path corrected |
| `RunSettingsCard.vue` | N/A | N/A | N/A | Pass (Keep; delivered by autobyteus-863) | — |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Placement Clear? | Folder Matches Boundary? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New files (as ARCH-REV-001) | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Stopped-only Save names; manager's live `RUN_ACTIVE` branch; copy rule; Team stop in "This agent" | Pass | Pass | Pass | Pass | — |
| `checkStoppedSelections` | Pass (A-52) | Pass | Pass | Pass | — |
| Docs naming the old operation | Pass (`run_history.md`, `agent_communication.md`, web `docs/settings.md`) | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy Retained? | Clean-Cut Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| GraphQL rename; copy rule | No | Pass | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Temporary Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Node (V-1 → stop → plan → fenced Save → mapping) | Pass (step 4 has units for the race, deadlock, and a restart before the fence) | Pass | Pass | Pass |
| Web (draft → stores → views → probes → docs); DC-08 rechecked after integration | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present And Clear? | Avoided Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Live Save serialization | Yes | Pass (fences, not the gate) | Pass | Pass | — |
| Several Teams in one Save | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Pass` for the walks that ARCH-REV-001 failed. My second walks, with the code:

- **UC-004 with a teammate's message during the Save** (AC-011, AC-025): plan (no fence) → b's fence (waits for any pending activation once, then holds) → b is stopped → `tryPrepare`/stop → `isStopped()` re-check → root lock: commit → `replaceSelection(b)` → release.
  - A teammate's message meanwhile: its input reservation runs outside the lock. `ensureReady` waits on b's fence, then activates on the new `execution`. That is AC-011.
  - If b started before the fence was taken: `tryPrepare` returns null, or the re-check fails → `MEMBERS_WORKING`, nothing written (UC-004's refusal).
- **UC-008 / AC-018** (a named working member, b idle, c stopped): fences a, b, c in address order. a gets the user stop on the control itself, b the quiet stop. A `releaseRuntimeForUserStop` failure → `MEMBER_STOP_FAILED`, with the prepared stops cancelled before. Commit; `replaceSelection` ×3; release in reverse. Deliveries to any of them wait and then start on the new launch.
- **Two Saves on one Team**: both take the fences in address order, then the root lock. Nothing under the root lock waits on a fence (A-50, verified), so they cannot deadlock.
- **UC-008 preview with working members**: the preview values do not set `directlyEdited`, so Save stays on. A directly edited member that started again is listed under "Working now", with its own edit kept.
- **Two Team copies in one delegator Save** (AC-026):
  - `ExistingRunConfigEditor.save` counts `total` first, then goes in row order.
  - Copy 1 is confirmed "(1 of 2)" and saved. Copy 2 is confirmed "(2 of 2)".
  - A Cancel there keeps copy 1 saved and stops the rest. `MEMBERS_WORKING` reopens only copy 2.
  - One `teamChange` state at a time.
- **UC-007 on a stopped application Team** (application Teams are out of scope, so today's behavior is preserved):
  - Today: the history service gives editable (`isActive` false). The studio wrapper leaves it, because the binding is terminal and `hasLiveRunOwnership` is false. The Save is accepted.
  - After the design: `applicationOwned` from `ownerOfRun` is true (the lookup remains), so the editability is not editable (`RUN_ACTIVE`). The web locks the Team's settings, yet the node would save them.
  - A behavior change outside the scope, and the contract's own words ("application-owned (`RUN_ACTIVE`)" = active) disagree with its input. → AR-007.
- UC-002/003/005/006/009/010/011/012/013/014: carried through their spines.

## Material Premise Validation

### MP-001 — A message restarts a changed member during the live Save (carried from ARCH-REV-001)

- Reachability: `Reachable`. Now handled: the fences make the delivery wait, and the re-check refuses if the member started before them.

### MP-002 — A stopped application Team is opened in Settings

- Related contract: the preserved stopped-Team Save; application Teams out of scope (requirements :91); "Application refusal stays" (design :664).
- Relevant use cases: UC-007 (Team-level change on a stopped Team).
- Initiating basis kind: `User`.
- Independent trigger: an application runs a Team and its binding ends (terminal status). The run stays in history with its owner shown (`applicationOwnerOf`, `team-run-history-service.ts:136-138`, "record G, the run view"). The user opens its Settings.
- Forward path: GraphQL `team-run-history.ts:95` → `StudioRunModelConfigService.getTeamRunResumeConfig` → `TeamRunHistoryService.getTeamRunResumeConfig` → `runModelConfigEditability(...)` → the web's `teamEditable`.
- Lifecycle preconditions and consequence: binding terminal, lookup kept. Today: editable, and the Save is accepted. After the design: not editable, while the Save would still be accepted.
- Reachability: `Reachable`.
- Review consequence: AR-007 (Medium).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`.

## Findings

### AR-001…AR-006 — Resolved

See the Prior Finding Resolution in `architecture-review-revision-record.md` (ARCH-REV-002).

### AR-007 — The Team editability's application input locks a stopped application Team (Medium; category 2) — still open, rescoped

- Type: Design Impact. Scope: Within Approved Scope. Changes approved behavior: Yes, unintentionally. It changes a preserved, out-of-scope behavior.
- Protects: UC-007 and the preserved stopped-Team Save; the scope guardrail on application Teams (requirements :91); the design's own "application refusal stays" (:650, :664).
- Problem: ARCH-REV-001 asked where the rule's "application-owned" input comes from. SR-005 answers it with `applicationOwned: Boolean(await this.applicationRuns.ownerOfRun(teamRunId))` in `team-run-history-service.ts` (design :587, :770; A-54). `ownerOfRun` (`application-run-owners.ts:23-36`) returns an owner whenever a lookup exists, whatever the binding's status. So a stopped application Team becomes "not editable (`RUN_ACTIVE`)". Today it is editable, and the Save still accepts it, since that refusal uses the live-only `hasLiveRunOwnership` (`studio-run-model-config-service.ts:141-155`). The contract then says one thing and the Save does another, and two owners decide "application-owned" with two meanings (MP-002).
- Evidence: `application-run-owners.ts:23-36`; `application-run-ownership-service.ts:60-74`; `studio-run-model-config-service.ts:23, 56-67, 141-155`; `team-run-history-service.ts:124-128`; `build-studio-server.ts:330` (the history service's Team resume config has one reader, the studio wrapper).
- Required update: do not add an application input to the history service.
  - Ownership cause: the live-application lock already has an owner, `StudioRunModelConfigService.getTeamRunResumeConfig`. It overrides the resume config with `isActive: true` and `RUN_ACTIVE` exactly when `hasLiveRunOwnership` is true, on the only path the web reads.
  - So `teamRunModelConfigEditability` takes `available` and `archived` (live or stopped, both editable). The wrapper keeps the live application lock.
  - Correct A-54, the contract row (:188: "application-owned" means a live application binding, decided by the wrapper), the file row (:587) and the Design Walk row (:770).
  - Add one unit to Change Sequence step 4 or 6: a stopped application Team's resume config is editable, and a live one is `RUN_ACTIVE`.
- Why proportionate: it removes an input and reuses the existing owner, with no new state.
- Recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 8 | AR-007 (Medium) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — (AR-007's overlap is scored once, in category 2) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 9.8 / 10. Pass bar not met (category 2).

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- FU-729-08: the member runtime switch keeps its window between commit and `replaceSelection`. It is recorded and outside this ticket.
- The node's "not quiet" is wider than the web's "working". The confirmation can reopen naming a member that looked idle; the flow converges.
- V-1 (the `offline` event after a user stop) stays open until the first red test, with its escalation trigger.
- A delivery to a changed member waits while the Save holds its fence. A named member's user stop can take seconds on a real runtime, and the sender's delivery waits for that time. This is intended (it is not refused). The probes should watch it.
- Writing: the requirements' REQ-015 row names the 863 spec `RunSettings.modelMenu.spec`; the file is `RunSettingsCard.modelMenu.spec.ts` (the design's row is right).
- Integration: autobyteus-863 also edits `autobyteus-web/docs/settings.md`, which this ticket edits too (:1234, :1369). Expect a text merge there when the branch is integrated onto personal.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001 handled; MP-002 reachable and drives AR-007)
- Score: overall 9.8/10; category 2 = 8 (AR-007). Every other category is 10.
- Notes:
  - AR-001…AR-006 are resolved and verified in the code, including the fence sequence and A-50's deadlock freedom.
  - One correction remains: drop the `ownerOfRun` input and keep the existing live-only wrapper as the owner of the application lock.
  - Classification `Large` / `High` preserved.
