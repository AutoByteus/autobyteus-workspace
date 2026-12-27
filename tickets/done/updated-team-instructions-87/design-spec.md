# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-007` (an application can tell which member a run is, also after it left; answers CRR-002, CR-003)
- Approved requirements baseline: `requirements-doc.md`, SR-007: SR-003, approved by the user, 2026-12-26 (DEC-001, DEC-002), and DEC-006 to DEC-008, UC-014 by the Solution Designer within his direction, user informed
- Behavior-defining supplements: `None`
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read, 2026-12-26: `references/design-principles.md`; repository `DESIGN.md`; `autobyteus-server-ts/docs/design/data_migration_guideline.md` sections 1 to 3; `references/design-examples.md` example 4 (heading list)
- Conflicts with project principles: `None`

Server paths are under `autobyteus-server-ts/src/`. `orch/` = `application-orchestration/`.

## Current-State Read

- **Instructions.** `MemberExecutionContextBuilder` keeps each team's text in `summaryCache` for the life of the process. A team member's context, its text included, is built once per member handle (`FlatTeamAgentExecutionHandle.createHandle`), and `ConfiguredAgentExecutionHandle.buildAgentRunConfig` passes that same context at every start. The agent's own text is read at every start. A single agent already builds its context at each start (`standalone-run-agent-handle.ts:91`).
- **Install.** File replace, Update, Reinstall and Reload all go through `ApplicationPackageCommandService` to `ApplicationCatalogTransitionService.runPackageTransition`. It stops the application's worker only (`ApplicationReentryService.prepareParticipants`). For a file and for the list, everything that can be checked (download, unpack, validation) is checked before it. Reload checks nothing before it, and its folder has no old copy to go back to. The return to service already honours the user's stop mark.
- **Stop.** `ApplicationRunControlService.stop` marks the application, holds its events, ends each open binding, removes its computers and stops the worker. It never rejects: a failure is `lastFailure`. Stop and Enter of one application run one after the other.
- **Program off, conversations open.** A binding stays open until its conversation ends. When AutoByteus starts, recovery observes each open binding again, which starts a single agent's run at once and a Team run with its members not started; the program stays off. An install then returns the application through the same recovery, but a live run is only observed again.
- **Members.** A Team run follows its definition live and at its restore. `followsTeamDefinition` leaves out application runs by one condition; nothing else in the mechanism does. The application's binding has its own copy of the members, written at launch only.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`
- Size rationale: about 18 server files, 3 web files, 5 SDK files and 2 sample applications, all inside existing owners; no new file, service or endpoint.
- Architectural risk: `High`
- Risk rationale: installing now stops live agents; a stored record gets an optional field and is rewritten when members change; the member handle's start sequence loses a state.
- Escalation trigger: any need for a new stored record, a change of an `@autobyteus/application-*` package, or a second way to stop an application.

## Architecture Investigation Evidence

`Read` at `345c4471a4`, except the reproduction.

| Source | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- |
| `probes/updated-instructions.mjs`, `evidence/before/result.json` | Every reported case, on a built server | The start for the built-server test | — |
| `agent-collaboration/execution/backends/configured-agent-execution-handle.ts` 430–485, 219, 293 | The inner handle already treats "configuration is being prepared" as not stopped, not releasable yet, and checks for a closed root afterwards | The context can be built there; the outer `construction` state is then never pending | — |
| `orch/services/application-run-control-service.ts`; `application-engine-launcher.ts` `ensureReady`, `stop` | Stop is idempotent; a stop waits for a start under way; an app being replaced refuses host calls (`REENTERING`) | Stop first, then today's transition | — |
| `orch/services/running-applications-feed.ts` `STATE_OF` | What "running" means to the windows: starting, ready or stopping | One meaning for the node and the question (AR-001) | — |
| `orch/services/application-reentry-service.ts` `quarantineParticipants`; `recoverParticipants` | A failed preparation quarantines the application, and a later install does not lift that | The stop is done before the preparation: its failure refuses the install and leaves the application as Stop leaves it | — |
| `orch/services/application-run-binding-continuation-service.ts` `shutDownIfIdle`, `endAsIdle`, `reopenEnded`; `application-run-observer-service.ts` `attachBinding` | A quiet run is ended by its owner, and an ended one restored and observed, for agents and teams, in the binding's queue. The two events of an ended binding come from the transition to TERMINATED only | Both halves without that transition take an open conversation up again, unseen by the application (AR-001) | Proved by the built-server test |
| `agent-execution/backends/shared/workspace-skill-materializer.ts` `acquireResolved` | A workspace's skill folder belongs to its source folder while any live run holds it; another source for the same name is refused ("Workspace skill path collision"). A run's end releases it | Runs of the old version must end before a run of the new version starts (UC-014) | — |
| `application-orchestration-recovery-service.ts` `resumeApplication` | A binding whose run cannot be observed becomes ORPHANED, which nothing reopens | Not used for a run this change ended: it becomes TERMINATED, which can be reopened | — |
| `application-agent-streaming/services/application-agent-stream-runtime-source.ts` 52–78 | A whole-team connection drops the events of anyone who was no member when it connected | The producer comes from the event's own member (AR-002) | — |
| `application-package-command-service.ts` `installStaged`, `reloadApplicationPackage` | A file or listed package is validated before the transition; a folder's Reload is not, and its rollback always throws | A broken file or listed package is refused with nothing stopped; Reload: Design Walk, UC-011 | — |
| Readers of a binding's members and run lookups (searched) | Address → run: `application-agent-target-authorization-service.ts`, `application-agent-conversation-service.ts`, `postRunInputInternal`. Run → binding: `requireBindingForRun`, `resolveBoundMemberMemoryDir`, `listRunPublishedArtifacts`, `application-run-ownership-service.ts`, the lookup table (rebuilt from the binding records at each recovery), computers' owners through it. Run → name: `application-computers/application-computer-event-relay.ts:57`. Members → live events: the stream source, through `producers` | A removed member's run must stay the binding's, or its artifacts answer "is not bound", its ownership check throws and its computers lose their owner | — |
| Applications that read the public binding (searched in SR-007) | Run → member: `applications/brief-studio/backend-src/services/brief-artifact-reconciliation-service.ts` (live event and catch-up), `applications/socratic-math-teacher/backend-src/services/lesson-artifact-reconciliation-service.ts` (catch-up); `docs/custom-application-development.md` and `application-computers.ts:14` tell every developer to do it. Address → member: the backend SDK's target address | With current members only, the last work of a member that left is refused (IMP-17). The public binding must say who left | — |
| `run-history/services/team-run-execution-tree-location-service.ts` `listInTree` | Locates former members too | A former member's artifacts are found | — |
| `domain/application-run-binding-record-codec.ts` | Reads a record without the new field | No migration | — |
| `agent-team-execution/services/team-flat-execution-callbacks.ts` | A new member of an application's run gets the application context like the others | Its application tools work | Proved by the built-server test |
| autobyteus-97 and -98 (branches, not merged) | See Risks | Where this change is placed at the merge | — |

## Intended Change

An agent of a team reads the team's text whenever it starts. Installing over a running application first runs the existing Stop. When its program is off, its open conversations at rest are taken up again on the new version instead, and nothing else about it changes. An application's Team run follows its definition like any other, and the binding is told its members, and those that left, by the run's existing lifecycle report. An application reads both.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-006, UC-009 to UC-011, UC-014. Areas: the member handle and its context; the membership planner's scope rule; the team run's lifecycle report; the application's binding record and its readers; the package transition; the return of an application's open conversations after it; a page's whole-team connection; one question in the window; the public Team binding and the two sample applications that look up a run's member in it; docs.
- Derived consumers of the binding's members: `toPublicApplicationAgentBinding` (members and former members), the lookup table (both), `__autobyteus_run_binding_members` (members), the readers in the evidence table, the server's and the applications'. Run → member goes through one function, `applicationMemberOfRun`: Brief Studio, Socratic Math Teacher, `application-computer-event-relay.ts` (a former member's computer event now carries its name). The stream source names the producer from the event. Of `ObservedRunLifecycleEvent`: `ApplicationRunObserverService` only.
- Deliberately left alone: **Remove** (FU-002); `reloadAndReenter`, which repairs one quarantined application; `followsOrgDefinition` (an application cannot start an Org); the Update, Reinstall and Reload buttons, which ask nothing today; `ApplicationExecutionProducer` and the events, which keep their shape.
- Follow-ups: FU-001, FU-002

## Terminology

`Former member` and `Follows its definition` as in `GLOSSARY.md`; the second entry changes (application runs follow).

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | New run → cached team text | New run → member's start reads the text | DS-001 |
| UC-002 | Changed | Reopen → restore, no following → cached text | Reopen → restore follows the definition → binding's members → start reads the text | DS-003, DS-001 |
| UC-003, UC-004 | Changed | Install → worker stopped, agents run on | Install → Stop → install → stays stopped; Enter; UC-002 or UC-001 | DS-002 |
| UC-005 | Changed | Members unchanged | As UC-002; live, when a team that an application shares with the user is edited; a connected page shows the new member | DS-003, DS-005 |
| UC-006 | Changed | Cached text | Start reads the text; also for a member stopped alone | DS-001 |
| UC-007 | Passing through | The open conversation keeps its text | Same: the text is read at a start only | DS-001 |
| UC-008 | Passing through | Own runs keep members, warned once | The same rule, now for application runs | DS-003 |
| UC-009 | Changed | As UC-001 to 005 | The same; a returning member keeps its run | DS-003 |
| UC-010 | Changed | Its open conversations run on with old texts | No Stop, no mark, no event (but for a conversation that cannot be restored). After the commit each open conversation at rest is taken up again | DS-004 |
| UC-012 | Passing through | — | Another application is not touched | DS-002 |
| UC-011 | Changed | Rolled back, the old version runs on | Stop fails → refused. Install fails after it → rolled back, still stopped. A folder's Reload cannot go back: as today, the application is unavailable with the reason | DS-002 |
| UC-013 | Passing through | — | Unchanged (FU-001) | DS-001 |
| UC-014 | Changed | The old version's agents hold the workspace's skill folders; the new ones cannot start | Running: the Stop ended every run, so nothing is held. Off: every conversation at rest is ended before the first is brought back | DS-002, DS-004 |

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship | Status |
| --- | --- | --- | --- | --- |
| `probes/updated-instructions.mjs` | Reproduction | AC-001, 002, 004, 005 | Implementation turns it green | Current |

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (instructions) and `Behavior Change` (install, members)
- Current design issue found: `Yes`: a second, never updated copy of the team's text, and a value read once for something that starts many times
- Structural triggers: *second holder of a fact*: fires for the team's text; both copies go. The binding's members are also a copy of the tree's: it is kept, because the application reads its bindings without the run being loaded, and gets one writer after launch. *Duplicated logic*: `collectBindingRunIds` exists three times and would be changed three times; it becomes one function
- Deliberate deviations: `None`
- Root cause classification: `Missing Invariant` ("what an agent is told is read when it starts")
- Refactor needed now: `Yes`, limited: the member handle's `construction` state, and the one function above
- Evidence and response: evidence table; DS-001, DS-003
- Rejected: **clearing the cache on the definition signal.** The definition service already answers the current definition from memory; the cache saves nothing, and a member restarted in an open team would keep its old text.
- Rejected (AR-001, the first version of this design): **an application with open conversations counts as running.** It would stop and mark an application he has not opened since AutoByteus started, unseen.
- Rejected: **`shutDownIfIdle` as it is.** It tells the application that its conversations ended, and that event starts its program.
- Rejected: **leaving open conversations alone.** After every start of AutoByteus, an application with one agent would answer its open conversations with the old text; that is the fault he reported.
- Rejected (CR-003, first version): **the public binding says nothing of members that left.** An application then cannot place their last work.
- Rejected (CR-003): **the artifact event's producer also carries the member address.** It repairs the live event only; the catch-up after a missed event, and a computer matched to its member, would still fail. It also changes a type that every agent event uses.
- Rejected (CR-003): **the application remembers run and address itself**, a second copy of a fact in every application; **the application drops such work**, which loses what the user's agent made.
- Rejected: **the binding's readers ask the team run's tree.** Each needs the run loaded or its file read; more code and a slower path for the same answer.
- Intentional deferrals: Remove (FU-002)

## Data Contract (Mandatory)

- Contract location: this section
- Shown to the user: in the message that reports this design; no answer needed

| Record / Message | Stored Where, Or Boundary | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `ApplicationAgentBindingRecord` (existing) | Application's `platform.sqlite`, `__autobyteus_run_bindings.summary_json` | `runtime.members` (existing; `TEAM_RUN`) | The run's **current** members; until now, those at launch | Launch service, then the run observer | Address → run readers; public binding |
| | | `runtime.formerMembers?: ApplicationAgentTeamBindingMember[]` (new; `TEAM_RUN`; replaces `formerMemberRunIds` of SR-004, never released) | Members the definition removed, with the address each had: still this binding's runs. Absent: none | Run observer | `bindingRunIds`; public binding |
| `ApplicationAgentTeamBinding` (existing, public) | Boundary to applications (backend and page) | `runtime.formerMembers?: ApplicationAgentTeamBindingMember[]` (new, optional) | The same. Not a target: `members` alone says whom one can write to. Absent also on an older AutoByteus | `toPublicApplicationAgentBinding` | `applicationMemberOfRun` |
| `ObservedRunLifecycleEvent` (existing) | In process | `phase: "MEMBERS"` (new) with `members: {memberAddress, agentRunId}[]` and `formerMembers: {memberAddress, agentRunId}[]` | The Team run's members now, and those that left. Sent before `ATTACHED`, and after every membership change | `TeamRunService.observeTeamRunLifecycle` | Run observer |

- The event becomes a union, so the two fields exist on `MEMBERS` and nowhere else.
- A member's `displayName` is the last part of its address, by `getAgentTeamAddressBasename`. One function in `orch/domain/models.ts`, `bindingMember({memberAddress, agentRunId})`, makes every stored entry, current or former, for the launch service and the observer (AR-004). The event carries no name.
- Identities: the binding ID and team run ID never change. A member is its address; a former member is its run ID, as its address may be taken by another.
- Invariants: `members` and `formerMembers` name different runs, and addresses are unique within `members` only: a former member's address may have a new holder, or another former one (checked by the codec). `formerMembers` is written and published only when not empty. No contract version changes: the field is optional.
- Lifecycle: written when the run is observed and its members differ from the stored ones; a returning member moves back. Status is never touched by it.

```json
// after a version without /checker and with /editor
{ "runtime": { "subject": "TEAM_RUN", "teamRunId": "team_1", "definitionId": "…",
    "members": [ { "memberAddress": "/writer", "displayName": "writer", "agentRunId": "run_w" },
                 { "memberAddress": "/editor", "displayName": "editor", "agentRunId": "run_e" } ],
    "formerMembers": [ { "memberAddress": "/checker", "displayName": "checker", "agentRunId": "run_c" } ] } }
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-002, UC-005 | Reopen: restored tree's members | Tree | Members, former runs, lookups, then ATTACHED | Yes |
| UC-005 | The application writes to `/editor`, to `/checker` | `members` | — | Yes: reached; refused `INVALID_TARGET` |
| UC-005 | It reads a file `/checker` published | `bindingRunIds`; tree for the folder | — | Yes |
| UC-005 | `/writer` is replaced while it drafts; its draft is published at the end of its turn, live or found by the catch-up | `applicationMemberOfRun(binding, run)` → `/writer` | The application's own tables | Yes |
| UC-009 | `/checker` returns | Tree (same run) | Back in `members`, out of the former runs | Yes |
| UC-005 | The server restarts | Lookups rebuilt from `bindingRunIds` | — | Yes |
| UC-008 | Unusable definition | Tree unchanged | Nothing | Yes |
| UC-010 | An open conversation is taken up again | Binding | Members if changed; status, unless it could not be restored | Yes |

- Checks against real data: `None needed`: records without the field are today's records, read by today's codec.

## Persisted Data / State Transition Decision

- Subject: the binding record in each application's `platform.sqlite`; one row per conversation. The Team run's tree is unchanged in shape; `formerMembers` in an application's tree is new in value only.
- Decision: `Directly Usable — No Migration`
- Rationale: an optional field whose absence has a true meaning. Old bindings take their members when they are next observed. An older AutoByteus ignores the field, and reads the former runs as not bound.
- Checklist of the guideline: 1 need: none; 2 availability: a binding that cannot be read behaves as today; 3 to 8: no migration; 9 evidence: codec test without and with the field; 10 lessons: section 3, compatible changes.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, 002, 006, 007 | - | A member's start | The runtime gets the current texts | `ConfiguredAgentExecutionHandle` | The fault |
| DS-002 | Primary End-to-End | UC-003, 004, 010 to 012 | - | Install, Update, Reinstall, Reload | New version in place, application stopped | `ApplicationCatalogTransitionService` | DEC-002 |
| DS-004 | Bounded Local | UC-010 | DS-002 at `recoverParticipants` | An open conversation at rest | The same, its agents started on the new version | `ApplicationRunBindingContinuationService` | AR-001 |
| DS-005 | Return-Event | UC-005 | DS-003, after the committed change | A member's event | The page connected to the whole team | `ApplicationAgentStreamRuntimeSource` | AR-002 |
| DS-003 | Return-Event | UC-002, 005, 008, 009 | A Team run's restore, or a definition change | The run's committed members | The binding and its lookups | `ApplicationRunObserverService` | DEC-001, REQ-005 |

**Area:** the files in the mapping below.

## Primary Execution Spine(s)

- **DS-001:** `input or start → FlatTeamAgentExecutionHandle → ConfiguredAgentExecutionHandle.buildAgentRunConfig → buildMemberExecutionContext callback → MemberExecutionContextBuilder.build → AgentTeamDefinitionService.getDefinitionById → AgentRunConfig → runtime`
- **DS-002:** `ApplicationPackageCommandService (checked, staged package) → ApplicationCatalogTransitionService → ApplicationRunControlService.stopBeforeReplacement (each application of the package) → ApplicationReentryService.prepareParticipants → swap → commit → recoverParticipants (stop mark kept) → window: page closes by the running feed`

## Return Or Event Spine(s)

- **DS-003:** `AgentTeamRunManager.restoreTeamRun (followStored) or TeamDefinitionChangeListener → TeamMembershipPlanner → committed tree → TeamRunService.observeTeamRunLifecycle: MEMBERS → ApplicationRunObserverService → ApplicationRunBindingStore.persistBinding → ApplicationRunLookupStore.replaceBindingLookups`

- **DS-005:** `a team member's event → ApplicationAgentStreamRuntimeSource (producer from event.execution) → ApplicationAgentStreamSubscription → page`

## Bounded Local / Internal Spines

- **DS-004**, attached at DS-002, `recoverParticipants`, after `resumeApplication` and before the application is `ACTIVE`: `ApplicationReentryService → ApplicationRunBindingContinuationService.takeUpOpenConversationsAgain → first every open binding, each in its queue: owner's quiet check → observer off → run ended; then every ended one, each in its queue: run restored → observer on (MEMBERS, ATTACHED)`. Two passes, because a run still alive holds the workspace's skill folders of the old version. It is a no-op for an application that was stopped: it has no open conversation.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | The member's handle gives the inner handle a function instead of a finished context. The inner handle calls it each time it prepares a start, so team text and handoff wiring are those of that moment. While it waits it counts as preparing, as it does today for the workspace. A failure is a failed start, told as one. | Handles, context builder, definition service | Inner handle | — |
| DS-002 | For `update` and `reload`, before anything is prepared, each application of the package that is running is stopped as by the user. The first failed stop rejects the install with its reason: nothing is replaced, and the application is as Stop leaves it (Stop again repeats). Then today's transition. The mark keeps the application stopped through the commit and through a rollback. | Command service, transition, run control, reentry | Transition | Serialization per application in run control |
| DS-004 | An application whose program is off keeps its open conversations. After the new version is in place, those at rest are all ended by their owners and then all restored, as a restart of AutoByteus does: its agents start on the new texts, and its team follows the new members. The binding stays open and the application is told nothing. One that works is left alone and keeps its text until it next starts. The same runs after a rollback (the old version is read again) and after the repair of a quarantined application. | Reentry, continuation service, run owners, observer | Continuation service | A run that cannot be restored: its binding ends as TERMINATED, so it can be reopened later and then says why. Only then is the application told, by the usual event of an ended conversation, which starts its program |
| DS-005 | A whole-team connection shows whoever of the team speaks: the producer is made from the event's own member. A connection to one member filters by its run, as today. | Stream source | Stream source | — |
| DS-003 | A restore follows the definition before the run is observed, so the first report already names the new members. The observer stores them and then handles `ATTACHED`; a reopen resolves only after both. A live change is reported the same way. | Planner, team run service, observer | Observer (the binding's one writer while a run is open) | Lookups follow the record |

## Spine Actors / Main-Line Nodes

As named in the chains above.

## Ownership Map

```text
ConfiguredAgentExecutionHandle (agent-collaboration/execution/backends/; existing, modified)
- Decides: when a member starts, and with which configuration
- Now: holds one finished member context. After: holds `buildMemberExecutionContext`, calls it in buildAgentRunConfig,
  and checks there that the context names this member
- Does not own: what the context says (MemberExecutionContextBuilder)

FlatTeamAgentExecutionHandle (agent-team-execution/local/; existing, modified)
- Creates: the inner handle, now synchronously, when first needed. After: no `construction` promise
- Keeps: `activationFence` for a member without an inner handle

MemberExecutionContextBuilder (agent-team-execution/services/member-team-context-builder.ts; existing, modified)
- After: reads the team's text in each build; holds no text

TeamMembershipPlanner (agent-team-execution/membership/; existing, modified)
- Decides: which runs follow. After: every one but a copy of a configured placement

TeamRunService.observeTeamRunLifecycle (existing, modified)
- Publishes: the run's lifecycle. After: also its members, from the tree

ApplicationRunObserverService (orch/services/; existing, modified)
- Holds or writes: the binding while its run is observed. After: also its members and former runs
- Does not own: who is a member (the Team run's tree)

ApplicationRunControlService (orch/services/; existing, modified)
- Decides: Enter and Stop, the stop mark. After: also `stopBeforeReplacement`
- Does not own: when a package is replaced (the transition)

ApplicationRunBindingContinuationService (orch/services/; existing, modified)
- Decides: how an open conversation is ended at rest and brought back. After: also takes the open ones of an application
  up again, from the halves of `endAsIdle` and `reopenEnded`, without the end in between
- Does not own: whether a run is quiet (its owner); when it is asked (reentry)

ApplicationReentryService (orch/services/; existing, modified)
- Decides: how an application returns to service. After: its open conversations are on the version in place

ApplicationAgentStreamRuntimeSource (application-agent-streaming/services/; existing, modified)
- Decides: which run events a connection gets, and from whom. After: names the producer from the event

ApplicationCatalogTransitionService (orch/services/; existing, modified)
- Decides: the order of a package change. After: starts with the stop for `update` and `reload`
```

## Thin Entry Facades / Public Wrappers

`N/A`: none added.

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why It Exists | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| `bindingRunIds(record)` in `orch/domain/models.ts` | DS-003 | Observer, launch, recovery, ownership, host | Every run that is the binding's: its own, members, former members | Three copies today, two more readers | A reader forgets the former members |

## Existing Capability / Subsystem Reuse Check

| Need | Search Terms | Places | Existing Holder | Decision | If New, Why |
| --- | --- | --- | --- | --- | --- |
| Stop an application with its agents | `endRunBinding`, `stopMarks` | Server | `ApplicationRunControlService.stop` | Reuse | — |
| "Is running" | `RunningApplicationState`, `getStatus` | Server, web | `STATE_OF` in the running feed; `runningApplicationsStore.isRunning` | Reuse: the map is read through one exported function | — |
| End a quiet conversation, bring one back | `prepareIdleShutdown`, `restoreAgentRun`, `restoreTeamRunForInput` | Server | `ApplicationRunBindingContinuationService` | Reuse its halves | — |
| Following members, notices, former members | `followStored`, `formerMembers` | Server | `agent-team-execution/membership/` | Reuse | — |
| Telling the application platform of a run's change | `ObservedRunLifecycleEvent` | Server | Team lifecycle report | Extend by one phase | — |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Members that left | `formerMembers` | Yes | Yes (the tree, the event, the stored and the public binding) | Low | — |
| Stop before an install | `stopBeforeReplacement` | Yes | Yes ("Replace" in the window and docs) | Low | — |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | The team's text | Definition service; `summaryCache`; the handle's context | One owner | Definition service | Both copies removed |
| 1 | A run's members | Team run's tree; the binding | Separate owners | The tree decides; the binding is the application's stored view, read without the run. A change to what a member's binding entry shows touches the binding only | One writer, fed by the tree |
| 1 | Runs of a binding | Three `collect…RunIds`, two inline checks | One owner | `bindingRunIds` | Copies removed |
| 1 | Which member a run is | Two applications' own lookups; the computer event relay | One owner | `applicationMemberOfRun` beside the binding's type | The three call it |
| 1 | "Running" | Feed's `STATE_OF`; a new check in run control | One owner | The feed's function, for the install and for the question | Run control calls it |
| 1 | A member's `displayName` | Launch service; the observer (new) | One owner | `bindingMember` | The launch service's own line goes |
| 2 | All above | — | Nothing new | — | — |

## Ownership Boundaries

The transition never writes the stop mark or ends a run itself. The observer never reads the tree. The team run service knows nothing of bindings.

## Boundary Encapsulation Map

| Boundary | Encapsulates | Callers | Forbidden Bypass | If Too Thin |
| --- | --- | --- | --- | --- |
| `ApplicationRunControlService` | Stop marks, order of a stop | Gateway, transition | The transition calling `endRunBinding`, the launcher or the marks | — |
| `ApplicationRunObserverService` | Binding writes while observed | Launch, recovery, continuation | The team run service or listener writing the binding | — |

## Dependency Rules

| From | To | Used By | Allowed / Forbidden |
| --- | --- | --- | --- |
| `application-catalog-transition-service.ts` | `application-run-control-service.ts` (type) | DS-002 | Allowed; given by `build-application-platform-runtime.ts` |
| `application-run-control-service.ts` | `running-applications-feed.ts` (`runningStateOf`) | DS-002 | Allowed; the feed does not import run control |
| `application-reentry-service.ts` | `application-run-binding-continuation-service.ts` (type) | DS-004 | Allowed; given by `create-application-orchestration-services.ts`. The continuation service does not import reentry |
| `application-orchestration/domain/models.ts` | `agent-collaboration/domain/agent-team-address.ts` | DS-003 | Allowed; a member's display name is its address basename (added by implementation, AR-006) |
| `application-agent-stream-runtime-source.ts` | `agent-collaboration/domain/agent-team-address.ts` | DS-005 | Allowed; the producer is named from the event's own member (added by implementation, AR-006) |
| `agent-team-execution/**` | `application-orchestration/**` | — | Forbidden (as today) |

| Contract | Owner | Imported By | Spine |
| --- | --- | --- | --- |
| `ObservedRunLifecycleEvent` | `runtime-management/domain/observed-run-lifecycle-event.ts` | Team run service, observer, gateway | DS-003 |

Collaborators are constructor arguments. Process-wide bindings added: `None`.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `ConfiguredAgentExecutionHandle` option `buildMemberExecutionContext(): Promise<MemberExecutionContext>` | One member | Its context now | — | Replaces `memberExecutionContext`; the name of the existing callback |
| `ApplicationRunControlService.stopBeforeReplacement(applicationId): Promise<void>` | One application | Stops it if it runs, or rejects with Stop's `lastFailure` | Application ID | In the application's queue. It acts when `runningStateOf(status)` is set, or when the application is already marked stopped and still has an open binding (its last Stop did not finish: repeat it). Else nothing, no mark |
| `ApplicationRunBindingContinuationService.takeUpOpenConversationsAgain(applicationId): Promise<void>` | One application's open bindings | DS-004; logs a failure per binding and never rejects | Application ID | ATTACHED and FAILED bindings; all are ended before the first is restored. The second pass reads each binding again in its queue and leaves one that is no longer ATTACHED or FAILED: the user may stop a run between the passes (AR-008) |
| `applicationMemberOfRun(binding, agentRunId): ApplicationAgentTeamBindingMember \| null` | One run of a binding | Its member, current or former; `null` for a single agent's binding and an unknown run | Run ID | A pure function in `@autobyteus/application-sdk-contracts`, exported by the backend and the frontend SDK |
| `runningStateOf(status)` | Engine status | The feed's state, or `null` | — | Today's `STATE_OF`. The window's question asks `runningApplicationsStore.stateOf(id) !== null`, the same list |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Selector Risk | Action |
| --- | --- | --- | --- | --- |
| All above | Yes | Yes | Low | — |

## Subsystem / Capability-Area Allocation

| Area | Concerns | Spines | Decision |
| --- | --- | --- | --- |
| Agent collaboration, team execution | Fresh context; who follows; members report | DS-001, DS-003 | Extend |
| Application orchestration | Stop before a replacement; open conversations after it; binding's members | DS-002, DS-003, DS-004 | Extend |
| Application agent streaming | Producer of a team event | DS-005 | Extend |
| Web, Applications page | The question's sentence | DS-002 | Extend |

## Draft File Responsibility Mapping, Final File Responsibility Mapping

Same as the target mapping below; no file is added.

## Reusable Owned Structures Check, Shared Structure Tightness Check

| Structure | File | Why Shared | Redundant? | Must Not Become |
| --- | --- | --- | --- | --- |
| `bindingRunIds` | `orch/domain/models.ts` | Five readers of one rule | No | A lookup of anything else |
| `bindingMember` | `orch/domain/models.ts` | Two writers of one entry | No | — |

## Applied Patterns

`None`.

## Target Subsystem / Folder / File Mapping

| Path | Change | Responsibility After | Must Not Contain | Replaced By |
| --- | --- | --- | --- | --- |
| `agent-team-execution/services/member-team-context-builder.ts` | Modify | Reads the text at each build | `summaryCache`, `resolveSummary` | `getDefinitionById` |
| `agent-team-execution/local/flat-team-agent-execution-handle.ts` | Modify | Passes the callback; creates the inner handle synchronously | `construction` | The inner handle's preparing state |
| `agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | Modify | Builds the context at each start; the identity check moves there | A stored context | — |
| `agent-team-execution/membership/team-membership-planner.ts` | Modify | Follows unless a copied placement; comment | The application condition | — |
| `agent-team-execution/services/team-run-service.ts` | Modify | `MEMBERS` before `ATTACHED` and on the `MEMBERSHIP` event | Bindings | — |
| `runtime-management/domain/observed-run-lifecycle-event.ts` | Modify | Union with `MEMBERS` | — | — |
| `orch/domain/models.ts`, `orch/domain/application-run-binding-record-codec.ts` | Modify | The field, `bindingRunIds`; decode, check and publish it | `formerMemberRunIds` | `formerMembers` |
| `autobyteus-application-sdk-contracts/src/application-agent-bindings.ts`, `index.ts`, `application-computers.ts` (comment) | Modify | The optional public field; `applicationMemberOfRun` | — | — |
| `autobyteus-application-backend-sdk/src/index.ts`, `README.md`; `autobyteus-application-frontend-sdk/src/index.ts` | Modify | Export the function; say what the two lists are | — | — |
| `applications/brief-studio/backend-src/services/brief-artifact-reconciliation-service.ts` | Modify | Finds the producer's member by the function, live and in the catch-up; the catch-up reads former members' runs first, then the current ones, so that of the files not recorded yet a current member's is taken last (a file already recorded is skipped, so a former member's file that only the catch-up finds still replaces a current member's file that arrived live; live, the file published last is shown, AR-009) | Its own lookups over `members` | `applicationMemberOfRun` |
| `applications/socratic-math-teacher/backend-src/services/lesson-artifact-reconciliation-service.ts` | Modify | The same in its catch-up | Its own lookup | `applicationMemberOfRun` |
| `application-computers/application-computer-event-relay.ts` | Modify | The producer's name by the function | Its own lookup | `applicationMemberOfRun` |
| `application-platform/execution/application-execution-scope-contracts.ts`, `orch/services/application-agent-target-authorization-service.ts` | Modify | A Team target without `producers`; the single agent's `producer` stays (CR-004) | A list of members in the target | — |
| `orch/services/application-run-observer-service.ts` | Modify | Stores the reported members | `collectBindingRunIds` | `bindingRunIds` |
| `orch/services/application-run-binding-launch-service.ts`, `application-orchestration-recovery-service.ts` | Modify | — | Their copies | `bindingRunIds` |
| `orch/services/application-run-ownership-service.ts`, `application-orchestration-host-service.ts` | Modify | "Is this run the binding's" by `bindingRunIds`; a bound run other than the binding's own is a member's, present or former, for its folder and artifacts | Checks over `members` for a run ID | `bindingRunIds` |
| `orch/services/application-run-control-service.ts` | Modify | `stopBeforeReplacement` | — | — |
| `orch/services/running-applications-feed.ts` | Modify | Exports `runningStateOf` | — | — |
| `orch/services/application-catalog-transition-service.ts`, `application-platform/runtime/build-application-platform-runtime.ts` | Modify | The stop first, for `update` and `reload` | — | — |
| `orch/services/application-run-binding-continuation-service.ts` | Modify | `takeUpOpenConversationsAgain`; the halves it shares with `endAsIdle` and `reopenEnded` | — | — |
| `orch/services/application-reentry-service.ts`, `application-platform/runtime/create-application-orchestration-services.ts` | Modify | Calls it for each application that returns | — | — |
| `application-agent-streaming/services/application-agent-stream-runtime-source.ts` | Modify | Producer from the event's member | `resolveTeamAgentProducer` | `getAgentTeamAddressBasename` on `event.execution.memberAddress` |
| `agent-team-execution/membership/*` (others), `application-package-command-service.ts` | Keep | — | — | — |
| `autobyteus-web/components/applications/ApplicationInstallDialog.vue`, `localization/messages/{en,zh-CN}/applicationsPage.ts` | Modify | The sentence, while an application of that package is in the running list | A stop of its own | — |

Docs, in the same change: `docs/design/collaboration_model.md` §2.1; `docs/modules/agent_team_execution.md` (Membership Follows The Definition, Restore And Persistence); `applications.md` (package lifecycle; Running, Stopping); `application_orchestration.md` (reentry, binding and lookup); `application_listing.md` (file replace, Update, Reinstall); `prompt_engineering.md` (when texts are read); all in `autobyteus-server-ts`; `GLOSSARY.md` (Follows its definition, Former member); `docs/design-cases.md` (Case 85, written with this design as Case 80; renumbered at the merges of the base); `docs/custom-application-development.md` (a binding's `members` are the current ones and `formerMembers` those that left; `applicationMemberOfRun` for a file's or a computer's run, instead of a search in `members`; an install stops the application).

## Folder Boundary Check

`N/A`: no folder changes.

## Derived Layering

`N/A`.

## Legacy Removal Policy (Mandatory)

- Obsolete in this scope: the plan below
- Compatibility wrappers, dual paths or fallbacks kept: `None`

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `summaryCache`, `resolveSummary` | The fault | A read per build | — |
| `memberExecutionContext` option of the inner handle | Fixed at creation | `buildMemberExecutionContext` | Its tests give a function |
| `construction` in the member handle, its waits, "Member context construction is pending" and "construction cancelled" | Dead after the change: creation is synchronous | The inner handle's preparing state and closed-root check | `getHandle` still waits for `activationFence` |
| `tree.applicationBinding === null` in `followsTeamDefinition` | DEC-001 | — | Two unit tests state the old rule |
| Three `collect…RunIds` | One rule | `bindingRunIds` | — |
| `resolveTeamAgentProducer` | A member list that can be old | The event's member | — |
| `producers` of a Team target, its construction and the fixtures' values | No reader since CR-002's fix (CR-004) | — | — |
| `formerMemberRunIds` in the record, the event and the docs | Run IDs alone cannot say who it was | `formerMembers` | Never released: no reader for the old name |
| Three lookups run → member over `members` | They miss those that left | `applicationMemberOfRun` | — |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Replacement |
| --- | --- | --- | --- |
| A setting for applications that rely on fixed members | The old rule was documented | Rejected | One rule for every team. An application that looks up a run's member uses `applicationMemberOfRun`; no other code changes |
| Keeping removed members in `members` | Their files stay readable | Rejected | `formerMembers`, apart; an application would write to a member that is gone |

## Concrete Examples / Shape Guidance

```ts
// application-run-control-service.ts
stopBeforeReplacement(applicationId: string): Promise<void> {
  return this.serialized(applicationId, async () => {
    const open = await this.dependencies.bindingStore.listNonterminalBindings(applicationId);
    const unfinishedStop = this.dependencies.stopMarks.isStopped(applicationId) && open.length > 0;
    if (!runningStateOf(this.dependencies.controller.getStatus(applicationId)) && !unfinishedStop) return;
    const status = await this.stopNow(applicationId);          // the body of today's stop()
    if (status.lastFailure) throw new Error(`… could not be stopped, so it was not replaced: ${status.lastFailure}`);
  });
}
```

```ts
// application-run-binding-continuation-service.ts
const ended = [];
for (const binding of open) if (await inQueue(binding, () => this.endIfQuiet(binding))) ended.push(binding);
for (const binding of ended) await inQueue(binding, () => this.bringBackOrEnd(binding));
// endIfQuiet: prepare; not quiet → false, it keeps its text until it next starts; else endRun (endAsIdle without its transition)
// bringBackOrEnd: bringBack (reopenEnded without its status check); it fails → endedAsIdle: TERMINATED, can be reopened
// A failure of one binding, in either pass, is logged and does not stop the others.
```

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| Where the stop is | Before `prepareParticipants` | Inside it | A failed preparation quarantines the application |
| The members report | Its own phase, before `ATTACHED` | Members inside `ATTACHED` | A live change has no `ATTACHED`; one handler serves both |

The window's sentence, after the present text, only while running. English: "It is running. Replacing it stops it and its agents. It starts again the next time you enter it." Chinese: "它正在运行。替换会停止它和它的智能体。下次进入时它会重新启动。"

## Change / Refactor Sequence

1. DS-001 with its removals. 2. `bindingRunIds` and the field. 3. `MEMBERS`, the observer, the planner's rule, the stream source. 4. The stop, the sentence. 5. The open conversations. 6. Docs. Each step leaves a working state.

## Key Tradeoffs

- **A new member's model in an existing conversation** is its agent's own default, else the team run's, both checked: the platform's rule for every team. What Configure has saved for that member counts for new conversations. Giving it to old ones is autobyteus-98's subject.
- **An agent that works while its application's program is off** (the program crashed, or it was resumed after a restart of AutoByteus) is not cut off by an install: nobody told him it would be. It answers that conversation with the old text until it next starts.
- **An agent of the old version that works while the program is off** also keeps its skill folders until its run ends. A new agent that has a skill of that name in another folder cannot start until then. Accepted: it needs work without the program, and a moved skill, at the moment of the install.
- **An install takes a little longer** for an application with many open conversations: they are ended and restored, the work every start of AutoByteus does.
- **A second application in the package that cannot be stopped** leaves the first one stopped. He enters it as usual.

## Risks

- **autobyteus-97** (in review) moves the team's lifecycle report to `agent-team-execution/services/team-run-lifecycle-observer.ts`, builds every event in `runtime-management/domain/observed-run-lifecycle.ts`, and changes the ownership service. Whoever merges second puts `MEMBERS` there. Check that a repeated `ATTACHED` after `FAILED` keeps the stored members.
- **autobyteus-98** (in implementation) stores waiting switches by binding and member address, and changes the binding store and the continuation service. At the merge check: a waiting switch of a member that left is dropped or never applied, and one saved for an address whose agent changed does not reach the new agent unseen. It takes a quiet member's stop as "used from its next message", which DS-001 serves. Both changes split the same helpers of the continuation service, and 98 applies waiting switches in recovery: they stay after `resumeApplication` and start only after DS-004 has finished, because a switch starts a run (AR-008).
- An application that stored a member's address and no longer has it gets the existing refusal.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001, UC-006, a member stopped alone | Pass | — |
| UC-002, UC-005 | Fixed | A removed member's files, computers and ownership check would have failed: `formerMembers` |
| UC-005: a member is replaced while it works, and publishes its file at the end of its turn | Fixed (CR-003) | The application could not tell whose file it was and refused it. Now `formerMembers` says it, live and in the catch-up |
| UC-003, UC-004, Enter pressed during the install | Pass | Enter waits for the stop. If it then starts the old program, the transition stops it, and no agent can start (`REENTERING`). He has entered it, so it is no longer marked stopped |
| UC-007 | Pass | The text is read at a start only |
| UC-008 | Pass | The planner's refusal; the binding is not written |
| UC-009 | Pass | Old → new → old: the member returns with its run, out of the former runs |
| UC-010 after a restart of AutoByteus: one agent's conversation, a team's | Fixed (AR-001) | It was stopped and marked. Now: DS-004; the application is off, unmarked and not in the list, before and after. The question says nothing, truthfully |
| UC-010: the new version no longer has the agent of an open conversation | Pass | Its restore fails → TERMINATED, not ORPHANED: an older version installed again continues it |
| UC-014 while running | Pass | Stop ends every run of the application before the replacement; the folders are free |
| UC-014 while off: two open conversations use a skill the new version moved | Fixed | One after the other, the first could not be brought back while the second still held the old folder. Now all are ended first |
| UC-012 | Pass | — |
| UC-005, a page connected to the whole team | Fixed (AR-002) | The new member's events had no producer: DS-005 |
| UC-011: file or list | Fixed | The stop inside the preparation would have quarantined the application: moved before it. A broken package is refused before anything is stopped |
| UC-011: Reload of a broken folder | Pass, as today (AR-005) | Nothing is checked before, and there is no old copy: the application and its agents are stopped, and it is unavailable with the reason until the folder is repaired. Its conversations are kept |
| UC-011: he installs again after a stop that failed | Fixed | The program may be off then, its run still open: the unfinished Stop is repeated |
| Server restart with open conversations | Pass | Recovery observes, the restore follows, `MEMBERS` updates the binding |
| Overlap, dependencies, inventory, removals | Pass | — |

## Guidance For Implementation

- Reproduction to start from: `probes/updated-instructions.mjs` (run command in the investigation notes; the built `dist` in the worktree is from before the last merge: build again).
- Tests: turn the probe into the built-server test beside `tests/e2e/applications/app-pages/application-run-control.e2e.test.ts` (AC-001 to AC-005); AC-002 also with AutoByteus restarted and the application not entered, for a single agent's conversation and a team's: new texts, still open, not marked, the program off, no `RUN_TERMINATED`; UC-014, running and off: a skill moved to another folder under two open conversations, and an agent renamed; a unit check that no run is restored before the last is ended; AC-004 also with a page connected to the whole team while the team is edited: the new member's answer arrives, and with Brief Studio's writer replaced while it drafts: its draft appears in the brief, live, and by the catch-up when the live delivery was missed; integration for AC-006 and AC-007; codec, observer, planner, builder, handle, continuation and stream source units; component test of the question.
- `ApplicationExecutionScope` and the gateway pass the event through unchanged.
- An implementation that needs more than this reports it instead of adding a mechanism: the user asked for the simplest first version.
