# Design Spec — autobyteus-729

## Solution And Approval Basis

- Current solution revision ID: `SR-017` (ARCH-REV-004's AR-009 and AR-010: one live-status read and one status rule on the server). Before it `SR-016`: the three agent tools as settled with the founder on 2026-12-21; the rest is SR-014's: his rule "stop it to change it", SR-010…SR-013.
- Approved requirements baseline: `requirements-doc.md` at SR-013 (UC-001…UC-014, REQ-001…REQ-016, AC-001…AC-026, DEC-001…DEC-010, DEC-017…DEC-019), approved as its Document Status records.
- The agent tools, `agent-tools-proposal.md` (UC-015…UC-018, REQ-017…REQ-022, AC-027…AC-038, DEC-011…DEC-016). The founder approved their names, inputs and `stop_if_running` on 2026-12-21. Every part that exists only for them is marked **[tools]**.
- Behavior-defining supplements: **the Product Team's approved UI/UX specification**, `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md`, with its `visual-references/` (VIS-001…026 desktop, VIS-101…107 and 109…114 phone), at design repository `personal` cdced301, approved by the founder 2026-12-21 (DC-01…DC-20). It is normative for every view-level detail below: placement, words (English and Simplified Chinese), the dialog, the sheet, the phone switch, states, focus. Its left side is not (SR-008).
- User approval of the design: the founder talked it through on 2026-12-21 (SR-015, SR-016) and then said to send it for review: "if you finished your own work, then send for review". DEC-005 is shown to him before delivery.
- Design status: `Complete`, back to architecture review after ARCH-REV-004 (Fail, AR-009, AR-010), handoff `handoff-architecture-review-sr017.md`. ARCH-REV-003 passed the design at SR-007; the parts changed since are listed in "Changed since the reviewed design" below and need a new review.
- Canonical investigation notes: `investigation-notes.md` (A-01…A-71; SR-014 added A-57…A-66, SR-015 A-67…A-69, SR-016 A-70, SR-017 A-71).
- The SR-002 design (REQ-005, the probe case SGD-09) is built and unchanged. Its text is this file at commit 1066372212. Here it appears as passing-through UC-001 and UC-014.
- Authorities read (2026-12-21): `references/design-principles.md` (whole); the project's `DESIGN.md` (whole); `references/design-examples.md`: Examples 10, 11, 12 and Cases 1–12; `GLOSSARY.md` "Delegation launches".
- Project design-principle conflicts: None.

### Changed since the reviewed design (SR-007)

| Part | Then | Now |
| --- | --- | --- |
| A Team-level change of a live Team from Settings | A live Save that stopped the working members after a confirmation | Refused (`RUN_ACTIVE`, nothing saved). The screen locks the Team while it is up |
| What a Save may stop | The web named working members; idle ones were stopped quietly | The caller says it once: `mayStop`. Settings always says `none`; the agent tool says `idle`, or `all` with `stop_if_running` **[tools]** |
| Save contract to the web | Two new fields and two new outcomes | None: the rename only |
| The confirmation | Two lists (own setting lost; will be stopped) and a refused notice | One list: who loses its own setting. Buttons Cancel and Save |
| Team badge | "Running" while live | The members' words: blue "Running" while one works, green "Idle" while the Team is up (DC-17) |
| Agent tools | — | `get_agent_status`, `get_agent_runtime_model`, `update_agent_runtime_model`, for an individual agent and for a team **[tools]** |

## Current-State Read

**Why the Settings stop stops the whole Team** (A-36). Two things together:
- There is no stop for one member. `useRunStopAction` calls the Team's terminate; a Team copy's member calls the copy's terminate (A-12, A-46).
- A live Team cannot be saved (`RUN_ACTIVE`, A-20, A-37).

**What the node already has for one member** of a live Team (A-33, A-39, A-48):
- the tested user stop `releaseRuntimeForUserStop()`: input left open; the next message restores the member on its saved, possibly replaced, selection (A-34, A-40). It has no production caller;
- `TeamMemberRuntimeSwitch`, which stops one member quietly, commits only its launch into the live tree, and swaps the handle's selection (A-18, A-38).

**Already built on this branch.** Steps 1–3 (the member stop, the plan rename) are committed (5d46c4005f, 65af8eb7f3); they are not code-reviewed yet. Step 4 (`team-launch-save.ts` and its wiring, 13 server files) is uncommitted work of the implementation engineer, written to the SR-007 text; this revision says below what of it stays and what changes.

Messages to members and member commands are admitted by the root's `materializationGate`, but **the gate does not serialize** (A-39 corrected at SR-005): it only counts operations so a shutdown can drain them. What holds a member's activation is the member's own **activation fence** (`withActivationFence`, A-48). While a fence is held, a message to that stopped member waits, then activates on the member's then-current launch. The removed copy Save used exactly this (A-49).

**What a Team change does to the members.** Two web rules decide it today:
- A Team he started, on the desktop, and every Team on the phone: members that matched the Team at draft start follow it (A-25, A-44).
- A Team copy on the desktop: no member follows (A-26, A-45; 43.png).

The node applies the patches it receives (A-24, A-37).

**[tools] What an agent can do today.** It chooses runtime, model and settings only when a new Team starts (`delegate_task` with `runtime_model`). For a Team it already started it can send messages and give follow-up Tasks; the decision "is this one of your task agents" sits inside `TaskDelegation.toExistingRun` (A-60). The choice's parsing, member matching and check exist, with words fixed to "not started, delegate again" (A-61).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`.
  - Node: a member command; the Team Save (live and stopped) in one contract; Team editability; the stop-then-save of a whole Team and of an individual agent **[tools]**; about 14 server files, plus about 20 for the tools.
  - Web: one Team-change rule for started Teams and copies; the phone's Team view; the confirmation; per-member stops and locks; the approved Product UI (about 25 web files).
  - Probes: SSR-002 rewritten; new cases.
- Architectural risk: `High`.
  - A renamed node–web contract.
  - Concurrency: one member stopped and saved while the others run; a whole Team stopped and saved before anything restarts it **[tools]**.
  - Live writes of the persisted Team tree (as the member switch already does).
  - One rule replacing two on the web.
  - **[tools]** Agents get a new power over running work: ownership, "no work is cut off unless told", and "nothing is stopped for a choice that cannot be saved" must hold at the node.
- Escalation trigger:
  - the live Save cannot keep handles and tree in step under the members' activation fences;
  - or a member stop reaches runs the member delegated (461);
  - or **[tools]** the whole-Team stop inside the manager's root transition waits on something that needs the same transition (A-59 found none).

## Architecture Investigation Evidence

| Source | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| A-33, A-39 | `root-team-run.ts:317-388`; `root-team-run-materialization-gate.ts:9-24` | Member commands, deliveries and the switch are admitted by `materializationGate`, which only counts them for shutdown draining; it does not serialize | Member stop = a member command; the live Save is admitted by the gate | — |
| A-48, A-49, A-50 | `configured-agent-execution.ts:28-42`; `configured-agent-execution-support.ts:9-31`; `configured-agent-execution-handle.ts:216-233, 305-314`; git 5dd930d8be; `team-run-persistence-coordinator.ts:34-70` | The activation fence holds a member's activation; the stops and the swap do not take it; the root lock's work never waits on a fence | The live Save's serialization point: fences in address order, then the lock | — |
| A-34, A-40 | `configured-agent-execution-handle.ts:226-229`; its test `:522-538` (2 pass, 2026-12-15) | User stop releases with input open; `replaceSelection` allowed; the next activation restores on the new model | The member stop; DEC-005 (a) needs no new code | — |
| A-41 | `configured-agent-execution-handle.ts:132-141` | A member with no run reads `offline`; the release clears the overlay | V-1: the release did not publish `offline`; it does now (`evidence/implementation/r3/v1-red.log`, `v1-green.log`) | — |
| A-37 | `agent-team-run-manager.ts:298-354`; `team-run-delegated-launch-plan.ts:20-63` | Stopped Save: validate all, pure tree change, one write | The live Save reuses the validation and the pure change | — |
| A-38 | `team-member-runtime-switch-committer.ts:28-80` | Live tree changes go through `commitExecutionTreeMutation` + `replaceTree` | The live Save commits once the same way | — |
| A-42 | `team-run-service.ts:309-318` | Routed stops; an application's Team member is refused | The member stop refuses an application's Team | — |
| A-43 | `run-model-config.ts:38-56` | One editability rule: live = not editable | Teams get their own rule | — |
| A-44, A-45 | `existingTeamModelConfigDraft.ts:29-54`; `delegatedLaunchDraftStore.ts`; `delegatedLaunchRows.ts:76-82` | Two web Team-change rules | One rule in the Team draft | — |
| A-46 | `ExistingRunSettings.vue:225-266`; `MobileRunSettings.vue:16-29` | Both views' stop is the run's terminate | Stop by view | — (placement per Product UI: where it is today) |
| A-47 | `delegated-work-guard.ts`; `task-run-control.ts:42-56` | Second consumer of `runOwnStatus`, the one live-status read of a run by its identity (agent: its snapshot; Team: its members folded with `foldLiveTeamStatus`, waking nothing) | Accepted (DEC-004 (b)); test 094dce1aff. **[tools]** `runOwnActivity` beside it gives the same read with the background counts; `runOwnStatus` reads it | — |
| A-57 | `agent-team-run-manager.ts:193-196, 449-463, 481-494` | `restoreTeamRun` waits in the Team's root transition; `completeStoppingRoot` already terminates a root inside one | **[tools]** Stop a whole Team and write its stopped tree in one transition | — |
| A-58 | `agent-run-termination.ts:65-84`; `flat-team-execution-manager.ts:231-247`; `root-team-run.ts:445-451`; `configured-agent-execution-handle.ts:226-243` | Quiet = no turn or interrupt, no pending command or queued input, no running background task; the root has an all-or-nothing quiet stop. The user stop and the Team stop end a turn and leave the run restorable | **[tools]** `idle` uses the quiet stops, `all` the same stops as the person's buttons | — |
| A-59 | `cross-run-message-delivery.ts:161-204`; `root-team-run-materialization-gate.ts` | A message to another run restores that run outside the sender's gate, so nothing that the stopping Team has to drain waits on a root transition | **[tools]** No deadlock when the Team is stopped inside its transition | — |
| A-60 | `task-delegation.ts:27-29, 341-369, 380-401`; `task-assignment` check in `task-execution-resources.ts:222` | "Is this run one of yours": the run's last entry in the same tree, else its own file; the Task side checks the last assigner | **[tools]** One `DelegatedRunResolver` for `delegate_task` and the tools | — |
| A-61 | `runtime-choice.ts:16-21`; `runtime-choice-matching.ts`; `runtime-choice-check.ts`; `task-delegation-tool-input-parsers.ts:58-111` | Parse, match and check of a runtime choice exist; the error text belongs to a new delegation | **[tools]** Reuse; the caller words the refusal | — |
| A-62 | `runtime-selection-rule.ts:165-192`; `chosen-launch-records.ts:6-7` | The switch rule already takes a launch source; `delegator` with a chooser exists | **[tools]** Record who chose | — |
| A-67 | `standalone-agent-run-lifecycle-service.ts:126-172, 215-230`; `standalone-stopped-run-selection-updater.ts`; `agent-run-manager.ts:229, 274` | One lane per agent run serializes its activation and its stopped Save. Neither `terminateRunAgent` nor the quiet stop takes a lane, so either can run inside one | **[tools]** Stop an individual agent and save it in one lane turn | — |
| A-68 | `task-delegation.ts:341-369`; `tree.runOfAgent` | A member's run ID leads to its Team, and the Team to its delegation | **[tools]** A member's run ID is refused with the Team ID and member name to use | — |
| `ConfirmationModal.vue` | `components/common/ConfirmationModal.vue:1-60` | Modal with a slot; no Escape | Not used: the approved UI needs Escape, focus on Cancel and a focus trap | — |
| `EmbeddingSwitchDialog.vue` | `components/settings/embedding/EmbeddingSwitchDialog.vue:2-60` | The product's centred dialog: Teleport, `role=dialog`, Escape, Tab trap, focus on Cancel, focus back to the opener | The pattern of the desktop confirmation (the Product UI names it) | — |
| Product design DC-08 / DC-09 | `RunSettingsCard.vue:47-59` (`:drill-in="nested \|\| !!catalog"`); `RunSubjectCard.vue:63` (emits only `change`); `RunSettingsCard.vue:119-124` (emits `reset`) | The flyout opens beside the menu; the member card drops Reset | REQ-015, REQ-016 | — |

## Intended Change

- **One rule at the node: a Save changes only what is stopped.** A member's setting needs that member stopped; the Team's own choice needs the Team stopped. A Save that finds something running refuses, saves nothing and says what runs.
- **`mayStop` is the only exception, and the caller states it:**
  - `none`: stop nothing (Settings, always);
  - `idle`: stop what is idle, refuse when something runs (the agent tool) **[tools]**;
  - `all`: stop what runs too (the agent tool with `stop_if_running: true`) **[tools]**.
- **The member stop.** "This agent" → stop → only that member stops: one new member command in the root's gate.
- **A Save on a live Team,** for members only: one validated plan; the changed members' activation fences, in address order; **[tools]** their stops; a re-check; one tree write; the handles' selections; the fences released, so a message that arrived meanwhile starts its member on the new launch.
- **A Save that contains the Team's own choice:** a live Team is refused from Settings. For the tool **[tools]** the manager validates, stops the Team and writes the stopped tree in one root transition, so no message can restart the Team on its old choice in between.
- **One web rule:** a Team change reaches every member (the Team draft), for started Teams and copies, desktop and phone.
- **The confirmation,** only when a member would lose its own setting.
- **The Team view:** a note, a live preview of the members, the Team stop and the Team's badge.
- **The phone** gets the "This agent / Team" switch.
- **[tools] Three agent tools** for an agent or a team the caller delegated, one job each: read its status; read its runtime and model; change the runtime and model of an individual agent, named members, or the whole team. The change ends in the same Saves as the screen.

## Change Scope (Mandatory)

- In scope: UC-002…UC-012; **[tools]** UC-015…UC-018.
  - Node: member commands; the Team Save (live and stopped); Team editability; the GraphQL Team mutations.
  - **[tools]** Node: the three tools on every runtime; the shared "is this run yours" decision; the runtime choice's neutral words; the Save of an individual agent that stops it first.
  - Web: run Settings on desktop and phone; the Team draft; the copy draft and rows; the stop action; the confirmation; texts; docs.
  - Probes.
- Derived consumers:
  - The Team tree DTO's shape is unchanged; rows reload after a Save (`launchSaved`, SR-086 G-B1).
  - The Save's `outcome` is read by `existingRunConfigStore.saveTeam` and `delegatedLaunchDraftStore.save`: `RUN_ACTIVE` now also means "this member runs".
  - Team editability is read by `existingRunConfigStore` and the copy rows.
  - The demo GraphQL fixtures follow the rename.
  - `runOwnStatus`'s consumers are unchanged here (A-47); **[tools]** it now reads `runOwnActivity`, with the same answer.
- Deliberately left alone:
  - Orgs (DEC-006): the hierarchical draft keeps the Org rule.
  - Agent runs and delegated agent copies in Settings: stopped-only Save, with its GraphQL mutation unchanged.
  - Application Teams; runs on another node.
  - `TeamMemberRuntimeSwitch`'s behavior.
  - The composer Stop; AGY's process model; rule files.
  - The desktop left side (`AppLeftPanel.vue`, `LeftSidebarStrip.vue`, `layouts/default.vue`, `useAppLeftPanelSectionResize`), with its slider: no file of it changes here. The Product references show autobyteus-775's left side; it is not normative for this ticket (SR-008, founder 2026-12-21).
  - **[tools]** Runs on another node; runs the caller did not delegate itself (the user's, another agent's, an earlier chat's); a stop without a change (DEC-015).
- **[tools]** Outside this repository: the manager's definition in `autobyteus-agents` (`agents/project-task-manager`: `agent-config.json` tool names, the skill's text). A separate small change with its own merge (REQ-021).
- Follow-ups: FU-729-05 (Orgs); FU-729-01…03 and 05…14 unchanged; FU-729-04 is absorbed into REQ-007.

## Terminology

- **member stop**: stop of one member of a live Team from its "This agent" view. It is the node's member command `stop`. "Stop" and "Team member" are glossary words; no new glossary word.
- **Team stop**: the existing Team terminate, from the Team view.
- **live Team**: its run is up on the node, whatever its members do. The lock, the Team stop and `RUN_ACTIVE` follow this.
- **running / idle** (the badge, and the tools' `status`): a member runs while it works, starts, or has background tasks; it is idle while it waits. A Team runs while one of its members does. These are the words `list_running_agents` and the screen already use. **[tools]** On the server the tools' word comes from one rule, `delegatedRunStatusOf` (beside `runningAgentStateOf`), with the web's precedence (`teamActivityOf`): busy > background > error > idle > stopped. So a member with background work after a failed turn reads `running`, as its row reads busy on the screen.
- **quiet** **[tools]**: the node's own test before it stops something it must not cut off (`tryPrepareTerminationIfQuiescent`, A-58). `idle` stops use this test, not the shown status, so a message arriving in that moment counts as work.
- **live Save / stopped Save**: a Save of a Team whose run is live, or stopped. One contract (`updateTeamRunSelections`) serves both.
- **runtime choice**, **member name**, **chooser**: the glossary's words. A change by a tool is recorded with launch source `delegator` and the agent's name as chooser.
- **interrupted** **[tools]**: an agent that was running (the word above) when the tool stopped it. Its turn ended; it needs a message to go on.
- No new glossary word.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path (Evidence) | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Passing through | Composer Stop → `INTERRUPT_GENERATION` → `executeAgentCommand(interrupt)` | Same | — |
| UC-002 | Changed | "This agent" stop → `useRunStopAction` → `terminateAgentTeamRun` (A-46) | "Stop <member>" → `stopTeamRunMember` → root's `stop` command → user stop of that handle | DS-001, DS-002 |
| UC-003 | Changed | Copy member's stop → `delegatedLaunchDraftStore.stop({teamRunId})` → copy terminate | → `stopTeamRunMember(copyTeamRunId, memberRunId)` | DS-001, DS-002 |
| UC-004 | New | `RUN_ACTIVE` (A-20) | Save → `updateTeamRunSelections` → manager: live, members only → `RootTeamRun.saveLaunches` | DS-003, DS-002 |
| UC-005 | Changed | Locked while the Team runs (A-21) | Locked while that member is not stopped (`teamScopeEditable`) | DS-007 |
| UC-006 | Changed | Team stop in the member header (A-12, A-30) | Team stop in the Team view, shown while the Team is live | DS-006 |
| UC-007 | Changed | Stopped Save; rules 1/2 (A-25, A-26) | Team draft: every member follows; preview; confirmation; stopped Save | DS-004, DS-005, DS-008 |
| UC-008 | Changed | `RUN_ACTIVE`; locked | Locked with its own words; "Stop <Team>" (UC-006) opens it, then UC-007. The Team starts again before Save: edit kept, locked, Save off. A Save that reaches a live Team: `RUN_ACTIVE`, nothing saved | DS-007, DS-006, DS-003 |
| UC-009 | New | — | `teamChangeConfirmation` → dialog → Cancel / Save | DS-005 |
| UC-010 | Passing through (stopped) / New (live) | Member Save of a stopped Team | Same / UC-004 | DS-003, DS-004 |
| UC-011 | New | — | Delivery in the gate → `postMessage` → `ensureReady` restores (existing code) | DS-009 |
| UC-012 | New | Phone: member view only (A-23) | Phone switch: "This agent" = DS-001/003; "Team" = DS-006/004/005/007/008 | as named |
| UC-013 | Passing through | Run-list Team stop; agent run stop | Same | — |
| UC-014 | Passing through | Live Team status rule (REQ-005) | Same; a member stop adds an `offline` member; the Settings badge now shows this status (DC-17) | DS-002 |
| UC-015 **[tools]** | New | — | `get_agent_runtime_model` → `DelegatedRuntimeModel.read` → ownership → saved or live record | DS-010 |
| UC-016 **[tools]** | New | — | `update_agent_runtime_model` → `DelegatedRuntimeModel.change` → ownership, match, check → the Save with `mayStop: idle` → DS-013 (an individual agent), DS-003 (named members, live), DS-012 (whole Team, live) or DS-004 (stopped Team) | DS-011, DS-013, DS-012, DS-003, DS-004 |
| UC-017 **[tools]** | New | — | The same with `stop_if_running: true` → `mayStop: all` | as UC-016 |
| UC-018 **[tools]** | New | — | `get_agent_status` → `DelegatedAgentStatus.read` → ownership → the live statuses | DS-014 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `evidence/repro/team-member-stop-repro.mjs` | What each stop does | REQ-002, REQ-005 | R3 shows today's Team-wide stop | Current |
| `agent-tools-proposal.md` | The three tools' use cases, contract, requirements and decisions | UC-015…018, REQ-017…022 | Behavior source of every **[tools]** part | Approved by the founder 2026-12-21 (names, inputs, `stop_if_running`); DEC-014…016 as recorded there |
| Product Team `ui-ux-spec.md` + `visual-references/` (design repo `personal` cdced301); brief `product-design-request.md` | The views | REQ-002, 006, 007, 009…016 | Normative for the view rows | Approved 2026-12-21 |

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change` (Part 1) and `Feature` (Part 2, tools).
- Current design issue found: `Yes`.
- Structural triggers that fire, each with its response:
  - **Several kinds or forms:** started Team and copy; desktop and phone; live and stopped; member-only and Team-level Saves; **[tools]** an individual agent, named members, whole Team, both. Each is traced.
  - **Data contract:** designed first.
  - **Ownership overlap:** two Team-change rules → one owner. The live Save beside the switch → judged in the overlap check. **[tools]** "Is this run yours" would be needed twice → one owner.
  - **Repeated coordination:** scope editability in three views → one function. **[tools]** "Stop, then change" exists once, at the node, not in the tool.
  - **Behavior by absence:** "already stopped" is an explicit result; what a Save may stop is a stated input, never a default.
  - **Vocabulary drift:** the "Stopped" names → renamed; "working" → the product's "running".
  - **Derived data:** `RUN_ACTIVE`'s wider meaning and its readers.
  - **Unwalked use case:** all are walked.
- Triggers ruled out:
  - persisted-data transition (no stored shape changes);
  - empty indirection (no port is added).
- Hidden dependency **[tools]**: the tools reach their service through a process setter, because the tool registry and the MCP providers create tools before the composition root exists. It is today's pattern for `delegate_task` and `list_available_agent_runtimes`; a server that does not compose it answers "not available on this server".
- Deliberate deviations: None.
- Root cause classification: `Duplicated Policy Or Coordination`, plus a `Missing Invariant` at the node.
- Refactor needed now: `Yes`.
- Evidence: A-36, A-44, A-45, A-60, A-61.
- Design response: one Team-change rule in the Team draft; one Save per copy; one node Save for live and stopped Teams through one plan and one stated permission; **[tools]** one "is this run yours" decision.
- Refactor rationale: a later rule change would otherwise be needed twice.
- Deferrals: Orgs (FU-729-05).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section. Schema: `autobyteus-server-ts/src/api/graphql/types/agent-team-run.ts`; operations: `autobyteus-web/graphql/mutations/agentTeamRunMutations.ts`; **[tools]** `autobyteus-server-ts/src/agent-tools/delegated-agents/{agent-status, agent-runtime-model}-contract.ts` (planned).
- Shown to the user: the web contract in plain words at SR-003; the tools' functions in the talk of 2026-12-21, which shaped them. No stored data changes, and the node and web are one release (DESIGN rule 9).

| Record / Message | Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `stopTeamRunMember` (new mutation; built) | web → node | `teamRunId`, `memberRunId` | The Team run (started Team or copy) and that member's agent run ID | `stopTeamRunMember` client | resolver → `TeamRunService.stopTeamRunMember` → `RootTeamRun.executeAgentCommand(memberRunId, {kind:"stop"})` |
| `StopTeamRunMemberResult` (new; built) | node → web | `success`, `message`, `code` | Stopped (or already stopped); otherwise the node's words; code `RUN_NOT_FOUND` / `RUN_NOT_ACTIVE` / `RUN_OWNED_BY_APPLICATION` / the handle's release code | resolver | `useRunStopAction`, `delegatedLaunchDraftStore.stop` (show the message) |
| `updateTeamRunSelections` input (renamed from `updateStoppedTeamRunSelections`) | web → node | `teamRunId`, `selectionPatches` | As today: one patch per changed scope (`/` = the Team's choice, a member address = that member). **No new field** | `existingRunModelConfigMutationClient`, `delegatedLaunchSelectionClient` | the resolver, which always passes `mayStop: "none"` and the Settings launch source |
| `UpdateTeamRunSelectionsResult` | node → web | `outcome` | As today. `RUN_ACTIVE` means: something this Save changes is running (the Team for `/`, else a changed member); nothing was saved. The message names it. No new outcome on this boundary | `teamModelConfigUpdateResult` | the two web Save callers |
|  |  | `editability` | Whether this Team run's settings can be changed here at all: yes for a live or stopped Team, no when archived, not found, or a **live** application Team (the existing lock in `StudioRunModelConfigService`, AR-007). Which scope is open right now follows from what runs (`teamScopeEditable`, DS-007) and is enforced by the Save | `teamRunModelConfigEditability`; `StudioRunModelConfigService` | web locks |
| Team resume config `modelConfigEditability` | node → web | `editable`, `reason` | Same rule | `team-run-history-service.ts` | `existingRunConfigStore.loadTeamCanonical` |
| `TeamLaunchSaveRequest` (server only) | service → manager → root | `selectionPatches` | As above | resolver; `DelegatedRuntimeModel` | `planTeamLaunchSave` |
|  |  | `mayStop`: `none` \| `idle` \| `all` (required) | What this Save may stop first | the same two callers | `AgentTeamRunManager`, `TeamLaunchSave` |
|  |  | `launchSource` (required) | Who chose: `settings`, or `delegator` with the chooser | the same | `applyTeamRunSelectionPatches` |
| `TeamModelConfigUpdateResult` (server only additions) **[tools]** | manager → callers | `stopped`: `{ team: boolean; interruptedAddresses }` | Whether this call stopped the Team, and which members it cut off while running; also when nothing was saved afterwards | `TeamLaunchSave`, manager | `DelegatedRuntimeModel`; `TeamRunService` (records the Team's end when `team`) |
|  |  | outcomes `MEMBERS_RUNNING` (with `runningMemberAddresses`), `STOP_FAILED` **[tools]** | With `idle`: something that has to stop runs, nothing was stopped or saved. A stop was not accepted, nothing was saved. Never with `none`, so never on the web boundary | the same | `DelegatedRuntimeModel` |
| `updateAgentRunSelection` input (server only) **[tools]** | service → run service → lifecycle | today's `StoppedRunSelectionInput` plus `mayStop`: `idle` \| `all`, `launchSource` | An individual agent's Save that may stop it first. The result is today's (`RUN_ACTIVE` = it runs and `idle` does not allow the stop), plus `STOP_FAILED` and `interrupted: boolean` | `DelegatedRuntimeModel` | the lifecycle's lane |
| all three tools **[tools]** | agent → node | `target_agent_run_id` or `target_team_run_id`, exactly one | An individual agent or a team this agent delegated, on this node | the agent | the contracts' one parser |
| `get_agent_status` answer **[tools]** | node → agent | the ID, `name`, `status` | `status`: `running` \| `idle` \| `error` \| `stopped`, by `delegatedRunStatusOf` over the run's live activity (for a Team: its fold and its members' summed background tasks) | `DelegatedAgentStatus` | the agent |
|  |  | `members[]`: `{name, target_agent_run_id, status}` | A team only | the same | the agent |
| `get_agent_runtime_model` answer **[tools]** | node → agent | the ID, `name`, `runtime`, `model`, `settings?` | What the agent uses, or the team's own choice | `DelegatedRuntimeModel` | the agent |
|  |  | `members[]`: `{name, target_agent_run_id, runtime, model, settings?}` | A team only | the same | the agent |
| `update_agent_runtime_model` **[tools]** | agent → node | `runtime_model` | Exactly `delegate_task`'s shape: `runtime` + `model` (+ `settings`) for the agent or the whole team; `members[]` by name (a team only); or both | the agent | `runtime-model-input.ts` |
|  |  | `stop_if_running` (boolean, default false) | `true` → `mayStop: all`, else `idle` | the agent | the contract's parser |
| its answer **[tools]** | node → agent | `updated: true`; `interrupted?`: names; then the fields of `get_agent_runtime_model` | `interrupted`: who was running when it was stopped, so the agent knows whom to message to go on | `DelegatedRuntimeModel` | the agent |
|  |  | `updated: false`, `message`; `running?`: names; `interrupted?` | Why nothing was saved, what was stopped all the same, and what to do; `running`: who runs and has to stop | the same | the agent |

- Identities:
  - The stop names a member by run ID; the web has it as `agentRunId` on member nodes and copy rows.
  - The Save names members by address, matching `scopeAddress`.
  - **[tools]** An individual agent or a team is named by its run ID as `delegate_task` returns it; a member by its team and its member name, as in `runtime_model.members`. A member's own run ID is refused, and the refusal gives the team ID and the name to use: one way to name each thing.
- Invariants:
  - A member stop leaves the Team live and the tree unchanged.
  - A Save is all-or-nothing for saved settings.
  - Nothing is stopped for a Save that could not have been saved: the choice is validated before the first stop.
  - What a Save stopped stays stopped when the Save then fails; the answer says so. The next message starts it on its saved settings.
  - No Save and none of the tools starts anything.
- Examples:

```json
{ "mutation": "stopTeamRunMember", "teamRunId": "t-1", "memberRunId": "a-b" }
{ "success": true, "message": "Stopped.", "code": null }

{ "input": { "teamRunId": "t-1", "selectionPatches": [
    { "scopeKind": "CONFIGURED_AGENT", "scopeAddress": "/b", "runtimeKind": "codex_app_server", "llmModelIdentifier": "gpt-5.5-mini", "llmConfig": null } ] } }
{ "success": true, "outcome": "UPDATED", "isActive": true, "editability": { "editable": true, "reason": null } }
{ "success": false, "outcome": "RUN_ACTIVE", "message": "b is running. Stop it to change its settings. Nothing was saved.", "isActive": true }
{ "success": false, "outcome": "RUN_ACTIVE", "message": "Product Review Team is running. Stop it to change its settings. Nothing was saved.", "isActive": true }
```

**[tools]**

```json
{ "target_team_run_id": "software_engineering_team_1", "runtime_model": { "members": [
    { "name": "implementation_engineer", "runtime": "codex_app_server", "model": "gpt-6.3-astra", "settings": { "reasoning_effort": "high" } } ] } }
{ "updated": false, "running": ["implementation_engineer"],
  "message": "Not changed: implementation_engineer is running. Wait until it is idle, or call again with stop_if_running true to stop it now; its current work is then cut off. Nothing was stopped or saved." }

the same with "stop_if_running": true
{ "updated": true, "interrupted": ["implementation_engineer"],
  "target_team_run_id": "software_engineering_team_1", "name": "software_engineering_team", "runtime": "claude_agent_sdk", "model": "opus",
  "members": [ { "name": "implementation_engineer", "target_agent_run_id": "a-1", "runtime": "codex_app_server", "model": "gpt-6.3-astra", "settings": { "reasoning_effort": "high" } },
               { "name": "code_reviewer", "target_agent_run_id": "a-2", "runtime": "claude_agent_sdk", "model": "opus" } ] }

get_agent_status { "target_team_run_id": "software_engineering_team_1" }
{ "target_team_run_id": "software_engineering_team_1", "name": "software_engineering_team", "status": "running",
  "members": [ { "name": "implementation_engineer", "target_agent_run_id": "a-1", "status": "stopped" },
               { "name": "code_reviewer", "target_agent_run_id": "a-2", "status": "running" } ] }

{ "target_agent_run_id": "code_helper_1", "runtime_model": { "runtime": "codex_app_server", "model": "gpt-6.3-astra" } }
{ "updated": true, "target_agent_run_id": "code_helper_1", "name": "code_helper", "runtime": "codex_app_server", "model": "gpt-6.3-astra" }

{ "target_agent_run_id": "a-1", "runtime_model": { "runtime": "codex_app_server", "model": "gpt-6.3-astra" } }
{ "updated": false, "message": "a-1 is a member of the team software_engineering_team_1. Use target_team_run_id \"software_engineering_team_1\" with members [{name: \"implementation_engineer\", ...}]. Nothing was changed." }
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-002/003 | stop b | `teamRunId`, `memberRunId` | handle released | Yes |
| UC-002 | b already stopped | same | nothing; success | Yes |
| UC-002 | application Team | `teamRunId` | nothing; `RUN_OWNED_BY_APPLICATION` | Yes |
| UC-004 | Save stopped b while live | patch `/b`; no stop | tree; b's selection | Yes |
| UC-004 | b started meanwhile (works or waits) | patch `/b`; no stop | nothing; `RUN_ACTIVE` naming b | Yes: the view shows "started again" from the live status |
| UC-004 | model unavailable | patch | nothing; `MODEL_UNAVAILABLE` (as today) | Yes |
| UC-007 | stopped Team change | patches `/` + every member | stored tree (as today) | Yes |
| UC-008 | a Team Save reaches a live Team | patches with `/`; no stop | nothing; `RUN_ACTIVE` naming the Team | Yes |
| UC-012 | phone | same | same | Yes |
| UC-015, UC-018 | read an individual agent, a live and a stopped Team | run ID | nothing | Yes: record and statuses give every field |
| UC-015…018 | not the caller's run; its own; another node; an ID of the wrong kind; a member's ID | run ID | nothing; the reason and what to use | Yes |
| UC-016 | one member, stopped or idle, live Team | `members[]`; `idle` | tree; that selection; it is stopped | Yes: the others are not in the change |
| UC-016 | that member runs | same | nothing; `running` names it | Yes |
| UC-016 | a member runs, but only another one is named | `members[]` | only the named one | Yes: the running one is not in the change |
| UC-016 | whole Team, all idle; one runs | `runtime`+`model`; `idle` | Team stopped, stored tree; or nothing, `running` | Yes |
| UC-016 | whole Team and one named member | both | every member the whole choice, the named one its own | Yes |
| UC-016 | individual agent, stopped or idle; running | `runtime`+`model`; `idle` | its record; or nothing, `running` | Yes |
| UC-016 | `members` for an individual agent; unknown member; unknown model; wrong setting | `runtime_model` | nothing; every problem listed, usable ones named | Yes |
| UC-016 | the choice equals the saved one | same | nothing stopped or written; `updated: true`, "already set" | Yes |
| UC-017 | the same, running, `stop_if_running: true` | `all` | stopped; saved; `interrupted` | Yes |
| UC-017 | a stop fails; the write fails after a stop | same | nothing saved; `updated: false`, the message, `interrupted` | Yes |

- Checks run: A-40 (user stop and restore on a new selection, 2 pass). The pure tree change already serves the stopped Save (SSR cases). The tools' premises are read from the code (A-57…A-68), not run.
- Contract changes caused by the validation:
  - The web boundary needs no field for running members: the view knows from the live statuses, so the two fields of SR-007 are gone.
  - **[tools]** `interrupted` is reported also with `updated: false`; otherwise the agent would not know who needs a message to go on.
  - **[tools]** `usable` / `problem` of the first proposal are dropped: `list_available_agent_runtimes` already says which models can run, and the change refuses an unusable one.

## Persisted Data / State Transition Decision

- Stored subject: the Team run's execution tree (members' `launchConfiguration`, `pendingRuntimeSwitch`, `launchSource`; the Team's default launch and its source).
- Change: no shape change. The same writers (`applyTeamRunSelectionPatches`, `applySelectionToConfiguredMember`) also run on a live tree through the root's commit, as the switch does (A-38). **[tools]** They may write the existing launch source `delegator` instead of `settings` (A-62).
- Decision: `Not Affected`.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-002, 003, 012 | - | "Stop <member>" | member released, Team live | `RootTeamRun` (gate); `TeamRunService` (routing) | Part 1 |
| DS-002 | Return-Event | UC-002…004, 014 | DS-001 at member handle; DS-003 at `TeamLaunchSave` | member `offline` | dot, locks; Team row green | handle; run-status service | Only that member looks stopped |
| DS-003 | Primary | UC-004, 008, 010, 012, 016, 017 | - | Save | new launches, Team live; or a refusal | `TeamLaunchSave` in `RootTeamRun`'s gate | Change a member while the Team is live |
| DS-004 | Primary | UC-007, 010, 016 | - | Save of a stopped Team | stored tree | `AgentTeamRunManager` | Passing through, renamed |
| DS-005 | Bounded Local | UC-007, 009 | DS-004 at the web Save callers | Save pressed | sent or cancelled | `existingTeamModelConfigDraft` (decision) | His confirmation |
| DS-006 | Primary | UC-006, 012 | - | "Stop <Team>" | Team terminated | `useRunStopAction` / `delegatedLaunchDraftStore` → terminate | Team stop by view |
| DS-007 | Bounded Local | UC-004, 005, 008, 012 | DS-003 at the Settings views | Team liveness + member status | per-scope lock | `teamScopeEditable` | One editability rule |
| DS-008 | Bounded Local | UC-007 (REQ-014) | DS-005 at the Team draft | Team card edit | members' draft = preview | `existingTeamModelConfigDraft` | One Team-change rule; the live preview |
| DS-009 | Primary | UC-011 | - | teammate message to stopped b | b restored | `RootTeamRun` (gate) → handle | DEC-005 (a); existing code |
| DS-010 **[tools]** | Primary | UC-015 | - | `get_agent_runtime_model` | the answer | `DelegatedRuntimeModel` | The agent sees what runs on what |
| DS-011 **[tools]** | Primary | UC-016, 017 | - | `update_agent_runtime_model` | the change's answer | `DelegatedRuntimeModel`; from its Save on, DS-003 / DS-004 / DS-012 / DS-013 | Ownership and the choice, before anything stops |
| DS-012 **[tools]** | Bounded Local | UC-016, 017 (whole Team, live) | DS-011 at `AgentTeamRunManager.updateSelections` | a Team-level Save that may stop | Team stopped, stored tree written | `AgentTeamRunManager` | No restart on the old choice in between |
| DS-013 **[tools]** | Bounded Local | UC-016, 017 (an individual agent) | DS-011 at `StandaloneAgentRunLifecycleService` | its Save | agent stopped, its record written | the agent run's lane | The same, for one agent |
| DS-014 **[tools]** | Primary | UC-018 | - | `get_agent_status` | the answer | `DelegatedAgentStatus` | The agent knows what runs before it acts |

**Area:**
- Server:
  - `api/graphql/types/agent-team-run.ts`;
  - `run-history/{services/studio-run-model-config-service, domain/run-model-config, services/team-run-history-service}.ts`;
  - `agent-team-execution/services/{team-run-service, agent-team-run-manager, team-model-config-update-result, team-run-delegated-launch-plan→team-launch-save-plan, team-run-selection-mutator, team-member-runtime-switch, team-member-runtime-switch-committer}.ts`, and the new `team-launch-save.ts`;
  - `agent-team-execution/domain/{root-team-run, team-member-execution-command}.ts`;
  - `agent-team-execution/local/{flat-team-execution-manager, flat-team-agent-execution-handle}.ts`;
  - `agent-collaboration/execution/{backends/configured-agent-execution-handle, domain/configured-agent-execution, run-status-service}.ts`.
- Server, **[tools]**:
  - `agent-collaboration/execution/task/{delegated-agent-status, delegated-runtime-model, delegated-run-resolver, task-delegation}.ts`;
  - `agent-collaboration/runtime-choice/{runtime-choice, runtime-choice-check, runtime-choice-matching}.ts`; `agent-collaboration/collaborators/collaborator-admission.ts`;
  - `agent-execution/services/{standalone-agent-run-lifecycle-service, standalone-stopped-run-selection-updater, agent-run-service}.ts`;
  - `agent-tools/delegated-agents/`; `agent-tools/task-delegation/{runtime-model-input, task-delegation-tool-input-parsers, task-delegation-tool-parameter-schemas}.ts`; `agent-tools/mcp/providers/`; `agent-execution/backends/autobyteus/autobyteus-agent-tool-resolver.ts`; `startup/agent-tool-loader.ts`; `agent-work-journal/rendering/platform/discovery-tool-converters.ts`;
  - `compositions/{collaboration-composition, build-studio-server}.ts`.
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
- Docs: `autobyteus-server-ts/docs/modules/agent_team_execution.md`; **[tools]** `agent_tools.md`, `agent_tools_mcp_server.md`, `agent_communication.md`.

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
  3. [DS-005] when the Team's own choice changed;
  4. the `updateTeamRunSelections` client;
  5. the resolver, with `mayStop: "none"` and the Settings source;
  6. `StudioRunModelConfigService.updateTeamRunSelections` (the application refusal);
  7. `TeamRunService.updateSelections`;
  8. `AgentTeamRunManager.updateSelections` in `withRootTransition` decides by what the Save changes and what is live:

     | Team | The Save contains `/` | `mayStop` | Goes to |
     | --- | --- | --- | --- |
     | not live | either | any | DS-004 |
     | live | no | any | `RootTeamRun.saveLaunches` (step 9) |
     | live | yes | `none` | `RUN_ACTIVE`, nothing done |
     | live | yes | `idle`, `all` **[tools]** | DS-012 |

  9. `TeamLaunchSave.run` in the root's gate (its steps are under Bounded Local);
  10. the result → `launchSaved` → the rows reload.
- **DS-004:** `AgentTeamRunManager.updateSelections` (not live) → `saveStoppedTeamLaunches`: `planTeamLaunchSave` on the stored tree → apply → `executionTreeStore.write` → read back. This is today's path, renamed and moved to its own file.

- **DS-006:** "Stop <Team>" in the Team view → `useRunStopAction` (`team`) or the copy's `delegatedLaunchDraftStore.stop({teamRunId})` → `terminateAgentTeamRun` (existing).
- **DS-009:** `RootTeamRun.deliverToAddress` (gate) → `TeamRunMessageDelivery` → the handle's `reserveInput`/`postMessage` → `startForInput` → `ensureReady` → restore on the saved selection. Existing code (A-34, A-40).
- **DS-010 [tools]:** in order:
  1. the agent calls `get_agent_runtime_model`, over Agent Tools MCP or as the AutoByteus tool; both call one contract function;
  2. `context.commands.delegationSource(identity)`: the caller's own root confirms who calls and gives its run (as `delegate_task`);
  3. `DelegatedRuntimeModel.read({sender, senderRun, run})`, `run` being the agent's or the team's run ID;
  4. `DelegatedRunResolver.ownRun`: the run is one of the caller's, on this node, and of the named kind; a team member's ID is refused with the team ID and member name; otherwise the reason;
  5. `StudioRunModelConfigService.getTeamRunResumeConfig` or `getAgentRunResumeConfig`: the record, live or saved;
  6. the answer.
- **DS-011 [tools]:** in order:
  1. `update_agent_runtime_model` → `parseRuntimeModel` (shared with `delegate_task`);
  2. steps 2–5 of DS-010, through `DelegatedRuntimeModel.change`;
  3. `matchRuntimeChoice(target, choice)`: for a team, one request per member it reaches and one for the team itself for a whole choice; for an individual agent, the one request (`members` is refused);
  4. `RuntimeChoiceCheck.check`: runtime available, model offered and not blocked, settings allowed; every problem listed at once;
  5. a team: patches (`/` and members) → `StudioRunModelConfigService.updateTeamRunSelections({mayStop, launchSource})` → DS-003 from its step 7. An individual agent: `updateAgentRunSelection({…, mayStop, launchSource})` → `AgentRunService.updateSelection` → DS-013;
  6. saved → step 5 of DS-010 again → the answer; otherwise the message, with who runs or was interrupted.
- **DS-014 [tools]:** in order:
  1. `get_agent_status` → steps 2 and 4 of DS-010, through `DelegatedAgentStatus.read`;
  2. `runOwnActivity(runs, run)` (`task-run-control.ts`, the read `runOwnStatus` already does, A-47): the run's live status with its background count, and for a Team its fold (`foldLiveTeamStatus`) and each member's; `null` when not live. Each word is `delegatedRunStatusOf(activity)`; `null`, or a member `offline` → `stopped`;
  3. the names: for a live run, from the activity's member addresses; for a stopped one, from its saved record, `StudioRunModelConfigService.getTeamRunResumeConfig` or `getAgentRunResumeConfig` (by type, as DS-010 step 5);
  4. the answer. Nothing starts: it reads live runs only, never `resolveAgentRun`, which would restore one.

## Return Or Event Spine(s)

- **DS-002** (attached at DS-001 at the handle, and at DS-003 at `TeamLaunchSave`):
  1. The handle publishes `AGENT_STATUS` `offline`.
  2. The Team stream and `/ws/run-status` carry it.
  3. The member's dot turns grey.
  4. `teamScopeEditable` unlocks its fields.
  5. The Team row stays live (REQ-005).
- **DS-003's result:**
  - `UPDATED` → `launchSaved` → reload.
  - `RUN_ACTIVE` → the edit stays, an open confirmation closes, the message shows; the locks follow the live statuses.
  - Otherwise the message, as today.

## Bounded Local / Internal Spines

- **DS-005**, attached at the two web Save callers:
  1. `teamChangeConfirmation(draft)` gives `{ setting, overridden, kept }`, or `null` when no member would lose its own setting.
     - `setting`: the Team's new choice (the lead's "<setting>").
     - `overridden`: members whose saved setting differed from the Team's saved setting and whom this Save changes to the Team's new choice, each with its current saved selection.
     - `kept`: members edited directly in this edit to a choice other than the Team's ("…, except <names>"). `kept` alone never opens the confirmation.
  2. `null` → save.
  3. Otherwise the store sets `teamChange` (`{ confirmation, saving: false }`) and the view opens the confirmation. Cancel or Escape → the state clears, the edit stays. Save → `saving: true`, then the Save.
  4. The Team goes live while the confirmation is open → the state clears (the dialog closes), the edit stays, DS-007 locks it (TR-010). A Save that reaches the node at that moment gets `RUN_ACTIVE` and does the same.
  5. A Save with only member scopes: no confirmation.
  6. **Several Teams in one Save** (desktop delegator, AR-004; Product spec "Several Teams in one Save"):
     - The one-Save orchestrator stays `ExistingRunConfigEditor.save` (`components/workspace/config/ExistingRunConfigEditor.vue:410-421`, SR-064). It saves the run's own settings first, then each copy in row order. Before the first save, it counts the Teams of this Save whose `teamChangeConfirmation` is not `null` (`total`).
     - Each Team is confirmed just before its own save, one at a time, in that order. The stores' Save callers (`existingRunConfigStore.saveTeam`; `delegatedLaunchDraftStore.save` per copy) take `{ index, total }` for the title and return `saved | cancelled | refused`.
     - When `total > 1`, the title is "Change all members of {{team}}? ({{index}} of {{total}})". Otherwise it is "Change all members?".
     - Cancel, Escape or a refusal on Team k (it started again) → the orchestrator stops; Teams already saved stay saved; Team k and the later Teams keep their edits.
     - The phone saves one run, so one Team, at a time: always "Change all members?".
     - `delegatedLaunchDraftStore` holds one `teamChange` at a time: the copy being confirmed.
- **DS-008**, attached at DS-005 at the Team draft:
  1. Team card edit (`updateExistingTeamScopeModelConfig('/')`).
  2. Every member's draft takes the Team's choice: Team members are `linkedToParentAtDraftStart: true`.
  3. A member edited directly in the same edit keeps its own (the existing `directlyEdited` rule).
  4. The Team view's members list reads these draft selections: the REQ-014 preview.
  5. Save patches every changed scope.
- **DS-007:** `teamScopeEditable({ teamEditable, teamLive, scope, edited })` gives `{ editable, lock }`. `edited` is the scope's own edit (the draft's Team-level edit, or the member's `directlyEdited` mark), never a value a member inherited (AR-003).

  | Scope | Editable when `teamEditable` and | `lock` otherwise |
  | --- | --- | --- |
  | the Team (`/`) | the Team is not live | `team_running`, or `team_started` when edited |
  | a member | the Team is not live, or that member's status is `offline` | `member_running`, or `member_started` when edited |

  - The views show the note from `lock`; they do not decide it. A member's rule is the same in "This agent" and in its row of the Team view (DC-15, DEC-018).
  - **Save-off owner:** the stores' `canSave` (`existingRunConfigStore.canSave`; `delegatedLaunchDraftStore.changesAllowed`), with one rule for both: every scope edited by hand must be `editable` now. So a Team-level edit waits for the Team, and a Save with only member edits follows those members, also when the Team started again (DC-19).
  - "The Team is live" comes from the run's live state, as the Team stop's does, not from the badge.
- **Inside `TeamLaunchSave.run`** (SR-005, AR-001; precedent A-49), for a live Team and members only:
  1. Plan, or refuse (nothing done). Nothing changes → `UNCHANGED`. No fence is held.
  2. Resolve each changed member's `TeamMemberControl` (`memberControl(agentRunId)`, AR-002) and sort them by member address.
  3. **Hold their activation fences**, nested in address order (`withFences`). Fences are always taken before the root lock and never inside it (A-50). A fixed order means two Saves cannot deadlock; the switch, the member stop and deliveries take no fence. Inside the fences:
     1. The changed members that are not `isStopped()`:
        - `none` → any such member: `RUN_ACTIVE` naming them; nothing is written;
        - `idle` **[tools]** → `tryPrepareTerminationIfQuiescent()` for each; any `null` → cancel the prepared stops, `MEMBERS_RUNNING` with those members, nothing is stopped or written; otherwise finish the prepared stops;
        - `all` **[tools]** → `releaseRuntimeForUserStop()` for each, on the control itself: the same stop as "Stop <member>". Those whose status was running are the interrupted ones.
     2. A stop that fails → `STOP_FAILED`; nothing is written; members already stopped stay stopped and are reported.
     3. **Re-check:** every changed member `isStopped()`. Otherwise `RUN_ACTIVE` / `MEMBERS_RUNNING`, nothing written. This is defensive: the fence keeps a stopped member stopped.
     4. `commitExecutionTreeMutation`: `prepareAgainstCurrent` applies the planned targets, with the launch source, to the current tree; `commitAfterDurability` → `replaceTree`; a failure after the live commit started → `enterLifecycleFailStop` (as A-38).
     5. `replaceSelection(memberSelectionOf(committedNode))` for each changed member. It cannot throw "is running": each member is stopped and fenced.
  4. The fences are released, in reverse order. A message that reached a changed member while they were held was waiting in `ensureReady` (A-48). It now activates that member on the **new** launch. The sender's delivery waits; it is not refused.
  5. `UPDATED`.
- **DS-012 [tools]**, attached at `AgentTeamRunManager.updateSelections`: a Team-level Save of a live Team that may stop it. All of it runs in the Team's root transition, where a restore for an incoming message has to wait (A-57):
  1. `planTeamLaunchSave` on the live tree: refuse, or `UNCHANGED`. Nothing is stopped yet.
  2. Stop the Team:
     - `idle` → `root.tryPrepareShutdownIfQuiet()`, the root's all-or-nothing quiet stop. `null` → `MEMBERS_RUNNING` with the members that run now. If none shows as running, a message is just arriving: the list is empty and the message says to try again;
     - `all` → `root.terminate()`, the same stop as "Stop <Team>". The members that were running are the interrupted ones.
     - Not accepted → `STOP_FAILED`, nothing saved.
  3. The Team is no longer managed (`onTerminated` → `unregister`) → DS-004 on the stored tree, which plans again and writes once.
  4. The result carries `stopped` with `team: true`, also when the write failed. `TeamRunService.updateSelections` then records the Team's end (`recordTeamRunTerminated`), as `terminateTeamRunAsOwner` does.
  5. The transition ends. A message that waited restores the Team on the new launches.
- **DS-013 [tools]**, attached at `StandaloneAgentRunLifecycleService.updateSelection`: the Save of an individual agent that may stop it first. All of it runs in the run's transition lane, where an activation for an incoming message has to wait (A-67):
  1. The updater's `plan` without its "is it active" refusal: found, not archived, the switch allowed, the selection valid. A refusal, or the saved choice again → done; nothing is stopped.
  2. The agent is live:
     - `idle` → `tryPrepareAgentRunTerminationIfQuiescent`; `null` → `RUN_ACTIVE`, nothing stopped or saved; otherwise finish it and record the end as `terminateRunAgent` does;
     - `all` → `terminateRunAgent(runId)`: the turn is interrupted, the agent stops, the catalog records it. Its status before that says whether it was interrupted.
     - Not accepted → `STOP_FAILED`, nothing saved.
  3. The updater's `update`: today's checks and today's one commit, with the launch source.
  4. The lane is released; a waiting message starts the agent on the new choice. `AgentRunService` lets the run's root follow the new launch, as after today's Save.
  - The run's root stays, as after an idle shutdown; only its agent stops.

## Spine Narratives (Mandatory)

| Spine ID | Narrative | Subjects | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | He presses "Stop b" in b's view. In the Team's gate the node stops only b: it interrupts b's turn and releases b's runtime with input left open. The rest is untouched. | member, Team run | `RootTeamRun` | application refusal; status |
| DS-003 | He saves b's new model while the Team runs. The node validates it as a stopped Save does, then holds b's activation fence so no message can start b midway. b is stopped, so the node writes the tree once, gives b's handle its new launch and lets a waiting message through on it. Were b running, the Save would refuse and change nothing. | Team, member, tree | `TeamLaunchSave` | plan; persistence; fences |
| DS-005 | Before sending a Team change, the web asks the Team draft who would lose its own setting, and asks him only if someone does. | Team draft | `existingTeamModelConfigDraft` | dialog |
| DS-007 | A scope opens when what it belongs to is stopped: the member for a member, the Team for the Team. | Team facts, statuses | `teamScopeEditable` | — |
| DS-008 | Editing the Team sets every member's draft to the Team's choice (except his own same-edit changes), and the members list shows it at once. | Team draft | `existingTeamModelConfigDraft` | — |
| DS-009 | A teammate's message to stopped b passes the gate; b's handle restores b on its saved launch. | member | handle | — |
| DS-010 | The manager asks what its agent or Team runs on. The node confirms it is the manager's, reads the live or saved record, and answers. | caller, run | `DelegatedRuntimeModel` | ownership |
| DS-011 | "Put the implementation engineer on Codex." The manager names the Team, the member and the choice. The node confirms the Team is the manager's, checks the choice against what can run now, and hands it to the one Save. An idle member is stopped and changed at once. A running one is left alone and named; the manager waits, asks the user, or calls again with `stop_if_running`, and then the answer names whom it cut off. | caller, run, choice | `DelegatedRuntimeModel` | ownership; match; check |
| DS-012 | "Put the whole team on Codex." The node validates, stops the Team, writes every member and the Team's own choice, and only then lets a waiting message start the Team again. | Team, tree | `AgentTeamRunManager` | plan; catalog record |
| DS-013 | The same for an individual agent: validate, stop, write, in the agent run's own lane. | agent run | lifecycle service | plan; catalog record |
| DS-014 | The manager asks whether its agent or Team is working. The node confirms it is the manager's and answers from the live statuses. Nothing starts. | caller, run | `DelegatedAgentStatus` | ownership |

## Spine Actors / Main-Line Nodes

- Web: the views; `useRunStopAction`; `existingRunConfigStore`; `delegatedLaunchDraftStore`; the clients.
- Node: the resolver; `StudioRunModelConfigService`; `TeamRunService`; `AgentTeamRunManager`; `RootTeamRun`; `TeamLaunchSave`; `FlatTeamExecutionManager`; the member handles.
- **[tools]** Node: the three tools' contract functions; `DelegatedAgentStatus`; `DelegatedRuntimeModel`; `DelegatedRunResolver`; `StandaloneAgentRunLifecycleService`.

## Ownership Map

```text
RootTeamRun (agent-team-execution/domain/root-team-run.ts; existing, modified)
- Decides: Now: member commands in its gate (:352-370). After: also `stop` (no closed-Task fence, as interrupt; a member with no live execution = accepted, explicit branch); runs saveLaunches in its gate
- Holds or writes: the live tree via replaceTree (unchanged)
- Creates: TeamLaunchSave (constructor, as memberSwitch :195)
- Starts / Publishes to: nothing new
- Used by: DS-001 step 6, DS-003 step 9, DS-009
- Does not own: validation (planTeamLaunchSave), persistence (TeamRunPersistenceCoordinator), the handle's stop

TeamLaunchSave (agent-team-execution/services/team-launch-save.ts; written, uncommitted; modified here)
- Decides: the Save of a live Team's members: its serialization (the changed members' activation fences in address order), what mayStop allows, its outcomes (RUN_ACTIVE; [tools] MEMBERS_RUNNING, STOP_FAILED)
- Holds or writes: no state; the tree only through commitExecutionTreeMutation + replaceTree
- Creates / Starts: none
- Publishes to: its result
- Used by: DS-003 step 9
- Does not own: validation, the pure tree change, the handle's stop and fence mechanics (it calls them on `TeamMemberControl`), the gate, the Team's own choice of a live Team

planTeamLaunchSave (agent-team-execution/services/team-launch-save-plan.ts; renamed from team-run-delegated-launch-plan.ts)
- Decides: Now: resolve, validate, apply to a stopped tree (:20-63). After: resolve and validate; return normalized targets; callers apply them to the tree they commit
- Used by: DS-003, DS-004

AgentTeamRunManager (agent-team-execution/services/agent-team-run-manager.ts; modified)
- Decides: Now: live Team Save refused RUN_ACTIVE (:345). After: where a Save goes (the DS-003 table): refused, root.saveLaunches, or the store; [tools] stop the Team, then the store, in one root transition (DS-012)
- Holds or writes: stored trees (stopped path)
- Does not own: the live tree

TeamRunService (agent-team-execution/services/team-run-service.ts; modified)
- Decides: After: stopTeamRunMember routing: application's Team refused (as :314-315); not live → RUN_NOT_ACTIVE; else root.executeAgentCommand. [tools] updateSelections records the Team's end when the Save stopped it
- Does not own: the stop

Member handle (flat-team-agent-execution-handle.ts, configured-agent-execution-handle.ts; existing, modified)
- Decides: its user stop; its status
- Publishes to: AGENT_STATUS (offline after the user stop; [tools] also after a quiet stop)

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
- Used by: ExistingRunConfigEditor, delegatedLaunchRows, MobileRunSettings, and both stores' "Save is off" rule

useRunStopAction (web composables/runSettings/useRunStopAction.ts; modified)
- Decides: After: the stop and label for its subject, with `team_member` added

[tools] DelegatedAgentStatus (agent-collaboration/execution/task/delegated-agent-status.ts; planned)
- Decides: the answer's shape (which runs, names, IDs, in which order)
- Holds or writes: nothing
- Used by: DS-014
- Does not own: a run's status or the Team fold (runOwnActivity), the status word (delegatedRunStatusOf), who is the delegator (DelegatedRunResolver)

[tools] runOwnActivity (agent-collaboration/execution/task/task-run-control.ts; added beside runOwnStatus)
- Decides: a run's live activity by its identity: status and background count; for a Team the fold and each member's; null when not live. Wakes nothing
- Used by: runOwnStatus (Task page, delegated-work guard; same answer as today), DelegatedAgentStatus

[tools] delegatedRunStatusOf (agent-collaboration/running/running-agent-entry.ts; added beside runningAgentStateOf)
- Decides: the word for an activity: busy > background > error > idle; null or offline → stopped. The web's teamActivityOf precedence, stated once on the server
- Used by: DelegatedAgentStatus, for the run and for each member

[tools] DelegatedRuntimeModel (agent-collaboration/execution/task/delegated-runtime-model.ts; planned)
- Decides: which scopes a runtime choice changes; what the agent is told
- Holds or writes: nothing
- Creates / Starts: nothing
- Used by: DS-010, DS-011
- Does not own: stopping, saving, validation of the stored change, the choice's rules, who is the delegator

[tools] StandaloneAgentRunLifecycleService (agent-execution/services/standalone-agent-run-lifecycle-service.ts; existing, modified)
- Decides: Now: the order of a stopped Save and an activation (its lane). After: also stop, then save, in one lane turn (DS-013)
- Holds or writes: the run's record, through the updater and the catalog (unchanged)
- Does not own: the checks and the commit (StandaloneStoppedRunSelectionUpdater), the agent's stop (AgentRunManager)

[tools] DelegatedRunResolver (agent-collaboration/execution/task/delegated-run-resolver.ts; extracted from TaskDelegation :341-369, :393-403)
- Decides: is a run ID one of the sender's delegated runs, and its last delegation (delegator, node, entry agent, address): its newest Task entry in the sender's tree, else its own file; a run ID of the wrong kind, or of a team member, is named with what to use; ownRun: may this caller read or change it
- Holds or writes: nothing
- Used by: TaskDelegation.toExistingRun (unchanged order and texts), DS-010, DS-011, DS-014
- Does not own: whether a Task may be assigned (the Task side)
```

## Thin Entry Facades / Public Wrappers

| Facade | Owner Behind It | Why | Must Not Own |
| --- | --- | --- | --- |
| resolver `stopTeamRunMember`, `updateTeamRunSelections` | `TeamRunService`, `StudioRunModelConfigService` | GraphQL boundary | rules |
| `StudioRunModelConfigService.updateTeamRunSelections` | `AgentTeamRunManager` | application refusal (existing); tells the rows a launch was saved | live/stopped routing; stops |
| **[tools]** the AutoByteus tools and the MCP adapters | `DelegatedAgentStatus`, `DelegatedRuntimeModel`, through the contracts' three functions | two tool frameworks | rules, texts (the contract file has them once) |

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk On Main Line |
| --- | --- | --- | --- | --- | --- |
| `planTeamLaunchSave` | DS-003, DS-004 | `TeamLaunchSave`, manager | One validation | Same refusals | Drift |
| `commitExecutionTreeMutation` | DS-003 | `TeamLaunchSave` | Durable live write | Root owns the tree | — |
| **[tools]** `RuntimeChoiceCheck`, `matchRuntimeChoice` | DS-011 | `DelegatedRuntimeModel` | Is the choice usable; which members it reaches | Same rules as at delegation | Drift |
| `memberSelectionOf(node)` | DS-003, switch | both | node → `ConfiguredAgentSelection` | Same mapping twice | Drift |
| The confirmation (desktop `TeamChangeConfirmDialog.vue`, phone `MobileTeamChangeSheet.vue`) | DS-005 | Save callers | Show the store's `teamChange` state; emit confirm/cancel | His proposal; Product UI | — |
| `settingSummary(selection)` in `useRunSettingsPresentation` | DS-005, DS-008 | dialog, sheet, member preview | "<model> · <runtime>", then "Thinking: <level>" when thinking is on, then set options | One wording for a setting (Product UI decision 1) | Drift between the preview and the dialog |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places | Found | Decision | Why New |
| --- | --- | --- | --- | --- | --- |
| Stop one member | stop, release, interrupt, user stop, retire | server `src/` | `releaseRuntimeForUserStop` (`configured-agent-execution-handle.ts:226`); `applyMembership` (`flat-team-execution-manager.ts:162`); `interrupt` | Reuse via a member command | — |
| Change members while live | switch, replaceSelection, commitExecutionTreeMutation, applySelection | server `src/` | switch + committer; `applyTeamRunSelectionPatches`; `planStoppedTeamLaunchSave` | Reuse plan + pure change; Create `TeamLaunchSave` | Overlap pass 1 |
| Team change → members | linkedToParent, draftLaunch, inherit, follow, default only | web services/utils/stores; server mutator | `existingHierarchicalModelConfigDraft:47-64`, `existingTeamModelConfigDraft:45`, `delegatedLaunchRows:76-82`, mutator :97-100 | Extend the Team draft; remove the copy rule | — |
| Confirmation | confirm, modal, dialog, sheet | web `components/common`, `components/settings`, `components/mobile` | `ConfirmationModal.vue` (no Escape); `EmbeddingSwitchDialog.vue` (pattern); `MobileBottomSheet.vue` | Create `TeamChangeConfirmDialog.vue` on the embedding dialog's pattern; phone sheet on `MobileBottomSheet` | Its content is specific (a lead, a list, busy state); `ConfirmationModal` lacks Escape and focus |
| Scope editability | canEdit, locked, editable, running | web run-settings, stores, utils | `ExistingRunSettings.vue:228-233`, `delegatedLaunchRows:139`, `MobileRunSettings` | Create `teamScopeEditable` | Three copies |
| **[tools]** Is this run the caller's | delegatedFrom, delegator, assigner, task agents, tasksOf | server `src/` | `TaskDelegation.toExistingRun` / `ownDelegationFor` / `wrongRunId` | Extract as `DelegatedRunResolver` | Second reader |
| **[tools]** Match and check a runtime choice | runtime_model, RuntimeChoice, offered | server `src/` | `runtime-choice/` | Reuse; add a target built from a Team tree; neutral problems | — |
| **[tools]** Stop a Team, then write it | terminate, stopped save, transition | server `src/` | `root.terminate`, `tryPrepareShutdownIfQuiet`, `completeStoppingRoot`, the stopped Save | Reuse in the manager | — |
| **[tools]** Stop an individual agent, then write it | terminate, stopped selection, transition lane | server `src/agent-execution` | `terminateRunAgent`, `StandaloneStoppedRunSelectionUpdater`, the lane; `switchAgentRuntime` (Model Routing: only from a failed launch, with a cause and a notice) | Extend the lifecycle's Save | — |
| **[tools]** A run's live status, its background work, its word | runOwnStatus, getLeafAgentStatusSnapshots, foldLiveTeamStatus, backgroundTasksRunning, runningAgentStateOf, teamActivityOf | server `src/agent-collaboration`, `src/run-history`; web `utils/` | `runOwnStatus` (`task-run-control.ts:42-56`); `runningAgentStateOf`; the web's `teamActivityOf` | Extend: `runOwnActivity`, `delegatedRunStatusOf` | — |
| **[tools]** An opt-in tool on every runtime | opt-in, register, adapter provider | `agent-tools/` | `list_available_agent_runtimes`; `delegate_task`'s caller context | Follow both | — |
| Member stop client | terminateDelegatedRun, terminateTeamRun | web stores, services | `agentTeamRunStore.terminateTeamRun`, `delegatedLaunchSelectionClient.terminateDelegatedRun` | One `stopTeamRunMember`, used by both | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Risk | Action |
| --- | --- | --- | --- | --- | --- |
| member stop | `stop` command, `stopTeamRunMember` | Yes | Yes | Low | — |
| Save mutation | `updateTeamRunSelections` | Yes | Yes | "Stopped" would lie | Rename |
| plan | `planTeamLaunchSave` / `team-launch-save-plan.ts` | Yes | Yes | "delegated" was wrong | Rename |
| live Save | `TeamLaunchSave` | Yes | Yes | Low | — |
| manager method | `updateSelections` | Yes | Yes | — | Rename |
| what a Save may stop | `mayStop` | Yes | Yes | Low | — |
| **[tools]** who runs, who was cut off | `running`, `runningMemberAddresses`, `MEMBERS_RUNNING`; `interrupted`, `interruptedAddresses` | Yes | Yes: "running" is the badge's and `list_running_agents`' word | "working" in the step 4 code | Rename |
| **[tools]** the tools | `get_agent_status`, `get_agent_runtime_model`, `update_agent_runtime_model`, `stop_if_running` | Yes: chosen with the founder, for how a model reads them; "agent" covers teams as in `list_running_agents`; "runtime_model" is `delegate_task`'s input | Yes | Low | — |
| **[tools]** their owners | `DelegatedAgentStatus`, `DelegatedRuntimeModel` | Yes | Yes | Low | — |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason / Owner | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | Team change → members | `existingTeamModelConfigDraft.ts:45`; `delegatedLaunchRows.ts:76-82` + store; mutator :97-100 (source only) | One owner | One requirement needed both web rules changed → the Team draft | Copy Team rows read the Team draft; `draftLaunch`'s Team rule removed; the mutator's source rule stays (it records an unpatched member's source, not who follows) |
| 1 | Stop + commit + swap for a member | `TeamMemberRuntimeSwitch` (:30-60); `TeamLaunchSave` | Separate owners | Input: one member with `from` (R-12), a `cause`, a notice post (switch) versus validated patches for many members in one write, with a stated permission to stop (Save). Change touching one: "Model Routing posts no notice" (switch); "a Save from Settings stops nothing" (Save) | `memberSelectionOf` shared (pass 2) |
| 1 | Patch validation | `planStoppedTeamLaunchSave`; live validation | One owner | Same inputs and refusals | `planTeamLaunchSave` |
| 1 | Scope editability | three views | One owner | Same rule and inputs | `teamScopeEditable` |
| 1 | Team editability | `runModelConfigEditability` | One owner per kind | Teams now differ (A-43) | `teamRunModelConfigEditability` |
| 1 | "Is it stopped" | web locks; node | One owner (node) | The web previews the node's published status; the node decides | — |
| 1 | What a Save may stop | resolver; the tools; manager; `TeamLaunchSave`; the lifecycle | One rule | Each caller states `mayStop`; the owner of the run's serialization acts on it: the manager for a Team, `TeamLaunchSave` for members, the lifecycle for an individual agent | — |
| 1 | **[tools]** Stop, save an individual agent | `StandaloneAgentRunRoot.switchAgentRuntime`; the lifecycle's new Save | Separate owners | The switch acts only from a failed launch, records a cause and posts a notice (autobyteus-646); the tool's change may stop a turn, keeps today's Save checks and posts nothing. Both end in `commitRunRuntimeSwitch`. "Model Routing waits for a quiet agent" touches only the switch | — |
| 1 | **[tools]** Stop, then change | the tool; the Save | One owner (the Save) | A tool that stopped first and saved second would leave a gap for a message, and a choice refused by the Save would have cut a turn for nothing | The tool never calls a stop |
| 1 | **[tools]** Is this run the caller's | `TaskDelegation.toExistingRun`; the two tool owners | One owner | Same inputs, same answer, same texts → `DelegatedRunResolver` | `toExistingRun` reads it; order and texts unchanged |
| 1 | **[tools]** Last assigner | Task side `assertDelegatedRunAssignable` (:222); `DelegatedRunResolver.ownRun` | Separate owners | The Task side re-checks under the Task's serialization whether a **Task** may be given (also closed, never started); the tool only compares the resolver's `delegatorAgentRunId` with the caller. "A closed Task's Team may be reconfigured" changes only the tool | — |
| 1 | **[tools]** Is the choice usable | `RuntimeChoiceCheck`; `planTeamLaunchSave` | Separate owners (as today for a delegation and a Save) | The check answers "may this be chosen now, and what else could be", for an agent; the plan decides how a saved run continues on a selection, in the Save. "Do not offer blocked models" touches only the check | — |
| 2 | node → selection mapping | `team-member-runtime-switch.ts:55-56`; `TeamLaunchSave` | One owner | Same mapping | `memberSelectionOf` beside `ConfiguredAgentSelection` (`configured-agent-execution.ts:24`) |
| 2 | Member stop client | `agentTeamRunStore`; `delegatedLaunchSelectionClient` | One owner | One mutation | One client function |
| 2 | **[tools]** `runtime_model`'s parsing and schema | `delegate_task`'s parser and schema file; the new tool | One owner | Same shape and words | `runtime-model-input.ts`; both read it |
| 2 | **[tools]** A run's live status | `runOwnStatus` (`task-run-control.ts:42-56`); DS-014 | One owner, extended | Same identity, same reads, same fold; the tools also need the background counts and the members | `runOwnActivity` beside it; `runOwnStatus` reads it; `DelegatedAgentStatus` calls it |
| 2 | **[tools]** The word for a status | `runningAgentStateOf` (`running-agent-entry.ts`); the web's `teamActivityOf` (`workspaceTeamAggregateStatus.ts:46-50`); DS-014 | One server owner, extended | Same words; the tools add `stopped` and background work, with the web's precedence | `delegatedRunStatusOf` beside `runningAgentStateOf`, calling it; the web keeps its own (one release, rule 9) |
| 3 | — | — | — | Nothing new | — |

## Ownership Boundaries

- `RootTeamRun` is the only entry to a live Team's members and tree. Services never touch a handle or the persistence.
- `TeamLaunchSave` is internal to `RootTeamRun`.
- **[tools]** `DelegatedRuntimeModel` changes a run only through `StudioRunModelConfigService` (`updateTeamRunSelections`, `updateAgentRunSelection`), so an application's run is refused and the open screens reload as after a Save by hand. It never touches a root, a handle, a lane or the persistence.
- On the web, only `existingTeamModelConfigDraft` decides following and the confirmation lists. The stores call it; the views read the stores.

## Boundary Encapsulation Map

| Boundary | Internal | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `RootTeamRun` (`executeAgentCommand`, `saveLaunches`) | `TeamLaunchSave`, handles, persistence | `TeamRunService`, manager | A service calling `directAgentControl` or a handle | Add a `RootTeamRun` method |
| `AgentTeamRunManager.updateSelections` | the root transition, `RootTeamRun.saveLaunches`, the store | `TeamRunService` | A caller stopping a Team and saving in two calls | Extend `mayStop` |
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
| **[tools]** `agent-collaboration/execution/task/delegated-runtime-model.ts` | `delegated-run-resolver.ts`; `runtime-choice/`; `run-history/services/studio-run-model-config-service.ts`, `agent-team-execution/services/team-run-service.ts` and `agent-execution/services/agent-run-service.ts` (types only: `Pick<…>`) | DS-010, DS-011 | Allowed (the folder already takes run-history services by type) |
| **[tools]** `agent-collaboration/execution/task/delegated-agent-status.ts` | `delegated-run-resolver.ts`; `task-run-control.ts` (`runOwnActivity`); `running/running-agent-entry.ts` (`delegatedRunStatusOf`); `run-history/services/studio-run-model-config-service.ts` (types only: the saved names of a stopped run, `getTeamRunResumeConfig` / `getAgentRunResumeConfig`); the Team and agent run services (types only, passed to `runOwnActivity`) | DS-014 | Allowed |
| **[tools]** `agent-tools/delegated-agents/` | `delegated-agent-status.ts`, `delegated-runtime-model.ts`; `agent-tools/task-delegation/{runtime-model-input, task-delegation-tool-contract}.ts` | DS-010, DS-011, DS-014 | Allowed |
| **[tools]** `run-history/`, `agent-team-execution/`, `agent-execution/` | `delegated-runtime-model.ts`, `agent-tools/` | — | Forbidden (back edge) |
| web `stores/delegatedLaunchDraftStore.ts` | `services/runConfigEditing/existingTeamModelConfigDraft.ts` | DS-005, DS-008 | Allowed (new) |
| web `utils/runSettings/delegatedLaunchRows.ts` | `utils/runSettings/teamScopeEditable.ts` | DS-007 | Allowed |
| web `components/**` | `existingTeamModelConfigDraft.ts` | — | Forbidden: views read the lists from their store |

Member control (AR-002): `team-run-backend.ts` gains `TeamMemberControl = TeamMemberSwitchControl & Pick<RetainedAgentExecutionControl, "isStopped" | "withActivationFence" | "releaseRuntimeForUserStop">`. `TeamRunBackend.directAgentControl`, `FlatTeamExecutionManager.directAgentControl` (`:148`), `FlatTeamRunBackend` and `TeamRun.directAgentControl` return it; `FlatTeamAgentExecutionHandle` already implements every member (A-48). `TeamMemberRuntimeSwitch` keeps taking `TeamMemberSwitchControl` (a structural subset), unchanged. `RootTeamRun`'s `memberControl` collaborator (`root-team-run.ts:197`) returns `TeamMemberControl`.

Contracts shared by pattern: None. Collaborators are passed in: `TeamLaunchSave` gets `getTree`, `validator`, `persistence`, `replaceTree`, `assertAdmitting`, `enterLifecycleFailStop` and `memberControl` from `RootTeamRun`'s constructor, as `treeCommits` and the switch get them (`root-team-run.ts:192-197`). No process-wide lookup is added for the Save.

**[tools]** Construction, in the composition root's order: `createCollaboration` creates `DelegatedRunResolver` (from its `tree`, `ownDelegations`) and gives it to `TaskDelegation`; its result exposes it as `delegatedRuns`. `build-studio-server.ts` creates `DelegatedAgentStatus` and `DelegatedRuntimeModel` right after `StudioRunModelConfigService` (:331), with `delegatedRuns`, that service, the Team and agent run services and `getCollaboratorAdmission().choiceCheck` (a getter beside `policy`), and sets them as the tools' process service; the release joins the server's existing release list. `start-standalone-application-host.ts` does not compose it: the tools answer "not available on this server", as `list_available_agent_runtimes` does.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `stopTeamRunMember(teamRunId, memberRunId)` | one member of one Team run | member stop | compound | — |
| `updateTeamRunSelections({teamRunId, selectionPatches})` (GraphQL) | one Team run's launches | Save, live or stopped | Team + addresses | Replaces the stopped-only mutation |
| `updateTeamRunSelections` / `updateSelections({teamRunId, selectionPatches, mayStop, launchSource})` (server) | one Team run's launches | the one Save | Team + addresses | Both new inputs are required |
| `RootTeamRun.saveLaunches({selectionPatches, mayStop, launchSource})` | live Team's members | live Save | addresses | A `/` patch throws: the manager never sends one |
| `{kind:"stop"}` | one member | stop | member run ID | — |
| `teamChangeConfirmation(draft)` | a Team draft | `{setting, overridden, kept}` or null | draft | — |
| `teamScopeEditable(input)` | one Team scope | lock | Team facts + member status | — |
| **[tools]** `updateAgentRunSelection` / `updateSelection({agentRunId, runtimeKind, llmModelIdentifier, llmConfig, mayStop, launchSource})` (server) | one agent run's launch | stop it if allowed, then save it | agent run ID | Beside `updateStoppedAgentRunSelection`, which Settings keeps: it refuses an active run |
| **[tools]** `DelegatedAgentStatus.read`, `DelegatedRuntimeModel.read / change({sender, senderRun, run, …})` | one delegated run | the tools' answers | caller + `TaskExecutionReference` | — |
| **[tools]** `DelegatedRunResolver.resolve({sender, senderRun, execution})` | one delegated run | its last delegation, or a refusal | `TaskExecutionReference` (agent or Team run) | throws `TaskDelegationError` with today's texts |

## Interface Boundary Check

| Interface | Singular? | Explicit Identity? | Risk | Action |
| --- | --- | --- | --- | --- |
| `stopTeamRunMember` | Yes | Yes | Low | — |
| `updateTeamRunSelections` | Yes | Yes | Low | — |
| `saveLaunches` | Yes | Yes | Low | — |
| `DelegatedRuntimeModel.change` | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spines | Decision |
| --- | --- | --- | --- |
| server `agent-team-execution` | member command, live Save, plan, routing | DS-001, 003, 004 | Extend |
| server `run-history` | Team editability, Save service | DS-003 | Extend |
| **[tools]** server `agent-collaboration/execution/task` | the caller's rights and the change of its run | DS-010, DS-011 | Extend |
| **[tools]** server `agent-execution` | the individual agent's stop-then-save | DS-013 | Extend |
| **[tools]** server `agent-tools/delegated-agents` | names, words, schemas, the entries | DS-010, DS-011, DS-014 | New folder, one per tool family |
| web `services/runConfigEditing` | the Team rule, the confirmation lists, clients | DS-005, 008 | Extend |
| web `utils/runSettings`, `stores`, views | locks, copies, views, dialog | DS-001, 006, 007 | Extend (views per the approved Product UI) |

## Draft File Responsibility Mapping

As the final mapping; the second pass extracted `memberSelectionOf` and, **[tools]**, `runtime-model-input.ts`.

## Reusable Owned Structures Check

| Structure | Shared File | Owner | Why | Redundant Removed? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| node → `ConfiguredAgentSelection` | `configured-agent-execution.ts` | execution domain | switch + Save | Yes | Yes | A general tree mapper |

## Shared Structure Tightness Check

| Structure | One Meaning? | Redundant Removed? | Risk | Action |
| --- | --- | --- | --- | --- |
| `stopped` | Yes: what this call stopped, whatever its outcome | Yes | Low | — |

## Final File Responsibility Mapping

See the Target mapping (one table).

## Applied Patterns

- A gate-run command, as for the switch.
- A commit through `commitExecutionTreeMutation` inside `TeamLaunchSave`.

## Target Subsystem / Folder / File Mapping

| Path | Kind | Change | Owner | Responsibility | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/api/graphql/types/agent-team-run.ts` | File | Modify | resolver | `stopTeamRunMember` (built); `updateTeamRunSelections` with today's fields only; passes `mayStop: "none"` and the Settings source | rules | `updateStoppedTeamRunSelections`; step 4's `stopWorkingMemberAddresses` and `workingMemberAddresses` fields |
| `…/src/run-history/services/studio-run-model-config-service.ts` | File | Modify | Save service | `updateTeamRunSelections({…, mayStop, launchSource})`; **[tools]** `updateAgentRunSelection`, with the same application refusal and `launchSaved` as today's agent Save | live routing | `updateStoppedTeamRunSelections` |
| `…/src/run-history/domain/run-model-config.ts` | File | Modify | outcomes, editability | `teamRunModelConfigEditability` (as step 4 has it); **[tools]** `MEMBERS_RUNNING`, `STOP_FAILED` | — | step 4's `MEMBERS_WORKING`, `MEMBER_STOP_FAILED` |
| `…/src/run-history/services/team-run-history-service.ts` | File | Modify | resume config | `teamRunModelConfigEditability({ available, archived })` in place of `runModelConfigEditability({ isActive, … })` (`:124-128`). No application input here: the live-application lock stays in `StudioRunModelConfigService.getTeamRunResumeConfig` (A-54 corrected) | application ownership | — |
| `…/src/agent-team-execution/services/team-model-config-update-result.ts` | File | Modify | result | Team editability; **[tools]** `runningMemberAddresses`, `stopped` | — | step 4's `workingMemberAddresses` |
| `…/src/agent-team-execution/services/team-run-service.ts` | File | Modify | service | `stopTeamRunMember` (built); `updateSelections`; **[tools]** records the Team's end when the result says the Team was stopped | handles | `updateStoppedSelections` |
| `…/src/agent-team-execution/services/agent-team-run-manager.ts` | File | Modify | manager | the DS-003 routing table; **[tools]** DS-012 (a private method) | live writes | `updateStoppedSelections`; `checkStoppedSelections` |
| `…/src/agent-team-execution/services/team-stopped-launch-save.ts` | File | Add | the stopped Save | `saveStoppedTeamLaunches`: read, admitted, archived, plan, one write, read back (moved out of the manager, which is at 502 lines); the manager calls it inside its transition for DS-004 and DS-012 | the transition, stops | the manager's `planStoppedSelections` and write |
| `…/src/agent-team-execution/services/team-run-delegated-launch-plan.ts` | File | Rename/Move | plan | → `team-launch-save-plan.ts`, returns targets | writes | `planStoppedTeamLaunchSave` |
| `…/src/agent-team-execution/services/team-launch-save.ts` | File | Add (written, uncommitted; Modify) | `TeamLaunchSave` | the live members' Save under their fences (`withFences` in address order); `mayStop`; launch source | gate, validation, the Team's own choice | step 4's named working members |
| `…/src/agent-team-execution/backends/team-run-backend.ts` | File | Modify | backend contract | `TeamMemberControl`; `directAgentControl` returns it | — | — |
| `…/src/agent-team-execution/local/flat-team-run-backend.ts`, `…/domain/team-run.ts` | Files | Modify (types) | backend, Team run | `directAgentControl` return type | — | — |
| `…/src/agent-team-execution/services/team-run-selection-mutator.ts` | File | Modify | pure change | takes the launch source and passes it to the default scope and to `applySelectionToConfiguredMember` (which already accepts one) | — | the hard-coded `SETTINGS_LAUNCH_SOURCE` |
| `…/src/agent-team-execution/services/team-member-runtime-switch.ts` | File | Modify | switch | `memberSelectionOf` | — | inline mapping |
| `…/src/agent-team-execution/services/team-member-runtime-switch-committer.ts` | File | Keep | — | — | — | — |
| `…/src/agent-team-execution/domain/root-team-run.ts` | File | Modify | root | `saveLaunches`; `stop` branch | — | — |
| `…/src/agent-team-execution/domain/team-member-execution-command.ts` | File | Modify | contract | `{kind:"stop"}` | — | — |
| `…/src/agent-team-execution/local/flat-team-execution-manager.ts` | File | Modify | manager | `case "stop"`; `directAgentControl` returns `TeamMemberControl` | — | — |
| `…/src/agent-team-execution/local/flat-team-agent-execution-handle.ts` | File | Keep | — | — | — | — |
| `…/src/agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | File | Modify (built) | handle | `offline` after the user stop; **[tools]** also after a quiet stop finishes, never after a cancelled one (written with step 4, uncommitted) | — | — |
| `…/src/agent-collaboration/execution/domain/configured-agent-execution.ts` | File | Modify | contract | `memberSelectionOf` | — | — |
| `…/src/agent-collaboration/execution/run-status-service.ts` | File | Keep | REQ-005 | — | — | — |
| **[tools]** `…/src/agent-collaboration/execution/task/delegated-run-resolver.ts` | File | Add | `DelegatedRunResolver` | the decision taken out of `TaskDelegation` | Task rules | — |
| **[tools]** `…/src/agent-collaboration/execution/task/task-delegation.ts` | File | Modify | delegation | reads the resolver; same order, same texts | a second ownership rule | its `wrongRunId`, `ownDelegationFor`, `notADelegatedRunOfThisRun` |
| **[tools]** `…/src/agent-collaboration/execution/task/delegated-agent-status.ts` | File | Add | `DelegatedAgentStatus` | DS-014: the answer's shape | ownership, writes, status rules | — |
| **[tools]** `…/src/agent-collaboration/execution/task/task-run-control.ts` | File | Modify | live status | `runOwnActivity`; `runOwnStatus` reads it, its answer unchanged | — | — |
| **[tools]** `…/src/agent-collaboration/running/running-agent-entry.ts` | File | Modify | status words | `delegatedRunStatusOf`, calling `runningAgentStateOf` | — | — |
| **[tools]** `…/src/agent-collaboration/execution/task/delegated-runtime-model.ts` | File | Add | `DelegatedRuntimeModel` | DS-010, DS-011 | stops, writes | — |
| **[tools]** `…/src/agent-execution/services/standalone-agent-run-lifecycle-service.ts` | File | Modify | lifecycle | `updateSelection` (DS-013), in the run's lane | the checks, the commit | — |
| **[tools]** `…/src/agent-execution/services/standalone-stopped-run-selection-updater.ts` | File | Modify | the Save's checks and commit | the "is it active" refusal separate from the other checks; an optional launch source for the commit | the stop | — |
| **[tools]** `…/src/agent-execution/services/agent-run-service.ts` | File | Modify | service | `updateSelection`, with the root's follow as after today's Save | the lane | — |
| **[tools]** `…/src/agent-collaboration/runtime-choice/runtime-choice.ts` | File | Modify | choice | `RuntimeChoiceError` carries its `problems`; its message stays word for word for `delegate_task` | — | — |
| **[tools]** `…/src/agent-collaboration/runtime-choice/runtime-choice-check.ts` | File | Modify | check | the two "delegate without runtime_model" hints move from the problem into the delegation message | — | — |
| **[tools]** `…/src/agent-collaboration/runtime-choice/runtime-choice-matching.ts` | File | Modify | matching | `choiceTargetOfTeamTree(tree, name)` | — | — |
| **[tools]** `…/src/agent-collaboration/collaborators/collaborator-admission.ts` | File | Modify | admission | `get choiceCheck()` beside `get policy()` | — | — |
| **[tools]** `…/src/agent-tools/task-delegation/runtime-model-input.ts` | File | Add | `runtime_model` | its schema for the model, its strict parsing (`__proto__` guard, a member's name in each problem) | delegation words | — |
| **[tools]** `…/src/agent-tools/task-delegation/{task-delegation-tool-input-parsers, task-delegation-tool-parameter-schemas}.ts` | Files | Modify | `delegate_task` | read `runtime-model-input.ts` | — | their private copies |
| **[tools]** `…/src/agent-tools/delegated-agents/agent-status-contract.ts`, `agent-runtime-model-contract.ts` | Files | Add | contracts | the three names, descriptions, parameter schemas, parsing, answers and refusal texts; the functions both entries call; the process service setter | rules | — |
| **[tools]** `…/src/agent-tools/delegated-agents/delegated-agents-tools.ts`, `register-delegated-agents-tools.ts` | Files | Add | AutoByteus entry | the three bound tools; registration for the tool picker | — | — |
| **[tools]** `…/src/agent-tools/mcp/providers/delegated-agents-mcp-adapter-provider.ts`, `default-agent-tool-mcp-adapter-providers.ts` | Files | Add / Modify | MCP entry | the three adapters; available with a member context, caller from `capabilities.taskDelegation` | — | — |
| **[tools]** `…/src/agent-execution/backends/autobyteus/autobyteus-agent-tool-resolver.ts`, `…/src/startup/agent-tool-loader.ts` | Files | Modify | wiring | the bound creation with the member context; one loader entry | — | — |
| **[tools]** `…/src/agent-work-journal/rendering/platform/discovery-tool-converters.ts` | File | Modify | journal lines | "Get status of <name>"; "Get runtime and model of <name>"; "Change <agent, members or team> to <runtime> / <model>" | — | — |
| **[tools]** `…/src/compositions/{collaboration-composition, build-studio-server}.ts` | Files | Modify | composition root | create and pass the resolver; create `DelegatedAgentStatus` and `DelegatedRuntimeModel`, set and release them | — | — |
| **[tools]** `autobyteus-server-ts/docs/modules/{agent_tools, agent_tools_mcp_server, agent_communication}.md` | Files | Modify | docs | the three tools, who may use them, what the change stops | — | — |
| `autobyteus-server-ts/docs/modules/agent_team_execution.md` | File | Modify | docs | member stop; "a Save changes only what is stopped", `mayStop`; the live Save under the members' fences; **[tools]** the whole-Team change in one transition | — | — |
| `autobyteus-server-ts/docs/modules/run_history.md` (:72, :192, :264), `agent_communication.md` (:670) | Files | Modify | docs | the renamed `updateTeamRunSelections` | — | the old name |
| `autobyteus-web/graphql/mutations/agentTeamRunMutations.ts`, `generated/graphql.ts`, `demo/graphql/operations.ts`, `demo/graphql/runControl.ts` | Files | Modify | operations | rename; `stopTeamRunMember` | — | old operation |
| `…/services/runConfigEditing/existingRunModelConfigMutationClient.ts` | File | Modify | client | the renamed `updateTeamRunSelections` | — | — |
| `…/services/runConfigEditing/existingTeamModelConfigDraft.ts` | File | Modify | Team draft | every member follows; build from a tree or launches; `teamChangeConfirmation` | dialog | the link computation for Teams |
| `…/services/runConfigEditing/existingHierarchicalModelConfigDraft.ts` | File | Keep | Org rule | — | — | — |
| `…/services/runConfigEditing/delegatedLaunchSelectionClient.ts` | File | Modify | copy client | one Team Save per copy (no member stop here: that is `agentTeamRunStore.stopTeamRunMember`) | — | per-row Team Save |
| `…/stores/existingRunConfigStore.ts` | File | Modify | store | member scopes of a live Team editable; the Team scope only when stopped; `canSave` by DS-007; Save → DS-005; `teamChange` state with `confirmTeamChange` / `cancelTeamChange`, cleared when the Team goes live; `RUN_ACTIVE` keeps the edit; `resetMember`; the phone uses it for copies too | following rule; confirmation lists | the blanket `draft.isActive` lock for Teams |
| `…/stores/delegatedLaunchDraftStore.ts` | File | Modify | copy store | Team draft per copy; one Save per copy taking `{index,total}` and returning `saved/cancelled/refused`; DS-005 with the same `teamChange` state and actions (one copy at a time); `resetMember`; `stop(root, reference)`, where a reference with a member stops that member and one without stops the copy. Callers: `ExistingRunConfigEditor`, `delegatedLaunchRows`, and `components/workspace/history/DelegatedStopButton.vue:31` (copy reference, unchanged behaviour, A-55). Its "running" refusal for Team copies follows DS-007 | following rule; confirmation lists | per-target Team choices |
| `…/stores/agentTeamRunStore.ts` | File | Modify | store | **the one** `stopTeamRunMember(teamRunId, memberRunId)` client function (GraphQL op in `agentTeamRunMutations.ts`). Its callers: `useRunStopAction` (`team_member`) and `delegatedLaunchDraftStore.stop` (copy member) | — | — |
| `…/utils/runSettings/delegatedLaunchRows.ts` | File | Modify | rows | member: own liveness, stop ref, `teamScopeEditable`, values from the Team draft; drop the copy's "Team default" line and source labels (DC-12) | following rule | `draftLaunch` Team rule |
| `…/utils/runSettings/runMemberTree.ts` | File | Modify | node type | `stop` with `{teamRunId, memberRunId}` | — | — |
| `…/utils/runSettings/teamScopeEditable.ts` | File | Add | editability | DS-007 | — | three inline locks |
| `…/composables/runSettings/useRunStopAction.ts` | File | Modify | stop action | `team_member`; labels | — | — |
| `…/components/run-settings/ExistingRunSettings.vue` | File | Modify | desktop Settings view | the stop by view (`headerStop` from `useRunStopAction`: `team_member` in "This agent", `team` in the Team view); the notes from `teamScopeEditable.lock` (member and Team, DC-14, DC-15) and the failed stop; the applies-to-all note under the Team card; members with dots and preview; opens `TeamChangeConfirmDialog` from the store's `teamChange`; forwards Reset (UIS-001, UIS-002); while Save is off for a started member or Team the Save bar shows only "Unsaved changes" (DC-13, VIS-006, VIS-024); when only members changed, the Save bar and the saved text name them (DC-16) | following, confirmation lists, locks | the Team terminate in "This agent" |
| `autobyteus-web/components/workspace/config/ExistingRunConfigEditor.vue` | File | Modify | container; the one-Save orchestrator (SR-064) | wires the stores' `teamChange`, `confirmTeamChange`, `cancelTeamChange`, `resetMember` and member statuses to the view; the several-Teams sequence (DS-005 step 6) | following rule, confirmation lists | — |
| `…/components/run-settings/RunSubjectHeader.vue` | File | Modify | header | status `stopping` ("Stopping…", pulsing grey dot); name row `min-height 1.75rem` (DC-02); **one badge rule for a member and a Team** (DC-11, DC-17): the caller passes its activity (a member's, or `teamActivityOf`), and word and colours come from the app's one mapping, `agentActivityPresentation`: blue "Running", green "Idle", "Stopped", and background tasks as the dot shows them. Agent and Org runs keep their header as today | deciding the status | the emerald "Running" for a member or a Team |
| `…/components/run-settings/RunMembersSection.vue`, `RunMemberRow.vue` | Files | Modify | members list | a status dot per member (screen-reader text); the preview head in blue-700 when the member's draft differs from its saved setting; "Stopping…" while its stop runs (DC-04); current and preview lines use `settingSummary` (so a thinking- or option-only Team change still changes the preview) and wrap on narrow widths; desktop lines add the grey `· <approval>`; no source label for a following member, "Customized · …" for an own setting (DC-10, DC-12) | following | — |
| `…/components/run-settings/RunSubjectCard.vue` | File | Modify | member card | emits `reset` (DC-09, REQ-016); no "Team default" label: only an own setting reads "Customized", for a started Team and a copy alike (DC-12, VIS-014, VIS-015) | — | — |
| `…/components/run-settings/RunSettingsCard.vue` | File | **Keep (delivered by autobyteus-863)** | settings card | DC-08 / REQ-015 is already on personal (04ad2a2354, merge 13a824c19e: `drill-in` always, its `RunSettingsCard.modelMenu.spec.ts` and the docs line). This ticket takes it with its integration onto personal and does not repeat the edit; AC-023 is rechecked after integration | — | — |
| `…/components/run-settings/TeamChangeConfirmDialog.vue` | File | Add | desktop confirmation | UIS-003: title, lead / leadExcept, the one list, [Cancel] [Save] (DC-20), busy; the embedding dialog's focus and Escape | deciding the list | — |
| `…/components/mobile/views/MobileRunSettings.vue` | File | Modify | phone Settings | member lines use `settingSummary` and wrap (DC-10, VIS-105, VIS-106); "This agent \| Team settings" switch; Team subject row with "Stop <Team>", its badge and dot (DC-17); member subject with "Stop <member>"; the lock / failed / started notes for a member and for the Team; the applies-to-all note and members list; opens the sheet; Save returns after a Save without confirmation (UIS-004) | rules | "Stop run" on a member |
| `…/components/mobile/MobileSettingRowShell.vue` | File | Modify | phone row | the label of a switch that cannot be used is grey (DC-18, VIS-114) | — | — |
| `…/components/mobile/views/MobileTeamChangeSheet.vue` | File | Add | phone confirmation | UIS-005 on `MobileBottomSheet`: lead, the list, footer [Cancel] [Save] | deciding the list | — |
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
  - the live `RUN_ACTIVE` refusal for a **member** of an ordinary Team (it stays for the Team's own choice and for a live application Team);
  - the copy rule "Team row = default only";
  - the Teams' "linked at draft start";
  - per-row Team saves for copies;
  - the Team stop in a member's "This agent" header;
  - the old SSR-002 assertion.
- From this branch's unreleased step 4: named working members, their two GraphQL fields and two outcomes, and the quiet stop of an idle member on a Save from Settings.
- Compatibility wrappers kept: `None`.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `updateStoppedTeamRunSelections` (GraphQL, service, client) | Live Teams save too | `updateTeamRunSelections` | Clean cut (rule 9) |
| `planStoppedTeamLaunchSave` / `team-run-delegated-launch-plan.ts` | Serves live too | `planTeamLaunchSave` / `team-launch-save-plan.ts` | — |
| Manager's blanket live `RUN_ACTIVE` branch (:345-347) | A live Team saves its stopped members | the DS-003 routing table | Application refusal stays |
| `fixedAndConfigEqual` link in `existingTeamModelConfigDraft.ts:23-47` | Every member follows | `linkedToParentAtDraftStart: true` | Org draft keeps its rule |
| `draftLaunch`'s Team rule; per-target Team choices | One rule | Team draft per copy | — |
| `delegatedLaunchDraftStore.save`'s "running" refusal for a whole Team copy | A live copy saves its stopped members | DS-007; the node's `RUN_ACTIVE` | Kept for agent copies |
| `headerStop`'s Team terminate in "This agent" (`ExistingRunSettings.vue:258-266`) | REQ-002, REQ-007 | member stop; Team stop in the Team view | — |
| `mobile.settings.stopRun` on a Team member | Replaced | the member stop's words | Agent runs keep "Stop run" |
| SSR-002's old assertion | Rule reversed | rewritten SSR-002 | Closes 832 |
| inline mapping in `team-member-runtime-switch.ts:55-56` | Shared | `memberSelectionOf` | — |
| Step 4: `stopWorkingMemberAddresses`, `workingMemberAddresses`, `MEMBERS_WORKING`, `MEMBER_STOP_FAILED` | Settings never stops anyone (DEC-017) | `mayStop`; **[tools]** `runningMemberAddresses`, `stopped`, `MEMBERS_RUNNING`, `STOP_FAILED` | Never released |
| **[tools]** `TaskDelegation`'s private ownership checks; the parser's private `RuntimeModelSchema`, `choiceIssue`, and the schema file's `runtimeModel` | A second reader | `DelegatedRunResolver`; `runtime-model-input.ts` | Moved, not copied |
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
| Live Save | `RootTeamRun.saveLaunches` runs `TeamLaunchSave`; it holds the changed members' activation fences (address order) around the check, the commit and the swap | relying on the gate (it does not serialize) | The fences close the window in which a teammate's message would start a member on its old launch (A-48) |
| What a Save may stop | the resolver passes `mayStop: "none"`; the tool passes `"idle"` or `"all"` | an optional field whose absence means "stop idle members" | Cases 6 and 9: what may be stopped is said, not left out |
| **[tools]** Stop, then change | the tool passes the change once; the node validates, stops, writes | the tool calls a stop, then a Save | One sequence, one owner (Case 4) |
| **[tools]** A refusal an agent can act on | "Not changed: implementation_engineer is running … call again with stop_if_running true to stop it now." | "MEMBERS_RUNNING" | The agent reads only the text |
| Following | the Team draft sets every member unless directly edited; rows read it | rows computing member values from the Team row | One rule (Case 11) |
| Confirmation | `teamChangeConfirmation` → `null` → save at once | a dialog on every Team Save | DEC-008, DEC-010 |
| "Already stopped" | an explicit accepted branch | relying on `releaseRuntime` finding nothing | Case 6 |

## Change / Refactor Sequence

Steps 1 to 3 are built and committed (5d46c4005f, 65af8eb7f3). V-1 was red; the handle now publishes `offline`.

1. **V-1 red test:** a member `stop` on a live 3-member Team (fake runtime) publishes b's `offline`; a and c are unchanged; the Team is active.
2. **The member stop on the node:**
   - the command;
   - the manager case;
   - the root branch;
   - `TeamRunService.stopTeamRunMember`;
   - the resolver.
   - Units: AC-008; the application refusal; AC-015 (restore on a teammate's message).
3. **The plan rename:** it returns targets. The stopped-Save tests stay green.
4. **The Save on the node** (finishes step 4's uncommitted work): the manager's routing table; `TeamLaunchSave` with `mayStop`; the stopped Save in its own file; the launch source as an input; Team editability; the GraphQL rename. Units:
   - AC-011: a stopped member saved while the Team is live;
   - a changed member that runs, idle or working, from Settings → `RUN_ACTIVE`, nothing changed (QR-002);
   - AC-018: a `/` patch on a live Team from Settings → `RUN_ACTIVE`, nothing changed;
   - the Team resume config (through `StudioRunModelConfigService`): a live ordinary Team is editable; a stopped application Team is editable; a live application Team is `RUN_ACTIVE` (AR-007);
   - a commit failure after the live commit started fails-stops;
   - **the race of AR-001 (MP-001):** a delivery to a changed stopped member during the Save waits on the fence and then activates on the new launch; `replaceSelection` never throws; tree and handle agree;
   - two concurrent Saves over overlapping members do not deadlock (address order).
5. **`memberSelectionOf`;** the switch's tests stay green.

   **[tools]** 5a–5c come next (DEC-016: the founder needs them first; they need no screen):
   - **5a. The stops in a Save,** `idle` and `all`: for members, for the Team in the manager's transition, and for an individual agent in its lane; `stopped` in the result; the Team's end recorded. Units: nothing is stopped when the choice is invalid or unchanged; with `idle` an idle one is stopped and saved, a running one refuses, is named and works on, and an idle one beside it is not stopped; with `all` the running one is stopped, saved and reported as interrupted; the other members' turns go on; a failed stop saves nothing; a message that arrives during the change waits and starts the run on the new choice (Team, member, individual agent); a failed write after the stop still records the stop.
   - **5b. `DelegatedRunResolver` and `runtime-model-input.ts`:** pure moves; `delegate_task`'s tests stay green with their texts unchanged.
   - Also in 5a: **two Teams related by delegation**, each changed with `stop_if_running` at the same time (ARCH-REV-004 residual risk): both finish, neither waits on the other's transition; and the catalog's "terminated" record of a whole-Team change followed by a restore by a waiting message ends as restored.
   - **5c. `runOwnActivity`, `delegatedRunStatusOf`, `DelegatedAgentStatus`, `DelegatedRuntimeModel` and the three tools** on the AutoByteus runtime and over MCP. Units: AC-027…AC-033, AC-035…AC-038, with the same answers from both entries; `runOwnStatus`'s tests stay green; `delegatedRunStatusOf` for each precedence case, background after an error included.
   - **5d. The manager's definition (REQ-021, DEC-020, SR-018):** in a new `autobyteus-agents` worktree on branch `codex/autobyteus-729-manager-tools` from main baa75f0, never in the main checkout: `agents/project-task-manager/agent-config.json` gains the three tools and `list_available_agent_runtimes`; its skill gets REQ-021's instructions (change only when asked; when something runs, ask wait or stop; message whoever was cut off; before resuming a stopped Team, show each member's runtime, model and effort and get a yes). Not merged before the founder's yes. AC-034 runs against it on the isolated instance.

6. **The web Team draft:** every member follows; built from launches; `teamChangeConfirmation`. Units: AC-016, AC-017, AC-022 logic.
7. **The stores:** `existingRunConfigStore`, `delegatedLaunchDraftStore`, `teamScopeEditable`, `useRunStopAction` `team_member`. Units:
   - the DS-007 table for the Team and for a member, live and stopped, edited and not;
   - `canSave`: off for a Team-level edit while the Team is live; for a member-only edit it follows those members, also when the Team started again (DC-19);
   - the Team goes live while the confirmation is open: it closes, the edit stays (TR-010);
   - the several-Teams sequence: order, title "(k of n)", Cancel or a refusal stops the rest (AR-004, AC-026);
   - after a member stop, `reloadCanonical()` keeps the unsaved edits of other scopes.
8. **The views per the approved Product UI** (`ui-ux-spec.md`; check each against its VIS reference, except the left side):
   - header, badge and stop (DC-01, DC-02, DC-11, DC-17);
   - notes and locks (DC-03, DC-06, DC-14, DC-15), phone labels (DC-18);
   - the Team view with note, dots and preview (DC-04, DC-10, DC-12), the Save bar's texts (DC-13, DC-16, DC-19);
   - desktop dialog and phone sheet (DC-05, DC-20), VIS-009, 010, 016, 107, 113;
   - phone switch (DC-07);
   - member Reset (DC-09);
   - started again, idle Team, locked row: VIS-006, 024, 025, 026, 114;
   - texts in en and zh-CN.
   - DC-08 is not rebuilt: it comes from autobyteus-863 (04ad2a2354, on personal), and AC-023 is rechecked.
   - Web unit tests: AC-012, 013, 014, 018, 020, 022, 024, 025 and the keyboard rule.

9. **Probes on the isolated instance** (TESTING.md; one heavy job at a time):
   - SSR-002 rewritten (AC-017; report for autobyteus-832);
   - AC-008, 009, 011, 018, 019;
   - phone AC-010, 020;
   - DEC-005 shown to the founder (AC-015);
   - **[tools]** one case on a test node with a delegated Team and a delegated agent: AC-028, AC-030, AC-035; AC-034 after the manager's definition has the tools.
10. **Docs** (AC-021); `git grep` for the removed names.

## Key Tradeoffs

- **A Save from Settings stops nothing, not even an idle member.** SR-007 let it stop an idle member quietly. That was a second rule behind a screen that says "stop it to change it". A member that a message just started and that is idle again is refused; the screen shows it started again.
- **[tools] The change tool stops inside the Save, and cuts work off only with `stop_if_running`** (founder, 2026-12-21). A stop as a separate tool before the Save would leave a gap in which a teammate's message, likely in a working Team, starts the member again on the old choice; and a choice the Save refuses would have ended a turn for nothing. The permission stays although the agent can read the status first: the status can change between the two calls, and an agent can forget to look.
- **[tools] A whole-Team change is refused when any member runs,** also one whose setting would not change: the Team stops as one.
- **[tools] Three tools with one job each,** not one read of everything: the status is asked for also without a change ("is the team still working?").
- **[tools] No tool that only stops.** What the founder asked for is to change. Stopping without a change stays with the person (Settings) and with closing the Task. It can be added later without touching the three tools.
- **[tools] The individual agent's Settings Save keeps its own entry** (`updateStoppedAgentRunSelection`), not `updateSelection` with `none` (ARCH-REV-004's suggestion). Folding it in would change the agent run's Settings path, which this ticket leaves alone; the tool's entry refuses `none`, so the two cannot be mixed up.
- **What a Save stopped stays stopped when the Save then fails.** It resumes on its next message (UC-011). Undoing the stops would need a restart path the product lacks; the answer says what was stopped.

## Risks

- The copy store refactor may touch row keys. The rows keep their tree keys (CR-461-095).
- A Team copy whose members are all stopped idles out (A-28), and its Team stop then disappears. This is correct.
- A UI detail found unbuildable in implementation returns here and to the Product Team; it is not changed in the view alone.
- **[tools]** Only the chat that delegated an agent or a team can change it (DEC-015). After the founder opens a new manager chat, that one cannot. The refusal says so; he changes it in Settings.
- **[tools]** A whole-Team stop waits for the members' turns to be interrupted; a slow runtime makes the tool call slow. It is the same wait as "Stop <Team>".

## Design Walk (Mandatory)

The walks of SR-003 to SR-007 that still apply are kept in short; the SR-014 walks follow the text above step by step.

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-002 (started Team); already stopped / application Team / Team not live | Pass | Built; `RUN_NOT_ACTIVE` is explicit |
| UC-003 (desktop copy) | Pass | Copy member rows have the member stop ref and their own liveness |
| UC-004: Save, model unavailable | Pass | — |
| UC-004: b started again before Save, works or is idle again | Fixed (SR-014) | An idle b would have been stopped quietly by the Save although the screen says "stop it": Settings' Save refuses it |
| UC-004: a message arrives during the Save (MP-001) | Pass | The fences hold it; it starts b on the new launch |
| UC-005; UC-006 (all members stopped) | Pass | The lock and the Team stop follow liveness; the badge says "Idle" |
| UC-007 with and without own settings; preview; "except" lead | Pass | — |
| UC-008: open, locked; stop; change; save | Pass | — |
| UC-008: the Team starts again with an edit, with the confirmation open, and in the moment of the Save | Fixed (SR-014) | The dialog had no end when the Team started: `teamChange` clears when the Team goes live, and on `RUN_ACTIVE` |
| UC-008: only members edited, the Team starts again (DC-19) | Fixed (SR-014) | "Save off while live" was too broad: one `canSave` rule asks each edited scope |
| UC-009: Cancel / Escape; several Teams; a refusal on Team k | Pass | — |
| UC-010, UC-011, UC-012 (phone uses `existingRunConfigStore` for copies) | Pass | — |
| UC-010: Reset of an own setting | Pass | — |
| UC-001, 013, 014 (passing through) | Pass | UC-014's badge change is in the Settings header only; the run list already shows Idle |
| Two Saves at once; Save with the switch; Save with root shutdown | Pass | Fences in address order; the root lock's work never waits on a fence (A-50) |
| Application Team: live, stopped (AR-007) | Pass | — |
| **[tools]** UC-018: an individual agent; a live and a stopped Team; a running background task; background work after a failed turn | Fixed (SR-016, SR-017) | The status alone said "idle" for background work, while the badge shows it as active; and the Team's word would have been a second fold: one read (`runOwnActivity`) and one rule (`delegatedRunStatusOf`) |
| **[tools]** UC-018 on a stopped agent | Fixed (SR-016) | `resolveAgentRun` would have started it: only the live run is read |
| **[tools]** UC-015: an individual agent; a live and a stopped Team | Pass | — |
| **[tools]** All: a user's run, the caller's own, another agent's, another node's, a deleted run, an ID of the wrong kind | Fixed | `resolve` gave the last delegation but not whose it is: `ownRun` compares `delegatorAgentRunId`; the texts name the reason |
| **[tools]** All: a member's or the coordinator's own run ID | Fixed (SR-015) | A member other than the coordinator got "not one of your task agents", which is untrue for the reader: it is told the team ID and member name |
| **[tools]** UC-016: one idle and one stopped member named, live Team; a stopped Team; a stopped or idle agent | Pass | Saved; the others are not in the change |
| **[tools]** UC-016: one running and one idle member named | Pass | Refused with the running one; the idle one's prepared stop is cancelled |
| **[tools]** UC-016: status read as idle, then a message arrives, then the update | Pass | The quiet stop sees the work: refused and named |
| **[tools]** UC-016: whole Team, all idle, a message arrives at that moment | Fixed | The quiet stop can fail while no member shows as running: an empty list has its own text, "try again" |
| **[tools]** UC-017: whole Team; a message arrives between the stop and the write | Pass | It waits in the root transition (A-57), then restores on the new choice |
| **[tools]** UC-016/017: an individual agent; a message arrives meanwhile | Pass (SR-015) | Its activation waits in the lane (A-67). Neither stop takes the lane, so it does not wait for itself |
| **[tools]** UC-016/017: an individual agent that is just starting | Pass | The start holds the lane; the Save runs after it |
| **[tools]** UC-016: an invalid choice; `members` for an individual agent; the saved choice again | Pass | Decided before anything stops |
| **[tools]** UC-017: the stop fails; the write fails after the stop | Fixed | The answer did not say who was cut off: `interrupted` is in every answer |
| **[tools]** UC-016/017: the Team's end in the run list | Fixed | A stop inside the manager would not have been recorded: `TeamRunService.updateSelections` records it. An individual agent's is recorded in its lane |
| **[tools]** UC-016: Settings is open on that run in the app | Pass | `launchSaved` reloads it; an unsaved edit there follows autobyteus-646's "changed under the edit" |
| **[tools]** The caller is itself a task agent | Pass | It may change runs it delegated; itself and its own Team are refused |
| **[tools]** AutoByteus runtime, MCP runtimes, an application host | Pass | One contract; "not available on this server" on the last |
| Overlap check | Pass | 3 passes |
| Dependencies used by spine steps | Pass | — |
| Inventory covers the area | Pass | View rows mapped to UIS-001…UIS-005 and DC-01…DC-20 |

## Guidance For Implementation

- Read this spec again before resuming: SR-010 to SR-016 changed step 4 and the views since the build was paused. "Changed since the reviewed design" lists it.
- What of the uncommitted step 4 stays: `TeamLaunchSave`'s order, fences, commit and swap; the manager's live / stopped routing; the rename; `teamRunModelConfigEditability`. The quiet stop and its `offline` (`configured-agent-execution-handle.ts` and its test) stay for `idle` (5a). What changes: named members → `mayStop`, with `none` for Settings; the two GraphQL fields and the two outcomes go; the launch source becomes an input; the stopped Save moves to its own file.
- TESTING.md, DESIGN.md, RELEASE.md and GLOSSARY.md changed with the rebase of 2026-12-21: read them again.
- Reproduction: `evidence/repro/team-member-stop-repro.mjs` (R3, today's Team-wide stop). Add a member-stop step after the fix; run under `env -i` on the isolated instance.
- DC-08 is already on this base; do not repeat it, only recheck AC-023.
- Every member stop and live Save is admitted by the root's gate (for shutdown draining); never call a handle from a service.
- The gate does not serialize. The live Save serializes each changed member with its activation fence, in address order, taken before the root lock.
- **[tools]** `delegate_task`'s texts must stay word for word.
- Isolated instance and test data only; one heavy job at a time.
