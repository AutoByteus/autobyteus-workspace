# Design Review Report — autobyteus-778 (delegate_task takes `runtime_model`)

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime/tickets/in-progress/autobyteus-778-delegation-runtime/requirements-doc.md` (Approved, SR-005; founder's change DEC-009 quoted)
- Upstream Investigation Notes: `…/investigation-notes.md` (E1–E12, P1/P2, A1–A16, A17–A22)
- Upstream Solution Revision Record: `…/solution-revision-record.md` (SR-001..SR-005)
- Reviewed Design Spec: `…/design-spec.md` (SR-005, status Ready)
- Supplemental Task Artifacts Reviewed: `evidence/contract-prototype.mjs` / `.log` (rerun at SR-005, 19 cases), `evidence/requirements-probe.*`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-005 (requirements and design)
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: design revision after ARCH-REV-001 (Fail), plus the founder's requirements change (handoff-architecture-review.md, SR-005)
- Prior Review Round Reviewed: ARCH-REV-001
- Latest Authoritative Round: ARCH-REV-002
- Current-State Evidence Basis: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime`, branch `codex/autobyteus-778-delegation-runtime`, commit `4b7b7d99f3`, base `origin/personal` `a8d348cd22` (0 commits behind on 2026-12-12; the round-1 module graph is reused). Paths below are under `autobyteus-server-ts/src/` unless prefixed.

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`.
- Classification rationale reviewed: a new top launch layer that refuses instead of falling back, a stored union variant, a shared wire DTO (src and tracked dist), a strict tool result on two transports, two read tools, a web view; about 50 files.
- Independent Architecture Review required by the classification: `Yes`.
- Classification evidence or correction required: none. Design approval is not `Pending` (the founder's standing rule: a review Pass counts as approval).

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`.
- Approved requirements understood (SR-005): one optional `runtime_model` on `delegate_task`: a whole choice (`runtime`, `model`, `settings`) and/or `members[]` by name (team targets only); member > whole > today; a passed choice wins over defaults, the router and inheritance; a strict check before anything starts, with Model Routing on or off; refusal with the fix; the `delegator` source with the chooser; `launches` on every success and on the card; two reads for choosing (`runtime`, `team` as the delegation would see it); peers and existing runs refuse a choice. The swap rule (UC-006) is removed by the founder (DEC-009, quoted).
- Relevant existing behavior confirmed: as in round 1, plus A17–A22 opened at their lines (all hold).
- Scope guardrail confirmed: In Scope UC-001, 002, 004, 005, 007..011, 013 (UC-003/012 passing through); Out Of Scope FU-001, FU-002, 777, router policy.
- Every prospective blocking Design Impact finding traceable to an approved UC/REQ/AC: `Yes`.
- Remaining material ambiguity: none in the requirements.
- Use cases missing from the design: none. Old-option wording: "swap" remains only in the history lines and the prototype's "swaps are not part of the contract" case; `runtime_choice`, `chooseInRun` and `ChoiceLaunch` remain only in the resolution table. "copy" appears only as the glossary rule and for frozen migration copies (not delegated runs).

| UC ID | UC Status | Design Alignment | Trigger / Current-State Evidence | Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass (A11; `readOne` from `offeredModels`, service:278, 296) | Pass (DS-005) | Confirmed | — |
| UC-002 | Changed | Pass | Pass (A4, A14; team-run-message-delivery.ts:234-282, standalone-root-recipient-resolver.ts:31-49) | Pass (DS-006: the root's one in-run lookup, then the catalog plan; same target functions as the matcher) | Confirmed | — |
| UC-003 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-004, 005, 007 (catalog path) | New | Pass | Pass | Pass (DS-002; routing state from `openDelegation`, collaborator-launch-resolver.ts:113) | Confirmed | — |
| UC-004, 005, 007 (in-run path) | New | Fail | Pass | Fail: the routing state the checker needs (`routingOn`, `routingFacts`, exhaustion) has no stated source on DS-003 | Needs Correction | AR-010 |
| UC-006 | Removed (SR-005) | Pass | — | — | Confirmed | — |
| UC-008 | New | Pass | Pass (RuntimeChoiceError is not a CollaborationContractError, so it passes catalog-delegation.ts:109-112 and delegator-catalog.ts:44-48) | Pass | Confirmed | — |
| UC-009..013 | Changed / New / Passing | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| evidence/contract-prototype.mjs/.log | Pass | Pass (A16, Data Contract Validation) | Pass (19 cases read; swap cases removed, "swaps" refused as an unknown key) | Pass | Pass (evidence) | — |
| evidence/requirements-probe.* | Pass | Pass | Pass | Pass | Pass | — |
| follow-ups.md | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for the posture | Pass | Feature; file over 500 lines; call-time binding stated | — |
| Root cause explicit | Pass | task-delegation.ts drift, split | — |
| Refactor decision explicit | Pass | new-run-work.ts; `inRunPlacementAt` per root | — |
| Supported by design sections | Pass | Mapping, sequence steps 0–1 | — |

## Data Contract Verdict

| Record / Message | Meaning/Writer/Reader | Identities/Lifecycle | Walked, examples | Checked against real deps | Layers follow it | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `runtime_model` input | Pass | Pass | Pass | Pass (real validator, zod 4.3.6; MCP transport is sequence step 0) | Pass | Pass |
| `RuntimeChoice`, `ChosenLaunchRequest`, `ChoiceTarget` | Pass | Pass | Pass | N/A | Pass | Pass |
| `delegator` source variant | Pass | Pass | Pass | Pass (frozen copies' own list, A20) | Pass | Pass |
| `DecisionLaunchSource` "delegator" | Pass | Pass | Pass | N/A | Pass (statistics, presentation, Overview listed) | Pass |
| `launches` result | Pass | Pass | Pass | N/A | Pass | Pass |
| One-runtime answer / team answer | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Launch sources in run files; decision log | Directly Usable — No Migration | Pass | Pass | N/A | Pass | The frozen-copy reason is corrected (AR-007 resolved) |

## Spine Inventory Verdict

| Spine | Scope | Readable | Narrative | Facade vs Owner | Naming | One owner per node | Off-spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Bounded local | Pass | Pass | Pass | Pass | Pass | Pass | Pass (DS-001 at resolver) | Pass |
| DS-003 | Bounded local | Pass | Pass | Pass (one name, `CollaboratorAdmission.chooseOnSnapshot`) | Pass | Pass | Pass | Pass (DS-001 at `resolveDelegationPlacement`, after `placementInFolder`) | Pass (its routing input: AR-010, scored in category 11) |
| DS-004, DS-007 | Return | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005, DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry clear | Internals internal | Bypass controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| RuntimeChoiceCheck.check | Pass | Pass | Pass | Pass | — |
| matchRuntimeChoice / choiceTargetOf… | Pass | Pass | Pass | Pass | — |
| CollaboratorAdmission | Pass | Pass | Pass | Pass | — |
| A root's `inRunPlacementAt` | Pass | Pass | Pass | Pass | Delegation and the team read use it |
| AvailableAgentRuntimesService.readOne | Pass | Pass | Pass | Pass | — |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision sound | New piece justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Availability and settings | Pass | Pass | N/A | Pass | LaunchUsabilityCheck, once per distinct context |
| Offered for new runs | Pass | Pass | Pass | Pass | From facts built from `offeredModels` (service:278, 296) |
| Service lookup | Pass | Pass | N/A | Pass | `findAvailableAgentRuntimesService` (service:376); router precedent |
| Team read target | Pass | Pass | N/A | Pass | The roots' in-run lookups, extracted; admission's catalog plan |
| Routing state for a choice | Pass | Partly | N/A | See AR-010 | The resolver's `openDelegation` serves the catalog path; the in-run path has none named (`PROCESS_MODEL_ROUTING` already reaches `createCollaboratorAdmission`, collaborator-definition-catalog.ts:35) |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Offered for new runs | RuntimeChoiceCheck | One owner | Pass | — |
| A target's member names and configured values | `choiceTargetOf…`, fed by the root's one lookup | One owner | Pass | — |
| The in-run placement at an address | The root's `inRunPlacementAt` | One owner | Pass | — |
| Domain words | GLOSSARY.md | One owner | Pass | Entries planned; `ChosenLaunchRequest` is distinct from `LaunchChoice` (GLOSSARY.md:948) |
| Chosen records, settings view, delegator name, notes | As designed | One owner each | Pass | — |

## Dependency Graph Verdict

Module graph: reused from round 1 (`ts.preProcessFile` over `autobyteus-server-ts/src`, modules = top folders; `/tmp/ar778/modgraph.txt`; base unchanged). One pre-existing strongly connected set of all 77 top folders.

Planned edges checked against it:
- `agent-collaboration → launch-preferences`, `→ llm-management`, `→ model-routing`: existing.
- `agent-collaboration → available-agent-runtimes` (types in runtime-choice-check): new, inside the set. The design records it.
- `agent-execution → available-agent-runtimes` (process-run-supervisor.ts looks up `findAvailableAgentRuntimesService`): the design says "Allowed (existing module edge)". It is **new**: `agent-execution`'s existing targets do not include `available-agent-runtimes`, and no file under `agent-execution/` imports it. It also lies inside the set (available-agent-runtimes → llm-management/runtime-management already reach agent-execution), so no cycle is created or grown; the record is wrong (AR-011).

| Common Dependency Break | Adds/extends? | Evidence | Ownership cause and move | Verdict |
| --- | --- | --- | --- | --- |
| Module cycle | No (two new edges inside the pre-existing set) | above | — | Pass (record: AR-011) |
| Back edge against a spine | No | runtime-choice must not import execution or the service value | — | Pass |
| Core → feature | No | — | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | No | The call-time lookup is stated with Principle 13's conditions: set at build-studio-server.ts:337 before use; absent → loud refusal (also the standalone application host, which never binds it); leaf read, no callback | — | Pass (AR-001 resolved) |
| Unused / missing edge | No | process-run-supervisor.ts is in the inventory | — | Pass |

## Interface Boundary Verdict

| Interface | Subject | Single | Identity | Generic risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| delegate_task.runtime_model | Pass | Pass | Pass | Low | Pass |
| `resolveDelegationPlacement({…, choice, chooseOnSnapshot, catalogSource(folder, choice)})` | Pass | Pass | Pass (required choice, required applier) | Low | Pass (AR-003 resolved) |
| `chooseOnSnapshot({address, source, choice}) → {source, launchNotes}` | Pass | Pass | Pass (one signature in every section) | Low | Pass (its routing input: AR-010) |
| RuntimeChoiceCheck.check / ChosenRuntimesReader.read | Pass | Pass | Pass | Low | Pass |
| readOne / describeTeam / delegationTargetAt / catalogChoiceTarget | Pass | Pass | Pass | Low | Pass |

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| agent-collaboration/runtime-choice (new) | Pass | Pass | Pass | Pass | — |
| collaborators, execution/task, roots, tools, runtimes, llm-management, agent-execution/runtime, web, glossary | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Evaluated | Shared file | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| runtime-choice-matching, chosen-launch-records, toolResultRecord, modelSettingsView | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One meaning | Redundant removed | Overlap controlled | Core vs variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| RuntimeChoice, ChoiceTarget, launches entry, `delegator` variant | Pass | Pass | Pass | Pass | Pass | — |

Derived consumers listed with a decision for each: `Pass` (AR-006 resolved: routing-statistics.ts, modelRoutingPresentation.ts, ModelRoutingOverview.vue, ModelRoutingDecisions.vue, the DTO src and dist, the web labels). Each domain word keeps one meaning: `Pass` (AR-005 resolved).

## File Responsibility Mapping Verdict

| File | Singular | Matches owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| runtime-choice/*, new-run-work.ts, delegated-launch-list.ts | Pass | Pass | Pass | Pass | — |
| process-run-supervisor.ts (composition), collaborator-definition-catalog.ts (helper) | Pass | Pass | N/A | Pass | — |
| Roots (team, standalone, org facade) | Pass | Pass | Pass | Pass | Binding sites team-root-materializer.ts:114, standalone-run-agent-context-builder.ts:68 verified |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Matches boundary | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| agent-collaboration/runtime-choice/ | Pass | Pass | Low | Pass | — |
| web DelegatedLaunchList.vue, delegationToolResult.ts, toolResultRecord.ts | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| resultRecord in computerToolResult.ts; prepareWork & helpers; the roots' closure lookups | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy retained | Clean-cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Source vocabulary, result, reads | No | Pass | Pass | DESIGN.md rule 9 |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| 10-step sequence (step 0 transport check; step 1 no-behavior extraction) | Pass | Pass | Pass | Pass (AR-009 resolved) |

## Example Adequacy Verdict

| Topic | Needed | Present | Avoided shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Input (agent, team whole + member, members only), team read, results, refusal, stored source | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Fail`. My walks:

- UC-004 Claude `default`: the facts' model list is built from `offeredModels` (service:278), which drops the redundant `default` → refused with the usable IDs. Holds (AR-002 resolved).
- UC-002 / UC-007 in an Org with a configured team placement (MP-001): `list_available_agents` lists it at its in-run address → `describeTeam` → `delegationTargetAt` → `inRunPlacementAt` (the same lookup delegation uses) → `choiceTargetOfSnapshot` → the read shows the placement's recorded launches; delegation at that address matches the same target. Holds (AR-004 resolved).
- UC-004/005/007 on the in-run path: `resolveDelegationPlacement` → in-run lookup → `placementInFolder` → `chooseOnSnapshot` (required) → matcher → `RuntimeChoiceCheck.check({requests, routingOn, routingFacts})`. Here the walk stops: `chooseOnSnapshot` takes `{address, source, choice}`, admission has no router call, and the design names no source for `routingOn`, `routingFacts` or the exhaustion port on this path. On the catalog path the resolver supplies them from `router.openDelegation()` (collaborator-launch-resolver.ts:113, 325-327). With Model Routing on, the same choice on the same node is checked against the exhaustion view on the catalog path and, depending on what the implementer passes, not on the in-run path (AR-010).
- Catalog path, Model Routing on, router facts unreadable within the budget (`openDelegation` returns `facts: null`, model-router.ts:126-131, 157-170): the reader is "routing's facts when routing is on, else `readOne`"; whether the checker then reads `readOne` or refuses is not stated (AR-010).
- Any delegation with a choice before the service is bound, or on the standalone application host: refused with the stated text. Holds (AR-001 resolved).
- Routing on, choice given: `delegator` in the log, statistics, Overview and colors. Holds (AR-006 resolved).
- UC-003, UC-008..013: walked; hold.

## Material Premise Validation

### MP-001 — An agent delegates to a team that is an in-run configured placement
- Reachability: `Reachable` (round 1). Review consequence: resolved by the shared lookup (AR-004); the same path carries AR-010.

### MP-003 — A runtime choice on the in-run path while Model Routing is on, for a model the node holds as exhausted
- Related requirement: REQ-004 ("checked … with Model Routing on or off … not blocked by a used-up limit the runtime reports"), AC-004 ("Model Routing on and off"), UC-007.
- Initiating basis kind: User (Model Routing switch on; an Org delegation to a configured team placement, MP-001).
- Trigger: a runtime reported `usage_limit_reached`; the exhaustion view records it (run-events-composition.ts:89-93) and the delegation's launch check reads it while Model Routing is on (autobyteus-675, collaborator-launch-resolver.ts:326-327).
- Forward path: `delegate_task` with `runtime_model` naming that model → in-run placement → `chooseOnSnapshot` → checker without a stated routing state.
- Consequence: the catalog path refuses the choice; the in-run path may start a run on a model the node knows is used up (its first turn fails), or the implementer adds a routing call the design does not show.
- Reachability: `Reachable`.
- Review consequence: AR-010.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail` — Design Impact. One Medium finding (AR-010, category 11) and one Low (AR-011, category 6). AR-001..AR-009 are resolved.

## Findings

### AR-010 — The in-run path does not say where the checker's routing state comes from
- Type: Design Impact. Severity: Medium, category 11 (Design Walk).
- Protects: REQ-004 (the check "with Model Routing on or off"), AC-004 ("Model Routing on and off"), AC-006, UC-004/005/007 on configured placements.
- Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: `RuntimeChoiceCheck.check` takes `routingOn` and `routingFacts`, and applies the exhaustion memory only while Model Routing is on. On the catalog path the resolver has both from `router.openDelegation()` (collaborator-launch-resolver.ts:113) and the exhaustion port (:326-327). On the in-run path the caller is `CollaboratorAdmission.chooseOnSnapshot({address, source, choice})`. Admission holds no router port and no exhaustion port (collaborator-admission.ts:66-70), and DS-003, the Ownership Map and the Interface table name no source for either. The design claims "one checker serves both" entry points, but leaves the in-run inputs for the implementer to pick. With Model Routing on, the same choice on the same node would then be refused on one path and started on the other (MP-003). A second gap is on the catalog path: when routing is on but `openDelegation` returns `facts: null` (the read timed out; model-router.ts:126-131, 157-170), the reader rule "routing's facts when routing is on, else `readOne`" does not say which applies.
- Required update: state who reads the routing state for a choice on each path, and in what order. Either `chooseOnSnapshot` opens the delegation's routing through the `ModelRouterPort` that already reaches `createCollaboratorAdmission` (`PROCESS_MODEL_ROUTING`, collaborator-definition-catalog.ts:35), or the checker owns the switch reading and the exhaustion port itself and takes routing's facts only as a reuse. Add the port to the composition and the interface rows. State that null routing facts lead to `readOne` (or a refusal), and add both cases to the walk and the unit tests (sequence step 4).
- Proportionate: one input source and one sentence per path; no new owner.
- Recipient: Solution Designer.

### AR-011 — The "existing module edge" for the lookup is new
- Type: Design Impact (writing). Severity: Low, category 6.
- Problem: Dependency Rules list `agent-execution/runtime/process-run-supervisor.ts → available-agent-runtimes` as "Allowed (existing module edge)", and the cycle note says "the one new module edge" is `agent-collaboration → available-agent-runtimes`. No file under `agent-execution/` imports `available-agent-runtimes` today, and the module graph's `agent-execution` targets do not include it. Both edges lie inside the pre-existing 77-module set, so the conclusion (no cycle created or grown) stands; the record is wrong.
- Required update: record two new module edges, both inside the pre-existing set.

## Prior Findings (ARCH-REV-001)

| Finding | Status | Verified in |
| --- | --- | --- |
| AR-001 | Resolved | Task Design Health (Principle 13 conditions, refusal text), Injection, mapping row process-run-supervisor.ts; `findAvailableAgentRuntimesService` at service:376 returns null until `configureAvailableAgentRuntimesService` (agent-runtime-status-composition.ts:49) |
| AR-002 | Resolved | Ownership Map (offered from the facts), Current-State Read corrected; facts built from `offeredModels` (service:278, 296) |
| AR-003 | Resolved | Required `choice` and `chooseOnSnapshot` in `resolveDelegationPlacement`; order lookup → `placementInFolder` → apply; one check call per distinct context; one signature |
| AR-004 | Resolved | DS-006 through `inRunPlacementAt` (team: `resolveInRunDelegationPlacement` + `reachedPlacementAt`, contained variant; standalone: `reachedPlacementAt`) and `choiceTargetOf…` |
| AR-005 | Resolved | Terminology → GLOSSARY.md entries; `ChosenLaunchRequest`; "delegated run" / "task agent" in texts |
| AR-006 | Resolved | Change Scope and mapping list routing-statistics.ts, modelRoutingPresentation.ts, ModelRoutingOverview.vue, ModelRoutingDecisions.vue |
| AR-007 | Resolved | Persisted Data: frozen copies keep their own list |
| AR-008 | Resolved | `CollaboratorAdmission.chooseOnSnapshot` everywhere |
| AR-009 | Resolved | Tracked `dist/launch-source-dtos.*` in the mapping; transport check is step 0 |
| Suggestion (`ownLaunch`) | Adopted | DS-002 |

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 9.5 | AR-011 (Low) |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 8 | AR-010 (Medium) |

Overall: 9.8 / 10 (average of 11 categories). Pass bar not met (category 11 at 8).

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- MCP transport of the nested free-form `settings`: sequence step 0, an escalation trigger.
- `readOne` per chosen runtime adds latency bounded by the service's step caps; Codex's model list is read without a workspace in the facts, as the router already does.
- The standalone application host refuses every `runtime_model` (it has no runtime report). The requirements do not mention that host; the refusal is loud and removes no existing behavior. If application agents are expected to choose runtimes, that is a later requirement.
- The 77-module strongly connected set of autobyteus-server-ts is pre-existing; this change adds two edges inside it.

## Latest Authoritative Result

- Review Decision: `Fail` (Design Impact).
- Material-Premise Gate: `Pass` (MP-001 and MP-003 Reachable).
- Score: overall 9.8/10; below 10: category 6 = 9.5 (AR-011), category 11 = 8 (AR-010).
- Notes: AR-001..AR-009 and the `ownLaunch` suggestion are resolved and verified in code. The remaining gap is small: the in-run path's routing state for the checker, and the null-facts case on the catalog path.
