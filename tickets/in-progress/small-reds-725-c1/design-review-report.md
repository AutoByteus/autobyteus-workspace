# Design Review Report — small-reds-725 C1 (autobyteus-725 item C1 = 709)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/small-reds-725-c1/requirements-doc.md` (copy of Round C's at SR-007: REQ-C1, REQ-C2, DEC-C1..C8); the original rule's requirements `tickets/done/idle-shutdown-background-tasks/requirements-doc.md` (SR-003: REQ-001..004, AC-001..007)
- Upstream Investigation Notes: `tickets/in-progress/small-reds-725-c1/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/small-reds-725-c1/solution-revision-record.md` (SR-008)
- Reviewed Design Spec: `tickets/in-progress/small-reds-725-c1/design-spec.md` (`Ready for architecture review`)
- Supplemental Task Artifacts Reviewed: `design-for-founder-c1.md` (the plain-words design for the founder, DEC-C5); `handoff-architecture-review.md`; Round C's rule tests `tests/unit/standalone-agent-run-root/delegated-run-idle-shutdown-rules.test.ts`, `tests/unit/agent-team-execution/delegated-team-idle-shutdown-rules.test.ts`
- Relevant Solution Revision IDs: `SR-008`
- Architecture Review Revision Record: `tickets/in-progress/small-reds-725-c1/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: `1`
- Trigger: `Architecture Design Complete` from the Solution Designer (SR-008)
- Prior Review Round Reviewed: `N/A`
- Latest Authoritative Round: `1`
- Current-State Evidence Basis: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725-c1` at `c3407672f4`. I read:
  - `task-execution-idle-shutdown-schedule.ts` (whole file);
  - `delegated-run-idle-shutdown.ts` (whole file);
  - `delegated-team-idle-shutdown.ts` (whole file);
  - `root-team-run.ts:95-130, 190-240, 400-520`;
  - `standalone-agent-run-root.ts:112-140, 180-215`, plus a grep of the `delegatedIdle` and terminate lines;
  - `lifecycle-status-event-transformer.ts` (whole file);
  - `agent-turn-lifecycle-state.ts:45-100, 270-300`;
  - `agent-run.ts:355-470`;
  - `agent-run-termination.ts:60-100`;
  - `agent-run-manager.ts:236-262`;
  - `agent-status-payload.ts`, `team-run-event.ts`;
  - both rule test files, `delegated-run-idle-shutdown.test.ts`, `remote-child-output-projection.test.ts`;
  - `GLOSSARY.md:8-32`, `DESIGN.md:510-525`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: the change touches three product files and one Team-root method, with their unit tests, and no stored data, wire contract or API. It changes when every delegated run and delegated Team run is shut down, on a timer-against-gate path. The rationale matches `design-spec.md` § Task Size and DEC-C4.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: REQ-C1 and DEC-C1 set one owner for the arm signals, with the same rules for the agent and the Team. AC-004's timing is kept (shut down one grace period after a task's end). REQ-C2 and DEC-C8 record RC-12 as not reproduced with diagnostics: rule 3 is the robust fix for the class and a candidate cause, not proof. DEC-C5 gates the build: this review, then the plain-words design for the founder, then his word; the change goes to a beta soak, not the stable. The original rule (idle-shutdown-background-tasks REQ-001..004) is unchanged.
- Relevant existing behavior and evidence confirmed:
  - Every non-running agent status arms, and running or initializing cancels (`delegated-run-idle-shutdown.ts:48-51`). The Team has the same shape (`delegated-team-idle-shutdown.ts:38-46`).
  - A canonical `AGENT_STATUS` goes before every non-terminal backend event and after every terminal one (`lifecycle-status-event-transformer.ts:41-53`). So "quiet after quiet" re-arms today, and that makes the `BACKGROUND_TASK_UPDATED` branch redundant (701 IMP-11).
  - A fire that is not quiet does nothing: `delegated-run-idle-shutdown.ts:72-73`, and `root-team-run.ts:446` returns `false`. The Team's `false` also covers a refused `terminate` (`root-team-run.ts:446`) and an early return (`:440`).
  - The guards are confirmed at `agent-run-termination.ts:72-90`.
- Scope guardrail confirmed: in scope are the schedule, the two idle owners, the outcome of `RootTeamRun.shutDownIfQuiet`, and their tests. Left alone: the guards, the lifecycle transformer, Task closure, explicit stops, the two-server test file (autobyteus-16) and 546 FU-C3. Review authority is technical.
- Approved change, preserved behavior, and outside scope understood: `Yes`
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or preserved-behavior ID: `Yes` (no finding is blocking).
- Remaining material ambiguity, if any: none that blocks. Some status texts are out of date after DEC-C8 (AR-003).
- Statements about existing code the design relies on, opened at their cited lines: all citations in § Current-State Read hold. One statement is inaccurate for the agent: "fire → `shut_down`: nothing (disposed by the shutdown)". The Team's idle schedule is disposed at the start of `terminate` (`root-team-run.ts:452`). The agent's schedule is disposed only when the root itself terminates (`standalone-agent-run-root.ts:335`), and the root stays after an idle shutdown so a message can wake the run. See AR-001.

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-C1 / DEC-C1 rule 1 (arm on a change into quiet; cancel on running or initializing) | Change | Pass | Pass (transformer :41-53; owners :48-51, :38-46) | Pass. The per-member state for a Team works when members take turns (traced: A running, B running, A idle arms, B idle arms afresh) | Confirmed | — |
| DEC-C1 rule 2 / AC-004, AC-005 (a task's end arms) | Preserved | Pass | Pass (owners :52-55, :44-45; AC-004 Unit; AC-005 Claude turn after completion) | Pass. The explicit task-ended signal replaces the incidental quiet-after-quiet re-arm | Confirmed | — |
| DEC-C1 rule 3 / REQ-C2 (a not-quiet fire arms once more) | Change | Pass | Pass (guards :78-82 include transient states that clear without a status event: input dispatch, interrupt reservation, admission) | Pass. The re-arm happens after the gate's answer | Confirmed | AR-001 (outcome mapping), AR-003 (bound wording) |
| DEC-C1 rule 4 (a failed shutdown does not re-arm; 546 Round C) | Change (explicit) | Pass | Pass (`root-team-run.ts:452` disposes at `terminate`; rule tests encode "refused" and "throws") | Pass | Confirmed | — |
| REQ-003 / AC-006 (a quiet run with no background task shuts down after the grace period) | Preserved | Pass. SCN-004 is "turn ends, nothing running → grace → shutdown". Rule 1 times exactly that; today's restarts by unrelated events while idle are incidental, and the founder is told "earlier" before any build (DEC-C5) | Pass | Pass | Confirmed | — |
| REQ-001 / AC-001..003 (never while a background task runs) | Preserved | Pass | Pass (guard :81) | Pass. Rule 3 fires once per grace period with one timer | Confirmed | — |
| REQ-004 / AC-007 (explicit stops) | Preserved | Pass | Pass | Pass (untouched) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `design-for-founder-c1.md` | Pass | Pass (spec § Solution And Approval Basis) | Pass | Fail (Low). Its title says "DRAFT, final after RC-12's run", but RC-12 closed without R2 (DEC-C8). "A missed signal can no longer leave a copy up for good" is broader than rule 3 covers | Fail (Low). Same stale header | AR-003 |
| `requirements-doc.md` (copy) | Pass | Pass | Pass | Fail (Low). Document Status says "phase C-2 waits for RC-12's quiet-window run" and DEC-C1 says "Proposed (final after RC-12)"; both are superseded by DEC-C7/DEC-C8 | Fail (Low) | AR-003 |
| Round C rule tests | Pass | Pass | Pass | Pass (the four `it.fails` cases are exactly rules 1 and 3; agent "throws" and Team "rejects" mean no re-arm) | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass. Present in substance, not labelled | Posture: bug fix and policy cleanup (709 plus RC-12's candidate). § Current-State Read and DEC-C1 | Label it (part of AR-002) |
| Root-cause classification is explicit and evidence-backed | Pass | Duplicated policy across two owners (`:48-55`, `:38-46`). The task-end re-arm is incidental (701 IMP-11). A missing invariant: a not-quiet fire leaves no timer (`:72-73`, `root-team-run.ts:446`) | — |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | Refactor now: the policy moves into the schedule's module (§ Intended Change, "Principle 13: one owner of the policy") | — |
| Refactor decision is supported by the concrete design sections or residual-risk rationale | Pass | § Where it lives, § Owners, § Removal | — |

## Data Contract Verdict

`N/A`. No stored or exchanged shape changes. The fire outcome is an in-process return type between the Team root and its idle owner, judged under Interface Boundary.

## Spine Inventory Verdict

The spec states its flows in prose (§ Current-State Read, § Intended Change, § Risks) and has no spine inventory. I could draw every spine from it and from the code:

- **AG (agent):** AgentRun backend event → `LifecycleStatusEventTransformer` (status before or after) → `AgentRun.subscribeToEvents` → `DelegatedRunIdleShutdown` maps the event → schedule policy (arm or cancel) → timer fires → owner's fire runs `StandaloneAgentRunRoot` gate → `AgentRunManager.tryPrepareAgentRunTerminationIfQuiescent` → `commit().finish()` → outcome → the schedule's re-arm decision, outside the gate.
- **TM (Team):** member event → `TeamRunEventPublisher.observe` (`root-team-run.ts:209`) → `DelegatedTeamIdleShutdown.onRootEvent` maps it, keyed by member `agentRunId` → schedule policy → fire → `RootTeamRun.shutDownIfQuiet` (materialization gate, all-or-nothing preparation, `terminate(quiet)`) → outcome → schedule.
- **SL (bounded local spine in the schedule):** last status per member; one pending timer per reference; fire → await the outcome → arm on `not_quiet`. The spec does not cover events that arrive while a fire is in flight, for example an into-quiet arm during a fire that then answers `shut_down` (AR-002, together with AR-001).

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AG | delegated agent run | Pass (from prose) | Pass | N/A | Pass | Pass | Pass | Pass |
| TM | delegated Team run | Pass (from prose) | Pass | N/A | Pass | Pass | Pass | Pass |
| SL | schedule state machine | Fail (Low): not written; in-flight-fire ordering left implicit | Pass | N/A | Pass | Pass | Pass | Pass with AR-002 |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `TaskExecutionIdleShutdownSchedule` (the policy) | Pass | Pass (timers stay inside) | Pass | Pass | Owners call only the observe and start methods. AR-001 asks the spec to list the final public surface (`cancel` becomes internal) |
| `DelegatedRunIdleShutdown` | Pass | Pass | Pass | Pass | Keeps event reading and the quiet check |
| `DelegatedTeamIdleShutdown` / `RootTeamRun.shutDownIfQuiet` | Pass | Pass | Pass | Pass | The decision stays in the root's gate |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Owners → schedule (`agent-collaboration/execution/task`) | Pass | Pass | Pass | Pass | Same direction as today. `root-team-run.ts` takes the outcome type from the schedule's module |
| Schedule → owner's fire (`onFire` returns an outcome) | Pass | Pass | Pass | Pass | Not a split sequence (Principle 13). The timer's fire is a notification with an answer. The schedule decides only what the answer means for its timer (re-arm or not); the shutdown sequence stays entirely in the owner |

Owners receive their collaborators from the composition root; no new lookup; no silent no-op on a missing collaborator (Principle 16): `Pass`.

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `observeStatus(reference, key, status)` | Pass | Pass | Pass. The key is a member's or the run's `agentRunId`; naming it `agentRunId` would read better (a suggestion) | Low | Pass |
| `observeTaskEnded(reference)` | Pass | Pass | Pass | Low | Pass |
| `onFire(reference) → Promise<"shut_down" \| "not_quiet" \| "failed">` | Pass | Pass | Pass | Low | Pass with AR-001: no answer is defined for the paths that have no live run to shut down, or for a rejected fire |
| `RootTeamRun.shutDownIfQuiet()` → three outcomes | Pass. Removes the ambiguous boolean | Pass | Pass | Low | Pass with AR-001 (the early return at `:440`) |

Empty indirection check: `N/A`. The design adds no interface, port, adapter or wrapper; it moves the policy into an existing owner.

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Idle policy for delegated runs | Pass | Pass. Extends the existing schedule | N/A | Pass | — |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-collaboration/execution/task` (schedule plus policy) | Pass | Pass | Pass | Pass | One policy for both kinds of run. Both kinds are traced (agent and Team) |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Arm and cancel rules repeated in two owners | Pass | Pass | Pass | Pass | One meaning that must change together, so extraction is right (Principle 11) |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant / Composition Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Fire outcome `shut_down \| not_quiet \| failed` | Pass with AR-001: `failed` is defined as "attempted and not accepted", yet the tests also map a thrown preparation to it | Pass | Pass | N/A | Pass | — |

Derived consumers of a changed structure: `N/A` (no stored or derived structure).

One vocabulary (Principle 15): `Pass` with AR-004. "Quiet" and "not quiet" match the existing `not_quiet` (`standalone-agent-run-root.ts:204`). The spec and the rule tests call the subject a "copy", but `GLOSSARY.md:17` says "Delegated run (code and UI rows): never a 'copy'".

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Responsibilities Were Re-Tightened After Shared-Structure Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `task-execution-idle-shutdown-schedule.ts` | Pass | Pass | Pass | Pass | Its doc changes from "timer mechanics only" to "the idle policy and its timers" |
| `delegated-run-idle-shutdown.ts`, `delegated-team-idle-shutdown.ts` | Pass | Pass | Pass | Pass | Event mapping and the quiet check only |
| `root-team-run.ts` (535 lines, already over 500) | Pass | Pass | N/A | Pass | The delta is the return type only, so it does not grow the file materially |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| No moves | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Owners' arm and cancel branching | Pass | Pass | Pass | Pass | — |
| Incidental quiet-after-quiet task-end path | Pass | Pass | Pass | Pass | — |
| `shutDownIfQuiet(): Promise<boolean>` | Pass | Pass | Pass | Pass | Callers: the Team idle owner, plus a test fake at `remote-child-output-projection.test.ts:14` |
| Schedule's public `cancel`, the Team owner's private `arm()` | Pass with AR-001 (`cancel` loses its external callers) | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Idle policy | No | Pass | Pass | — |

## Persisted-Data Transition Verdict (When Applicable)

`N/A`. No stored data.

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Schedule plus two owners plus Team root, with the four `it.fails` turned to `it` | Pass | N/A | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The rule table | Yes | Pass. The rule tests are executable examples for both owners | Pass | Pass | — |

## Material Premise Validation (Only When Needed)

### MP-001 — a running or initializing cancel is followed by no status change into quiet, so no timer exists and rule 3 cannot act

- Related approved requirement or established contract: REQ-C1, REQ-C2, DEC-C1.
- Relevant behavior IDs: rule 1, rule 3.
- Initiating basis kind: `System`.
- Independent product-supported initiating trigger: a turn or command ends.
- Support evidence: terminal events (`TURN_COMPLETED`, `TURN_INTERRUPTED`, `ERROR`) emit a status after them (`lifecycle-status-event-transformer.ts:41-49`). A command rollback or failure ends in `dispatchCanonicalStatus()` (`agent-run.ts:430-438`). A pending start is published as `initializing` (`agent-run.ts:367-371`).
- Forward path: turn end → canonical status `idle` → owner → arm.
- Lifecycle preconditions and material consequence: on these paths an into-quiet status always follows a cancel. One path was not traced to its end: an uncertain dispatch under compaction recovery returns before the status dispatch (`agent-run.ts:408-413`).
- Reachability: `Not Reachable` on the main paths; `Unclear` for that recovery path.
- Review consequence: no finding or machinery. It only bounds the claim in AR-003: rule 3 covers a missed signal after a fire, not after a cancel.

### MP-002 — a fire lands on an agent run that is no longer active

- Related approved requirement or established contract: DEC-C1 rule 3.
- Relevant behavior IDs: rule 3, rule 4.
- Initiating basis kind: `System`.
- Independent product-supported initiating trigger: the code path exists (`delegated-run-idle-shutdown.ts:70`, `root-team-run.ts:440`). I did not establish which product event reaches it, for example a runtime failure that leaves the backend inactive.
- Support evidence: as above.
- Forward path: not traced to a product trigger.
- Lifecycle preconditions and material consequence: if the early return is read as `not_quiet`, one unreferenced timer fires once per grace period on a stopped run until a message wakes it or the root ends. Nothing a user sees changes.
- Reachability: `Unclear`.
- Review consequence: AR-001 asks only that the design name the answer for this existing branch. No new machinery.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. The behavior basis is confirmed and the design is ready for implementation once the founder gives his word (DEC-C5). No in-scope machinery depends on an unsupported premise. The four `Low` findings below go with the handoff.

## Findings

### AR-001 — the fire answer is undefined for runs with nothing to shut down and for rejected fires

- Type `Design Impact`; severity `Low`; lowers category 5.
- Protects DEC-C1 rules 3 and 4. Scope status `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: the spec maps only three cases (null → `not_quiet`; accepted → `shut_down`; not accepted → `failed`). Several existing branches have no answer, and the implementer has to guess:
  - the agent owner's early return when it is disposed or its run is not active (`delegated-run-idle-shutdown.ts:70`);
  - the Team root's early return while terminating or not admitting (`root-team-run.ts:440`);
  - a rejected fire: the gate refuses entry, `assertCurrentPublishedRun` throws (`agent-run-manager.ts:245`), or preparation throws.

  The rule tests already treat a throw or rejection as "no re-arm", which the spec's definition of `failed` ("attempted and not accepted") does not cover. Reading an early return as `not_quiet` would re-arm forever on a stopped run (MP-002).
- The spec also says "`shut_down` → disposed by the shutdown". That holds for the Team (`root-team-run.ts:452`) but not for the agent: the agent's schedule survives an idle shutdown (`standalone-agent-run-root.ts:335`, wake on message), so a timer armed while the fire was in flight stays pending.
- Required update:
  - State the answer for "no live run to shut down" (no re-arm).
  - State that a rejected fire counts as `failed`, as the tests already say.
  - Correct the disposal statement for the agent.
  - List the schedule's public surface after the change (start or arm, `observeStatus`, `observeTaskEnded`, `dispose`; `cancel` becomes internal).
- Proportionate: a few lines in the spec; no new mechanism. Recipient: Solution Designer; the implementer can follow the tests in the meantime.

### AR-002 — no spine inventory, and the schedule's handling of an in-flight fire is not written

- Type `Design Impact`; severity `Low`; lowers category 3.
- Protects REQ-C1. Scope status `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: the spines (AG, TM) and the schedule's local spine (SL) are left to prose. The spec does not say what happens to signals that arrive while a fire is in flight. With "arm replaces" this is safe, but it should be stated (Principle 2, 14). The design health assessment is present in substance but not labelled.
- Required update: add the three short spines drawn above, one line on in-flight signals, and a labelled health assessment line.
- Recipient: Solution Designer.

### AR-003 — status texts are out of date after DEC-C8, and one bound is overstated

- Type `Design Impact`; severity `Low`; lowers category 1.
- Protects DEC-C5 (the founder decides on the plain-words design). Scope status `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: these texts predate DEC-C7 and DEC-C8, which closed RC-12 and send C1 to review and the founder:
  - Document Status says "phase C-2 waits for RC-12's quiet-window run";
  - DEC-C1 says "Proposed (final after RC-12)";
  - the founder doc's title says "DRAFT, final after RC-12's run".

  Also, "a missed signal can no longer leave a copy up for good" (founder doc, rule 3) and the spec's Bounds ("also when a quiet signal was missed") hold only when a timer is pending. After a cancel, only a status change into quiet arms, and rule 1 removes today's quiet-after-quiet re-arms. On the traced paths a cancel is always followed by one (MP-001), so this is wording, not a defect.
- Required update:
  - Bring the three statuses up to date.
  - Word rule 3's bound as "a countdown that ends while the copy is busy starts another", which is what it does.
  - Say "arms again after every not-quiet fire" rather than "once more".
- Recipient: Solution Designer, before the founder reads the doc.

### AR-004 — "copy" against the glossary

- Type `Design Impact`; severity `Low`; lowers category 6.
- Protects DESIGN.md's vocabulary rule (`GLOSSARY.md:17`). Scope status `Within Approved Scope`. Changes approved behavior: `No`.
- Problem: the spec and the Round C rule tests (titles and doc comments in files this change edits) call the subject a "copy". The glossary says delegated runs are never a "copy" in code and UI rows.
- Required update: code, comments and test names written in this change say "delegated run" or "delegated Team run". The founder's plain-words doc may keep "copy", the word of the kept Settings text (FU-500-07).
- Recipient: implementation, through the Solution Designer.

## Review Scorecard

| # | Category | From the verdicts above (Principles) | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | `Behavior Basis And Product Reality` | Routing Classification, Behavior Basis, Supplemental Artifacts, Material Premise, Unresolved Gaps (1, 6) | 9 | AR-003 |
| 2 | `Data Contract And Persisted-Data Transition` | Data Contract, Persisted-Data Transition (17, 5) | N/A | — |
| 3 | `Data-Flow Spine Inventory and Clarity` | Spine Inventory (2, 4) | 9 | AR-002 |
| 4 | `Ownership Clarity and Boundary Encapsulation` | Boundary Encapsulation, Dependency Direction, Subsystem Allocation (3, 9, 13, 16) | 10 | — |
| 5 | `API / Interface / Query / Command Clarity` | Interface Boundary (10, 13) | 9 | AR-001 |
| 6 | `Shared-Structure / Data-Model Tightness and Reusable Owned Structures` | Capability Reuse, Reusable Owned Structures, Shared Structure Tightness (4, 11, 15) | 9 | AR-004 |
| 7 | `Separation of Concerns and File Placement` | File Responsibility, Placement (12) | 10 | — |
| 8 | `No Backward-Compatibility / No Legacy Retention` | Legacy / Backward-Compatibility (8) | 10 | — |
| 9 | `Cleanup Completeness` | Removal / Decommission, dead code included (7, 8) | 10 | — |
| 10 | `Design Actionability` | Task Design Health, Change / Refactor Safety, Example Adequacy (14) | 10 | — |

- Overall: 9.6 / 10 (nine applicable categories).
- Clean-pass bar met: every applicable category is at 9 or above, and no finding is `Medium` or `High`.

## Classification

`N/A`: Pass. The Low findings are `Design Impact` text fixes.

## Recommended Recipient

The Solution Designer. DEC-C5 holds the build until the founder gives his word: the package is not ready for implementation before then, so the primary pass rule's condition is not met yet. The hold is DEC-C5's, not mine. After his word, the Solution Designer sends the package to implementation with this report.

## Residual Risks

- RC-12 stays unproven (DEC-C8). Rule 3 removes one class of failure: a fire that finds the run busy and then never gets another signal. A failure with another cause would show in the later two-server run. The design's escalation trigger covers this.
- Rule 4 (no re-arm after a failed shutdown) leaves a run whose stop failed with no idle timer until its next turn ends, or until DONE, a root stop or a server stop. This is an explicit decision (546 Round C's lesson); 546 FU-C3 owns the underlying defect.
- Timing: a delegated run may idle out earlier than today when unrelated events restarted its countdown. This matches SCN-004, and the founder is told before the build.
- Suggestion, not a finding: name `observeStatus`'s key `agentRunId`.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-001)
- Material-Premise Gate: `Pass` (MP-001 Not Reachable on the main paths; MP-002 Unclear and not driving any finding)
- Score: 9.6 / 10. No category is below 9. Low findings: AR-003 (category 1), AR-002 (category 3), AR-001 (category 5), AR-004 (category 6).
- Notes: the build waits for the founder's word (DEC-C5). Beta soak, not the stable.
