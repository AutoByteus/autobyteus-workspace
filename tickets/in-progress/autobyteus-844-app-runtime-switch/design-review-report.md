# Design Review Report — autobyteus-844 (switch the runtime and model of an app's chat)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/autobyteus-844-app-runtime-switch/requirements-doc.md` (SR-002, approved; UC-001..UC-014, REQ-001..REQ-012, AC-001..AC-015, DEC-001..DEC-008)
- Upstream Investigation Notes: `investigation-notes.md` (I-01..I-24)
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001..SR-003)
- Reviewed Design Spec: `design-spec.md` at SR-003, branch `codex/autobyteus-844-app-runtime-switch` head `110b4635ce` (documents only), base `origin/personal` `9d476b17dd`
- Supplemental Task Artifacts Reviewed: `architecture-review-handoff.md`, `prototype-844.patch` (built-server test, 5/5), `follow-ups.md` (FU-001, FU-002), `product-design-request.md` (pending)
- Relevant Solution Revision IDs: SR-002, SR-003
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: the Solution Designer's handoff for round 1 (Large / High)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: ARCH-REV-001
- Current-State Evidence Basis: the code at `110b4635ce` (server, both SDKs, web), the prototype patch, and an import graph of `autobyteus-server-ts/src` (2366 files, TypeScript parser, type-only imports included).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: new page routes and backend operations under frontend SDK contract 7; a changed shared continuation type (`AgentNoticeTarget` split, `notice: null`); a new owner sequence in the binding queue; changes in three packages and one app.
- Independent Architecture Review required: `Yes`
- Classification evidence or correction required: none. The design's user approval is `Pending`, but under the founder's rule (2026-12-08) an architecture-review Pass counts as his design approval. This is recorded in the design spec, so it is not a routing inconsistency.

## Use Cases And Behavior Basis

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Path Coherent | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 card on a failed turn | New | Pass | Pass (I-03, contract A) | Pass (DS-001) | Pass | `TURN_FAILURE.failure` carries what the card needs |
| UC-002 switch + continue from the card | New | Pass | Pass (I-07, I-20, prototype) | Pass (DS-002..DS-004) | Pass | The two-call sequence keeps R-12, the open-failure check and one claim per failure |
| UC-005 / UC-013 header switch, current model shown | New | Pass | Pass | Pass (DS-002, DS-003) | Pass | `model` on the read; `from` drives R-12 |
| UC-008 an app that sends through its own backend | New | **Fail** | Pass (I-12) | Pass for Lead Radar (DS-005); **Fail** for an app with its own `send` and no `continueTurn` | Fail | AR-002 |
| UC-009 Team member | New | Pass | Pass (I-20, I-22, by code read) | Pass (DS-003 team branch, DS-004) | Pass | Not prototyped; built-server e2e planned |
| UC-011 / UC-012 new SDK on old server, refused send | New | Pass | Pass (route schema has no query parsing: `application-page-agent-conversations.ts`) | Pass | Pass | No `version` → no switching UI; Try again kept |
| Other UCs (installed apps unchanged, two devices, usage-limit reset time) | — | Pass | Pass | Pass | Pass | v1 frozen and exactly validated (I-03); AC-005 holds under the claim |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear | Linked | Internally Complete | Consistent | Status | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `prototype-844.patch` | Pass | Pass | Pass (agent path) | Pass | Validated 5/5 | Pass |
| `product-design-request.md` | Pass | Pass | Pending by design | Pass | Pending; draws what contract A feeds | Pass (does not change the contract) |
| `follow-ups.md` | Pass | Pass | Pass | Pass | FU-001, FU-002 | Pass |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design spec "Current design issue found: Yes, a narrow one" | — |
| Root cause explicit | Pass | `failed-turn-continuation.ts:9-18` requires a switch on every target; `team-member-runtime-switch.ts` always posts the notice | — |
| Refactor decision explicit | Pass | split `AgentNoticeTarget` / `AgentInputTarget`; `notice: null` | — |
| Supported by design sections | Pass | implementers of `request.notice` are only `standalone-agent-run-root.ts:212` and `team-member-runtime-switch.ts:57` (searched); no Org implementation | — |

## Data Contract Verdict

| Record / Message | Field Meaning / Writer / Reader | Identities, Lifecycle | Flows Walked With Example | Verdict |
| --- | --- | --- | --- | --- |
| A. version-2 read (`version`, `model`, `TURN_FAILURE.failure`, `NOTICE`) | Pass | Pass | Pass (examples; prototype) | Pass |
| B. switch-options (`models[]`, `suggested`) | Pass | Pass | Pass | Pass (the shape of the shared rule's input/output is AR-003, category 8) |
| C. POST model `{from, to, turnId}` and its outcomes | Pass | Pass | Pass | Pass |
| D. POST continue `{turnId}` and its outcomes | Pass | Pass | Pass | Pass |
| E. `AgentChatConversation.continueTurn?` | Pass | Pass | Pass | Pass (when the default applies is AR-002, category 11) |

Compatibility: the current route has no query schema, so an old server ignores `version=2` and answers v1. The new SDK then shows no switching UI (UC-011). Old SDKs never ask for v2, so installed apps are unchanged (REQ-008, REQ-009).

## Persisted-Data Transition Verdict

N/A. Nothing new is stored. The switch writes the existing launch and pending switch, and the continue writes the existing claim and traces (design spec "Persisted data", I-21..I-23).

## Spine Inventory Verdict

| Spine | Scope | Readable | Narrative | Facade vs Owner | Naming | One Owner per Step | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 read v2 | page → conversation service/mapper | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-002 switch options | page → host → options → reading + rule + pick | Pass | Pass | Pass | Pass | Pass | Pass (placement: AR-001) |
| DS-003 switch | host → binding queue → quiet end → in-place switch; team branch | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 continue | host → binding queue → reopen → translate → `FailedTurnContinuation` | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 Lead Radar | search queue → switch → begin chat work → continue | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict |
| --- | --- | --- | --- | --- |
| `ApplicationRunBindingContinuationService` (queue, quiet end, reopen, translation) | Pass | Pass | Pass (routes go through the host service) | Pass |
| Execution scope (`ApplicationAgentExecution` / `ApplicationTeamExecution`) | Pass | Pass | Pass (orchestration reaches the lifecycle and roots only through it) | Pass |
| `FailedTurnContinuation` + `TurnFailureClaims` | Pass | Pass | Pass | Pass |
| Page routes behind the page-token hook | Pass | Pass | Pass (same access as send) | Pass |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict |
| --- | --- | --- | --- | --- |
| In-place switch | Pass | Pass (reuse `StandaloneInPlaceRuntimeSwitch`, `TeamMemberRuntimeSwitch`) | N/A | Pass |
| Continue once | Pass | Pass (reuse `FailedTurnContinuation`, the one process claims instance) | N/A | Pass |
| Quiet end | Pass | Pass (shared with idle shutdown, in the queue) | N/A | Pass |
| Which models can run now | Pass | Pass (move, not copy) | N/A | Pass (the moved shape is AR-003) |
| The suggested pick | Pass | Pass (FallbackChooser today, 771 later) | N/A | Pass |
| Options for one conversation | Pass | Pass | Pass | Pass (placement: AR-001) |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against Code | Problem |
| --- | --- | --- | --- | --- |
| Switchable rule | web `nodeReadingCatalog.ts:29`; planned server | one owner, shared package | Pass | — |
| Switch commit | lifecycle / Team root | reuse | Pass | — |
| Claim per failure | `TurnFailureClaims` | reuse | Pass | — |
| Notice posting | `continue-notice.ts`, roots | reuse with `notice: null` | Pass | — |

## Dependency Graph Verdict

Module graph: an import parser over `autobyteus-server-ts/src` at `110b4635ce` (2366 files, type-only imports included). I checked folder pairs at depths 1–3, the same depths as the repo's strict `check:module-cycles`. Existing mutual pairs touched by this change, which it keeps but does not extend: `agent-execution` ↔ `agent-collaboration` (depth 1), `application-engine/services` ↔ `application-orchestration/services`, and `application-orchestration` ↔ `application-platform`.

Planned graph is explicit: Pass (the design spec's Dependency Rules table).

| Common Dependency Break | Adds Or Extends | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | **Yes** | Planned `available-agent-runtimes/conversation-switch-options.ts` → `model-routing/services/fallback-chooser.ts`. The reverse exists: `model-routing/domain/model-routing-types.ts` → `available-agent-runtimes/available-agent-runtimes-report.ts` (depth 1) and `model-routing/services/fallback-chooser.ts:1` → `available-agent-runtimes-report.ts` (depth 2). | The options service composes the node reading (lower) with the pick (model-routing, which already depends on the reading), but it is placed in the lower module. Place it in `model-routing` (e.g. `model-routing/services/conversation-switch-options.ts`). Checked: `model-routing` → `available-agent-runtimes` and → `llm-management` are existing directions; `api/rest` → `model-routing` and `application-orchestration/services` → `model-routing` have no reverse at any depth. | **Fail — AR-001** |
| Edge back against a spine | No | — | — | Pass |
| Lower module on a higher one | No (apart from AR-001) | — | — | Pass |
| Boundary bypass | No | orchestration → lifecycle/roots only through the scope (the Forbidden row) | — | Pass |
| Hidden dependency | No | collaborators come from the composition roots; one `TurnFailureClaims` is passed in | — | Pass |
| Unused or missing edge | No | — | — | Pass |

The other new edges have no reverse at any depth:
- `application-agent-communication/services` → `available-agent-runtimes`, → `agent-execution/turn-failures` and → `llm-management/services`;
- `application-orchestration/services` → `available-agent-runtimes`;
- `api/rest` → `available-agent-runtimes`.

`application-platform/execution` → `agent-execution/runtime` and → `agent-team-execution/services` follow the existing direction.

The claim "frontend SDK forbidden from importing agent-presentation-contracts" holds: the SDK depends only on `application-sdk-contracts` and `@novnc/novnc`.

## Interface Boundary Verdict

| Interface | Subject Clear | Singular | Identity Explicit | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| Route C / `agentExecution.switchModel` | Pass | Pass | Pass (`{address, from, to, turnId?}`) | Low | Pass |
| Route D / `agentExecution.continueTurn` | Pass | Pass | Pass (`{address, turnId}`) | Low | Pass |
| Route B switch-options | Pass | Pass | Pass (`turn?`) | Low | Pass |
| Scope ports (`checkRuntimeSwitch`, `switchRuntimeInPlace`, `continueFailedTurn`, `switchMemberRuntime`, `continueMemberTurn`) | Pass | Pass | Pass | Low | Pass |
| `AgentNoticeTarget` / `AgentInputTarget` | Pass | Pass | Pass | Low | Pass |

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation Clear | Decision Sound | Supports Spine Owners | Verdict |
| --- | --- | --- | --- | --- |
| application-orchestration (sequence) | Pass | Pass | Pass | Pass |
| application-platform (scope ports) | Pass | Pass | Pass | Pass |
| agent-collaboration / agent-execution / agent-team-execution (switch, claim) | Pass | Pass | Pass | Pass |
| available-agent-runtimes (options service) | Pass | **Fail** (cycle) | Pass | Fail — AR-001 |
| agent-presentation-contracts (shared rule) | Pass | Pass | Pass | Pass (shape: AR-003) |
| frontend SDK (card, picker, header, handler) | Pass | Pass | Pass | Pass |

## Reusable Owned Structures Verdict

| Structure | Extraction Evaluated | Shared File Sound | Ownership Clear | Verdict |
| --- | --- | --- | --- | --- |
| `switchableModels` | Pass | Pass (`agent-presentation-contracts/src/switchable-models.ts`) | Pass | Pass |
| Outcome enums (C, D) | Pass | Pass (SDK contracts) | Pass | Pass |

## Shared Structure Tightness Verdict

| Shared Structure | One Meaning per Field | Redundancy Removed | Overlapping Representation Controlled | Verdict |
| --- | --- | --- | --- | --- |
| `switchableModels` input and output in the shared package | — | — | **Fail**: the design does not say what it takes and returns. Today it takes the web's `AvailableAgentRuntimesReport` (`~/types/availableAgentRuntimes`), returns the web's `ChatModelOption` built by `toChatModelOption` (`~/composables/chat/useChatModelCatalog`), and requires `failed`. None of these can move to a package that holds only zod contracts. The server has its own copy of the reading type (`available-agent-runtimes-report.ts:15–76`). | **Fail — AR-003** |
| Contract A/B/C/D types | Pass | Pass | Pass | Pass |

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict |
| --- | --- | --- | --- | --- |
| `application-run-binding-continuation-service.ts` | Pass | Pass | Pass | Pass |
| `failed-turn-continuation.ts`, `turn-failure-claims.ts` | Pass | Pass | Pass | Pass |
| `team-member-runtime-switch.ts`, `standalone-agent-run-root.ts`, `agent-runtime-switch-request.ts` | Pass | Pass | Pass | Pass |
| `conversation-switch-options.ts` | Pass | Fail (folder) | Pass | Fail — AR-001 |

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear | Folder Matches Owner | Mixed-Layer Risk | Verdict |
| --- | --- | --- | --- | --- |
| `available-agent-runtimes/conversation-switch-options.ts` | Pass | **Fail** | Medium | Fail — AR-001 |
| Others in the file map | Pass | Pass | Low | Pass |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement Clear | Scope Explicit | Verdict |
| --- | --- | --- | --- | --- |
| The web's local `switchableModels` body | Pass | Pass | Pass | Pass |
| "Try again" on a failed turn (v2) | Pass | Pass (Continue) | Pass (kept for a refused send and an old server) | Pass |
| Required `notice` on the switch request | Pass | Pass (`notice: null`) | Pass | Pass |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Path | Clean Cut Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- |
| v1 page read | Yes (frozen for installed apps) | Pass | Pass | An application contract: the exception to DESIGN.md rule 9 |
| New SDK on an old server | Yes (no switching UI) | Pass | Pass | UC-011, approved |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Server → SDK → Lead Radar | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

| Area | Needed | Present | Avoided Shape Explained | Verdict |
| --- | --- | --- | --- | --- |
| Contract A (v2 read) | Yes | Pass | Pass | Pass |
| Two calls vs one | Yes | Pass | Pass ("Why two calls") | Pass |

## Design Walk Verdict

`Fail`, because of AR-002. I repeated each use case through DS-001..DS-005 with the code.

The two-call sequence holds:
- The switch acts only on the launch the user saw (`from`, R-12) and only while that failure is open (`ALREADY_CONTINUED`).
- A switch from device A followed by a Continue from device B continues on the new model, and A's continue gets `ALREADY_CONTINUED`. Exactly one continue turn (AC-005).
- A refused in-place switch after the binding was ended leaves it TERMINATED, as an idle shutdown would, which the app already handles.
- After the reopen, the MODEL_CHANGED marker does not block the continue (the prototype gives ACCEPTED).

The walk fails for UC-008 in one case: an app with its own `send` and no `continueTurn` (AR-002).

## Material Premise Validation

### MP-001 — an app that sends through its own backend runs the new SDK without a `continueTurn` handler

- Related approved requirement or established contract: REQ-006 ("A continue goes through the app the same way its messages do"); investigation notes line 86 ("The continue must go through the app when the app sends through its own backend").
- Relevant use case(s): UC-008
- Initiating basis kind: `User` (app developer)
- Independent product-supported initiating trigger: an app developer upgrades the published frontend SDK (Apache-2.0, contract 7) in an app whose `AgentChatConversation` has its own `send` (the supported pattern Lead Radar uses), without writing the new optional `continueTurn`. The requirements' "App developer" row names this kind of app.
- Support evidence: `agent-chat.ts` makes `send?` and the new `continueTurn?` independently optional. Design contract E: "Without it the panel does C …, then reopens and connects as its default `send` does, then D."
- Forward path: a turn fails in that app → the v2 read gives the card → the user presses Continue (or Switch) → the panel finds no handler → the default calls page routes C/D directly → the server reopens and continues the run. The app's backend never opens chat work or follows the run.
- Lifecycle preconditions and consequence: the app's backend has not opened its work. With Lead Radar's kind of work rules (`canWork`, I-12), the agent's tool results in the continue turn are refused, so the user gets a turn that runs but whose work the app rejects.
- Reachability: `Reachable`
- Review consequence: AR-002.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

### AR-001 — the options service closes a new cycle `available-agent-runtimes` ↔ `model-routing`

- Type: Design Impact
- Severity: `Medium`, category 6 (Dependency Graph)
- Protects: UC-002, UC-005, UC-013, REQ-003 (the picker's options and suggestion)
- Scope status: `Within Approved Scope`. It changes approved behavior: `No`.
- Problem: the design places `ConversationSwitchOptions` at `available-agent-runtimes/conversation-switch-options.ts` and has it import model-routing's `FallbackChooser` (and later 771's pick service, also in model-routing). The Dependency Rules row marks this "Allowed". But `model-routing` already imports `available-agent-runtimes`: `model-routing/domain/model-routing-types.ts` → `available-agent-runtimes-report.ts`, and `model-routing/services/fallback-chooser.ts:1` → the same file. The new edge makes the two modules import each other at depths 1 and 2, which the strict module-cycle check rejects.
- Evidence: the import graph described above, with the reverse edges cited.
- Ownership cause: the service composes the node reading (the lower module) with the pick (model-routing, which builds on the reading), so it belongs on model-routing's side, not inside the reading's module.
- Required update: place `ConversationSwitchOptions` in `model-routing` (e.g. `model-routing/services/conversation-switch-options.ts`) and correct the Dependency Rules, file map and spine DS-002. Checked: every edge this needs either follows an existing direction (`model-routing` → `available-agent-runtimes`, → `llm-management`) or has no reverse at any depth (`api/rest` → `model-routing`, `application-orchestration/services` → `model-routing`). Any other placement that keeps the pick above the reading also answers the finding.
- Proportionate: it moves one planned file; no behavior changes.
- Recipient: Solution Designer

### AR-002 — an app with its own `send` but no `continueTurn` gets a continue that bypasses its backend

- Type: Design Impact
- Severity: `Medium`, category 11 (Design Walk: a rule the use case needs is decided wrongly for one case)
- Protects: REQ-006, UC-008, DEC-005
- Scope status: `Within Approved Scope`. It changes approved behavior: `No`. The answer reuses the approved UC-011/UC-012 display.
- Problem: contract E decides between the app's handler and the default by one question only: is `continueTurn` present? An app that sends through its own backend but has no `continueTurn` gets the default page-route switch and continue. That breaks REQ-006's first sentence for exactly the apps it is about: the continue no longer goes "the same way its messages do". The app's backend never opens its work or follows the run, so with work rules like Lead Radar's `canWork` the continue turn's tool results are refused (MP-001).
- Evidence: `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` (`send?` and the handlers are independently optional; `defaultSend` exists); design spec contract E line 81; I-12; investigation notes line 86.
- Material premise: MP-001 (Reachable).
- Required update: decide in the SDK owner which apps the default may serve. One proportionate rule: offer Continue and Switch on the card (and the header switch) only when the conversation has no custom `send` or does provide `continueTurn`. Otherwise keep today's failure display with Try again, as on an old server (UC-011/UC-012). Add the case to the design walk and the SDK component tests. The designer may choose another rule that keeps REQ-006 for this app kind.
- Proportionate: one condition in the panel and one walk row. No new contract.
- Recipient: Solution Designer

### AR-003 — the moved `switchableModels` has no stated shape in the shared package

- Type: Design Impact
- Severity: `Medium`, category 8 (Shared Structures)
- Protects: REQ-003, UC-002, UC-005 (one rule for the web picker and the server options; "Without `turn` (header): the current model included")
- Scope status: `Within Approved Scope`. It changes approved behavior: `No`.
- Problem: the design moves the rule to `agent-presentation-contracts/src/switchable-models.ts` but does not state its input, output or the header case. The current body cannot move as is:
  - It takes the web's `AvailableAgentRuntimesReport`, a web-only interface. The server has a second, separate copy, `NodeRuntimesReading` / `AvailableAgentRuntimesReport` in `available-agent-runtimes-report.ts`.
  - It returns the web's `ChatModelOption`, built by `toChatModelOption` from `~/composables/chat/useChatModelCatalog` (labels, `recommended`).
  - It requires `failed`, while the header case must include the current model.

  The implementation would therefore have to decide on its own a third reading shape, a neutral row shape, and how the exclusion becomes optional. That is a shared structure across two packages and a server owner, the decision the design must make (Principle 14; category 8 "two overlapping representations of one subject").
- Evidence: `autobyteus-web/services/runContinuation/nodeReadingCatalog.ts:1-44`; `autobyteus-agent-presentation-contracts/package.json` (only zod); `autobyteus-server-ts/src/available-agent-runtimes/available-agent-runtimes-report.ts:15-76`.
- Required update: state the shared rule's signature. For example, the rule takes a minimal structural reading defined once in the shared package, which both the server's and the web's report types satisfy, plus an optional excluded launch. It returns neutral rows `{runtimeKind, providerName, llmModelIdentifier, name}`, and the web maps them to `ChatModelOption` and the server to contract B. Name which type owns the reading shape, and say that the two existing report types are left as they are or are narrowed to it.
- Proportionate: one signature and one type, written in the design; no new behavior.
- Recipient: Solution Designer

## Review Scorecard

| # | Category | Verdicts | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | Pass apart from the UC-008 walk, which is counted in category 11 | 10 | — |
| 2 | Data Contract And Persisted Data | Pass; persisted N/A | 10 | — |
| 3 | Data-Flow Spines | Pass | 10 | — |
| 4 | Boundary Encapsulation | Pass | 10 | — |
| 5 | Ownership Overlap And Reuse | Pass | 10 | — |
| 6 | Dependency Graph | Fail | 8 | AR-001 |
| 7 | Interface Boundaries | Pass | 10 | — |
| 8 | Shared Structures | Fail | 8 | AR-003 |
| 9 | Owner-To-File Mapping | Placement failure is the same cause as AR-001; counted once, in category 6 | 10 | — |
| 10 | Removal And Legacy | Pass | 10 | — |
| 11 | Design Walk | Fail | 8 | AR-002 |

Overall: 9.5/10 (average). The bar of 9.5 in every category is not met: categories 6, 8 and 11 are at 8.

## Classification

`Design Impact`. All three findings are corrections within the approved requirements.

## Recommended Recipient

`/solution_designer`

## Residual Risks

These are notes and suggestions, not findings:
- **Team end state after a header switch.** DS-003's team branch restores an ended Team and leaves it running ("A Team stays running"), while an agent binding is left TERMINATED. Both are stated. The Team then ends through the normal idle path. It is worth a line in the walk so the e2e asserts it.
- **`resetsAt` cost.** Each v2 read does one runtime reading, limited to the newest open usage-limit failure. The fallback is stated (`null`); there is no measurement yet (DESIGN.md rule 3). Measure it in the built-server e2e.
- **Team path proved by code read only.** The member switch without a notice is new. The planned built-server e2e for the Team closes this.
- **771 unmerged.** The suggestion uses FallbackChooser now. When 771 lands, its pick service lives in `model-routing`, which AR-001's placement already sits beside.
- **Kept mutual pairs** (not extended): `agent-execution` ↔ `agent-collaboration`, `application-engine/services` ↔ `application-orchestration/services`, and `application-orchestration` ↔ `application-platform`. They existed before this ticket. No follow-up is added here, because they are already known to the strict checker's baseline.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001 Reachable; no machinery rests on an unsupported premise)
- Score: overall 9.5/10. Category 6 = 8 (AR-001), category 8 = 8 (AR-003), category 11 = 8 (AR-002).
- Notes: the data contract, the two-call sequence, compatibility for installed apps, the `AgentNoticeTarget` split and `notice: null` all hold against the code and the prototype.
