# Design Review Report

autobyteus-80: application runs can be deleted and show their real status, on one run machinery (SR-004).

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/application-runs-delete-and-status-80/requirements-doc.md` (Approved at SR-004; AC-006, AC-014 and SCN-010 reworded, intended behavior unchanged)
- Upstream Investigation Notes: `tickets/in-progress/application-runs-delete-and-status-80/investigation-notes.md` (A-01…A-28, passes 2 to 4)
- Upstream Solution Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/solution-revision-record.md` (SR-001…SR-004)
- Reviewed Design Spec: `tickets/in-progress/application-runs-delete-and-status-80/design-spec.md` (SR-004, Ready)
- Supplemental Task Artifacts Reviewed:
  - `use-case-spines.md` (SR-004)
  - `handoff-sr-004.md`
  - `follow-ups.md`
  - `probes/sd01-application-run-status.e2e.test.ts`
  - `probes/sd02-application-run-deletion.e2e.test.ts`
  - `probes/sd02-run.log`
- Relevant Solution Revision IDs: SR-004, which supersedes SR-003. SR-002 has no review result.
- Architecture Review Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: `2`
- Trigger: the Solution Designer's handoff `handoff-sr-004.md` (Architecture Design Complete, Large / High), which answers ARCH-REV-001.
- Prior Review Round Reviewed: `1` (`ARCH-REV-001`, Fail)
- Latest Authoritative Round: `2`
- Current-State Evidence Basis:
  - Platform worktree `/home/autobyteus/workspace/autobyteus-80` at `f4e4110574`. Its code equals base `dc9113da0e`.
  - Lead Radar worktree at `246f0ca`.
  - Each statement below cites the files opened. The design is not built yet. The walks are code readings, the designer's and mine.
- Skill basis: the team's design principles as renumbered on 2026-12-09. The numbers below are the new ones, for example Principle 10 for the overlap check, 13 for the composition root and 19 for the walk.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: the change spans the creation path of every run, the integrations boundary, one collaboration exclusion rule, a published SDK capability, and deletion across two databases. Unchanged since round 1, and confirmed.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements and intended behavior understood:
  - REQ-001…011, AC-001…018, SCN-001…014.
  - DEC-007: one run machinery.
  - DEC-008: a removed app's run keeps the Application rules.
  - The SR-004 rewording of AC-006, AC-014 and SCN-010 matches preserved behavior. I checked it against the code; see AR-003 and AR-004 below.
- Relevant existing behavior and evidence confirmed: everything from round 1, plus the fourth pass, which I rechecked at the cited lines.
- Scope guardrail confirmed: as in round 1. REQ-011 covers the user's agents reaching an app's run. The reverse direction is not in this ticket (see FU-003).
- Every prospective blocking `Design Impact` finding traces to an approved ID: `Yes`. No finding is blocking.
- Remaining material ambiguity: None.
- Statements about existing code the design relies on, opened at their cited lines:

  **Collaboration exclusion (cross-run and peer paths)**
  - Cross-run `deliverUnrelated` resolves the target through `RunningAgents.rootOf`: `cross-run-message-delivery.ts:247-258`. Confirmed.
  - The peer receiver resolves the target the same way: `remote-message-receiver.ts:102-111`. Confirmed.
  - `rootOf` is built on `statusesOf`: `running-agents.ts:27-40`. So filtering `statusesOf` covers both paths. Confirmed.
  - Team members are activated through the agent manager (`configured-agent-activation-planner.ts:137, 190-195`). So `getActiveRun(memberId)` can read a member's stamp. Confirmed.

  **Router direct post and peer link check**
  - The router's direct post has no check after `getActiveRun`: `global-agent-run-message-router.ts:157-175`. Confirmed. The planned check is placed correctly.
  - The peer `accept` path resolves only linked roots (`storedLinkCheck`, `:124-130`). App runs have no links, so it is neutral. Confirmed.

  **Readers the investigation classed as neutral or read-only**
  - `CollaborationRootResolver` is reached only for identities that a deciding path chose: `collaboration-root-resolver.ts:56-90`, `collaboration-composition.ts:267-293`. Confirmed.
  - `collaboratorPortOf` is used only by the read-only candidates query: `collaborator-root-port-resolver.ts`, `agent-run-collaboration.ts:50`. Neutral, confirmed.
  - The background-tasks view is a query only (`agent-background-task-view.ts:90-92`).
  - The GraphQL run mutations take no command for a live app run apart from `terminate`, which is routed (`agent-run.ts:153-160`, `agent-team-run.ts:194-208`).

  **Startup recovery order (AR-003)**
  - The platform build creates the scope eagerly: `build-application-platform-runtime.ts:139-141`. This happens before listen, and `recoverAfterListen` runs after listen, in both hosts: `server-runtime.ts:238-249` and `start-standalone-application-host.ts:290-332`. Confirmed.

  **Deletion liveness (Pass 2)**
  - The agent history catalog refuses a run that is still active: `releaseForHistory` → `AgentRunManager.getInstance().hasActiveRun` (`standalone-run-liveness.ts:25-60`, `agent-run-history-catalog-service.ts:270-286`). `getInstance` is the one process manager and throws if it is not initialized (`agent-run-manager.ts:86-99`; supervisor `:180`).
  - The team catalog refuses a managed team run: `withInactiveHistoryMutation` (`team-run-history-catalog-service.ts:133-183`, `agent-team-run-manager.ts:278-287`).
  - Confirmed: after the merge, both checks see app runs, so the dropped `isLive` had no remaining reader.

  **Busy-run recorder wiring**
  - The restart-resume composition already receives `running.runningAgents` (`build-studio-server.ts:368-370`). The new edge from the busy-run recorder is therefore feasible.

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Pass | Pass | Pass (DS-003 with Lead Radar's order) | Confirmed | — |
| BEH-002 | Contract | Pass | Pass | Pass (DS-004 order, idempotence, AC-006 stated) | Confirmed | — |
| BEH-003 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-004 | User | Pass | Pass | Pass (bounded spine `followApplicationRun` present) | Confirmed | — |
| BEH-005 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-006 | User | Pass | Pass | Pass (DS-005 / DS-021) | Confirmed | — |
| BEH-007 | User | Pass | Pass | Pass | Confirmed | — |
| UC-006 U1–U4, U6–U10, U13, U13b, U19 | Contract / Operational | Pass | Pass | Pass | Confirmed | — |
| UC-006 U5 / DS-012 | Operational | Pass | Pass (recovery named) | Pass (attach-before-recovery invariant, tested in both hosts) | Confirmed | — |
| UC-006 U11, U12 / DS-018, DS-019 | Contract | Pass | Pass (indirect readers classified) | Pass (one rule in `RunningAgents`, before every delivery path) | Confirmed | — |
| SCN-014 (removed app's run continued) | User | Pass | Pass | Pass by my walk, but no use case or spine in the design | Confirmed | AR-009 (Low) |

## Use Case Coverage Verdict

`Fail` (Low): one approved scenario has no use case (AR-009). All others are listed with status and spines.

| Requirement Scenario | Listed As (Behavior ID / missing) | Has Its Spines? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| SCN-001…003 (deletion, refusals) | U17, U18 | Pass | Pass | Unknown or other app's ID and still-live refusal included |
| SCN-004…006 (status, read-only, Runs-list delete) | U14–U16, U20 | Pass | Pass | — |
| SCN-007, SCN-008 (start, tools) | U1–U4 | Pass | Pass | — |
| SCN-009 (stop) | U6–U8 | Pass | Pass | — |
| SCN-010 (restart) | U5, U11 | Pass | Pass | Recovery included |
| SCN-011 (run-ID messages, listing) | U12 | Pass | Pass | Cross-run, peer, direct post, team ID |
| SCN-012 (definition change) | U10 | Pass | Pass | — |
| SCN-013 (standalone host) | U19 | Pass | Pass | — |
| SCN-014 (continue a removed app's run) | missing | Fail | Fail | AR-009: a Changed behavior (today the run gets the user's integrations), covered only by a Data Contract row |
| Preserved: user's own delete/archive | U21 | Pass | Pass | Passing through |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `use-case-spines.md` | Pass | Pass | Pass (SCN-014: AR-009) | Pass (profile writer wording: AR-007) | Pass | AR-007, AR-009 (Low) |
| `probes/sd01-…`, `probes/sd02-…`, `sd02-run.log` | Pass | Pass (inventory rows added) | Pass | Pass | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | FU-003 added by this review |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Refactor + larger requirement | — |
| Root-cause classification is explicit and evidence-backed | Pass | Duplicated run machinery; git history | — |
| Refactor decision is explicit | Pass | Yes (DEC-007) | — |
| Refactor decision is supported by the concrete design sections | Pass | Profile, manager rule, `RunningAgents` rule, scope, coordinator, removal plan, self-check | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `applicationExecutionContext` / `applicationBinding` (read facts) | Pass | Pass | Pass | Pass | Pass | Pass |
| `AgentRun.executionProfileKind`, `AgentRunExecutionProfile` (memory) | Pass | Pass (one per kind; stamped once) | Pass | N/A | Pass (one derivation; readers read the stamp) | Pass |
| SDK `delete`, protocol op, feed `agentActivityRevision`, `RUN_OWNED_BY_APPLICATION`, Lead Radar `deleteSearch` | Pass | Pass (order, per-step idempotence, ownership, AC-006) | Pass (validation table and examples, refusals included) | Pass (SD-02) | Pass | Pass |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Run metadata, team trees (read); deletion of records | Not Affected | Pass | Pass | N/A | Pass | No stored shape changes |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Owner Clear? | Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-007, DS-008, DS-016 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-009, DS-010, DS-011 | Local / secondary / return | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-012 | Primary | Pass | Pass (input restore and startup recovery) | Pass | Pass | Pass | Pass | Pass |
| DS-013, DS-014, DS-015 | Primary | Pass | Pass | Pass (DS-013's owner is the host) | Pass | Pass | Pass | Pass |
| DS-017, DS-018, DS-019 | Primary | Pass | Pass | N/A | Pass | Pass (rule in `RunningAgents`, asked before every delivery) | Pass | Pass |
| DS-020, DS-022 | Primary | Pass | Pass | N/A | Pass | Pass (split) | Pass | Pass |
| DS-001, DS-002, DS-005, DS-021 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-003, DS-004, DS-006 | Primary / return | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-023, DS-024 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `AgentRunManager.beginActivation` (profile rule) | Pass | Pass | Pass | Pass | No caller argument |
| `ApplicationExecutionScope` over `ApplicationRunAccess` | Pass | Pass | Pass | Pass | Its contents are stated inconsistently: AR-006 (Low) |
| `RunningAgents` (collaboration exclusion) | Pass | Pass | Pass | Pass | Every path that turns a run ID into a delivery target asks it; collaboration code never reads the stamp itself |
| `ApplicationOrchestrationHostService.deleteRunBinding` | Pass | Pass | Pass | Pass | Liveness left to the catalogs |
| History application entries | Pass | Pass | Pass | Pass | Host is the only caller |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Who started a run | Pass | Pass | N/A | Pass | Stored fields |
| Collaboration exclusion | Pass | Pass | N/A | Pass | Extends `RunningAgents` |
| Deletion liveness | Pass | Pass | N/A | Pass | Existing catalog checks; `isLive` dropped |
| Remove a stored run, end a binding, feed, protocol | Pass | Pass | N/A | Pass | Extend |
| Lead Radar deletion | Pass | Pass | Pass | Pass | One new sequence owner over existing repositories |

## Ownership Overlap Verdict

I checked the design's three passes against the code. For each new owner I searched myself (`RunningAgents`, `releaseForHistory`, `withInactiveHistoryMutation`, `assertAcceptingRuns`, the publication constructors).

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| App admission | `application-execution-scope.ts:47-60` | One owner (scope) | Pass | — |
| "Is this live run an app's" | the manager stamps `executionProfileKind`; the coordinator and `RunningAgents` read it | One owner | Pass | Two things share the name `profileKindOf`: AR-008 (Low) |
| App run outside the node's collaboration | `running-agents.ts:27-40`; `cross-run-message-delivery.ts:248`; `remote-message-receiver.ts:104`; router `:157-175` | One owner (`RunningAgents`) | Pass | — |
| Run must not be live to be deleted | `standalone-run-liveness.ts:48-60`; `team-run-history-catalog-service.ts:137`; planned `isLive` | One owner (catalogs) | Pass | — |
| Startup restore vs restart resume | recovery `:88-111`; `restart-resumer.ts:167` | Separate | Pass | Different input (open bindings vs busy roots) and different consequence |
| Per-app stop vs platform stop | `application-run-control-service.ts:59-61`; coordinator `:17-30` | Separate | Pass | The bindings are ended in one case and left for recovery in the other |
| `applicationRunOf` vs `executionProfileKind` | lookup store; run config | Separate | Pass | They differ after app removal (DEC-008) |
| Scope admission vs process-close admission | scope; supervisor `:442-444` | Separate | Pass | — |
| Run service, publication service, session authority instances | one class each | One owner per class, two configurations | Pass | Recorded deviation |

The file mapping follows each "One owner" verdict.

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Run machinery ↔ application platform | Pass | Pass | Pass | Pass | Machinery reads only `ApplicationExecutionContext` |
| `ApplicationRunAccess` contents | Fail | Fail | Pass | Fail (Low) | AR-006: the profile builder's needs (projection and snapshot stores, workspace manager) are not in the list, and the platform receives catalogs although the forbidden rule bars "catalog services" |
| Collaboration paths → `RunningAgents` → manager read | Pass | Pass | Pass | Pass | Router and busy-run recorder get a constructor input |
| Host → history entries, stores, feed | Pass | Pass | Pass | Pass | — |

Composition root and late connection (Principle 13): `Pass`.
- `attachApplicationProfile` meets all three conditions:
  - Condition 1: nothing activates an app run before the attach. This includes binding recovery, because the attach happens in the platform build, before `recoverAfterListen`. The invariant is stated and tested.
  - Condition 2: a missing profile throws, and a second attach throws.
  - Condition 3: there is no cycle.
- The remaining `AgentRunManager.getInstance()` lookups (router, liveness, `AgentRunService`) fail loudly when uninitialized and resolve to the one manager.
- The publication service's silent fallbacks are removed.

## Interface Boundary Verdict

| Interface | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `profileKindOf(config)`, `AgentRun.executionProfileKind`, `attachApplicationProfile` | Pass | Pass | Pass | Low | Pass |
| `RunningAgents.isOutsideCollaboration(agentRunId)` | Pass | Pass | Pass | Low | Pass |
| `ApplicationRunAccess` | Pass | Pass | Pass | Low | Pass (contents: AR-006) |
| `delete(bindingId)`, `deleteRunBinding`, `deleteApplicationRun` / `deleteApplicationTeamRun`, `deleteBinding`, `deleteBindingLookups`, `agentActivityChanged`, `deleteSearch` | Pass | Pass | Pass | Low | Pass |

Empty indirection (Principle 8): `Pass`. The profile is data. `ApplicationRunAccess` is a narrowed set of what the scope's port uses. The two configured instances of the run services and of the publication service are recorded deviations, and their reasons hold:
- the routing would loop if the app used it (`agent-run-service.ts:161-164`);
- each publication instance has its own relay (`published-artifact-publication-service.ts:198`).

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-execution` (profile, manager, supervisor) | Pass | Pass | Pass | Pass | — |
| `application-platform/execution` | Pass | Pass | Pass | Pass | Builds no machinery |
| `agent-collaboration/running` + asking paths | Pass | Pass | Pass | Pass | — |
| `run-history`, `application-orchestration`, `application-engine`, SDK, web, Lead Radar | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Per-copy run dependencies → profile | Pass | Pass | Pass | Pass | — |
| User/app run removal | Pass | Pass | Pass | Pass | One private removal, two entries |

## Shared Structure Tightness Verdict

| Shared Structure | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlap Risk Controlled? | Core Vs Variant Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `AgentRunExecutionProfile` | Pass | Pass | Pass | Pass | Pass | Shared deps stay on the manager |

Derived consumers listed with a decision for each (Principle 14): `Pass`. Direct readers and indirect readers are classified (investigation, fourth pass), and I checked the classification against the code. `statusesOf`'s readers are listed.

One vocabulary (Principle 9): `Fail` (Low). `profileKindOf` names both the pure rule over a config and `RunningAgents`' read of a live run's stamp (AR-008).

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Matches The Intended Owner? | Re-Tightened After Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-run-execution-profile.ts`, `application-execution-profile-builder.ts`, `process-run-supervisor.ts` | Pass | Pass | Pass | Pass | — |
| `running-agents.ts` (rule only there) | Pass | Pass | N/A | Pass | — |
| Scope files row in the Final mapping ("…; liveness; …") | Pass | Fail (stale) | N/A | Pass | Statement only: AR-007 (Low) |
| Deletion, observation, SDK, web, docs, Lead Radar files | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Two new server files, one new Lead Radar file | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant Piece Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Kernel builder and the scope's own instances; `NO_TEAM_DEFINITION_FOLLOWING`; stub relay; runtime add-on; publication fallbacks and helpers; boundary tests; supervisor name; build-input fields; follower sentence; recorder comment | Pass | Pass | Pass | Pass | The self-check added the missing items; "not dead" items checked |

Dead code outside the touched files: FU-002 (from round 1).

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Run machinery | No | Pass | Pass | — |
| SDK | No | Pass | Pass | Additive (DEC-003) |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–7 (collaboration tests written first against today's code) | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Example Needed? | Present And Clear? | Bad Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Profile choice, missing profile, app stop, exclusion, stream branch, session binding, Lead Radar | Yes | Pass | Pass | Pass | — |
| Deletion order | Yes | Fail (stale) | Pass | Fail (Low) | AR-007: the example still says "end → live check → remove runs", but Pass 2 dropped the live check |

## Design Walk Verdict

`Pass`, with one gap: SCN-014 is not walked by the design (AR-009). I walked it, and it works without a change.

My walks against the code:
- **U12, U11 (run-ID messages from a user agent).**
  - To an app team member: `deliverUnrelated` → `rootOf` sees no app agents → null → the router's team-ID check → `isOutsideCollaboration` → "not running".
  - To an app standalone agent: the same up to the router. That agent is in no root, so the router's planned check is what stops the direct post.
  - From a peer: `rootOf` → null → `TARGET_NOT_RUNNING`.
  - The busy-run recorder skips app runs.
  - Members of an app's team reach each other through their own root (`:110-124`), so that path stays open.
- **U5 (startup).** The build attaches the profile, then listen, then recovery. A restore without the profile would throw, the error would be swallowed, and the binding would be orphaned. That is why the order is tested.
- **U18 (delete).**
  - Order: end the binding → remove its runs → delete the lookup rows → delete the binding rows → feed.
  - A run that is still live is refused by the catalogs. The message comes from the catalog, for example "Run is active. Terminate it before deleting history." The app shows it.
  - An absent run is deleted; another app's ID resolves.
- **SCN-014.** The studio stream: `applicationRunOf` finds none, because the app's lookup rows went with the app. The session is therefore a normal one, and the studio `AgentRunService` restores the run. The manager reads the record (application), and the run gets the Application factories.
  - App tool routes resolve to none, without an error (`application-agent-tool-capability.ts:57-74`, `getDeclarationSnapshot` null → skipped).
  - The run has no integrations and is excluded from collaboration and from restart, as DEC-008 intends.
- **Dependencies.** Every edge in `use-case-spines.md` §5 is used by a spine step. The exception is the gap in `ApplicationRunAccess`'s stated contents (AR-006).
- **Change inventory.** It covers the area, and every removal names its replacement.

## Material Premise Validation

### MP-001: a user agent's run-ID message reaches an app team member after the merge

- Record from round 1, still `Reachable` for the design as it stood then.
- SR-004 puts the rule in `RunningAgents.statusesOf`, so `rootOf` answers null for an app member on every path that uses it, and the router checks `isOutsideCollaboration` before a direct post.
- Consequence now: none. AR-002 is resolved, and the before/after tests prove it.

### MP-002: Model Routing switches an app run's runtime

- `Not Reachable`. Carried from ARCH-REV-001.

### MP-003: an app's agent messages a user's running agent by run ID

- Related requirement: none in this ticket. REQ-011 covers the opposite direction.
- Initiating basis: `Contract`. `send_message_to` always offers `target_agent_run_id` (`send-message-to-parameter-schema.ts:16-21`). App team members have the tool (DS-009). An app agent processes content from outside, such as Lead Radar's web results.
- Forward path, today and unchanged by the merge:
  1. There is one process dispatcher and router (`collaboration-composition.ts:345-346`).
  2. The sender's own root does not own the target, so the message goes to `crossRun.route` → `deliverUnrelated`.
  3. `rootOf(user target)` finds the user's root.
  4. `senderRoot` resolves the app team's root through the process root directory (`collaboration-composition.ts:267-270`). App team roots register there today (`agent-team-run-manager.ts:137, 182, 224`; the kernel builder passes no directory of its own).
  5. `exchange` delivers.
  6. An app standalone agent takes the router's direct post (`:157-175`), which has no sender check.
  7. Nothing in the router, dispatcher or cross-run delivery tests the sender for being an application's run.
- Consequence: an app's agent (no integrations) can put a message into a user's running agent, which has integrations.
- Reachability: `Reachable` by reading. I did not run it.
- Review consequence: not a finding against this design. It exists today, and the merge neither reaches nor exposes it, because the sender side already reads the process root directory. It is recorded as urgent follow-up **FU-003** (ticket-scope: an old security risk near the change, not exposed by it).

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

All open findings are `Low`. None blocks implementation. Each changes a statement in the design, not what is built.

### AR-006: `ApplicationRunAccess` contents are stated inconsistently

- Type: Design Impact (statement). Severity: `Low`. Category 4.
- Protects: REQ-010. Scope: Within Approved Scope. Changes approved behavior: No.
- Problem, with evidence:
  - The list of members has gaps:
    - Dependency Rules (`design-spec.md`, "`processRunSupervisor.applicationRunAccess` is…") and `use-case-spines.md` §5 list the members and say each is "used by the scope's port".
    - The Publication line has the profile builder build the Application publisher "over the shared projection and snapshot stores and the live-run read passed in `ApplicationRunAccess`".
    - The publisher's constructor needs `activeRunReader`, `workspaceManager`, `projectionStore`, `snapshotStore` and the relay (`published-artifact-publication-service.ts:61-90`). With the fallbacks removed, all of them are required.
    - The stores and the workspace manager are in neither list. The Removal plan lists `workspaceManager` as a build-input field to drop, "exact list fixed in implementation".
  - The rules contradict each other:
    - The same list puts "the process catalogs (run rows)" into `ApplicationRunAccess`.
    - Dependency Rules forbids "the application platform importing catalog services".
    - Run rows need only `getCatalogRow` (`application-execution-run-rows.ts:14-15`).
- What implementation does meanwhile:
  - Give the profile builder the process projection and snapshot stores (not new instances, to keep one cache per folder) and the workspace manager, through the platform's build input.
  - Pass the catalogs as `Pick<…, "getCatalogRow">`.
  - Read the forbidden rule as "no catalog mutation from the platform".
- Required update for the Solution Designer: name these members, and word the forbidden rule that way.

### AR-007: stale statements left after overlap Pass 2 and the self-check

- Type: Design Impact (statement). Severity: `Low`. Category 10.
- Problem: three statements were not updated.
  1. Concrete Examples, "Deletion order": "end → live check → remove runs → …". Pass 2 dropped the live check, and the removal now refuses a live run.
  2. Final File Responsibility Mapping, the scope files row: "…; stop app runs; liveness; run rows…". The scope no longer owns liveness.
  3. `use-case-spines.md` §2, the profile row: "Written by: composition (General) and `ApplicationExecutionScope` (Application)". The spec says the process run supervisor (General) and the application profile builder (Application).
- What implementation does meanwhile: follow DS-004 and the Data Contract's order, which are correct.
- Required update: correct the three statements.

### AR-008: `profileKindOf` names two different things

- Type: Design Impact (naming). Severity: `Low`. Category 6.
- Problem:
  - `profileKindOf(config)` is the pure rule over a run's config (Interface Boundary Mapping).
  - "a `profileKindOf(agentRunId)` read of the manager" is `RunningAgents`' dependency (Dependency Rules; `use-case-spines.md` §5). It reads a live run's stamp: the bounded spine `manager.getActiveRun(id)?.executionProfileKind`.
  - That is one name for two concepts with different inputs (Principle 9).
- What implementation does meanwhile: give `RunningAgents` a differently named read, or the manager's `getActiveRun`, and keep `profileKindOf` for the config rule only.
- Required update: rename it in the two places.

### AR-009: SCN-014 has no use case or spine

- Type: Design Impact (coverage). Severity: `Low`. Category 1 (Use Case Coverage).
- Protects: REQ-010, SCN-014, DEC-008.
- Problem:
  - SCN-014 (the user continues a run of an app he removed) is a Changed behavior. Today that run gets the user's integrations; after the merge it gets the Application rules.
  - The design covers it with one Data Contract row only. It is not in the use-case list, has no spine and no walk, and the test list has no test for it (bad-practice pattern "A Use Case Left Off The List").
  - My walk shows it works without a change (see Design Walk Verdict), so nothing different gets built.
- What implementation adds: a server test. A removed app's run, continued from the studio, is restored with `executionProfileKind` application, has no integration variables and no app tool routes, and answers "not running" to a user agent.
- Required update: add the use case with its spine, a walk row and that test.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 9 | AR-009 (Low) (AR-003, AR-004, AR-005 resolved) |
| 2 | Data Contract And Persisted-Data Transition | 10 | — (AR-001 resolved) |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 9 | AR-006 (Low) (AR-002 resolved) |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 9 | AR-008 (Low) |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 9 | AR-007 (Low) |

- Overall: `9.6/10`. Every category is at or above the bar of 9. There is no open Medium or High finding.

## Classification

`Design Impact` (Low only: AR-006…AR-009). Not blocking.

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`), with the Low findings named. The Solution Designer is notified for information; the four statement fixes are theirs.

## Residual Risks

- The merge has been read, not built. The escalation trigger in the design spec covers a reader of live runs missed by the classification. The boundary test asserts one manager.
- FU-003 (urgent): an app's agent can message a user's running agent by run ID, today and after the merge. It is outside this ticket, and the Solution Designer sends it on at once.
- Team-run removal is not prototyped. The team catalog fails when the history row exists but the tree file is missing (`team-run-history-catalog-service.ts:142-147`); that needs corrupted data. Mentioned for the server tests.
- When a delete races a run that is still stopping, the app receives the catalog's message "Run is active. Terminate it before deleting history." Its wording addresses a user, not the app, but it is an accepted refusal and a retry completes. Suggestion, not a finding: the host could reword it when it rejects.
- Suggestion (not a finding): the stream handler's app-session mode is the only guard against studio commands on a live app run. A narrowed observation type would make that guard structural. The design spec already lists this as optional guidance.

## Latest Authoritative Result

- Review Decision: `Pass`.
- Material-Premise Gate: `Pass`.
  - MP-001 no longer drives a finding (AR-002 resolved).
  - MP-002 is Not Reachable.
  - MP-003 is Reachable today but outside this ticket (FU-003).
- Score: overall `9.6/10`. No category is below 9. These categories are at 9 because of Low findings:
  - category 1: AR-009
  - category 4: AR-006
  - category 6: AR-008
  - category 10: AR-007
- Notes: round 2 (`ARCH-REV-002`) of SR-004. All five ARCH-REV-001 findings are resolved and verified in the current artifacts and the code.
