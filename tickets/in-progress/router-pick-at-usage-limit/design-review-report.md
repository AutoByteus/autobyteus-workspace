# Design Review Report — the router's pick at a usage limit (autobyteus-771)

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved; DEC-001…DEC-019, UC-001…UC-008)
- Upstream Investigation Notes: `investigation-notes.md` (G-01…G-13, H-01…H-08); evidence J-01…J-06 in design-spec § SR-010
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001…SR-016)
- Reviewed Design Spec: `design-spec.md` at `SR-016` (delta: § SR-016 replaces § SR-015's receiver, Time, Files and Validation bullets; § SR-015's peer contract, card and records bullets stand), on top of SR-014, which passed in ARCH-REV-006. Behaviour authority: `docs/model-routing-contract.md` (§ 2 `not_configured`, § 5 rule 3 and the table, updated for DEC-019).
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review.md`, `follow-ups.md`, the earlier spec copies (history)
- Relevant Solution Revision IDs:
  - `SR-009` (answers ARCH-REV-002);
  - `SR-010` (UC-007 delegation card, DEC-016; folds my early notes);
  - `SR-011` (DEC-017: `availableAgentRuntimes`, `list_available_agent_runtimes({node})`, `runtime_model` with `node`);
  - `SR-012` (answers ARCH-REV-003; consistency check; DEC-018; UC-008);
  - `SR-013` (answers ARCH-REV-004: `DelegationNotices` ports);
  - `SR-014` (answers ARCH-REV-005: `noticeTargetOf` per root kind; J-06 corrected);
  - `SR-015` (DEC-019: on another node, its router decides a start only when it is configured and auto-approve is on there; otherwise the delegation card shows that router's proposal);
  - `SR-016` (answers ARCH-REV-007: the proposal comes from `CollaboratorLaunchResolver` step 3; the contract's "Start" row says "on this node").
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-008`
- Current Review Round: `8` (a delta review of SR-016)
- Trigger: SR-016, a delta answering ARCH-REV-007 (`handoff-architecture-review.md`, "Round SR-016").
- Prior Review Round Reviewed: `7` (`ARCH-REV-007`, Fail at SR-015)
- Latest Authoritative Round: `8`
- Current-State Evidence Basis:
  - Same worktree and base `a3492e07f0`.
  - Module graph carried from ARCH-REV-001, with new pairs checked: `remote-collaboration → model-routing` 4 edges, reverse 0; `remote-collaboration → agent-collaboration` 53, reverse 0; `api → agent-collaboration` 20, reverse 0.
  - Code opened for SR-016:
    - `remote-collaboration/inbound/remote-team-run-starter.ts:8-50`. It receives an already-resolved source and maps only `DelegatedRunStartError`. The receiver resolves the Team through `catalogTaskSourceOf` and catches the resolver's errors before `teams.start` (`remote-delegation-receiver.ts:66-74,92`). So the team starter really needs no change.
    - `agent-collaboration/collaborators/collaborator-definition-catalog.ts:45-50`. The resolver gets `fallback: PROCESS_FALLBACK_LAUNCH`, so `FallbackLaunchPort.fallbackLaunch(id, true)` is available on B's path.
    - `model-routing/domain/runtime-request.ts:65-75`. `RouterChoice` has `llmConfig` and `reason` for the suggestion.
    - `agent-collaboration/collaborators/collaborator-errors.ts:17-60` (`CollaboratorAddError` and its subclasses, where the new error goes).
  - Code opened for SR-015:
    - `agent-collaboration/collaborators/collaborator-launch-resolver.ts:90-200`. Step 3 is the start's router step: `router.openDelegation()`, then one `routing.route(...)` for every uncovered agent of the delegation. With the `defaults_only` base, a router failure throws `CollaboratorRouterFailedError`. The history pick for uncovered agents is `fallbackLaunches`.
    - `model-routing/services/model-router.ts:152-168`. `openDelegation` reads `readModelRoutingMode()` once and starts the delegation's 40 s budget (`ROUTING_BUDGET_MS`, line 29). `route` sends one start request (`startRequest`, `why: no_usable_default`) for all listed agents.
    - `model-routing/domain/model-routing-types.ts:78-99` (`DelegationRouting`, `ModelRouterPort`).
    - `model-routing/services/fallback-chooser.ts:33-38,110-175`. `FallbackRequest` is one agent with `why: UsageLimitReachedData`. `askRouter` sends `why: {kind: "usage_limit"}`, `launchContext: {kind: "switch", failed}` and `delegation: null`. `choose`'s `deadlineAt` is "the failure's time + 35 s".
    - `remote-collaboration/inbound/remote-delegation-receiver.ts:39,62-103`. The receiver calls the resolver and maps its errors to refusals: `CollaboratorNoDefaultLaunchError` → `NO_DEFAULT_RUNTIME`, `CollaboratorRouterFailedError` → `MODEL_ROUTER_FAILED`.
    - `remote-collaboration/channel/peer-client.ts:69` (`PEER_START_REQUEST_TIMEOUT_MS = 50_000`).
  - Code opened for SR-010/011:
    - `task-delegation.ts:140-205` (`toPeerRun`);
    - `remote-delegation.ts:25-75`;
    - `task-delegation-command.ts:46-55` (`TaskDelegationOutcome`);
    - `agent-tools/task-delegation/task-delegation-tool-serialization.ts:30-41`;
    - `member-task-capability.ts:14-71`;
    - `peer-run-state-notices.ts:1-40`;
    - `agent-work-journal/rendering/platform/message-tool-converters.ts:26,36`.
  - Code opened for SR-013:
    - `compositions/collaboration-root-resolver.ts:13-16` (`ResolvedRoot` includes `agent_org`);
    - `compositions/live-agent-root-of.ts:72-73` (`agentInputTargetOf` takes only `agent` / `agent_team`);
    - `agent-org-execution/container/live-agent-org-container.ts:100-118` (`unitRootOf(agentRunId, {restore})`);
    - `agent-org-execution/container/org-container-directory.ts` (Org agents have a `delegationSource`);
    - `build-studio-server.ts:405` (the continuation's `unitInputTarget`).
  - Code opened for SR-012:
    - `agent-collaboration/communication/cross-run-message-delivery.ts:33-35,117,127,166-169` (`CrossRunReceiverRoot`, `receiverRoot`, `restorability`);
    - `compositions/collaboration-composition.ts:290` (`receiverRoot` = `rootResolver.resolveOrRestore(run)?.root`);
    - `compositions/live-agent-root-of.ts:14,60-84` (`agentInputTargetOf(resolved: ResolvedRoot, …)`, `postNotice`).
    - Graph: `agent-collaboration → compositions` 0 edges, `compositions → agent-collaboration` 64.
  - Code opened for SR-009:
    - `agent-memory-location-service.ts:47-66`;
    - `failed-turn-continuation-composition.ts:12-45`;
    - `application-run-binding-continuation-service.ts:52`.

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`. Justified, and SR-010 adds a peer-contract change.
- Independent Architecture Review required by the classification: `Yes`.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. DEC-019 (founder, 2026-12-15) is clear: on B, the router decides a start only when it is configured and auto-approve is on. With auto-approve off, the card on A shows B's router's proposal. When B's router is not configured, off or failed, the card shows B's history pick. Same-node starts are unchanged.
- Approved requirements / intended behavior understood:
  - As before.
  - DEC-016: a remote start that cannot get a launch shows a card on the delegating node. The delegating agent is answered "waiting" at once and is told the run ID when the person starts it.
  - DEC-017: another node's runtimes can be read, and `runtime_model` can be used with `node`.
- Contract § 2, § 4, § 5 and § 7 checked against DEC-016 and DEC-017: consistent.
- Scope guardrail confirmed: same-node delegation is unchanged (W9). An explicit remote choice that B refuses gets no card (W12).
- Every prospective blocking `Design Impact` finding is traceable: `Yes`.
- Use cases missing from the design: none. DEC-017's own use case (an agent reads another node's runtimes and delegates with an explicit choice) is walked as W11 and W12, but it has no `UC-*` row in the requirements (AR-018, Low).
- Statements about existing code:
  - J-01…J-05 hold.
  - **J-06 does not hold for the use the design makes of it.** `peer-run-state-notices.ts` and `peer-run-members-notice.ts` send notices to the run's peer node (DN-1…DN-4). They do not post a system notice into the local delegating agent's run (AR-016).

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (AR-002 resolved) | Confirmed | — |
| UC-002 … UC-005 | as round 2 | Pass | Pass | Pass (AR-007 resolved) | Confirmed | — |
| UC-006 | New | Pass | Pass | Pass (an app Team member passes its Team root) | Confirmed | — |
| UC-007 | New | Pass | Pass | Pass: the waiting result is defined (AR-017); the notice rule is decided (AR-016); its delivery port is AR-019 | Confirmed | — |
| UC-008 (DEC-017; W11, W12) | New | Pass | Pass | Pass | Confirmed | — |
| UC-007 + DEC-019 (W13…W18) | Changed | Pass | Pass | Pass: one owner, the resolver's step 3 (AR-023 resolved) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `docs/model-routing-contract.md` | Pass | Pass | Pass | Pass. The "Start" row now says "on this node" and points to "Not configured" for another node (AR-024 resolved) | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass (FU-001 marked folded) | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | § Task Design Health Assessment | — |
| Root-cause classification is explicit and evidence-backed | Pass | — | — |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | `launchOptions` replaced by the general request (SR-011) | — |
| Refactor decision is supported by the concrete design sections or residual-risk rationale | Pass | — | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Switch proposal, switch record, `switchProposal`, mode | Pass | Pass | Pass (V1…V25) | Pass | Pass | Pass |
| `StartDelegatedRunRequest.launches` | Pass | Pass | Pass (W1, W11, W12) | Pass (J-01) | Pass | Pass |
| `needsLaunch[]` (+ `suggestion`) | Pass | Pass | Pass (W1, W2) | Pass (J-02) | Pass | Pass |
| `needsLaunch[].why = "auto_approve_off"`, `suggestion.proposedBy`/`reason`, refusal `AGENT_NEEDS_LAUNCH` (SR-015) | Pass | Pass | Pass (W13…W15) | Pass | Pass | Pass |
| `DelegationRouting.autoApprove`, `CollaboratorNeedsLaunchError` (SR-016) | Pass (writer `openDelegation`, reader step 3; writer the resolver, reader the receiver) | Pass | Pass (W13…W18) | Pass (`RouterChoice` has `llmConfig` and `reason`; `{}` becomes null as today, `collaborator-launch-resolver.ts:193-194`) | Pass | Pass |
| `availableAgentRuntimes` peer request | Pass | Pass | Pass (W11, card) | Pass (the `availableAgents` pattern, `peer-gateway.ts:326,344`, `peer-client.ts:123,216`) | Pass (B's own report shape) | Pass |
| Pending remote start (`pending-remote-starts.jsonl`) | Pass | Pass (`id`, latest line wins, waiting/starting/started/cancelled, restart rule) | Pass (W1…W8) | Pass (stored identities are plain data: `CollaborationMemberExecutionIdentity`, `RootExecutionIdentity`, `toPeerRun` inputs, `task-delegation.ts:147-152`) | Pass | Pass |
| `delegate_task` waiting result | Pass: third `TaskDelegationOutcome` variant; serialized `{delegated: false, pending_start_id, node, message}` | Pass | Pass (with an example) | Pass (`task-delegation-tool-serialization.ts:30-41`; description; journal converter) | Pass | Pass (AR-017 resolved) |
| Delegation notice (`system.delegation`) | Pass | Pass (owner `DelegationNotices`; restore as a message does; "undelivered" kept on the card) | Pass (W1 with the run stopped) | Pass | Pass | Pass (AR-016 resolved; dependency path AR-019) |

## Persisted-Data Transition Verdict

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Earlier stores (proposals, switch records, settings) | as round 2 | Pass | Pass | N/A | Pass | |
| `pending-remote-starts.jsonl` | New store | Pass | Pass | N/A | Pass | Unreadable line skipped (rule 7) |
| Router journal traces with old tool calls | Kept converters read them (AR-015) | Pass | Pass | N/A | Pass | |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-A, DS-B, DS-C | UC-001…UC-006 | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| Delegation card (§ SR-010 Spine) | UC-007 | Pass | Pass | Pass | Pass (`remoteLaunchOptions` is A's GraphQL name over `availableAgentRuntimes`) | Pass | Pass | The notice step's flow is AR-016 | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `PendingRemoteStarts` | Pass | Pass (its log) | Pass (GraphQL goes through it) | Pass | |
| `RemoteRunChannel` (the peer, from agent-collaboration) | Pass | Pass | Pass | Pass | |
| `SwitchProposals`, `PersonSwitchRecorder`, `RunFailureFacts` | Pass | Pass | Pass | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A run's folder in any state | Pass | Pass (the continuation's rule: stored folder for standalone/app, `resolveRootAgentMemoryDir` for members) | Pass | Pass | AR-007 |
| Another node's runtimes | Pass | Pass (SR-011: the general `availableAgentRuntimes`, the `availableAgents` pattern) | Pass | Pass | |
| History pick on B | Pass | Pass (`FallbackChooser.fallbackLaunch` through a receiver port) | N/A | Pass | |
| Remote start | Pass | Pass (`TaskDelegation.toPeerRun` reused for the deferred start) | N/A | Pass | |
| A system notice into the delegating run | Pass | Pass (the message-wake path) | Pass | Pass | Reused: restorability, resolveOrRestore, `agentInputTargetOf`, `postNotice`. How it is reached is AR-019 |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| A held delegation's state | `PendingRemoteStarts` | One owner | Pass | — |
| The remote start | `TaskDelegation.toPeerRun` (`task-delegation.ts:147`), called by `RemoteDelegation` and `PendingRemoteStarts` | One owner | Pass | — |
| Another node's runtimes | B's `AvailableAgentRuntimesService`, read through one peer request | One owner | Pass | — |
| A run's memory folder | `RunFailureFacts` with the continuation's rule | One rule | Pass | — |
| **The router's choice for a delegated start's uncovered agents** (SR-015/016) | `CollaboratorLaunchResolver` step 3 (`collaborator-launch-resolver.ts:151-180`) through `DelegationRouting.route` (`model-router.ts:152-168`). B's receiver only maps the resolver's `CollaboratorNeedsLaunchError` | One owner (SR-016) | Pass | Resolved (AR-023). In ARCH-REV-007, SR-015 had added a second asker in the receiver (`FallbackChooser.choose`) |

## Dependency Graph Verdict

Module graph: carried; base unchanged. New direction checks:
- `PendingRemoteStarts` (agent-collaboration) → `TaskDelegation`, `RemoteRunChannel`: same module.
- `agent-collaboration → remote-collaboration`: forbidden, and 0 today.
- `remote-collaboration` handlers → `AvailableAgentRuntimesService` and `FallbackChooser` through handler/receiver ports, wired in the composition. `remote-collaboration → model-routing` already exists (4 edges, reverse 0).
- SR-016: no new edge. `autoApprove` is a field on the object the existing `ModelRouterPort.openDelegation` returns, and history comes through the existing `FallbackLaunchPort`. The dependency table records "receiver → `choose`/mode: none" (design-spec lines 291-292). AR-023's edge is gone.
- ARCH-REV-007 (SR-015): the receiver and team starter would call `FallbackChooser.choose` and `readModelRoutingMode()`. The dependency table has no row for either; its only receiver row is `→ FallbackChooser.fallbackLaunch` (design-spec line 290). The direction is allowed, so this is not a cycle. It is an undeclared edge, and it serves the wrong owner (AR-023). With the fix below, no new edge is needed: the resolver already reaches the router through `ModelRouterPort`.
- GraphQL → agent-collaboration exists (20, reverse 0).
- No new direct reciprocal pair.

The planned graph is explicit: `Pass`.

| Common Dependency Break (Principle 11) | The Change Adds Or Extends It? | Evidence (Edge, `path:line`) | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No | as above | — | Pass |
| An edge pointing back against a spine | No | — | — | Pass |
| A shared, core, or lower-level module depending on a feature or higher-level module | No | — | — | Pass |
| A boundary bypass | No | — | — | Pass |
| A hidden dependency | No | Constructors; the GraphQL binding throws when missing (SR-009) | — | Pass |
| An edge no spine uses, or a missing edge | Covered by AR-016: the notice step names a capability (J-06) that does not deliver into a local run | — | — | Pass (counted in category 11) |

Each claim in the design about imports: `Pass`. "agent-collaboration imports nothing from remote-collaboration" holds (0 edges).

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `RunFailureFacts.of(root, agentRunId)` | Pass | Pass | Pass | Low | Pass |
| `proposalFor(root, agentRunId, turnId)`, `propose(event, agent)`, `PersonSwitchRecorder.record({root,…})` | Pass | Pass | Pass | Low | Pass |
| `RemoteRunChannel.availableAgentRuntimes(node, runtime?)` | Pass | Pass | Pass | Low | Pass |
| GraphQL `pendingRemoteStarts(agentRunId)`, `remoteLaunchOptions(pendingId)`, `startPendingRemoteStart(pendingId, launches)`, `cancelPendingRemoteStart(pendingId)` | Pass | Pass | Pass | Low | Pass |
| `list_available_agent_runtimes({runtime?, node?})`, `delegate_task` `runtime_model` with `node` | Pass | Pass | Pass | Low | Pass |
| `FallbackChooser.choose` for a start | Removed in SR-016: `choose` keeps its one meaning, the usage limit. In ARCH-REV-007: its subject is one agent's usage limit. `why: UsageLimitReachedData` does not exist at a start; it asks with `launchContext: switch` and a `failed` launch; `delegation` is null (no task, no Team); and its deadline means "the failure's time + 35 s" | — | — | — | Resolved (AR-023) |

Empty indirection check: `Pass`.

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-collaboration/execution/remote` (held delegation) | Pass | Pass | Pass | Pass | |
| `remote-collaboration` (peer request, receiver) | Pass | Pass | Pass | Pass | |
| `model-routing`, `run-events` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A launch `{runtimeKind, llmModelIdentifier, llmConfig}` in the proposal, the start request and `needsLaunch.suggestion` | Pass | Pass | Pass | Pass | |
| The peer report = B's `AvailableAgentRuntimesReport` | Pass | Pass | Pass | Pass | No second shape |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant / Composition Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Pending remote start | Pass | Pass | Pass | N/A | Pass | |
| `needsLaunch[]` | Pass | Pass | Pass | N/A | Pass | |

Derived consumers of a changed structure listed with a decision for each: `Pass` (AR-017 resolved: the serializer, the tool description and the journal converter are in the file table).

Vocabulary: `Pass`. "Launch" keeps its meaning; `not_configured` is the third reason.

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Responsibilities Were Re-Tightened After Shared-Structure Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `pending-remote-starts.ts`, `pending-remote-start-log.ts`, `available-agent-runtimes-answer.ts`, `run-failure-facts.ts`, GraphQL `pending-remote-starts.ts` | Pass | Pass | N/A | Pass | |
| Whole area | Pass | Pass | N/A | Pass | `delegation-notices.ts` added; AR-018 resolved |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New files | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Round-2 items | Pass | Pass | Pass | Pass | AR-015 resolved: the new converter, old ones kept as trace readers with reason |
| `launchOptions` (SR-010 → SR-011) | Pass (replaced by `availableAgentRuntimes`) | Pass | Pass | Pass | One stale name in the file table (AR-018) |
| "runtime_model: local runs only" wording | Pass | Pass | Pass | Pass | |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Peer contract (`launches`, `needsLaunch`, the new request) | No (clean cut, DESIGN.md rule 9) | Pass | Pass | Version skew is not a finding (rule 9) |
| Old journal converters | No: readers of stored traces (rule 7) | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Whole change | Pass | N/A | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Usage-limit records and tool | Yes | Pass | N/A | Pass | |
| The waiting `delegate_task` result | Yes | Pass | N/A | Pass | |

## Design Walk Verdict

`Pass`. W13…W18 (§ SR-016) walked again against the code:
- W13: one start request for the Team's two uncovered members, inside the delegation's 40 s budget, so it fits A's 50 s bound. Then the error, the receiver's mapping, the card, and Start with explicit launches (layer 1).
- W15: `failed` → history picks with `routerFailure`.
- W16: nothing uncovered → no request, starts at once.
- W17: `openDelegation` null → the SR-010 path.
- W18: same node, as today.

ARCH-REV-007's walk of SR-015, for the record:
- **W13** (B has a router, auto-approve off, a Team with two or more uncovered members): "the router's proposals per member" through `choose` means one request per member. Router requests run one at a time, so N requests do not fit B's 40 s budget or A's 50 s start bound (`peer-client.ts:69`), and the router never sees the task or the Team. This breaks the design's own claim that "B's proposal fits its 40 s routing budget". Today one `route` request for all uncovered agents already fits that budget.
- **W14** (auto-approve on): unchanged, through the resolver (as today). Pass.
- **W15** (the router silent for 40 s): the history pick with `routerFailure` is right. The resolver already has both (`fallbackLaunches`; the `failed` outcome).

Earlier walks (ARCH-REV-006), `Pass`:
- AR-021 is resolved. The composed `noticeTargetOf` is defined per root kind:
  - `agent` / `agent_team`: `resolveOrRestore` → `agentInputTargetOf`;
  - `agent_org`: `unitRootOf(agentRunId, {restore: true})` (`live-agent-org-container.ts:106`) → `agentInputTargetOf`, as `unitInputTarget` does (`build-studio-server.ts:405`);
  - then `postNotice`. A null target counts as "undelivered".
- W1 (stopped standalone or Team run) and W1-Org (stopped Org) are walked.
- The dependency row names both paths, and agent-collaboration imports nothing from compositions.
- Every use case, UC-001…UC-008, walks through its spines with every rule decided:
  - usage limit V1…V25;
  - delegation card W1…W12 and W1-Org;
  - the Consistency Check against contract § 5.
- The change inventory covers the area, and each removal names its replacement.

## Material Premise Validation

- `MP-005` (the delegating run stopped at Start) and `MP-006` (an Org agent delegates): both Reachable, and both served (AR-016, AR-021).
- No in-scope machinery rests on an unsupported premise.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. SR-016 resolves AR-023 and AR-024. Together with SR-014 (ARCH-REV-006), the package at SR-016 is ready for implementation.

## Findings

None open. Resolved this round:
- **AR-023:** the proposal at a start on another node comes from `CollaboratorLaunchResolver` step 3. It uses `DelegationRouting.autoApprove` and sends one request, which is not applied. `CollaboratorNeedsLaunchError` → the receiver → `AGENT_NEEDS_LAUNCH`. No new edge.
- **AR-024:** the contract § 5 "Start" row says "on this node".

All earlier findings, AR-001…AR-022, are resolved; see the revision record.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — (AR-022 resolved) |
| 2 | `Data Contract And Persisted Data` | 10 | — (AR-024 resolved) |
| 3 | `Data-Flow Spines` | 10 | — |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — (AR-023 resolved) |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 10 | — |

Overall: 10/10. Pass bar 9.5 in every category: met. No `Low` findings are carried into implementation.

## Classification

N/A (Pass)

## Recommended Recipient

`/implementation_engineer`. Informational to `/solution_designer`.

## Residual Risks

These are for implementation and code review; none is a finding.
- **SR-016:**
  - In the receiver, the `CollaboratorNeedsLaunchError` branch must come before the generic `CollaboratorAddError` mapping (`remote-delegation-receiver.ts:71-74`).
  - The proposal-only branch writes no decision record.
  - Code that already started for SR-015's receiver mode branch (`choose` in the receiver) must be removed.
- **Open with the founder (W18):** whether auto-approve off also means "propose only" for starts on this node. Today's behaviour is kept until he decides. It would be a later revision.
- **Planned dependency graph, to check after implementation:**
  - `run-events → model-routing` is forbidden (the listener uses ports);
  - `agent-collaboration → compositions` is forbidden (`DelegationNotices` uses ports);
  - `agent-collaboration → remote-collaboration` is forbidden;
  - `remote-collaboration → model-routing` and `→ available-agent-runtimes` go through handler and receiver ports.
  - Run `pnpm check:module-cycles --ticket` once dependencies are installed in the worktree.
- **W4:** the in-process claim per pending ID must be taken before the `starting` line is appended.
- **The GraphQL `switchProposal` resolver** throws when the binding is missing; it never answers silently.
- **W7:** the peer start is not idempotent. The "may have started" note is the agreed answer.
- **On a refused first remote attempt,** reference files are uploaded and then uploaded again at Start. This was already true before 771.
- **Timing (AR-002):** the router's due time is `failure.ts + 35 s`, and the card asks until `failure.ts + 40 s`. Both read the same (latest) failure record. Tests should cover a queued request reaching its due time, and late classification.
- **Related work:** autobyteus-314 touches `model-router.ts` and the detector, so it should follow 771, rebased on it. autobyteus-844 reads `proposalFor(root, …)` and calls `PersonSwitchRecorder.record({root, …})`; an application Team member passes its binding's Team root.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below 10.
- Notes: `Large`/`High`. Reviewed SR-004…SR-016 over eight rounds (ARCH-REV-001…008).
