# Code Review Report — autobyteus-771 router-pick-at-usage-limit

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `tickets/in-progress/router-pick-at-usage-limit/requirements-doc.md` (UC-001…UC-008, DEC-001…DEC-020)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-016; AR-001…AR-015; W1–W18)
- Supplemental Task Artifacts Reviewed As Context: `docs/model-routing-contract.md` (new in this ticket), `follow-ups.md` (FU-001)
- Relevant Solution Revision IDs: SR-016, SR-017 (contract clarification, DEC-021)
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-008, Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-008
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review` (round 2); round 1 was `Full Review`
- Review Scope Evidence (round >1): IR-002 source delta `bf47aa6014..88ee610ef6` (16 files, +165/−61) stays within the prior findings' files and behavior: `activeContextStore.ts` (CR-001), `run-failure-facts.ts` and its new test (CR-001/005), `model-routing-settings.ts` `usageLimitAction` + `usage-limit-listener.ts` + `switch-proposals.ts` + `run-events-composition.ts` (CR-002), `runtime-switch-types.ts` `PROPOSED_BY`/`isProposedBy` + the three readers + `collaborator-errors.ts` (CR-003), `fallback-chooser.ts` comment (CR-004). No spine, shared data shape or new file outside these; no fix layered on an earlier fix.
- Trigger: round 2: IR-002 Local Fix for CRR-001 CR-001…CR-005 (handoff and evidence at `10449ca7ab`). Round 1: implementation handoff IR-001, diff `940936fd26..1f13cee44d` (192 files, +5422/−1496; 134 source/docs); ticket docs at `bf47aa6014`
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Failure-origin fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none; the classification matches the change (new router interface, proposal log, pending-remote-start lifecycle, peer contract changes, web card).

## Review Scope

- Changed implementation and behavior reviewed: router single-request interface and attribution (`model-router.ts`, `model-routing-sessions.ts`, `router-choice.ts`, `runtime-request*.ts`, `propose_runtime_and_model` tool); the failure clock (`usage-limit-listener.ts`, `switch-proposals.ts`, `ROUTER_DUE_AFTER_FAILURE_MS`/`CARD_ASKS_FOR_MS`); proposals and switch records (`proposal-log.ts`, `switch-record-log.ts`, `person-switch-recorder.ts`, `failed-turn-continuation.ts`); delegation resolver and receiver (`collaborator-launch-resolver.ts`, `collaborator-errors.ts`, `remote-delegation-receiver.ts`, `peer-refusal-answers.ts`, `remote-delegation.ts`, `task-delegation*.ts`); pending remote starts W1–W18 (`pending-remote-starts.ts`, `pending-remote-start-log.ts`, `delegation-notices.ts`, GraphQL types); compositions (`run-failure-facts.ts`, `run-events-composition.ts`, `model-routing-composition.ts`, collaboration compositions); peer client/gateway; settings (`model-routing-settings.ts`, `server-settings-service.ts`). Web: `TurnFailureSwitchPicker.vue`, `TurnFailureSegment.vue`, `activeContextStore.activeRunRoot`, `switchProposalReading.ts`, `DelegationLaunchCard.vue`, `DelegationLaunchRow.vue`, `services/delegationCard/*`, `RunSettingsCard`/`useRunSettingsPresentation` peer schema, `ToolCallSegment.vue`, `delegationToolResult.ts`, Model Routing settings.
- Explicit exclusions: generated GraphQL, demo fixtures, localization strings (spot-checked only), docs text beyond contract consistency.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes.
- Design spec's use cases and production paths verified against the implementation: Yes (round 2: the task-run root, CR-001, is resolved).
- Design review report and round confirmed: ARCH-REV-008 Pass.
- Behavior-basis status: `Confirmed`.
- Changed or newly discovered behavior: None.
- Remaining material ambiguity: None (contract § 4/§ 6/§ 7 clarified in SR-017, DEC-021).

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed (round 2: all target kinds) | usage-limit-listener → propose branch → `ModelRouter.requestRuntimeChoices` (35 s due after failure) → `ProposalLog`; card reads `switchProposal` via `SwitchProposals.proposalFor` (ASKING ≤40 s, web polls 3 s); tap → `failed-turn-continuation` → `PersonSwitchRecorder.record` | Round 1 contradiction resolved: `activeRunRoot` now maps the Continue binding's `browse` subject (`run` → `{agent, runId}`, `teamMember` → `{agent_team, teamRunId}`, `agentOrgMember` → `{agent_org, orgRunId}`, `peerRun` → null), the same subject Continue uses |
| UC-002 | Confirmed | listener `:122` `root_held && autoApprove` → switch with the router's choice; note published | — |
| UC-003 | Confirmed | mode off/not configured → no proposal; `proposalFor` returns the history pick (`fallbackLaunch`) | — |
| UC-004 | Confirmed | resolver step 3 router choice with `llmConfig`; `defaults_only` + auto-approve off → `CollaboratorNeedsLaunchError` | — |
| UC-005 | Confirmed (round 2: all target kinds) | base read `fallbackLaunchSuggestion(agentDefinitionId)` for any run; now read through `RunFailureFacts.of(root, agentRunId)` | Round 1 contradiction resolved; `RunFailureFacts.of` now refuses a standalone root that is not the run itself (`root.runId !== agentRunId` → null) |
| UC-006 | Confirmed | application panel reads the same `switchProposal`; application-owned runs always propose | — |
| UC-007 | Confirmed | receiver `AGENT_NEEDS_LAUNCH`/`MODEL_ROUTER_FAILED` with `needsLaunch[]` → `remote-delegation.ts` holds a pending start only when no explicit launches → `PendingRemoteStarts` (sync claim W4, `starting` → `waiting` on refusal W3, reload of `starting` → `waiting` W7) → `DelegationLaunchCard` under the `delegate_task` call; peer-only settings on desktop (`peerSchema`) and phone (`MobileModelSettingRows` with the peer schema) | — |
| UC-008 | Confirmed | `list_available_agent_runtimes({node})` → peer route; explicit `runtime_model` with `node` → `parseLaunches`; `RuntimeChoiceError` → `AGENT_CANNOT_RUN` (W12) | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal / Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | UC-001, UC-005, REQ-004 | User | Person viewing a standalone run's delegated task Team member (or an Org's delegated task agent / task Team member) | That member's turn failed (usage limit or other); person opens Switch model | Failed-turn card in the task-run view (`agent_run_task_team_member`, `agent_org_task_agent`, `agent_org_task_team_member` targets; Continue offered by `canContinueFailedTurn`) | Normal | `TurnFailureSegment` → `activeRunRoot` → `switchProposal(root, agentRunId, turnId)` → `RunFailureFacts.of` | Router proposal (usage limit, on) or history pick preselected, as for any other run | Requirements UC-005 "Any other failed turn"; contract § 2 "delegated copies and their members"; task-run targets are first-class workspace targets (`activeAgentWorkspaceTarget.ts:96-110`) with Continue | Supported Normal Scenario | Use |
| S-02 | Design AR-003/AR-007, contract § 5 | Contract | — | One rule decides whether a failure gets a router proposal | listener + `proposalFor` | Normal | both compute it | one owner | DESIGN.md / Principle 10 | Supported (contract) | Use |
| S-03 | contract § 7 records | Contract | — | `proposedBy` values of stored proposals, switch records and peer answers | `ProposedBy` type | Normal | readers validate lines | one list | Principle 10, DESIGN.md rule 10 | Supported (contract) | Use |
| S-04 | W3/W4/W7 | System | Peer start call throws (network) after `starting` written | — | `PendingRemoteStarts.start` | Edge | record stays `starting` until restart (W7 restores it) | — | infrastructure failure, not an approved edge; restart path exists | Technically possible, not an approved edge | Reject |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario / Contract | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Failed-turn card sends a root `RunFailureFacts` cannot resolve for task-run members | S-01 | Member's turn fails; person opens Switch model | `activeRunRoot` gives `{agent, viewRun.runId}` for `agent_run_task_team_member` and `{agent_org, orgRunId}` for Org task kinds; `RunFailureFacts.of`: agent kind reads standalone metadata of the member (`run-failure-facts.ts:21` → `getStandaloneRunDirPath`, a Team member has none), Org kind looks the delegated run up in the Org's tree; returns null → `switch-proposals.ts:92` READY, `proposal: null`. Lost: history pick (UC-005 preserved behavior; base `fallbackLaunchSuggestion(agentDefinitionId)` worked for every run), ASKING/poll and the router's stored proposal on first read (UC-001) | `activeContextStore.ts:249-259`; `run-failure-facts.ts:20-37`; `agent-run-metadata-store.ts:104-105`; server continue paths pass the true root (`agent-team-stream-handler.ts`: `{agent_team, view.teamRunId}`; `continue-turn-command.ts:39`: `{agent, agentRunId}`); base `fallbackSuggestionReading.ts` | Promote | This ticket | High (UC-005 regression on a supported path) |
| C-02 | `proposalFor.willPropose` re-derives the listener's switch-or-propose rule | S-02 | — | Two owners of one decision, from two fact sources (listener: `run.config.applicationExecutionContext`, `run-events-composition.ts:127`; card: `facts.applicationOwned` from metadata/tree binding). A change to one leaves the card ASKING for 40 s with no proposal, or not waiting for one | `switch-proposals.ts:96-99`; `usage-limit-listener.ts:113-122` | Promote | This ticket | Medium cat. 4 |
| C-03 | `ProposedBy` values copied as bare lists/unions in four new places | S-03 | — | `proposal-log.ts:22`, `switch-record-log.ts:6`, `peer-refusal-answers.ts:40,43`, `collaborator-errors.ts:84` beside the new `ProposedBy` type (`runtime-switch-types.ts`). A value added to the type and missed in one list makes stored lines unreadable or drops `needsLaunch` from a peer answer | grep above | Promote | This ticket (copies pre-existing at base, e.g. `agent-run-pending-runtime-switch.ts:38`, are not grown → not raised) | Medium cat. 4 |
| C-04 | Stray doc comment: `usableRuntimesNow`'s comment sits above `withoutLaunch` | Principle (readability) | — | Two stacked doc comments; the first describes the next-but-one function | `fallback-chooser.ts:37-41` | Promote | This ticket | Low cat. 10 |
| C-05 | No test for `createRunFailureFacts` or `activeRunRoot` per target kind | UC-001/UC-005 | — | The root contract between web and server has no test on either side; C-01 passed unnoticed | no spec under `compositions/` or for `activeRunRoot`; `TurnFailureSegment.spec.ts:9` stubs the root | Promote | This ticket | Low cat. 11 (part of CR-001's fix) |
| C-06 | `starting` stays when `toPeerRun` throws | S-04 | network failure | until restart; W7 restores | `pending-remote-starts.ts` | Reject | — | infrastructure failure, recovery exists; residual risk |
| C-07 | `fallback?.` optional dependency in `needsLaunch()` | — | — | optional already on base | base | Reject | — | not grown by change |
| C-08 | mutable `unlaunched` on `CollaboratorAddError` | — | — | set once via `withUnlaunched` before throw | `collaborator-errors.ts` | Reject | — | structural preference, no problem caused |
| C-10 | Round 2: `canContinueFailedTurn` now checks application ownership of the delegated run's own root instead of the enclosing Team's root (`activeContextStore.ts:251-256`) | autobyteus-83 DEC-014 (no Continue on an installed application's run) | — | A task run delegated from an application's Team is its own run, not the application's; the base already checked a standalone run's task run by its own run ID; the application's own runs stay read-only (`access: 'read_only'`) | `useApplicationRunOwner.ts`; base `canContinueFailedTurn` | Reject | — | consistent with the base rule for task runs; no supported path where the application's own run gains Continue |
| C-09 | Switch path's deadline from `event.at`, proposal path from `failure.ts` | — | — | both are the failure time | listener | Reject | — | sent as a design note only |

## Structural / Design Checks

| Check | Cat. | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass (round 2) | CR-001 resolved: root from the Continue binding's subject for every target kind; store matrix test (`activeContextStore.spec.ts`, 10 cases) and IMP-13 rendered task-Team read. Round 1: C-01: task-run members get no preselection (UC-005) and no router proposal on first read (UC-001). Other paths traced: router single request with request-ID attribution and validation (`model-routing-sessions.ts` submit), failure clock (35 s/40 s), W3/W4/W7, notices via ports, peer-only settings both layouts, W18 unchanged | — |
| Matches approved supplemental artifacts | 1 | Pass — deviation recorded, reason holds | handoff deviations (`RouterChoice` name, `platformNoticeSources`, failure time from listener, options not persisted) are recorded with reasons | — |
| Data contract followed | 2 | Pass | proposal line, switch record (`chosenBy: person`, `proposedBy`, `accepted`, `to.llmConfig`), pending start record, `needsLaunch[]` written and read per design | — |
| Persisted-data transition | 2 | Pass | new files, additive switch-record fields; no migration, no dual read | — |
| Reusable owned structures | 2 | Pass | `ProposedBy` list duplication scored under cat. 4 (CR-003) | — |
| Shared-structure tightness | 2 | Pass | `RouterChoice`, `ProposedLaunch`, `NeedsLaunchEntry` single shapes | — |
| Data-flow spine preserved | 3 | Pass | listener → router → log → card read → continuation → recorder; delegation resolver → receiver → pending start → card → peer start, as AR-001…AR-015 | — |
| Off-spine concerns | 3 | Pass | notices through `DelegationNotices` ports; facts through `RunFailureFacts` port | — |
| Design health preserved | 4 | Pass | — | — |
| Ownership boundaries (Principle 10) | 4 | Pass (round 2) | CR-002 resolved: `usageLimitAction(mode, applicationOwned)` in `model-routing-settings.ts` (the mode's owner) is the one rule; the listener gets it through its `actionFor` port, `SwitchProposals` calls it; both read the live run's `applicationExecutionContext` (`liveFailureRun` in the composition), stored ownership only for a stopped run | — |
| Existing capability reuse | 4 | Pass | history pick reuses `FallbackChooser`; validation reuses `validator.validate` | — |
| Repeated coordination ownership | 4 | Pass (round 2) | as above | — |
| No duplication | 4 | Pass (round 2) | CR-003 resolved: `PROPOSED_BY` const, derived `ProposedBy` and `isProposedBy` in `runtime-switch-types.ts`, used by `proposal-log.ts`, `switch-record-log.ts`, `peer-refusal-answers.ts`; `LaunchSuggestion.proposedBy: ProposedBy` | — |
| Empty indirection | 4 | Pass | ports (`RunFailureFacts`, `restorability`, `noticeTargetOf`) each decouple a real layer | — |
| Authoritative Boundary Rule | 4 | Pass | callers use `SwitchProposals`/`PendingRemoteStarts`, not their logs | — |
| Dependency graph (Principle 11) | 5 | Pass | IMP-09 at `1f13cee44d` and IMP-14 at `88ee610ef6` (new edges `agent-collaboration/collaborators` and `remote-collaboration/channel` → `model-routing/domain`, type and guard only): 0 new reciprocal pairs, same 6 dispositions | — |
| Visible dependencies (Principle 13) | 5 | Pass | process bindings (`switch-proposals-binding.ts`, `pending-remote-starts-binding.ts`) throw when not composed | — |
| Interface clarity | 6 | Pass | `switchProposal(root, agentRunId, turnId)`, `startPendingRemoteStart(pendingId, launches)` one subject each | — |
| Separation of concerns / file responsibility | 7 | Pass | — | — |
| File placement | 7 | Pass | model-routing services/stores/domain; remote delegation under `execution/remote`; web card under `components/conversation`, services under `services/delegationCard` | — |
| Flat vs over-split | 7 | Pass | — | — |
| Naming (Principle 9) | 8 | Pass | `RouterChoice` vs `RuntimeChoice` kept distinct by recorded reason | — |
| Patch-on-patch | 9 | Pass | — | — |
| Test scenarios clear | 11 | Pass (round 2) | CR-005 resolved: `tests/unit/compositions/run-failure-facts.test.ts` (agent own root, delegator root → null, Team/Org exact root and member, non-members null, live vs stored ownership); `activeContextStore.spec.ts` target-kind matrix | — |
| Test fixtures coherent | 11 | Pass | — | — |
| No stale tests | 11 | Pass | `fallbackSuggestionReading` and its query removed with its tests | — |
| Test Plan And Placement — outside picked groups | 11 | Pass | IMP-08 catalog check pass | — |
| Test Plan And Placement — folder/name | 11 | Pass | IMP-08 | — |
| Test Plan And Placement — catalog entries | 11 | Pass | IMP-08 | — |
| API/E2E readiness | 11 | Pass (round 2) | IMP-10 (151 server), IMP-11 (67 web), IMP-12 typechecks, IMP-14 gates; live multi-node and provider runs left to API/E2E | — |

## Source File Size And Structure Audit

Non-empty lines, base `940936fd26` → `1f13cee44d`; only files over 450 lines or with a delta over 150 are listed; all other changed source files are below both.

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `server/.../execution/remote/pending-remote-starts.ts` | 0 | 163 | Pass | Pass | one owner (pending-start lifecycle) | Pass | Pass | — |
| `server/.../execution/task/task-delegation.ts` | 459 | 466 | Pass | Pass | Pass | Pass | Pass | — |
| `server/.../remote-collaboration/channel/peer-client.ts` | 487 | 492 | Pass | Pass | Pass | Pass | Pass (near limit) | — |
| `server/.../services/server-settings-service.ts` | 474 | 482 | Pass | Pass | Pass | Pass | Pass (near limit) | — |
| `web/components/conversation/DelegationLaunchCard.vue` | 0 | 221 | Pass | new file, 221 | one card, assessed in handoff | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | peer contract changed as a clean cut (DESIGN.md rule 9) |
| No legacy old-behavior retention | Pass | `fallbackLaunchSuggestion` query and reader removed; knowledge reading removed from `model-router-agent.ts` |
| Dead code removed in touched files | Pass | — |

## Dead / Obsolete / Legacy Items Requiring Removal

None. (The stray comment, CR-004, is a misplaced comment, not dead code.)

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: new contract `docs/model-routing-contract.md`, web docs (`agent_execution_architecture.md`, `settings.md`), GLOSSARY, built-in router `agent.md` updated in the change.
- Files or areas likely affected: contract § 7 "Pending remote start … the other node's options when read" disagrees with the design and code (options are read live, not stored); sent to the Solution Designer as a caveat.

## Additional Material Premise Validation

None new or reclassified. Upstream premises from ARCH-REV-008 stand as `Confirmed`.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — (CR-001 resolved) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — (CR-002, CR-003 resolved) |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — (CR-004 resolved) |
| 11 | Tests And API/E2E Readiness | 10 | — (CR-005 resolved) |

Overall: 10 / 10 (round 2; categories 2, 3, 5–9 carried from CRR-001, unaffected by the delta). Pass bar met. Round 1 was 9.5 (cat. 1 = 7, cat. 4 = 8, cat. 10 = 9.5, cat. 11 = 9.5).

## Findings

Round 2: all findings below are **Resolved** (verified in `88ee610ef6`; see CRR-002). No open finding. The round-1 text is kept for reference.

### CR-001 — High — Category 1 — failed-turn card reads the wrong root for task-run members

- Protects: UC-005 (Preserved: any other failed turn preselects the history pick), UC-001 (router proposal preselected; ASKING while the router answers), contract § 2 ("delegated copies and their members"). Candidate C-01, scenario S-01.
- Problem: `autobyteus-web/stores/activeContextStore.ts:249-259` gives the card's root as `{kind:'agent', runId: viewRun.runId}` (the delegating run) for `agent_run_task_team_member`, and `{kind:'agent_org', runId: orgRunId}` (default branch) for `agent_org_task_agent` and `agent_org_task_team_member`. These runs are delegated runs with their own roots: the server's own continue paths use `{agent_team, teamRunId}` for a task Team member and `{agent, agentRunId}` for a task agent (`agent-team-stream-handler.ts`, `continue-turn-command.ts:39`). `RunFailureFacts.of` (`autobyteus-server-ts/src/compositions/run-failure-facts.ts:20-37`) therefore reads standalone metadata for a Team member that has none (`agent-run-metadata-store.ts:104-105`), or looks a delegated run up in the Org's own tree. It returns null, and `SwitchProposals.proposalFor` (`switch-proposals.ts:92`) answers READY with `proposal: null`:
  - every failed turn of such a member loses the history pick the base gave it (the base `readFallbackSuggestion(agentDefinitionId, failed)` worked for every run): a regression of preserved UC-005;
  - at a usage limit there is no ASKING and no polling, so the router's proposal stored seconds later is not shown unless the card is reopened (UC-001).
  - `agent_run_task_agent` works only because the server ignores `root.runId` for the agent kind; its root is still the delegator's.
  - Server-side recording (REQ-004) is not affected: continuation passes the true root.
- Required action: give the card the run's own root for every task target kind: task agent → `{agent, agentRunId}`; task Team member → `{agent_team, <task team run id>}` (the delegated subject's `teamRunId`; the binding's `browse.teamRunId`). Keep one rule for "a target's root" so the picker and Continue cannot disagree. Add tests: `createRunFailureFacts` for agent, Team and Org roots, including a member that is not in the given root (null), and `activeRunRoot` for each target kind.
- Proportionate: a one-function correction plus tests; the server port stays as designed.
- Classification: `Local Fix`, owner implementation engineer.
- **Round 2: Resolved.**

### CR-002 — Medium — Category 4 — two owners of "does this failure get a router proposal"

- Protects: design AR-003/AR-007 (the listener decides switch or propose; the card reads), contract § 5, Principle 10. Candidate C-02.
- Problem: `switch-proposals.ts:96-99` re-derives the listener's rule (`usage-limit-listener.ts:113-122`: enabled, usage limit, `root_held && autoApprove` → switch, else propose) as `willPropose`, from a different fact source (`facts.applicationOwned` from metadata/tree vs the listener's `run.config.applicationExecutionContext`, `run-events-composition.ts:127`). The comment at `:96-97` admits the copy. A later change to either rule, or a disagreement of the two sources for one run, leaves the card ASKING for 40 s with no proposal coming, or READY while a proposal is on its way.
- Required action: one exported function in model-routing (e.g. `failureGetsProposal(mode, errorKind, applicationOwned)`) used by both the listener (through its composition port) and `proposalFor`; derive "application owned" from one fact for both.
- Classification: `Local Fix`, owner implementation engineer.
- **Round 2: Resolved.**

### CR-003 — Medium — Category 4 — `ProposedBy` values copied as bare lists in four files

- Protects: contract § 7 records, DESIGN.md rule 10 (stored names stay in sync), Principle 10. Candidate C-03.
- Problem: the change adds `ProposedBy` in `model-routing/domain/runtime-switch-types.ts` and then repeats its values as bare strings in `model-routing/stores/proposal-log.ts:22`, `model-routing/stores/switch-record-log.ts:6`, `remote-collaboration/channel/peer-refusal-answers.ts:40,43`, and redeclares the union at `agent-collaboration/collaborators/collaborator-errors.ts:84`. A value added to the type and missed in one list makes stored proposal/switch lines unreadable ("proposedBy is unknown") or drops a peer's `needsLaunch` suggestion.
- Required action: export one `PROPOSED_BY` const array with `ProposedBy` derived from it; import it in the three readers and use `ProposedBy` in `LaunchSuggestion`. Copies that already existed on the base (e.g. `agent-run-pending-runtime-switch.ts:38`) are not required.
- Classification: `Local Fix`, owner implementation engineer.
- **Round 2: Resolved.**

### CR-004 — Low — Category 10 — stray doc comment in `fallback-chooser.ts`

- Problem: `model-routing/services/fallback-chooser.ts:37-41`: the doc comment of `usableRuntimesNow` sits above `withoutLaunch`'s comment, so two comments stack and the first describes a function further down (`:48`).
- Required action: move it above `usableRuntimesNow`.
- Classification: `Local Fix`, owner implementation engineer.
- **Round 2: Resolved.**

### CR-005 — Low — Category 11 — the root contract between web and server has no test

- Problem: neither `createRunFailureFacts` nor `activeRunRoot` has a test; `TurnFailureSegment.spec.ts:9` stubs the root. This is how CR-001 passed IMP-04/IMP-05.
- Required action: the tests named in CR-001.
- Classification: `Local Fix`, owner implementation engineer.
- **Round 2: Resolved.**

## Follow-ups

- Follow-ups this review added: None.

## Classification

- Round 2: none (Pass). Round 1: `Local Fix` (CR-001…CR-005), owner implementation engineer.

## Recommended Recipient

- Round 2: API/E2E engineer (primary pass rule), then an informational notice to the implementation engineer. Round 1: implementation engineer.

## Residual Risks

- Round 2: the task-Team root lookup in `run-failure-facts.test.ts` mocks `findAgent`; the real stored lookup of a delegated task Team by its own run ID is the same one the server's Team continue path uses, but API/E2E should exercise a task-Team member's failed-turn card end to end (IMP-13 used an Apollo fixture).
- Round 2: application ownership for the card and the listener is the live run's `applicationExecutionContext`; a stopped run uses its stored metadata or tree binding.

- `PendingRemoteStarts.start`: if the peer start call throws (network), the record stays `starting` until the server restarts (W7 then restores `waiting` with a "may have started" note). Infrastructure failure; not raised.
- `peer-client.ts` (492) and `server-settings-service.ts` (482) are near the 500-line limit; the next growth should go to an owned file.
- Design caveats sent to the Solution Designer as feedback (not findings): contract § 7 pending-start "options when read" vs code; partial explicit `runtime_model` with `node` refused to the delegator vs contract § 4 per-agent card; switch-path deadline from `event.at` vs proposal path from `failure.ts`. **Resolved by the Solution Designer (SR-017, DEC-021):** § 7 now says runtimes are read live and not stored; § 4 states the refusal (matches `remote-delegation.ts`); § 6 names the failure's time as the one clock. No code change; verified in `docs/model-routing-contract.md:128` and `requirements-doc.md:59`.

## Failure-Origin Review — Round 3 (CRR-003)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API/E2E API-REV-001 Fail, F-771-01 (`api-e2e-execution-coverage-report.md`, evidence at `96872e5107`)
- Failing case: API-02T (raw tool arguments → `TaskDelegationToolService`) and API-02P (internal trace); UC-008, DEC-021, contract § 4, W12
- Exact command: extract the probe after the marker in `evidence/API-02T-tool.log` (or `API-02P-source.log`) to `autobyteus-server-ts/tests/unit/remote-collaboration/remote-collaboration/partial-771.test.ts`; `pnpm -C autobyteus-server-ts exec vitest run tests/unit/remote-collaboration/remote-collaboration/partial-771.test.ts --no-watch`; E1, disposable HOME, no live variables
- Failure evidence: `evidence/API-02T-tool.log`, `evidence/API-02P-source.log`, `evidence/API-02C-list.log`
- Review Scope: `N/A` (failure-origin round; no scorecard)

### Scenario basis

- Approved behavior: contract § 4 (SR-017) and DEC-021: "On another node, when an agent it did not name has no usable default there, the delegation is **refused to the delegator** (no card), **naming the agents that need a launch**; the delegator completes its choice (`list_available_agent_runtimes({node})`) and delegates again."
- Supported normal scenario: an agent delegates a Team to another node with `runtime_model.members` for some members (UC-008, DEC-017); the other members have no default there. Independent trigger: the agent's own `delegate_task` call; it is the W12 correction path. The failing test enters through the real tool service with raw arguments; it confirms the path, not the scenario.

### Origin

- **Implementation defect.** The peer's answer carries both names: `RemoteDelegationReceiver` → `NO_DEFAULT_RUNTIME` with `needsLaunch` [/editor, /writer]; `PeerClient` passes it on, and `TaskDelegation.toPeerRun` returns `launchNeeded` (`task-delegation.ts:173`). `RemoteDelegation.delegate` correctly holds no pending start for an explicit choice, but returns the outcome unchanged (`remote-delegation.ts:73, :81` `if (!outcome.delegated) return outcome;`). `toDelegateTaskResult` keeps only `delegated` and `message` for a refusal that is not pending (`task-delegation-tool-serialization.ts:29-35`). The message is the peer's "no default runtime … for the target agent team Partial Crew", which names the Team and neither agent.
- The same message ends ", and Model Routing is off on node "beta"" (`remote-refusals.ts:31-34`). The peer's resolver reports `routerState: off` whenever `routing` is null (`collaborator-launch-resolver.ts:198`), and an explicit choice makes it null. Here it is the delegator's own `runtime_model` that turned Model Routing off for this delegation, not beta's setting, so the text misleads the agent about the node.
- **Earlier review gap (CRR-002).** DEC-021 and SR-017 arrived after CRR-001, with the Solution Designer's note "matches the code, no code change". In CRR-002 I recorded that resolution without tracing its new clause "naming the agents that need a launch" through `remote-delegation.ts` and the tool's serializer. The trace would have shown the names dropped at `remote-delegation.ts:81` and `task-delegation-tool-serialization.ts:33-35`. It was detectable in source review.
- Not the origin: the test (it asserts contract § 4 as written); the environment; the invalid-member control, which already names the available members.

### Finding

#### CR-006 — High — Category 1 — a partial explicit choice to another node is refused without naming the agents that need a launch

- Protects: UC-008, DEC-021, contract § 4 (W12 correction rule).
- Problem: see Origin. The delegating agent is told that the Team has no default and that Model Routing is off on the node. It cannot tell which members to add to `runtime_model.members`, so it cannot complete its choice as § 4 prescribes.
- Required action:
  - In the explicit-choice refusal path, when the outcome has `launchNeeded`, build the agent-facing refusal from it: name each agent that needs a launch (its name and address on the node), and tell the delegator to complete its `runtime_model` (with `list_available_agent_runtimes({node})`) and delegate again. The natural owner is `RemoteDelegation.delegate`, which already decides card vs refusal; alternatively, the serializer can carry the names as a field, but the agent-facing message must name them either way.
  - Do not let that refusal say Model Routing is off on the node when it was the delegator's explicit choice that turned it off for this delegation.
  - Add a durable test at the tool boundary for a partial explicit choice: refusal names both members, no `pending_start_id`. The API/E2E probe can serve as its basis.
- Proportionate: a message built from data already in the outcome; no contract or wire change.
- Classification: `Local Fix`, owner implementation engineer. After the fix: source review (targeted, CR-006), then API/E2E.

## Targeted Source Review — Round 4 (CRR-004)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-003 Local Fix for CR-006; source delta `96872e5107..cddaee5128` (3 files: `remote-delegation.ts` +17/−5, new `tests/unit/agent-tools/task-delegation/peer-launch-refusal.test.ts`, `docs/modules/remote_collaboration.md`); handoff and evidence at `685bfede4c`
- Scope evidence: the delta is confined to CR-006's path (`RemoteDelegation.delegate`'s refusal branch) and its test; no shared shape, spine or other file changed.

### CR-006 — Resolved

- `remote-delegation.ts:71-81`: for a refusal that carries `launchNeeded`, an explicit `runtime_model` (`launches`) now returns a refusal built from `needsLaunch`. It names every agent as `name (address)`, says the explicit choice bypasses Model Routing for this delegation (no node-setting claim), and tells the delegator to check `list_available_agent_runtimes({node: "<node>"})`, complete `runtime_model.members` and delegate again. No pending start is created. Without an explicit choice the card path is unchanged (`pendingStarts.create` with the same `needsLaunch`).
- A wrong explicit choice that the peer rejects as `AGENT_CANNOT_RUN` (W12) carries no `launchNeeded` and is unchanged.
- Test: `peer-launch-refusal.test.ts` enters through `parseDelegateTaskInput` → `TaskDelegationToolService` → `toDelegateTaskResult`, with only the peer channel doubled. It asserts both names, the discovery call, the retry instruction, the absence of "Model Routing is off" and of `pending_start_id`, and zero pending records. The control case asserts that the card still opens without an explicit choice.
- Evidence reused: IMP-15 (API-02T probe red → green), IMP-16 (new test red at `96872e5107`, 45 focused tests green at `cddaee5128`), IMP-17 (typecheck, repo gates, no new cycle findings). Not rerun: the code they exercise is unchanged since.
- Candidates considered and rejected: the peer's per-agent `detail` (for example "its default model cannot be used: …") is not repeated in the new text. "No usable default" still states what the delegator must do, so this is not a finding. The refusal text is built inline in `RemoteDelegation`, like its sibling pending-start message from IR-001; the peer-answer texts in `remote-refusals.ts` describe the peer's answer, so this adds no second owner.

### Scorecard (round 4)

All eleven categories 10 (categories 1 and 11 re-scored for CR-006; others carried from CRR-002). No open finding; no `Low` passed with.

## Failure-Origin Review — Round 5 (CRR-005)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API/E2E API-REV-002 Fail, F-771-02 (`api-e2e-execution-coverage-report.md` round 2; evidence at `4e6d6fa6aa`)
- Failing cases: API-03D (virtual time; real `SwitchProposals`, `FallbackChooser`, `ModelRouter`/`ModelRouterAgent`, disk `ProposalLog`; test agent-run port and synthetic facts) and API-03W (wall time). Requirements: UC-001, REQ-003, AR-002, V2, V22; contract §§ 5–7.
- Exact command: `pnpm -C autobyteus-server-ts exec vitest run tests/unit/model-routing/usage-limit-router-deadline.test.ts --no-watch` (Node 22, isolated HOME, `prepare:source` if needed); test added in `1e944ab0cf`
- Failure evidence: `evidence/API-03D-clock.log`. Silent control: stored at +35000 ms. Cold start: card READY at +40 s with no record, record stored at +41000 ms with `routerFailure: "the Model Router was busy"`. `evidence/API-03W-wall.log`: ASKING at +34004, READY at +40101 with no record; a person's tap then records `proposedBy`/`accepted` null; stored at +41002.
- Review Scope: `N/A` (failure-origin round; no scorecard)

### Scenario basis

- Approved behavior: contract § 6 and design AR-002/V22. At a usage limit the router's answer is due 35 s after the failure, and its budget includes waiting for the agent (`model-router.ts:28`: "waiting for the agent included"). The card asks for 40 s, and the fallback is stored before then, so the card turns READY with the stored proposal and the person's tap is attributed (REQ-004).
- Supported explicit edge scenario: the Model Router agent is not running when a usage limit happens (first use after a server start, or after it stopped), and its runtime is slow to start. The independent trigger is a real usage-limit event with a configured router whose run must be created. The tests use a controlled start delay; they confirm the path but do not establish the scenario on their own.

### Origin

- **Implementation defect.** `ModelRouter.carry` (`autobyteus-server-ts/src/model-routing/services/model-router.ts:222-253`) awaits `agent.ensureRun(launch)` (`:226`) **before** it sets the budget timer (`:233`) and enqueues the request (`:236`). While the router agent is starting, nothing can end the session at its deadline. A start that takes longer than the time left delays the session's end, and with it the stored fallback, past the deadline: past +35 s, and past the card's +40 s. A start that never finishes leaves the session open indefinitely. That covers both the usage-limit proposal and a delegation start, whose `delegate_task` waits on the same `carry`. After the late start the queue expires the request at once, with the wrong reason "the Model Router was busy".
- **Wrong failure text.** `:233` says "no valid answer within 40 seconds" for every session. The usage-limit session's budget ends 35 s after the failure, so the stored `routerFailure` text is wrong there.
- **Pre-existing order, in scope.** The `ensureRun`-before-timer order already existed on the base (`940936fd26`, `model-router.ts:191-202`) for delegation starts. This ticket adds the 35 s/40 s clock that the order now breaks (V22), and ticket-scope says a pre-existing problem that keeps an in-scope criterion from passing belongs to this ticket.
- **Earlier review gap (CRR-001/CRR-002).** In CRR-001 I read `carry` and noted that it calls `ensureRun` twice, but I did not check that the first await comes before the budget timer. The ticket's new hard deadline made that check necessary. It was detectable in source review.
- Not the origin: the test, which asserts the contract's clock; the environment; the queue's expiry, which works but only after the await.

### Finding

#### CR-007 — High — Category 1 — the router's budget does not cover the router agent's start

- Protects: UC-001, REQ-003, REQ-004 (attributed tap), AR-002, V2/V22, contract § 6; also UC-004's 40 s delegation budget.
- Problem: see Origin.
- Required action:
  - Start the session's budget before anything that waits on the router agent. Install the deadline timer (and its fail path) before the first `ensureRun`, or race that `ensureRun` against the deadline, so the session fails at `deadlineAt` whether or not the agent has started. Do not enqueue or send for a session that has already ended. Keep the start-failure path.
  - Give each ending its own true reason: the router agent did not start in time; it was busy (queued, never sent); no valid answer by the deadline. Derive the wording from the session's budget or make it neutral, not a fixed "40 seconds".
  - Make API/E2E's `usage-limit-router-deadline.test.ts` pass, keeping it as the durable regression for the cold-start case. Add a delegation-start case if it is cheap.
- Proportionate: a reorder inside one method plus reason strings; no contract, data or interface change.
- Classification: `Local Fix`, owner implementation engineer. After the fix: targeted source review of CR-007, then API/E2E.

## Targeted Source Review — Round 6 (CRR-006)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-004 Local Fix for CR-007; source delta `4e6d6fa6aa..cb7ab28b17`: `model-router.ts` (+85/−39 inside `carry` and its call), a comment in `routing-request-queue.ts`, `model-router.test.ts` (+66), module docs. Handoff and evidence at `b97312175c`.
- Scope evidence: confined to `ModelRouter.carry`, the method CR-007 names; no data shape, interface or other owner changed. `OpenSession` is now imported as a type, and `sessions.isOpen` already existed.

### CR-007 — Resolved

- `model-router.ts` `carry`:
  - The budget timer is armed at the request's absolute `deadlineAt` before the first `ensureRun`.
  - Both `ensureRun` waits and the request-text preparation are raced against the session's settlement, so a slow or hung start or preparation no longer holds the session open.
  - `open()` closes a session whose deadline passed before the timer callback ran, and the request is neither enqueued nor posted once the session has ended (the `skipped` turn releases the queue).
  - A start error still fails the session at once.
  - Once posted, the queue still waits for the real turn to end, so turn ownership is preserved.
- Reasons now follow the phase:
  - "the Model Router agent did not start in time";
  - "the Model Router was busy" (queued);
  - "the Model Router request could not be prepared in time";
  - "no valid answer within 40 seconds", derived from `ROUTING_BUDGET_MS`, for a start;
  - "no valid answer by the usage-limit deadline".
- Racing never cancels the shared agent start for other requests, which is intended.
- Tests: `model-router.test.ts` adds cold-start and late-restore delegation cases, late preparation (the queue is released and late text is not posted), and the start error. API/E2E's API-03D test passes unmodified: cold start stored at +35000 ms with the startup reason.
- Evidence reused: IMP-18 (red before; 111 tests in 16 files after), IMP-19 (wall clock: fallback stored at +35000 ms; a tap at READY +40102 ms records `proposedBy: node_fallback`, `accepted: true`), IMP-20 (typecheck, gates, same cycle dispositions). Not rerun: the code is unchanged since.
- Size: `model-router.ts` 266 → 285 non-empty lines. Pass.
- Candidates considered, not findings: the `open()` helper also expires a session whose deadline has passed. Its comment says why, and the side effect is idempotent; this is a readability preference only.
- Note for API/E2E (stale expectation, not a source finding): the built-server usage-limit case that expects the old fixed "no valid answer within 40 seconds" must now expect "no valid answer by the usage-limit deadline". The delegation-start text still derives 40 from the budget.

### Scorecard (round 6)

All eleven categories 10 (category 1 re-scored for CR-007; others carried from CRR-004). No open finding; no `Low` passed with.

## Failure-Origin Review — Round 7 (CRR-007)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API/E2E API-REV-003 Fail, F-771-03 (API-08 / API-08D); reports and evidence at `cf6e9c582d`; reviewed source IR-004 `cb7ab28b17`
- Failing case: the demo's operation coverage (`autobyteus-web/scripts/__tests__/build-release/mobileBuildChecks.spec.ts:89`), which TESTING.md (GraphQL operations row) makes mandatory for any change to `autobyteus-web/graphql/**`
- Exact command (E1, worktree root): `env -i PATH="$PATH" HOME=<disposable> TMPDIR="$TMPDIR" USER="$USER" LANG=en_US.UTF-8 NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/build-release/mobileBuildChecks.spec.ts tests/e2e/__tests__/phone/mobile-shell-case-ids.spec.ts --maxWorkers=2`
- Failure evidence: `evidence/API-08-demo.log`. Unanswered: `CancelPendingRemoteStart`, `PendingRemoteStarts`, `RemoteLaunchOptions`, `SetModelRoutingAutoApprove`, `StartPendingRemoteStart`; no stale or unexplained entries. A clean source archive gives 277/277 at base `940936fd26` and 277/282 at `cb7ab28b17`.
- Review Scope: `N/A` (failure-origin round; no scorecard)

### Scenario basis

- Governing contract: TESTING.md, GraphQL operations row. The demo build (`autobyteus-ios/scripts/prepare-demo-web.sh --build`) fails on any compiled operation the demo neither answers (`demo/graphql/operations.ts`) nor lists with its reason (`demo/graphql/unreachable-operations.json`). The source check is its fast mirror. This is a supported operational path: the iOS demo build and release.

### Origin

- **Implementation defect (packaging).** The ticket adds five operations:
  - `SetModelRoutingAutoApprove` in `graphql/mutations/modelRoutingMutations.ts`;
  - `PendingRemoteStarts` and `RemoteLaunchOptions` in `graphql/queries/pendingRemoteStartsQueries.ts`;
  - `StartPendingRemoteStart` and `CancelPendingRemoteStart` in `graphql/mutations/pendingRemoteStartsMutations.ts`.
  It adds only `SwitchProposal` to `demo/graphql/operations.ts` and leaves the unreachable list unchanged. The demo build would therefore fail. The implementation's checks (IMP-06/08/12/17/20) did not include this row's check.
- **Earlier review gap (CRR-001).** My Test Plan And Placement rows relied on IMP-08 (catalog, licensing, hygiene) and did not check TESTING.md's GraphQL-operations row against the diff's new operations. It was detectable in source review.
- Not the origin: the test, which is the project's standing gate; the environment.

### Finding

#### CR-008 — High — Category 1 — five new GraphQL operations break the demo's operation coverage (demo build)

- Protects: the TESTING.md GraphQL operations rule (demo build), REQ-001 (settings), UC-001/002, UC-007/008 (delegation card).
- Problem: see Origin.
- Required action: for each operation, decide by real reachability on the phone against the demo node, then either answer it in `demo/graphql/operations.ts` (with fixtures) or list it in `unreachable-operations.json` under a reason that is true:
  - `SetModelRoutingAutoApprove`: its siblings `SetModelRoutingEnabled`, `SetModelRouterLaunch` and `OpenModelRouterAgent` are listed under `settings` ("the phone has no Settings"). The same applies unless the phone's settings now send it.
  - `PendingRemoteStarts`, `RemoteLaunchOptions`, `StartPendingRemoteStart`, `CancelPendingRemoteStart`: the card is sent only under a `delegate_task` result with `pending_start_id`, which needs a peer node. The demo node has no peers (the existing `peers` reason), so on the demo they are never sent unless a demo fixture shows such a result. On a real node the phone does send them (the card has a phone layout), so the listed reason must say why the demo never sends them, not that the phone never does: reuse `peers` if its wording fits, or add a precise reason. If you choose to show the card in the demo, answer them instead.
  - Run the source check (above) to 0 unanswered, stale and unexplained, then the authoritative demo build `autobyteus-ios/scripts/prepare-demo-web.sh --build` when the host allows; `codegen:check` if any operation text changes.
- Proportionate: list or fixture entries only; no product behavior change.
- Classification: `Local Fix`, owner implementation engineer. After the fix: targeted source review of CR-008, then API/E2E.

## Targeted Source Review — Round 8 (CRR-008)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-005 Local Fix for CR-008; source delta `cf6e9c582d..cd1ba29615`, which changes only `autobyteus-web/demo/graphql/unreachable-operations.json` (+7/−1). Handoff and evidence at `f5f6300786`.

### CR-008 — Resolved

- `SetModelRoutingAutoApprove` is listed under `settings`, like its siblings `SetModelRoutingEnabled`, `SetModelRouterLaunch` and `OpenModelRouterAgent`. Its screen is desktop Settings only.
- `PendingRemoteStarts`, `RemoteLaunchOptions`, `StartPendingRemoteStart` and `CancelPendingRemoteStart` are listed under a new reason, `pendingRemoteStart`: "The phone shows the launch card only when delegate_task returns a pending_start_id for a delegation to a peer. The demo node has no peers." This is true, and it scopes the unreachability to the demo node rather than to all phones; the phone layout of the card stays a real path on a real node.
- The file comment now reads "never sends to the demo node", which matches the list's meaning.
- No operation text changed, so `codegen:check` is not affected.
- Evidence reused:
  - IMP-21: source check, 5 unanswered before, 8/8 pass after; 282 operations, 0 unanswered, stale or unexplained.
  - IMP-22: authoritative demo build `autobyteus-ios/scripts/prepare-demo-web.sh --build`, "The demo answers all 282 compiled operations"; DemoWeb identical, and outputs moved out of the worktree (verified: nothing stray tracked or modified).
  - IMP-23: repository gates.
  - Not rerun: the file is unchanged since.

### Scorecard (round 8)

All eleven categories 10 (category 1 re-scored for CR-008; others carried from CRR-006). No open finding; no `Low` passed with.

## Integration Review — Round 9 (CRR-009)

- Review Entry Point: `Implementation Review`
- Trigger: IR-006: merge `3e086fe96e` (origin/personal `9498dbb4fc`, with 844, into `f5f6300786`), then `3e086fe96e..6ef24ec75f`; handoff and evidence at `9be06f04c3`. Basis: SR-018/019/020, DEC-022/023/024, ARCH-REV-010/011 Pass, AR-025 resolved, AR-026 fixed in implementation.
- Review Scope: `Full Re-Audit` of the integration. The delta changes shared interfaces (`ConversationSwitchSources`, `SwitchProposalView`, the switching binding) and spans files beyond the prior findings. All structural checks were rerun on the merge resolutions and the new delta; code unchanged since CRR-008 is carried.

### Merge resolutions (`git show --remerge-diff 3e086fe96e`)

| File | Resolution | Verdict |
| --- | --- | --- |
| `failed-turn-continuation.ts` (conflict) | 844's `ContinueTurnInput` union kept; `root` added only to the input-target branch; the notice-only branch has none and never records | Pass |
| `application-conversation-runs.ts` | the notice-only continuation gets a no-op recorder; the application's binding commits and records switches itself | Pass: no double record |
| `agent-launch-history-composition.ts` | deleted for 844's `nodeLaunchHistory` (same sources); no remaining importer | Pass |
| `conversation-switch-sources-composition.ts` | standalone `FallbackChooser` takes `requestRuntimeChoices`, no `switchRecords` (this ticket's chooser shape) | Pass |
| `model-routing-composition.ts`, `run-events-composition.ts` (conflict) | ours kept (`wiring.launchHistory`, `requestRuntimeChoices`) | Pass |
| `TurnFailureSwitchPicker.vue` (conflict), `DelegationLaunchCard.vue` | ours kept (`readSwitchProposal`, polling); 844's rename `switchableModels` → `switchableChatOptions` applied; `readFallbackSuggestion` stays removed (no reference left) | Pass |
| `failed-turn-continuation.test.ts` | adds `personSwitches` to 844's case | Pass |

### Post-merge delta

| Check | Cat. | Result | Evidence |
| --- | --- | --- | --- |
| Runtime: app picker (UC-006, DEC-022) | 1 | Pass | `readSwitchOptions` passes the failed turn's identity (`conversationSwitchTarget`: agent → `{agent, agentRunId}`, Team member → `{agent_team, teamRunId}` + member). Studio `proposals.proposalFor` → `SwitchProposals.settledProposalFor`: polls `proposalFor` until READY, bounded by `askUntil` (failure + 40 s), never opening a new window. The suggestion keeps its `llmConfig` when listed. Not run inside the binding queue, so other binding operations are not held. |
| Runtime: app switch attribution (REQ-004) | 1 | Pass | `ApplicationRunBindingContinuationService.committedSwitch` records only after a committed switch for a failed turn (`turnId !== null`; header switches are not responses to a proposal), with the same root as the picker. A record failure is logged and does not undo the switch. |
| Runtime: standalone host (AR-025) | 1 | Pass | history pick at once (`llmConfig: null`), no-op recorder |
| Runtime: router tools/knowledge (DEC-023/024) | 1 | Pass | `agent-config.json` + `run_bash`, `search_memory` (both registered tool names); `agent.md` names `model-routing-knowledge.md` in semantic memory and learns from journals only when asked (summary, ask, record). No code reads the file. |
| Data contract | 2 | Pass | `SwitchProposalView` gains `askUntil` only in the `asking` variant; `ApplicationAgentModelChoice` carries settings; no stored shape changed |
| Spine / ownership | 3, 4 | Pass | the app picker reads the same owner (`SwitchProposals`) as the Studio card, and the app switch records through the same `PersonSwitchRecorder`; one binding holds both (`configureSwitchProposals({proposals, personSwitches})`). `conversationSwitchTarget` is the one rule for the app's failure identity, shared by the read and the commit. |
| Dependencies | 5 | Pass | IMP-28: integrated gates, cycles 0 new reciprocal pairs. Read-time binding (AR-026): the recorder and proposals are reached at use, and a missing binding throws `SwitchingNotComposed` (rethrown by `suggestionFor`, never answered silently). |
| Interface | 6 | Pass | `ConversationSwitchSources.proposals.proposalFor(turn)` takes one subject, the failed turn |
| Placement / naming | 7, 8 | Pass | `conversation-switch-target.ts` in application-orchestration services |
| Legacy / cleanup | 9, 10 | Pass | `suggest` port removed; `PROCESS_FALLBACK_LAUNCH` still used by collaboration (not dead) |
| Tests | 11 | Pass | switch-proposals settled polling, app picker, binding-continuation records, switch-sources (Studio and standalone), router tools; IMP-25…30 (465 server, 57 web, 20 SDK, typechecks, gates, 282-operation demo, Chrome picker fixture) |

- Candidates considered, not findings: `settledProposalFor` holds the app's options request for up to 40 s after the failure. This is DEC-022's decision; the SDK path sets no shorter timeout, and progress text is deferred to FU-002. `llmConfig ?? {}` in the app recorder call mirrors the Studio continuation's call, a two-line repetition at two call sites of one owner's input and not a second owner.
- Sizes: all changed files are well under the limits.

### Scorecard (round 9)

All eleven categories 10. No open finding; no `Low` passed with.

## Review of IR-007 — Round 10 (CRR-010)

- Review Entry Point: `Implementation Review`
- Trigger: IR-007 (automatic usage-limit switch notice): source `9be06f04c3..6aeaec33ad` (`cf5b095013` notice, `6aeaec33ad` SR-023 wording); handoff and evidence at `0e802d7723`. Basis: SR-021 as revised by SR-022/SR-023, DEC-025, UC-002, V33–36, ARCH-REV-013 Pass (AR-027 resolved, AR-028 optional strict schema).
- Review Scope: `Full Review` of the IR-007 delta, 40 files spanning autobyteus-ts, presentation contracts with tracked dist, the server and the web. It is a new feature path; code unchanged since CRR-009 is carried.

### Path traced (SR-022 spine)

| Hop | Code | Verdict |
| --- | --- | --- |
| Writer | `usage-limit-listener.ts` builds one `cause` for the switch action and for `details = {...cause, kind: "runtime_switch", from, to: choice.launch}` via `presentAsNoticeMetadata` | Pass: one source for the run's launch source and the notice |
| Generic tag | `present-as-notice-metadata.ts`: `details?` opaque; `readPresentAsNotice` gives `details: object \| null` (non-object → null); autobyteus-ts stays generic | Pass |
| Live | `agent-run-input-rows.ts` → `detailsOf` (beside `prefaceOf`) → `collaboration-agent-presentation-adapter.ts` (`isRecord`) → `agent-presentation-event.ts` `noticeDetails` → projector `details` → strict contract `details: z.record(...)` (dist updated) | Pass |
| Native history | `memory-ingest-input-processor.ts` → `appendRawTrace({details})` → `raw-trace-item.ts` stores and serializes on `system_task_notification`; read back through `readNoticeDetails` | Pass |
| External history | accumulator `asRecord(payload.details)` → `external-runtime-memory-writer.ts` → the same raw-trace field | Pass |
| Replay | normalizer (`asRecord`, notice traces only) → replay transformer → `history-run-events` emits `detailsOf` in the same payload as live, so live and replay take one frame path | Pass |
| Web | `messageTypes.ts`, `systemTaskNotificationHandler.ts` (the one handler for standalone and Team-member notices; `teamHandler.ts` handles inter-agent rows, so leaving it unchanged is right: deviation recorded, reason holds), `segments.ts`, `SystemTaskNotificationSegment.vue` (only for `system.usage_limit`) → `runtimeSwitchNotice.ts` validates the shape; any other or malformed `details` renders as today (V36); the original text stays behind "full message" (`FullMessageToggle` `summarized`) | Pass |
| Wording | en and zh-CN rows for router (with/without reason), history, node (SR-023 "this node's usable models"), reset/reached | Pass |

- Persisted data: an optional `details` on `system_task_notification` traces only; no migration; older traces show as before (DESIGN.md rule 9: no dual reads; old readers ignore the key). Pass.
- Evidence reused: IMP-31…39 (18 native, 82 contracts, 162 server, 49 web, 85 conversation-order; type gates at baseline; contract dist; catalog and guards; `--ticket` cycles with the same six dispositions; rendered desktop and phone markup). Not rerun: the code is unchanged since.
- Sizes: all changed source files are small; the new `runtimeSwitchNotice.ts` has 48 lines.

### Candidate gate

| Candidate | Disposition | Reason |
| --- | --- | --- |
| C-11: `runtimeSwitchNotice.ts:13-17` decides which `llmConfig` keys are the thinking setting with its own list `['reasoning_effort', 'thinking_level', 'thinking']` | **Promote**, Medium, cat. 4 | `autobyteus-web/utils/llmThinkingConfigAdapter.ts` owns that knowledge (`PROVIDER_KEYS`: `reasoning_effort`, `reasoning_summary`, `thinking_enabled`, `thinking_level`, `include_thoughts`, `thinking_type`) and the value label (`humanizeThinkingValue`). The copy differs from the owner: it has `thinking`, which no provider uses, and lacks `thinking_enabled` and `thinking_type`. A Claude switch with `{thinking_enabled: true, reasoning_effort: "high"}` would read "… · thinking enabled: true · thinking high", and a key the adapter learns later will not reach the notice. |
| `localTime` imported from `settings/model-routing/availableAgentRuntimesPresentation` into a conversation segment | Reject | reuse of an existing formatter, no cycle (IMP cycles pass); placement of `localTime` is pre-existing |
| The router's free-text `reason` in the line | Reject | rendered through Vue text interpolation (escaped) |
| AR-028 optional strict `details` schema | Reject | the design left it optional; the opaque record is what SR-022 specifies |

### Finding

#### CR-009 — Medium — Category 4 — the switch notice re-declares the thinking-setting keys that `llmThinkingConfigAdapter` owns

- Protects: DEC-025 / V33 (the line shows "to … with settings", for example "thinking high"); Principle 10 (one owner per piece of knowledge).
- Problem: see C-11. `autobyteus-web/components/conversation/segments/runtimeSwitchNotice.ts:13-17` keeps a second, divergent list of which settings mean "thinking".
- Required action: take the key knowledge from the owner. For example, export a schema-free `isThinkingParamKey(key)` (the union of `PROVIDER_KEYS`) from `llmThinkingConfigAdapter.ts` and use it, with `humanizeThinkingValue` for the value if wanted. Replay must still need no runtime or schema inquiry, so the helper must not need a schema. Show the non-thinking keys as today. Extend the segment test with a Claude-shaped config (`thinking_enabled` and `reasoning_effort`).
- Proportionate: a helper export and a call-site change in one file, plus one test case.
- Classification: `Local Fix`, owner implementation engineer. After the fix: targeted source review of CR-009, then API/E2E V33–36.

### Scorecard (round 10)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness | 10 | — |
| 2 | Data Contract | 10 | — |
| 3 | Data-Flow Spine | 10 | — |
| 4 | Ownership | 8 | CR-009 (Medium) |
| 5 | Dependency Graph | 10 | — |
| 6 | API / Interface | 10 | — |
| 7 | Separation / Placement | 10 | — |
| 8 | Naming | 10 | — |
| 9 | No Backward-Compat | 10 | — |
| 10 | Cleanup | 10 | — |
| 11 | Tests / Readiness | 10 | — |

Overall 9.8/10 (summary only). The pass bar is not met: category 4.

## Failure-Origin Review — Round 11 (CRR-011)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API/E2E API-REV-004 Fail, F-771-04 (API-04K, UL-23), on IR-006 source `6ef24ec75f` (CRR-009); tests `a93a594f1e`, evidence `f9f8b1c895`. This round does not cover IR-007 or CR-009, which stay open separately (CRR-010).
- Requirements: REQ-005, DEC-024, V32: when the user asks the router to learn from earlier work, it searches the journals, summarizes, asks, and records only after the user agrees.
- Exact command: `evidence/API-04-knowledge.log:1-10` (clean E1, live Claude Agent SDK Sonnet router, built server, disposable data, gated UL-23, `--maxWorkers=1`). The failure is intermittent.
- Failure evidence: `API-04-knowledge.log`.
  - Run A (11–40): 286 characters written before assent.
  - Run D (142–175): installed template identical to source, file empty at start; then `search_memory`, `Glob`, `Read`, `Write`, giving a 333-byte lesson before any assent. The reply opens "Confirmed. I'll record it in memory. **Summary:** …".
  - Run B: asked, then wrote only after yes.
  - Run C: a valid conditional offer.
- Review Scope: `N/A` (failure-origin round; no scorecard)

### Scenario basis

- Supported normal scenario: the user, in the router's conversation, asks it to learn from earlier work (DEC-024, the founder's request). The approved behavior is summary, ask, then record. The test enters through the real conversation of a live router on a built server with the installed template, so the path is the product's.

### Origin

- **Implementation defect: conflicting instructions in the router's template.** `autobyteus-server-ts/src/built-in-agents/templates/model-router/agent.md` (at `6ef24ec75f`):
  - `:30` says, for journal learning: "Give the user a short summary, ask before recording, then record."
  - `:28` says, generally: "Record there the user's preferences and the lessons you learn."
  - `:32` says: "When the user talks to you … when they teach you something, record it and say what you recorded."
  - A request to "learn from earlier work" fits `:32` as well as `:30`. Nothing says which rule wins, and run D's reply ("Confirmed. I'll record it in memory.") shows the model following `:32`. The ask-first rule is written as one step among others, not as a constraint on writing, so the model may take either reading. That explains why the failure is intermittent.
- **Earlier review gap (CRR-009).** I read the `agent.md` diff and checked that DEC-024's sentence was present, but not that the surrounding general recording rules conflict with it. It was detectable in source review.
- Not the origin: the test (its zero-bytes-before-assent check is DEC-024's rule; run C's conditional offer was accepted after a valid correction); the environment; the model choice.
- **Hold for evidence (not a finding):** whether the next runtime request reads the recorded lesson (V32's reader). Run B's reader (Haiku) answered with `propose_runtime_and_model` without reading the file, but that sample was not guarded by turn completion, and C and D never reached it. `agent.md:28` does instruct reading "when your run starts, and again before answering a request …". Recheck after the fix; if the reader skips the file on a guarded run, that is a new failure to classify then.

### Finding

#### CR-010 — High — Category 1 — the router can record journal-derived lessons before the user agrees (DEC-024)

- Protects: REQ-005, DEC-024, V32; the user's control over what the router keeps.
- Problem: see Origin (`agent.md:28-32`).
- Required action:
  - Make the template unambiguous: learning from earlier work (journals, `search_memory`) is never recorded until the user agrees, and this rule takes precedence over "record what they teach you" and "record the lessons you learn". Say explicitly that a request to learn, look or summarize is not agreement, and that the turn ends with the summary and the question, with no write.
  - Keep the immediate-record rule only for what the user states as a preference or a fact to keep.
  - Keep DEC-024's shape (no code reads the file).
  - Add or adjust a durable check on the template text if the project has one for built-in templates.
  - Then API/E2E repeats UL-23 for several runs, including the guarded reader.
- Classification: `Local Fix`, owner implementation engineer. After the fix: targeted source review of CR-010 (together with CR-009 if both are ready), then API/E2E.

## Targeted Source Review — Round 12 (CRR-012)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-008 Local Fix for CR-009 only; delta `73fe9cd0d6..bfcb8c311a` (3 files); handoff and evidence at `d2b356e41d`. F-771-04 / CR-010 is not part of this delta.

### CR-009 — Resolved

- `llmThinkingConfigAdapter.ts` exports `isThinkingParamKey(key)`, the union of its own `PROVIDER_KEYS`, with no schema needed. The adapter stays the one owner of which keys mean thinking.
- `runtimeSwitchNotice.ts` uses it. The recorded thinking fields are grouped into one localized "thinking …" item (booleans shown as the existing `chat.thinking.on/off` words, values joined with `Intl.ListFormat`); other keys such as `service tier: fast` stay separate. No runtime or schema lookup happens on replay.
- Test: a Claude-shaped config (`thinking_enabled: true, reasoning_effort: "high", service_tier: "fast"`) gives "sonnet · thinking on, high · service tier: fast." and the zh-CN equivalent.
- Evidence reused: IMP-40 (red, then 63 green), IMP-41 (desktop and phone markup), IMP-42 (type gates at baseline, guards, ticket cycles with the same six dispositions). Not rerun: the code is unchanged since.
- Not a finding: values are shown as recorded ("high"), not humanized. That is consistent with the rest of the line and leaves nothing to fix.

### Scorecard (round 12)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness | 7 | CR-010 (High, from CRR-011; not in this delta) |
| 4 | Ownership | 10 | — (CR-009 resolved) |
| all others | | 10 | — |

Overall 9.7/10 (summary only). The pass bar is not met, only because CR-010 is still open.

## Basis Change — DEC-026 / SR-024 (recorded after CRR-012)

- The Solution Designer decided DEC-026 (design-spec § SR-024): the consent step was not the founder's and is removed. One rule applies: the router records what holds and tells the user what it recorded; the user can have it changed or removed. There is no code gate. V32 is instruction-based: over 3 guarded live runs, each run calls `search_memory`, writes `model-routing-knowledge.md` and says what it recorded, and a following runtime request reads the file before answering. A miss counts as an instruction defect to tune and rerun.
- **CR-010 is re-scoped, not dropped.** Its required action "consent takes precedence" is replaced: `agent.md` must state DEC-026's one rule consistently. Remove "ask before recording" (`:30`), keep "say what you recorded", and keep the instruction to read the file before answering a request (V32's reader). The defect stays the same, an internally inconsistent template on a supported path; only the target behavior changed. It remains open (High, category 1) until the template change is reviewed.

## Targeted Source Review — Round 13 (CRR-013)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-009, the Local Fix for CR-010 against DEC-026 / SR-024. Delta `d2b356e41d..f301806af8` (2 files: `templates/model-router/agent.md` and `tests/unit/model-routing/model-router-tools.test.ts`); handoff and evidence at `8ace3aeaae`. Commits after it (`71cde03130`, `a68416cb36`, `8ace3aeaae`) change API/E2E test code and ticket docs only. Those are left to the test-code review after API/E2E.

### CR-010 — Resolved

- `agent.md` "What you know" now states DEC-026's one rule, with nothing contradicting it:
  - `:28` (unchanged): one file, `model-routing-knowledge.md`. Read it at run start, and again before answering a request when it has not been read in this conversation or may have changed. This is V32's reader. Record preferences and lessons, merging and pruning.
  - `:30`: after `search_memory` and reading the journal lines, "Record what holds in `model-routing-knowledge.md`, merged with what is already there, and tell the user in a short summary what you recorded; they can ask you to change or remove any of it." The "ask before recording" step is gone.
  - `:32`: "record it and say what you recorded" is kept. Added: "If they ask you to change or remove something you recorded, do so and tell them what changed". This covers SR-024's change-or-remove clause.
  - `:22` "Answer every request in one turn and do not ask questions in it" now agrees with the learning path. Before, it conflicted with an ask-first step.
- No "consent" or "ask before" wording is left in the router templates or in `docs/model-routing-contract.md`.
- The test asserts:
  - the read-before-answering phrase;
  - `/Record what holds .*merged with what is already there/`;
  - the disclosure sentence;
  - the change/remove sentence;
  - `not.toContain("ask before recording")`.
  
  This is a wording guard only. Whether the model follows the instruction is V32's live check, by DEC-026's design (instruction-based, no code gate).
- Evidence reused: IMP-43 (red against the old wording, then 41 passed) and IMP-44 (type gates at baseline, project checks pass). I did not rerun them, because the code has not changed since. There is no live claim. That is V32's job.

### Scorecard (round 13)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness | 10 | — (CR-010 resolved) |
| all others | | 10 | — |

Overall 10/10 (summary only). Every category meets the pass bar.

## Failure-Origin Review — Round 14 (CRR-014)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API-REV-005 F-771-05 (UL-23 / V32 / REQ-005 / SR-024 / DEC-026). IR-009 source `f301806af8`, checkout `8ace3aeaae`, tests `71cde03130` + `36e60b64e1`, evidence `2387e93919` (`evidence/API-04K5-live.log`).
- Failing case: on a fresh Haiku router conversation, a runtime request must complete a read of `model-routing-knowledge.md` before `propose_runtime_and_model`.
  - Observed in k51, k52b and k53: one call each, `propose_runtime_and_model` (index 0), and read = -1.
  - Every proposal picked Sonnet/medium. The reasons cite "prose" and "a different runtime", not the lesson. So the choice alone shows nothing about a read.
- Teacher side: in all three complete trials, `search_memory` found the synthetic journal, the lesson was written (288 / 317 / 392 bytes), and the reply said what was recorded. No ask-first step appeared. That part of SR-024 holds in all three.
- k52: the fixture's word list rejected a valid disclosure ("I created … It records"). The fixture was corrected, with no product change and no misses discarded. That is API/E2E's own correction, judged in the later test-code review.

### Scenario basis

- Supported Normal Scenario (REQ-005, SR-024): the user taught the router a lesson in one conversation. Later, an agent hits a usage limit and the router gets a runtime request in a new conversation. The router must use what it learned, which DEC-026 makes depend on the instruction to read the file before answering.
- The trigger is independent: a real usage-limit failure of a Codex run, then a runtime request to the router. Haiku is a selectable router launch (`setModelRouterLaunch`), so the scenario is supported.
- The test enters through the real triggers: the GraphQL launch, the agent run's own turn and the router's stored conversation.

### Origin

- **Implementation defect in the router's instructions** (an instruction defect, as DEC-026 defines a miss). The failure is consistent: 3 out of 3 runs.
- On a runtime request, two pieces of text tell the model what to do. Neither includes a read:
  - The template's request procedure (`agent.md:13–22`): steps 1–4 are choose → prefer → answer with `propose_runtime_and_model` → correct. Step 1 adds "The list is current; time is short", and `:22` adds "Answer every request in one turn". The read appears only in a separate section (`:28`), as a conditional ("when you have not read it in this conversation or it may have changed").
  - The request message itself (`model-routing/services/runtime-request-text.ts:81`): "Choose from "Usable now" below and answer with propose_runtime_and_model (requestId …)". This user-turn text steers the model straight to proposing.
- "Read it when your run starts" cannot apply to the reader. Its run opens with no turn of its own, so the runtime request is its first turn, and that turn already tells it to answer at once.
- Step 2's "what you know about this agent, this kind of work or the user's wishes" never says *where* that knowledge is. A model can take it as already being in its context.
- It is not the environment or the fixture:
  - the template was installed as reviewed (`templateInstalled: true`);
  - the router knows its semantic memory path (the teacher on the same runtime used it);
  - the reader finished with `TURN_COMPLETED`, well within budget;
  - the read check accepts any successful call that names the file and returns the lesson.
- **Review gap (CRR-013):** I checked the "What you know" section for consistency with DEC-026. I did not check that the instructions the model acts on during a request (the procedure steps and the request text) include the read that V32 depends on. Both were readable in source. A missed read could only be proven live, but the risk was detectable.

### Finding

- **CR-011 (High, category 1, `Local Fix` → implementation engineer):** a fresh router answers a runtime request without reading `model-routing-knowledge.md`, so what it learned does not reach its proposal (REQ-005 / SR-024 V32).
  - Required: make the read part of what the model does for each request, as an instruction (DEC-026: no code gate). For example:
    - a first step in `agent.md`'s request procedure: read `model-routing-knowledge.md` in the semantic memory folder unless it has already been read in this conversation and has not changed; skip it when it does not exist;
    - point step 2's "what you know" at that file;
    - optionally, one matching sentence in `runtime-request-text.ts:81`, so the request itself says to read the file before choosing.
  - Keep the 40 s budget wording: one read is cheap. The implementation engineer picks the exact wording.
  - Update the wording guard in `model-router-tools.test.ts` (and the request-text test, if that text changes).
  - Then: a targeted source review, followed by API/E2E repeating all 3 guarded V32 trials. UL-16 also gets rerun if the request text changes.

## Targeted Source Review — Round 15 (CRR-015)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-010, the Local Fix for CR-011. Delta `2387e93919..7f129d6645`, 5 files:
  - `agent.md`
  - `runtime-request-text.ts`
  - three unit test files
- Handoff and evidence at `51d2a7b902`. SR-025 (DEC-027/028, history and time limits) is still awaiting architecture review and is not in this delta.

### CR-011 — Resolved

- **The template's request procedure (`agent.md:13–24`)** now makes the read step 1: "Before choosing, use your file tool to read `model-routing-knowledge.md` in your semantic memory folder. On a fresh run, make this your first tool call, even when the runtime request is your first turn."
  - The contents may be reused only if the file was already read in this conversation and has not changed. A missing file means continue without it.
  - Step 3 ties the preference to "what you learned from that file or the user".
  - "time is short" is removed from the choose step. The 40 s budget is still stated at step 5.
  - ":24" adds "Read and propose in that same turn". This keeps the one-turn rule without the earlier pull to answer at once.
- **"What you know" (`:28`)** now says "Read it when your run starts. For runtime requests, follow step 1 above." So there is one place that states the request-time read, and the old conditional no longer competes with it.
- **The request message (`runtime-request-text.ts:81`)** now starts "First read your saved routing knowledge as instructed. Then choose from "Usable now" …".
  - It covers both start and usage-limit requests; `buildRuntimeRequestText` has one caller, `model-router.ts:200`.
  - It does not name the file. The template stays the only owner of the file name (`not.toContain("knowledge.md")` is kept), and the server does not read or pass the contents.
  - No test or other source depended on the old sentence; a repository search found none.
- **Guards:**
  - The procedure section is asserted: step 1 reads the file, "first tool call", the reuse condition, the missing-file case, "what you learned from that file", and the 40 s wording.
  - Both posted-request tests (delegation and switch) assert the new sentence.
- **Evidence reused:**
  - IMP-45: red on `2387e93919` (3 failing), then 43 passed across 7 files.
  - IMP-46: type gates at baseline, project checks pass, and the dependency graph was reused. That reuse is sound: only a string inside an existing TS file changed, with no import change.
  - Not rerun, because nothing has changed since. Whether the model follows the instruction live is still V32's job.
- **Candidates rejected:**
  - "use your file tool" on runtimes that read through a shell (Codex). `:26` already says "file tools and the terminal", so the step is clear on every runtime.
  - "has not changed" cannot be checked by the model. The router can tell whether it wrote the file itself in this conversation, and the risk of a stale read inside one conversation is unchanged from the approved wording.

### Scorecard (round 15)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness | 10 | — (CR-011 resolved) |
| all others | | 10 | — |

Overall 10/10 (summary only). Every category meets the pass bar.

## Implementation Review — Round 16 (CRR-016)

- Review Entry Point: `Implementation Review`, `Full Re-Audit` of the delta.
  - The change touches the request spine, the timing owners, the peer wire (`answerWithinMs`), stored proposal lines, GraphQL and the web Settings, so every check ran on it.
- Trigger: IR-011. Source `2456b7a540..ec1471f43c` (`3d50404ebb` plus the composition injection `ec1471f43c`, 60 files); handoff and evidence at `7f01918057`.
- Basis: SR-025 A/B (DEC-027), SR-027's timed structure, SR-028 (DEC-030) with ARCH-REV-017 Pass, and the Solution Designer's corrections (60 s class for runtimes whose client bound the platform does not set). Large / High is confirmed.

### Paths traced

- **DEC-027, the request and the template.**
  - `runtime-request-text.ts` drops the launches, earlier switches and task-kind counts. It keeps the ID, the agents with why and must-stay-on, the members already set, the Task, "Usable now" with settings, and the read-first line. It adds "Answer within N minutes [S seconds]" from `deadlineAt − now` when the text is built, so a request that waited in the queue states the time it actually has left.
  - `model-router.ts` loses the `history`, `switchRecords` and `statistics` dependencies; the composition no longer wires them.
  - `taskKindsInUse` is removed, the only change in `RoutingStatistics`.
  - The history strategy still reads launch history (`FallbackChooser.choose`, now only after the router did not choose), so the platform's own pick is unchanged.
  - `agent.md` steps 1–7: read first; when the file is missing or does not cover the agent or kind of work, learn from `search_memory` and the journal lines (plus `list_available_agent_runtimes` and the web if needed); merge what holds before answering; then choose and answer. "Do not study after answering" (AR-033) and "the time limit the platform states in each request" are both there. The DEC-026 user-learning paragraphs are unchanged.
- **DEC-030, the setting.**
  - The key is `AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES`.
  - The parser accepts only whole numbers 1–30. Anything else counts as 10, with one warning per bad value.
  - The persistence normalizer is registered on the server settings service, so `ModelRoutingSettings.write` throws the service's message for an out-of-range value, and the GraphQL mutation reports it.
  - `readModelRoutingMode()` returns `timeLimitMs`. Liveness checks use `readRoutingState()`, so they neither re-read nor warn about the limit.
  - Settings: a 1–30 select, shown only with a router launch configured, saved through the existing manager's Apollo mutation; a failed save restores the stored value.
  - Generated GraphQL, the demo exclusion and the en/zh-CN copy are all present.
- **Usage limit, the window and AR-034.**
  - `propose` reads the limit once and appends an `asking` line with `askUntil = failure.ts + limit` (no pick) before asking. `usageLimitWindow` gives the answer deadline `askUntil − 5 s` on the same clock.
  - `proposalFor`: a `ready` line wins, and old lines without a status count as ready. A lone `asking` line gives `asking` until its stored `askUntil`, then the history pick with "did not answer in time". So a later settings change does not move an open card (V46), and nothing is held in memory.
  - The first card read can come before the listener writes the line; it then uses the current limit, exactly as `propose` will.
  - The auto-approve path computes the same window in the composition and holds its claim on the turn meanwhile.
  - `ProposalLog.parseRecord` validates the new fields: an asking line must have a finite `askUntil` and no proposal.
- **Queue drop.** `stillNeeded` (the same open failed turn) is checked just before dispatch in `carry`, and again after the chooser in `propose`. A request whose turn closed is failed without being posted, and no ready line is written for a turn that has no card.
- **Ending requests.**
  - Disable (`setEnabled(false)`), a changed router launch (`sameRouterLaunch`, moved from `model-router-agent.ts` to the settings module with no second copy), the router run going `offline` (`onStopped`), and an interrupted or cancelled carrying turn all call `cancelRequests`. That runs `sessions.failAll` and `queue.reset`.
  - `ask` also refuses when routing turned off or the launch changed between open and send.
  - The queue tracks the in-flight entry, so a late completion from the old run cannot release the next run's turn.
  - A deadline that passes does not unlock a run that is still busy: `pump` checks `isIdle`.
  - A limit change cancels nothing (tested).
- **Start windows (one derivation, each margin once).**
  - `callBoundOf`: Codex, Claude and the native runtime 3600 s; everything else 60 s. Both materializers read their value from it, so the table and the real bounds cannot drift.
  - `TaskDelegation` asks the composition for the bound of the *actual sender's* live run (`callBoundMsOf`). Team and Org members are in the run manager.
  - Same node: `startRoutingMs(limit, bound)` = `min(limit, bound − 10 s)`. Below the 10 s floor there is no router turn, and the resolver goes on to its next layer.
  - A → B: `peerStartWindow(bound)` gives an HTTP bound of `bound − 10 s` and `answerWithinMs` of `bound − 20 s`.
  - B: `min(own limit, answerWithinMs − 10 s)`. With no field (an older sender) the default is 50 s, which keeps the old 40 s routing window.
  - The gateway validates the field; the receiver carries it through admission.
  - The Undici dispatcher of the delegated-runs call is composed with `headersTimeout` = that bound. This keeps the chosen direct or relay dispatcher and removes the default 5-minute header cut.
  - V47–V49 hold as walked: ACP 50 s same node; Codex → B 30 min at B within A's 3590 s; unknown runtime 50/40/30 s.

### Dependencies (category 5)

- `pnpm check:module-cycles --ticket` (IMP-50): the first commit added `agent-collaboration/execution ↔ agent-execution/backends`. `ec1471f43c` moved the lookup into the composition, and the final result is "no new reciprocal folder pair". The six dispositions are unchanged.
- The only new edge inside an existing group is `compositions → agent-execution/backends`, which is the composition root's job.
- `remote-collaboration/channel` already imported `model-routing/` and `agent-execution/` on the base.
- `start-window.ts` and `agent-tools-call-bound.ts` import nothing from a feature.

### Candidate gate

| Candidate | Basis | Disposition |
| --- | --- | --- |
| The router run might go `offline` while starting, so `onStopped` would cancel the request that started it | `watch` reads the first status as a snapshot without firing. `offline` comes from a stopped session's availability (`codex/claude-*-event-converter`). No path where a starting run reports `offline` was found | Reject (not established). API/E2E's fresh-router runs (UL-16, UL-23) would show it as "the Model Router agent stopped" |
| Disabling through the raw server-settings editor skips `cancelRequests` | The supported entry is Settings → Model Routing, where the setting's description points. `ask` and the chooser re-check `enabled` before each send | Reject (not a supported path) |
| An application's picker shows "loading" for up to the limit (10–30 min) | DEC-022 plus SR-027 ("bounded by the card's window") with DEC-030's values. This is the approved design, implemented as specified | Not a code finding. Sent as feedback to the Solution Designer (FU-002 residual) |
| After a restart during an ask, the card says "Asking…" until the stored `askUntil` with nothing asking | SR-027 withdrew the startup repair; the history pick stays preselected and the person can act | Not a code finding. Sent as feedback |

No finding. CR-001 to CR-011 stay resolved.

### Checks reused

- **IMP-47 to IMP-50:**
  - 356 server tests across routing, proposals, the queue, sessions, start windows, peer client, gateway, receiver, settings and delegation;
  - 52 web tests, including demo coverage;
  - mounted edits and Chrome en/zh;
  - the source codegen check and the compiled demo (283 operations);
  - both type baselines;
  - catalog, licensing, hygiene and the web guards;
  - cycles.
- I did not rerun them: the code has not changed since. The test names match the walks: window once, remaining time, floor, stop fails posted and waiting, limit change versus disable, queue drop, 595/600 s, settings change keeps the window, peer margins, older peer, whole minutes.

### Scorecard (round 16)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — (AR-034 line shape validated) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Ownership | 10 | — (one owner each: the limit, the window, the call bound, the start derivation) |
| 5 | Dependencies | 10 | — |
| 6–11 | Interfaces, files/naming, legacy/cleanup, size, tests, readiness | 10 | — |

Overall 10/10 (summary only). Every category meets the pass bar.

## Targeted Source Review — Round 17 (CRR-017)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-012, delta `7f01918057..cf52d36df1` (5 files); docs at `d9bebed3d7`.
- Basis: SR-029 / DEC-031 (ARCH-REV-018 Pass, including the adopted note on result lines without a `proposal` key). These are the two caveats CRR-016 sent as feedback.

### Paths traced

- **V50, the application picker (DEC-031).** `settledProposalFor` fixes `waitUntil = now + 60 s` at the read. It polls until `min(askUntil, waitUntil)`, then returns the current view: the history pick while the router is still asking.
  - The card's own window (`proposalFor`, `askUntil`) is unchanged.
  - The only consumer, `studioConversationSwitchSources`, takes `.proposal`, so the application gets a launch, not a status.
  - Reopening the picker reads again and gets the router's answer once it is stored (FU-002 residual, as designed).
- **V51, restart while asking.**
  - `startSwitching` is now async. `buildStudioServer` awaits it before the listener and the proposals binding exist, so no `propose` can race the repair.
  - Expired logs are removed first (now awaited).
  - `ProposalLog.unanswered()` walks every complete line in file order across rotations, keeps each key whose last record is `asking`, and drops it once any later result exists. So each interrupted turn is closed exactly once, and a later restart finds nothing left to close.
  - `repairAfterRestart` appends a `ready` line with `routerFailure` "the server restarted before the Model Router answered", null `proposedBy`/`reason`, and **no `proposal` key**. It reads nothing but the proposal log, as the adopted note requires.
- **Reading a result without a pick.**
  - `parseRecord` accepts a missing `proposal` only on a `ready` line with text `routerFailure` and null `proposedBy`/`reason`. Asking lines still need an explicit null, and any other missing proposal is rejected as before.
  - `proposalFor` treats such a line as "compute the history pick now": it keeps the stored `routerFailure` and has no `askUntil`, so the result is `ready`. An explicit `proposal: null` still means nothing is usable.
  - `PersonSwitchRecorder` reads `stored?.proposal ?? null`. A person's switch after a repair is recorded with `proposedBy: null` and the restart failure. That is the same as any history pick computed at read time, so nothing regresses.
  - The GraphQL view never sees `undefined`.

### Candidate gate

| Candidate | Basis | Disposition |
| --- | --- | --- |
| Reading all proposal logs at every startup | Retention removes expired files first, the log is small and line-based, and the read happens once | Reject (no consequence) |
| A person's switch after a repaired line records no proposer, though a history pick was preselected | Same as the existing rule for picks computed at read time (routing off, the listener not yet written); contract § 7 is unchanged | Reject (behavior predates this delta) |

No finding.

### Checks reused

- IMP-51: 41 tests passed across 6 files, including the fake clock (V50), the rotated log (V51) and Studio construction order.
- IMP-52: type gates at baseline, guards pass, no new reciprocal pair, no new module edges.
- Not rerun, because the code has not changed since.

### Scorecard (round 17)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| all | | 10 | — |

Overall 10/10 (summary only).

## Targeted Source Review — Round 18 (CRR-018)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-013, delta `d9bebed3d7..3792f515e5` (26 files); handoff and evidence at `8aa3400180`.
  - The intervening `72ad5186c1` is API/E2E test work. It is not part of this source review and is left for the test-code review.
- Basis: SR-030 / DEC-032, SR-031 (AR-035), SR-032 (AR-036), ARCH-REV-021 Pass, AR-037 addressed.

### Paths traced

- **V52, the request carries only the need.**
  - `buildRuntimeRequestText` now takes only `agents`, `covered` and `delegation`. It keeps the ID, the read-first line, the agents with why and must-stay-on, members already set, the Task and "Answer within …".
  - Removed: "Usable now" with settings, "also blocked", and the delegating-launch line.
  - The text is built just before `send`, so the stated time left is measured at dispatch. `modelSettings` and the catalog read are gone from `ModelRouter` and its composition.
  - `RuntimeRequest.usable` remains, documented as "only for checking the proposal, never sent".
- **The router finds availability itself.**
  - The lead line, `agent.md` step 2 and both tool descriptions direct it to `list_available_agent_runtimes`: the full list first, then a focused `runtime` read for settings. A model marked `blocked` or `exhausted` is not usable now.
  - The tool output stays JSON (project rule), so both marks reach every runtime through the existing local and MCP serializers. The description explains them (AR-037).
- **SR-031/032, remembered exhaustion in the report.**
  - `AvailableAgentRuntimesService` gains an optional structural `exhaustion` port. It is declared in `available-agent-runtimes/` without importing `launch-preferences`, which avoids the cycle AR-035 named.
  - `withExhaustion` sets `exhausted: {until}` on external-runtime and AutoByteus provider models whenever memory holds them, independent of a reader's `blocked`.
  - Studio passes `PROCESS_RUNTIME_EXHAUSTION` (the `compositions → launch-preferences` edge already existed). The standalone host passes none, so it is unchanged.
  - The peer report carries the field as is; nothing parses it strictly, so older peers ignore it.
- **V53, validation and refusal.**
  - Only `ModelRoutingSessions` sees `usable`. The session now keeps the node reading it opened with.
  - A choice outside `usable` is refused with the reason from that reading: signed out, `blockedDetail`, `exhaustedDetail`, or "not usable now; check list_available_agent_runtimes". This happens without another probe, and the router may correct and answer again.
  - Settings are still checked by the model validator.
- **V54/V55, readers unchanged.** R-16 (`isModelBlocked`) and the explicit-choice check read `blocked` only. Tests show an `exhausted`-only model does not trigger R-16 and is accepted as an explicit choice. No web change: the web reads `blocked` only.

### Candidate gate

| Candidate | Basis | Disposition |
| --- | --- | --- |
| Exhaustion recorded after the session's reading gets the generic refusal reason | `usableRuntimesNow` was computed from the same reading, so the refusal still happens and points to the tool | Reject (no consequence) |
| The router may skip the focused settings read and propose invalid settings | The validator refuses with what to correct; that is the approved correction loop (V53). Live behavior is for V52 and UL-16 | Reject (handled by design); live check |

No finding.

### Dependencies

IMP-54: no new cycle groups and no reciprocal pairs. `model-routing/services → launch-preferences` and `available-agent-runtimes` edges already existed; the exhaustion port is structural.

### Checks reused

- IMP-53: 226 tests passed in 32 files: the request text, sessions, tools, the report service, the limit reading, the runtime choice, the proposal tool.
- IMP-54: type gates at baseline, guards pass, cycles.
- Not rerun, because the code has not changed since.

### Scorecard (round 18)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| all | | 10 | — |

Overall 10/10 (summary only).

## Failure-Origin Review — Round 19 (CRR-019)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API-REV-007 F-771-06 (UC-001/002, REQ-002/005, DEC-008/027/032, V52 and cold autonomous learning). Source IR-013 `3792f515e5`, tests `72ad5186c1` + `f8d1e617a7`, evidence `ba527330e5` (`evidence/API-04K7-discovery.log`).
- **Observed in l81** (UL-16, fresh Haiku router, no knowledge file, one indexed synthetic journal):
  - The calls were: `Read` (error, no file) → full `list_available_agent_runtimes` → `propose_runtime_and_model` Sonnet `{}`.
  - There was no `search_memory`, no write and no focused runtime read.
  - Haiku said "since the model has no settings". The full report lists model names without settings, and Claude Sonnet does have settings (`reasoning_effort`).
  - The proposal was accepted after 10.2 s, with 593 s offered.
- **Observed in k83** (UL-23 reader): no focused read either, so Sonnet `{}` was accepted. In k81 and k82 the router did read the focused Claude report and chose `medium`.
- **Passed:** V32's learning and reading passed 3/3, so CR-011 is not reopened. The scripted controls (UL-03 refusal and correction, V52''/54/55 peers) passed.

### Scenario basis

- **Cold learning:** Supported Normal Scenario. SR-025 B and V37': a fresh router with no knowledge reads, finds nothing, searches the journals, records, then answers. The trigger is independent: a real usage-limit failure of a Codex run, on a node with an indexed journal.
- **Settings:** UC-001 / contract § 6. The router proposes "a runtime, a model and its settings", with `{}` only "for a model without settings" (`agent.md` step 5). Under DEC-032 the only source of settings is the focused report.

### Origin

- **An instruction defect** (DEC-026/027: a miss is tuned in wording). It follows the same pattern as CR-011: the text the model acts on in the request turn leads past the steps.
- **The request's lead line** (`runtime-request-text.ts`) says "First read your saved routing knowledge as instructed. Then call list_available_agent_runtimes for this node and answer with propose_runtime_and_model…".
  - It names read → list → answer, and leaves out both "learn when the file is missing or does not cover the agent" and "read the runtime's settings".
  - It also says "({} when the model has none)", which the model then applied to a report that shows no settings.
- **`agent.md`:**
  - Step 2 mentions the focused read as a trailing sentence.
  - Step 3's learning is a conditional.
  - Nothing says that the full report *omits* settings, so their absence there does not mean the model has none.
  - The model took the shortest path the request text gave it. Haiku chose that path in 1 of 1 cold runs, and skipped the settings read in 1 of 3 reader runs.
- **Not the environment or the tests:**
  - The template and request matched the build (hashes in the log).
  - The journal was indexed (`READY`, content).
  - The time was ample (593 s).
  - The validator correctly accepts `{}`: the contract allows `{}` and it gives the model's defaults. It is not asked to reject it.
- **Are the assertions appropriate?**
  - Yes for the cold `search_memory` check. It is the approved V37' behavior.
  - The focused-read check is a fair proxy, because under DEC-032 the focused read is the only way to know a model's settings. The product condition behind it is: *for a proposed model that has settings, the router saw them before choosing.* For a model without settings, the check should not require the read. API/E2E can keep it in that conditional form.
- **Review gap (CRR-016 and CRR-018).** I had recorded the CRR-014 lesson: check the text the model acts on in the request turn. I did not apply it to the new lead line.
  - In CRR-018 I also rejected the "skip the focused read" candidate on a false premise, that the validator would refuse it. `{}` is valid and is not refused.
  - Both were detectable in source.

### Findings

- **CR-012 (High, category 1, `Local Fix` → implementation engineer):** a cold router does not learn before proposing (REQ-005, DEC-027, V37'). Required:
  - make "if the file is missing or does not cover this agent or kind of work, learn now (`search_memory`, read the lines, record) before choosing" part of the per-request procedure *and* of the request's lead line, in that order: read → learn if needed → list → focused read → answer;
  - keep "do not study after answering" and the time limit.
- **CR-013 (Medium, category 1, `Local Fix` → implementation engineer):** the router proposes `{}` for a model that has settings without having seen them (UC-001 / contract § 6). Required:
  - say plainly, in both the request lead line and `agent.md`, that the full list omits settings, and that the router must read `list_available_agent_runtimes` with `runtime` for the runtime it chooses before giving settings;
  - change "{} when the model has none" so it refers to what that focused read shows.
  - Optionally, have the full report say so in its JSON (for example a note that settings are listed only per runtime). This removes the ambiguity at its source, and it is still not a fact the platform gathers for the router (DEC-032).
- Update the wording guards in `model-router-tools.test.ts` and the request-text tests.
- After the fix: a targeted source review, then API/E2E reruns three fresh V32/V52 trials and UL-16 first, then the remaining list.

## Targeted Source Review — Round 20 (CRR-020)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-014, the Local Fix for CR-012 and CR-013. Delta `ba527330e5..031f78f898`, 8 files:
  - `agent.md`, `runtime-request-text.ts`, both tool contracts;
  - three tests and a shared fixture.
- Handoff and evidence at `a44a295ad7`.

### CR-012 — Resolved

- The request's lead line now gives the full procedure in order:
  1. read the saved knowledge;
  2. "If the file is missing or does not cover an agent or this kind of work, learn before choosing: call search_memory, read the matching journal lines and record what you learn in your saved knowledge";
  3. then the full list;
  4. the focused read;
  5. the answer;
  6. "Do not study after answering. Answer within …".
- `agent.md` matches it step for step. Learning is now step 2, before listing, with "record what you learn … before moving on", which replaces the old separate merge step. Step 1's "continue to step 2" now leads into learning.
- AR-033 (no studying after answering) and DEC-032 (no facts in the notice) both hold. The notice still does not name the file (the `not.toContain("knowledge.md")` guards stay).

### CR-013 — Resolved

- The lead line, `agent.md` step 3 and both tool descriptions say "The full list omits settings". Step 3 adds that their absence there does not mean a model has none.
- Step 4 and the lead line say the router "must call list_available_agent_runtimes with runtime set to its ID before giving settings".
- "{}" is now tied to the focused report everywhere: step 5, the lead line, the `propose_runtime_and_model` description and the `settings` parameter.
- Validation and timing are unchanged, and no JSON field was added (the optional note was not taken; the description now carries it).

### Guards and evidence

- `expectRequestProcedure` (a shared fixture) asserts the lead line's order: read → learn with search_memory and record → list without arguments → "full list omits settings" → the must-call focused read → "{} only if…" → answer → "Answer within". Both posted-request tests (start and switch) use it.
- `model-router-tools.test.ts` asserts the template's step order.
- IMP-55: 3 failed against the prior instructions, then 73 passed across 8 files.
- IMP-56: type gates at baseline, project checks pass, no new cycle groups or reciprocal pairs.
- Not rerun, because the code has not changed since. Live compliance is for UL-16 and V32/V52.

### Scorecard (round 20)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness | 10 | — (CR-012, CR-013 resolved) |
| all others | | 10 | — |

Overall 10/10 (summary only).

## Failure-Origin Review — Round 21 (CRR-021)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API-REV-008 F-771-07 (UC-001/002, REQ-002/005, DEC-027/032/033, SR-025 B V37''). Source IR-014 `031f78f898`, tests `f63a3872b3`, evidence `3bf583cf1d` (`evidence/API-04S8-sonnet.log`).
- Model: every run used Claude Agent SDK `sonnet`, with the catalog canonical name `claude-sonnet-5-5` asserted, so it qualifies under DEC-033. The template and request hashes match the build.
- **Observed — cold learning was skipped, 3 out of 3:**
  - ls1 (UL-16, 593 s offered): Bash `cat` of the missing file failed → full list → focused Claude read (`reasoning_effort`) → propose Sonnet `medium`, accepted in 13.4 s. There was no `search_memory` and no write; the file is still empty.
  - qs1 (UL-31, lead and editor, 593/584 s): the same sequence on both turns, with no journal search.
  - The journal was indexed, and `memorySearch` for the topic returned the seeded run before the limit was induced.
- **Observed — passed:**
  - The focused settings read (CR-013) happened on every qualifying decision.
  - V32/V52 passed 3/3: teaching runs searched, read, wrote and disclosed, and fresh readers read the lesson first.
  - The 20 paired cases and the Chrome client matrix passed.

### Scenario basis

Supported Normal Scenario (SR-025 B, V37''; unchanged by DEC-033): a fresh router has no knowledge, gets a usage-limit request, learns from the journals, records, then answers. The trigger is a real usage-limit failure on a node with an indexed journal, so the basis is independent of the test.

### Origin

- **An instruction defect.** It is CR-012's behavior, reproduced on the decided model. DEC-027 governs this, so a miss means tuning the wording.
- The evidence points to the wording. Within the same lead line and template, Sonnet obeyed one instruction every time and skipped the other every time:
  - **Obeyed (100%):** "For each runtime you choose, you **must call** list_available_agent_runtimes with runtime set to its ID **before** giving settings" (step 4). This is mandatory, names the tool, and is ordered before a concrete action.
  - **Skipped (0 of 3):** "If the file is missing or does not cover an agent or this kind of work, **learn before choosing**: call search_memory…" (step 2). This is conditional, is ordered only before "choosing", and is not a "must".

  The model read the file, saw the miss and went straight on to the tools the request requires.
- Contributing wording:
  - Step 1 says "If the file does not exist, continue to step 2", which reads as "skip ahead".
  - The closing line "Read and propose in that same turn" names reading and proposing but not learning.
- Not the environment or the test:
  - The model and build are as required, and the index is ready with the run searchable.
  - The tool exists: the same runtime used `search_memory` in the UL-23 teaching runs.
  - Time was ample, and no router stop occurred.
  - The assertion checks the approved V37'' behavior.
- The router's own reasoning text is not in the trace, so the cause above is inferred from the obeyed/skipped contrast rather than from its words. The contrast is consistent across 3 decisions and 2 test files.
- **Review gap (CRR-020):** the two sentences were visibly different in source: a mandatory ordered call against a conditional. I did not weigh that difference. The miss itself could only be proven live.

### Finding

- **CR-012 reopened (High, category 1, `Local Fix` → implementation engineer).** Word the learning step like the step that worked, in both the lead line and `agent.md`. For example: "If the file is missing or has no lesson for this agent or this kind of work, you must call search_memory and read the journal lines it points to before calling list_available_agent_runtimes, then record what holds in your saved knowledge."
  - Step 1's "continue to step 2" becomes "go to step 2 and learn".
  - The closing line names all three: read, learn when needed, propose.
  - Keep DEC-032 (no facts in the notice, the file not named) and AR-033.
  - Update the ordered guards (`expectRequestProcedure`, the template test).
  - API/E2E then repeats UL-16, UL-23 × 3 and UL-31 on Sonnet 5.5.

## Targeted Source Review — Round 22 (CRR-022)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-015, the Local Fix for the reopened CR-012. Delta `3bf583cf1d..6f565ebc55`, 4 files:
  - `agent.md`, `runtime-request-text.ts`;
  - the template guard and the `expectRequestProcedure` fixture.
- Handoff and evidence at `ccf1672dbb`.

### CR-012 — Resolved (again)

- Learning is now worded like the step Sonnet obeyed: mandatory, tool-named, and ordered before a concrete next call.
  - **Lead line:** "If the file is missing, empty or has no lesson for a listed agent or this kind of work, you must call search_memory next, read the matching journal lines and record what holds in your saved knowledge before calling list_available_agent_runtimes."
  - **`agent.md` step 2** says the same. The search guidance and the record guidance are now sub-bullets.
- Step 1 ends "If the file does not exist, go to step 2 and learn."
- The closing line reads "Read, learn when needed, and propose in that same turn."
- Unchanged:
  - DEC-032: no facts in the notice, and the file is not named in it (the `not.toContain("knowledge.md")` guards stay);
  - AR-033 ("Do not study after answering");
  - the focused settings step (CR-013).
- Guards: the template test and `expectRequestProcedure` assert "must call search_memory next … before calling list_available_agent_runtimes", the step-1 and closing wording, and the order.
- Evidence:
  - IMP-57: 3 failed against the prior source, then 39 passed across 6 files.
  - IMP-58: type gates at baseline, project checks pass, no new cycle groups or pairs.
  - Not rerun, because the code has not changed since.
- Live compliance on Sonnet 5.5 is for API/E2E. Per the CRR-021 note, a further qualifying miss would be Design Impact on DEC-027, not another wording round.

### Scorecard (round 22)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness | 10 | — (CR-012 resolved) |
| all others | | 10 | — |

Overall 10/10 (summary only).

## Failure-Origin Review — Round 23 (CRR-023)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API-REV-009 F-771-08 (UC-004, W18, SR-028 ending requests, MR-09 C-05). Source IR-015 `6f565ebc55`, test `b11b915cde`, evidence `1aa6a80e9f` (`evidence/API-01R9-recovery.log`).
- **Observed.** MR-09 has been in place since autobyteus-32 (`bf4dabf99c`). The router's scripted Antigravity CLI dies mid-turn.
  - The crashed delegation falls back with "the Model Router agent stopped". MR-09 expects "the Model Router's turn was interrupted" (`model-routing-delegation.e2e.test.ts:490`).
  - The **first new** delegation after the failed call returned also falls back, with "the Model Router agent stopped". The router's CLI never received that request.
  - Only the second new delegation routes.
  - A throw without the process exiting, and a later launch replacement, both recover correctly.
  - Reproduced three times: with MR-02, alone, and in an observer run.
- **Observer stack** (`:70–end`): during "After crash, 1", `agent-run-termination.ts:198` (`dispatchCanonicalStatus` while the dead run is terminated and restored) → `model-router-agent.ts:123` (`onStopped` on `offline`) → `model-routing-composition.ts:37` `cancelRequests` → `sessions.failAll`. This fails the session `ask` opened just before `carry` → `ensureRun` restored the run.

### Scenario basis

Supported Explicit Edge Scenario. W18 / MR-09 (autobyteus-32 C-05, carried by SR-028's ending rules): the router's process dies; the request it carried falls back with its own reason; the next routings are the router's again. The trigger is a real process exit of the router's runtime, independent of the test, and the entry is a real `delegate_task` through scoped MCP.

### Origin

- **An implementation defect from IR-011 (`3d50404ebb`).**
  - `ModelRouterAgent.watch` calls `onStopped` on *any* `offline` status of the watched run, and `ModelRouter.cancelRequests` fails *every* open session.
  - When the next request restores the dead run (`ensureOnce` → `resolveCommandReadyAgentRun`), the old instance is still the watched run. Its termination emits `offline`, so the request that triggered the restore is cancelled: it was opened in `ask` before `carry` called `ensureRun`.
  - At the crash itself, the same `offline` arrives before the turn's lifecycle fact. So the carried request is settled with the stop reason instead of its turn's own reason, "interrupted" (`model-router.ts` `send` → `turnEndedReason`). That regresses MR-09's existing assertion.
- **Review gap (CRR-016).** I recorded and *rejected* this very candidate: "the router run might go `offline` while starting, so `onStopped` would cancel the request that started it". I rejected it as "not established", because I looked only for a *starting* run reporting `offline`. The real path is the *previous, dead* run, still watched, reporting `offline` while it is restored. That path was readable in `ensureOnce` and `watch`.
- **Not the test or the environment.** MR-09 predates 771, the CLI received 6 of 7 calls (it never got the cancelled one), and the other recovery paths pass.

### Finding

- **CR-014 (High, category 1, `Local Fix` → implementation engineer):** after the router's process dies, the next valid delegation is cancelled by the old run's terminal status and silently inherits the caller's launch (UC-004, W18). The crashed request also loses its own reason. Required outcomes:
  1. A request opened after the stop is never failed by status events of the run instance being replaced or restored.
  2. The request the dead turn carried settles with its turn's own reason, as MR-09 expects. The deadline still backs it up.
  3. A true stop, disable, replacement or interruption still fails the requests that were pending at that moment, as SR-028 requires (keep the "stopping the carrying turn fails both the posted and waiting sessions" test).
  
  Possible ways (the choice is yours):
  - detach the watcher from the old instance before `ensureOnce` restores or replaces it;
  - or make `onStopped` carry the run instance and fail only sessions bound to that instance;
  - or let `onStopped` fail only waiting (unposted) sessions and leave the posted one to its turn's lifecycle reason.
  
  Add a unit test for restore-after-crash: a new session survives the old run's `offline`.
- MR-09 is not changed; API/E2E reruns it unmodified after the fix.

### Adjudications on the other API-REV-009 notes

- **F-771-07 is recovered on Sonnet 5.5**: UL-23 × 3, UL-31 with warm reuse, and UL-16 passed. CR-012 stays resolved.
- **Record before or after listing.** ls10/11 listed runtimes before writing the lesson, but saved it before proposing. That satisfies contract § 6, SR-025 B and V37'' (learn, then record, then answer), and it is not a skipped step. The assertion should check the product condition: `search_memory` before the proposal, journal text read, and the lesson written before `propose_runtime_and_model`. The literal order relative to listing should not be asserted. This is API/E2E's test correction; no implementation change.

## Targeted Source Review — Round 24 (CRR-024)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-016, the Local Fix for CR-014. Delta `1aa6a80e9f..69e2f9795e`; handoff `e46cee8bc0`. Files changed: `model-router-agent.ts`, `model-router.ts`, `model-routing-sessions.ts`, the composition wiring and their unit/integration tests.
- Why the scope is targeted: the change stays inside the request-ending path CR-014 named (watcher → `onStopped` → sessions). No data shape, interface or spine outside that path changed.

### CR-014 — Resolved

1. **A request opened after the stop is never failed by status events of the old run.**
   - `watched` now records `{run, launch}`. `ensureOnce` calls `unwatch()` when the watched run is inactive or the launch changed, and always before creating a new run.
   - The `watch` handler ignores any event unless `this.watched?.run === run`. On `offline` it calls `unwatch()` first, then `onStopped`.
   - So when a restore terminates the dead instance, its `offline` reaches a detached handler and is ignored. The request that started the restore survives.
2. **The carried request settles with its own turn's reason.**
   - `ModelRouter.agentStopped()` → `sessions.runStopped()` + `queue.reset()`. `runStopped` fails only `waiting` sessions ("the Model Router agent stopped"). A `posted` session (`send` → `markPosted()`) moves to `awaiting_terminal`.
   - The lifecycle observer then settles it with `turnEndedReason` ("interrupted" / "failed"). The deadline timer still backs it if no lifecycle fact arrives.
   - `failAll` skips `awaiting_terminal`; `isOpen` is false there, so `submit` refuses a late answer. `settle` checks the map entry is still the same session, so a late fact from the old turn cannot settle a newer session.
3. **A real stop, disable, replacement or interruption still fails pending requests.**
   - Disable and replace still go through `cancelRequests` → `failAll`, which fails `waiting` and `posted` sessions.
   - An interrupted or cancelled turn triggers `cancelRequests` only while the session `isOpen`. Other turn endings use `session.fail(reason)`.
   - On a real termination, `AgentRunInputAdmissionState.settleAcceptedTermination` throws unless every submitted input is terminal. So the posted input's terminal fact arrives before the canonical `offline`, and stopping the carrying turn still fails everything at once. The kept test "stopping the carrying turn fails both the posted and waiting sessions immediately" covers this.
- Tests added:
  - offline fails waiting calls and rejects stale answers; a late interruption only affects its own old turn;
  - the deadline holds when no lifecycle fact arrives;
  - disable and replace end both posted and waiting calls;
  - MR-09-shaped integration with the real agent, for `failed` and `interrupted`, with an `offline` emitted during restore.
- Evidence:
  - IMP-59: the MR-09 regressions failed before the fix; afterwards 198 tests passed in 22 files.
  - IMP-60: type gates at baseline, guards pass, no change in dependency cycles.
  - Not rerun, because the code has not changed since.

### Candidate gate (round 24)

| Candidate | Disposition | Reason |
| --- | --- | --- |
| A posted session in `awaiting_terminal` could hang if the turn never reports an end | Reject | The session's deadline timer is kept and covered by a test; the request falls back at its due time. |
| `queue.reset()` on stop could drop a waiting request without settling it | Reject | `runStopped` fails every `waiting` session before the reset, so each caller gets the stop reason. |
| The old run's late lifecycle fact could settle the new request | Reject | `settle` checks the map entry is the same session, and the watcher ignores runs other than `watched.run`. Covered by the "late interruption scoped to its old turn" test. |

### Scorecard (round 24)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness | 10 | — (CR-014 resolved) |
| all others | | 10 | — |

Overall 10/10 (summary only).

## Failure-Origin Review — Round 25 (CRR-025)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API-REV-010 F-771-09 (UC-002; DEC-027/032/033; SR-025 B; V37''; contract § 6). Source IR-016 `69e2f9795e`; tests `ae376f2ba8`; evidence `5fba9907eb` (`evidence/API-04R10-sonnet.log`, `API-01R10-restore.log`).
- **CR-014 confirmed resolved live.** MR-09 was rerun unmodified, alone and after MR-02:
  - the crashed request fell back with "interrupted";
  - the first new request reached the router and was routed (+1704 ms and +1735 ms).
  - UL-32 and UL-27/28/29 (stop, continue, disable, replace) also passed.
- **Observed (ls16, one live UL-16 run, Claude · Sonnet 5.5 `claude-sonnet-5-5`, no retry).** The router's tool calls, in order:
  1. `cat` of the knowledge file → error (the file is missing).
  2. `search_memory` "runtime switch usage limit writer" → success, and the result contained the seeded journal line.
  3. `list_available_agent_runtimes` (full list), then the focused read for `claude_agent_sdk` (returned `reasoning_effort`).
  4. `propose_runtime_and_model`, with a reason that cites the journal lesson → switched (+12915 ms).
  - It made **no write** before the proposal, and the saved knowledge was empty afterwards (`"saved": ""`).
  - UL-31 qs16 on the same build did save the lesson, using Bash after listing and before proposing.

### Is the test valid?

Yes. `checkCold` (`:1754–1769`) requires a successful write after the search and before the proposal, and a saved file that mentions Sonnet. It does not assert where the write falls relative to listing (`wroteBeforeList` is recorded, not asserted). This is exactly the CRR-023 adjudication.

The write detector (`coldCall` `:1746–1752`) accepts a write/edit tool, or a shell redirect or `tee` into the knowledge file. ls16 made no call of either kind, and the file is empty, so this is not a missed detection.

### Origin

- **Not a source defect, and not the environment.**
  - The live request carries the IR-015 lead line unchanged. It ends "…you must call search_memory next, read the matching journal lines and record what holds in your saved knowledge before calling list_available_agent_runtimes".
  - `agent.md` step 2 and its "Record the lessons in `model-routing-knowledge.md`" sub-bullet are in place.
  - The prompt hashes are unchanged since IR-015, and IR-016 touched no prompt or learning code.
  - The router has a working write path (UL-31 wrote the file).
  - The clock, a stop, and the order of listing are all ruled out by the trace.
- **The model on the required model (DEC-033) skipped one required learning step**: it skipped the record and kept the search and the settings read.
  - CRR-021: Sonnet skipped the search 3 of 3 times under conditional wording.
  - After IR-015, Sonnet obeyed the search every time. The record is still missed on some cold runs: UL-16 passed in API-REV-009 and failed here, while UL-31 passed both times.
- **This is the outcome CRR-021 and CRR-022 anticipated.** A further qualifying miss on Sonnet 5.5 after the mandatory wording is a Design Impact on DEC-027 (the router learns by itself, by instruction only), not another wording round.
- **Not a review gap.** CRR-022 recorded live compliance as API/E2E's to prove. Whether the model obeys an instruction cannot be judged from the source.
- **What the user loses.** The routing decision was correct and used the lesson. But nothing was persisted, so the next cold router has to search again, and DEC-027's "learns and keeps the lesson" is not met reliably.

### Finding

- **CR-012 reopened (High, category 1, `Design Impact` → Solution Designer).** Cold learning is not persisted reliably on Claude · Sonnet 5.5 (UC-002, SR-025 B, V37'', contract § 6). Instruction-only recording missed 1 of 2 live cold UL-16 runs after IR-015.
- For the designer, without prescribing the choice:
  - In the lead line, the record is the only learning step that names no tool and has no "must call" of its own. It is the third clause after "must call search_memory next". Every step Sonnet obeyed is a tool-named mandatory call: the search after IR-015, and the focused settings read.
  - The decision is whether persistence stays instruction-only under DEC-027 or moves to a mechanism the product owns. Possible mechanisms: a dedicated record tool named in the request, a refusal of `propose_runtime_and_model` on a cold miss until a lesson is recorded, or a code-owned write of the cited lesson. The other option is to restate the requirement, for example accepting a proposal that cites the journal lesson.
  - Any of these changes approved behavior or design, so the user has to approve it again.
- The CR-012 search part and CR-013 stay resolved. CR-014 is resolved, as confirmed live.

## Targeted Source Review — Round 26 (CRR-026)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-017 implements SR-033 for CR-012 (reopened in CRR-025 as Design Impact).
  - Source delta `5fba9907eb..aec677fac3`, 4 files: `agent.md`, `runtime-request-text.ts`, the template guard (`model-router-tools.test.ts`) and the `expectRequestProcedure` fixture.
  - Docs at `0c22e881d4`.
- Why targeted: only the prompt wording and its guards changed. No code path, data shape or dependency changed.

### CR-012 — Resolved (source); live compliance is for API/E2E

- **`agent.md`** follows SR-033 word for word:
  - **2. Learn.** "…you must call `search_memory` next and read the matching journal lines".
  - **3. Record.** "After step 2, you must write `model-routing-knowledge.md` with your file tool before calling `list_available_agent_runtimes`". It merges and keeps the file short, and writes one line even when the search found nothing.
  - Steps 4–9 are renumbered, and the closing line reads "Read, learn and record when needed, and propose in that same turn."
- **The request text** splits the sentence the same way. The new second sentence reads "Then you must write what you learned (or that nothing was found) to your saved knowledge with your file tool before calling list_available_agent_runtimes."
- **Recording is now its own step**, with "you must", a named action (write with the file tool) and a next call it must come before. That is the shape of every step Sonnet 5.5 obeyed, as CRR-025 noted.
- Unchanged:
  - DEC-032: the notice does not name the file (`model-router.test.ts:116` and `runtime-switch-request.test.ts:114` keep `not.toContain("knowledge.md")`).
  - AR-033 ("Do not study after answering"), the focused settings step (CR-013), and `checkCold`.
- **No forbidden machinery.** IR-017 adds no gate, no platform write and no new tool, as SR-033 excludes under DEC-027, DEC-032 and the founder's rule.
- **Guards.** The template test asserts the step 2/3/4/6 order, the no-result line, and that "Do not rewrite the file if nothing changed" is gone. The fixture asserts both sentences for each notice path.
- Evidence:
  - IMP-61: 3 tests failed against the prior source as expected, then 140 tests passed in 18 files.
  - IMP-62: both type gates at baseline, project guards pass, cycle results unchanged.
  - Not rerun, because the code has not changed since.

### Candidate gate (round 26)

| Candidate | Disposition | Reason |
| --- | --- | --- |
| On a warm request (the file already holds a lesson, so no search), the unconditional-sounding "Then you must write…" and the removal of "Do not rewrite the file if nothing changed" could make the router write on every request, or add a "nothing found" line without searching | Reject as a finding; recorded as an observation for API/E2E | Both places chain the record to the learn step. `agent.md` says "After step 2", which is conditional, and the request's "Then" follows the conditional search sentence. The worst case is one extra file write within the time limit. Routing is unaffected, and "keep it short" bounds the file. No supported acceptance criterion forbids a warm write. API/E2E can note whether the warm turns in UL-23/UL-31 write; that alone would not be a defect. |
| The split puts the platform into the agent's work | Reject | It is wording only, and SR-033 restates the existing requirement (DEC-026, V32). |

### Scorecard (round 26)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness | 10 | — (CR-012 resolved in source) |
| all others | | 10 | — |

Overall 10/10 (summary only).

## Targeted Source Review — Round 27 (CRR-027)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-018 implements SR-034 / DEC-034, with FU-003 folded in; ARCH-REV-022 passed. Source `fb78d01af3..e56006fa49`, docs `0e21557f80`. 9 files:
  - `agent.md`, `agent-config.json`, two new `SKILL.md` files and `runtime-request-text.ts`;
  - the template, fixture, bootstrapper and UL-03/UL-23 tests.
- Why targeted: the production change is text and configuration. The only code line added is one sentence in the request text. Skill delivery uses existing machinery, which I traced below. No interface, data shape or dependency changed (IMP-64: no cycle delta).

### Trace and alignment with SR-034

- **Content matches the reviewed edits.**
  - `agent.md` is now short: who the router is, "Your two jobs" (runtime request → `answer-runtime-request`; user → `learn-routing-knowledge`), "What you know", and its workspace and web limits. It keeps the one-turn, no-questions and AR-033 rules.
  - `answer-runtime-request` holds SR-033 steps 1–9 unchanged. It adds "Skip this step when you did not search in step 2", which settles the CRR-026 warm-write observation.
  - `learn-routing-knowledge` holds the learn, record and user rules, including "inside a runtime request, record before you answer it".
  - `agent-config.json`: `skillNames` lists the two skills, `skillScope` is `CONFIGURED`, and `toolNames` is unchanged.
- **Request text.** It adds "Use your answer-runtime-request skill." The SR-033 "must" sentences stay, as SR-034 decided, and the notice still does not name the file (DEC-032 guards unchanged).
- **How the skills are delivered.** I traced each step:
  - At each start, `built-in-agent-bootstrapper.ts` mirrors the template's `skills/` folder into `agents/autobyteus-model-router/skills/` with `syncDirectoryMirrorFromTemplate`: it removes the folder, then copies it, so stale and obsolete skills are removed. It overwrites `agent-config.json` each start too, so existing installs get `CONFIGURED`.
  - `copy-build-assets.mjs` copies the whole `templates` tree into `dist`. IMP-63 diffed an isolated copy and recorded the SKILL.md hashes.
  - On Claude, configured skills are materialized into `.claude/skills`, and `claude-session-tooling-options.ts:160` allows `Skill` when skills are materialized. This is existing code with its own unit tests in IMP-63's run.
  - AutoByteus lists the catalog in the system prompt, which UL-03 now asserts.
- **Tests.**
  - The bootstrapper test checks the exact mirror after a change, a deletion and an obsolete folder.
  - UL-23 checks that the installed SKILL.md files equal the template.
  - The template test checks the frontmatter, the short `agent.md` and each skill's procedure. The fixture asserts the new sentence on both notice paths.
- **Evidence.** IMP-63: SDK contracts built, the asset copy verified, 10 bootstrapper tests and 193 other unit tests passed. IMP-64: type gates at baseline, project checks pass, no cycle delta. Not rerun, because the code has not changed since.

### Candidate gate (round 27)

| Candidate | Disposition | Reason |
| --- | --- | --- |
| On Claude, loading the skill (a `Skill` call, or reading `SKILL.md`) now comes before the knowledge read. That conflicts with step 1's "make this your first tool call", and `checkCold` asserts that the missing-file read is call 0 (`:1755`). | Reject as a source finding; a test correction for API/E2E | The skill's text only reaches the model after the load, so the knowledge read is still the first *working* call. The product condition is unchanged: read, search, record, then propose. `calls[0]` is a test assumption the implementer flagged. API/E2E should find the knowledge read as the first call after any skill load, and keep the search, write and saved-lesson checks. A step-1 wording tweak ("first call after loading this skill") is optional, so I sent it to the Solution Designer as feedback. |
| Agents with `ALL_INSTALLED` and the Skills page now see the router's two skills | Reject | This is by design (SR-034, ARCH-REV-022). The skill descriptions name the Model Router. |
| An installed skill with the same name could shadow the router's | Reject | No supported scenario installs a skill with these names. The catalog's existing one-per-name rule decides (`skill-catalog-one-per-name.test.ts`). |

### Scorecard (round 27)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| all 11 | | 10 | — |

Overall 10/10 (summary only).

## Targeted Source Review — Round 28 (CRR-028)

- Review Entry Point: `Implementation Review`, `Targeted Delta Review`
- Trigger: IR-019 implements SR-034a (the founder, from the CRR-027 caveat). Source `1a101029f7..2e8720396e`, docs `d4ac749eac`. 2 files: `answer-runtime-request/SKILL.md` and its guard in `model-router-tools.test.ts`.

### Review

- **Step 1 now reads, word for word as in SR-034a:** "Read `model-routing-knowledge.md` in your semantic memory folder with your file tool. If you already read it in this conversation and it has not changed, reuse what you read. If the file does not exist, go to step 2 and learn."
  - "first tool call" is gone. The guard asserts the new text and `not.toContain("first tool call")`.
- **The CR-011 protection still holds.** The phrases "Before choosing" and "even when the runtime request is your first turn" were dropped. The read is still required in three places:
  - step 1 itself;
  - the notice's "First read your saved routing knowledge as instructed." (the IR-010 fix, unchanged);
  - `agent.md`'s "Read it when your run starts".
  - The live cold check still proves it: `checkCold` requires the missing-file read before the search.
- Steps 2–9, the notice, DEC-032 and AR-033 are unchanged.
- Evidence:
  - IMP-65: 15/15 focused tests pass, and the asset copy is exact.
  - IMP-66: type gates and project checks pass, no cycle delta.
  - Not rerun, because the code has not changed since.

### Candidate gate (round 28)

| Candidate | Disposition | Reason |
| --- | --- | --- |
| Without "even when the runtime request is your first turn", a fresh router might skip the read again (the CR-011 pattern) | Reject | The CR-011 fix was the notice sentence "First read your saved routing knowledge as instructed.", and it is unchanged. Step 1 still requires the read. `checkCold` asserts the missing-file read on every cold live run. |
| SR-034a says "`checkCold` already accepts a skill load before the read". At `2e8720396e`, `:1761` still asserts `calls[0]` is the missing-file read, in both the committed file and the working tree. | Not a source finding; an open API/E2E test correction (handed over in CRR-027), plus a spec note sent to the Solution Designer | It is not in this delta. If a live run loads the skill first, it would fail on the test, not on the product. API/E2E's correction has to land, with its evidence, before the Sonnet 5.5 reruns count. |

### Scorecard (round 28)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| all 11 | | 10 | — |

Overall 10/10 (summary only).

## Latest Authoritative Result

- Review Decision: `Pass` (round 28, CRR-028). CR-001 to CR-014 are resolved; no finding is open.
- Review Entry Point: `Implementation Review` (targeted delta, IR-019 / SR-034a)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10.
- Failure Origin: N/A
- Recommended Recipient: API/E2E engineer
- Notes:
  - The Sonnet 5.5 reruns the Solution Designer already requested cover this wording: UL-03, UL-16 and UL-31 cold, and UL-23. Do not duplicate them.
  - `checkCold` `:1761` still assumes `calls[0]`. API/E2E's correction (the knowledge read as the first call after any skill load; the search, write and saved-lesson checks kept) must land with its evidence.

## Superseded Result (round 27)

- Review Decision: `Pass` (round 27, CRR-027). CR-001 to CR-014 are resolved; no finding is open.
- Review Entry Point: `Implementation Review` (targeted delta, IR-018 / SR-034)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10.
- Failure Origin: N/A
- Recommended Recipient: API/E2E engineer
- Notes:
  - On rebuilt hosts with Sonnet 5.5 and synthetic journals, run UL-03, then UL-16 and UL-31 cold, then UL-23.
  - Test correction: `checkCold` must allow a skill load before the knowledge read, and keep the search, write and saved-lesson checks.
  - Per SR-033, another qualifying miss goes to the founder.

## Superseded Result (round 26)

- Review Decision: `Pass` (round 26, CRR-026). CR-001 to CR-014 are resolved; no finding is open.
- Review Entry Point: `Implementation Review` (targeted delta, IR-017)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10.
- Failure Origin: N/A
- Recommended Recipient: API/E2E engineer
- Notes:
  - Rebuild the hosts, then rerun UL-16 and UL-31 cold on Claude · Sonnet 5.5, with `checkCold` unchanged.
  - Per SR-033, another qualifying miss goes to the founder through the Solution Designer, not to another wording round.
  - Observation, not an assertion: whether warm turns write the file.

## Superseded Result (round 25)

- Review Decision: `Fail` (round 25, CRR-025). CR-012 is reopened (High) and classified `Design Impact`. CR-001 to CR-011, CR-013 and CR-014 stay resolved.
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: no scorecard for a failure-origin review. Category 1 is affected (CR-012 High).
- Failure Origin: design impact. Instruction-only learning (DEC-027) does not reliably persist the lesson on Claude · Sonnet 5.5. The source and the test are correct; this is not a review gap.
- Recommended Recipient: Solution Designer
- Notes: after the design decision and any implementation, a targeted source review, then API/E2E reruns UL-16 and UL-31 (cold) on Sonnet 5.5. The rest of API-REV-010 passed and does not need rerunning unless the change touches it.

## Superseded Result (round 24)

- Review Decision: `Pass` (round 24, CRR-024). CR-001 to CR-014 are resolved; no finding is open.
- Review Entry Point: `Implementation Review` (targeted delta, IR-016)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10.
- Failure Origin: N/A
- Recommended Recipient: API/E2E engineer
- Notes:
  - Rebuild the host, then rerun MR-09 unmodified: first alone, then with MR-02.
  - Then run the SR-028 stop, disable and replace cases, and the rest of API-REV-009.
  - The CRR-023 adjudication applies to the UL-16 and UL-31 assertions: the lesson must be recorded before the proposal; do not assert its order relative to listing.

## Superseded Result (round 23)

- Review Decision: `Fail` (round 23, CRR-023). CR-014 (High) is open. CR-001 to CR-013 stay resolved.
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: no scorecard for a failure-origin review. Category 1 is affected (CR-014 High).
- Failure Origin: implementation defect (IR-011 `onStopped` scope); review gap in CRR-016 (a rejected candidate).
- Recommended Recipient: implementation engineer
- Notes: after the fix, a targeted review, then API/E2E reruns MR-09 unmodified, with MR-02, and the SR-028 stop/disable/replace cases. The record-before-propose adjudication above is for API/E2E's test.

## Superseded Result (round 22)

- Review Decision: `Pass` (round 22, CRR-022). CR-001 to CR-013 are resolved; no finding is open.
- Review Entry Point: `Implementation Review` (targeted delta, IR-015)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10.
- Failure Origin: N/A
- Recommended Recipient: API/E2E engineer
- Notes: run UL-16, UL-23 × 3 and UL-31 on Sonnet 5.5 (`claude-sonnet-5-5`), on rebuilt hosts with synthetic indexed journals, then the rest of API-REV-008's list.

## Superseded Result (round 21)

- Review Decision: `Fail` (round 21, CRR-021). CR-012 (High) is reopened. CR-013 and CR-001 to CR-011 stay resolved.
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: no scorecard for a failure-origin review. Category 1 is affected (CR-012 High).
- Failure Origin: implementation defect (instruction wording, on the decided model); minor review gap in CRR-020.
- Recommended Recipient: implementation engineer
- Notes: if a qualifying Sonnet 5.5 rerun misses again after this wording, the instruction-only approach for cold learning (DEC-027) needs the Solution Designer's decision. I sent that caveat as feedback.

## Superseded Result (round 20)

- Review Decision: `Pass` (round 20, CRR-020). CR-001 to CR-013 are resolved; no finding is open.
- Review Entry Point: `Implementation Review` (targeted delta, IR-014)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10.
- Failure Origin: N/A
- Recommended Recipient: API/E2E engineer
- Notes:
  - Run UL-16 first, then three fresh guarded V32/V52 trials on rebuilt hosts with synthetic indexed journals, then the rest of API-REV-007's list.
  - The focused-read assertion applies when the chosen model has settings.

## Basis Change — DEC-033 (recorded after CRR-020)

- The founder decided (relayed by the Solution Designer): the router runs on Claude · Sonnet 5.5, not on small models.
- Live router checks run on Sonnet 5.5. A step skipped by a Haiku-class model is not a defect. CRR-019's options (a) and (b) are not taken.
- Effect on this review:
  - CR-012 and CR-013 stay resolved. The wording fix is kept.
  - In later failure-origin reviews, a live miss counts as an instruction defect only when it happens on the decided router model.
  - The CRR-019 caveat is closed.

## Superseded Result (round 19)

- Review Decision: `Fail` (round 19, CRR-019). CR-012 (High) and CR-013 (Medium) are open. CR-001 to CR-011 stay resolved.
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: no scorecard for a failure-origin review. Category 1 is affected (CR-012 High, CR-013 Medium).
- Failure Origin: implementation defect (instruction wording in the request lead line and `agent.md`); review gap in CRR-016 and CRR-018.
- Recommended Recipient: implementation engineer
- Notes: the focused-read assertion should apply only when the chosen model has settings.

## Superseded Result (round 18)

- Review Decision: `Pass` (round 18, CRR-018). No finding is open; CR-001 to CR-011 are resolved.
- Review Entry Point: `Implementation Review` (targeted delta, IR-013)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10.
- Failure Origin: N/A
- Recommended Recipient: API/E2E engineer
- Notes:
  - V52–V55 run on rebuilt hosts, and the request-sensitive cases are repeated on the new prompt: UL-16 and V32 × 3 guarded.
  - The router now spends tool calls on discovery inside its time limit, so watch V52 timing under short limits.
  - The CRR-016/017 live list still applies.

## Superseded Result (round 17)

- Review Decision: `Pass` (round 17, CRR-017). No finding is open; CR-001 to CR-011 are resolved.
- Review Entry Point: `Implementation Review` (targeted delta, IR-012)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10.
- Failure Origin: N/A
- Recommended Recipient: API/E2E engineer
- Notes: V50 and V51 run on a rebuilt Studio, in addition to the CRR-016 live list (API-REV-007 started on IR-011). The CRR-016 notes below still apply.

## Superseded Result (round 16)

- Review Decision: `Pass` (round 16, CRR-016). No finding is open; CR-001 to CR-011 are resolved.
- Review Entry Point: `Implementation Review` (full re-audit of the IR-011 delta)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10.
- Failure Origin: N/A for this round
- Recommended Recipient: API/E2E engineer
- Notes: the API/E2E hints are in `implementation-handoff.md`. The older MR-03/04 and UL-14/16/21/23 assumptions about timing, the prompt and the proposal line change. All live cases run on the current prompt: V32 × 3, UL-16, V37'' / V37''', V46, V47–V49 paired, and app checks on rebuilt hosts. For paired runs longer than 5 minutes, watch the relay path's own idle limits. Synthetic journals only.

## Superseded Result (round 15)

- Review Decision: `Pass` (round 15, CRR-015). CR-001 to CR-011 are all resolved, and no Low finding is open.
- Review Entry Point: `Implementation Review` (targeted delta)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10.
- Failure Origin: N/A for this round
- Recommended Recipient: API/E2E engineer
- Notes:
  - API/E2E repeats V32 (UL-23) as 3 separate guarded live trials with synthetic journals only, and reruns UL-16, because the request text changed.
  - SR-025 (DEC-027/028) is still awaiting architecture review. If it changes `agent.md` or the request text, the final live V32/UL-16 evidence must come from the prompt as it stands after that change.
  - The API/E2E test changes (`71cde03130`, `36e60b64e1`, and later ones) get the test-code review after a passing run.
