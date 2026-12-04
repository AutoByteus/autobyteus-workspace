# Design Spec — autobyteus-729: each stop says what it stops; a live Team never shows grey

## In Plain Words (for the founder)

- **The Stop button in the message box stays as it is.** It already stops only the member you are looking at. A new automatic test checks this on a three-member Team: all three working, Stop on one, the other two keep working.
- **The red stop in Settings gets words.** With a member open, it becomes a button on its own line that reads **"Stop job application team"** (or the Org's name), on the phone and on the desktop. It is no longer a bare icon next to the member's name. One tap, no confirmation, and it still stops the whole Team, as before. For a plain agent run nothing changes.
- **A running Team is never grey.** When none of its members is working, the Team's dot is green (running, waiting), the same on every runtime. This includes a Team that hasn't had its first message yet. Grey now means only one thing: the Team is stopped. A member's own dot doesn't change; on AGY a stopped member still shows grey.
- What is not in this change: a Team that runs on another node, and a Team inside an Org. Both are follow-ups (listed below). No rule files change.

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements baseline / revision, who approved, and approval reference: `requirements-doc.md` at SR-002 (REQ-001…005, AC-001…007, SCN-001…004, DEC-001…004). Approved by the PM (`/project_task_manager`, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) in the founder's name on 2026-12-04, with his words "you decide, you know best". DEC-004 was decided as (b); REQ-002 and REQ-004 as proposed. REQ-001 and REQ-003 are within the Task's direction.
- Behavior-defining supplements and their approval references: None.
- User approval of the design, when the direction requires it: `Not required`. The PM asks for the design now and the build after beta.10 is published.
- Design status: `Ready`
- Canonical investigation-notes path: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729/tickets/in-progress/team-member-stop-729/investigation-notes.md` (Source Log, Runtime findings R1–R3, Architecture Investigation A-01…A-17)
- Authorities read (2026-12-04): `references/architecture-design.md`, `references/design-principles.md`, `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729/DESIGN.md`; `references/design-examples.md` not used.
- Project design-principle conflicts or discrepancies: None. Rule files (DESIGN.md, TESTING.md, RELEASE.md, GLOSSARY.md) are not changed (the PM's instruction). GLOSSARY.md's "live run" and the status ranking stay true (A-17).

## Current-State Read

- **Composer Stop (BEH-001).** It sends `INTERRUPT_GENERATION {agent_run_id}` on the Team's stream and interrupts one member (investigation Source Log; R1, R2). It is correct, and this ticket only adds probe coverage.
- **Settings stop (BEH-002, BEH-003).** It is correct in what it does: it stops the run that holds the agent, by design (458/522). The problem is how it is presented:
  - Phone (A-11): a red icon at the right of the member's name. Its label "Stop run" exists only as `aria-label`/`title`, which a phone never shows.
  - Desktop (A-12): an icon right after the member's name in `RunSubjectHeader`. Its tooltip says "Terminate team" or "Stop <Team copy>".
  - The name of the run it stops is already known where each view is built: on the desktop through `props.name` and the group node; on the phone through the loaded draft's `executionTree` (A-11, A-13).
- **Team's own status (BEH-005).**
  - On the server, `RunStatusEntry.state` folds a Team's or an Org's own agents with `foldTeamAggregateStatus(..., "live")` (A-02). The entry already knows when a local run is live, because its root registration tells it (A-03), but the fold does not use that. A live Team whose members are all offline therefore reads `offline`. This happens on AGY after a member's Stop, and for any Team before its first message.
  - The Task page has the same fold (A-05).
  - Every web reader shows the value as a dot or status word. None of them uses it to decide liveness or a stop (A-06).
- **Constraints.**
  - 458 DEC-003: one tap, no confirmation.
  - 533's composer Stop states stay as they are.
  - Peer runs have no liveness signal (A-04).
  - An Org's mounted Team is folded on the web without liveness (A-08).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale and supporting evidence:
  - About 11 source files in three packages, all in existing owners:
    - Contracts: `team-aggregate-status.ts`.
    - Server: `run-status-service.ts`, `task-run-control.ts`, and the comment in `run-status-dtos.ts`.
    - Web: `MobileRunSettings.vue`, `ExistingRunSettings.vue`, `runMemberTree.ts`, two localization files, `DelegatedStopButton.vue`, `RunMemberRow.vue`.
  - Their unit tests.
  - One probe case (`stop-generation-probe.mjs` SGD-09) and one phone probe assertion (MSP-67).
- Architectural risk: `Low`
- Risk rationale and supporting evidence:
  - No new field, message, route or stored data.
  - The meaning of one existing wire value changes, and only for `agent_team`/`agent_org` runs on this node: a live run's `status` is never `offline`. This is the approved product rule (DEC-004).
  - Every reader of that value was enumerated and is display-only (A-06, A-07). Liveness decisions use `isActive` and the agent's own `isLive`, and they don't change.
  - The new rule has one owner (contracts). It is applied where the liveness fact already lives (the run-status entry's registration, the Task control's active-run lookup).
  - No new owner, no concurrency change. The entry's existing registration callback sets one flag and tells the state.
  - The UI change is presentation and one label key rename within existing components.
- Escalation trigger if implementation or validation discovers new impact: return a `Design Impact` (re-classify) if any of these turns up:
  - A reader of a Team/Org run's `status` decides behavior (a stop, a send, liveness) from `offline`.
  - The registration callback is not the only liveness source for a local root.
  - The phone's draft does not hold the run's tree when the stop is shown.
  - Making the rule work needs any peer/Org-mounted change.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Reproduction R1–R3 (AGY, Codex) | `evidence/repro/team-member-stop-repro.mjs`, `evidence-*.json` | Composer Stop stops one member. Settings stop stops the Team. With AGY and only `a` working, after Stop on `a` the Team reads `offline` while its stored `isActive` is true; on Codex it reads `idle` | REQ-005 rule placement; red test for AC-007 | None |
| Team status rule | A-01 | One shared fold, `offline` by default | New `foldLiveTeamStatus` beside it | None |
| Run-status entry | A-02, A-03 | Liveness = root registration; `allOffline()` tells a state only through member changes | `runLive` flag + explicit `tellState()` on registration change | None |
| Peer run | A-04 | No liveness signal | Peer Teams unchanged → FU-729-01 | — |
| Task page | A-05 | Same fold for an active Team | Use the new rule in the active branch | None |
| Web readers | A-06, A-07 | Display only | No web change for REQ-005 | None |
| Org mounted Team | A-08 | Web fold, `runAlive` hard-coded true | Not changed → FU-729-02 | — |
| Phone Settings | A-11 | Icon in the subject row; draft holds `executionTree` | Text stop row under the subject row | None |
| Desktop Settings | A-12 | Icon in the header slot after the name | Text stop line under the header when the header shows another node | None |
| Run name | A-13 | `buildSavedRunMemberTree` derives the run's name | Export one `savedRunName` | None |
| Label keys | A-14 | `runSettings.delegated.stop/stopping` used for non-delegated stops too | Rename to `runSettings.stopNamed/stoppingNamed` | None |
| Stop probe, phone probe | A-15, A-16 | 2-member AGY Team; phone cases press the stop by test id | SGD-09; test ids kept; MSP-67 text assertion | Member row address format in the test id (implementation reads it) |

## Intended Change

- Show the Settings stop of a member as visible text naming the run it stops, on its own line, on the phone and the desktop.
- Make a live Team's or Org's own status on this node never `offline`.
- Prove "only that member stopped" on a three-member Team in the stop probe.

## Change Scope (Mandatory)

- **In scope:** UC-001 (probe coverage only), UC-002, UC-003, UC-004. Areas:
  - the shared team status rule (contracts);
  - the node's run-status entry and Task run control;
  - phone Settings and desktop Settings stop presentation;
  - the saved run's name function;
  - the Settings stop label keys (en, zh-CN);
  - `stop-generation-probe.mjs` (SGD-09);
  - `mobile-every-run-settings-cases.mjs` (MSP-67 assertion).
- **Derived consumers** (Principle 11): `RunState.status` for `agent_team`/`agent_org` feeds these web readers, with the decision for each:

  | Reader | Decision |
  | --- | --- |
  | Run-list Team rows, desktop and phone (`teamRunStatus` in `RunListRow.vue` and `mobileRunListRows.ts`) | Unchanged; now show idle for a live idle Team |
  | Delegated Team rows (`runTreeDisplayRows.ts:87`) | Unchanged; same |
  | `WorkspaceTeamExecutionTree.vue:115` | Unchanged; same |
  | `AgentRunTaskRows.vue:82` | Unchanged; same |
  | Phone run tree (`useMobileRunTree.ts:81`) | Unchanged; same |
  | `AgentOrgRunMemberTree.vue:152` (a delegated Team under an Org) | Unchanged; same |
  | Team group rows (`teamDefinitionGroupStatus`) | Unchanged; a group with a live run reads at least idle, which is right |
  | Task page (`TaskRunControl.ownStatus`) | Changed with the rule (A-05) |

  `backgroundTasksRunning` and `lastActivityAt` are unchanged.
- **Deliberately left alone:**
  - The composer Stop and its states (533/654/684).
  - Every node stop operation.
  - AGY's Stop semantics (546 Round C).
  - Member dots (an AGY member stopped by the user stays grey).
  - The run-list stops.
  - Peer Teams' status (FU-729-01).
  - An Org's mounted Team (web fold, FU-729-02).
  - `resolveTeamStatus` (its callers have no liveness, A-08).
  - Agent runs' own status: a single AGY agent run after Stop reads offline. This is not in DEC-004 ("a running Team").
  - Rule files.
- **Follow-ups:** FU-729-01, FU-729-02, FU-729-03, FU-729-04 (`follow-ups.md`).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / AC IDs | Approved Trigger Or Governing Contract | Relevant Existing Behavior And Evidence Reference | Approved Change Or Preserved Outcome | Target Production Path / Spine ID(s) |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | REQ-001, REQ-004; AC-001, AC-002, AC-006 | Composer Stop in a member's view | Member-only interrupt (R1, R2) | Preserved; proved by SGD-09 and a unit test for a Team copy's member | DS-001 |
| BEH-002 | User | REQ-002, REQ-003; AC-003, AC-005; QR-001 | Phone ⋮ → Settings, live run | Icon beside the member's name, "Stop run" only as `aria-label` (A-11) | Team/Org scope: visible "Stop <name>" button on its own row; agent scope unchanged | DS-002 |
| BEH-003 | User | REQ-002, REQ-003; AC-004, AC-005; QR-001 | Desktop run Settings, live run | Icon after the member's name; tooltip only (A-12) | Header shows a member of the run the stop stops: visible "Stop <name>" line under the header; otherwise the icon stays | DS-003 |
| BEH-004 | User | — | Run lists | No member-row stop | Preserved | — |
| BEH-005 | System | REQ-005; AC-007 | A live local Team/Org run's agents change status, or its root registers/unregisters | Fold reads `offline` when all agents are offline (A-02, R2 AGY) | Live → never `offline` (idle instead); stopped → `offline` | DS-004, DS-005 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related Requirement / Acceptance-Criteria IDs | Relationship To This Design | Status / Approval Applicability |
| --- | --- | --- | --- | --- |
| `evidence/repro/team-member-stop-repro.mjs` and results | Reproduction R1–R3 on AGY and Codex | REQ-001, REQ-002, REQ-005; AC-007 | The red reproduction for REQ-005 (R2 AGY: Team `offline` today; `idle` after the fix) | Current; evidence |

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change` (approved presentation and status rule) with probe coverage.
- Current design issue found: `Yes` (small).
- Structural triggers that fire:
  - **Data contract (17):** the meaning of `RunState.status` changes for Team/Org runs. Response: the short contract section below (one value, readers, walks).
  - **Derived data (11):** the status feeds views (listed in Change Scope).
  - **Vocabulary drift (15):** a `delegated` key used for a non-delegated stop. Response: rename to a neutral key.
  - **Behavior by absence (13):** "offline because no member answered above offline" stood for "the Team is stopped". Response: an explicit liveness input, `runLive`, decides.
  - **Several kinds (1):** local Team, local Org, peer Team, Org-mounted Team and Task-page Team are each traced. Local Team and Org change, the Task page changes, and peer and Org-mounted Teams are follow-ups with reasons.
  - **Capability-area reuse (4):** the status rule stays in the contracts' team-status file.
  - Not firing:
    - Persisted-data (nothing stored changes).
    - Hidden dependency (the registration source is already passed in, `RunStatusSources.registrations`).
    - Empty indirection (no new layer; `foldLiveTeamStatus` owns a rule).
- Deliberate deviations from a principle: None.
- Root cause classification: `Missing Invariant`. The run-status owner knows liveness, but its status rule did not enforce "a live Team is not shown as stopped". The Settings stop is presentation only.
- Refactor needed now: `No`.
- Evidence: A-01…A-03, A-05, A-11…A-14.
- Design response: add one named rule and apply it at the two owners that know liveness; present the existing stop with its target's name; rename the label key.
- Refactor rationale: owners and boundaries are right; the change is small inside them.
- Intentional deferrals and residual risk:
  - Peer Teams can still read grey while live on their node (FU-729-01).
  - An Org's mounted Team can read grey inside a live Org (FU-729-02).
  - Both are rarer than his case: a local standalone Team or Team copy.

## Terminology

- **Live run:** a run that runs (GLOSSARY.md, "Busy run"). For a local root on the node: its root is registered in `ActiveCollaborationRootDirectory`.
- **The run's own status:** `RunState.status` on `/ws/run-status`: an agent run's agent's status, or a Team's/Org's from its own agents.
- **Settings stop:** the stop in run Settings (phone ⋮ → Settings; desktop Settings panel) that stops the run holding the agent. **Composer Stop:** the Stop button in the message box.
- Project glossary: `GLOSSARY.md` (unchanged).

## Legacy Removal Policy (Mandatory)

- Obsolete legacy paths and files in this scope:
  - The phone's icon-only stop for Team/Org scopes.
  - The desktop's icon-after-the-member's-name stop for a member view.
  - The `runSettings.delegated.stop`/`.stopping` keys.
  - Each is replaced, not kept beside its replacement.
- Compatibility wrappers, dual paths, or legacy fallbacks this design keeps: `None`.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: `autobyteus-collaboration-stream-contracts/src/run-status-dtos.ts` (`runState`, comment at :40-43). The value set is unchanged; the comment is updated.
- Shown to the user: the plain-words summary above; DEC-004 (b) carries the rule in his words.

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `RUN_STATUS_SNAPSHOT.runs[]`, `RUN_STATE_CHANGED` for `kind: agent_team \| agent_org` | `/ws/run-status`, node → web | `status` | **Changed:** while the run is live on this node, the highest of its own agents' live statuses, but `idle` when that would be `offline`. When it is not live: `offline`, as today. `null` unless answered (unchanged). For `kind: agent`: unchanged | `RunStatusEntry.state` (server) | Web readers in Change Scope (display only) |
| `TaskRunControl.ownStatus` result (Task page `status`) | GraphQL Task view | `status` | **Changed** the same way for an active Team | `runOwnStatus` | Task page left panel |

- Identities and relationships: unchanged (run by `{kind, runId}`; agents by `agentRunId`).
- Invariants and lifecycle:
  - A local Team/Org run is live from its root's registration (start or restore) to its unregistration (terminate or stop): A-03.
  - **Invariant:** live ⇒ `status ≠ offline`; not live ⇒ every agent `offline` ⇒ `status = offline`.
  - A peer run's status is unchanged (no liveness signal).
- Examples:
  - AGY Team, only `a` had worked, Stop on `a` (live): `{"type":"RUN_STATE_CHANGED","payload":{"kind":"agent_team","runId":"T","answer":"ok","node":null,"status":"idle","backgroundTasksRunning":0,"lastActivityAt":"…"}}` (today: `"status":"offline"`).
  - Team just created, no message yet (live): snapshot `runs[0].status: "idle"`, agents all `offline`.
  - All three working, Stop on `b`: `status: "running"` (unchanged).
  - A member in error, the others offline (live): `status: "error"` (unchanged).
  - Terminated: `status: "offline"`, told even when every agent was already offline.

### Data Contract Validation

| Use Case / Scenario ID | Flow Step (Refusals Included) | Reads | Writes | Served By The Contract? |
| --- | --- | --- | --- | --- |
| SCN-004 / UC-004 | Composer Stop on the only working AGY member | Agents' statuses, `runLive = true` | `status: idle` | Yes |
| SCN-004 | A live Team before its first message (snapshot) | Agents all offline, `runLive = true` | `status: idle` | Yes |
| SCN-002/003 | Settings stop: Team terminated → unregistered | `runLive = false`, agents set offline | `status: offline` (told explicitly) | Yes (needs the explicit `tellState`, A-03) |
| SCN-001 | Stop on `b` while `a`, `c` work | Agents | `status: running` | Yes |
| Restore | A stopped Team restored by a message → registered | `runLive = true` | `idle` → `running` as agents start | Yes |
| Peer Team | Any | No liveness | Unchanged fold | Yes (unchanged, FU-729-01) |
| Not found | Unknown run | — | `answer: not_found`, `status: null` | Yes (unchanged) |

- Checks run against real dependencies: the reproduction (R2) on the built node with scripted AGY and Codex runtimes. The AGY Team read `offline` while `isActive` was true; Codex read `idle`. This is the red baseline. No stored data is involved.
- Contract changes the validation caused: the explicit state tell on registration change (the unregistration of an all-offline Team changes no agent).

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Decision: `Not Affected`. Only a live, computed status and UI labels change. Nothing is stored or read differently.

## Data-Flow Spine Inventory

| Spine ID | Scope | Related Behavior ID(s) | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-001 | Composer Stop in a member's view | That member's turn interrupted | `AgentRun.interrupt` (server) | Preserved; proved by SGD-09 |
| DS-002 | Primary End-to-End | BEH-002 | Phone Settings, live Team/Org scope | The run stops; rows open | `MobileRunSettings` → `useRunStopAction` | Presentation changes |
| DS-003 | Primary End-to-End | BEH-003 | Desktop Settings, live run | The run / Team copy stops | `ExistingRunSettings` → run config editor | Presentation changes |
| DS-004 | Return-Event | BEH-005 | Agent status change or root (un)registration | Team/Org row dot on the web | `RunStatusEntry` | Rule changes |
| DS-005 | Primary End-to-End | BEH-005 | Task page asks a worker's status | Task page dot | `TaskRunControl.ownStatus` | Rule changes |

## Primary Execution Spine(s)

- DS-001 (unchanged): `Composer Stop → useComposerTarget → agentTeamRunStore.interruptGeneration → TeamStreamingService (INTERRUPT_GENERATION {agent_run_id}) → agent-collaboration-stream-handler → AgentRun.interrupt → that member's runtime`
- DS-002: `Settings (phone) → MobileRunSettings (scope, draft, savedRunName) → stop row "Stop <name>" → useRunStopAction(stopSubject) → terminate the Team/Org run on the node → store.reloadCanonical → rows open`
- DS-003: `Settings (desktop) → ExistingRunConfigEditor (view.name) → ExistingRunSettings.headerStop {named} → "Stop <name>" line or header icon → emit stop / stop-delegated → the run's or copy's terminate`
- DS-005: `Task page → TaskRunControl.ownStatus → runOwnStatus → getActiveTeamRun → foldLiveTeamStatus(leaf statuses)`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The user's Stop names one member; the node interrupts only that member's turn | member's view, Team stream, member run | `AgentRun` | Probe SGD-09 observes it |
| DS-002 | The phone shows which run the stop stops by its name; one tap stops it as today | scope, draft, stop action | `MobileRunSettings` | `savedRunName`, label keys |
| DS-003 | The desktop shows the name in text when the header shows a member; the run's own view keeps the icon | header subject, stop target | `ExistingRunSettings` | label keys |
| DS-004 | The run's entry knows whether its root is registered; it folds the agents and, when live, never answers offline; a registration change tells the state | run entry, agents, root registration | `RunStatusEntry` | `foldLiveTeamStatus` |
| DS-005 | The Task page's worker status for an active Team uses the same live rule | Task execution, team run | `runOwnStatus` | `foldLiveTeamStatus` |

## Spine Actors / Main-Line Nodes

`RunStatusEntry`, `runOwnStatus`, `MobileRunSettings`, `ExistingRunSettings`, `useRunStopAction` (unchanged), `AgentRun.interrupt` (unchanged).

## Ownership Map

- `team-aggregate-status.ts` (contracts) owns the team status rules: `foldTeamAggregateStatus` (any statuses) and the new `foldLiveTeamStatus` (a live run's).
- `RunStatusEntry` owns a run's live answers and its own state, now including whether a local root is live (`runLive`), and the state tells.
- `runOwnStatus` owns the Task page's status of a worker by identity.
- `MobileRunSettings` owns the phone Settings screen, including which stop form shows. `useRunStopAction` owns the stop itself (unchanged).
- `ExistingRunSettings` owns the desktop Settings header and its stop's form. The editor owns the stop's execution (unchanged).
- `runMemberTree.ts` owns the saved run's display tree, now also its name function, `savedRunName`.

## Thin Entry Facades / Public Wrappers (If Applicable)

N/A: none added.

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By Which Owner / File / Structure | Notes |
| --- | --- | --- | --- |
| `runSettings.delegated.stop`, `runSettings.delegated.stopping` (en, zh-CN) | The same text now serves a member's own Team; a `delegated` key misnames it | `runSettings.stopNamed`, `runSettings.stoppingNamed` | Clean rename of all 3 usages and the tests; no alias |
| The phone subject row's stop icon for `team`/`agent_org` scopes | Replaced by the named stop row | `MobileRunSettings` stop row | Agent scope keeps the icon |
| The desktop header-slot icon when the header shows a node other than the run the stop stops | Replaced by the named stop line | `ExistingRunSettings` | Run's own view and the copy's group view keep the icon |
| Inline name derivation at `runMemberTree.ts:383` and `:416` | One name function | `savedRunName` | — |

Dead code in touched files: none found. `teamBranchStatus` is dead but lives in an untouched file (FU-729-03).

## Return Or Event Spine(s) (If Applicable)

DS-004: `agent status frame | root (un)registration → RunStatusEntry.set / registration callback → runLive, state (fold or live fold) → tellState → RUN_STATE_CHANGED → web runStatusStore.runStateOf → Team row dot`

## Bounded Local / Internal Spines (If Applicable)

Inside `RunStatusEntry.startLocal` (parent owner `RunStatusEntry`), the registration callback becomes:

```ts
this.sources.registrations.onRegistrationChanged(root, (registered) => {
  this.runLive = registered;
  if (registered && this.answer === "not_found") this.answer = "ok";
  if (registered) void observe().catch(/* as today */);
  else { stop(); this.allOffline(); }
  this.tellState();             // live ↔ stopped changes the state even when no agent changed
});
```

`runLive` is also set from `registrations.resolve(root)` at start, before the first observe. `tellState` already de-duplicates against the last state it told (`run-status-service.ts:190-194`).

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Related Spine ID(s) | Serves Which Owner | Responsibility | Why It Exists | Risk If Misplaced On Main Line |
| --- | --- | --- | --- | --- | --- |
| `foldLiveTeamStatus` | DS-004, DS-005 | `RunStatusEntry`, `runOwnStatus` | The live-run status rule | One rule, two owners | Copies of "offline → idle" drifting apart |
| `savedRunName` | DS-002, DS-003 | `MobileRunSettings`, `buildSavedRunMemberTree` | A saved Team/Org run's display name | One derivation of the name | Phone and desktop naming a run differently |
| `runSettings.stopNamed` / `stoppingNamed` | DS-002, DS-003 + delegated rows | All named stops | Words | One text per meaning | — |

## Ownership Boundaries

- The status rule is decided on the node. The web never derives a live Team's state from member dots (461 G-A4). The two server owners call the contracts rule; neither reimplements it.
- What a stop stops stays with `useRunStopAction` and the editor's stop handlers. The views only choose how the stop is presented.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) It Encapsulates | Upstream Callers That Must Use The Boundary | Forbidden Bypass Shape | If Boundary API Is Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `RunStatusEntry.state` | registration, agents' answers, live fold | run-status sessions, web via `/ws/run-status` | A web view folding a Team's member dots to decide its own status | Extending the node's state |
| `useRunStopAction` | the run's terminate call, pending/error | `MobileRunSettings` | A view calling the terminate mutation itself | — |

## Dependency Rules

- The server and web depend on `@autobyteus/collaboration-stream-contracts` for the rule; the contracts depend on nothing new.
- `MobileRunSettings` may import `savedRunName` from `utils/runSettings/runMemberTree.ts` (web utils, same package).
- Collaborators: `RunStatusEntry` keeps receiving `registrations` through `RunStatusSources` (constructor). No new binding, registry or singleton. Principle 16: `None`.

## Interface Boundary Mapping

| Interface / API / Query / Command / Method | Subject Owned | Responsibility | Accepted Identity Shape(s) | Notes |
| --- | --- | --- | --- | --- |
| `foldLiveTeamStatus(statuses): AgentExecutionStatus` | A live Team/Org run's own status | `foldTeamAggregateStatus(statuses, "live")`, `idle` in place of `offline` | Agent statuses | New; owns a rule (not an empty layer) |
| `savedRunName(input): string` | A saved Team/Org run | Its display name | `{kind:'team', tree: TeamRunExecutionTreeDto}` \| `{kind:'agent_org', tree: AgentOrgExecutionTree}` | New export; the same discriminated shape `buildSavedRunMemberTree` already takes |

## Interface Boundary Check

| Interface | Responsibility Is Singular? | Identity Shape Is Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `foldLiveTeamStatus` | Yes | Yes | Low | — |
| `savedRunName` | Yes | Yes (kind discriminant) | Low | — |

## Main Domain Subject Naming Check

| Node / Subject | Current / Proposed Name | Name Is Natural And Self-Descriptive? | Same Meaning And Name Everywhere? | Naming Drift Risk | Corrective Action |
| --- | --- | --- | --- | --- | --- |
| Live-run status rule | `foldLiveTeamStatus` | Yes | Yes ("live run", GLOSSARY) | Low | — |
| Entry flag | `runLive` | Yes | Yes | Low | Not `registered` (a mechanism) and not `running` (a status word) |
| Label keys | `runSettings.stopNamed` / `stoppingNamed` | Yes | Yes | Low (removes `delegated` misuse) | Rename |
| Name function | `savedRunName` | Yes | Yes | Low | — |

## Existing Capability / Subsystem Reuse Check

| Need / Concern | Existing Capability Area / Subsystem | Decision | Why | If New, Why Existing Areas Are Not Right |
| --- | --- | --- | --- | --- |
| Live Team status rule | contracts `team-aggregate-status.ts` | Extend | Home of the one team status rule | — |
| Liveness of a local root | `ActiveCollaborationRootDirectory` via `RunStatusSources.registrations` | Reuse | Already the entry's source | — |
| Stop action | `useRunStopAction`; editor handlers | Reuse | Unchanged | — |
| Run name | `runMemberTree.ts` | Extend | Already derives it | — |
| Probe stack, wire, hold turns | `stop-generation-probe.mjs` | Extend | SGD-09 on the same stack | — |

## Subsystem / Capability-Area Allocation

| Subsystem / Capability Area | Owns Which Concerns | Related Spine ID(s) | Governing Owner(s) Served | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| collaboration-stream-contracts | Team status rules | DS-004, DS-005 | `RunStatusEntry`, `runOwnStatus` | Extend | Plus the `runState` comment |
| server agent-collaboration/execution | Run status, Task run control | DS-004, DS-005 | — | Extend | — |
| web run-settings (desktop) / mobile views | Settings stop presentation | DS-002, DS-003 | — | Extend | — |
| web localization | Stop words | DS-002, DS-003 | — | Modify | Rename keys |
| web e2e probes | Stop probe, phone Settings cases | DS-001, DS-002 | — | Extend | — |

## Draft File Responsibility Mapping

As in the final mapping. No extraction beyond `savedRunName` was needed.

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Attributes Removed? | Overlapping Representations Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Live-run status rule (server ×2) | `team-aggregate-status.ts` | contracts | Same rule, two owners | Yes | Yes | A web fallback for runs without liveness |
| Saved run name (desktop tree, phone stop) | `runMemberTree.ts` | web run-settings utils | Same fact, two views | Yes | Yes | — |

## Shared Structure Tightness Check

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Parallel / Overlapping Representation Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `RunState.status` | Yes (comment updated) | Yes | Low | — |

## Final File Responsibility Mapping

| File | Owning Subsystem | Owner / Boundary | Concrete Concern | Why This Is One File | Reuses Shared Structure? |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-collaboration-stream-contracts/src/team-aggregate-status.ts` | contracts | rule | `foldLiveTeamStatus` beside `foldTeamAggregateStatus` | Team status rules | — |
| `autobyteus-collaboration-stream-contracts/src/run-status-dtos.ts` | contracts | wire | `runState` comment: a live Team/Org is never offline | Wire contract | — |
| `autobyteus-server-ts/src/agent-collaboration/execution/run-status-service.ts` | server | `RunStatusEntry` | `runLive`, state rule, tell on registration change | Run status entry | `foldLiveTeamStatus` |
| `autobyteus-server-ts/src/agent-collaboration/execution/task/task-run-control.ts` | server | `runOwnStatus` | active Team → live rule | Task run control | `foldLiveTeamStatus` |
| `autobyteus-web/utils/runSettings/runMemberTree.ts` | web | saved tree | `savedRunName` export, used at the two `name:` sites | Saved tree | — |
| `autobyteus-web/components/mobile/views/MobileRunSettings.vue` | web mobile | screen | named stop row for Team/Org scopes; icon for agent scope | Phone Settings | `savedRunName`, `runSettings.stopNamed` |
| `autobyteus-web/components/run-settings/ExistingRunSettings.vue` | web desktop | header | `headerStop.named`; named stop line under the header | Desktop Settings | `runSettings.stopNamed` |
| `autobyteus-web/components/workspace/history/DelegatedStopButton.vue`, `components/run-settings/RunMemberRow.vue` | web | — | key rename only | — | — |
| `autobyteus-web/localization/messages/en/runSettings.ts`, `zh-CN/runSettings.ts` | web | words | `runSettings.stopNamed` 'Stop {{name}}' / '停止 {{name}}'; `runSettings.stoppingNamed` 'Stopping {{name}}…' / '正在停止 {{name}}…' (the existing texts, renamed) | — | — |
| `autobyteus-web/tests/e2e/stop-generation-probe.mjs` | web e2e | probe | SGD-09 (below), header comment | Stop probe | its stack and wire |
| `autobyteus-web/tests/e2e/mobile-every-run-settings-cases.mjs` | web e2e | phone cases | MSP-67: the live stop control's visible text is "Stop <task team's name>", it is not in the subject row, and its accessible name equals its text | Phone Settings cases | — |

## Applied Patterns (If Any)

None.

## Target Subsystem / Folder / File Mapping

The files above, in place. No folders are added or moved.

## Folder Boundary Check

| Path / Folder | Intended Structural Depth | Ownership Boundary Is Clear? | Mixed-Layer Or Over-Split Risk | Justification / Corrective Action |
| --- | --- | --- | --- | --- |
| existing folders | as today | Yes | Low | No new placement |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why The Example Matters |
| --- | --- | --- | --- |
| Status rule | `status = kind === "agent" ? own : this.runLive ? foldLiveTeamStatus(s) : foldTeamAggregateStatus(s, "live")` | `if (status === "offline" && someAgentKnown) status = "idle"` in a view or in a second server place | The rule's input is liveness, not absence |
| Contracts rule | `export const foldLiveTeamStatus = (statuses) => { const s = foldTeamAggregateStatus(statuses, "live"); return s === "offline" ? "idle" : s; };` with a doc comment citing 729 DEC-004 | A third `TeamStatusAuthority` value (authority means where statuses came from, not whether the run lives) | Keeps one meaning per word |
| Phone layout | Subject row: dot, the member's name, status line (no button). Next row: full-width, ≥ 44 px tall, red text button with the stop icon and "Stop job application team" (wraps when long), `data-testid="mobile-run-settings-stop"`, disabled and reading "Stopping job application team…" while pending; no `aria-label`/`title` override | The icon at the right of the member's name with "Stop run" only as `aria-label` | Visible meaning on a phone; QR-001 |
| Desktop form choice | `named` when `origin !== 'delegated' && cardNode !== null` (a member shown; it stops `props.name`), or when `origin === 'delegated' && owner !== cardNode` (a copy's member shown; it stops the copy). Text: `t(pending ? 'runSettings.stoppingNamed' : 'runSettings.stopNamed', { name })`. The line sits under `RunSubjectHeader`, before the switch, with the same test ids (`existing-run-stop` / `run-member-stop`) | Changing only the tooltip | One rule for both origins |
| Desktop icon kept | The root view (Team/Org/agent run), the group view of a copy, a delegated agent run's own view: the icon in the header slot with today's label | — | REQ-003, AC-005 |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate Compatibility Mechanism | Why It Was Considered | Rejection Decision | Clean-Cut Replacement / Removal Plan |
| --- | --- | --- | --- |
| Keep `runSettings.delegated.stop` as an alias | Fewer touched files | Rejected | Rename all usages |
| A client-side "never grey" fallback for old nodes | Mixed versions | Rejected (DESIGN.md rule 9) | Node owns the rule |

## Derived Layering (If Useful)

N/A.

## Change / Refactor Sequence

**Build go (the PM, 2026-12-04):** beta.10 is published and verified, and the merge freeze on `personal` is lifted. The branch is rebased onto the current `origin/personal` (see `handoff-sr-002.md`). Use only the isolated test instance: the founder's nodes are not on beta.10 and are his. No release. Merging into `personal` follows the normal route (Delivery, with the PM's merge go).

1. **Red tests first** (each fails on the current code):
   - contracts `tests/team-aggregate-status.test.mjs`. `foldLiveTeamStatus`:
     - `[]` → `idle`;
     - `['offline','offline']` → `idle`;
     - `['offline','running']` → `running`;
     - `['offline','error']` → `error`;
     - `['initializing']` → `initializing`.
   - server `tests/unit/agent-collaboration/execution/run-status-service.test.ts`:
     - A registered local `agent_team` whose agents are all offline answers `idle` in the snapshot.
     - A member's change to offline while the others are offline tells `idle`.
     - Unregistration tells `offline` even when every agent was already offline.
     - Re-registration tells `idle`.
     - `agent_org` the same.
     - `agent` kind is unchanged.
     - A peer Team is unchanged (`offline` when all offline).
   - server `tests/unit/agent-collaboration/delegation/task-run-control.test.ts`: `runOwnStatus` of an active Team with all leaves offline → `idle`; not active → `null`.
   - web `components/mobile/views/__tests__/MobileRunSettings.spec.ts`:
     - A live `team` scope, member "Member B" of "Stop Three": a button with the visible text "Stop Stop Three" whose accessible name equals it, outside `mobile-run-settings-subject`, with no stop button in the subject row; one click calls the Team stop.
     - Pending: "Stopping Stop Three…", disabled.
     - `agent_org` scope: "Stop <Org name>".
     - `agent` scope: the icon with `aria-label` "Stop run", unchanged.
     - A stopped run: no stop.
   - web `components/run-settings/__tests__/ExistingRunSettings.copies.spec.ts` (or a sibling spec):
     - Origin member with a member subject: the text "Stop <Team name>" in a line outside the header (`existing-run-stop`), no icon in the header.
     - Root view: the icon with "Terminate team".
     - A copy's member: "Stop <copy name>" (`run-member-stop`) outside the header.
     - The copy's group view and a delegated agent run's own view: the icon.
   - AC-002: a web unit test that the composer Stop in a Team copy's member view sends `INTERRUPT_GENERATION` with that member's `agent_run_id`. Find an existing one first (`agentTeamRunStore` / `TeamStreamingService` specs); add it only if missing.
2. **Contracts:** add `foldLiveTeamStatus` and update the `runState` comment; build the contracts.
3. **Server:** `RunStatusEntry` gets the `runLive` flag, the state rule and the tell on registration change. `runOwnStatus` uses the live rule for an active Team.
4. **Web:** export `savedRunName` and use it at both `name:` sites; rename the keys (en, zh-CN, 3 usages, their tests); change the phone stop row and the desktop named stop line.
5. **Probe SGD-09** in `stop-generation-probe.mjs` (REQ-004, AC-001, and AC-007 in the renderer), on the same stack:
   - Setup:
     - A Team "Stop Three <tag>" of three AGY members (`a` coordinator, `b`, `c`) through the same GraphQL calls.
     - The probe's own `/ws/run-status` client (`ownerSocketUrl`): `SUBSCRIBE {runs:[{kind:'agent_team', runId}]}`, keeping each agent's latest status and the run's state. The reproduction script's run-status reader is the model.
   - Steps (each Stop is the user's click in the composer; open each member by its row `workspace-team-member-<teamRunId>-<memberAddress>`):
     1. Open the Team (focuses `a`) and send `hello`.
     2. Hold a turn on `b`, `c` and `a` (`holdTurn`).
     3. Assert all three are `running`.
     4. Open `b` and press Stop once.
   - Assert:
     - Exactly one `INTERRUPT_GENERATION` up frame, carrying `b`'s `agent_run_id`.
     - `b` leaves `running`.
     - `a` and `c` stay `running` for at least 3 s after that.
     - The run state stays `running`; the stored Team stays active.
   - Then stop `a` and `c` by their own Stops and assert:
     - The run state is `idle`.
     - The Team row's `team-aggregate-status-dot` has `data-status="idle"`.
   - Then `terminateAgentTeamRun` (API) and assert:
     - The run state is `offline`.
     - The dot has `data-status="offline"`.
   - Add SGD-09 to the header comment and `--cases`.
6. **Phone probe:** add the MSP-67 assertion (visible text, not in the subject row). MSP-67 uses the scripted Grok Build runtime; use Grok sparingly (the PM's note).
7. **Docs** (Delivery syncs; listed here so nothing is missed):
   - `autobyteus-server-ts/docs/modules/projects.md:1192-1199` (Task page: an active Team is never `offline`).
   - `autobyteus-web/docs/agent_execution_architecture.md:~625` (the node's Team status: live → never offline).
   - `autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md:156-164` (one sentence on a live Team/Org's state).

## Key Tradeoffs

- **Rule on the node vs on the web.** The node owns the run's own state (G-A4) and knows liveness. A web rule would need liveness the run lists don't hold, and would split one fact.
- **Org-mounted Team and peer Teams deferred.** Both lack a liveness input today. Adding one is a separate contract change (FU-729-01/02). His case (a standalone Team or a Team copy on this node) is covered.
- **Text button vs tooltip.** Phones have no tooltip, and the Task asks for unambiguous words on the phone (DEC-001).

## Risks

- **A gap between registration and the first observe.** On registration, `idle` is told before the agents' statuses are read; a Team that starts working reads `running` a moment later. This is acceptable: it is live.
- **Probe timing on a loaded machine.** SGD-09 holds three turns at once. Run it under TESTING.md's load rule (one heavy run at a time, 1-minute load under 40).

## Guidance For Implementation

- Reproduction to start from: `evidence/repro/team-member-stop-repro.mjs`. Build first: `pnpm -C autobyteus-server-ts prepare:source && pnpm -C autobyteus-server-ts build`. Then run `env -i PATH="$PATH" HOME="$(mktemp -d)" TMPDIR="$TMPDIR" node tickets/in-progress/team-member-stop-729/evidence/repro/team-member-stop-repro.mjs --worktree <repo> --out <fresh dir> --runtime antigravity_cli`.
  - Before the fix, R2's Team state after Stop on `a` is `offline`. After the fix it must be `idle`, and R3's must be `offline`.
  - The Codex run (`--runtime codex_app_server`) must stay `idle`.
- The phone and desktop stop must keep their test ids, so existing probe cases (MSP-67…70, 458/522 cases) still find them.
- Do not change `resolveTeamStatus`, member dots, or any stop operation.
- Untracked build output from my investigation build sits in the worktree: `autobyteus-application-backend-sdk/dist/`, `autobyteus-application-sdk-contracts/dist/`. Do not commit them.
