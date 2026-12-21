# Design Spec — autobyteus-729 (SR-003)

## Solution And Approval Basis

- Current solution revision ID: `SR-006` (SR-005 with ARCH-REV-002's AR-007 corrected)
- Approved requirements baseline: `requirements-doc.md` at SR-003 with the Product UI integrated (UC-001…UC-014, REQ-001…REQ-016, AC-001…AC-025, DEC-001…DEC-010), approved as its Document Status records:
  - Part 1: the founder's words;
  - Part 2: the Task and his confirmation proposal;
  - REQ-014: his request of 2026-12-15;
  - the details within his direction: Solution Designer, founder informed.
- Behavior-defining supplements: **the Product Team's approved UI/UX specification**, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md`, with its `visual-references/` (VIS-001…026 desktop, VIS-101…107 and 109…114 phone), at design repository `personal` cdced301 (rounds 3 and 4 approved by the founder 2026-12-21: DC-14…DC-20). It is normative for every view-level detail below: placement, words (English and Simplified Chinese), the dialog, the sheet, the phone switch, states, focus. The requirements doc's "UI, Interaction, And Experience Requirements" section links it.
- User approval of the design: `Not required`. DEC-005, DEC-007, DEC-008, DEC-009 and DEC-010 are shown to him before delivery.
- Design status: `Needs Revision` (SR-010, 2026-12-21). ARCH-REV-003 passed the design at SR-007; the founder then changed the Team rule: a running Team's settings are locked, stop the Team to change them (REQ-010, DEC-017). Do not build the parts below as written until this design is revised and reviewed again:
  - DS-005 and `TeamLaunchSave` for a Team-level change of a live Team: `stopWorkingMemberAddresses`, `workingMemberAddresses`, `MEMBERS_WORKING`, stops inside the Save. A Team-level patch on a live Team is refused (`RUN_ACTIVE`, nothing saved). Saving a single stopped member of a live Team stays (REQ-006).
  - `teamRunModelConfigEditability` and `teamScopeEditable`: the Team scope is editable only when the Team is stopped; a member of a live Team when that member is stopped.
  - `teamChangeConfirmation`: only `overridden` and `kept`; no `working`, no `refusedNames`.
  - DC-11's Team badge (SR-011, DEC-018): the badge shows the Team's own status (blue "Running" while a member works, green "Idle" while it is up and nobody works), not "Running" whenever it is live. It takes its word and colour from the app's one activity mapping (`agentActivityPresentation`, `teamActivityOf`), so an idle member or Team with background tasks reads as its dot does. The lock and the Team stop keep following the Team run's liveness.
  - Unaffected: the member stop (steps 1-2), the plan's targets (step 3), the following rule, the preview, Reset, the several-Teams sequence apart from its refusal.
  - Node and web logic (the contract, spines, owners, files): complete and walked.
  - View rows: mapped to the approved Product UI (UI integration, below).
- Canonical investigation notes: `investigation-notes.md` (A-01…A-47; SR-003 architecture A-37…A-47).
- The SR-002 design (REQ-005, the probe case SGD-09) is built and unchanged. Its text is this file at commit 1066372212 (`git show 1066372212:tickets/in-progress/team-member-stop-729/design-spec.md`). Here it appears as passing-through UC-001 and UC-014.
- Authorities read (2026-12-15):
  - `references/design-principles.md` (whole);
  - the project's `DESIGN.md` (whole);
  - `references/design-examples.md`: Example 12; Cases 1–12 (especially 2, 4, 5, 6, 11).
- Project design-principle conflicts: None.

## Current-State Read

**Why the Settings stop stops the whole Team** (A-36). Two things together:
- There is no stop for one member. `useRunStopAction` calls the Team's terminate; a Team copy's member calls the copy's terminate (A-12, A-46).
- A live Team cannot be saved (`RUN_ACTIVE`, A-20, A-37).

**What the node already has for one member** of a live Team (A-33, A-39, A-48):
- the tested user stop `releaseRuntimeForUserStop()`: input left open; the next message restores the member on its saved, possibly replaced, selection (A-34, A-40). It has no production caller;
- `TeamMemberRuntimeSwitch`, which stops one member quietly, commits only its launch into the live tree, and swaps the handle's selection (A-18, A-38).

Messages to members and member commands are admitted by the root's `materializationGate`, but **the gate does not serialize** (A-39 corrected at SR-005): it only counts operations so a shutdown can drain them. What holds a member's activation is the member's own **activation fence** (`withActivationFence`, A-48). While a fence is held, a message to that stopped member waits, then activates on the member's then-current launch. The removed copy Save used exactly this (A-49).

**What a Team change does to the members.** Two web rules decide it today:
- A Team he started, on the desktop, and every Team on the phone: members that matched the Team at draft start follow it (A-25, A-44).
- A Team copy on the desktop: no member follows (A-26, A-45; 43.png).

The node applies the patches it receives (A-24, A-37).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`.
  - Node: a new member command; a live Team Save in the root's gate; a renamed and extended Save contract; Team editability (about 12 server files).
  - Web: one Team-change rule for started Teams and copies; the phone's Team view; the confirmation; per-member stops and locks; the approved Product UI with two new components and two small card fixes (about 25 web files).
  - Probes: SSR-002 rewritten; new cases.
- Architectural risk: `High`.
  - A changed node–web contract.
  - New concurrency: one member stopped and saved while the others run, in the root's gate.
  - Live writes of the persisted Team tree (as the member switch already does).
  - One rule replacing two.
- Escalation trigger:
  - V-1 needs more than the one-line `offline` publication;
  - or the live Save cannot keep handles and tree in step under the members' activation fences;
  - or a member stop reaches runs the member delegated (461).

## Architecture Investigation Evidence

| Source | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| A-33, A-39 | `root-team-run.ts:317-388`; `root-team-run-materialization-gate.ts:9-24` | Member commands, deliveries and the switch are admitted by `materializationGate`, which only counts them for shutdown draining; it does not serialize | Member stop = a member command; the live Save is admitted by the gate | — |
| A-48, A-49, A-50 | `configured-agent-execution.ts:28-42`; `configured-agent-execution-support.ts:9-31`; `configured-agent-execution-handle.ts:216-233, 305-314`; git 5dd930d8be; `team-run-persistence-coordinator.ts:34-70` | The activation fence holds a member's activation; the stops and the swap do not take it; the root lock's work never waits on a fence | The live Save's serialization point: fences in address order, then the lock | — |
| A-34, A-40 | `configured-agent-execution-handle.ts:226-229`; its test `:522-538` (2 pass, 2026-12-15) | User stop releases with input open; `replaceSelection` allowed; the next activation restores on the new model | The member stop; DEC-005 (a) needs no new code | — |
| A-41 | `configured-agent-execution-handle.ts:132-141` | A member with no run reads `offline`; the release clears the overlay | V-1: the first red test checks the `offline` event | Whether the release pushes it |
| A-37 | `agent-team-run-manager.ts:298-354`; `team-run-delegated-launch-plan.ts:20-63` | Stopped Save: validate all, pure tree change, one write | The live Save reuses the validation and the pure change | — |
| A-38 | `team-member-runtime-switch-committer.ts:28-80` | Live tree changes go through `commitExecutionTreeMutation` + `replaceTree` | The live Save commits once the same way | — |
| A-42 | `team-run-service.ts:309-318` | Routed stops; an application's Team member is refused | The member stop refuses an application's Team | — |
| A-43 | `run-model-config.ts:38-56` | One editability rule: live = not editable | Teams get their own rule | — |
| A-44, A-45 | `existingTeamModelConfigDraft.ts:29-54`; `delegatedLaunchDraftStore.ts`; `delegatedLaunchRows.ts:76-82` | Two web Team-change rules | One rule in the Team draft | — |
| A-46 | `ExistingRunSettings.vue:225-266`; `MobileRunSettings.vue:16-29` | Both views' stop is the run's terminate | Stop by view | — (placement per Product UI: where it is today) |
| A-47 | `delegated-work-guard.ts` | Second consumer of `runOwnStatus` | Accepted (DEC-004 (b)); test 094dce1aff | — |
| `ConfirmationModal.vue` | `components/common/ConfirmationModal.vue:1-60` | Modal with a slot; no Escape | Not used: the approved UI needs Escape, focus on Cancel and a focus trap | — |
| `EmbeddingSwitchDialog.vue` | `components/settings/embedding/EmbeddingSwitchDialog.vue:2-60` | The product's centred dialog: Teleport, `role=dialog`, Escape, Tab trap, focus on Cancel, focus back to the opener | The pattern of the desktop confirmation (the Product UI names it) | — |
| Product design DC-08 / DC-09 | `RunSettingsCard.vue:47-59` (`:drill-in="nested \|\| !!catalog"`); `RunSubjectCard.vue:63` (emits only `change`); `RunSettingsCard.vue:119-124` (emits `reset`) | The flyout opens beside the menu; the member card drops Reset | REQ-015, REQ-016 | — |

## Intended Change

- **The member stop.** "This agent" → stop → only that member stops. One new member command in the root's gate.
- **The live Team Save,** admitted by the root's gate and serialized by the changed members' activation fences:
  - one validated plan;
  - hold the changed members' fences (address order);
  - stop the members it changes: quietly when idle; with the user stop when named as working;
  - re-check that each is stopped;
  - one tree write;
  - swap the handles' selections;
  - release the fences: a message that arrived meanwhile then starts its member on the new launch.

  A working member that was not named makes it refuse, with the names, and nothing changes.
- **One web rule:** a Team change reaches every member (the Team draft), for started Teams and copies, desktop and phone.
- **The confirmation,** shown only when something is lost.
- **The Team view:** a note and a live preview of the members.
- **The Team stop** is in the Team view and shown while the Team runs.
- **The phone** gets the "This agent / Team" switch.

## Change Scope (Mandatory)

- In scope: UC-002…UC-012.
  - Node: member commands; the Team Save (live and stopped); Team editability; the GraphQL Team mutations.
  - Web: run Settings on desktop and phone; the Team draft; the copy draft and rows; the stop action; the confirmation; texts; docs.
  - Probes.
- Derived consumers:
  - The Team tree DTO's shape is unchanged; rows reload after a Save (`launchSaved`, SR-086 G-B1).
  - `RunModelConfigUpdateResult.workingMemberAddresses` is read by `existingRunConfigStore.saveTeam` and `delegatedLaunchDraftStore.save`.
  - Team editability is read by `existingRunConfigStore` and the copy rows.
  - The demo GraphQL fixtures follow the rename.
  - `runOwnStatus`'s consumers are unchanged here (A-47).
- Deliberately left alone:
  - Orgs (DEC-006): the hierarchical draft keeps the Org rule.
  - Agent runs and delegated agent copies: stopped-only Save.
  - Application Teams; runs on another node.
  - `TeamMemberRuntimeSwitch`'s behavior.
  - The composer Stop; AGY's process model; rule files.
  - The desktop left side (`AppLeftPanel.vue`, `LeftSidebarStrip.vue`, `layouts/default.vue`, `useAppLeftPanelSectionResize`), with its slider: no file of it changes here. The Product references show autobyteus-775's left side; it is not normative for this ticket (SR-008, founder 2026-12-21).
- Follow-ups: FU-729-05 (Orgs); FU-729-01…03 unchanged; FU-729-04 is absorbed into REQ-007.

## Terminology

- **member stop**: stop of one member of a live Team from its "This agent" view. It is the node's member command `stop`. "Stop" and "Team member" are glossary words; no new glossary word.
- **Team stop**: the existing Team terminate, from the Team view.
- **live Save / stopped Save**: a Save of a Team whose run is live, or stopped. One contract (`updateTeamRunSelections`) serves both.
- **working** (for the confirmation): the web previews it as status `running` or `initializing`. The node decides it as "not quiet" (`tryPrepareTerminationIfQuiescent` returns null).

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Passing through | Composer Stop → `INTERRUPT_GENERATION` → `executeAgentCommand(interrupt)` | Same | — |
| UC-002 | Changed | "This agent" stop → `useRunStopAction` → `terminateAgentTeamRun` (A-46) | "Stop <member>" → `stopTeamRunMember` → root's `stop` command → user stop of that handle | DS-001, DS-002 |
| UC-003 | Changed | Copy member's stop → `delegatedLaunchDraftStore.stop({teamRunId})` → copy terminate | → `stopTeamRunMember(copyTeamRunId, memberRunId)` | DS-001, DS-002 |
| UC-004 | New | `RUN_ACTIVE` (A-20) | Save → `updateTeamRunSelections` → manager: live → `RootTeamRun.saveLaunches` | DS-003, DS-002 |
| UC-005 | Changed | Locked while the Team runs (A-21) | Locked while that member runs (`teamScopeEditable`) | DS-007 |
| UC-006 | Changed | Team stop in the member header (A-12, A-30) | Team stop in the Team view, shown while the Team is live | DS-006 |
| UC-007 | Changed | Stopped Save; rules 1/2 (A-25, A-26) | Team draft: every member follows; preview; confirmation; stopped Save | DS-004, DS-005, DS-008 |
| UC-008 | New | `RUN_ACTIVE` | Team draft; preview; confirmation; live Save with `stopWorkingMemberAddresses` | DS-003, DS-005, DS-008 |
| UC-009 | New | — | `teamChangeConfirmation` → dialog → confirm/cancel; `MEMBERS_WORKING` reopens it | DS-005 |
| UC-010 | Passing through (stopped) / New (live) | Member Save of a stopped Team | Same / UC-004 | DS-003, DS-004 |
| UC-011 | New | — | Delivery in the gate → `postMessage` → `ensureReady` restores (existing code) | DS-009 |
| UC-012 | New | Phone: member view only (A-23) | Phone switch: "This agent" = DS-001/003; "Team" = DS-006/003/005/008 | as named |
| UC-013 | Passing through | Run-list Team stop; agent run stop | Same | — |
| UC-014 | Passing through | Live Team status rule (REQ-005) | Same; a member stop adds an `offline` member | DS-002 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `evidence/repro/team-member-stop-repro.mjs` | What each stop does | REQ-002, REQ-005 | R3 shows today's Team-wide stop | Current |
| Product Team `ui-ux-spec.md` + `visual-references/` (design repo `personal` cdced301); brief `product-design-request.md` | The views | REQ-002, 006, 007, 009…016 | Normative for the view rows | Approved 2026-12-21 |

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change` (Part 1) and `Feature` (Part 2).
- Current design issue found: `Yes`.
- Structural triggers that fire, each with its response:
  - **Several kinds or forms:** started Team and copy; desktop and phone; live and stopped. Each is traced.
  - **Data contract:** designed first.
  - **Ownership overlap:** two Team-change rules → one owner. A planned live-Save owner beside the switch → judged in the overlap check.
  - **Repeated coordination:** scope editability in three views → one function.
  - **Behavior by absence:** "already stopped" becomes an explicit result.
  - **Vocabulary drift:** the "Stopped" names → renamed.
  - **Derived data:** the result's new field and its readers.
  - **Unwalked use case:** all are walked.
- Triggers ruled out:
  - persisted-data transition (no stored shape changes);
  - hidden dependency (all collaborators are passed in);
  - empty indirection (no port is added).
- Deliberate deviations: None.
- Root cause classification: `Duplicated Policy Or Coordination`, plus a `Missing Invariant` at the node.
- Refactor needed now: `Yes`.
- Evidence: A-36, A-44, A-45.
- Design response: one Team-change rule in the Team draft; the copy Save through it (one Save per copy); one node Save for live and stopped Teams through one plan.
- Refactor rationale: a later rule change would otherwise be needed twice.
- Deferrals: Orgs (FU-729-05).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section. Schema: `autobyteus-server-ts/src/api/graphql/types/agent-team-run.ts`; operations: `autobyteus-web/graphql/mutations/agentTeamRunMutations.ts`.
- Shown to the user: in plain words in this round's result. No contract decision needs him: no stored data changes, and the node and web are one release (DESIGN rule 9).

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `stopTeamRunMember` (new mutation) | web → node | `teamRunId` | The Team run (started Team or copy) | `stopTeamRunMember` client | resolver → `TeamRunService.stopTeamRunMember` |
|  |  | `memberRunId` | That member's agent run ID | same | `RootTeamRun.executeAgentCommand(memberRunId, {kind:"stop"})` |
| `StopTeamRunMemberResult` (new) | node → web | `success`, `message`, `code` | Stopped (or already stopped); otherwise the node's words; code `RUN_NOT_FOUND` / `RUN_NOT_ACTIVE` / `RUN_OWNED_BY_APPLICATION` / the handle's release code | resolver | `useRunStopAction`, `delegatedLaunchDraftStore.stop` (show the message) |
| `updateTeamRunSelections` input (renamed from `updateStoppedTeamRunSelections`) | web → node | `teamRunId`, `selectionPatches` | As today: one patch per changed scope (`/` = the Team's choice, a member address = that member) | `existingRunModelConfigMutationClient`, `delegatedLaunchSelectionClient` | `planTeamLaunchSave` |
|  |  | `stopWorkingMemberAddresses` (new, `[String!]!`) | Members the user confirmed may be stopped although working; empty otherwise | the two web Save callers | `TeamLaunchSave` (live); unused when stopped |
| `UpdateTeamRunSelectionsResult` | node → web | `outcome` | As today, plus `MEMBERS_WORKING` (a changed member works and was not named; nothing changed) and `MEMBER_STOP_FAILED` (nothing saved) | `teamModelConfigUpdateResult` | the two web Save callers |
|  |  | `workingMemberAddresses` (new) | With `MEMBERS_WORKING`: every working changed member; otherwise empty | `TeamLaunchSave` | the two web Save callers (reopen the confirmation) |
|  |  | `editability` | A Team: editable live or stopped; not editable when archived or not found (`teamRunModelConfigEditability({ available, archived })`, new). A **live** application Team is locked by the existing wrapper `StudioRunModelConfigService.getTeamRunResumeConfig` (`studio-run-model-config-service.ts:56-67`: `hasLiveRunOwnership` → `isActive: true`, `RUN_ACTIVE`), the only reader of the history service's Team resume config (`build-studio-server.ts:330`); a stopped application Team stays editable, as today | `teamRunModelConfigEditability` (history service); `StudioRunModelConfigService` (application lock, unchanged) | web locks |
| Team resume config `modelConfigEditability` | node → web | `editable`, `reason` | Same Team rule | `team-run-history-service.ts` | `existingRunConfigStore.loadTeamCanonical` |

- Identities:
  - The stop names a member by run ID; the web has it as `agentRunId` on member nodes and copy rows.
  - The Save names members by address, matching `scopeAddress`.
  - Both are resolved in the one Team run named by `teamRunId`.
- Invariants:
  - A member stop leaves the Team live and the tree unchanged.
  - A live Save is all-or-nothing for saved settings.
  - Members it stopped before a `MEMBER_STOP_FAILED` stay stopped. Their next message restores them on unchanged settings (UC-008).
- Examples:

```json
{ "mutation": "stopTeamRunMember", "teamRunId": "t-1", "memberRunId": "a-b" }
{ "success": true, "message": "Stopped.", "code": null }

{ "input": { "teamRunId": "t-1", "stopWorkingMemberAddresses": ["/a"],
  "selectionPatches": [
    { "scopeKind": "CONFIGURED_TEAM", "scopeAddress": "/", "runtimeKind": "codex_app_server", "llmModelIdentifier": "gpt-5.5", "llmConfig": null },
    { "scopeKind": "CONFIGURED_AGENT", "scopeAddress": "/a", "runtimeKind": "codex_app_server", "llmModelIdentifier": "gpt-5.5", "llmConfig": null },
    { "scopeKind": "CONFIGURED_AGENT", "scopeAddress": "/b", "runtimeKind": "codex_app_server", "llmModelIdentifier": "gpt-5.5", "llmConfig": null },
    { "scopeKind": "CONFIGURED_AGENT", "scopeAddress": "/c", "runtimeKind": "codex_app_server", "llmModelIdentifier": "gpt-5.5", "llmConfig": null } ] } }
{ "success": true, "outcome": "UPDATED", "isActive": true, "editability": { "editable": true, "reason": null }, "workingMemberAddresses": [] }

{ "success": false, "outcome": "MEMBERS_WORKING", "message": "b is working now.", "workingMemberAddresses": ["/a", "/b"], "isActive": true }

{ "input": { "teamRunId": "t-1", "stopWorkingMemberAddresses": [],
  "selectionPatches": [ { "scopeKind": "CONFIGURED_AGENT", "scopeAddress": "/b", "runtimeKind": "codex_app_server", "llmModelIdentifier": "gpt-5.5-mini", "llmConfig": null } ] } }
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-002/003 | stop b | `teamRunId`, `memberRunId` | handle released | Yes |
| UC-002 | b already stopped | same | nothing; success | Yes |
| UC-002 | application Team | `teamRunId` | nothing; `RUN_OWNED_BY_APPLICATION` | Yes |
| UC-004 | Save stopped b while live | patch `/b`; empty list | tree; b's selection | Yes |
| UC-004 | b working meanwhile | patch `/b` | nothing; `MEMBERS_WORKING ["/b"]` | Yes: the member view shows "stop it to change it", no Team confirmation |
| UC-004 | model unavailable | patch | nothing; `MODEL_UNAVAILABLE` (as today) | Yes |
| UC-007 | stopped Team change | patches `/` + every member | stored tree (as today) | Yes |
| UC-008 | live change, a named | patches; `["/a"]` | a user-stopped; b quietly stopped; one write; selections | Yes |
| UC-008/009 | b working, not named | same | nothing; `MEMBERS_WORKING ["/a","/b"]` | Yes (changed: all working members listed) |
| UC-008 | a's stop fails | same | nothing saved; `MEMBER_STOP_FAILED` | Yes |
| UC-012 | phone | same | same | Yes |

- Checks run: A-40 (user stop and restore on a new selection, 2 pass). The pure tree change already serves the stopped Save (SSR cases). V-1 is the first red test in implementation.
- Contract change caused by the validation: `workingMemberAddresses` lists every working changed member.

## Persisted Data / State Transition Decision

- Stored subject: the Team run's execution tree (members' `launchConfiguration`, `pendingRuntimeSwitch`, `launchSource`; the Team's default launch and its source).
- Change: no shape change. The same writers (`applyTeamRunSelectionPatches`, `applySelectionToConfiguredMember`) also run on a live tree through the root's commit, as the switch does (A-38).
- Decision: `Not Affected`.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-002, 003, 012 | - | "Stop <member>" | member released, Team live | `RootTeamRun` (gate); `TeamRunService` (routing) | Part 1 |
| DS-002 | Return-Event | UC-002…004, 014 | DS-001 at member handle; DS-003 at `TeamLaunchSave` | member `offline` | dot, locks; Team row green | handle; run-status service | Only that member looks stopped |
| DS-003 | Primary | UC-004, 008, 010, 012 | - | Save | new launches, Team live | `TeamLaunchSave` in `RootTeamRun`'s gate | Save while running |
| DS-004 | Primary | UC-007, 010 | - | Save of a stopped Team | stored tree | `AgentTeamRunManager` | Passing through, renamed |
| DS-005 | Bounded Local | UC-007, 008, 009 | DS-003, DS-004 at the web Save callers | Save pressed | sent or cancelled | `existingTeamModelConfigDraft` (decision) | His confirmation |
| DS-006 | Primary | UC-006, 012 | - | "Stop <Team>" | Team terminated | `useRunStopAction` / `delegatedLaunchDraftStore` → terminate | Team stop by view |
| DS-007 | Bounded Local | UC-004, 005, 012 | DS-003 at the Settings views | Team liveness + member status | per-scope lock | `teamScopeEditable` | One editability rule |
| DS-008 | Bounded Local | UC-007, 008 (REQ-014) | DS-005 at the Team draft | Team card edit | members' draft = preview | `existingTeamModelConfigDraft` | One Team-change rule; the live preview |
| DS-009 | Primary | UC-011 | - | teammate message to stopped b | b restored | `RootTeamRun` (gate) → handle | DEC-005 (a); existing code |

**Area:**
- Server:
  - `api/graphql/types/agent-team-run.ts`;
  - `run-history/{services/studio-run-model-config-service, domain/run-model-config, services/team-run-history-service}.ts`;
  - `agent-team-execution/services/{team-run-service, agent-team-run-manager, team-model-config-update-result, team-run-delegated-launch-plan→team-launch-save-plan, team-run-selection-mutator, team-member-runtime-switch, team-member-runtime-switch-committer}.ts`, and the new `team-launch-save.ts`;
  - `agent-team-execution/domain/{root-team-run, team-member-execution-command}.ts`;
  - `agent-team-execution/local/{flat-team-execution-manager, flat-team-agent-execution-handle}.ts`;
  - `agent-collaboration/execution/{backends/configured-agent-execution-handle, domain/configured-agent-execution, run-status-service}.ts`.
- Web:
  - `graphql/mutations/agentTeamRunMutations.ts`, `generated/graphql.ts`, `demo/graphql/{operations,runControl}.ts`;
  - `services/runConfigEditing/{existingRunModelConfigMutationClient, existingTeamModelConfigDraft, existingHierarchicalModelConfigDraft, delegatedLaunchSelectionClient}.ts`;
  - `stores/{existingRunConfigStore, delegatedLaunchDraftStore, agentTeamRunStore}.ts`;
  - `utils/runSettings/{delegatedLaunchRows, runMemberTree}.ts` and the new `teamScopeEditable.ts`;
  - `composables/runSettings/useRunStopAction.ts`;
  - the views: `ExistingRunSettings.vue`, `ExistingRunConfigEditor.vue`, `MobileRunSettings.vue`, the confirmation, `ConfirmationModal.vue` — the final set comes from the Product UI;
  - localization `en`/`zh-CN`;
  - `docs/settings.md`.
- Probes: `tests/e2e/settings/settings-saved-model-refresh-cases.mjs`, a member-stop/live-Save probe, `tests/e2e/phone/mobile-every-run-settings-cases.mjs`.
- Docs: `autobyteus-server-ts/docs/modules/agent_team_execution.md`.

## Primary Execution Spine(s)

- **DS-001:** in order:
  1. "Stop b" (the "This agent" view, desktop or phone);
  2. `useRunStopAction` (subject `team_member`), or for a desktop copy `delegatedLaunchDraftStore.stop({teamRunId, memberRunId})`;
  3. the `stopTeamRunMember` client;
  4. the resolver;
  5. `TeamRunService.stopTeamRunMember`: refuse an application's Team; refuse when not live;
  6. `RootTeamRun.executeAgentCommand(b, {kind:"stop"})` in the gate;
  7. `FlatTeamExecutionManager.executeDirectAgentCommand`;
  8. `FlatTeamAgentExecutionHandle.releaseRuntimeForUserStop`;
  9. `ConfiguredAgentExecutionHandle.releaseRuntimeForUserStop`: interrupt, release with input open, `offline`.
- **DS-003:** in order:
  1. Save;
  2. `existingRunConfigStore.saveTeam`, or for a desktop copy `delegatedLaunchDraftStore.save`;
  3. [DS-005];
  4. the `updateTeamRunSelections` client;
  5. the resolver;
  6. `StudioRunModelConfigService.updateTeamRunSelections` (the application refusal);
  7. `TeamRunService.updateSelections`;
  8. `AgentTeamRunManager.updateSelections` in `withRootTransition`: live → `RootTeamRun.saveLaunches`, otherwise DS-004;
  9. `TeamLaunchSave.run` in the gate:
     - `planTeamLaunchSave` on the live tree;
     - the stops;
     - one `commitExecutionTreeMutation` → `replaceTree`;
     - `replaceSelection` per changed member;
  10. the result → `launchSaved` → the rows reload.
- **DS-004:** `AgentTeamRunManager.updateSelections` (not live) → `planTeamLaunchSave` on the stored tree → apply → `executionTreeStore.write`. This is today's path, renamed.
- **DS-006:** "Stop <Team>" in the Team view → `useRunStopAction` (`team`) or the copy's `delegatedLaunchDraftStore.stop({teamRunId})` → `terminateAgentTeamRun` (existing).
- **DS-009:** `RootTeamRun.deliverToAddress` (gate) → `TeamRunMessageDelivery` → the handle's `reserveInput`/`postMessage` → `startForInput` → `ensureReady` → restore on the saved selection. Existing code (A-34, A-40).

## Return Or Event Spine(s)

- **DS-002** (attached at DS-001 at the handle, and at DS-003 at `TeamLaunchSave`):
  1. The handle publishes `AGENT_STATUS` `offline`.
  2. The Team stream and `/ws/run-status` carry it.
  3. The member's dot turns grey.
  4. `teamScopeEditable` unlocks its fields.
  5. The Team row stays live (REQ-005).
- **DS-003's result:**
  - `UPDATED` → `launchSaved` → reload.
  - `MEMBERS_WORKING` → DS-005 reopens with `workingMemberAddresses`, or in a member view, the note.
  - Otherwise the message.

## Bounded Local / Internal Spines

- **DS-005**, attached at the two web Save callers:
  1. `teamChangeConfirmation(draft, isWorking)` gives `{ setting, overridden, working, kept }`, or `null` (rule (a): `null` when `overridden` and `working` are both empty).
     - `setting`: the Team's new choice (the lead's "<setting>").
     - `overridden`: members whose saved setting differed from the Team's saved setting and whom this Save changes to the Team's new choice, each with its current saved selection (the list shows it).
     - `working`: changed members that are working by the status stream.
     - `kept`: members edited directly in this edit to a choice other than the Team's (rule (b), "…, except <names>"). `kept` alone never opens the confirmation.
  2. `null` → save with `stopWorkingMemberAddresses: []`.
  3. Otherwise the store sets its `teamChange` state (`{ confirmation, refusedNames: null, saving: false }`) and the view opens the confirmation. Cancel or Escape → the state clears, the edit stays. Confirm → `saving: true`; the rows of `working` show "Stopping…" until the result; save with `working`.
  4. On `MEMBERS_WORKING`: the state stays open with `working` = the node's list and `refusedNames` = the names the confirmation had not listed (rule (c), "<names> started working. Nothing was saved.").
  5. A Save with no Team-level change (only member scopes, the "This agent" view): no confirmation. Save is off while an edited member is not stopped (DS-007 `lock: member_started`); a refusal from the node shows that note.
  6. **A Save with a Team-level change and a directly edited member that started again** (AR-003): no Save-off. That member is a changed working member, so it appears under "Working now, will be stopped", and its own edit is kept (it is in `kept`). Confirming stops it and saves its own choice: one rule, REQ-010 and REQ-011 (a).
  7. **Several Teams in one Save** (desktop delegator, AR-004; Product spec "Several Teams in one Save", design repo cdced301):
     - The one-Save orchestrator stays `ExistingRunConfigEditor.save` (`components/workspace/config/ExistingRunConfigEditor.vue:410-421`, SR-064). It saves the run's own settings first, then each copy in row order. Before the first save, it counts the Teams of this Save whose `teamChangeConfirmation` is not `null` (`total`).
     - Each Team is confirmed just before its own save, one at a time, in that order. The stores' Save callers (`existingRunConfigStore.saveTeam`; `delegatedLaunchDraftStore.save` per copy) take `{ index, total }` for the title and return `saved | cancelled | refused`.
     - When `total > 1`, the title is "Change all members of {{team}}? ({{index}} of {{total}})". Otherwise it is "Change all members?". The lead, the lists and the buttons are unchanged.
     - Cancel or Escape on Team k → the orchestrator stops; Teams already saved stay saved; Team k and the later Teams keep their edits (as today, where a refusal stops the Save there).
     - `MEMBERS_WORKING` on Team k → only Team k's confirmation shows again (same index, step 4); the Teams before it stay saved.
     - A Team that needs a confirmation only because a member started after the count is shown with `total + 1`.
     - The phone saves one run, so one Team, at a time: always "Change all members?".
     - `delegatedLaunchDraftStore` holds one `teamChange` at a time: the copy being confirmed.
- **DS-008**, attached at DS-005 at the Team draft:
  1. Team card edit (`updateExistingTeamScopeModelConfig('/')`).
  2. Every member's draft takes the Team's choice: Team members are `linkedToParentAtDraftStart: true`.
  3. A member edited directly in the same edit keeps its own (the existing `directlyEdited` rule).
  4. The Team view's members list reads these draft selections: the REQ-014 preview.
  5. Save patches every changed scope.
- **DS-007:** `teamScopeEditable({ teamEditable, teamLive, scope, directlyEdited })` gives `{ editable, lock }`. Here `directlyEdited` is the member scope's own edit, made in its "This agent" view (the draft's `directlyEdited` mark). It is not a value the member inherited from a Team-level edit, so a member that only follows a Team change never gets `member_started` (AR-003):
  - the Team scope is editable when `teamEditable`;
  - a member scope is editable when `teamEditable` and either the Team is not live or the member's status is `offline`;
  - `lock` says why a member scope is locked: `member_running` (the note "Stop <member> to change its settings."), or `member_started` when `directlyEdited` (the amber note "<member> started again (a message arrived). Stop it to save your changes.", the edit kept; AC-025). The views show the note from `lock`; they do not decide it.
  - **Save-off owner:** the stores' `canSave` (`existingRunConfigStore.canSave`; `delegatedLaunchDraftStore.changesAllowed`). It is false when the Save has no Team-level change and some directly edited member scope has `lock: member_started`. With a Team-level change, DS-005 step 6 applies instead.
- **Inside `TeamLaunchSave.run`** (SR-005, ARCH-REV-001 AR-001; precedent A-49):
  1. Plan, or refuse (nothing done). No fence is held.
  2. Resolve each changed member's `TeamMemberControl` (`memberControl(agentRunId)`, AR-002) and sort them by member address.
  3. **Hold their activation fences**, nested in address order (`withFences`, as A-49). Fences are always taken before the root lock and never inside it (A-50). A fixed order means two Saves cannot deadlock; the switch, the member stop and deliveries take no fence. Inside the fences:
     1. For each changed member that is not `isStopped()`:
        - named in `stopWorkingMemberAddresses` → user stop in step 3;
        - otherwise `tryPrepareTerminationIfQuiescent()`, which gives a prepared stop or `null` (working).
     2. Any `null` → cancel the prepared stops; return `MEMBERS_WORKING` with every working changed member (the `null` ones and the named ones). Nothing is written.
     3. Finish the prepared stops; call `releaseRuntimeForUserStop()` on each named member (on the control itself, not through `executeAgentCommand`). On a failure → `MEMBER_STOP_FAILED`; nothing is written; members already stopped stay stopped (Key Tradeoffs).
     4. **Re-check:** every changed member `isStopped()`. Otherwise → `MEMBERS_WORKING` with those members, nothing written. This is defensive: the fence keeps a stopped member stopped.
     5. `commitExecutionTreeMutation`:
        - `prepareAgainstCurrent` applies the planned targets to the current tree (`applyTeamRunSelectionPatches`);
        - `commitAfterDurability` → `replaceTree`;
        - a failure after the live commit started → `enterLifecycleFailStop` (as A-38).
     6. `replaceSelection(memberSelectionOf(committedNode))` for each changed member. It cannot throw "is running", because each member is stopped and fenced.
  4. The fences are released, in reverse order. A message that reached a changed member while they were held was waiting in `ensureReady` (A-48). It now activates that member on the **new** launch: DEC-005 (a) on the new settings.
     - The sender's delivery waits; it is not refused. The wait covers the stops plus one tree write.
     - A message to a member that was still running when the fence was taken goes to that run as today. That member is then either named (user-stopped), or found working (`MEMBERS_WORKING`).
  5. `UPDATED`.

## Spine Narratives (Mandatory)

| Spine ID | Narrative | Subjects | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | He presses "Stop b" in b's view. In the Team's gate the node stops only b: it interrupts b's turn and releases b's runtime with input left open. The rest is untouched. | member, Team run | `RootTeamRun` | application refusal; status |
| DS-003 | He saves. The node validates like a stopped Save, then holds the changed members' activation fences so no message can start one of them midway. It stops those members (idle ones quietly, the confirmed working ones by the user stop), writes the tree once and gives each changed handle its new launch, then lets waiting messages through on the new launch. An unconfirmed working member stops the Save before anything is written. | Team, members, tree | `TeamLaunchSave` | plan; persistence; fences |
| DS-005 | Before sending a Team change, the web asks the Team draft who loses an own setting and who works, and asks him only if someone does. | Team draft | `existingTeamModelConfigDraft` | dialog |
| DS-008 | Editing the Team sets every member's draft to the Team's choice (except his own same-edit changes), and the members list shows it at once. | Team draft | `existingTeamModelConfigDraft` | — |
| DS-009 | A teammate's message to stopped b passes the gate; b's handle restores b on its saved launch. | member | handle | — |

## Spine Actors / Main-Line Nodes

- Web: the views; `useRunStopAction`; `existingRunConfigStore`; `delegatedLaunchDraftStore`; the clients.
- Node: the resolver; `StudioRunModelConfigService`; `TeamRunService`; `AgentTeamRunManager`; `RootTeamRun`; `TeamLaunchSave`; `FlatTeamExecutionManager`; the member handles.

## Ownership Map

```text
RootTeamRun (agent-team-execution/domain/root-team-run.ts; existing, modified)
- Decides: Now: member commands in its gate (:352-370). After: also `stop` (no closed-Task fence, as interrupt; a member with no live execution = accepted, explicit branch); runs saveLaunches in its gate
- Holds or writes: the live tree via replaceTree (unchanged)
- Creates: TeamLaunchSave (constructor, as memberSwitch :195)
- Starts / Publishes to: nothing new
- Used by: DS-001 step 6, DS-003 step 9, DS-009
- Does not own: validation (planTeamLaunchSave), persistence (TeamRunPersistenceCoordinator), the handle's stop

TeamLaunchSave (agent-team-execution/services/team-launch-save.ts; planned)
- Decides: the live Save sequence, its serialization (the changed members' activation fences in address order) and its outcomes (MEMBERS_WORKING, MEMBER_STOP_FAILED)
- Holds or writes: no state; the tree only through commitExecutionTreeMutation + replaceTree
- Creates / Starts: none
- Publishes to: its result
- Used by: DS-003 step 9
- Does not own: validation, the pure tree change, the handle's stop and fence mechanics (it calls them on `TeamMemberControl`), the gate

planTeamLaunchSave (agent-team-execution/services/team-launch-save-plan.ts; renamed from team-run-delegated-launch-plan.ts)
- Decides: Now: resolve, validate, apply to a stopped tree (:20-63). After: resolve and validate; return normalized targets; callers apply them to the tree they commit
- Used by: DS-003, DS-004

AgentTeamRunManager (agent-team-execution/services/agent-team-run-manager.ts; modified)
- Decides: Now: live Team Save refused RUN_ACTIVE (:345). After: live → root.saveLaunches; stopped → store (as today)
- Holds or writes: stored trees (stopped path)
- Does not own: the live tree

TeamRunService (agent-team-execution/services/team-run-service.ts; modified)
- Decides: After: stopTeamRunMember routing: application's Team refused (as :314-315); not live → RUN_NOT_ACTIVE; else root.executeAgentCommand
- Does not own: the stop

Member handle (flat-team-agent-execution-handle.ts, configured-agent-execution-handle.ts; existing; modified only if V-1 is red)
- Decides: its user stop; its status
- Publishes to: AGENT_STATUS (offline after the user stop)

existingTeamModelConfigDraft (web services/runConfigEditing/existingTeamModelConfigDraft.ts; modified)
- Decides: Now: rule 1. After: every member follows a Team change unless edited directly in this edit (DS-008); teamChangeConfirmation (DS-005)
- Creates: the Team draft, from a Team tree (started Team, phone) or from a copy's launches (desktop copy)
- Used by: existingRunConfigStore, delegatedLaunchDraftStore
- Does not own: the dialog, saving

delegatedLaunchDraftStore (web stores/delegatedLaunchDraftStore.ts; modified)
- Decides: Now: one choice per target, separate Saves, Team row = default only. After: one Team draft per Team copy; one Save per copy after DS-005; agent copies unchanged; stop takes a member reference too
- Does not own: the Team-change rule, the confirmation decision

teamScopeEditable (web utils/runSettings/teamScopeEditable.ts; planned)
- Decides: which Team scope is editable now (DS-007)
- Used by: ExistingRunConfigEditor, delegatedLaunchRows, MobileRunSettings

useRunStopAction (web composables/runSettings/useRunStopAction.ts; modified)
- Decides: After: the stop and label for its subject, with `team_member` added
```

## Thin Entry Facades / Public Wrappers

| Facade | Owner Behind It | Why | Must Not Own |
| --- | --- | --- | --- |
| resolver `stopTeamRunMember`, `updateTeamRunSelections` | `TeamRunService`, `StudioRunModelConfigService` | GraphQL boundary | rules |
| `StudioRunModelConfigService.updateTeamRunSelections` | `AgentTeamRunManager` | application refusal (existing) | live/stopped routing |

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk On Main Line |
| --- | --- | --- | --- | --- | --- |
| `planTeamLaunchSave` | DS-003, DS-004 | `TeamLaunchSave`, manager | One validation | Same refusals | Drift |
| `commitExecutionTreeMutation` | DS-003 | `TeamLaunchSave` | Durable live write | Root owns the tree | — |
| `memberSelectionOf(node)` | DS-003, switch | both | node → `ConfiguredAgentSelection` | Same mapping twice | Drift |
| The confirmation (desktop `TeamChangeConfirmDialog.vue`, phone `MobileTeamChangeSheet.vue`) | DS-005 | Save callers | Show the store's `teamChange` state; emit confirm/cancel | His proposal; Product UI | — |
| `settingSummary(selection)` in `useRunSettingsPresentation` | DS-005, DS-008 | dialog, sheet, member preview | "<model> · <runtime>", then "Thinking: <level>" when thinking is on, then set options | One wording for a setting (Product UI decision 1) | Drift between the preview and the dialog |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places | Found | Decision | Why New |
| --- | --- | --- | --- | --- | --- |
| Stop one member | stop, release, interrupt, user stop, retire | server `src/` | `releaseRuntimeForUserStop` (`configured-agent-execution-handle.ts:226`); `applyMembership` (`flat-team-execution-manager.ts:162`); `interrupt` | Reuse via a member command | — |
| Change members while live | switch, replaceSelection, commitExecutionTreeMutation, applySelection | server `src/` | switch + committer; `applyTeamRunSelectionPatches`; `planStoppedTeamLaunchSave` | Reuse plan + pure change; Create `TeamLaunchSave` | Overlap pass 1 |
| Team change → members | linkedToParent, draftLaunch, inherit, follow, default only | web services/utils/stores; server mutator | `existingHierarchicalModelConfigDraft:47-64`, `existingTeamModelConfigDraft:45`, `delegatedLaunchRows:76-82`, mutator :97-100 | Extend the Team draft; remove the copy rule | — |
| Confirmation | confirm, modal, dialog, sheet | web `components/common`, `components/settings`, `components/mobile` | `ConfirmationModal.vue` (no Escape); `EmbeddingSwitchDialog.vue` (pattern); `MobileBottomSheet.vue` | Create `TeamChangeConfirmDialog.vue` on the embedding dialog's pattern; phone sheet on `MobileBottomSheet` | Its content is specific (two lists, a refused notice, busy state); `ConfirmationModal` lacks Escape and focus |
| Scope editability | canEdit, locked, editable, running | web run-settings, stores, utils | `ExistingRunSettings.vue:228-233`, `delegatedLaunchRows:139`, `MobileRunSettings` | Create `teamScopeEditable` | Three copies |
| Member stop client | terminateDelegatedRun, terminateTeamRun | web stores, services | `agentTeamRunStore.terminateTeamRun`, `delegatedLaunchSelectionClient.terminateDelegatedRun` | One `stopTeamRunMember`, used by both | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Risk | Action |
| --- | --- | --- | --- | --- | --- |
| member stop | `stop` command, `stopTeamRunMember` | Yes | Yes | Low | — |
| Save mutation | `updateTeamRunSelections` | Yes | Yes | "Stopped" would lie | Rename |
| plan | `planTeamLaunchSave` / `team-launch-save-plan.ts` | Yes | Yes | "delegated" was wrong | Rename |
| live Save | `TeamLaunchSave` | Yes | Yes | Low | — |
| manager method | `updateSelections` | Yes | Yes | — | Rename |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason / Owner | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Team change → members | `existingTeamModelConfigDraft.ts:45`; `delegatedLaunchRows.ts:76-82` + store; mutator :97-100 (source only) | One owner | One requirement needed both web rules changed → the Team draft | Copy Team rows read the Team draft; `draftLaunch`'s Team rule removed; the mutator's source rule stays (it records an unpatched member's source, not who follows) |
| 1 | Stop + commit + swap for a member | `TeamMemberRuntimeSwitch` (:30-60); `TeamLaunchSave` | Separate owners | Input: one member with `from` (R-12), a `cause`, a notice post (switch) versus validated patches for many members and the default, in one write, with named working stops (Save). Change touching one: "Model Routing posts no notice" (switch); "a Team change stops working members only after confirmation" (Save) | `memberSelectionOf` shared (pass 2) |
| 1 | Patch validation | `planStoppedTeamLaunchSave`; live validation | One owner | Same inputs and refusals | `planTeamLaunchSave` |
| 1 | Scope editability | three views | One owner | Same rule and inputs | `teamScopeEditable` |
| 1 | Team editability | `runModelConfigEditability` | One owner per kind | Teams now differ (A-43) | `teamRunModelConfigEditability` |
| 1 | "Working" | web preview; node | One owner (node) | The web previews the node's published status; the node decides and returns the list | — |
| 2 | node → selection mapping | `team-member-runtime-switch.ts:55-56`; `TeamLaunchSave` | One owner | Same mapping | `memberSelectionOf` beside `ConfiguredAgentSelection` (`configured-agent-execution.ts:24`) |
| 2 | Member stop client | `agentTeamRunStore`; `delegatedLaunchSelectionClient` | One owner | One mutation | One client function |
| 3 | — | — | — | Nothing new | — |

## Ownership Boundaries

- `RootTeamRun` is the only entry to a live Team's members and tree. Services never touch a handle or the persistence.
- `TeamLaunchSave` is internal to `RootTeamRun`.
- On the web, only `existingTeamModelConfigDraft` decides following and the confirmation lists. The stores call it; the views read the stores.

## Boundary Encapsulation Map

| Boundary | Internal | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `RootTeamRun` (`executeAgentCommand`, `saveLaunches`) | `TeamLaunchSave`, handles, persistence | `TeamRunService`, manager | A service calling `directAgentControl` or a handle | Add a `RootTeamRun` method |
| `existingTeamModelConfigDraft` | the hierarchical draft | stores | A store or row computing following itself | Extend the module |

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `agent-team-execution/domain/root-team-run.ts` | `agent-team-execution/services/team-launch-save.ts` | DS-003 | Allowed (as the switch) |
| `team-launch-save.ts` | `team-launch-save-plan.ts`, `team-run-selection-mutator.ts`, `team-run-persistence-coordinator.ts` (type), `backends/team-run-backend.ts` (`TeamMemberControl` type), `agent-collaboration/execution/domain/configured-agent-execution.ts` | DS-003 | Allowed |
| `team-member-runtime-switch.ts` | `configured-agent-execution.ts` | switch | Allowed |
| `agent-team-run-manager.ts` | `root-team-run.ts` | DS-003 | Allowed |
| `team-run-service.ts` | `root-team-run.ts` | DS-001 | Allowed |
| `team-launch-save.ts` | `agent-team-run-manager.ts`, `team-run-service.ts` | — | Forbidden (back edge) |
| web `stores/delegatedLaunchDraftStore.ts` | `services/runConfigEditing/existingTeamModelConfigDraft.ts` | DS-005, DS-008 | Allowed (new) |
| web `utils/runSettings/delegatedLaunchRows.ts` | `utils/runSettings/teamScopeEditable.ts` | DS-007 | Allowed |
| web `components/**` | `existingTeamModelConfigDraft.ts` | — | Forbidden: views read the lists from their store |

Member control (AR-002): `team-run-backend.ts` gains `TeamMemberControl = TeamMemberSwitchControl & Pick<RetainedAgentExecutionControl, "isStopped" | "withActivationFence" | "releaseRuntimeForUserStop">`. `TeamRunBackend.directAgentControl`, `FlatTeamExecutionManager.directAgentControl` (`:148`), `FlatTeamRunBackend` and `TeamRun.directAgentControl` return it; `FlatTeamAgentExecutionHandle` already implements every member (A-48). `TeamMemberRuntimeSwitch` keeps taking `TeamMemberSwitchControl` (a structural subset), unchanged. `RootTeamRun`'s `memberControl` collaborator (`root-team-run.ts:197`) returns `TeamMemberControl`.

Contracts shared by pattern: None. Collaborators are passed in: `TeamLaunchSave` gets `getTree`, `validator`, `persistence`, `replaceTree`, `assertAdmitting`, `enterLifecycleFailStop` and `memberControl` from `RootTeamRun`'s constructor, as `treeCommits` and the switch get them (`root-team-run.ts:192-197`). No process-wide lookup is added.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `stopTeamRunMember(teamRunId, memberRunId)` | one member of one Team run | member stop | compound | — |
| `updateTeamRunSelections({teamRunId, selectionPatches, stopWorkingMemberAddresses})` | one Team run's launches | Save, live or stopped | Team + addresses | Replaces the stopped-only mutation |
| `RootTeamRun.saveLaunches(patches, stopWorkingMemberAddresses)` | live Team | live Save | addresses | — |
| `{kind:"stop"}` | one member | stop | member run ID | — |
| `teamChangeConfirmation(draft, isWorking)` | a Team draft | `{setting, overridden, working, kept}` or null | draft + predicate | — |
| `teamScopeEditable(input)` | one Team scope | lock | Team facts + member status | — |

## Interface Boundary Check

| Interface | Singular? | Explicit Identity? | Risk | Action |
| --- | --- | --- | --- | --- |
| `stopTeamRunMember` | Yes | Yes | Low | — |
| `updateTeamRunSelections` | Yes | Yes | Low | — |
| `saveLaunches` | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spines | Decision |
| --- | --- | --- | --- |
| server `agent-team-execution` | member command, live Save, plan, routing | DS-001, 003, 004 | Extend |
| server `run-history` | Team editability, Save service | DS-003 | Extend |
| web `services/runConfigEditing` | the Team rule, the confirmation lists, clients | DS-005, 008 | Extend |
| web `utils/runSettings`, `stores`, views | locks, copies, views, dialog | DS-001, 006, 007 | Extend (views per the approved Product UI) |

## Draft File Responsibility Mapping

As the final mapping; the only change in the second pass was the extraction of `memberSelectionOf`.

## Reusable Owned Structures Check

| Structure | Shared File | Owner | Why | Redundant Removed? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| node → `ConfiguredAgentSelection` | `configured-agent-execution.ts` | execution domain | switch + Save | Yes | Yes | A general tree mapper |

## Shared Structure Tightness Check

| Structure | One Meaning? | Redundant Removed? | Risk | Action |
| --- | --- | --- | --- | --- |
| `workingMemberAddresses` | Yes (only with `MEMBERS_WORKING`) | Yes | Low | — |

## Final File Responsibility Mapping

See the Target mapping (one table).

## Applied Patterns

- A gate-run command, as for the switch.
- A commit through `commitExecutionTreeMutation` inside `TeamLaunchSave`.

## Target Subsystem / Folder / File Mapping

| Path | Kind | Change | Owner | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/api/graphql/types/agent-team-run.ts` | File | Modify | resolver | `stopTeamRunMember`; `updateTeamRunSelections` with the new fields | rules | `updateStoppedTeamRunSelections` |
| `…/src/run-history/services/studio-run-model-config-service.ts` | File | Modify | Save service | `updateTeamRunSelections` | live routing | `updateStoppedTeamRunSelections` |
| `…/src/run-history/domain/run-model-config.ts` | File | Modify | outcomes, editability | `MEMBERS_WORKING`, `MEMBER_STOP_FAILED`; `teamRunModelConfigEditability` | — | — |
| `…/src/run-history/services/team-run-history-service.ts` | File | Modify | resume config | `teamRunModelConfigEditability({ available, archived })` in place of `runModelConfigEditability({ isActive, … })` (`:124-128`). No application input here: the live-application lock stays in `StudioRunModelConfigService.getTeamRunResumeConfig` (A-54 corrected) | application ownership | — |
| `…/src/agent-team-execution/services/team-model-config-update-result.ts` | File | Modify | result | Team editability; `workingMemberAddresses` | — | — |
| `…/src/agent-team-execution/services/team-run-service.ts` | File | Modify | service | `stopTeamRunMember`; `updateSelections` | handles | `updateStoppedSelections` |
| `…/src/agent-team-execution/services/agent-team-run-manager.ts` | File | Modify | manager | live → `root.saveLaunches`; stopped → store | live writes | `updateStoppedSelections`; its live `RUN_ACTIVE` branch |
| `…/src/agent-team-execution/services/team-run-delegated-launch-plan.ts` | File | Rename/Move | plan | → `team-launch-save-plan.ts`, returns targets | writes | `planStoppedTeamLaunchSave` |
| `…/src/agent-team-execution/services/team-launch-save.ts` | File | Add | `TeamLaunchSave` | live Save sequence under the members' fences (`withFences` in address order) | gate, validation | — |
| `…/src/agent-team-execution/backends/team-run-backend.ts` | File | Modify | backend contract | `TeamMemberControl`; `directAgentControl` returns it | — | — |
| `…/src/agent-team-execution/local/flat-team-run-backend.ts`, `…/domain/team-run.ts` | Files | Modify (types) | backend, Team run | `directAgentControl` return type | — | — |
| `…/src/agent-team-execution/services/team-run-selection-mutator.ts` | File | Modify (comment) | pure change | CR-461-089 comment updated | — | — |
| `…/src/agent-team-execution/services/team-member-runtime-switch.ts` | File | Modify | switch | `memberSelectionOf` | — | inline mapping |
| `…/src/agent-team-execution/services/team-member-runtime-switch-committer.ts` | File | Keep | — | — | — | — |
| `…/src/agent-team-execution/domain/root-team-run.ts` | File | Modify | root | `saveLaunches`; `stop` branch | — | — |
| `…/src/agent-team-execution/domain/team-member-execution-command.ts` | File | Modify | contract | `{kind:"stop"}` | — | — |
| `…/src/agent-team-execution/local/flat-team-execution-manager.ts` | File | Modify | manager | `case "stop"`; `directAgentControl` returns `TeamMemberControl` | — | — |
| `…/src/agent-team-execution/local/flat-team-agent-execution-handle.ts` | File | Keep | — | — | — | — |
| `…/src/agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | File | Modify only if V-1 is red | handle | `offline` after the user stop | — | — |
| `…/src/agent-collaboration/execution/domain/configured-agent-execution.ts` | File | Modify | contract | `memberSelectionOf` | — | — |
| `…/src/agent-collaboration/execution/run-status-service.ts` | File | Keep | REQ-005 | — | — | — |
| `autobyteus-server-ts/docs/modules/agent_team_execution.md` | File | Modify | docs | member stop; live Save under the members' fences; "working" means not quiet (an idle member with background work counts) | — | — |
| `autobyteus-server-ts/docs/modules/run_history.md` (:72, :192, :264), `agent_communication.md` (:670) | Files | Modify | docs | the renamed `updateTeamRunSelections` | — | the old name |
| `autobyteus-web/graphql/mutations/agentTeamRunMutations.ts`, `generated/graphql.ts`, `demo/graphql/operations.ts`, `demo/graphql/runControl.ts` | Files | Modify | operations | rename; `stopTeamRunMember` | — | old operation |
| `…/services/runConfigEditing/existingRunModelConfigMutationClient.ts` | File | Modify | client | `updateTeamRunSelections(…, stopWorkingMemberAddresses)` | — | — |
| `…/services/runConfigEditing/existingTeamModelConfigDraft.ts` | File | Modify | Team draft | every member follows; build from a tree or launches; `teamChangeConfirmation` | dialog | the link computation for Teams |
| `…/services/runConfigEditing/existingHierarchicalModelConfigDraft.ts` | File | Keep | Org rule | — | — | — |
| `…/services/runConfigEditing/delegatedLaunchSelectionClient.ts` | File | Modify | copy client | one Team Save per copy (no member stop here: that is `agentTeamRunStore.stopTeamRunMember`) | — | per-row Team Save |
| `…/stores/existingRunConfigStore.ts` | File | Modify | store | live Team editable; Save → DS-005; `teamChange` state with `confirmTeamChange` / `cancelTeamChange`; `MEMBERS_WORKING` → `refusedNames`; `resetMember`; the phone uses it for copies too | following rule; confirmation lists | — |
| `…/stores/delegatedLaunchDraftStore.ts` | File | Modify | copy store | Team draft per copy; one Save per copy taking `{index,total}` and returning `saved/cancelled/refused`; DS-005 with the same `teamChange` state and actions (one copy at a time); `resetMember`; `stop(root, reference)`, where a reference with a member stops that member and one without stops the copy. Callers: `ExistingRunConfigEditor`, `delegatedLaunchRows`, and `components/workspace/history/DelegatedStopButton.vue:31` (copy reference, unchanged behaviour, A-55). No "running" refusal for Team copies | following rule; confirmation lists | per-target Team choices |
| `…/stores/agentTeamRunStore.ts` | File | Modify | store | **the one** `stopTeamRunMember(teamRunId, memberRunId)` client function (GraphQL op in `agentTeamRunMutations.ts`). Its callers: `useRunStopAction` (`team_member`) and `delegatedLaunchDraftStore.stop` (copy member) | — | — |
| `…/utils/runSettings/delegatedLaunchRows.ts` | File | Modify | rows | member: own liveness, stop ref, `teamScopeEditable`, values from the Team draft; drop the copy's "Team default" line and source labels (DC-12) | following rule | `draftLaunch` Team rule |
| `…/utils/runSettings/runMemberTree.ts` | File | Modify | node type | `stop` with `{teamRunId, memberRunId}` | — | — |
| `…/utils/runSettings/teamScopeEditable.ts` | File | Add | editability | DS-007 | — | three inline locks |
| `…/composables/runSettings/useRunStopAction.ts` | File | Modify | stop action | `team_member`; labels | — | — |
| `…/components/run-settings/ExistingRunSettings.vue` | File | Modify | desktop Settings view | the stop by view (`headerStop` from `useRunStopAction`: `team_member` in "This agent", `team` in the Team view); the note from `teamScopeEditable.lock`, the failed stop and the refused save; the applies-to-all note under the Team card; members with dots and preview; opens `TeamChangeConfirmDialog` from the store's `teamChange`; forwards Reset (UIS-001, UIS-002); while Save is off for `member_started` the Save bar shows only "Unsaved changes" (a new `runSettings.save.unsaved` text; the full text returns when Save is on again) (DC-13, VIS-006) | following, confirmation lists, locks | the Team terminate in "This agent" |
| `autobyteus-web/components/workspace/config/ExistingRunConfigEditor.vue` | File | Modify | container; the one-Save orchestrator (SR-064) | wires the stores' `teamChange`, `confirmTeamChange`, `cancelTeamChange`, `resetMember` and member statuses to the view; the several-Teams sequence (DS-005 step 7) | following rule, confirmation lists | — |
| `…/components/run-settings/RunSubjectHeader.vue` | File | Modify | header | status `stopping` ("Stopping…", pulsing grey dot); name row `min-height 1.75rem` (DC-02); a member's badge by its working state: blue "Running" while it works, green "Idle" while it waits (the members' dot colours); the Team badge stays the emerald "Running" (DC-11, VIS-001, VIS-021) | — | — |
| `…/components/run-settings/RunMembersSection.vue`, `RunMemberRow.vue` | Files | Modify | members list | a status dot per member (screen-reader text); the preview head in blue-700 when the member's draft differs from its saved setting; "Stopping…" while its stop runs (DC-04); current and preview lines use `settingSummary` (so a thinking- or option-only Team change still changes the preview) and wrap on narrow widths; desktop lines add the grey `· <approval>`; no source label for a following member, "Customized · …" for an own setting (DC-10, DC-12) | following | — |
| `…/components/run-settings/RunSubjectCard.vue` | File | Modify | member card | emits `reset` (DC-09, REQ-016); no "Team default" label: only an own setting reads "Customized", for a started Team and a copy alike (DC-12, VIS-014, VIS-015) | — | — |
| `…/components/run-settings/RunSettingsCard.vue` | File | **Keep (delivered by autobyteus-863)** | settings card | DC-08 / REQ-015 is already on personal (04ad2a2354, merge 13a824c19e: `drill-in` always, its `RunSettingsCard.modelMenu.spec.ts` and the docs line). This ticket takes it with its integration onto personal and does not repeat the edit; AC-023 is rechecked after integration | — | — |
| `…/components/run-settings/TeamChangeConfirmDialog.vue` | File | Add | desktop confirmation | UIS-003: title, lead / leadExcept, refused notice, two lists, [Cancel] [Save], busy; the embedding dialog's focus and Escape | deciding the lists | — |
| `…/components/mobile/views/MobileRunSettings.vue` | File | Modify | phone Settings | member lines use `settingSummary` and wrap (DC-10, VIS-105, VIS-106); "This agent \| Team settings" switch; Team subject row with "Stop <Team>"; member subject with "Stop <member>"; the lock / failed / started notes; the applies-to-all note and members list; opens the sheet; Save returns after a Save without confirmation (UIS-004) | rules | "Stop run" on a member |
| `…/components/mobile/views/MobileTeamChangeSheet.vue` | File | Add | phone confirmation | UIS-005 on `MobileBottomSheet`: lead, refused notice, lists, footer [Cancel] [Save] | deciding the lists | — |
| `…/components/run-settings/useRunSettingsPresentation.ts` | File | Modify | presentation | `settingSummary(selection)`: `<model> · <runtime>`, then `Thinking: <level>` when thinking is on, then the set options (DC-10); used by member lines, preview, lead and the confirmation lists | — | — |
| `…/services/runConfigEditing/existingTeamModelConfigDraft.ts` (also above) | File | Modify | Team draft | `resetMemberToTeam(draft, address, field)`: the member takes the Team's current draft value and follows again (REQ-016) | — | — |
| localization `en`/`zh-CN` (`runSettings`, `mobile.settings`) | Files | Modify | texts | every text of the spec's "Content, Labels" table | — | `mobile.settings.stopRun` on members |
| `autobyteus-web/docs/settings.md` | File | Modify | docs | AC-021; the several-Teams Save | — | :1101-1116, :1176-1183, :1234, :1369 |
| `autobyteus-web/tests/e2e/settings/settings-saved-model-refresh-cases.mjs` | File | Modify | probe | SSR-002 rewritten (autobyteus-832) | — | old assertion |
| member-stop/live-Save probe cases; `tests/e2e/phone/mobile-every-run-settings-cases.mjs` | Files | Add / Modify | probes | AC-008…AC-022 | — | MSP-67/70 Team-stop assertions |

## Folder Boundary Check

| Path | Depth | Clear? | Risk | Note |
| --- | --- | --- | --- | --- |
| `agent-team-execution/services/team-launch-save.ts` | domain control | Yes | Low | beside the switch |
| `utils/runSettings/teamScopeEditable.ts` | off-spine | Yes | Low | beside the rows |

## Derived Layering

N/A.

## Legacy Removal Policy (Mandatory)

- Obsolete:
  - the stopped-only Save names;
  - the live `RUN_ACTIVE` refusal for Teams (application-owned stays);
  - the copy rule "Team row = default only";
  - the Teams' "linked at draft start";
  - per-row Team saves for copies;
  - the Team stop in a member's "This agent" header;
  - the old SSR-002 assertion.
- Compatibility wrappers kept: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `updateStoppedTeamRunSelections` (GraphQL, service, client) | Live Teams save too | `updateTeamRunSelections` | Clean cut (rule 9) |
| `planStoppedTeamLaunchSave` / `team-run-delegated-launch-plan.ts` | Serves live too | `planTeamLaunchSave` / `team-launch-save-plan.ts` | — |
| Manager's live `RUN_ACTIVE` branch (:345-347) | Live Saves go to the root | `RootTeamRun.saveLaunches` | Application refusal stays |
| `fixedAndConfigEqual` link in `existingTeamModelConfigDraft.ts:23-47` | Every member follows | `linkedToParentAtDraftStart: true` | Org draft keeps its rule |
| `draftLaunch`'s Team rule; per-target Team choices | One rule | Team draft per copy | — |
| `delegatedLaunchDraftStore.save`'s "running" refusal for Team copies | Live copies save | node `MEMBERS_WORKING` | Kept for agent copies |
| `headerStop`'s Team terminate in "This agent" (`ExistingRunSettings.vue:258-266`) | REQ-002, REQ-007 | member stop; Team stop in the Team view | — |
| `mobile.settings.stopRun` on a Team member | Replaced | the member stop's words | Agent runs keep "Stop run" |
| SSR-002's old assertion | Rule reversed | rewritten SSR-002 | Closes 832 |
| inline mapping in `team-member-runtime-switch.ts:55-56` | Shared | `memberSelectionOf` | — |
| `AgentTeamRunManager.checkStoppedSelections` (`agent-team-run-manager.ts:290-296`) and its tests | No caller (`git grep -n checkStoppedSelections`, 2026-12-15: only the definition, A-52); wraps the renamed stopped plan | Nothing | Removed with its tests |

Dead code: none beyond these rows. Every removed export is checked by the type checks and `git grep` in implementation.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why | Decision | Replacement |
| --- | --- | --- | --- |
| Keep the old mutation beside the new | Old clients | Rejected | One release (rule 9) |
| Keep the copy rule for older copies | Old trees | N/A | Stored trees unchanged; the rule is Save-time |

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Live Save | `RootTeamRun.saveLaunches` runs `TeamLaunchSave`; it holds the changed members' activation fences (address order) around stops, re-check, commit and swap | The web calls `stopTeamRunMember` per working member, then Saves; or relying on the gate (it does not serialize) | One owner; the fences close the window in which a teammate's message would restart a member on its old launch (A-48) |
| Following | the Team draft sets every member unless directly edited; rows read it | rows computing member values from the Team row | One rule (Case 11) |
| Confirmation | `teamChangeConfirmation` → `null` → save at once | a dialog on every Team Save | DEC-008, DEC-010 |
| "Already stopped" | an explicit accepted branch | relying on `releaseRuntime` finding nothing | Case 6 |

## Change / Refactor Sequence

1. **V-1 red test:** a member `stop` on a live 3-member Team (fake runtime) publishes b's `offline`; a and c are unchanged; the Team is active. If red, add the publication in `releaseRuntimeForUserStop`.
2. **The member stop on the node:**
   - the command;
   - the manager case;
   - the root branch;
   - `TeamRunService.stopTeamRunMember`;
   - the resolver.
   - Units: AC-008; the application refusal; AC-015 (restore on a teammate's message).
3. **The plan rename:** it returns targets. The stopped-Save tests stay green.
4. **`TeamLaunchSave` and `saveLaunches`:** manager routing; Team editability; outcomes; the GraphQL rename and fields. Units:
   - AC-011;
   - `MEMBERS_WORKING` with nothing changed (QR-002);
   - a named working member user-stopped (AC-018);
   - `MEMBER_STOP_FAILED` writes nothing;
   - the Team resume config (through `StudioRunModelConfigService`): a live ordinary Team is editable; a stopped application Team is editable; a live application Team is `RUN_ACTIVE` (AR-007);
   - a commit failure after the live commit started fails-stops;
   - **the race of AR-001 (MP-001):** a delivery to a changed stopped member during the Save waits on the fence and then activates on the new launch; `replaceSelection` never throws; tree and handle agree;
   - two concurrent Saves over overlapping members do not deadlock (address order);
   - a member restarted before the fence and found working → `MEMBERS_WORKING`, nothing written.
5. **`memberSelectionOf`;** the switch's tests stay green.
6. **The web Team draft:** every member follows; built from launches; `teamChangeConfirmation`. Units: AC-016, AC-017, AC-022 logic.
7. **The stores:** `existingRunConfigStore`, `delegatedLaunchDraftStore`, `teamScopeEditable`, `useRunStopAction` `team_member`. Units:
   - `canSave` off only for a member-only Save with `member_started` (AR-003);
   - a Team-level Save with a started directly edited member lists it under "Working now";
   - the several-Teams sequence: order, title "(k of n)", Cancel stops the rest, `MEMBERS_WORKING` reopens only that Team (AR-004, AC-026);
   - after a member stop, `reloadCanonical()` keeps the unsaved edits of other scopes.
8. **The views per the approved Product UI** (`ui-ux-spec.md`; check each against its VIS reference): header and stop (DC-01, DC-02), notes (DC-03, DC-06), Team view with note, dots and preview (DC-04), desktop dialog and phone sheet (DC-05), phone switch (DC-07), member Reset (DC-09), texts in en and zh-CN. DC-08 is not rebuilt: it comes from autobyteus-863 at integration (04ad2a2354), and AC-023 is rechecked on the integrated branch (863's spec plus the Team view while running). Web unit tests: AC-012, 013, 014, 020, 022, 024, 025; rules (a)–(c) and the keyboard rule (e).
9. **Probes on the isolated instance** (TESTING.md; one heavy job at a time):
   - SSR-002 rewritten (AC-017; report for autobyteus-832);
   - AC-008, 009, 011, 018, 019;
   - phone AC-010, 020;
   - DEC-005 shown to the founder (AC-015).
10. **Docs** (AC-021); `git grep` for the removed names.

## Key Tradeoffs

- **The live Save stops the changed idle members quietly.** Their next message restores them on the new launch. `replaceSelection` requires a stopped member (A-34), so a running member cannot be swapped in place.
- **After `MEMBER_STOP_FAILED`, members already stopped stay stopped.** They resume on their next message (UC-011). Undoing the stops would need a restart path the product lacks.
- **The node accepts a member Save for an idle member** (it stops it quietly), while the UI offers member edits only for stopped members (DEC-009). This avoids a refusal when a teammate's message restarted b and b went idle again.

## Risks

- V-1: the `offline` event may need the one-line publication.
- The copy store refactor may touch row keys. The rows keep their tree keys (CR-461-095).
- A Team copy whose members are all stopped idles out (A-28), and its Team stop then disappears. This is correct.
- A UI detail found unbuildable in implementation returns here and to the Product Team; it is not changed in the view alone.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-002 (started Team) | Pass | — |
| UC-002: already stopped / application Team / Team not live | Fixed | "not live" would have reached `executeAgentCommand` (asserts active): explicit `RUN_NOT_ACTIVE` in `TeamRunService` |
| UC-003 (desktop copy) | Fixed | Copy member rows had `stop: null` and the copy's `running`: now the member stop ref and its own liveness |
| UC-004 and its refusals | Fixed | In a member view `MEMBERS_WORKING` must not open the Team confirmation: DS-005 step 5 |
| UC-005 | Pass | — |
| UC-006 (all members stopped) | Pass | The Team stop follows the Team's live state, not the members' (A-30 fixed) |
| UC-007 (with and without own settings) | Pass | — |
| UC-007/008 preview (REQ-014) | Pass | The members list reads the Team draft |
| UC-008: named, unnamed, stop failure, commit failure | Fixed | `workingMemberAddresses` lists all working changed members |
| UC-009: Cancel / Escape | Pass | Focus on Cancel, Tab trap, Escape keeps the edit and returns focus to Save (embedding dialog pattern; phone sheet the same) |
| UC-009: refused (rule (c)) | Fixed | The confirmation needed the names it had not listed: the store keeps `refusedNames` beside the node's list |
| UC-009: the "except" lead (rule (b)) | Fixed | `teamChangeConfirmation` had no list for members kept by the same edit: `kept` added |
| UC-004: started again after an edit (AC-025) | Fixed | The lock had no reason: `teamScopeEditable` returns `lock` (`member_running` / `member_started`) |
| UC-007: the preview's and dialog's setting text | Pass | One `settingSummary` |
| REQ-015, REQ-016 (DC-08, DC-09) | Pass | `RunSettingsCard` drill-in; `RunSubjectCard` forwards `reset` → store `resetMember` → `resetMemberToTeam` |
| UC-010, UC-011 | Pass | UC-011 is existing code (A-40) |
| UC-012 (phone) | Fixed | The phone loads copies through `existingRunConfigStore` (A-44): no copy store on the phone |
| UC-001, 013, 014 (passing through) | Pass | — |
| Overlap check | Pass | 3 passes |
| Dependencies used by spine steps | Pass | — |
| Inventory covers the area | Pass | View rows mapped to UIS-001…UIS-005 |
| SR-005: UC-004/008/010 with a teammate's message during the live Save (MP-001) | Fixed | The gate does not serialize (A-39 corrected): the changed members' activation fences now hold their activation around stops, re-check, commit and swap; the message waits and starts the member on the new launch |
| SR-005: two Saves at once; Save with the switch; Save with root shutdown | Pass | Fences in address order; the switch and deliveries take no fence; the root lock's work never waits on a fence (A-50); shutdown drains the gate as before |
| SR-005: the named user stop from inside the Save | Fixed | `TeamMemberControl` gives the Save `releaseRuntimeForUserStop`, `isStopped` and the fence (AR-002) |
| SR-005: a live Team change with working members (AR-003) | Fixed | `member_started` only for a directly edited member; a started directly edited member in a Team-level Save goes under "Working now" |
| SR-005: a delegator Save over two Team copies (AR-004) | Fixed | One Team at a time in row order, "(k of n)" title, Cancel stops the rest, refusal reopens only that Team |
| SR-005/SR-006: an application's Team in the resume config (AR-007) | Fixed | SR-005's `ownerOfRun` input would have locked a **stopped** application Team (an owner exists live or not; MP-002). SR-006: no application input in the history service; the existing wrapper locks only a live application Team (`hasLiveRunOwnership`). Unit: a stopped application Team is editable, a live one is `RUN_ACTIVE` |

## Guidance For Implementation

- Reproduction: `evidence/repro/team-member-stop-repro.mjs` (R3, today's Team-wide stop). Add a member-stop step after the fix; run under `env -i` on the isolated instance.
- Start with V-1.
- At integration onto personal: take 863's DC-08 as it is (expect a text merge in web `docs/settings.md`), then recheck AC-023.
- In the probes, watch that a message to a named working member waits while that member's user stop runs inside the Save (intended), and then runs on the new launch.
- Every member stop and live Save is admitted by the root's gate (for shutdown draining); never call a handle from a service.
- The gate does not serialize. The live Save serializes each changed member with its activation fence, in address order, taken before the root lock.
- Isolated instance and test data only; one heavy job at a time.
