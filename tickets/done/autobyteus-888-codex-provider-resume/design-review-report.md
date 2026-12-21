# Design Review Report — autobyteus-888

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-003, approved by the founder)
- Upstream Investigation Notes: `investigation-notes.md` (E-1 to E-29)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-004)
- Supplemental Task Artifacts Reviewed: UI/UX spec in the design repository (`personal` `5dfc8b287839c5c48f0b2f11b0c5b931d01779b0`), `probes/`, `follow-ups.md`, `solution-handoff.md`
- Relevant Solution Revision IDs: SR-003, SR-004. SR-001 and SR-002 are withdrawn; the stopped review of SR-002 gave no result.
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1. Trigger: SR-004 ready for review. Prior Review Round Reviewed: none. Latest Authoritative Round: 1
- Current-State Evidence Basis: source at `2917cd4d83` (base `673baca1f7`; 11 commits ahead of `origin/personal`, 0 behind). Read: both start owners, the run manager, the quiet stop, the standalone root and its handle, the Team member handle, the application run, observer and stream services, the relay access, the four backends. P-1 rerun. Cycle check simulated.

## Routing Classification Review

- Task size `Medium`, architectural risk `High`. Rationale reviewed: both start owners change and a mistake bills silently. It holds.
- Independent Architecture Review required by the classification: `Yes`. Correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved behavior understood: the page asks first; after a confirmed change every started conversation uses the chosen account from its next message; Claude and Antigravity keep the session, Codex and Grok hand over; a working agent finishes first; no fallback to the other account.
- Existing behavior confirmed in code: the account is read when a session or process opens; an open agent keeps it; the renewal of autobyteus-599 exists for standalone, application and member runs.
- Scope guardrail confirmed. Every `Design Impact` finding is traceable to an approved ID: `Yes`. Remaining ambiguity: none.
- Use cases missing from the design: none is missing as a row; UC-004 and UC-006 have paths that do not match the code (AR-001, AR-002).
- Statements about existing code: E-15, E-27, E-28 and E-29 hold. "Team member, delegated agent, application run: the same two owners" does not hold (AR-001).

| UC ID | UC Status | Alignment With Approved Intent | Trigger And Evidence | Spines And Path | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | – |
| UC-002 | Changed for Grok | Pass | Pass | Pass | Confirmed | – |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | – |
| UC-004 | Changed | Pass | Pass | Fail | Needs Correction | AR-001 |
| UC-005 | Changed | Pass | Pass | Pass for members; for standalone runs with AR-001 | Needs Correction | AR-001 |
| UC-006 | Changed | Pass | Pass | Fail | Needs Correction | AR-001, AR-002 |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | – |
| UC-008 to UC-010 | Passing through | Pass | Pass | Pass (one unstated Grok consequence: AR-003) | Confirmed | – |

## Supplemental Artifact Coherence Verdict

| Artifact | Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UI/UX spec, `5dfc8b28` | Pass | Pass | Pass | Pass | Fail | AR-004: the requirements still cite `150d759c` and call the correction pending |
| Probes P-1 to P-5 | Pass | Pass | Pass | Pass | Pass | – |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Current-State Read | – |
| Root cause explicit and evidence-backed | Pass | E-8, E-10, E-22; P-1 rerun gave the same five answers | – |
| Refactor decision explicit | Pass | Reuse of the handover and quiet stop; three large files must not grow | – |
| Decision supported by the design | Pass | Existing Capability Reuse | – |

## Data Contract Verdict

| Record / Message | Fields | Identity And Lifecycle | Flows Walked | Checked Against Existing Data | No Second Copies | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| No stored record changes | N/A | N/A | N/A | Pass | Pass | Pass |
| Grok's folder for a key (created, never read by AutoByteus) | Pass | Pass | Pass | Pass | Pass | Pass |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Existing conversations | Direct use, next start follows the choice | Pass | Pass | N/A | Pass | – |
| Grok sessions made on a key by a Grok without a sign-in | Direct use | Pass | Pass | N/A | Pass, wording | They are in `~/.grok` today, so they hand over once after the update without any change of account (AR-003) |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node, In Order | Off-Spine Kept Off | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass as a target; today's callers skip the owner, recorded under boundaries (AR-001) | Pass | N/A | Pass |
| DS-002 | Return | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `StandaloneAgentRunLifecycleService` as the one place that hands out a ready standalone or application agent | Pass | Pass | Fail | Fail | AR-001 |
| `ConfiguredAgentExecutionHandle` for members | Pass | Pass | Pass | Pass | Every Team and Org path reaches `ensureReady` |
| `ProviderRelayAccess` as the owner of what an account means | Pass | Pass | Pass | Pass | – |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Handover | Pass | Pass | N/A | Pass | Reused unchanged |
| Quiet stop | Pass | Pass | N/A | Pass | Its four conditions are in `agent-run-termination.ts:65` |
| Recognizing the other account | Pass | Pass | N/A | Pass | The runtimes' own answers |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Which account an agent uses | Three reads today, the manager after | One owner | Pass | – |
| Whether a session can continue | Codex thread manager; Grok session profile | Separate | Pass | – |
| Whether the agent is idle | The run's termination | One owner | Pass | – |

## Dependency Graph Verdict

Tool: `scripts/module-cycles/check.mjs --base HEAD~1` in a scratch clone at `2917cd4d83`, with the planned imports added as type-only imports (`agent-execution/domain` and `/services` → `credential-proxy/provider-relays`; `runtime-management/grok` → `config`). Result: 0 new reciprocal folder pairs. The new edges lie inside cyclic groups that already exist, whose membership does not change.

The planned graph is explicit: `Pass`. No new process-wide binding, no silent fallback: `null` where a choice exists throws.

| Common Dependency Break | Added Or Extended | Evidence | Ownership Cause | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No | Simulation above | – | Pass |
| Edge against a spine | No | – | – | Pass |
| Shared or lower module on a feature | No | – | – | Pass |
| Boundary bypass | No new edge; existing shortcuts are AR-001 | – | – | Pass |
| Hidden dependency | No | – | – | Pass |
| Unused or missing edge | No | – | – | Pass |

Claims about imports: `N/A`

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `AgentRunConfig.runtimeAuth`, `withRuntimeAuth` | Pass | Pass | Pass | Low | Pass |
| `prepareRunProviderRelay(access, kind, run, auth)` | Pass | Pass | Pass | Low | Pass |
| `retireIfAccountChanged(run)` | Pass | Pass | Pass, the exact run object | Low | Pass |
| `readAgentRuntimeAccount(runtimeKind)` | Pass | Pass | Pass | Low | Pass |

Empty indirection: `Pass`

## Subsystem Allocation, File Responsibility And Placement Verdicts

| Area / File | Clear | Owner Matches | Reuse Sound | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Run manager, configuration, two owners | Pass | Pass | Pass | Low | Pass | AR-001 and AR-002 will add files to the mapping |
| Relay setting and access | Pass | Pass | Pass | Low | Pass | – |
| Grok profile | Pass | Pass | Pass | Low | Pass | See Residual Risks |
| Page and `readAccount` | Pass | Pass | Pass | Low | Pass | – |

## Reusable Owned Structures And Shared Structure Tightness Verdicts

| Structure | Extraction Evaluated | Owner Clear | One Meaning Per Field | No Overlap | Verdict |
| --- | --- | --- | --- | --- | --- |
| `RuntimeAuthChoice` (one type, reused) | Pass | Pass | Pass | Pass | Pass |

Derived consumers listed: `Pass`. One name per concept: `Pass`

## Removal / Decommission And Legacy Verdicts

| Item | Named | Replacement Clear | Scope Explicit | Verdict |
| --- | --- | --- | --- | --- |
| Two-part control, its state and texts | Pass | Pass | Pass | Pass |
| Setting read inside a run's route | Pass | Pass | Pass | Pass |
| Shortened refusal text in the Codex test | Pass | Pass | Pass | Pass |

Compatibility path kept: `No`. Verdict: `Pass`

## Change / Refactor Safety And Example Adequacy Verdicts

The sequence is realistic and no use case is broken between steps: `Pass`. No example needed beyond the recorded answers: `Pass`.

## Design Walk Verdict

`Fail`.

| Walk repeated with the code | Result |
| --- | --- |
| Codex, Claude, Antigravity, Grok, agent stopped, standalone or member | Pass |
| Team member open and idle, two messages at once | Pass |
| Ordinary standalone conversation, agent open and idle | **Fail**, AR-001: the setting is never asked |
| Application agent, open and idle | **Fail**, AR-001; with that fixed, AR-002 |
| Turn, queue, background task, pending approval | Pass (`busy`) |
| Model Router's own run | Pass: it asks `resolveCommandReadyAgentRun` and follows the new agent |
| Delegated run: idle schedule and stream after a restart | Pass: `readyAgent` tells `onAgentReady` the new agent |
| Opening a conversation without a message | Pass: it does not start or restart the agent |
| Background-task notices after a change | Pass: native runs only, which have no choice |

## Material Premise Validation

None. AR-001 and AR-002 rest on UC-004 and UC-006.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. The approach is right: no stored account, one read per start, the existing quiet stop and handover. Two supported paths do not work as designed.

## Findings

### AR-001 — An open standalone or application agent never reaches the check (`Design Impact`, `High`, category 4)

- Protects: UC-004, UC-006, REQ-002, AC-003, AC-004, AC-008. `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: the design asks for the account where the two owners return a live agent. For standalone runs other callers return the live agent before the lifecycle service is reached. An ordinary conversation whose agent is open would stay on the old account after a change, and could go on billing the key after the user has changed back: the incident of this ticket.
- Evidence:

| Path | Where the live agent is returned first | Who uses it |
| --- | --- | --- |
| `StandaloneRunAgentHandle.ensureReady` | `standalone-agent-run-root/domain/standalone-run-agent-handle.ts:50-52` | Every ordinary and delegated standalone run: user messages, messages from other runs, work packets |
| `AgentRunService.resolveAgentRun` | `agent-execution/services/agent-run-service.ts:242-247` | Application input (`application-execution-scope.ts:218`) and an application's Continue (`application-conversation-runs.ts:73`) |
| `StandaloneRootMessageDelivery.acceptPeerRunMessage` → `reserveAgentInput` | `standalone-root-message-delivery.ts:137-142, 205-209` | A peer agent's message by run ID to a running agent |
| `GlobalAgentRunMessageRouter` direct post | `global-agent-run-message-router.ts:145, 173` | A message from an agent without a collaboration run to a running agent |

  `resolveCommandReadyAgentRun`, which the design changes, serves only runs without a standalone root (Model Router, plain helpers). This is the design's own escalation trigger.
- Required update: name one place that every standalone and application path passes before it gets a live agent, and list the callers above with a decision for each. For the last two (never woken today) say whether a change applies there. Correct the ownership map, file mapping, DS-001 and the walk's last row; add an open ordinary standalone conversation to the first failing tests.
- Proportionate: it is the ticket's main case; the rule itself does not change.
- Recipient: `/solution_designer`

### AR-002 — Retiring an application's agent ends its conversation for the application (`Design Impact`, `High`, category 11)

- Protects: UC-006, REQ-002, AC-004 and AC-012 (applications behave as before otherwise). `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: an application follows the agent object, not the run ID. When the message retires that object and starts a new one, the application is told that its run has ended while the new agent is answering, and it does not receive the answer. This holds for all four runtimes, also where the session continues.
- Evidence:
  - `AgentRunService.observeAgentRunLifecycle` checks the old object every second and reports `TERMINATED` once it is inactive (`agent-run-service.ts:299-311`).
  - `ApplicationRunObserverService.handleTerminated` then stores the binding as `TERMINATED`, reason `runtime_terminated`, and sends `RUN_TERMINATED` (`application-run-observer-service.ts:305-328`; `application-run-binding-terminal-transition-service.ts`).
  - The application's event stream is attached to the old object (`application-agent-stream-runtime-source.ts:27-33`).
  - Existing quiet ends detach the observer first for exactly this reason (`application-run-binding-continuation-service.ts`, `shutDownIfIdle`: "it would otherwise report the end as `runtime_terminated`").
- Required update: decide and draw how an application's binding, observer and stream pass from the retired agent to the new one, or through which existing application path (idle shutdown and reopen) the account change goes, and in which order with the message. Name the owner and files. Add the walk and a check that the binding stays `ATTACHED` and the answer reaches the application.
- Proportionate: applications are in the approved scope (UC-006), and no other user of the quiet stop leaves an observer attached.
- Recipient: `/solution_designer`

### AR-003 — One Grok handover without a change is not said (`Design Impact`, `Low`, category 2)

- Protects: UC-010, REQ-005. `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: a Grok without a sign-in already works on the key today, with its sessions in `~/.grok`. With its own folder the first message after the update does not find them, so those conversations hand over once although nobody changed the account. The design says "Existing conversations need nothing".
- Evidence: E-22, E-24, E-26; `grok-build-launch-profile.ts:116-134` sets no `GROK_HOME` today.
- Required update: one sentence in the Data Contract and in Tradeoffs. The same goes for the release text.
- Recipient: `/solution_designer`

### AR-004 — The page basis is out of date (`Design Impact`, `Low`, category 1)

- Protects: REQ-001, AC-001. `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: requirements and handoff cite design commit `150d759c` and call the last sentence "being corrected". The correction is in `personal` since `6f7df8fb`, the timing rule since `5dfc8b28`. At the cited commit the page still says the opposite.
- Required update: cite `5dfc8b287839c5c48f0b2f11b0c5b931d01779b0` and drop "being corrected". The Chinese sentence is now in the spec too.
- Recipient: `/solution_designer`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-004 |
| 2 | `Data Contract And Persisted Data` | 9.5 | AR-003 |
| 3 | `Data-Flow Spines` | 10 | – |
| 4 | `Boundary Encapsulation` | 7 | AR-001 |
| 5 | `Ownership Overlap And Reuse` | 10 | – |
| 6 | `Dependency Graph` | 10 | – |
| 7 | `Interface Boundaries` | 10 | – |
| 8 | `Shared Structures` | 10 | – |
| 9 | `Owner-To-File Mapping` | 10 | – |
| 10 | `Removal And Legacy` | 10 | – |
| 11 | `Design Walk` | 7 | AR-002 |

Overall: 9.4 / 10 (average, for the summary only). Pass bar: 9.5 in every category; not met in 4 and 11.

## Classification

`Design Impact`. The requirements stand.

## Recommended Recipient

`/solution_designer`

## Residual Risks

- Suggestion: Grok's launch profile gets the same kind of grant for this node's key and for a relayed node's key (`AcpRelayAccess` does not tell them apart). "On this node's own key" needs an explicit test there, or a relayed node (UC-009) would change too.
- The saved-model check reads the choice shortly before the start does. A change exactly in between can start a model the account does not offer; the provider then refuses, and nothing bills the wrong account.
- Google's and Anthropic's answers to a history made on the other account stay unproven here, as the requirements say.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: 9.4 / 10; category 4: 7 (AR-001); category 11: 7 (AR-002); category 1: 9.5 (AR-004); category 2: 9.5 (AR-003)
- Notes: nothing goes to the implementation engineer; the hold on its Codex model also stands.
