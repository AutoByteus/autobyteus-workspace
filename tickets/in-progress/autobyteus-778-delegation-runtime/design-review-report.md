# Design Review Report — autobyteus-778 (delegate_task takes a runtime choice)

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime/tickets/in-progress/autobyteus-778-delegation-runtime/requirements-doc.md` (Approved, SR-003)
- Upstream Investigation Notes: `…/investigation-notes.md` (E1–E12, P1/P2, A1–A16)
- Upstream Solution Revision Record: `…/solution-revision-record.md` (SR-001..SR-004)
- Reviewed Design Spec: `…/design-spec.md` (SR-004, status Ready)
- Supplemental Task Artifacts Reviewed: `evidence/contract-prototype.mjs` / `.log`, `evidence/requirements-probe.*`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-003 (requirements), SR-004 (design)
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete, SR-004 (handoff-architecture-review.md)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: ARCH-REV-001
- Current-State Evidence Basis: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime`, branch `codex/autobyteus-778-delegation-runtime`, commit `e0d228554b`, base `origin/personal` `a8d348cd22` (0 commits behind on 2026-12-12). Paths below are under `autobyteus-server-ts/src/` unless prefixed.

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`.
- Classification rationale reviewed: a new top launch layer with refuse-not-fallback semantics, a stored union variant, a shared wire DTO, a strict tool result on two transports, two read tools and a web view; ~45 files across server, contracts package and web.
- Independent Architecture Review required by the classification: `Yes`.
- Classification evidence or correction required: none. Design approval is "not required before review" by the founder's recorded standing rule (a review Pass counts as approval); not `Pending`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`.
- Approved requirements understood: one optional `runtime_choice` on `delegate_task` (agent; team whole / swap / member), order member > swap on configured runtime > whole > today, strict check before anything starts, refusal with the fix, `delegator` source with the chooser's name, `launches` in every successful result and on the card, two reads for choosing; peers and existing runs refuse a choice.
- Relevant existing behavior confirmed: tool edge (A1), `TaskDelegation.toNewRun` order (task-delegation.ts:226-333), placement precedence in-run → catalog (catalog-delegation.ts:93-128), resolver layer order (collaborator-launch-resolver.ts:117-238), usability (launch-usability-check.ts:120-220), source vocabulary (launch-configuration-source.ts:17-61), decision draft (routing-decision-draft.ts).
- Scope guardrail confirmed: In Scope UC-001, 002, 004..011, 013 (+ UC-003/012 passing through); Out Of Scope peers' choice (FU-002), spend caps (FU-001), running copies (777), router policy; Review Authority: blocking findings cite UC/REQ/AC.
- Every prospective blocking Design Impact finding traceable to an approved UC/REQ/AC: `Yes`.
- Remaining material ambiguity: none in the requirements.
- Use cases missing from the design: none. Every UC has a row and a spine.
- Statements about existing code opened at their lines: A1–A15 hold, except: (a) "LaunchUsabilityCheck checks … that the model is offered" — it validates the chosen model as the run's current model (AR-002); (b) "frozen migration copies import the live origin list" — they import their own frozen list (AR-007); (c) "constructed in the composition root … passed by constructor" — the admission is built before the runtime-facts service exists (AR-001).

| UC ID | UC Status | Design Alignment | Trigger / Current-State Evidence | Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass (A11; service:161-236) | Pass (DS-005) | Confirmed | — |
| UC-002 | Changed | Fail | Pass (A14) | Fail: for an in-run placement address the read answers catalog values that delegation and matching do not use | Needs Correction | AR-004 |
| UC-003 | Passing through | Pass | Pass | Pass (DS-001/004) | Confirmed | AR-006 (Overview) for routing records with a choice only |
| UC-004..007 | New | Pass | Pass | Pass in the catalog path; in-run path see AR-003 | Needs Correction | AR-001, AR-002, AR-003 |
| UC-008 | New | Pass | Pass | Pass (RuntimeChoiceError passes `resolveDelegationPlacement`, catalog-delegation.ts:117-123, and `DelegatorCatalog`, delegator-catalog.ts:44-48) | Confirmed | — |
| UC-009 | Changed | Pass | Pass (A8, A9; phone conversation also renders `ToolCallIndicator` via AgentEventMonitor → AIMessage → ToolCallSegment) | Pass (DS-004/007) | Confirmed | — |
| UC-010, UC-011 | Changed | Pass | Pass | Pass (parser refusals) | Confirmed | — |
| UC-012 | Passing through | Pass | Pass (stored member launch) | Pass | Confirmed | — |
| UC-013 | New | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| evidence/contract-prototype.mjs/.log | Pass | Pass (A16, Data Contract Validation) | Pass (20 cases, log read) | Pass | Pass (evidence, not behavior-defining) | — |
| evidence/requirements-probe.* | Pass | Pass (P1/P2) | Pass | Pass | Pass | — |
| follow-ups.md | Pass | Pass | Pass | Pass | Pass (Pending, sent at exit) | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present for the posture | Pass | Feature; file over 500 lines | — |
| Root cause explicit | Pass | No design issue; file drift in task-delegation.ts (516 lines, verified) | — |
| Refactor decision explicit | Pass | Split to new-run-work.ts | — |
| Supported by design sections | Pass | File mapping and sequence step 1 | — |

## Data Contract Verdict

| Record / Message | Meaning/Writer/Reader | Identities/Lifecycle | Walked, examples | Checked against real deps | Layers follow it | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `runtime_choice` input | Pass | Pass | Pass | Pass (real validator, zod) — transport acceptance of nested free-form `settings` left as an escalation trigger (residual risk) | Pass | Pass |
| `RuntimeChoice` domain | Pass | Pass | Pass | N/A | Pass | Pass |
| `delegator` source variant | Pass | Pass | Pass | Pass, but the stated frozen-copy reason is wrong (AR-007) | Pass | Pass (Low AR-007) |
| `DecisionLaunchSource` "delegator" | Pass | Pass | Pass | N/A | Fail: Overview/statistics readers not listed (AR-006, scored in category 8) | Pass here |
| `launches` result | Pass | Pass | Pass | N/A | Pass | Pass |
| one-runtime answer / team answer | Pass | Pass | Pass | Pass | Team answer: see AR-004 (scored in category 5) | Pass here |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Launch sources in run files; decision log | Directly Usable — No Migration | Pass (additive variant; live parser run-history/store/launch-configuration-source-schema.ts:21-45) | Pass | N/A | Pass | The reason given for the frozen copies is wrong (AR-007); the decision stands: frozen copies keep their own list `["agent_default","team_default","inherited","configured"]` (app-data-migrations/frozen/server/agent-collaboration/domain/launch-configuration-source.ts:34) and never read `delegator`, as they never read `model_router`. |

## Spine Inventory Verdict

| Spine | Scope | Readable | Narrative | Facade vs Owner | Naming | One owner per node | Off-spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Bounded local | Pass | Pass | Pass | Pass | Pass | Pass | Pass (DS-001 at resolver) | Pass |
| DS-003 | Bounded local | Pass | Pass | Fail: governing owner named three ways (AR-008) | Pass | Pass | Pass | Pass | Pass (Low AR-008) |
| DS-004 | Return | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005, DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-007 | Return | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary | Entry clear | Internals internal | Bypass controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| RuntimeChoiceCheck.check | Pass | Pass | Pass | Pass | Callers never call LaunchUsabilityCheck for a choice |
| matchRuntimeChoice | Pass | Pass | Pass | Pass | — |
| CollaboratorAdmission | Pass | Pass | Pass | Pass | Roots reach it through the facades |
| AvailableAgentRuntimesService.readOne | Pass | Pass | Pass | Pass | — |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision sound | New piece justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Usability of a chosen launch | Pass | Fail | N/A | Fail | Reusing LaunchUsabilityCheck does not check "offered for new runs" (AR-002) |
| Per-choice check style | Pass | Pass | Pass | Pass | Router sessions' check is a different subject |
| Strict settings | Pass | Pass | Pass | Pass | Key comparison in the checker; validator contract kept |
| One-runtime read | Pass | Pass | Pass | Pass | — |
| Team members read | Pass | Fail | N/A | Fail | Builds from the catalog plan only; delegation uses the in-run snapshot first (AR-004) |
| Web result record | Pass | Pass | Pass | Pass | — |
| Delegator's name | Pass | Pass | N/A | Pass | task-delegation.ts:511 |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Is this launch usable | LaunchUsabilityCheck (launch-usability-check.ts:120-220); new checker | One owner: LaunchUsabilityCheck | Fail | Its validation passes `currentModelIdentifier: launch.llmModelIdentifier` (line 179), so `unchanged` is true and the model is found by `findExactCurrent` (run-model-selection-service.ts:116-118), not among `offeredModels`. REQ-004's "offered for new runs" has no owner (AR-002). |
| Which members a choice covers | matcher | One owner | Pass | — |
| Record shape of a chosen member | chosen-launch-records | One owner | Pass | — |
| Settings normalization | normalizeSchema | One owner | Pass | — |
| Delegator's name | getAgentTeamAddressBasename | One owner | Pass | — |
| Launch notes | entryPlanLaunchNotes; checker notes | Separate | Pass | Different subjects (skipped layers vs unchecked usage) |
| A team member's configured runtime/model for a target address | team read (`teamMembers`, catalog plan); matcher target (`choiceTargetOfPlan` / `choiceTargetOfSnapshot`) | Not checked; recorded as a "known limitation" | Fail | For an in-run placement the two answer differently (AR-004) |
| Domain words | GLOSSARY.md; design Terminology | Not checked | Fail | AR-005 |

## Dependency Graph Verdict

Module graph of the current code: TypeScript `ts.preProcessFile` over `autobyteus-server-ts/src` (tests excluded, type-only imports included), modules = top folders, at `e0d228554b` (= base `a8d348cd22` for src). Scripts `/tmp/ar778/modreach.cjs`, `/tmp/ar810/modgraph.cjs`, SCC via the reviewer's `modgraph.py`. Result: one strongly connected set of all 77 top folders (pre-existing). The design's module edges: `agent-tools → agent-collaboration` (existing), `agent-collaboration → launch-preferences` (existing), `→ llm-management` (existing), `→ model-routing` (existing), `→ run-history` (existing), and one new module edge `agent-collaboration → available-agent-runtimes` (types in runtime-choice-check). That edge lies inside the existing set (available-agent-runtimes → llm-management → agent-execution → agent-collaboration already exists, and agent-collaboration → model-routing → available-agent-runtimes already exists), so it neither creates nor grows a module cycle, and it follows the spine (delegation → runtime facts).

The planned graph is explicit: `Pass` for the edges listed; `Fail` for the composition: the reader's edge to `AvailableAgentRuntimesService` cannot be constructed where the design says (AR-001).

| Common Dependency Break | Adds/extends? | Evidence | Ownership cause and move | Verdict |
| --- | --- | --- | --- | --- |
| Module cycle | No (kept: the pre-existing 77-module set; record it, AR-001 note) | above | — | Pass |
| Back edge against a spine | No | — | — | Pass |
| Core → feature | No | runtime-choice is a leaf under agent-collaboration | — | Pass |
| Boundary bypass | No | — | — | Pass |
| Hidden dependency | Yes | process-run-supervisor.ts:130-134 builds the admission (and so the resolver and checker) during `createProcessRunSupervisor` at build-studio-server.ts:237; the AvailableAgentRuntimesService is created and bound only at build-studio-server.ts:337 (`composeAgentRuntimeStatus`); the standalone application host (standalone-application-host/start-standalone-application-host.ts:239) builds a ProcessRunSupervisor and never composes the service | The `ChosenRuntimesReader` can only reach the service through a lookup at use time; the design says "passed by constructor, no new process-wide binding" and names neither the lookup's conditions nor what a missing service does (AR-001) | Fail |
| Unused / missing edge | Yes | `process-run-supervisor.ts` (the real caller of `createCollaboratorAdmission`) is not in the inventory | AR-001 | Fail |

Import claims in the design ("runtime-choice/* never imports execution/** or model-routing/services/**"): `N/A` until code exists; they are consistent with the planned edges.

## Interface Boundary Verdict

| Interface | Subject | Single | Identity | Generic risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| delegate_task.runtime_choice | Pass | Pass | Pass | Low | Pass |
| matchRuntimeChoice | Pass | Pass | Pass | Low | Pass |
| RuntimeChoiceCheck.check | Pass | Pass | Pass | Low | Pass |
| ChosenRuntimesReader | Pass | Pass | Pass | Low | Pass (real I/O boundary, test fakes) |
| resolveDelegationPlacement `chooseInRun?` | Pass | Pass | Fail: the choice is expressed by whether an optional callback was passed | Medium | Fail (AR-003) |
| CollaboratorAdmission.chooseOnSnapshot | Pass | Pass | Fail: signature differs between sections (`(source, choice)` vs `(source, choice, folder)`) and the folder it checks against is undecided | Medium | Fail (AR-003) |
| readOne / teamMembers / listTeamMembers | Pass | Pass | Pass | Low | Pass (teamMembers content: AR-004) |

Empty indirection check: `Pass` (the reader port has a real I/O boundary and test need).

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| agent-collaboration/runtime-choice (new) | Pass | Pass | Pass | Pass | Four files, one subject |
| collaborators, execution/task, tools, available-agent-runtimes, llm-management, web | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Evaluated | Shared file | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| chosen-launch-records | Pass | Pass | Pass | Pass | — |
| toolResultRecord (web) | Pass | Pass | Pass | Pass | — |
| modelSettingsView | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One meaning | Redundant removed | Overlap controlled | Core vs variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| RuntimeChoice | Pass | Pass | Pass | N/A | Pass | — |
| launches entry | Pass | Pass | Pass | Pass | Pass | — |
| `delegator` variant | Pass | Pass | Pass | Pass | Pass | — |

Derived consumers of a changed structure listed with a decision for each: `Fail` (AR-006). `DecisionLaunchSource` is also read by `model-routing/services/routing-statistics.ts:17,77` (per-source counts), `autobyteus-web/components/settings/model-routing/modelRoutingPresentation.ts:15,19` (`SOURCE_COLORS`, `SOURCE_KEY`) and `autobyteus-web/components/settings/model-routing/ModelRoutingOverview.vue:116` (a hard-coded source list cast `as DecisionLaunchSource[]`, which the compiler will not extend). None is in the design.

Each domain word keeps one meaning: `Fail` (AR-005).

## File Responsibility Mapping Verdict

| File | Singular | Matches owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| runtime-choice/{runtime-choice, matching, check, chosen-launch-records}.ts | Pass | Pass | Pass | Pass | — |
| new-run-work.ts, delegated-launch-list.ts | Pass | Pass | Pass | Pass | — |
| collaborator-definition-catalog.ts as "composition" | Pass | Fail | N/A | Pass here | The construction site is process-run-supervisor.ts (AR-001) |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Matches boundary | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| agent-collaboration/runtime-choice/ | Pass | Pass | Low | Pass | — |
| web DelegatedLaunchList.vue, delegationToolResult.ts, toolResultRecord.ts | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| resultRecord in computerToolResult.ts | Pass | Pass | Pass | Pass | — |
| prepareWork & helpers | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy retained | Clean-cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Source vocabulary, result, reads | No | Pass | Pass | DESIGN.md rule 9 applies |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| 9-step sequence | Pass (AR-009: the transport check the Risks call "early" sits at step 6; the tracked contracts `dist/` is not in the inventory) | Pass | Pass | Pass (Low AR-009) |

## Example Adequacy Verdict

| Topic | Needed | Present | Avoided shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Input, result, refusal, stored source | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Fail`. My walks:

- UC-004 Claude `default`: `{runtime: claude_agent_sdk, model: default}` → checker → LaunchUsabilityCheck validates as unchanged → `findExactCurrent` finds the raw `default` row that `offeredModels` hides when it is redundant (claude-model-catalog.ts:18-23) → accepted, though `list_available_agent_runtimes{runtime}` does not list it and the refusal's "usable model IDs" would not include it (AR-002).
- UC-005 in an Org, target an Org-configured team placement: `list_available_agents` shows it at its in-run address (collaborator-candidate-policy.ts:133-137); `team` read answers the catalog definition's member defaults; delegation at that address resolves the configured snapshot first (team-run-message-delivery.ts:243-246 → team-recipient-resolver.ts:22-24), and swaps match the snapshot's runtimes → a swap built from the read can be refused as unmatched, or match members other than those the read showed (AR-004).
- UC-004..007 on the in-run path: the choice is applied only if each root closure passes the optional `chooseInRun`; three call sites (team-run-message-delivery.ts:238, :270; standalone-root-recipient-resolver.ts:34). The check's workspace is undecided relative to `placementInFolder` (catalog-delegation.ts:110), and Codex's model list depends on it (model-catalog-service.ts:198) (AR-003).
- Every delegation with a choice in the studio server: the checker's reader has no service at construction (AR-001).
- Routing on, choice given: decision recorded with `delegator`; the Overview's source breakdown drops it (AR-006).
- UC-003, UC-008..013: walked; hold.

## Material Premise Validation

### MP-001 — An agent delegates to a team that is an in-run configured placement
- Related requirement: REQ-006, UC-002, UC-006/007.
- Initiating basis kind: User.
- Trigger: a user runs an Org whose configured placements include a team; an Org agent with `delegate_task` (and `list_available_agents`) delegates work to that team (Collaboration Model: delegation to a configured placement starts a delegated run from its snapshot).
- Forward path: `list_available_agents` → `listEligible` maps the definition to its in-run address (collaborator-candidate-policy.ts:113-137) → `team` read at that address (design: catalog plan) → `delegate_task` at that address → `resolveDelegationPlacement` in-run first (catalog-delegation.ts:109-110) → `configuredPlacementSource` (collaborator-source-projector.ts:24-53).
- Consequence: the member runtimes the read showed are not the ones matching uses.
- Reachability: `Reachable`.
- Review consequence: AR-004.

### MP-002 — A runtime choice reaches a composition without the runtime-facts service
- Related requirement: REQ-004 (facts always read).
- Initiating basis kind: System (composition).
- Trigger: studio server startup builds the admission at build-studio-server.ts:237 and the service at :337; the standalone application host builds a ProcessRunSupervisor without the service.
- Reachability: studio: `Reachable` (any delegation with a choice reaches the reader after startup; the construction-time injection the design describes is impossible). Standalone host: `Unclear` whether an application agent can delegate with a choice there; the design only needs to state what a missing service does (a loud refusal), not new machinery.
- Review consequence: AR-001.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail` — Design Impact. Six Medium findings in categories 5, 6, 7 and 8.

## Findings

### AR-001 — The runtime-facts reader cannot be injected where the design says; the missing-service behavior is undecided
- Type: Design Impact. Severity: Medium, category 6 (Dependency Graph).
- Protects: REQ-004 (facts always read for the chosen runtimes), UC-004..008.
- Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: the design builds `RuntimeChoiceCheck` "in the composition root that builds CollaboratorLaunchResolver (collaborator-definition-catalog.ts) … with a ChosenRuntimesReader bound to the AvailableAgentRuntimesService … passed by constructor. No new process-wide binding." In the code, `createCollaboratorAdmission` is called inside `ProcessRunSupervisor` (process-run-supervisor.ts:130-134) during `createProcessRunSupervisor` (build-studio-server.ts:237); the service is created and bound later, at build-studio-server.ts:337 (`composeAgentRuntimeStatus`). The standalone application host builds a ProcessRunSupervisor (start-standalone-application-host.ts:239) and never composes the service. So the reader can only reach the service through a lookup at use time (`findAvailableAgentRuntimesService()`), which the design denies, and nothing says what a choice does where the service is absent (refuse loudly, or check without facts — the latter would silently drop the signed-out/blocked checks REQ-004 requires).
- Evidence: above lines; model-routing-composition.ts:36-39 is the existing precedent (lookup at call time, throws "the runtime report is not composed on this server").
- Required update: state how the reader reaches the service (either the lookup at call time, recorded as a Structural Trigger with Principle 13's three conditions — set before any delegation can run, a missing service fails loudly, no tangled cycle — or a composition reorder), state the outcome when it is absent (a refusal text for the choice; never a check without facts), add `agent-execution/runtime/process-run-supervisor.ts` (and its input type if it changes) to the inventory, and say what the standalone host does. Also record in Dependency Rules that the change keeps its edges inside the pre-existing 77-module strongly connected set of autobyteus-server-ts (no new or grown cycle; the one new module edge is `agent-collaboration → available-agent-runtimes`, type-only).
- Proportionate: a few lines in the design; no new machinery.
- Recipient: Solution Designer.

### AR-002 — "Offered for new runs" has no owner: LaunchUsabilityCheck validates the choice as the run's current model
- Type: Design Impact. Severity: Medium, category 5 (Ownership Overlap And Reuse).
- Protects: REQ-004 ("the model is offered by it for new runs"), AC-005 (wrong model ID), UC-004..008.
- Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: the design gives "model offered" to `LaunchUsabilityCheck` and keeps it unchanged. It validates every candidate with `currentModelIdentifier: launch.llmModelIdentifier` (launch-usability-check.ts:179), so `validateWithEvidence` takes the `unchanged` branch and looks the model up with `findExactCurrent` (run-model-selection-service.ts:116-118), not in `offeredModels`. For Claude the two differ: `offeredModels` drops the redundant `default` row, `findExactCurrent` keeps it (claude-model-catalog.ts:18-23). A choice of `claude_agent_sdk/default` is accepted, though the one-runtime read does not list it and the refusal's usable model IDs would not name it. The overlap-check row "Is this launch usable → LaunchUsabilityCheck" does not hold for this rule, and the Current-State Read states it as fact.
- Required update: name the owner of "offered for new runs" for a choice and its rule: e.g. the checker refuses a chosen model that is not in the facts' model list for that runtime when the list is readable (`readOne` builds it from the offered list), or LaunchUsabilityCheck gains an explicit fresh-selection input (`currentModelIdentifier: null`) used only for choices. Correct the Current-State Read sentence.
- Proportionate: one rule and one owner; no new component.
- Recipient: Solution Designer.

### AR-003 — The in-run choice depends on an optional callback, and its workspace is undecided
- Type: Design Impact. Severity: Medium, category 7 (Interface Boundaries).
- Protects: REQ-004 ("no part of the choice is replaced"; no silent swap), UC-004..007 on configured placements, AC-002/003.
- Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: `resolveDelegationPlacement` gets `chooseInRun?: (placement) => Promise<placement>`, "which callers pass when there is a choice", while the choice itself travels in the `catalogSource` closure. Three call sites build these closures (team-run-message-delivery.ts:238 and :270, standalone-root-recipient-resolver.ts:34). A closure that forwards the choice to `catalogSource` but leaves out `chooseInRun` starts an in-run placement with its configured launches and reports success: the choice is ignored silently. This is behavior decided by an absent optional input, DESIGN.md's anti-pattern "A second instance of a service told apart by what it was not given". Second, the design does not decide where the snapshot check runs relative to `placementInFolder` (catalog-delegation.ts:110): DS-003 says "each member's own workspace", the Interface table says `chooseOnSnapshot(source, choice, folder)`, the Ownership Map says `(source, choice)`. The model list and validation depend on the workspace (`codexModelCatalog.listModels(workspaceRootPath)`, model-catalog-service.ts:198; validator context launch-usability-check.ts:180), and the catalog path checks in the delegated run's folder (`baseInFolder`, collaborator-admission.ts:139-140). Third, `LaunchUsabilityCheck.check` takes one context, while snapshot members can carry different workspaces; the Guidance says "call it once per choice batch".
- Required update: make the choice an explicit required input of `resolveDelegationPlacement` (`choice: RuntimeChoice | null`) with a required snapshot-application collaborator, so no root can omit it. Name the order this function drives: in-run placement → `placementInFolder` with the delegated run's folder → apply the choice to that placement (check against the folder the run will run in), else catalog with the choice. State how members with different workspaces are checked (one call per distinct context, or one context, with the reason). Use one signature for `chooseOnSnapshot` in every section.
- Proportionate: a signature and an order; no new owner.
- Recipient: Solution Designer.

### AR-004 — The team read and swap matching use different "configured runtimes" for an in-run placement
- Type: Design Impact. Severity: Medium, category 5 (Ownership Overlap And Reuse).
- Protects: REQ-006 / UC-002 ("the runtime and model it is configured with"), REQ-003 / UC-006, UC-013.
- Scope: Within Approved Scope. Changes approved behavior: No (it meets the approved REQ-006; the design's "known limitation" is an unapproved deviation from it).
- Problem: "a member's configured runtime for target address A" has two owners. The matcher reads the snapshot's recorded runtimes on the in-run path (`choiceTargetOfSnapshot`) and the plan's on the catalog path. The team read (`teamMembers`) always builds the catalog plan. `listEligible` lists a definition that is placed in the run at its in-run address (collaborator-candidate-policy.ts:133-137), and delegation at that address takes the in-run configured snapshot first (catalog-delegation.ts:109-110; team-recipient-resolver.ts:22-24). In an Org with a configured team placement (MP-001, reachable), the read shows definition defaults while matching uses the placement's configuration. The design records this as a known limitation for "a rare path"; it is the Org's normal delegation path, and REQ-006 has no such exception.
- Required update: resolve the team read's target the way delegation resolves it (the root's in-run placement first, then the catalog), and derive member names, coordinator and configured runtime/model from the same functions the matcher uses (`choiceTargetOfSnapshot` / `choiceTargetOfPlan`), so the read and the match have one owner. The per-root `listTeamMembers` binding the design already adds is the place for the root's in-run lookup. If the Solution Designer prefers to keep the limitation, that is a requirement change for the user, not a design choice.
- Proportionate: reuses existing in-run lookups and the planned target functions.
- Recipient: Solution Designer.

### AR-005 — New domain words are not in GLOSSARY.md, and `ChoiceLaunch` collides with the glossary's "Launch choice" (`LaunchChoice`)
- Type: Design Impact. Severity: Medium, category 5 (Ownership Overlap And Reuse — one vocabulary).
- Protects: REQ-010 (docs and tool texts), REQ-008 (source wording).
- Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: DESIGN.md makes GLOSSARY.md the authority for domain words ("A design that introduces a word … adds it here in the same change", GLOSSARY.md:3-6). The design introduces runtime choice, whole choice, swap rule, member choice, member name, chooser and the `delegator` launch source; GLOSSARY.md is not in the inventory and the Terminology does not mention it. The glossary already defines **Launch choice** = "the Model Router's answer for one agent" (GLOSSARY.md, Model Routing; type `LaunchChoice`, model-routing-types.ts, used by the resolver). The design adds `ChoiceLaunch` in the same area for the delegator's launch part, and calls the result a "chosen launch": two near-identical names for different subjects in one resolver. The glossary also says a delegated run is never a "copy" in code and UI (GLOSSARY.md, Code Names); the design and requirements use "copy" freely, and the tool texts and card labels must not.
- Required update: add GLOSSARY.md (and `collaboration_model.md` § 1 if it holds the collaboration words) to the inventory with entries for the new words and the `delegator` source; rename `ChoiceLaunch` to a name that cannot be read as the router's launch choice (for example `ChosenLaunchRequest`); state that tool texts, docs and labels say "delegated run" / "task agent", not "copy".
- Proportionate: documentation and one type name.
- Recipient: Solution Designer.

### AR-006 — Readers of `DecisionLaunchSource` missing from the inventory; the Overview would drop `delegator` silently
- Type: Design Impact. Severity: Medium, category 8 (Shared Structures — derived consumers).
- Protects: REQ-008 ("Model Router with its reason … the new source"), AC-007 (routing records), UC-009.
- Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: the design lists the decision-log validator, `types/modelRouting.ts` and the Decisions view. Also reading the source set: `model-routing/services/routing-statistics.ts:17,77` (per-source counts, an object literal without `delegator`), `autobyteus-web/components/settings/model-routing/modelRoutingPresentation.ts:15,19` (`SOURCE_COLORS`, `SOURCE_KEY`), and `ModelRoutingOverview.vue:116`, a hard-coded list cast `as DecisionLaunchSource[]` that the compiler will not extend, so delegations with a choice made while Model Routing is on vanish from the Overview's source breakdown while still counted in its totals.
- Required update: list these three files with their decision (count, color, label, Overview list), and re-grep every consumer of the launch-source and decision-source sets (server and web) for the final list.
- Proportionate: three inventory rows.
- Recipient: Solution Designer.

### AR-007 — The reason given for the frozen migration copies is wrong
- Type: Design Impact (writing). Severity: Low, category 2.
- Protects: REQ "Quality and continuity" (no migration).
- Problem: "the frozen migration copies import the live origin list, so they also accept the new value". They import their own frozen list (app-data-migrations/frozen/server/run-history/store/launch-configuration-source-schema.ts:2-7 → frozen/server/agent-collaboration/domain/launch-configuration-source.ts:34, `["agent_default","team_default","inherited","configured"]`). The decision is unaffected: old data never holds `delegator`, as it never held `model_router`.
- Required update: correct the sentence (frozen copies keep their frozen list; unchanged).

### AR-008 — DS-003's governing owner has three names
- Type: Design Impact (writing). Severity: Low, category 3.
- Problem: the spine table names `RuntimeChoiceSnapshot (admission)`, the narrative `CollaboratorAdmission.chooseOnSnapshot`, DS-001 `chooseInRun(snapshot)`. One owner, one name.
- Required update: use `CollaboratorAdmission.chooseOnSnapshot` everywhere (with AR-003's signature).

### AR-009 — Inventory and sequence details
- Type: Design Impact (writing). Severity: Low, category 11.
- Problem: (a) `autobyteus-collaboration-stream-contracts/dist/` is tracked in git (`git ls-files` lists `dist/launch-source-dtos.*`) and is what the server and web import (`package.json` `exports` → `dist`); the inventory lists only `src/launch-source-dtos.ts`. (b) The Risks ask for "an early executable check of both transports' tool listing" for the nested free-form `settings`, but the change sequence puts the tool schema at step 6.
- Required update: add the rebuilt `dist/` files to the inventory; move the transport check (both MCP clients list and accept the nested schema) to the start of the sequence, before the layers that depend on it.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 9.5 | AR-007 (Low) |
| 3 | Data-Flow Spines | 9.5 | AR-008 (Low) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 8 | AR-002, AR-004, AR-005 (Medium) |
| 6 | Dependency Graph | 8 | AR-001 (Medium) |
| 7 | Interface Boundaries | 8 | AR-003 (Medium) |
| 8 | Shared Structures | 8 | AR-006 (Medium) |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 9.5 | AR-009 (Low) |

Overall: 9.1 / 10 (average of 11 categories). Pass bar not met (categories 5, 6, 7, 8 at 8).

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- MCP transport of a free-form `settings` object nested in arrays (Codex, Claude). The native `ParameterSchema` supports an OBJECT without `objectSchema` (autobyteus-ts/src/utils/parameter-schema.ts:127-140); the MCP side stays an escalation trigger (AR-009 moves the check first).
- `readOne` per chosen runtime starts that runtime's client outside the full read's single flight (as `readRuntime` already does for 646); latency is bounded by the service's step caps.
- Suggestion, not a finding: in `teamLevel`, `ownLaunch`/`routedOnly` (collaborator-launch-resolver.ts:254-256) does not count `delegator`; when every member is chosen by swaps or member choices and the team default is unusable, a team-level "default skipped" note is still recorded (today's semantics for an unusable team default). Implementation should decide it deliberately and test it.
- The 77-module strongly connected set of autobyteus-server-ts is pre-existing; this change neither creates nor grows a cycle in it.

## Latest Authoritative Result

- Review Decision: `Fail` (Design Impact).
- Material-Premise Gate: `Pass` (MP-001 Reachable; MP-002 Reachable for the studio server, Unclear for the standalone host, handled by stating the missing-service outcome).
- Score: overall 9.1/10; below 10: category 2 = 9.5 (AR-007), 3 = 9.5 (AR-008), 5 = 8 (AR-002, AR-004, AR-005), 6 = 8 (AR-001), 7 = 8 (AR-003), 8 = 8 (AR-006), 11 = 9.5 (AR-009).
- Notes: the data contract, the matching order, the refusal flow (RuntimeChoiceError never becomes not-found), the new source and the result list are sound and evidence-backed. The findings are about where the checker gets its facts, the "offered" rule, the in-run hook, the team read's source, vocabulary and the inventory.
