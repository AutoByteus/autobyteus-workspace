# Design Review Report — autobyteus-729 (SR-004)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/team-member-stop-729/requirements-doc.md` (Approved; SR-003 with the Product UI integrated at SR-004)
- Upstream Investigation Notes: `tickets/in-progress/team-member-stop-729/investigation-notes.md` (A-01…A-47)
- Upstream Solution Revision Record: `tickets/in-progress/team-member-stop-729/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/team-member-stop-729/design-spec.md` (SR-004, "Ready for architecture review")
- Supplemental Task Artifacts Reviewed: the Product Team's `ui-ux-spec.md` (design repo `personal` 1efc4a42); `follow-ups.md`; `handoff-architecture-review-sr004.md`
- Relevant Solution Revision IDs: SR-003, SR-004
- Architecture Review Revision Record: `tickets/in-progress/team-member-stop-729/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Solution Designer, "Architecture Design Complete" for SR-004 (Large / High)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree `codex/autobyteus-729-team-member-stop` at 73b11a53c5 (base `origin/personal` f16a53a1cc). `origin/personal` is now 31e4170768 (84 commits newer); `git diff --stat HEAD origin/personal` over every path in the design's area shows only this ticket's own SR-002 files (`run-status-service.ts`, `task-run-control.ts`): no drift in the area.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: a changed node–web contract (new mutation, renamed Save, new outcomes); new concurrency (members stopped and saved in a live Team); live writes of the persisted Team tree; one web rule replacing two. All confirmed in the code.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None. The design's user approval is `Not required` (not `Pending`).

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes. Part 1: in an agent's view the stop stops that member; a stopped member of a live Team can be changed and saved; a teammate's message restarts it. Part 2: a Team-level change reaches every member, on started Teams and copies, stopped or live; a confirmation only when something is lost; on a live Team only the working members are stopped and the Team stays live.
- Relevant existing behavior and evidence confirmed: Yes (A-18…A-47 re-opened at their lines; see below).
- Scope guardrail confirmed: Yes. In scope UC-002…UC-012; Orgs, application Teams, peer runs, the composer Stop and the status rule out; preserved UC-001, UC-013, UC-014 and 461.
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity: None in the requirements. The requirements themselves name the concurrency question for architecture ("how a live member Save is fenced against the member starting meanwhile"; Known risk "concurrency of a member stop and a member Save with incoming messages in the root's gate"; UC-004's refusal "the member started again in the meantime"; AC-025).
- Use cases missing from the design: none. The delegator's one Save over several Team copies is a side path of UC-007/UC-008 for copies (UC-003 context); it is traced under AR-004.
- Statements about existing code, opened at their lines:
  - **A-39 / Intended Change: false.** "Messages to members … all run in the root's `materializationGate`; a Save run in the gate cannot be overtaken by a message that would restart a member it stopped." `RootTeamRunMaterializationGate.run` (`root-team-run-materialization-gate.ts:9-24`) only counts admitted operations so `closeAndDrain` can wait for them; it does not serialize them. Every gate operation runs concurrently with every other. See AR-001.
  - A-33/A-38 (`root-team-run.ts:192-198, 352-370, 385-388`; `team-member-runtime-switch-committer.ts:41-82`): confirmed.
  - A-34/A-40 (`flat-team-agent-execution-handle.ts:125-142`; `configured-agent-execution-handle.ts:220-238`): confirmed; `replaceSelection` throws unless `isStopped()`.
  - A-37 (`agent-team-run-manager.ts:298-354`; `team-run-delegated-launch-plan.ts:20-63`): confirmed.
  - A-41 (V-1): open as the design says; `dispose()` clears the overlay without publishing (`configured-agent-status-overlay.ts:46`), so the `offline` event depends on what `releaseExactRun` makes the run emit. The design's verify-first step and escalation trigger cover it.
  - A-42 (`team-run-service.ts:309-318`), A-43 (`run-model-config.ts:38-50`), A-44/A-45 (web drafts and the copy store): confirmed.
  - "`memberControl` … as … the switch get them": the switch's control type is `TeamMemberSwitchControl` (`team-run-backend.ts:15-18`), which cannot do what the Save needs. See AR-002.

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Passing through | Pass | Pass | Pass (unchanged interrupt command) | Confirmed | — |
| UC-002 | Changed | Pass | Pass | Pass (DS-001, DS-002) | Confirmed | — |
| UC-003 | Changed | Pass | Pass | Pass (DS-001 via the copy store) | Confirmed | — |
| UC-004 | New | Pass | Pass | Fail: a teammate's message between the stop check and `replaceSelection` leaves tree and handle apart | Needs Correction | AR-001, AR-002, AR-003 |
| UC-005 | Changed | Pass | Pass | Pass (DS-007) | Confirmed | — |
| UC-006 | Changed | Pass | Pass | Pass (DS-006) | Confirmed | — |
| UC-007 | Changed | Pass | Pass | Fail for a delegator Save over several Team copies (rule undecided) | Needs Correction | AR-004 |
| UC-008 | New | Pass | Pass | Fail: same race as UC-004 over several members; DS-007's `scopeDirty` can lock Save | Needs Correction | AR-001, AR-003, AR-004 |
| UC-009 | New | Pass | Pass | Pass for one Team; undecided for several copies in one Save | Needs Correction | AR-004 |
| UC-010 | Passing through / New | Pass | Pass | As UC-004 on a live Team | Needs Correction | AR-001 |
| UC-011 | New | Pass | Pass | Pass (existing restore; DS-009) | Confirmed | — |
| UC-012 | New | Pass | Pass | Pass (phone uses `existingRunConfigStore` for copies, A-44) | Confirmed | — |
| UC-013 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-014 | Passing through | Pass | Pass | Pass (V-1 verify-first) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| Product `ui-ux-spec.md` + `visual-references/` (1efc4a42) | Pass | Pass | Pass | Pass (rules (a)–(e), texts and journeys match REQ-011/014/015/016) | Pass | — (the several-copies Save of AR-004 is outside what it specifies) |
| `evidence/repro/team-member-stop-repro.mjs` | Pass | Pass | Pass | Pass | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | design-spec "Task Design Health Assessment" | — |
| Root-cause classification is explicit and evidence-backed | Pass | Duplicated policy (A-44, A-45: two web Team-change rules) and a missing invariant at the node (A-36) | — |
| Refactor decision is explicit | Pass | One Team draft rule; one node Save for live and stopped | — |
| Refactor decision is supported by the design sections | Pass | Overlap pass 1; removal plan | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `stopTeamRunMember` / `StopTeamRunMemberResult` | Pass | Pass (Team + member run ID) | Pass | Pass (A-40) | Pass | Pass |
| `updateTeamRunSelections` input with `stopWorkingMemberAddresses` | Pass | Pass (addresses = `scopeAddress`) | Pass | Pass | Pass | Pass |
| `UpdateTeamRunSelectionsResult` (`MEMBERS_WORKING`, `MEMBER_STOP_FAILED`, `workingMemberAddresses`) | Pass | Pass | Pass | Pass | Pass | Pass |
| `editability` (Team rule) / resume config `modelConfigEditability` | Fail (Low): the rule names "application-owned" as an input but not where `team-run-history-service.ts:124` gets it; today it passes only `isActive`, `available`, `archived` | Pass | Pass | N/A | Pass | Pass with AR-007 (Low) |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Team run execution tree | `Not Affected` | Pass (same writers `applyTeamRunSelectionPatches` / `applySelectionToConfiguredMember`; no shape change) | Pass | N/A | Pass | — |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Governing Owner? | Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Off Main Line? | Secondary Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Return/Event | Pass | Pass | N/A | Pass | Pass | Pass | Pass (DS-001 handle; DS-003 `TeamLaunchSave`) | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass (but its local sequence misses the serialization step: AR-001, scored in the walk) | Pass | N/A | Pass |
| DS-004 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-007 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass (its input is ambiguous: AR-003, scored in the walk) |
| DS-008 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-009 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Public Entry Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `RootTeamRun` (`executeAgentCommand`, `saveLaunches`) | Pass | Pass (`TeamLaunchSave` built in its constructor) | Pass (services never reach a handle) | Pass | — |
| `existingTeamModelConfigDraft` | Pass | Pass | Pass (views read the stores; components → draft forbidden) | Pass | — |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Stop one member | Pass | Pass (`releaseRuntimeForUserStop`) | N/A | Pass | — |
| Change members while live | Pass | Pass (plan + pure change reused; `TeamLaunchSave` new) | Pass | Pass | The search missed the serialization owner that already exists for exactly this: the handle's activation fence (`withActivationFence`, `RetainedAgentExecutionControl`, `configured-agent-execution.ts:28-42`), used by the removed `DelegatedLaunchSelectionCommand.update` (5dd930d8be). Raised in AR-001 |
| Team change → members | Pass | Pass | N/A | Pass | — |
| Confirmation | Pass | Pass (`EmbeddingSwitchDialog` pattern; `MobileBottomSheet`) | Pass | Pass | — |
| Scope editability | Pass | Pass | Pass | Pass | — |
| Member stop client | Pass | Pass | N/A | Pass | Which file holds the one function: AR-006 |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Team change → members | `existingTeamModelConfigDraft.ts:45`; `delegatedLaunchRows.ts:76-82`; mutator :97-100 | One owner (Team draft) | Pass | — |
| Stop + commit + swap for a member | `team-member-runtime-switch.ts:30-61`; planned `TeamLaunchSave` | Separate owners | Pass: the switch takes one member with an R-12 `from` expectation, a cause and an optional notice post (`:33, :48-58`), quiet stop only; the Save takes validated patches for many members and the default, with user stops of named members. "Model Routing posts no notice" touches only the switch; "a Team change stops working members only after confirmation" only the Save | — |
| Patch validation | `team-run-delegated-launch-plan.ts:20-63`; live | One owner | Pass | — |
| Scope editability | `ExistingRunSettings.vue:228-233`, `delegatedLaunchRows.ts:139`, `MobileRunSettings.vue` | One owner (`teamScopeEditable`) | Pass | — |
| "Working" | web status; node quiet check | One owner (node) | Pass | — |
| node → selection | `team-member-runtime-switch.ts:55-56`; `TeamLaunchSave` | One owner (`memberSelectionOf`) | Pass | — |
| Member stop client | `agentTeamRunStore`; `delegatedLaunchSelectionClient` | One owner | Pass in verdict; file not named (AR-006) | — |

## Dependency Graph Verdict

Module graph of the current code: server built with the TypeScript parser (`tools/graph.mjs`, type-only imports included) over `autobyteus-server-ts/src` (2385 files); web built with `ts.preProcessFile` over `.ts` and `.vue` script blocks with `~/` resolved (1571 files); both at 73b11a53c5. Folder pairs judged at depths 1–3, as `scripts/module-cycles` does. Each planned edge:

- `agent-team-execution/domain/root-team-run.ts → services/team-launch-save.ts`: inside the existing reciprocal pair `agent-team-execution/domain ↔ services` (15 / 58 edges); same direction as the switch (`root-team-run.ts:54-55`); follows DS-003. Kept, not grown.
- `services/team-launch-save.ts → backends/team-run-backend.ts`, `→ agent-collaboration/execution/domain/configured-agent-execution.ts`: one-way at depths 2–3 (no reverse edge).
- `configured-agent-execution.ts → run-history/domain/run-execution-tree-shared-records.ts` (if `memberSelectionOf` takes the node type, its owner file): one-way at depths 2–3.
- `run-history/services → agent-team-execution/services`: existing pair, kept.
- Web `stores/delegatedLaunchDraftStore.ts → services/runConfigEditing/existingTeamModelConfigDraft.ts` and `utils/runSettings/delegatedLaunchRows.ts → services/runConfigEditing/…`: inside existing pairs (`stores ↔ services/runConfigEditing` 30/8; `utils/runSettings ↔ services/runConfigEditing` 2/1). Kept.
- Web `components/mobile/views → components/run-settings/useRunSettingsPresentation.ts`, `components/** → utils/runSettings/teamScopeEditable.ts`: new one-way edges, no reverse.

The planned graph is explicit: `Pass` (each edge named by owner and path, with its spine step; forbidden edges listed). Collaborators are passed in from `RootTeamRun`'s constructor; no lookup is added.

| Common Dependency Break | Adds Or Extends It? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No (edges only inside kept pairs) | above | — | Pass |
| An edge back against a spine | No | — | — | Pass |
| Lower module on a higher one | No | — | — | Pass |
| A boundary bypass | No | — | — | Pass |
| A hidden dependency | No | — | — | Pass |
| An edge no spine uses, or a missing edge | Yes: missing capability, not a missing import | `TeamLaunchSave`'s `memberControl` is typed `TeamMemberSwitchControl` (`team-run-backend.ts:15-18`): no user stop, no fence | Scored as AR-002 (interface) | Pass here; see AR-002 |

Each claim about imports: `Pass` (no "imports only" or leaf claims beyond the listed edges).

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `stopTeamRunMember(teamRunId, memberRunId)` | Pass | Pass | Pass | Low | Pass |
| `updateTeamRunSelections({teamRunId, selectionPatches, stopWorkingMemberAddresses})` | Pass | Pass | Pass | Low | Pass |
| `RootTeamRun.saveLaunches(patches, stopWorkingMemberAddresses)` | Pass | Pass | Pass | Low | Pass |
| `TeamLaunchSave` ← `memberControl` (`TeamMemberSwitchControl`) | Pass | Pass | Pass | Medium | **Fail: AR-002** |
| `{kind:"stop"}` | Pass | Pass | Pass | Low | Pass |
| `teamChangeConfirmation(draft, isWorking)` | Pass | Pass | Pass | Low | Pass |
| `teamScopeEditable(input)` | Pass | Pass | Fail on its `scopeDirty` meaning (scored in the walk, AR-003) | Low | Pass |

Empty indirection check: `N/A` (no port, adapter or wrapper is added).

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Allocation Clear? | Decision Sound? | Supports Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| server `agent-team-execution` | Pass | Pass | Pass | Pass | — |
| server `run-history` | Pass | Pass | Pass | Pass | — |
| web `services/runConfigEditing` | Pass | Pass | Pass | Pass | — |
| web `utils/runSettings`, `stores`, views | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Evaluated? | File Choice Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `memberSelectionOf` | Pass | Pass (beside `ConfiguredAgentSelection`) | Pass | Pass | — |
| `settingSummary` | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field? | Redundant Removed? | Overlap Controlled? | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `UpdateTeamRunSelectionsResult.workingMemberAddresses` | Pass | Pass | Pass | N/A | Pass | — |
| `teamChange` state (`confirmation`, `refusedNames`, `saving`) | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers of a changed structure listed: `Pass` (result readers, editability readers, demo fixtures).
Vocabulary (Principle 9): `Pass` (the "Stopped" names renamed; no word gains a second meaning).

## File Responsibility Mapping Verdict

| File | Singular? | Matches Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `services/team-launch-save.ts` | Pass | Pass | Pass | Pass | — |
| `services/team-launch-save-plan.ts` | Pass | Pass | Pass | Pass | — |
| `backends/team-run-backend.ts` | — | — | — | Missing from the inventory (AR-002) | — |
| `ExistingRunConfigEditor.vue` | Pass | Pass | N/A | Pass with AR-006 (path) | Real path `components/workspace/config/` |
| web views, stores, utils | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Placement Clear? | Folder Matches Boundary? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-team-execution/services/team-launch-save.ts` | Pass | Pass | Low | Pass | beside the switch |
| `utils/runSettings/teamScopeEditable.ts` | Pass | Pass | Low | Pass | — |
| `components/run-settings/TeamChangeConfirmDialog.vue`, `components/mobile/views/MobileTeamChangeSheet.vue` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Stopped-only Save names (GraphQL, service, client, manager) | Pass | Pass | Pass | Pass | — |
| Manager's live `RUN_ACTIVE` branch | Pass | Pass | Pass | Pass | — |
| Copy rule "Team row = default only"; per-row Team saves | Pass | Pass | Pass | Pass | — |
| Team stop in "This agent"; `mobile.settings.stopRun` on members | Pass | Pass | Pass | Pass | — |
| `AgentTeamRunManager.checkStoppedSelections` (`agent-team-run-manager.ts:290-296`) | **Fail** | — | — | **Fail: AR-005** | No production caller (`git grep checkStoppedSelections`: only the definition); in a touched file; a stopped-only check the rename makes misleading |
| Docs naming the old operation | Partly (only `agent_team_execution.md`, `docs/settings.md:1101-1116,1176-1183`) | — | — | Pass with AR-006 | `run_history.md:72,192,264`, `agent_communication.md:670`, web `docs/settings.md:1234,1369` also name it |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy Retained? | Clean-Cut Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| GraphQL rename | No | Pass (rule 9) | Pass | — |
| Copy rule for older copies | No | Pass (Save-time rule) | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Temporary Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Node (V-1 → stop → plan → Save → mapping) | Pass | Pass | Pass | Pass |
| Web (draft → stores → views → probes → docs) | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present And Clear? | Avoided Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Live Save in one owner | Yes | Pass | Pass | Pass | — |
| Contract JSON | Yes | Pass | N/A | Pass | — |
| Live Save serialization | Yes | Fail (the example claims the gate gives "no window") | — | Scored in AR-001 | — |

## Design Walk Verdict

`Fail`. My walks, with the code:

- **UC-004 with a teammate's message during Save** (AC-011, AC-025, UC-004 refusal "the member started again in the meantime"): Save → manager → `root.saveLaunches` → `materializationGate.run` → `TeamLaunchSave`: plan (catalog read), b stopped → completed termination, `commitExecutionTreeMutation` (waits behind the other members' message appends on the persistence lock). Meanwhile teammate a's `send_message_to b` → `deliverInterAgentMessage` → `materializationGate.run` (admitted at once, `root-team-run-materialization-gate.ts:9-15`) → b's `reserveInput` → `startForInput` → `ensureReady` (`configured-agent-execution-handle.ts:265-273`): no fence is held, so b restores on its **old** `execution` spec. The tree commits the new launch; `replaceSelection(b)` then throws "is running" (`configured-agent-execution-handle.ts:231-233`). The durable tree says the new model, the live handle keeps the old spec for every later restore until the Team is restored from its tree, and the caller gets an exception after a committed write. Fails AC-011 ("b answers on the new model"), QR-002/the design's "live Save is all-or-nothing", and is the design's own escalation trigger ("the live Save cannot keep handles and tree in step inside the gate"). → AR-001.
- **UC-008 / AC-018** (a named working member, b idle, c stopped): the same window spans b's quiet stop, a's user stop (interrupt + runtime release, seconds on a real runtime) and the commit; a delivery to b in that time (a delegated run reporting back via `acceptFromRun`, the user's own composer message to b, a work packet) restores b on the old spec. → AR-001. The named user stop cannot be made through `memberControl` as typed. → AR-002.
- **UC-008 with working members in the preview**: DS-008 sets every member's draft to the Team's new choice, so every running member's scope differs from its saved selection. DS-007 gives `member_started` (Save off) to a running member "when it has unsaved edits". Read as draft ≠ saved, every working member of a live Team change locks Save, and UC-008/AC-018 cannot be saved at all. → AR-003.
- **UC-007/UC-008 for two Team copies in one delegator Save** (`ExistingRunConfigEditor.vue:413-421`, `saveDelegatedRuns` sequential per run): which copy's confirmation shows first, whether a Cancel on the second keeps the first copy's committed save, how a `MEMBERS_WORKING` on copy 2 reopens while copy 1 is saved, and how one `teamChange` state in `delegatedLaunchDraftStore` holds two — none is decided. → AR-004.
- UC-002/003/005/006/009 (one Team)/011/012/013/014: carried through their spines.

## Material Premise Validation

### MP-001 — A message restarts a changed member while the live Save is between its stop check and `replaceSelection`

- Related approved requirement or established contract: REQ-006, REQ-010, REQ-008 (DEC-005 (a)), QR-002; AC-011, AC-018, AC-025.
- Relevant use cases: UC-004, UC-008, UC-010 (live), UC-011.
- Initiating basis kind: `System` (and `User`).
- Independent trigger: a teammate's `send_message_to` to the member (UC-011 is itself an approved use case; AC-025 tests exactly "a message starts b" while b is edited); a run the member delegated answering it (461 keeps those runs working); the user's composer message to that member.
- Support evidence: UC-004's own refusal list ("the member started again in the meantime"); the requirements' Architecture Phase Input ("how a live member Save is fenced against the member starting meanwhile"; Known risk "concurrency … with incoming messages in the root's gate").
- Forward path: `RootTeamRun.deliverInterAgentMessage` / `acceptFromRun` / `executeAgentCommand(post_message)` → `materializationGate.run` (no exclusion) → `TeamRunMessageDelivery` → handle `reserveInput`/`postMessage` → `startForInput` → `ensureReady` → `initializeReady` on `this.execution` (the old spec).
- Lifecycle preconditions and consequence: the Save has passed its stop check and not yet called `replaceSelection` (the commit await, the other members' stops). Tree committed with the new launch; handle restored on the old; `replaceSelection` throws.
- Reachability: `Reachable`.
- Review consequence: AR-001 (High).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`.

## Findings

### AR-001 — The live Save does not keep the handles and the tree in step (High; category 11)

- Type: Design Impact. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: REQ-006, REQ-010, QR-002; AC-011, AC-018, AC-025; UC-004, UC-008, UC-010.
- Problem: the design rests the live Save on "the gate": "a Save run in the gate cannot be overtaken by a message that would restart a member it stopped" (A-39; Concrete Examples "no window for a teammate's message"). `RootTeamRunMaterializationGate` does not serialize; it only counts operations for `closeAndDrain`. A message that reaches a changed member after the Save's stop check and before `replaceSelection` restores it on the old spec. The tree then commits the new launch, `replaceSelection` throws on a running member, and the handle keeps the old spec for every later restore (MP-001). This is the design's own escalation trigger.
- Evidence: `root-team-run-materialization-gate.ts:9-24`; `configured-agent-execution-handle.ts:220-238, 265-273` (activation starts unless the activation fence is held; "A user Stop or model change holds activation; this activation starts after it, on the new spec"); `flat-team-agent-execution-handle.ts:116-142`.
- Required update: give the live Save one serialization point per changed member, using the owner that already exists for it: each changed member's activation fence (`RetainedAgentExecutionControl.withActivationFence`, `configured-agent-execution.ts:33-42`). `TeamLaunchSave` drives the sequence itself, in this order:
  1. plan (no fences held);
  2. take the changed members' fences in address order;
  3. inside them, the quiet and user stops, then the "is every changed member stopped" re-check, then the one commit, then `replaceSelection` per member;
  4. release the fences.

  A delivery that arrives meanwhile waits on the fence and then activates on the new spec, which is DEC-005 (a) on the new settings. A member that is still not stopped at the re-check refuses with `MEMBERS_WORKING`, nothing written. The removed `DelegatedLaunchSelectionCommand.update` (5dd930d8be, `withFences` in address order around the commit, a stopped re-check, `COPY_RUNNING`) is this codebase's precedent. Correct A-39 and the Concrete Examples row. State in the design how a fenced wait shows to the sender: the delivery waits; it is not refused.
- Why proportionate: it reuses an existing, tested owner and adds no new state; without it AC-011 fails on a supported path, and the tree/handle split persists until the Team is restored.
- Recipient: Solution Designer.

### AR-002 — `TeamLaunchSave`'s member control cannot user-stop or fence (Medium; category 7)

- Type: Design Impact. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: REQ-010, AC-018 (the named working members are stopped with the member stop of REQ-002).
- Problem: the design gives `TeamLaunchSave` `memberControl` "as the switch gets it" and lists the type edge as `TeamMemberSwitchControl`. That type has only `tryPrepareTerminationIfQuiescent` and `replaceSelection`. `TeamRunBackend.directAgentControl` returns it (`team-run-backend.ts:15-18, 34`). The Save cannot call `releaseRuntimeForUserStop` for the named members, or hold the fences AR-001 needs, without a type change the design does not name. Implementation would have to choose between widening the type and re-entering `RootTeamRun.executeAgentCommand(stop)` from inside the Save.
- Required update: name the control the Save receives. For example, `TeamMemberSwitchControl` widened to `Pick<RetainedAgentExecutionControl, "withActivationFence" | "releaseRuntimeForUserStop" | "isStopped" | "replaceSelection"> & { tryPrepareTerminationIfQuiescent }`, which `FlatTeamAgentExecutionHandle` already implements, or a separate `directAgentSaveControl`. Also:
  - state that `TeamLaunchSave` calls the user stop on that control itself;
  - add `backends/team-run-backend.ts` (and `flat-team-execution-manager.ts` `directAgentControl`'s return type) to the inventory and the Dependency Rules.
- Recipient: Solution Designer.

### AR-003 — DS-007's `scopeDirty` can lock every live Team change (Medium; category 11)

- Type: Design Impact. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: UC-008, AC-018, AC-025, REQ-011 (a).
- Problem: `teamScopeEditable({…, scopeDirty})` returns `member_started` ("started again … Save off") for a running member "when it has unsaved edits". DS-008 makes every member's draft take the Team's new choice. If "unsaved edits" means draft ≠ saved, every working member of a live Team change gets `member_started`, Save goes off, and UC-008 cannot be saved. The design also does not say which owner turns the lock into "Save off" (the store's `canSave`?).
- Required update:
  - Define `scopeDirty` as the member's own edit (`directlyEdited` on that member scope, made in its "This agent" view), not a preview value inherited from the Team.
  - Name the owner that derives Save-off from the locks.
  - Say what a Team-view Save does when a directly edited member has started again: Save off as the spec says, or listed under "Working now".
- Recipient: Solution Designer.

### AR-004 — One delegator Save over several Team copies has no decided confirmation sequence (Medium; category 11)

- Type: Design Impact. Scope: Within Approved Scope. Changes approved behavior: No, unless the chosen answer changes the dialog's content (then the Product Team, see below).
- Protects: UC-007, UC-008, UC-009 for Team copies (UC-003 context), REQ-009, REQ-011.
- Problem: a delegator's one Save commits the run's own settings, then each delegated run in row order (`ExistingRunConfigEditor.vue:413-421`; `saveDelegatedRuns` in `delegatedLaunchSelectionClient.ts`). Edits accumulate across the copies shown one at a time (`unsavedNames`). The design gives the copy store "one Save per copy after DS-005" with one `teamChange` state. It does not decide:
  - the order of two copies' confirmations;
  - what a Cancel on copy 2 does after copy 1 committed;
  - how a `MEMBERS_WORKING` from copy 2 reopens while copy 1 is saved;
  - what happens when the run's own Team (`existingRunConfigStore`) and a copy both need a confirmation in one Save.
- Required update: decide the rule and the owner that drives it. Two options:
  - (a) Confirmations one copy at a time in row order, each before that copy's own Save. A Cancel stops the remaining saves and keeps their edits (as today's "a run that refuses stops the Save there").
  - (b) Allow one Team copy's Team-level change per Save.

  If the dialog must name the copy (the Product spec's lead and lists do not), ask the Product Team before fixing it.
- Recipient: Solution Designer.

### AR-005 — Dead `checkStoppedSelections` in a touched file (Medium; category 10)

- Type: Design Impact. Scope: Within Approved Scope. Changes approved behavior: No.
- Protects: the removal plan of REQ-009's Save rename.
- Problem: `AgentTeamRunManager.checkStoppedSelections` (`agent-team-run-manager.ts:290-296`) has no caller (`git grep -n checkStoppedSelections`: only its definition). It sits in a file the design modifies and wraps `planStoppedSelections`, which the design renames. It is not in the removal plan.
- Required update: add it to the Removal / Decommission Plan (remove with its tests), with the `git grep` evidence.
- Recipient: Solution Designer.

### AR-006 — Inventory paths and stale documents (Low; category 9)

- Type: Design Impact (writing).
- Problems:
  - `ExistingRunConfigEditor.vue` is at `components/workspace/config/`, not `components/run-settings/`.
  - The rename also needs `autobyteus-server-ts/docs/modules/run_history.md:72,192,264`, `agent_communication.md:670` and `autobyteus-web/docs/settings.md:1234,1369`.
  - The one `stopTeamRunMember` client function is listed in two files (`agentTeamRunStore.ts` and `delegatedLaunchSelectionClient.ts`); name the one file and the caller of the other.
  - `DelegatedStopButton.vue:31` also calls `delegatedLaunchDraftStore.stop`, so its signature change has a third caller.
- Recipient: Solution Designer.

### AR-007 — The Team editability's application-owned input is unnamed (Low; category 2)

- Type: Design Impact (writing).
- Problem: the contract says a Team is not editable when "application-owned". `team-run-history-service.ts:124` builds the resume config's editability from `isActive`, `available` and `archived` only. Name where the new `teamRunModelConfigEditability` gets application ownership there (`applicationRuns.ownerOfRun`, already in that service at `:136-138`, or `hasLiveRunOwnership` as the Save service uses). Otherwise an application's live Team would look editable and then be refused.
- Recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 9.5 | AR-007 (Low) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 8 | AR-002 (Medium) |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 9.5 | AR-006 (Low) |
| 10 | Removal And Legacy | 8 | AR-005 (Medium) |
| 11 | Design Walk | 7 | AR-001 (High), AR-003 (Medium), AR-004 (Medium) |

Overall: 9.3 / 10. Pass bar not met (categories 7, 10, 11).

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- **The member runtime switch has the same window (existing, not changed here).** Between its commit and `replaceSelection` (`team-member-runtime-switch.ts:46-56`) a delivery can restore the member on the old launch. The fence of AR-001 would close it there too. Recommend the Solution Designer record it as a follow-up; it is not this ticket's change.
- `MEMBERS_WORKING`'s list: the node decides "working" as "not quiet". That includes an idle member with background tasks (event-stream inspections) and a member under construction, which the web shows as idle. The confirmation then reopens naming a member that looked idle; confirming again stops it, so the flow converges. Worth one sentence in the docs or the notice.
- V-1 (the `offline` event after a user stop) stays open until the first red test, with its escalation trigger.
- `useRunStopAction`'s `onStopped` calls `reloadCanonical()` (`existingRunConfigEditActions.ts:85-97`). After a member stop the tree is unchanged, so check that the reload keeps unsaved edits on other scopes.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001 reachable; no in-scope machinery rests on an unsupported premise)
- Score: overall 9.3/10; category 2 = 9.5 (AR-007); 7 = 8 (AR-002); 9 = 9.5 (AR-006); 10 = 8 (AR-005); 11 = 7 (AR-001, AR-003, AR-004).
- Notes: the structure (owners, spines, contract, dependency graph, the one web rule) is sound. The blockers are the serialization of the live Save (AR-001, with its interface AR-002) and three undecided rules or removals (AR-003, AR-004, AR-005). Classification `Large` / `High` preserved.
