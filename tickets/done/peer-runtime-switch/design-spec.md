# Design Spec — autobyteus-18 (peer-delegated runs switch their agent runtime)

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements baseline: `requirements-doc.md` at SR-001, approved by the Solution Designer within the user's direction (user informed 2026-11-30 in this run's conversation)
- Behavior-defining supplements: none
- User approval of the design: `Not required` (the Task does not ask for it)
- Design status: `Ready`
- Canonical investigation-notes path: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/peer-runtime-switch/tickets/in-progress/peer-runtime-switch/investigation-notes.md`
- Authorities read (design reading gate, 2026-11-30): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md` (repository root); `autobyteus-server-ts/docs/design/collaboration_model.md` CM-7, CM-10 (governing contract for delegated runs). `design-examples.md` not needed.
- Project design-principle conflicts or discrepancies: none.

## Current-State Read

The switch rule for a stopped standalone Agent run has one owner, `canSwitchRuntime` (`autobyteus-server-ts/src/agent-execution/services/standalone-agent-run-eligibility.ts:16-17`). It returns false for an application-owned, system-owned, never-started **or peer-started** run (`!isPeerStarted(metadata)`). It has two readers:

1. `StandaloneStoppedRunSelectionUpdater.plan` (`standalone-stopped-run-selection-updater.ts:131-139`) refuses a Save with another runtime: the text the user saw.
2. `stoppedRunHandOver` (`standalone-agent-run-eligibility.ts:25-26`) gives a stopped run's hand-over capability. Model options (`studio-run-model-config-service.ts:69-75`) and the Save's validation context (`standalone-stopped-run-selection-updater.ts:141`) read it, so a peer run is `unavailable`.

Everything after the Save is already the same for every run kind:
- The commit is `commitRunRuntimeSwitch` (`agent-run-history-catalog-service.ts:201-221`).
- The registered root is refreshed by `refreshInheritedLaunch` (`agent-run-service.ts:377-380`, `standalone-agent-run-root-manager.ts:200-205`). This answers the MP-1 concern of autobyteus-316, and local delegated runs have the same idle-shutdown registered root (`standalone-agent-run-root.ts:119-122`).
- The activation on the run's next input runs `activateOnce` → `activateSwitched` (`standalone-agent-run-lifecycle-service.ts:228-320`, no `delegatedFrom` check).
- The delegating node's message reaches that activation through `RemoteMessageReceiver.accept` → `acceptRemoteMessage` → `whenReady` (`remote-message-receiver.ts:124-170`, `standalone-root-message-delivery.ts:143-150`).

The automatic switch already switches peer-started runs through this path (`standalone-automatic-runtime-switch.ts:41-47`). The Team Save has no peer check (`agent-team-run-manager.ts:338-355`, `team-run-delegated-launch-plan.ts`). So the Agent Save path is the only one of the parallel paths with this gate (Principle 1 signal). The web offers the runtime for every Agent run (`ExistingRunSettings.vue:82`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`
- Size rationale: one rule clause and its refusal text in two existing files, one comment, unit tests in two test files, three doc passages, and a two-node E2E case. No new owner, API, field or file.
- Architectural risk: `Low`
- Risk rationale: no change to a contract, to persistence (the existing `pendingRuntimeSwitch`), the wire protocol, security, concurrency (the same transition lane) or ownership. The path after the rule is already exercised for peer-started runs by the automatic switch (autobyteus-646) and for local delegated runs by Settings (autobyteus-348).
- Escalation trigger: return `Design Impact` if any of these turns out true:
  - a peer-started run's activation after a Save does not reach `activateSwitched`;
  - the delegating node's message after the switch is refused or not answered;
  - the switch commit loses `delegatedFrom` (the back-link would break);
  - the Team Save turns out to refuse a peer-started tree.

## Architecture Investigation Evidence

| Source | Exact Path | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| Code read | `standalone-agent-run-eligibility.ts:1-26` | The one rule, two readers | Change only the rule | None |
| Code read | `standalone-stopped-run-selection-updater.ts:131-139` | Refusal text mentions peers | DEC-002 text | None |
| Code read | `standalone-automatic-runtime-switch.ts:41-47` | Peer runs already switch automatically | The path after the rule is safe for peer runs | None |
| Code read | `standalone-agent-run-lifecycle-service.ts:228-320` | Activation decides by the pending field only | No activation change | None |
| Code read | `standalone-agent-run-root.ts:107-122`, `delegated-run-idle-shutdown.ts`, `standalone-agent-run-root-manager.ts:195-205`, `agent-run-service.ts:377-380` | Registered-root case shared with local delegated runs; refreshed after Save | MP-1 no longer applies | None |
| Code read | `remote-message-receiver.ts:124-170`, `standalone-root-message-delivery.ts:133-150` | The delegator's linked message makes the agent ready | REQ-002/003 need no change | Proven by two-node E2E |
| Code read | `agent-team-run-manager.ts:292-355`, `team-run-delegated-launch-plan.ts` | No peer check | REQ-004 is a test only | Proven by unit test |
| Doc read | `docs/modules/run_history.md:206-208`, `run_events.md:86`, `llm_management.md:239-241` | Describe the old rule | Doc sync in this change | None |
| Data read | `~/.autobyteus/server-data/memory/agents/computer_use_operator_8845e931…/run_metadata.json` | Real peer-started run (`nodeId srv_m9VF…`) | Real-node check target | Needs the merged code running |

Premises were established by reading. The worktree has no installed dependencies, so implementation runs the unit tests first (see Guidance).

## Intended Change

Remove the peer clause from `canSwitchRuntime`. A started, stopped standalone Agent run then switches whoever delegated it. Make the refusal text state the rule that remains, prove the Team case and the two-node path with tests, and update the docs.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002 (test only), UC-003. Areas: the stopped-run switch rule and its refusal (agent-execution services), their unit tests, a Team Save unit test, a two-node E2E case, and the server module docs.
- Derived consumers: `canSwitchRuntime` feeds `stoppedRunHandOver`.
  - Model options (`studio-run-model-config-service.ts:74`): follow the rule, so a peer run is `available`. This is intended (AC-002).
  - The Save validation context (`standalone-stopped-run-selection-updater.ts:141`): the same.
  - The automatic switch does not read `canSwitchRuntime`; unchanged.
- Deliberately left alone:
  - the delegating node, the peer protocol and the remote-run Settings text on the delegating node (`remote_access.md:25`: "changed only on that node" stays true);
  - `isPeerStarted` itself, which back-links still use (`agent-run-metadata-types.ts:105-106`);
  - application-owned and system-owned runs (DEC-001);
  - `collaboration_model.md` (CM-10 already states this).
- Follow-ups: none found.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | REQ / AC | Trigger | Existing Behavior | Change / Preserved | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | REQ-001, AC-001 | Settings Save | Refused for peer runs | Accepted, pending switch | DS-001 |
| BEH-004 | User | REQ-001, AC-002 | Settings model options | `unavailable` | `available` | DS-005 |
| BEH-003 | Contract | REQ-002, REQ-003, AC-003, AC-004 | Delegator's message, or the user's | Activation on message | Unchanged; now meets a pending switch | DS-002, DS-003 |
| BEH-002 | User | REQ-004, AC-005 | Team Save | Already allowed | Preserved, now tested | DS-004 |
| BEH-005 | User | REQ-005, AC-006 | Settings Save | Refused | Refused, new text | DS-001 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change`.
- Current design issue found: `No`.
- Structural triggers:
  - *Several kinds or forms* (Principle 1) fires: the Agent Save gated peer runs while the Team Save and the automatic switch did not. Response: the gate is removed, so all three paths agree.
  - Ruled out: *Data contract* and *Persisted-data transition* (no shape changes); *Empty indirection* (no new layer); *Behavior by absence* (the rule stays an explicit predicate); *Vocabulary drift* (no new words).
- Deliberate deviations: none.
- Root cause classification: `No Design Issue Found`. The rule's owner is correct; its peer clause was a scope limit of earlier tickets.
- Refactor needed now: `No`.
- Evidence: one owner, two readers (cited above). The files are small: eligibility 26 lines, updater 181 lines.
- Design response: edit the owner's predicate and its refusal text.
- Intentional deferrals and residual risk: none.

## Terminology

- Peer-started run: a run whose `delegatedFrom.nodeId` is set (`isPeerStarted`). This is an existing word; `GLOSSARY.md` is unchanged.

## Legacy Removal Policy (Mandatory)

- Obsolete paths: the peer clause and its import in `standalone-agent-run-eligibility.ts`; the two test assertions expecting refusal.
- Compatibility wrappers kept: `None`.

## Data Contract

`Not Affected`. No stored or exchanged shape changes. A peer run's Save writes the existing `pendingRuntimeSwitch` (autobyteus-316 contract, `tickets/done/cross-runtime-resume/run-runtime-switch-contract.md`), and the commit keeps every other metadata field, `delegatedFrom` included.

## Persisted Data / State Transition Decision

`Not Affected`. Existing peer-started runs' `run_metadata.json` are read as today. They gain a pending switch only when the person saves one.

## Data-Flow Spine Inventory

| Spine ID | Scope | BEH | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-001, 005 | Settings Save (desktop/phone) | `run_metadata.json` with pending switch; root refreshed | `StandaloneStoppedRunSelectionUpdater` (rule: `canSwitchRuntime`) | The change point |
| DS-002 | Primary | BEH-003 | Delegating agent's `send_message_to` on the peer node | Reply back to the delegator | The run's `StandaloneAgentRunRoot`; activation in `StandaloneAgentRunLifecycleService` | REQ-002/003 |
| DS-003 | Primary | BEH-003 | This node's user's message | New runtime answers in the same chat | Same as DS-002 | AC-004 |
| DS-004 | Primary | BEH-002 | Team Settings Save | Team tree with the member's pending switch | `AgentTeamRunManager` | AC-005 (unchanged path) |
| DS-005 | Secondary | BEH-004 | Settings model options | Option list with hand-over capability | `StudioRunModelConfigService` reading `stoppedRunHandOver` | AC-002 |

## Primary Execution Spine(s)

- DS-001: `Settings (web/mobile) -> GraphQL updateStoppedAgentRunSelection (agent-run.ts:251) -> StudioRunModelConfigService.updateStoppedAgentRunSelection -> AgentRunService.updateStoppedSelection -> StandaloneAgentRunLifecycleService (transition lane) -> StandaloneStoppedRunSelectionUpdater.plan [canSwitchRuntime] -> AgentRunHistoryCatalogService.commitRunRuntimeSwitch -> run_metadata.json; then AgentRunService -> standaloneRuns.refreshInheritedLaunch`
- DS-002: `Peer node send_message_to -> RemoteMessageReceiver.accept -> roots.standalone(runId) -> StandaloneAgentRunRoot.acceptRemoteMessage -> StandaloneRootMessageDelivery.whenReady -> StandaloneAgentRunLifecycleService.activateRunAgent -> activateSwitched (new runtime session, marker, hand-over note) -> message admitted -> agent replies -> back-link (delegatedFrom) -> peer node`
- DS-003: `Composer -> StandaloneAgentRunRoot.postAgentUserMessage -> readyAgent -> activateRunAgent -> activateSwitched -> new runtime answers`

## Spine Narratives (Mandatory)

| Spine ID | Narrative | Main Nodes | Owner | Off-Spine |
| --- | --- | --- | --- | --- |
| DS-001 | The person saves another runtime. The updater asks the one rule, which now accepts peer runs. The commit writes the pending switch, and the registered root (if idle-shut-down) takes the new inherited launch | Updater, catalog, root manager | Updater | Model selection validator |
| DS-002 | The delegator's message wakes the run. The activation sees the pending switch and starts the new runtime with the marker and note. The reply returns through the back-link | Receiver, root, lifecycle | Root / lifecycle | Closed-Task fence, link check |

## Spine Actors / Main-Line Nodes

The nodes already exist and keep their responsibilities: the Settings surfaces, the GraphQL resolver, `StudioRunModelConfigService`, `AgentRunService`, `StandaloneAgentRunLifecycleService`, `StandaloneStoppedRunSelectionUpdater`, `AgentRunHistoryCatalogService`, `RemoteMessageReceiver` and `StandaloneAgentRunRoot`.

## Ownership Map

- `standalone-agent-run-eligibility.ts`: owns which stopped runs may switch (the person's Settings rule) and their hand-over capability. Unchanged ownership.
- `StandaloneStoppedRunSelectionUpdater`: owns the Save plan and its refusal texts.
- Everything else: unchanged.

## Thin Entry Facades / Public Wrappers

N/A: none added or changed.

## Removal / Decommission Plan (Mandatory)

| Item | Why Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `&& !isPeerStarted(metadata)` in `canSwitchRuntime` | The approved rule no longer depends on who delegated the run | — | The rule becomes `isCollaborationEligibleStandaloneRun(metadata) && Boolean(metadata.startedAt)` |
| `isPeerStarted` import in `standalone-agent-run-eligibility.ts` | Dead after the change: no other use in that file | — | `isPeerStarted` itself stays (used by `peerDelegatedFromOf`) |
| Test assertions expecting refusal for a peer-started run (`standalone-stopped-run-selection-updater.test.ts:32-33`, `:99`) | They assert the replaced behavior | Assertions of the new rule | TESTING / ticket-scope "stale tests" |

## Return Or Event Spine(s)

The reply in DS-002 returns over the back-link built from `metadata.delegatedFrom` (`standalone-agent-run-root.ts:116-117`). It is unchanged, and the commit keeps the field.

## Bounded Local / Internal Spines

N/A: the transition lane and the activation's fresh-session sequence are unchanged.

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility | Why | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| Model selection validation | DS-001 | Updater | Fresh-selection check with hand-over capability | Existing | N/A, unchanged |

## Ownership Boundaries

Unchanged. Callers reach the rule only through `canSwitchRuntime` and `stoppedRunHandOver`.

## Boundary Encapsulation Map

| Boundary | Internal | Callers | Forbidden Bypass | Fix |
| --- | --- | --- | --- | --- |
| `canSwitchRuntime` | — | Updater, `stoppedRunHandOver` | Re-checking `delegatedFrom` elsewhere for switching | Keep the rule in this one predicate |

## Dependency Rules

No new dependency. `standalone-agent-run-eligibility.ts` stops importing `isPeerStarted`. Lookups or after-construction connections added: none.

## Interface Boundary Mapping

| Interface | Subject | Responsibility | Identity | Notes |
| --- | --- | --- | --- | --- |
| `canSwitchRuntime(metadata)` | A standalone Agent run's metadata | Settings switch rule | `AgentRunMetadata` | Body changes only |
| `stoppedRunHandOver(metadata)` | Same | Hand-over capability | Same | Doc comment changes only |

## Interface Boundary Check

| Interface | Singular | Explicit Identity | Ambiguity Risk | Action |
| --- | --- | --- | --- | --- |
| `canSwitchRuntime` | Yes | Yes | Low | None |

## Main Domain Subject Naming Check

| Node | Name | Natural | Same Everywhere | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| Switch rule | `canSwitchRuntime` | Yes | Yes | Low | None |

## Existing Capability / Subsystem Reuse Check

| Need | Existing | Decision | Why |
| --- | --- | --- | --- |
| Peer run switching | Existing switch path (316/348/646) | Reuse | It already serves peer runs after the rule |

## Subsystem / Capability-Area Allocation

| Subsystem | Concerns | Spine | Owner | Decision |
| --- | --- | --- | --- | --- |
| `agent-execution/services` | Switch rule, Save plan | DS-001, DS-005 | Updater | Reuse |

## Draft File Responsibility Mapping

See Final mapping (no new files).

## Reusable Owned Structures Check

N/A: no repeated structure.

## Shared Structure Tightness Check

N/A: no shared structure changes.

## Final File Responsibility Mapping

| File | Subsystem | Owner | Change |
| --- | --- | --- | --- |
| `autobyteus-server-ts/src/agent-execution/services/standalone-agent-run-eligibility.ts` | agent-execution | Switch rule | Remove the peer clause and its import. Doc comments: `canSwitchRuntime` = started and not application- or system-owned, whoever delegated it (CM-10); `stoppedRunHandOver` `unavailable` = application- or system-owned |
| `autobyteus-server-ts/src/agent-execution/services/standalone-stopped-run-selection-updater.ts` | agent-execution | Save plan | Refusal text (DEC-002): "This run cannot change its agent runtime. Only a started Agent run that no application or system feature owns can." Field error unchanged |
| `autobyteus-server-ts/src/agent-execution/services/standalone-automatic-runtime-switch.ts` | agent-execution | Automatic switch | Header comment only: drop "`canSwitchRuntime` is the person's Settings rule" as a contrast about peers; keep that `canSwitchRuntime` is the Settings rule |
| `autobyteus-server-ts/tests/unit/agent-execution/standalone-stopped-run-selection-updater.test.ts` | tests | — | Rule: peer-started run `true`. Remove "a run a peer started" from the refusal `it.each`. Add: a peer-started run's Save with another runtime commits a pending switch (AC-001); `stoppedRunHandOver` of a started peer run is `available` (AC-002); refusal text does not contain "peer" (AC-006) |
| `autobyteus-server-ts/tests/unit/agent-team-execution/team-run-model-selection-save.test.ts` | tests | — | Add: a tree with `delegatedFrom.nodeId` saves a configured member's runtime switch with its pending switch (AC-005) |
| Two-node E2E (API/E2E engineer chooses the suite; `tests/e2e/remote-collaboration/` has the two-server harness with the scripted AGY CLI) | tests | — | AC-001, AC-003, AC-004 across two nodes |
| `autobyteus-server-ts/docs/modules/run_history.md` (206-208) | docs | — | Rule without the peer clause; a run a peer node delegated here switches like any (CM-10) |
| `autobyteus-server-ts/docs/modules/run_events.md` (86) | docs | — | Settings and automatic switch both apply to peer-delegated runs |
| `autobyteus-server-ts/docs/modules/llm_management.md` (239-241) | docs | — | `unavailable` = application- or system-owned |

## Applied Patterns

None.

## Target Subsystem / Folder / File Mapping

As in Final File Responsibility Mapping. No folders or files are created, moved or deleted (except any new E2E file the API/E2E engineer adds).

## Folder Boundary Check

N/A: no placement change.

## Concrete Examples / Shape Guidance

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| The rule | `canSwitchRuntime = (m) => isCollaborationEligibleStandaloneRun(m) && Boolean(m.startedAt)` | A peer special case elsewhere, such as a separate "peer switch" check in the root or GraphQL | One rule, one owner |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Replacement |
| --- | --- | --- | --- |
| A setting to keep peer runs locked | "Safety" | Rejected | No product reason; CM-10 |
| A delegating-node notice of the switch | Delegator awareness | N/A | The delegating node reads the new launch on its next summary read (`run_events.md:86`); no wire change (DESIGN.md rule 9) |

## Derived Layering

N/A.

## Change / Refactor Sequence

1. Rewrite the unit tests to the new rule (they fail on the current code).
2. Change the rule, the refusal text and the comments (the tests turn green).
3. Add the Team Save test (expected green without a code change; if it fails, return `Design Impact`).
4. Update the three docs.
5. API/E2E: the two-node case.
6. Delivery: merge, then the real-node check (requirements DEC-003).

## Key Tradeoffs

None material. Keeping application/system-owned runs excluded keeps the owners of those launches in charge (DEC-001).

## Risks

- RSK-001: no real peer-started Team run exists on this node. The Team case is proven by a unit test only. Accepted, because the Team path has no peer-specific code.
- RSK-002: the real-node check depends on this node's app running the merged code and on the peer node sending a message (DEC-003).

## Guidance For Implementation

- Reproduction to start from: `autobyteus-server-ts/tests/unit/agent-execution/standalone-stopped-run-selection-updater.test.ts` rewritten per step 1. Install the worktree's dependencies first (`pnpm install` per TESTING.md); then run `pnpm -C autobyteus-server-ts exec vitest run tests/unit/agent-execution/standalone-stopped-run-selection-updater.test.ts tests/unit/agent-team-execution/team-run-model-selection-save.test.ts`.
- Search the test folders, gated E2E included, for the old refusal text ("no peer node started") and for assertions that a peer run is refused or `unavailable`, and update every client (TESTING.md § gates).
