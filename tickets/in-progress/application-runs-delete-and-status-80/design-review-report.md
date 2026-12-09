# Design Review Report

autobyteus-80 — application runs: delete and real status, on one run machinery (SR-003).

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/application-runs-delete-and-status-80/requirements-doc.md` (Approved at SR-003)
- Upstream Investigation Notes: `tickets/in-progress/application-runs-delete-and-status-80/investigation-notes.md` (A-01…A-28, second and third passes)
- Upstream Solution Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/solution-revision-record.md` (SR-001…SR-003)
- Reviewed Design Spec: `tickets/in-progress/application-runs-delete-and-status-80/design-spec.md` (SR-003, Ready)
- Supplemental Task Artifacts Reviewed: `use-case-spines.md`, `handoff-sr-003.md`, `follow-ups.md`, `probes/sd01-application-run-status.e2e.test.ts`, `probes/sd02-application-run-deletion.e2e.test.ts`, `probes/sd02-run.log`; SR-002's spec at commit `daa3e49612` (for the deletion content the SR-003 spec references)
- Relevant Solution Revision IDs: SR-003 (supersedes SR-002; SR-002's review was paused before a result, so no SR-002 review result exists)
- Architecture Review Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: `1`
- Trigger: Solution Designer handoff `handoff-sr-003.md` (Architecture Design Complete, Large / High)
- Prior Review Round Reviewed: None
- Latest Authoritative Round: `1`
- Current-State Evidence Basis: platform worktree `/home/autobyteus/workspace/autobyteus-80` at `f5e09a361e` (code = base `dc9113da0e`); Lead Radar worktree at `246f0ca`. Files opened are cited in each finding.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: the change touches the run creation path of every run (manager, registry, resource manager), moves the integrations boundary from "which copy" to "which profile", adds a published SDK capability and deletes across two databases. Confirmed against the code.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed` for intent; two current-state statements need correction (AR-002 evidence, AR-003).
- Approved requirements / intended behavior understood: REQ-001…009 (deletion, status, read-only) as SR-001; REQ-010 (one run machinery, each run keeps its starter's rules, studio guards see app runs), REQ-011 (app runs stay outside the user's collaboration), DEC-007, DEC-008 (a removed app's run keeps the Application rules).
- Relevant existing behavior and evidence confirmed: the second `AgentRunManager`/`AgentTeamRunManager` in the kernel builder; studio readers ask only the process owners (A-01…A-09); `applicationExecutionContext` written by provisioning (`agent-run-provisioning-service.ts:304`) and read back on restore (`standalone-agent-run-lifecycle-service.ts:515`), and given to team members by the callbacks (`flat-team-agent-execution-handle.ts:172`); `beginActivation` has the config for every activation kind (`agent-run-manager.ts:141-160`).
- Scope guardrail confirmed: UC-001…UC-006 in scope. Out of scope: Runs-list delete of app runs, other apps' delete features, releases, autobyteus-78. Preserved: the user's own runs, the read-only rules, the app-run isolation (REQ-011). Review authority: as the requirements doc says.
- Every prospective blocking `Design Impact` finding traces to an approved ID: `Yes` (AR-001 → REQ-001…004, AC-001…006; AR-002 → REQ-011, AC-015, SCN-011).
- Remaining material ambiguity: REQ-001 vs REQ-002/AC-006 for another app's binding ID (AR-004, Low).
- Statements about existing code the design relies on, opened at their cited lines:
  - "At node startup nothing restores an app's run: app bindings are only re-observed" (`use-case-spines.md` U5, also the basis of Principle 16 condition 1 and AC-014): **false**. Re-observing restores: `resumeApplication` → `runObserverService.attachBinding` (`application-orchestration-recovery-service.ts:91-112`) → `observeBoundRun` (`application-bound-run-lifecycle-gateway.ts:24-31`) → `AgentRunService.observeAgentRunLifecycle` → `resolveAgentRun` (`agent-run-service.ts:222-226`), which restores a run that is not live (`:208-219`); teams likewise through `resolveActiveTeamRun` (`team-run-service.ts:331-333`). It runs after listen (`application-platform-lifecycle.ts:84-96`, `recoverAfterListen`). → AR-003.
  - UNK-003 "the rule holds either way": **does not hold** for the design's placement of the rule; the cross-run path runs first and, after the merge, can deliver to an app team member. → AR-002.
  - "No per-call check exists or is needed: the boundary is which factory built the session": confirmed (`integrationRunAccess` is a factory constructor input; kernel builder passes `null`).
  - Usage-limit switching (Model Routing) does not reach app runs after the merge: confirmed, because the detector is part of the General `lifecycleObserver` fan-out (`usage-limit-detector.ts:23-31, 50-53`) and the Application profile carries only the hand-over notice. See premise MP-002.
  - Two `AgentRunService` instances hold no state of their own: confirmed (`agent-run-service.ts` fields; `team-run-service.ts` has only a method-local map).

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Pass | Pass | Fail (spine and rules only in git history) | Needs Correction | AR-001 |
| BEH-002 | Contract | Pass | Pass | Fail (deletion sequence, order, idempotence only in git history) | Needs Correction | AR-001; AR-004 |
| BEH-003 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-004 | User | Pass | Pass | Pass (sequence-bound app session; bounded spine "as SR-002") | Needs Correction | AR-001 (carry over the bounded spines) |
| BEH-005 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-006 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-007 | User | Pass | Pass | Pass | Confirmed | — |
| UC-006 (U1–U4, U6–U10, U13, U19) | Contract / Operational | Pass | Pass | Pass | Confirmed | — |
| UC-006 U5 / DS-012 (restore, restart) | Operational | Pass | Fail (false startup fact) | Unclear (attach-before-recovery invariant not stated) | Needs Correction | AR-003 |
| UC-006 U11 / DS-018 (restart resume) | Operational | Pass | Pass | Pass | Confirmed | — |
| UC-006 U12 / DS-019 (run-ID messages) | Contract | Pass | Fail (cross-run reader not classified) | Fail (rule placed after the cross-run path) | Needs Correction | AR-002 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `use-case-spines.md` | Pass | Pass | Fail (U5 startup statement; U12 rule placement) | Fail (as before) | Pass | AR-002, AR-003 |
| `probes/sd01-…` | Pass | Pass | Pass | Pass | Pass | — |
| `probes/sd02-…`, `sd02-run.log` | Pass | Pass (design spec) | Pass | Pass | Fail (missing from the investigation's supplement inventory) | AR-005 |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | FU-002 added by this review |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Refactor + larger requirement | — |
| Root-cause classification is explicit and evidence-backed | Pass | Two managers over one folder; git history `247795f5f4`, `54eaac53a6` | — |
| Refactor decision is explicit | Pass | Yes (DEC-007) | — |
| Refactor decision is supported by the concrete design sections | Pass | Profile, manager rule, scope, coordinator, removal plan | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `applicationExecutionContext` / `applicationBinding` (read facts) | Pass | Pass | Pass | Pass (writers since 2026-04 / tree migrations carry the binding) | Pass | Pass |
| `AgentRunExecutionProfile` (memory) | Pass | Pass | Pass | N/A | Pass | Pass |
| SDK `delete`, protocol op, feed `agentActivityRevision`, Lead Radar `deleteSearch` | Pass | Fail ("deletion as SR-002", "invariants as SR-002", "examples as SR-002") | Fail (only the SR-002 spec in git history has the walk and examples) | Pass (SD-02) | Pass | Fail — AR-001 |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Owner Clear? | Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-007, DS-008, DS-016 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-009, DS-010, DS-011 | Local / secondary / return | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-012 | Primary | Pass | Fail (startup restore omitted) | Pass | Pass | Pass | Pass | Fail — AR-003 |
| DS-013, DS-014, DS-015 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-017, DS-018, DS-020 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-019 | Primary | Pass | Pass | N/A | Pass | Fail (the exclusion comes after cross-run delivery) | Pass | Fail — AR-002 (scored in category 4) |
| DS-001, DS-002, DS-005 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass (bounded spines carried by AR-001) |
| DS-003, DS-004, DS-006 | Primary / return | Pass (one line in `use-case-spines.md`) | Fail (order, idempotence, refusal only in git history) | Pass | Pass | Pass | Pass | AR-001 (scored in category 2) |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `AgentRunManager.beginActivation` (profile rule) | Pass | Pass | Pass | Pass | Profile from the run's record; no caller argument |
| `ApplicationExecutionScope` | Pass | Pass | Pass | Pass | Narrow port; `ApplicationRunMachinery` passed in |
| App-run collaboration isolation (REQ-011) | Fail | — | Fail | Fail | AR-002: the rule sits in the router's last step; `RunningAgents.rootOf` and the cross-run delivery reach app team members before it |
| `ApplicationOrchestrationHostService.deleteRunBinding` | Pass | Pass | Pass | Pass | Content to carry over (AR-001) |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Run machinery ↔ application platform | Pass | Pass | Pass | Pass | Machinery reads only `ApplicationExecutionContext`; platform builds no manager |
| Studio collaboration readers ↔ the one team manager | Fail | Fail | Pass | Fail | AR-002: readers that reach runs through the studio `TeamRunService.runAgents` and `CollaborationRootResolver` were not classified |

Principle 16: `Pass`, with AR-003's correction. `attachApplicationProfile` is a late connection. Condition (2): a missing profile throws. Condition (3): there is no cycle. Condition (1) holds because the attach happens in the platform build, before `recoverAfterListen`. However, the stated reason for condition (1) is false, and the ordering invariant has no test (AR-003).

## Interface Boundary Verdict

| Interface | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `profileKindOf(config)` | Pass | Pass | Pass | Low | Pass |
| `attachApplicationProfile` / `closeActivationAdmission(kind)` / `listActiveRuns(kind?)` | Pass | Pass | Pass | Low | Pass |
| `ApplicationExecutionScope.isLive(runRefs)` | Pass | Pass | Pass | Low | Pass |
| Deletion interfaces ("as SR-002") | — | — | — | — | Carried by AR-001 |

Empty-indirection check: `Pass`. The profile is data. The two policy instances are a recorded deviation, and its reason holds: the studio instance routes an installed app's run to the app's host, which would loop for the app (`agent-run-service.ts:161-164`). `ApplicationRunMachinery` is a narrowed type.

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Who started a run | Pass | Pass | N/A | Pass | Existing record fields |
| Per-app stop | Pass | Pass | N/A | Pass | Bindings |
| App-run collaboration exclusion | Fail | Fail | N/A | Fail | AR-002: `RunningAgents` is "the one answer to is this agent running on this node" (`running-agents.ts:8-13`) and is the owner the rule must reach |
| Follow an app run | Pass | Pass | N/A | Pass | Sequences |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-execution` (profile, manager) | Pass | Pass | Pass | Pass | — |
| `application-platform/execution` | Pass | Pass | Pass | Pass | Profile builder replaces kernel builder |
| `agent-communication` / `agent-collaboration` (isolation) | Fail | Fail | Fail | Fail | AR-002 |
| `restart-resume`, `agent-team-execution/membership` | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Per-copy run dependencies → profile | Pass | Pass | Pass | Pass | Only the differences go in the profile |
| User/app run removal | Pass | Pass | Pass | Pass | One private removal, two entries |

## Shared Structure Tightness Verdict

| Shared Structure | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlap Risk Controlled? | Core Vs Variant Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `AgentRunExecutionProfile` | Pass | Pass | Pass | Pass | Pass | Shared deps stay on the manager |

Derived consumers of a changed structure listed with a decision for each: `Fail`. The live-run set was classified by grep of direct manager readers. Indirect readers through the studio `TeamRunService` (`runAgents`, `getActiveTeamRun`, `resolveActiveTeamRun`) and `CollaborationRootResolver` (cross-run delivery, `RunningAgents`, remote peer receiver and gateway) are missing. This is one cause of AR-002 and is scored there.

One vocabulary: `Pass`. "General" is freed by the rename to `ProcessRunSupervisor`. "Application's run" (ownership now) and "started by an application" (the record) are separated in Terminology.

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Matches The Intended Owner? | Re-Tightened After Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-run-execution-profile.ts` | Pass | Pass | Pass | Pass | — |
| `application-execution-profile-builder.ts` | Pass | Pass | Pass | Pass | — |
| `process-run-supervisor.ts` | Pass | Pass | N/A | Pass | — |
| Exclusion-rule files | Pass | Fail (router only) | N/A | Fail | AR-002 (scored in category 4) |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New and changed server files | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant Piece Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Kernel builder, `NO_TEAM_DEFINITION_FOLLOWING`, stub relay, runtime add-on, publication fallbacks, boundary tests, supervisor name | Pass | Pass | Pass | Pass | — |

The dead `getAgentRunResumeConfigService()` (`agent-run-resume-config-service.ts:108-117`, no caller in src or tests) is in a file this design does not touch, so it is recorded as FU-002.

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Run machinery | No | Pass | Pass | Copy removed, no wrapper |
| SDK | No | Pass | Pass | Additive method (DEC-003) |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Run metadata, team trees (read) | Not Affected | Pass | Pass | N/A | Pass | `applicationExecutionContext` is in run config and metadata since 2026-04 (`ddf18dcf38`) and already gates the relay and eligibility; team trees carry `applicationBinding` (tree migrations write it) |
| Deletion of records | Not Affected | Pass | Pass | N/A | Pass | Content to carry over (AR-001) |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–7 | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Example Needed? | Present And Clear? | Bad Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Profile choice, missing profile, app stop, exclusion | Yes | Pass | Pass | Pass | — |
| Session binding, deletion order, Lead Radar order | Yes | Fail ("as SR-002") | Fail | AR-001 | — |

## Material Premise Validation

### MP-001 — A user agent's run-ID message reaches an app team member after the merge

- Related approved requirement: REQ-011; AC-015.
- Relevant behavior IDs: UC-006 U12 / DS-019.
- Initiating basis kind: `User` (approved scenario SCN-011, Supported Explicit Edge Scenario).
- Trigger: a user's agent in a standalone root calls `send_message_to(target_agent_run_id = <member of an app's team>)`.
- Forward path:
  1. `GlobalAgentRunMessageRouter.deliver` → `crossRun.route` (the sender has a `memberExecutionContext`; `global-agent-run-message-router.ts:127-132`).
  2. No Task relation → `deliverUnrelated` (`cross-run-message-delivery.ts:146, 157, 247-258`).
  3. → `RunningAgents.rootOf(targetId)`. This iterates `roots.liveRoots()`. App team roots are registered there (A-08). It asks `statuses("agent_team")` = the studio `teamRunService.runAgents` (`running-agents-composition.ts:29-31`), which reads the team manager (`team-run-service.ts:101-106`).
  4. Today the General team manager has no app team, so `rootOf` answers null and the router ends in `notRunning`. After the merge the one team manager holds it, so `rootOf` answers the app team root. `activeReceiverRoot` (`collaboration-composition.ts:275`, `rootResolver.resolveActive` over the studio team service) now resolves it. `exchange` then delivers the message into the app member.
- Lifecycle preconditions and consequence: the app team run is live. The user's agent writes into an app's run, which breaks REQ-011.
- Reachability: `Reachable` (code-read, forward-traced; a server test confirms it in implementation).
- Review consequence: AR-002 (High).

### MP-002 — Model Routing switches an app team member's runtime after the merge

- Basis: `Operational` (Model Routing on, usage limit).
- Path: usage limits are published only by `UsageLimitDetector`, which sits in the General `lifecycleObserver` fan-out (`usage-limit-detector.ts:23-31, 50-53`). The Application profile's observer carries only the hand-over notice, so no `usage_limit_reached` is ever published for an app run.
- Reachability: `Not Reachable`. No finding.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| Startup restore of app runs (AR-003) | Principle 16 condition (1), DS-012, AC-014 rest on a false fact | Correct the fact; state and test the order | Open |
| Indirect readers of the one team manager (AR-002) | REQ-011 isolation | Classify them; place the rule at the shared owner | Open |

## Review Decision

`Fail`

## Findings

### AR-001 — The canonical spec references SR-002's deletion design, which exists only in git history

- Type: Design Impact. Severity: `High`. Category 2 (Data Contract).
- Protects: REQ-001…004, REQ-008, AC-001…006, AC-010; BEH-001, BEH-002, BEH-007.
- Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: the SR-003 spec writes "as SR-002" for the deletion parts. That covers:
  - "Identities and relationships: deletion as SR-002", "Deletion invariants as SR-002", "deletion examples as SR-002";
  - "Deletion interfaces | as SR-002", "Deletion owners as SR-002";
  - "Session binding, deletion order, Lead Radar order | as SR-002";
  - "`followApplicationRun` … and the app status source: as SR-002";
  - "Server, deletion (as SR-002)"; "SDK, web, docs, Lead Radar: as SR-002".

  The text these refer to is in SR-002's spec at commit `daa3e49612`, which the SR-003 rewrite replaced. The current spec has none of the following:
  - the deletion order "end → live check → remove runs → lookup rows → binding, member, journal rows → feed", and why that order makes a retry complete a partial delete;
  - the per-step idempotence rules, including "absent team counts as deleted", against the catalog's "not found" answer;
  - `deleteApplicationRun`/`deleteApplicationTeamRun` sharing one removal with `deleteStoredRun`;
  - the stores' `deleteBinding`/`deleteBindingLookups` methods and who owns the journal-row SQL;
  - the refusal text `RUN_OWNED_BY_APPLICATION`;
  - Lead Radar's order: run first, then rows in one `BEGIN IMMEDIATE` transaction, then `unwatchSearchRun`;
  - the content of the developer guide section;
  - the data contract validation walk.

  Implementation, code review and API/E2E read the canonical spec, so these rules cannot be checked against it.
- Evidence: `grep` over `design-spec.md`: `deleteApplicationRun` 0, `deleteBindingLookups` 0, `unwatchSearchRun` 0, `RUN_OWNED_BY_APPLICATION` 0, `BEGIN IMMEDIATE` 0; the SR-002 spec (`git show daa3e49612:…/design-spec.md`) has them.
- Required update: carry SR-002's deletion and app-run session content into the SR-003 spec mechanically, adjusted only where SR-003 changed it (liveness through `ApplicationExecutionScope.isLive`; no `NodeLiveRuns`). It goes into the existing sections: Data Contract (identities, invariants, order, examples, validation table), Interface Boundary Mapping rows, the DS-003/DS-004/DS-006 chains, the bounded local spines, the Removal plan rows, the deletion file tables, Key Tradeoffs and Guidance. This is a copy, not a redesign.
- Why proportionate: the content exists and is consistent with SR-003. Only its location is wrong.
- Recipient: Solution Designer.

### AR-002 — Merge lets a user agent's run-ID message reach an app team member before the new exclusion rule runs

- Type: Design Impact. Severity: `High`. Category 4 (Ownership and boundary).
- Protects: REQ-011, AC-015, SCN-011.
- Scope: Within Approved Scope. Changes approved behavior: No (it keeps today's behavior).
- Problem: DS-019 places the exclusion in `GlobalAgentRunMessageRouter` at its last step ("live run: target has `applicationExecutionContext` … → not running"). The router first hands a collaboration sender's message to `CrossRunMessageDelivery.route`. Its `deliverUnrelated` asks `RunningAgents.rootOf`, which reads the one team manager through the studio `TeamRunService.runAgents`. After the merge that read finds app teams, so the message is delivered into the app member (MP-001) and the router's rule is never reached.

  The investigation classified live-run readers by direct references to the managers. It missed the readers that reach runs through the studio `TeamRunService` (`runAgents`, `getActiveTeamRun`, `resolveActiveTeamRun`) and through `CollaborationRootResolver`:
  - cross-run delivery's `activeReceiverRoot`/`receiverRoot`;
  - `RunningAgents`, which the remote peer receiver and gateway also use (`running-agents-composition.ts:15-19`);
  - the team-coordinator answer.

  UNK-003's "the rule holds either way" is therefore not true for this placement.
- Evidence: MP-001 path, cited lines.
- Material premise: MP-001, Reachable.
- Required update:
  1. Classify the indirect readers of the one team manager, as the direct ones were.
  2. Give "an application's run is not a collaboration target from outside its own root" one owner, which every collaboration path asks before it delivers. `RunningAgents`, the node's one answer to "is this agent running here", is the natural place: it leaves out app-bound roots and app runs for callers outside that root. `CollaborationRootResolver` is the alternative for collaboration consumers. Remove the router's separate last-step check if that owner covers it, or keep exactly one place.
  3. Turn UNK-003 into the test the design already plans: before and after the merge, for cross-run and for a peer.

  The team members' own messaging (DS-009, through the team context) must stay as it is.
- Why proportionate: one owner and one rule, not new machinery. Without it, the merge breaks an approved isolation requirement on an approved scenario.
- Recipient: Solution Designer.

### AR-003 — The design's claim that nothing restores app runs at node startup is false

- Type: Design Impact (cross-artifact current-state correction). Severity: `Medium`. Category 1.
- Protects: REQ-010, REQ-011, AC-014, SCN-010.
- Scope: Within Approved Scope. Changes approved behavior: No (it aligns AC-014's wording with preserved behavior; the Solution Designer confirms).
- Problem:
  - **The claim.** `use-case-spines.md` U5 states "At node startup nothing restores an app's run: app bindings are only re-observed". Principle 16 condition (1) and AC-014 ("the app run is not resumed by the node; the app's next input brings it back") rest on it.
  - **What the code does.** Re-observing an open binding restores its run idle through the application `AgentRunService`/`TeamRunService` instance (`observeAgentRunLifecycle` → `resolveAgentRun`). This happens in `recoverAfterListen`.
  - **Failure mode.** `resolveAgentRun` swallows a restore error and returns null (`agent-run-service.ts:214-218`). The recovery service then marks the binding ORPHANED (`application-orchestration-recovery-service.ts:100-111`). So if an Application-kind restore ever ran without the profile attached, every open binding would be orphaned on restart without any error. AC-014's alternate outcome ("refused with a clear error") would not occur.
  - **Consequence.** The design holds today only because the attach happens in the platform build, before listen. That ordering is not stated as an invariant or tested. AC-014 as worded expects the app run not to be live after restart, but recovery already restores it idle, so a literal test would fail. An implementation that "fixes" recovery to match the wording would change preserved behavior.
- Required update:
  1. Correct the statement in `use-case-spines.md` U5 and DS-012.
  2. Name binding recovery as an Application-kind activation in Principle 16 condition (1), with the invariant "the Application profile is attached before `recoverAfterListen`", for both hosts.
  3. Add a restart test: an open ATTACHED binding stays ATTACHED, and its run is restored with the Application profile.
  4. Align AC-014's wording with preserved behavior: the app platform's recovery restores the run idle with the app's rules, the node does not resume its work, and there is no restart reminder.
- Why proportionate: a statement fix, one ordering invariant and one test.
- Recipient: Solution Designer.

### AR-004 — The spec does not say how a delete that simply resolves meets AC-006

- Type: Design Impact (statement gap). Severity: `Low`. Category 1.
- Protects: REQ-002, AC-006.
- Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: REQ-001 says deleting an unknown binding succeeds and changes nothing. REQ-002 and AC-006 say a request for another app's binding "is refused or reported as not found". `delete` returns `Promise<void>` and resolves when the caller's database has no such binding. That is neither a refusal nor a "not found" report, so a literal AC-006 test cannot be satisfied, and the spec does not say which reading it implements.
- Required update: state in the spec that another app's binding ID is indistinguishable from an unknown one and resolves with nothing changed, which is how AC-006's "reported as not found" is met. AC-006's check is then "nothing is deleted". Alternatively, align AC-006's wording.
- Recipient: Solution Designer.

### AR-005 — Investigation supplement inventory omits SD-02 and `use-case-spines.md`

- Type: Design Impact (artifact coherence). Severity: `Low`. Category 1.
- Problem: the investigation's Supplemental Artifact Inventory lists only SD-01 and `follow-ups.md`. It omits `probes/sd02-application-run-deletion.e2e.test.ts`, `probes/sd02-run.log` and `use-case-spines.md`, which the design spec names as its spine authority.
- Required update: add the rows.
- Recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 8 | AR-003 (Medium), AR-004 (Low), AR-005 (Low) |
| 2 | Data Contract And Persisted-Data Transition | 7 | AR-001 (High) |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 7 | AR-002 (High) |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 10 | — |

- Overall: `9.2/10`.
- Below the bar of 9: category 1 (8; AR-003), category 2 (7; AR-001), category 4 (7; AR-002).

## Classification

`Design Impact` (AR-001…AR-005). AR-003 also corrects AC-014's wording, with no change to intended behavior.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- The merge itself is sound. One rule in the manager decides each run's profile from its own record, the integrations boundary stays structural (factory inputs), there are fewer owners than SR-002 had, and the deviation (two policy instances) has a reason that holds. The open items are AR-001…AR-005.
- DEC-008 (a removed app's continued run keeps the Application rules, so no integrations) is an approved decision. It is noted here only because it changes what such a run can do.
- Team-run removal is still not prototyped (SR-002 risk). The team catalog fails when the history row exists but the tree file is missing (`team-run-history-catalog-service.ts:142-147`). That needs corrupted data and is not a supported scenario. Mentioned for the server tests.
- Suggestion (not a finding): `NodeLiveRuns` is gone. Where the studio now holds a commandable `AgentRun` for an app run, the stream handler's app-session mode is the only guard. A narrowed observation type there would make "never command" structural.

## Latest Authoritative Result

- Review Decision: `Fail`.
- Material-Premise Gate: `Fail`. MP-001 is Reachable and drives AR-002. MP-002 is Not Reachable.
- Score: overall `9.2/10`. Categories below 9: category 1 = 8 (AR-003); category 2 = 7 (AR-001); category 4 = 7 (AR-002).
- Notes: Round 1 (`ARCH-REV-001`) of SR-003. SR-002 has no review result.
