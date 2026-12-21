# Investigation Notes — autobyteus-729

## Investigation Meta

- Package identifier: `team-member-stop-729`
- Request / ticket: autobyteus-729 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`): "Stop on a Team member seems to stop the WHOLE Team, not just that member"
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729`
- Repository mode: `Git`
- Task worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729`, `codex/autobyteus-729-team-member-stop`
- Resolved base remote / branch / revision: `origin/personal` @ `130b3056fa` (fetched 2026-12-04 05:16)
- Finalization target remote / branch: `origin/personal` (merge only on the PM's merge go; no release)
- Bootstrap result: worktree created from `origin/personal` 130b3056fa
- Bootstrap blocker: None
- Current solution revision ID: `SR-001`
- Authorities read (requirements reading gate; 2026-12-04): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`; TESTING.md "Machine load"; global memory founder rules; my lessons L1–L9
- Investigation status: reproduction done (see Runtime findings); requirements Ready for Approval (one `Needs user` decision)

## Initial Request And Clarifications

- Original request (founder, 2026-12-04 ~05:12, phone, docker-8001): "I feel currently the stop button stop the whole team not individual, please ask the software engineering team to find out". Screenshot: the phone run list with the delegated Team "job application team" (under a Project Task Manager run), its member "job application agent" selected with the blue running dot, the two other members grey.
- Clarifications: he did not say which stop he pressed. The PM's note (2026-12-04): reproduce first; say in plain words which control did what; check beta.8 (his node) and current personal; red test first; extend the stop probe with a three-member case; rule files only with the founder's yes; do not read his run.
- User-supplied facts: node docker-8001 runs beta.8 (`v1.5.15-beta.8`, `0aa999bdc2`), which serves the phone web.
- Initial ambiguity: which control; whether anything on the server cascades.

## Product And Domain Understanding

- Product area: stopping work in a Team run, on the phone and the desktop.
- Two kinds of "stop" exist:
  1. **The composer's Stop** ("Stop generation", the square button where Send is): ends the current turn of the agent the conversation shows. The run stays live; the agent waits for the next message.
  2. **The run's stop** (the small red square icon): ends the run. For a Team it ends the whole Team run, all members ("Terminate team"); the run can be resumed by a message.
- Grey dot = offline (not started or stopped); green = idle (live, waiting); blue pulsing = running (`utils/agentActivityPresentation.ts`). In the screenshot the two grey members had not started (a Team starts a member at its first message).

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-04 | User | Task screenshot `ctx_15208bfda73c__12.jpg` | What he saw | Delegated Team under a PTM run; member "job application agent" selected and running; b, c grey (offline) | Which screen he pressed on is not shown |
| 2026-12-04 | Code | `autobyteus-web/components/agentInput/AgentUserInputTextArea.vue:318` handleStop → `composables/agentInput/useComposerTarget.ts:78` → `stores/activeContextStore.ts:256` | Composer Stop path | Calls the active target's `interaction.interrupt()` | — |
| 2026-12-04 | Code | `stores/activeContextStore.ts:96-120` (Team view), `stores/agentRunCollaborationStore.ts:218` childTargetFor + `stores/delegatedRunsStore.ts:139-150` (a delegated Team's member) | Which member the Stop names | Both build the member target from the member the view shows (`context.state.runId` / `subject.agentRunId`) → `agentTeamRunStore.interruptFocusedMemberGeneration({teamRunId, agentRunId})` | — |
| 2026-12-04 | Code | `services/agentStreaming/TeamStreamingService.ts:170` | Wire | Sends `INTERRUPT_GENERATION {command_id, agent_run_id}` on that Team's `/ws/agent-team/<id>` | — |
| 2026-12-04 | Code | server `services/agent-streaming/agent-team-stream-handler.ts:131,154-176`, `team-interrupt-generation-command-handler.ts`, `agent-team-execution/local/flat-team-execution-manager.ts:124-133` → `flat-team-agent-execution-handle.ts:78` → `agent-execution/domain/agent-run.ts:309` → `agent-run-interrupt-state.ts` | Server effect | One member's `AgentRun.interrupt()`; no Team-level action; the interrupt state is per run | Reproduce |
| 2026-12-04 | Code | `components/mobile/views/MobileRunSettings.vue:10-27,153-161`, `utils/mobile/mobileRunSettingsScope.ts`, `composables/runSettings/useRunStopAction.ts` | Phone Settings stop | The screen's first line shows the **member's** name, "Running · in <Team>", and a red stop icon (accessible name "Stop run", no visible text, one tap, no confirmation). For a Team member the stop subject is `{kind:'team', teamRunId}` → `agentTeamRunStore.terminateTeamRun` → `TerminateAgentTeamRun`: the **whole Team**. Shown whenever the Team run is live (`draft.isActive`), also when this member is idle or not started | Wording / placement |
| 2026-12-04 | Code | `components/run-settings/ExistingRunSettings.vue:5-17,243-266`, `components/workspace/config/ExistingRunConfigEditor.vue:170-177` | Desktop Settings stop | With a member open, the header shows the **member's** name (`headerName = cardNode.name`) with the red stop icon right after it; its tooltip says "Terminate team" (a standalone Team) or "Stop <Team name>" (a delegated Team copy, `runSettings.delegated.stop`); it stops the whole Team | Wording / placement |
| 2026-12-04 | Code | `components/runList/RunListRow.vue:66-79,210-217`, `RunListRowActions.vue` | Desktop run list | The Team row's stop: "Terminate team", whole Team. Member rows have no stop | — |
| 2026-12-04 | Code | `components/workspace/history/WorkspaceDelegatedRunRow.vue:172-181,327-332`, `DelegatedStopButton.vue` | Delegated rows (desktop tree under the PTM) | Only a Task agent row and a task Team row get a stop ("Stop <name>"); a member of a Team copy has none ("A copy itself, never one member of a Team copy") | — |
| 2026-12-04 | Code | `components/mobile/runList/*.vue` (grep for stop) | Phone run list | No stop control on the phone's run list | — |
| 2026-12-04 | Doc | `tickets/done/phone-run-model-runtime-458/requirements-doc.md` REQ-008, DEC-003, DEC-004; `tickets/done/phone-settings-every-run-522/requirements-doc.md` REQ-003, DEC-002 | Why the Settings stop stops the Team | Approved: "For a Team or Org member the stop stops the Team or Org run, as on the desktop"; one tap, no confirmation (founder, DEC-003); shown for every live run (DEC-004); a task team member's stop stops the task team's run (522 DEC-002). Reason: the node changes runtime/model only on a stopped run | The behavior is by design; its wording next to the member's name is what misleads |
| 2026-12-04 | Code | server `agent-execution/services/agent-run-manager.ts:287`, `agent-run-service.ts:144` | Is there a "stop one member" operation? | `terminateAgentRun` stops standalone runs (and peers); no operation ends one member of a live Team. A member's only own stop is the interrupt (its turn) | A per-member terminate would be new server behavior |
| 2026-12-04 | Command | `git diff v1.5.15-beta.8 HEAD -- <the stop files above>` | beta.8 vs personal | `MobileRunSettings.vue`, `mobileRunSettingsScope.ts`, `useRunStopAction.ts`, `ExistingRunSettings.vue`, `WorkspaceDelegatedRunRow.vue`, `DelegatedStopButton.vue`: no change. `delegatedRunsStore.ts`/`agentTeamRunStore.ts`/`TeamStreamingService.ts`: 688 Part B changes (member conversation from the member's stream; tool approval names the member); `interrupt: () => teams.interruptFocusedMemberGeneration(member)` identical in both. Server interrupt path: refactors only | beta.8 behaves as personal for every stop (Read) |
| 2026-12-04 | Code | `autobyteus-server-ts/src/agent-execution/backends/antigravity/backend/agy-agent-run-backend.ts:136-148` | Runtime-specific result of a Stop | On AGY a Stop also ends the member's CLI process (`active=false`, phase `error`): the member shows **offline (grey)** after its Stop, and its next message restores it. Codex/Claude/native: the member stays live and goes idle (green) | Explains how one member's Stop can make the whole Team look stopped |

| 2026-12-04 | Code | `autobyteus-collaboration-stream-contracts/src/team-aggregate-status.ts:27` `foldTeamAggregateStatus`; server `agent-collaboration/execution/run-status-service.ts:142`; web `utils/workspaceTeamAggregateStatus.ts`, `components/workspace/history/workspaceHistoryTeamBranchStatus.ts` `teamRunStatus` | The Team row's dot | A Team's own status is the highest of its members' statuses only (offline < idle < error < initializing < running); a live Team whose members are all offline shows **offline**, like a stopped Team (also a live Team before its first message) | DEC-004 |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | The composer's Stop in a Team member's conversation (standalone Team or a delegated Team copy; phone and desktop) | Press Stop → one `INTERRUPT_GENERATION` for the member the view shows → that member's turn ends | Only that member's turn ends; the other members and the Team run are untouched | Code (rows above); Reproduced R1/R2 | High |
| BEH-002 | User | The phone's Settings (⋮ → Settings) with a Team member open, Team live | Red stop icon next to the member's name, "Stop run", one tap → `TerminateAgentTeamRun` | The whole Team run ends: every member offline, the Team stopped | Code; Reproduced R3 | High |
| BEH-003 | User | The desktop's run Settings with a Team member open | Red stop icon right after the member's name; tooltip "Terminate team" / "Stop <Team>"; one click | The whole Team run (or the whole Team copy) ends | Code | High (Read) |
| BEH-004 | User | Desktop run list: Team row stop ("Terminate team"); a Team copy row's stop ("Stop <Team>") | One click | The whole Team ends; member rows have no stop | Code | High (Read) |
| BEH-005 | System | A Stop on an AGY member | The member's process ends with the turn | That member shows offline; when the others never started, every dot is grey and the Team row shows offline | Code; Reproduced R2 (AGY) | High |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `autobyteus-web/components/mobile/views/MobileRunSettings.vue` | Phone Settings: subject line (member name + status "· in <Team>") with the run's stop icon | The control that most plausibly produced the report; change its wording/placement | Show what it stops, by name, in visible text |
| `autobyteus-web/composables/runSettings/useRunStopAction.ts` | Label per run kind ("Terminate run"/"Terminate team"/"Stop Agent Org") and the terminate call | Already has the right per-kind label; the phone ignores it (uses `mobile.settings.stopRun`) | Reuse its label owner |
| `autobyteus-web/components/run-settings/ExistingRunSettings.vue` | Desktop Settings header: subject's name + stop icon whose label names the Team | Same ambiguity on the desktop (icon after the member's name, label only in the tooltip) | Same fix shape |
| `autobyteus-web/components/agentInput/*` composer Stop | Member-only interrupt | Preserve | — |
| `autobyteus-web/tests/e2e/stop-generation-probe.mjs` | Stop probe on a 2-member Team (coordinator only) | Extend: 3-member Team, prove only that member stopped | Implementation |

## Runtime, Probe, Or Reproduction Findings

Isolated node built from this worktree (`origin/personal` 130b3056fa; `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts prepare:source && build`), temp data root and HOME, test data only, started under `env -i PATH HOME=<mktemp> TMPDIR`. Three-member Team `Stop Three` (a = coordinator, b, c), a fresh Team run per case; "working" = each member holds a scripted turn (`HOLD_TURN`). The script sends exactly what the app's controls send (mapping Read in the Source Log). Live = `/ws/run-status`; stored = `listWorkspaceRunHistory`. Recorded 2.5 s after each press. 2026-12-04 04:26 (AGY) and 04:29 (Codex) UTC.

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact |
| --- | --- | --- | --- | --- | --- |
| repro R1, scripted AGY (`agy-failure-cli.mjs`) | Composer Stop on a; a, b, c working | Answer `accepted`. Live after: a **offline**, b running, c running, Team running. Stored: Team active, not terminated; /a offline, /b running, /c running | Reproduced | Only a stopped (REQ-001 holds today) | `evidence/repro/evidence-antigravity_cli.json` |
| repro R2, AGY | Composer Stop on a; only a working (b, c never started: the screenshot's state) | Live after: a, b, c **offline**, Team **offline** (grey). Stored: Team **active**, not terminated | Reproduced | The Team looks stopped though it runs (DEC-004) | same |
| repro R3, AGY | Settings stop with a open (= `terminateAgentTeamRun`, the same call as "Terminate team" and a Team copy's "Stop <Team>"); a, b, c working | `success`. Live after: all offline, Team offline. Stored: Team **not active, terminated**; all offline | Reproduced | The whole Team stops: by design (458/522), wording misleads (REQ-002) | same |
| repro R1, scripted Codex (`codex-scripted-notification-cli.mjs`) | as R1 | a **idle**, b running, c running, Team running; stored the same | Reproduced | Only a stopped | `evidence/repro/evidence-codex_app_server.json` |
| repro R2, Codex | as R2 | a idle, b offline, c offline, Team **idle** (green); stored active | Reproduced | On Codex the Team does not look stopped | same |
| repro R3, Codex | as R3 | all offline, Team offline; stored terminated | Reproduced | as R3 AGY | same |
| `git diff v1.5.15-beta.8 HEAD` on the stop path (web: composer, Settings, run lists; server: team stream handler, interrupt handler, team execution, AgentRun, AGY backend, run-status service, the shared Team status fold) | beta.8 vs personal | No change to any stop's target or effect; differences are 688's last-activity times, input-row events and stream egress refactors | Read (not run on beta.8) | beta.8 behaves as personal for every stop | — |
| Read: phone/desktop run lists | Member rows | No stop on any member row (desktop: only a Team row / Team copy row; phone: none) | Read | Nothing to fix there | — |

Not covered by a run: a delegated Team copy under an agent run (its member's composer Stop goes through the same `interruptFocusedMemberGeneration` → the Team copy's own `/ws/agent-team/<id>`, Read in the Source Log); the browser clicks themselves (the probe extension, REQ-004, covers the composer on the desktop renderer).

- Temporary diagnostics: None.
- Reproduction for implementation to start from: `tickets/in-progress/team-member-stop-729/evidence/repro/team-member-stop-repro.mjs` (`node <it> --worktree <repo> --out <dir> --runtime antigravity_cli|codex_app_server`; needs `pnpm -C autobyteus-server-ts build`). It shows what each call does; the red tests for the wording are the web unit tests named in the design.

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Founder | Stopping one member must not stop the whole Team; he cannot tell which stop does what | His words + screenshot | Each stop must say what it stops; a member's stop stops only that member | Which button he pressed (not needed to fix; asked through the PM as optional) |
| Founder (458 DEC-003) | One tap, no confirmation for the Settings stop | Approved decision | A confirmation would change his decision: `Needs user` | — |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| Node rule "only a stopped run changes runtime/model" | 458 DEC-004; `studio-run-model-config-service.ts` | The Settings stop must stop the run that holds the member, i.e. the Team | 458/522 docs | — |

## Persisted Data And State Facts

- Affected stored or external subject: none (labels and placement only). No data contract change.

## Product Design Request Context

- Product Design request in the current input: `Not stated`.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/repro/team-member-stop-repro.mjs` | Solution Designer | Reproduction of each stop's effect on a 3-member Team | Investigation | REQ-001…003 | Current | Evidence, no approval |
| `evidence/repro/evidence-*.json`, `backend-*.log` | Solution Designer | Its results | Investigation | same | Current | Evidence |
| `product-design-request.md` | Solution Designer | The brief to the Product Team | UI | REQ-002, 006, 007, 009…014 | Delivered | — |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/` (`ui-ux-spec.md`, `visual-references/`, `product-ticket.md`, `design-review-notes.md`) | Product UI/UX Designer (externally owned) | The approved UI: journeys, surfaces, texts, references | UI | REQ-002, 006, 007, 009…016; AC-008…026 | Approved, final (design repo personal a2ce51a1; round 2 at 184c5aab) | Normative; round 1 approved in the founder's name by the Solution Designer, 2026-12-15; round 2 approved after the Solution Designer's UI review at the founder's request, 2026-12-16 |
| `ui-review-sd-round-2.md` (this ticket folder; a copy in the Product ticket folder) | Solution Designer | The UI review for consistency and flow: UIR-01…UIR-05, then the round-2 result "Approved" | UI | REQ-007, 011, 012, 016 | Closed | Review record, not normative (the spec's DC-10…DC-13 are) |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| U-001 | Unknown | Which stop the founder pressed | Decides whether the report is wording (Settings) or the AGY grey look (composer) | Not needed for the fix: both are covered. The PM may ask him; his run is not read | Open (optional) |
| U-002 | Unknown | The runtime of his Team | On AGY one member's Stop makes it grey | Not read (his data) | Open (optional) |

## Requirement Implications

- No server cascade: a member's composer Stop stops only that member on both runtimes (R1). Nothing to fix there; the probe extension (REQ-004) keeps it proved.
- Two ways the founder can see "the whole Team stopped":
  1. **The Settings stop** (⋮ → Settings on the phone; the Settings panel on the desktop) really stops the whole Team (R3), by an approved design, but it sits next to the member's name and says "Stop run" (phone) or only shows "Terminate team"/"Stop <Team>" as a tooltip (desktop) → REQ-002.
  2. **The composer's Stop on an AGY Team** whose other members have not started: every dot, the Team's included, turns grey (R2 AGY), although the Team still runs → DEC-004 (`Needs user`).
- The run lists offer no stop on a member row (desktop and phone): consistent with the Task's rule.

## Notes For Architecture Design

- REQ-002: the name of the run the stop stops comes from the loaded Settings draft (Team: `executionTree.root_team.team_definition_name`, as the desktop's `buildSavedRunMemberTree` names it, `utils/runSettings/runMemberTree.ts:383`; Org: `orgDefinitionName`, :416; a Team copy: its own Team draft on the phone, the group node's name on the desktop, `ExistingRunSettings.vue:261`).
- One label owner: `useRunStopAction` already owns the per-kind labels for both surfaces; the phone overrides it with `mobile.settings.stopRun`.
- DEC-004 option (b), if approved: one rule in `foldTeamAggregateStatus`'s caller for a live run (`run-status-service.ts:142`), not in each view.

## Architecture Investigation (design round, SR-002, 2026-12-04)

Read after the requirements were approved (SR-002). Base check: `origin/personal` moved from 130b3056fa to c4552efb5b; `git diff --stat 130b3056fa origin/personal` over every path this design touches shows no change (only `privateNetworkNodes` and `phoneConnectionWays` changed nearby).

| ID | Source | Observation | Design use |
| --- | --- | --- | --- |
| A-01 | `autobyteus-collaboration-stream-contracts/src/team-aggregate-status.ts:27-38` | `foldTeamAggregateStatus(statuses, authority)`: the highest member status, `offline` when none ranks higher; the one team status rule, shared by server and web | The new live-run rule goes beside it, in the same file |
| A-02 | `autobyteus-server-ts/src/agent-collaboration/execution/run-status-service.ts:139-145` | `RunStatusEntry.state`: an `agent` run → its agent's status; `agent_team` / `agent_org` → `foldTeamAggregateStatus(..., "live")` over its own agents. No notion of whether the run itself is live | Where the rule is applied for `/ws/run-status` |
| A-03 | same file `:218-245` (`startLocal`) | A local run is live when its root is registered: `registrations.resolve(root)` at start; `onRegistrationChanged(root, registered => …)` later (registered → observe; unregistered → `allOffline()`). `allOffline()` tells a state only through `set()`, i.e. only when a member's status changes (`:197-206`) | The entry keeps one `rootLive` flag from these two points and tells its state when it changes (an all-offline AGY Team's unregistration changes no member) |
| A-04 | same file `:249-262` (`startPeer`) | A peer run has no liveness signal: `RemoteRunSummaryEvent` holds `{nodeId, runId, reachable, title, statuses, launches}` | Peer Teams keep today's fold: FU-729-01 |
| A-05 | `autobyteus-server-ts/src/agent-collaboration/execution/task/task-run-control.ts:41-53` | `runOwnStatus`: an active team (`getActiveTeamRun` non-null) folds its leaf statuses with `foldTeamAggregateStatus(..., "live")`; `null` (offline) when not running. The Task page shows it | Same gap; the active branch uses the new rule |
| A-06 | `autobyteus-web` readers of `runStateOf({kind:'agent_team'}).status`: `useMobileRunTree.ts:81`, `WorkspaceTeamExecutionTree.vue:115`, `AgentRunTaskRows.vue:82`, `AgentOrgRunMemberTree.vue:152`, `workspaceHistoryTeamBranchStatus.ts:41` (`teamRunStatus`, used by `RunListRow.vue`, `mobileRunListRows.ts`), `runTreeDisplayRows.ts:87` | Every reader shows the value as a dot and status word; none decides liveness or a stop from it (liveness: `isActive`, `runStatus.isLive(agentRunId)`) | The meaning change reaches only displays; no reader changes |
| A-07 | `workspaceHistoryTeamBranchStatus.ts:46-47` `teamDefinitionGroupStatus` | A Team group row: the highest over its runs' own states (`resolveTeamStatus(..., true)`) | A group with a live idle run now reads idle, not offline: correct ("has a live run") |
| A-08 | `autobyteus-web/utils/workspaceTeamAggregateStatus.ts:23-30` `resolveTeamStatus(statuses, runAlive)`; callers `useMobileRunTree.ts:82` and `AgentOrgRunMemberTree.vue:158` (an Org's mounted Team, `runAlive` hard-coded `true`, also for a stopped Org), `teamDefinitionGroupStatus` | The web folds an Org's mounted Team from its members, with no liveness input; applying the live rule there would show a stopped Org's Team green | Not changed here: FU-729-02 (an Org's mounted Team needs its liveness from the node first) |
| A-09 | `WorkspaceTeamExecutionTree.vue:31,180-181` + `runTreeDisplayRows.ts:87` + `WorkspaceDelegatedRunRow.vue:266-268` | `displayRow.teamStatus ?? teamStatusOf(row)`: `teamStatus` is set for every Team row, so `teamBranchStatus` runs only for agent rows, where it returns `Offline` at once (`workspaceHistoryTeamBranchStatus.ts:25`) and the row shows `currentStatus` instead | Dead code outside the touched files: FU-729-03 |
| A-10 | `utils/runSettings/delegatedLaunchRows.ts:196,211` + `useDelegatedRunRows.ts:53` | A Team copy's `running` in Settings = any member `runStatus.isLive`; an AGY copy whose members were all stopped reads not running, so Settings offers no stop for it | Adjacent, not REQ-002's wording: FU-729-04 |
| A-11 | `components/mobile/views/MobileRunSettings.vue:10-29, 125-161`; `utils/mobile/mobileRunSettingsScope.ts` | Phone Settings: subject row (member's name + status) with the red icon button `mobile-run-settings-stop`, label `mobile.settings.stopRun`; `live = draft.isActive`; `stopSubject` by scope kind (`team` → the Team run, `agent_org` → the Org run); the draft (`useExistingRunConfigStore().draft`) is the run's `ExistingTeamRunModelConfigDraft` with `executionTree` (or the Org's) | The phone reads the run's name from the same draft |
| A-12 | `components/run-settings/ExistingRunSettings.vue:5-24, 232-266` | Desktop: `RunSubjectHeader` with `headerName = cardNode?.name ?? props.name`; `headerStop`: origin `member`/`root` → `props.stop.label` ("Terminate team" / "Stop Agent Org"), test id `existing-run-stop`; origin `delegated` → the subject's own stop or its group's (Team copy), label `runSettings.delegated.stop` with the owner's name, test id `run-member-stop`; the icon sits in the header's slot right after the name | The text form applies when the header shows a node other than the run the stop stops |
| A-13 | `utils/runSettings/runMemberTree.ts:339-347, 383, 416`; caller `ExistingRunConfigEditor.vue:222-231` | `buildSavedRunMemberTree` names a saved run: Team `tree.root_team.team_definition_name`, Org `tree.rootOrg.orgDefinitionName`; the desktop passes it as `name` | One exported name function, used by it and by the phone |
| A-14 | `runSettings.delegated.stop` / `.stopping` (`localization/messages/en/runSettings.ts:34-35`, `zh-CN/runSettings.ts:19-20`); used by `DelegatedStopButton.vue:34`, `RunMemberRow.vue:232`, `ExistingRunSettings.vue:265` | "Stop {{name}}" / "Stopping {{name}}…" under a `delegated` key; this ticket uses it for a member's own Team too | Renamed to a neutral key (one word, one meaning) |
| A-15 | `tests/e2e/stop-generation-probe.mjs:150-176, 210-230, 279` | The probe builds a 2-member AGY Team (`lead`, `mate`) through GraphQL and runs SGD-01…08 on an agent run and on the Team's coordinator; `open()` clicks the Team row (focuses the coordinator); `holdTurn` sends `HOLD_TURN` and waits for Stop; the page's sockets pass through the wire | SGD-09 adds a 3-member Team on the same stack; members are opened by their rows (`workspace-team-member-<teamRunId>-<address>`) |
| A-16 | `tests/e2e/mobile-every-run-settings-cases.mjs:91, 153-160, 199-215` (MSP-67, MSP-70) | The phone cases press `mobile-run-settings-stop` on a task team's member and assert it stops the task team | The test id stays on the stop control; MSP-67 gains the visible-text assertion |
| A-17 | `GLOSSARY.md:715-723` ("Busy run", "Background task running": "a Team shows its agents' sum, ranked busy > background > error > idle > offline") | The glossary's words stay true: "live run" is its word for a run that runs; offline still ranks last for a stopped run | No glossary change (none allowed this round) |

## SR-003 investigation (the founder's member stop, 2026-12-04)

| ID | Source | Observation | Use |
| --- | --- | --- | --- |
| A-18 | `autobyteus-server-ts/src/agent-team-execution/services/team-member-runtime-switch.ts:12-66`; `domain/root-team-run.ts:57,99,197` | autobyteus-646 R-11: one member of a live Team switches runtime automatically: `tryPrepareTerminationIfQuiescent()` → `commit().finish()` (that member stops; its handle stays registered), the committer writes only that member's launch into the Team tree, `control.replaceSelection(...)`, then a continue message activates it on the new launch; "the rest of the Team keeps running" | The member stop + member Save path exists internally (automatic only) |
| A-19 | `local/flat-team-agent-execution-handle.ts:117-134`; `agent-collaboration/execution/backends/configured-agent-execution-handle.ts:213-226` | Per member: `releaseRuntimeForUserStop()` ("interrupt, then release the exact runtime with input left open (restorable)"), `replaceSelection()` allowed while that member `isStopped()`. No production caller of `releaseRuntimeForUserStop` found by search (`grep -rn releaseRuntimeForUserStop src`) | Candidate primitive for the user's member stop; verify in design. Org execution (`src/agent-org-execution`) has no `replaceSelection`/member switch |
| A-20 | `run-history/services/studio-run-model-config-service.ts:23,52,65,109,149` | Settings Save refuses with `RUN_ACTIVE` while the Team run is active (458 DEC-004 at Team level) | REQ-006 needs a member-level rule: a live Team accepts a Save for a stopped member |
| A-21 | Screenshot (founder, 2026-12-04): desktop "Agent Configuration", member "solution designer" of "software engineering team" (a Team copy; note "Stop this copy to change its model; its next message resumes it on the new model.") | The red square right after "Running" in the member's view stops the whole Team copy (`ExistingRunSettings.vue` `headerStop`, A-12) | The control he means |

## Re-analysis on personal fba99dbaf6 (2026-12-13; Task rewritten: Part 1 member stop + Part 2 team settings to every member)

Branch rebased onto `origin/personal` fba99dbaf6 (1008 commits newer; v1.5.16 stable, 778, 820 in). One conflict in `run-status-service.ts` (personal added `lastTurnFailed` and application-run following); resolved by keeping personal's lines with 729's `runLive` rule; contracts dist maps regenerated (`pnpm -C autobyteus-collaboration-stream-contracts test`: 41 pass). REQ-005 code and SGD-09 carried over unchanged.

| ID | Source | Observation | Use |
| --- | --- | --- | --- |
| A-22 | `autobyteus-web/docs/settings.md:1101-1116, 1178-1183`; `ExistingRunSettings.vue:261-263` | Desktop Settings unchanged in shape after 820: one agent at a time; a member's header stop stops its Team or Org; a Team copy's member's header stop "stops its Team copy, never that one member"; the "Team settings" switch shows the Team's card and Members | Part 1 changes exactly these two stops |
| A-23 | `MobileRunSettings.vue` (the only phone user of `useRunStopAction`) | The phone can stop a Team only from a member's Settings; it has no Team settings view and no Team stop elsewhere | Part 1 removes the phone's only Team stop unless a Team place is added; Part 2 needs a phone Team settings view |
| A-24 | `agent-team-execution/services/team-run-selection-mutator.ts:86-113` | On the server a Team-level save (`/`, `CONFIGURED_TEAM`) changes the Team's default launch only; each member changes only by its own `CONFIGURED_AGENT` patch | Who changes is decided by the web planner |
| A-25 | `services/runConfigEditing/existingTeamModelConfigDraft.ts:45`, `existingHierarchicalModelConfigDraft.ts:58` | A Team the user started: a Team edit carries to members whose launch equalled the Team's at draft start (`linkedToParentAtDraftStart`) and not edited directly; members set differently keep theirs | Part 2: rule 1 of 2 |
| A-26 | `utils/runSettings/delegatedLaunchRows.ts:80-82, 232`; `docs/settings.md:1176-1177` | A delegated Team copy: the Team row's choice is its default only; every member keeps its own launch (CR-461-089) | Part 2: rule 2 of 2; the founder's screenshot (43.png) is this case: every member "Inherited from the…", the Team model change reaches none |
| A-27 | `agent-execution/services/agent-run-service.ts:156-169` | `terminateAgentRun` of an application team's member is refused ("Stop the team to stop it") | Application teams stay out of Part 1 |
| A-28 | `delegated-team-idle-shutdown.ts:11-16` | A quiet delegated Team copy is shut down by its idle schedule (quiet shutdown, restorable, never the user Stop) | A copy whose members the user all stopped idles out as today |
| A-29 | A-18, A-19 re-checked on fba99dbaf6 | `TeamMemberRuntimeSwitch` + committer (root-team-run.ts:54,196), `releaseRuntimeForUserStop`, `replaceSelection` while that member is stopped: all present | Part 1 builds on them |
| A-30 | `docs/settings.md:1178` | A copy's stop is shown while "any of its agents not offline"; after a user stops every member of a live copy it would have no stop | FU-729-04 becomes part of Part 1 (Team stop shown while the Team run is live) |
| A-31 | The PM, 2026-12-13: probe case SSR-002 fails on base 0c5c22e231 (filed as autobyteus-832, found by 823); `autobyteus-web/tests/e2e/settings-saved-model-refresh-cases.mjs:129-170` | SSR-002 asserts the old rule on a stopped Team copy: a team-level Save changes no member's launch (F-39 / CR-461-089: "a team-level Save changed a member's own launch", "Own-default member changed", "members kept their own launches"); the failing assertion is "Own-default member changed" (`:158`) | Part 2 reverses exactly this rule, so 729 rewrites SSR-002 to the new rule (a team Save reaches every member of that copy; the neighbouring copy unchanged). Report it in the result so the PM can close 832 |

## Re-analysis on personal 2102e534b9 (2026-12-14): how a member stop can work

Branch rebased onto `origin/personal` 2102e534b9 (76 commits newer), clean. autobyteus-823 moved the e2e files into folders; git followed the move: SGD-09 is in `autobyteus-web/tests/e2e/composer/stop-generation-probe.mjs`; SSR-002 in `tests/e2e/settings/settings-saved-model-refresh-cases.mjs`; MSP cases in `tests/e2e/phone/`.

| ID | Source | Observation | Use |
| --- | --- | --- | --- |
| A-32 | `agent-team-execution/services/team-root-materializer.ts:144` | Every Team run with a root, a delegated Team copy included (`tree.delegatedFrom`), is a `RootTeamRun` | One mechanism serves both kinds of Team |
| A-33 | `domain/root-team-run.ts:352-388`; `domain/team-member-execution-command.ts`; `local/flat-team-execution-manager.ts:128-149` | Member commands run in the root's gate (`executeAgentCommand`): `post_message`, `approve_tool`, `interrupt`, each on that member's own handle; `switchAgentRuntime` already stops one member and changes its launch while the others run; `directAgentControl` gives a member's handle | A member stop is one more member command in the same gate |
| A-34 | `local/flat-team-agent-execution-handle.ts:125-140`; `configured-agent-execution-handle.ts:226-228` | `releaseRuntimeForUserStop()`: interrupt, then release that member's runtime with its input left open (restorable); a later `postMessage` re-activates it through `getHandle()`; `replaceSelection()` only while that member `isStopped()` | The member stop; DEC-005 (a) is the natural behaviour (a teammate's message restarts it) |
| A-35 | `local/flat-team-execution-manager.ts:151-160` (leaving members, DS-004 SR-010) | The node already stops single members of a live Team when a definition change removes them; their handles stay stopped | Another precedent: one member stopped, the Team runs |
| A-36 | Why the whole Team stops today | (1) No user-facing member stop exists: the Settings stop calls the Team's terminate (`useRunStopAction` → `terminateAgentTeamRun`; a copy's member → `delegatedLaunchDraftStore.stop` → the copy's terminate). (2) The node changes saved settings only on a stopped Team (`studio-run-model-config-service.ts` `RUN_ACTIVE`), so Settings had to stop the whole Team to allow a model change (458 DEC-004) | Part 1 needs both: a member stop command and a member-level Save on a live Team |

## Architecture investigation for SR-003 (2026-12-15, base f16a53a1cc)

Branch rebased onto `origin/personal` f16a53a1cc (849 commits newer), clean. In the area, personal changed only `team-member-runtime-switch(-committer).ts` (autobyteus-844: `pendingSwitch: "re_edit"`, `notice: null` = the switch alone, nothing posted) and the app conversation's member switch (`application-execution-scope.ts:112-117`).

| ID | Source | Observation | Use |
| --- | --- | --- | --- |
| A-37 | `agent-team-execution/services/agent-team-run-manager.ts:298-354`; `team-run-delegated-launch-plan.ts:20-63`; `team-run-selection-mutator.ts:86-113` | The stopped Team's Save: in `withRootTransition`, read the stored tree; refuse `RUN_ACTIVE` when the Team is managed (live, :345); `planStoppedTeamLaunchSave` resolves and validates every patch in one catalog read (`validateMany`), then `applyTeamRunSelectionPatches` (pure) gives the next tree; one tree write | The live Save reuses the same validation and the same pure tree change; only the write and the member handles differ |
| A-38 | `team-member-runtime-switch-committer.ts:28-80`; `root-team-run.ts:192-197` | A live Team's tree changes only through `persistence.commitExecutionTreeMutation({ prepareAgainstCurrent })` then `replaceTree` (the root's committers: platform bindings, member switch, membership) | The live Save commits the same way, in one write for every changed member and the Team's default |
| A-39 | `root-team-run.ts:317-388` | Messages to members (`deliverToAddress`, `deliverToRunId`, `acceptFromRun`, work packets, `executeAgentCommand`) and the member switch all run in the root's `materializationGate`; ~~a Save run in the gate cannot be overtaken by a message that would restart a member it stopped~~ **Corrected (SR-005, ARCH-REV-001 AR-001): the gate does not serialize.** `RootTeamRunMaterializationGate.run` (`root-team-run-materialization-gate.ts:9-24`) only counts admitted operations so `closeAndDrain` can wait; every gate operation runs concurrently. `replaceSelection` throws on a running member (`flat-team-agent-execution-handle.ts:129-131`) | The live Save runs in the gate (for shutdown draining) and serializes each changed member with its activation fence (A-48) |
| A-40 | `tests/unit/agent-collaboration/collaboration/configured-agent-execution-handle.test.ts:522-538` ("user Stop and selection", DS-001/DS-002/AR-001); run 2026-12-15 with `npx vitest run … -t "user Stop and selection" --maxWorkers=1`: 2 passed | `releaseRuntimeForUserStop()` interrupts, releases with input open, `isStopped()` true, `replaceSelection` allowed; the next activation restores on the new model | The member stop and DEC-005 (a) rest on a tested mechanism; production has no caller yet (A-19) |
| A-41 | `configured-agent-execution-handle.ts:132-141, 226-229, 258-275` | A member without a run reads `offline`; the user-stop release clears the status overlay (`dispose`) | Whether the release itself pushes an `offline` status event to the Team's stream is not shown by the code read; verified first in implementation (design V-1) |
| A-42 | `agent-execution/services/agent-run-service.ts:155-169`; `team-run-service.ts:309-318` | Stops are routed: a peer's run by its node; an application's run by the app's host; `member_run` refused with `RunOwnedByApplicationError` | The member stop refuses an application's Team the same way |
| A-43 | `run-history/domain/run-model-config.ts:38-56`; callers `team-run-history-service.ts:124`, `team-model-config-update-result.ts:22` | One editability rule for every run kind: a live run is not editable (`RUN_ACTIVE`) | Teams get their own rule: editable when live; per-scope locks are the web's (members) |
| A-44 | `autobyteus-web/stores/existingRunConfigStore.ts:89-113, 447-470`; `services/runConfigEditing/existingTeamModelConfigDraft.ts:29-54`; `existingHierarchicalModelConfigDraft.ts:47-64` | A Team he started (desktop) and every Team on the phone (`MobileRunSettings.vue` loads `loadTeamCanonical` for a copy too): the Team draft; a Team edit reaches members linked at draft start and not edited directly; Save sends one patch per changed scope | Rule 1 of 2; the phone already uses it for copies |
| A-45 | `autobyteus-web/stores/delegatedLaunchDraftStore.ts:28-200`; `utils/runSettings/delegatedLaunchRows.ts:76-82, 215-246` | Desktop Team copies: one choice per target (`team:<id>`, `agent:<id>`), each saved by its own Save; the Team row's choice is the default only; a member row is locked while any member of the copy is live (`running` is the copy's) | Rule 2 of 2; the copy's Save becomes one Team Save through the Team draft |
| A-46 | `components/run-settings/ExistingRunSettings.vue:225-266`; `components/mobile/views/MobileRunSettings.vue:16-29, 100-140`; `composables/runSettings/useRunStopAction.ts` | Desktop: `headerStop` is the run's (or the copy's) terminate in both views; members in the group view are read-only. Phone: one view per member (`scopesByAddress[open.address]`), its stop is the run's terminate | Where the member stop and the Team stop go |
| A-47 | `run-history/services/delegated-work-guard.ts`; `process-run-supervisor.ts` (the implementation engineer, 2026-12-15) | A second consumer of `runOwnStatus` (REQ-005): Archive/Delete of a run is refused while a run it delegated to is working, and it counts `idle` as working; a live child Team with every member stopped now reads idle, so it refuses | Accepted (consistent with DEC-004 (b): a live Team is not stopped; its Team stop or its idle shutdown ends it); guard unit test added by the implementation engineer |

Search for existing owners (Principle 7): "stop one member" — `releaseRuntimeForUserStop`, `TeamMemberRuntimeSwitch`, `applyMembership` (leaving members), `interrupt` command; "member launch change while live" — `TeamMemberRuntimeSwitch(Committer)`, `applySelectionToConfiguredMember`, `applyTeamRunSelectionPatches`; "Team change reaches members" — `existingHierarchicalModelConfigDraft`, `existingTeamModelConfigDraft`, `delegatedLaunchRows.draftLaunch`, `team-run-selection-mutator` (CR-461-089 comment); "confirm"/"overlay" in run-settings — none (`ConfirmDialog`-style components in `components/common` searched: `grep -rln "role=\"dialog\"\|ConfirmationModal\|confirm" components/common components/ui`).

## SR-005 additions (2026-12-15, after ARCH-REV-001)

| ID | Source | Observation | Consequence |
| --- | --- | --- | --- |
| A-48 | `configured-agent-execution.ts:28-42` (`RetainedAgentExecutionControl`); `configured-agent-execution-support.ts:9-31` (`AgentActivationFence`); `configured-agent-execution-handle.ts:216-233, 305-314`; `flat-team-agent-execution-handle.ts:32, 108-131` | The activation fence: `withActivationFence(op)` waits for a pending activation, then holds the fence; while held, `ensureReady` of that member waits (`fenced.then(() => this.ensureReady())`) and then activates on the then-current `execution`, so after `replaceSelection` on the new launch. The fence is not re-entrant, but `releaseRuntimeForUserStop`, `tryPrepareTerminationIfQuiescent`, `isStopped` and `replaceSelection` do not take it. A running member's delivery is not held (an active run is returned at once). `FlatTeamAgentExecutionHandle` implements the whole interface | The live Save's serialization point per member; the user stop and the quiet stop run inside it |
| A-49 | git `5dd930d8be` (removed `DelegatedLaunchSelectionCommand.update`) | Precedent: `withFences` in a fixed order around the commit, a stopped re-check, a `COPY_RUNNING` refusal with nothing written | Same shape for `TeamLaunchSave` |
| A-50 | `team-run-persistence-coordinator.ts:34-70` | Work under the root lock (`commitMessageAppend`, `commitExecutionTreeMutation`, `commitTaskActivation`) is a write only; nothing under it activates a member or waits on a fence | Holding member fences while waiting for the root lock cannot deadlock with a message append; fences are always taken before the lock, never inside it |
| A-51 | `team-run-backend.ts:15-18, 34`; `flat-team-execution-manager.ts:148`; `root-team-run.ts:197` | `directAgentControl` returns `TeamMemberSwitchControl` (quiet stop and selection swap only) | The Save needs a wider member control (AR-002) |
| A-52 | `agent-team-run-manager.ts:290-296`; `git grep -n checkStoppedSelections` (2026-12-15): only the definition | Dead method in a touched file | Removed (AR-005) |
| A-53 | `ExistingRunConfigEditor.vue:410-421` (path `components/workspace/config/`) | One delegator Save: the run's own settings first (a refusal stops there), then `delegatedDraft.save`, each copy in row order | Several Teams can need a confirmation in one Save (AR-004) |
| A-54 (corrected SR-006) | `team-run-history-service.ts:124-128`; `studio-run-model-config-service.ts:56-67, 141-155`; `application-run-owners.ts:23-36`; `build-studio-server.ts:330` | The history service's resume config gets `isActive`, `available`, `archived`. `ownerOfRun` returns an owner whenever a lookup exists, live or not, so it must not be used for a lock. The live-application lock already exists in `StudioRunModelConfigService.getTeamRunResumeConfig` (`hasLiveRunOwnership`), the only reader of that config; the Save's refusal uses the same live-only check | `teamRunModelConfigEditability({ available, archived })`; the wrapper keeps the live-application lock; a stopped application Team stays editable (AR-007, ARCH-REV-002) |
| A-55 | `components/workspace/history/DelegatedStopButton.vue:31` | A third caller of `delegatedLaunchDraftStore.stop`, with a copy-level reference | Its call keeps stopping the whole copy |
| A-56 | `team-member-runtime-switch.ts:46-56` | The member runtime switch has the same window between its commit and `replaceSelection` (existing behaviour) | Follow-up FU-729-08, not this ticket |


## Rebase onto personal 37759a4616 (2026-12-21)

At the founder's request the branch was rebased from f16a53a1cc onto `origin/personal` 37759a4616 (923 commits newer), with no conflicts. The uncommitted step 4 work was put back uncommitted and matches its backup.

- Overlap with this ticket on the server: `configured-agent-execution-handle.ts`, `team-member-runtime-switch.ts` and `team-run-service.ts` only gained `keyProblem` on failure answers (autobyteus-779). `agent-team-run-manager.ts`, `root-team-run.ts` and `team-run-selection-mutator.ts` did not change. The design holds; line references to the three changed files have moved.
- A member's stop answer can now carry `keyProblem`. Implementation decides whether `MEMBER_STOP_FAILED` passes it on, as `TeamMemberRuntimeSwitch` does.
- Overlap on the web: `delegatedLaunchRows.ts`, `runMemberTree.ts`, `RunMemberRow.vue` and `RunSubjectCard.vue` lost the Model Router's task kind and decision link (only the reason stays); `useRunSettingsPresentation` takes an optional peer schema. DC-10 and DC-12 build on these versions. DC-08 (`drill-in` always) is present, so AC-023 can be rechecked.
- TESTING.md, DESIGN.md, RELEASE.md and GLOSSARY.md changed: read them again before the build resumes.
- Checks with step 4 in place: server typecheck has 0 production errors and 18 test-file errors above the baseline, in 4 files; 17 are tests still calling the Save functions step 4 renames, and the other is in one of those files. The handle, Team run manager and runtime switch unit tests pass (5 files, 67 tests). No web, integration or live tests were run.

## SR-014 additions (2026-12-21, base 37759a4616 with step 4 uncommitted)

Read from the code; nothing was run.

| ID | Source | Observation | Consequence |
| --- | --- | --- | --- |
| A-57 | `agent-team-run-manager.ts:190-197, 368-379, 449-463, 481-494` | One lane per Team run serializes create, restore, archive/delete and the Save. `terminateTeamRun` does not take it, but `completeStoppingRoot` terminates a root inside it. A message to a Team that is stopping restores it, so it waits for the lane | A whole-Team change can stop and write in one lane turn; a message then starts it on the new choice |
| A-58 | `agent-run-termination.ts:65-84`; `flat-team-execution-manager.ts:231-247`; `root-team-run.ts:445-451` | Quiet: no input being dispatched, no interrupt, no turn, no pending command, no running background task, no queued input. The Team's quiet stop asks every member and takes all or none | "Stop only what is idle" exists for a member and for a Team |
| A-59 | `cross-run-message-delivery.ts:161-204`; `root-team-run-materialization-gate.ts` | The receiver of a message to another run is restored outside the sender's gate; the gate only counts | Draining a stopping Team's gate inside the lane waits on nothing that needs the lane |
| A-60 | `task-delegation.ts:27-29, 341-369, 380-410`; `delegation-index.ts:230`; `task-execution-resources.ts:36-37, 222`; `run-own-delegation.ts` | `delegate_task` with a run ID: the run's newest Task entry in the sender's tree, else its own file; run IDs of the wrong kind are named; the Task side then checks the last assigner | One decision to share |
| A-61 | `runtime-choice/*.ts`; `task-delegation-tool-input-parsers.ts:58-111`; `collaborator-definition-catalog.ts:39-51` | A choice is parsed strictly, matched per member (a named one wins, the Team itself included for a whole choice) and checked with every problem listed. `RuntimeChoiceError` words it as "Not started … delegate again"; the check object is private to `CollaboratorAdmission` | Reuse with neutral problems |
| A-62 | `runtime-selection-rule.ts:165-192`; `chosen-launch-records.ts:6-7`; `team-run-selection-mutator.ts` | The member rule takes a launch source; the Team mutator hard-codes `settings` for the default scope | The source becomes an input |
| A-63 | `studio-run-model-config-service.ts`; `team-run-history-service.ts:109-126`; `root-team-run.ts:229` | The Team resume config gives the tree and liveness for a live and a stopped Team; the root gives every member's status, `offline` for a stopped one | The read tool needs no new reader |
| A-64 | `task-delegation-tools-mcp-adapter-provider.ts`; `autobyteus-agent-tool-resolver.ts:109-135`; `list-available-agent-runtimes-{contract,tool}.ts`; `agent-tool-loader.ts` | The caller's identity and capability reach a tool the same way over MCP and on the AutoByteus runtime; opt-in tools have a registration and a "not available on this server" answer | The two tools follow both patterns |
| A-65 | `running-agent-entry.ts:41-43`; `agent-status-payload.ts`; web `agentActivityPresentation.ts` | The node's words for a run are running / idle / error; background tasks are counted beside the status, and the web shows them as active | The tools' states |
| A-66 | `/Users/normy/autobyteus_org/autobyteus-agents/agents/project-task-manager/agent-config.json` | The manager has `delegate_task` and `update_task`, not `list_available_agent_runtimes` | REQ-021 adds three tool names |

## SR-015 additions (2026-12-21, read from the code; nothing run)

| ID | Source | Observation | Consequence |
| --- | --- | --- | --- |
| A-67 | `standalone-agent-run-lifecycle-service.ts:126-172, 215-230`; `standalone-stopped-run-selection-updater.ts`; `standalone-run-agent-handle.ts`; `agent-run-manager.ts:274-291`; `agent-run-history-catalog-service.ts:225-245` | An agent run's activation and its stopped Save share one lane; `terminateRunAgent` (interrupt, stop, record) takes none; the updater refuses an active run before its other checks; the commit already accepts a launch source. The run's root survives a stop of its agent, as after an idle shutdown | An individual agent can be checked, stopped and saved in one lane turn |
| A-68 | `task-delegation.ts:341-369` | `tree.runOfAgent` gives a member's Team, and the Team's Task entries say whose it is. Only the coordinator's ID gets a helpful refusal today | The tools name the team ID and member name for any member's ID |
| A-69 | `running-agents-listing.ts`, `list-running-agents-contract.ts` | `list_running_agents` lists only what a person started, never delegated runs | It is not the list of what the tools may change (DEC-015); the manager has those IDs from its delegations and Tasks |
| A-70 | manager's `agent-config.json`; `project-task-tool-contract.ts:18`; `list-running-agents-contract.ts:17` | The manager has `list_running_agents` (only what a person started) and `list_project_tasks` (who works on a Task, no status). It cannot see whether what it delegated is running, idle or stopped | `get_agent_status` (UC-018) |
| A-71 | `task-run-control.ts:42-56`; `run-status-service.ts:165`; web `utils/workspaceTeamAggregateStatus.ts:46-50`; `agent-status-payload.ts:48-62`; `team-agent-status.ts:44-59` | `runOwnStatus` is the one server read of a run's live status by identity, with the Team fold. Agent and member snapshots carry `background_tasks_running`. The background precedence (busy > background > error > idle > offline) exists only on the web | ARCH-REV-004 AR-009: `runOwnActivity` and `delegatedRunStatusOf` |
