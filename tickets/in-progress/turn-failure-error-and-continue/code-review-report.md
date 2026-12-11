# Code Review Report — autobyteus-83 `turn-failure-error-and-continue`

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review` (CRR-003). The implementation-review sections below are CRR-002's, kept as the last full source review, and annotated where this round changes them.
- Requirements Doc Reviewed As Context: `tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (REQ-001..REQ-011, UC-001..UC-015, AC-001..AC-017, DEC-001..DEC-020)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-001..SR-012; SR-012 "the reader is a leaf, the continuation sits with the roots" is authoritative where it differs from the earlier Dependency Rules)
- Supplemental Task Artifacts Reviewed As Context: Product UI/UX spec `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (UXJ-003, UXJ-005, TR-007, TR-008); `follow-ups.md` (FU-001..FU-006); `product-design-request.md`
- Relevant Solution Revision IDs: `SR-009`..`SR-012` (over `SR-001`..`SR-008`)
- Design Review Report Reviewed As Context: `design-review-report.md` (`ARCH-REV-009` Pass on `SR-012`)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-001`..`ARCH-REV-009`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-003)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`, `IR-002`, `IR-003`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004` (CRR-003's failure-origin result, plus the design-level root cause CR-008)
- Current Review Round: `3` (failure-origin; the last implementation-review round is `2`, CRR-002)
- Review Scope: `N/A` (failure-origin round). CRR-002's was `Targeted Delta Review`.
- Review Scope Evidence (round >1):
  - `git diff --stat 929e92fa8c..2ce75157db` (CRR-001's commit to IR-003's head) changes only:
    - the files of CR-001..CR-005
    - SR-012's move of `failed-turn-continuation.ts` into `agent-collaboration/execution/services/`; its five importers change only their import path
    - `AgentRun`'s flag source (SR-012)
    - tests
    - the web demo (the refused-switch state)
    - docs
  - No shared data shape or wire contract changed. `TurnFailureClaims.claim` gains a `memoryDir` parameter; its only caller is `FailedTurnContinuation`.
  - autobyteus-ts and the contract packages are unchanged since `aa64de5dba`.
  - Every structural check that the delta touches was rerun, including the module graph at depth 1 and 2. The other checks carry from CRR-001.
- Trigger: implementation handoff `IR-003` from `/implementation_engineer`, answering CRR-001 and ARCH-REV-009 (SR-012); HEAD `2ce75157db`; product source last changed in `e95b0a074d` (server) and `ab42c4f080` (web); base `origin/personal` `5fb7eccc55`
- Prior Review Round Reviewed: `2` (CRR-002, Pass)
- Latest Authoritative Round: `3`
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: `API-REV-001` (Fail, 74%)
- Delivery Revision Record Reviewed: N/A
- Failing Case IDs:
  - API-13 = TFC-04, TFC-04d, TFC-04e, TFC-04f (AC-012, AC-013; REQ-005, REQ-009; PRB-002)
  - API-13b = TFC-04b (REQ-004; AC-002, AC-003 on an Org)
- Exact Failing Commands / Execution Mode: from `autobyteus-server-ts`, after `pnpm build`: `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR=/tmp USER=root RUN_TURN_FAILURE_CONTINUE_E2E=1 TURN_FAILURE_CONTINUE_E2E_EVIDENCE_DIR=<dir> pnpm exec vitest run tests/e2e/run-events/turn-failure-continue-built-server.e2e.test.ts --no-watch [-t "TFC-04"]`. It runs a built server with scripted Codex and LM Studio. Product source `ab42c4f080`; test committed in `7b60c7b3c4`.
- Failure Evidence Paths: `evidence/API-13-stopped-org-focused-run21.log`, `.json`; `evidence/API-10-turn-failure-continue-built-server-run20.log`, `.json`

## API/E2E Failure-Origin Review (CRR-003)

### Basis

Both failing scenarios are approved behavior, from the user's side through the production entry points. The tests are valid and must not be edited.

| Failure | Supported scenario | Independent trigger | Approved basis |
| --- | --- | --- | --- |
| F-1 (API-13) | SC-06: the user continues, or switches and continues, a failed unit of an Org that was stopped (with or without a server restart) | the user clicks the card's Continue / Switch and continue on the Org stream (`/ws/agent-org/<id>`) | REQ-005 ("works on a live and on a stopped run (restoring it as a sent message does)"); REQ-009 ("standalone, Team member or Org unit; live or stopped"); design-spec.md:51 ("restores the run like a message") and :286 (Org `CONTINUE_TURN` gets the admission and restore of its `SEND_MESSAGE`) |
| F-2 (API-13b) | SC-07: the user looks at a stopped Org's tree after a restart, and a unit whose latest turn failed reads Error | opening the Org's runs in the run tree, with no Org stream opened | REQ-004 ("everywhere the run's status shows … team member rows, whether the run is live or stopped, and after a server restart"); design-spec carrier table row "Org unit rows (`org-view-composition.ts:46`)" |

### F-1: a stopped Org's unit cannot be continued — origin: implementation defect, and an earlier review gap of mine

The forward path:
1. `agent-org-stream-handler.ts:250-256` restores the Org container only (`getActive ?? restoreForInput`).
2. It then resolves the unit's memory dir and calls `continuation.continueTurn`.
3. The claim succeeds; since CR-001, the claim reads the handler's folder.
4. The continuation then posts through `LiveAgentRoots` (`live-agent-roots.ts:33,42`), which needs `roots.placeOf(agentRunId)`, a live root holding the agent.
5. An Org container claims no unit agent (`compositions/live-agent-root-of.ts`, `case "agent_org": return null`), and a stopped Org's unit roots are not restored by the container restore.
6. So `postNotice` answers `{accepted:false, reason:"no live run on this node holds the agent"}`, giving `not_accepted`. `switchAgentRuntime` answers `failed` with the same reason, giving `switch_refused`.
7. The claim is released, so Continue stays offered and always fails.

This matches the observed outcomes exactly.

A typed message does restore the unit's root: `LiveAgentOrgContainer.executeAgentCommandWithExecutionKind` (`live-agent-org-container.ts:84-97`) calls `roots.agent(unit.run.rootRunId, restore)` / `roots.team(…, restore)` with `restore = command.kind === "post_message"`. Continue has no such step. TFC-04g (a typed message starts the units) and TFC-04c (a running Org) pass, which confirms this.

Why a stopped Team passes (TFC-02, TFC-03): the Team root is itself the live root that `placeOf` finds for its members, and `RootTeamRun.executeAgentCommand` starts a member on its first input.

Classification:
- **`Local Fix`, implementation.** The design names the step ("the admission and restore of their `SEND_MESSAGE`"). The owner exists: the Org container already restores a unit root for an input. The Continue path skips it.
- Proportionate fix: before `continueTurn`, restore the target's unit root through the container, the same restore a `post_message` does. For example, the container exposes the unit-root restore it already has (`roots.agent/team(…, true)`) for one agent, and the handler calls it after `restoreForInput` and before `memberMemoryDir`.
- After the restore, `placeOf` finds the unit's own Agent or Team root, as in the running-Org control TFC-04c.
- The suite's five cases are the regression check. A unit test of the Org handler should use real `LiveAgentRoots` over a stopped Org. The current handler test fakes `roots.postNotice`, so it could not see this (`agent-org-stream-handler.test.ts:224-228`).

Review gap:
- **This was detectable in source review, and I missed it.** In CRR-001 I noted that `liveAgentRootOf` returns null for an Org and that the Org handler had the same gap as the Team's. My CR-001 offered two fixes: pass the handler's folder, or make the member ready first.
- The fix chose the first. That repairs the claim, but on the Org path the post and the switch still need a live unit root.
- In CRR-002 I verified only the claim on the Org path. I did not trace `postNotice` / `switchAgentRuntime` through `LiveAgentRoots.placeOf` for a stopped Org. I also accepted a handler test whose roots are fakes as proof.
- CR-001's Org part is therefore reopened as **CR-006** (below).

### F-2: a stopped Org's rows never read Error — origin: design impact (the planned carrier is not the one the rows read)

The forward path:
1. The web builds the Org tree's rows from GraphQL `runTree(kind:"agent_org")`. Every row's `openTarget.runKind` is `agent_org`, so `runTreeStore.statusRunsOf` holds only the Org run in the run-status feed (`stores/runTreeStore.ts:37,160`).
2. Row status words come from `runStatusStore.turnFailed` / statuses by `statusIds` (`runStatusStore.ts:51`).
3. For a stopped Org, the feed enumerates `RunStatusSources.agentsOf(root)`. That ends in `RunOwnAgentsReader.partsOf`, which returns `agents: []` for `agent_org` (`run-history/store/run-own-agents-reader.ts:82-85`: "An Org container hosts no agent"; unchanged by this ticket).
4. So `answers` is empty and nothing registered gives `answer = "not_found"` (`run-status-service.ts:243-249`). No agent answer exists to carry `lastTurnFailed`, and every row reads not-Error.
5. Evidence: TFC-04b `snapshots[0]` has `answer:"not_found"`, `agents:[]`, `lastTurnFailed:false`, and `shownFailed:false` on all four rows.

Why it is the design's:
- The carrier table assigns Org unit rows to `org-view-composition.ts:46`. That is the Org *view* composition, and it does compute `lastTurnFailed` for units that are not live (`offline(agentRunId, memoryDir)`).
- It only feeds the Org's own stream, while a container is composed: a running Org, or an Org view that was opened. It does not feed the run tree's rows of a stopped Org, which read the run-status feed.
- The feed row of the same table assumes `agentsOf(root)` lists the run's agents, which is not true for an Org container.
- No owner was chosen for "a stopped Org's unit agents in the feed". Choosing one changes a pre-existing census rule (an Org container hosts no agent; its units' agents are their own runs'). The options include listing the container's units' agents for `agent_org` in `agentsOf`, or holding each unit's own run from the Org rows. That rule decision is the Solution Designer's.

Classification:
- **`Design Impact`, Solution Designer.** Revise the carrier for a stopped Org's unit rows, then implement both sides.
- Recorded as **CR-007**.
- Not detected in CRR-001/CRR-002. I reviewed the carriers against the design's table and did not trace the web's Org-row reader to its feed census. It was detectable only by questioning the design's carrier choice, so it is primarily a design gap.

### Out-of-scope failure confirmed: FU-007 (API-21)

The `agy-failure-transport` Team/Org scope cases wait for a member's `ERROR` on the root stream. autobyteus-688 C-6 (`809acffadb`) removed that, and that commit is on the base `5fb7eccc55` (`git merge-base --is-ancestor`). This ticket does not change that test file or root-stream event forwarding. It is pre-existing and unrelated, correctly recorded by API/E2E as FU-007 and already sent. No action here.

### Affected findings

- **CR-006**
  - Severity / category: `High`, category 1 (reopens CR-001's Org part).
  - Protects: REQ-005, REQ-009, UC-004, UC-005, UC-013, AC-012, AC-013.
  - Problem: a stopped Org's unit cannot be continued or switched-and-continued. The Org `CONTINUE_TURN` path restores the container but not the target's unit root, so `LiveAgentRoots` finds no live root.
  - Evidence: F-1 above.
  - Required action: restore the unit root as `post_message` does, before the continuation. Add a handler-level test with real `LiveAgentRoots` over a stopped Org. TFC-04/04d/04e/04f must pass unedited.
  - Classification / owner: `Local Fix`, implementation.
- **CR-007**
  - Severity / category: `High`, category 1.
  - Protects: REQ-004, UC-007, AC-002, AC-003 on an Org.
  - Problem: a stopped Org's unit rows never read Error. The design's carrier for Org rows (the Org view composition) is not what the run tree reads, and the run-status feed lists no agents for a stopped Org.
  - Evidence: F-2 above.
  - Required action: the Solution Designer chooses the carrier and owner for a stopped Org's unit agents in the feed (or another row source) and records it in the design; then implementation. TFC-04b must pass unedited.
  - Classification / owner: `Design Impact`, Solution Designer.

Score rationale: not re-scored in a failure-origin round. Category 1 of CRR-002's scorecard is no longer 10: it now carries two open `High` findings (CR-006, CR-007). The next implementation review re-scores it.

### Design-level root cause of the recurring Continue bugs (CR-008, added in CRR-004)

Three Continue bugs have now come from one structure:
- CR-001: a Team member that has not started cannot be claimed.
- CR-006: a stopped Org's unit is not restored.
- The UC-004/UC-013 for an Org unit through Model Routing's lookup.

Each is a place where the Continue path did not do what the message path for the same kind of run already does. That is an ownership problem, not three unrelated slips.

The structure:

1. **"Admit and restore the run that takes this input" has two owners.**
   - The message path owns it per kind of run, and it is proven for every kind:
     - agent: `inputRefusal` + `resolveRootAndEnsureAgent`
     - Team: `postToMember` (`agent-team-stream-handler.ts:277-`: closed-Task and restore refusals, `restoreForInput`, then the Team root's `executeAgentCommand`, which starts a member on its first input)
     - Org: `restoreForInput`, then `LiveAgentOrgContainer.executeAgentCommandWithExecutionKind(post_message)`, which restores the unit root (`live-agent-org-container.ts:84-97`)
   - Continue copies these steps by hand in three more places: `continue-turn-command.ts:31-38`, `agent-team-stream-handler.ts:253-273` and `agent-org-stream-handler.ts:244-256`. Each copy drifted:
     - the Team copy never readied the member (CR-001)
     - the Org copy never restored the unit (CR-006)
2. **"Reach the agent and post or switch" goes through a different lookup than the one the restore served.**
   - `FailedTurnContinuation` posts and switches through `LiveAgentRoots` (`placeOf` in the global active-root directory).
   - `LiveAgentRoots` was built for Model Routing (`RunRuntimeSwitcher`, autobyteus-646), whose event comes from a live run.
   - The user's Continue targets stopped runs too, so the lookup's premise ("the agent is held by a live root") does not hold. It works for a Team only because the restored Team root happens to be the root that `placeOf` finds. For an Org, the container holds no unit (`liveAgentRootOf`: `agent_org → null`).
   - So the step that restores and the step that delivers are owned by different objects that do not know about each other.

Consequence: every kind of run, and every future kind, needs its own hand-written restore that matches what the delivery lookup expects. Each mismatch is a High bug found only on a real stack. Unit tests fake the lookup (`roots.postNotice`), so they cannot see it.

Direction (the decision is the Solution Designer's):
- Give "admit, restore and deliver an input to agent X of this root" one owner per root kind: the one the message path already uses. The continuation keeps its rules (claim, notice text, switch-then-post order, `markContinued` / `release`).
- Deliver through the restored root the handler already holds (for example, a port bound to that root for this one agent: `postNotice`, `switchAgentRuntime`), not through a second global live lookup.
- For an Org, the container would answer for a unit (restore it as `post_message` does, then post or switch in that unit's root).
- `LiveAgentRoots` stays Model Routing's, for live runs.
- This removes CR-006 by construction, instead of adding a fourth hand-written restore. Fixing CR-006 alone in the handler would be a fix layered on the earlier fix (the patch-on-patch check).

Classification:
- **CR-008: `Design Impact`, Solution Designer.** It is a second owner for a decision and a coordination policy split across callers (category 4, `Medium` by the scorecard rules; its consequences, CR-001 and CR-006, were each `High` in category 1).
- **CR-006 should be resolved through CR-008's design, not patched separately.**

The same shape shows in CR-007:
- The question "which agents does this run have, and is each one's failure open" is answered separately by each status carrier, each with its own agent census and memory-directory resolution.
- The run-status feed's census, built for liveness ("an Org container hosts no agent"), was reused for the failure flag, whose premise differs.
- When the Solution Designer decides CR-007, the same question applies: one owner for "the agents of a run, and their failure flags", that the carriers read, rather than one more carrier-specific fix.

### Routing

- One recipient: `/solution_designer` (rule: Design Impact). CR-007 needs a design decision first.
- CR-006 is no longer a separate Local Fix. It is resolved through CR-008's design (one owner for admit, restore and deliver per root kind), in the same round as CR-007's decision.
- After the fix: implementation review (targeted, CR-006 and CR-007), then an API/E2E rerun of the built-server suite, then the planned next-round checks.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none (unchanged from CRR-001).

## Review Scope

- Changed implementation and behavior reviewed (round 2 delta):
  - CR-001: `TurnFailureClaims.claim(runId, turnId, memoryDir)` now gets the directory from `FailedTurnContinuation.continueTurn(input.memoryDir)`. The three handlers resolve that directory: the standalone run's config, `RootTeamRun.memberMemoryDirOf`, and the Org's `memberMemoryDir`. Each answers `not_continuable` when the directory is null.
  - CR-002 / SR-012: `failed-turn-continuation.ts` moved to `agent-collaboration/execution/services/`. `AgentRun.lastTurnFailedOf` reads its own lifecycle state and no longer imports the reader.
  - CR-003: imports merged in `root-team-run.ts`.
  - CR-004: removals.
  - CR-005: the `pending` watcher in `TurnFailureSegment.vue` was removed; the spec was corrected and a new case added.
- Files / areas reviewed: the files above; their tests (`turn-failure-claims.test.ts`, `failed-turn-continuation.test.ts`, `agent-run.test.ts`, `agent-team-stream-handler.test.ts`, `agent-org-stream-handler.test.ts`, `continue-notice.test.ts`, `tests/helpers/turn-failure-fakes.ts`, `TurnFailureSegment.spec.ts`); the module graph; docs for the stale continuation path.
- Round 1 scope (CRR-001, Full Review), carried for unaffected areas:
  - the writer and reader in autobyteus-ts and the server
  - the SR-010 walk rows
  - native order
  - replay
  - the Model Routing claim
  - the preface rule
  - the web fold, status display and picker
- Explicit exclusions: generated GraphQL and contract `dist` files; locale catalogs beyond the keys the card uses; the web demo's scripted refusal (demo-only data).

## Use Cases And Behavior Basis

- Approved requirements basis understood: unchanged from CRR-001.
- Design spec's use cases and production paths verified against the implementation: DS-007 retraced after the fix:
  - Team: `continueMemberTurn` → restore root → `memberMemoryDirOf` → `continueTurn` → `claim(…, memoryDir)` → `turnFailureStateOf(memoryDir)`. No recorder state is needed.
  - Org: the same, through `memberMemoryDir`.
  - Standalone: unchanged.
  - `claimOpen` (Model Routing, live run) still asks the recorder, which is right for a live agent.
  - SR-012's `AgentRun` flag: `offline` → `openTurnFailureId !== null`; otherwise `status === "error"`. `openFailureTurnId` is set by the failure (`declareTurnFailure`), restored at attach (`restoreOpenTurnFailure`), and cleared when a newer turn starts (`agent-turn-lifecycle-state.ts:365-368`).
- Design review report and round confirmed: `ARCH-REV-009` Pass on `SR-012`.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none. ARCH-REV-009 names one possible difference: `AgentRun`'s offline frame and the not-live carriers can disagree only for a turn stopped before it wrote any record. It is recorded under Residual Risks.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001, UC-002 | Confirmed (carried from CRR-001) | — | — |
| UC-003 | Confirmed (carried) | — | — |
| UC-004, UC-005 | Confirmed | standalone: `continue-turn-command.ts` → `activated.run.config.memoryDir`. Team: `agent-team-stream-handler.ts:265-273` (`memberMemoryDirOf`, null → `NOT_CONTINUABLE`). Org: `agent-org-stream-handler.ts:250-256`. Claim: `turn-failure-claims.ts` `claim(runId, turnId, memoryDir)`. Tests through the real claim with nothing attached to the recorder: `agent-team-stream-handler.test.ts` and `agent-org-stream-handler.test.ts` (second click `already_continued`, `postNotice` once, recorder still unattached), and `turn-failure-claims.test.ts` | — |
| UC-007 (Error status) | Confirmed | `AgentRun.lastTurnFailedOf` (`agent-run.ts:213`), from lifecycle state; `agent-run.test.ts` three new cases | — |
| UC-009, UC-010 | Confirmed (carried) | `claimOpen` unchanged | — |
| UC-011, UC-012 | Confirmed (carried) | — | — |
| UC-013 | Confirmed | continuation unchanged apart from the directory source. Web: the form closes only through `watch(open)` (accept → `continued`) or Cancel (`TurnFailureSegment.vue:141-150`). `TurnFailureSegment.spec.ts` asserts that the form stays open on `switch_refused`, with the buttons enabled and a resubmit possible, and closes on accept and on Cancel | — |
| UC-014, UC-015 | Confirmed (carried) | — | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Entry Surface | Shape | Forward Production Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-01 | REQ-005, REQ-009, UC-004, UC-005, UC-013, AC-012 (b), AC-013 | User | the user | continue a Team member's failed turn after the Team was stopped or the server restarted (PRB-002) | card Continue / Switch and continue in the Team view | Normal | `CONTINUE_TURN` → `continueMemberTurn` → `restoreForInput` → `memberMemoryDirOf` → `continueTurn` → `claim(…, memoryDir)` | the turn continues | REQ-005, REQ-009; PRB-002 | Supported Normal Scenario | Use (now passes) |
| SC-02 | REQ-009, UC-013; UI spec UXJ-005, TR-008, VIS-014 | User | the user | pick another model after a refused switch | Switch form | Normal | `switch_refused` → `pending = null` → the form stays | refusal line, form open | TR-008 | Supported Normal Scenario | Use (now passes) |
| SC-03 | SR-012 Dependency Rules (design-spec "SR-012 revision") | Contract | — | `turn-failures` is a leaf: it imports only `agent-execution/domain`, `agent-execution/input` and autobyteus-ts; no new two-way pair | — | — | module graph | no new pair | design-spec SR-012 | Contract | Use (now passes) |
| SC-04 | the `>500` source limit | Contract | — | — | — | — | — | ≤ 500 | skill rule | Contract | Use (now passes) |
| SC-05 | DESIGN.md rule 11, Principle 17 | Contract | — | no dead code in touched files | — | — | — | — | DESIGN.md | Contract | Use (now passes) |

### Candidate Finding And Mechanism Gate

CRR-001's candidates C-01..C-12 keep their dispositions; C-01..C-05 are now resolved (see the revision record). New candidates for this round:

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-13 | `agent-execution/turn-failures` still belongs to the depth-2 strongly connected component (240 → 241 modules) | SC-03 | — | Its only outgoing edges go down to `agent-execution/domain` and `agent-execution/input` (constants, notice text, input types), and both were already in the base component. So any module that imports `domain` and is imported from inside the component joins it. No new two-way pair, and no edge goes back up from the leaf | `evidence/code-review/CRR-002-module-graph-result.txt` | Reject | Follow-up (FU-005, already recorded) | A kept cycle that the leaf only touches through existing base edges. SR-012 and ARCH-REV-009 (design-review-report "Kept cycle (FU-005, not a finding)") record it, and the reason holds |
| C-14 | `AgentRun`'s offline flag (lifecycle state) and the not-live carriers (trace reader) can differ for a turn stopped before it wrote any record | SR-012 | — | named and accepted by ARCH-REV-009 | design-review-report | Reject | — | Recorded residual whose reason holds |
| C-15 | `openTurnFailureId` kept, against CR-004's original list | SC-05 | — | it now has a production reader, `agent-run.ts:213` | grep | Reject | — | No longer dead |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | CR-001 and CR-005 resolved (Use Cases table). The rest carries from CRR-001 | — |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass | TR-008 / UXJ-005 / VIS-014 hold (`TurnFailureSegment.vue:141-150`; spec; IMP-42 screenshot named in the handoff) | — |
| Data contract followed | 2 | Pass (carried from CRR-001; no shape changed) | — | — |
| Persisted-data transition decision followed | 2 | Pass (carried) | — | — |
| Reusable owned structures | 2 | Pass (carried) | — | — |
| Shared-structure tightness | 2 | Pass (carried) | — | — |
| Data-flow spine preserved | 3 | Pass | DS-007 order unchanged: handler → continuation → claim → switch/post → `markContinued`. Only the directory's source moved to the handler, which already resolves it as part of admission | — |
| Off-spine concern clarity | 3 | Pass (carried) | — | — |
| Task design health | 4 | Pass (carried) | — | — |
| Ownership boundary preservation | 4 | Pass | one source for the run's memory directory along the continuation (`continueTurn` input), read by both the claim and `turnFailureOf`. `AgentRun` reads only its own lifecycle state | — |
| Existing capability reuse | 4 | Pass (carried) | — | — |
| Repeated coordination ownership | 4 | Pass (carried) | — | — |
| No unjustified duplication | 4 | Pass (carried) | — | — |
| Empty indirection | 4 | Pass (carried) | — | — |
| Authoritative Boundary Rule | 4 | Pass | the handlers call `FailedTurnContinuation` only; none reaches the claims or the recorder | — |
| Dependency graph check | 5 | Pass — deviation recorded, reason holds | AST module graph, base `5fb7eccc55` vs HEAD (type-only and dynamic imports counted). Depth 1: pairs 82 → 82, SCC 88 → 88. Depth 2: pairs 114 → 114, no new pair. `turn-failures` imports only `domain` and `input` (SR-012 leaf rule). The one-module growth of the depth-2 component is the kept cycle recorded in SR-012 / ARCH-REV-009 / FU-005 (C-13). Evidence: `evidence/code-review/CRR-002-module-graph-result.txt`, `CRR-002-module-pairs-and-cycles.cjs` | — |
| Visible dependencies | 5 | Pass | `FailedTurnContinuation` deps are `{claims, roots}`, passed in | — |
| Interface clarity | 6 | Pass | `claim(runId, turnId, memoryDir)`: one subject, whose location the caller resolved; `claimOpen(runId)` for the live, turn-less case | — |
| Separation of concerns / file responsibility | 7 | Pass | `root-team-run.ts` 500 | — |
| File placement | 7 | Pass | the continuation sits with `LiveAgentRoots` in `agent-collaboration/execution/services`; the reader, claims and notice form the leaf `agent-execution/turn-failures` (SR-012) | — |
| Flat-vs-over-split | 7 | Pass (carried) | — | — |
| Naming | 8 | Pass | `lastTurnFailedOf`, `continuationOverUnattachedRecorder` read as their responsibility | — |
| Patch-on-patch | 9 | Pass | the fix removes the second source instead of adding a fallback (no `memoryDirOf ?? …`) | — |
| Test scenarios clear and requirement-aligned | 11 | Pass | real claim over an unattached recorder at the handler level for both Team and Org. The corrected TR-008 case plus an accept/Cancel case. Mutations M13..M15 are recorded as caught (IMP-44) | — |
| Test fixtures reusable / coherent | 11 | Pass | `continuationOverUnattachedRecorder` in the shared `turn-failure-fakes.ts`, beside `RunTraceFixture` | — |
| No stale / compat-only tests | 11 | Pass | the stale `getRunDir` mock was removed from `local-memory-run-view-projection-provider.test.ts` | — |
| API/E2E readiness | 11 | Pass | real-stack Team-member Continue (AC-012 b / AC-016 b, PRB-002) and the two-client races (AC-008, AC-015) are ready for API/E2E | — |

## Source File Size And Structure Audit (If Applicable)

Effective lines are non-empty lines (`grep -cv '^\s*$'`). Only the files the round-2 delta changed are listed; the rest carry from CRR-001.

| Source File | Before (base) | After | `>500` Check | `>220` Delta | SoC | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/agent-team-execution/domain/root-team-run.ts` | 500 | 500 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/domain/agent-run.ts` | 472 | 480 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-collaboration/execution/services/failed-turn-continuation.ts` | 0 (moved) | 90 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/agent-execution/turn-failures/turn-failure-claims.ts` | 0 | 74 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/projects/services/project-task-service.ts` | 469 | 474 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/components/conversation/segments/TurnFailureSegment.vue` | 0 | 139 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | carried |
| No legacy old-behavior retention in changed scope | Pass | carried |
| Dead code removed in the touched files and modules | Pass | CR-004 resolved: `failureOf?`, `AgentMemoryService.getRunDir` and the `TaskRootStatus` import were removed; `openTurnFailureId` now has a production reader (C-15) |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None. The CRR-001 items were resolved in `e95b0a074d`.

## Docs-Impact Verdict

- Docs impact: `Yes`, done.
- Why: `agent_execution.md` (the recorder attaches to native runs for the failure record) and `run_events.md` (the continuation's new location; the not-live carrier wording) were updated. No live doc names the old `agent-execution/turn-failures/failed-turn-continuation` path (`git grep`; only the historical design case in `docs/design-cases.md:627` quotes it, as history).
- Files or areas likely affected: none further.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| ARCH-REV-001..009 premises | Confirmed | — |

None new.

## Review Scorecard (Mandatory)

This is CRR-002's scorecard. CRR-003/CRR-004 (failure-origin) do not re-score it, but category 1 now carries CR-006 and CR-007, and category 4 carries CR-008, so those 10s no longer stand.

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — (CR-001, CR-005 resolved) |
| 2 | Data Contract And Data-Model Tightness | 10 (carried from CRR-001) | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — (CR-002 resolved) |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — (CR-003 resolved) |
| 8 | Naming Quality And Local Readability | 10 (carried) | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 (carried) | — |
| 10 | Cleanup Completeness | 10 | — (CR-004 resolved) |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 10 / 10. No open finding.

## Findings

- Open:
  - CR-006 (`High`, cat 1): to be resolved through CR-008.
  - CR-007 (`High`, cat 1, `Design Impact`, Solution Designer).
  - CR-008 (`Medium`, cat 4, `Design Impact`, Solution Designer): the recurring Continue bugs' root cause, a second owner for admitting, restoring and delivering an input.
  - See the failure-origin section above.
- CR-001..CR-005: resolved (CRR-002). CR-006 reopens the Org part of CR-001's scenario.

## Follow-ups

- Follow-ups this review added: None. CRR-003 confirms FU-007, which API/E2E added, as pre-existing.
- Kept: `FU-005` (kept module cycles, now also holding the leaf's membership of the depth-2 component, C-13); `FU-006` (mobile-demo crawl on the base; recorded on autobyteus-16 per `a10128e8e6`).

## Classification

- CRR-004: `Design Impact` (CR-007, CR-008). CR-006 is resolved through CR-008.

## Recommended Recipient

- CRR-004: `/solution_designer` (Design Impact CR-007 and CR-008; CR-006 resolved through CR-008).
- CRR-002's routing (to API/E2E) is superseded.

Routing note: after the fixes, the work returns to implementation review, then to an API/E2E rerun.

## Residual Risks

- ARCH-REV-009's named difference: `AgentRun`'s offline frame and the not-live carriers can disagree only for a turn that started and was stopped before it wrote any record.
- Team-member and Org-unit Continue after a stop or restart is proven at the handler level through the real claim, not yet on a built server. API/E2E should run PRB-002 / AC-012 (b) / AC-016 (b) on a real stack, including a member that has not started since a restart.
- Carried from CRR-001:
  - the R-18 refusal text after a restart (accepted in SR-011)
  - the native record's `seq`
  - the journal line
  - Team snapshot tail reads, not measured on a large Team
- Not run by implementation (left to API/E2E): the two-client Continue/Switch race (AC-008, AC-015); real Codex and Claude; a native run through a built server; UL-16 live router; `test:electron` and `mobile-shell`; a real phone.

## Latest Authoritative Result

- Review Decision: `Fail` (failure-origin review of API-REV-001 confirmed both failures)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass` (SC-06, SC-07 are supported normal scenarios)
- Material-Premise Gate: `Pass`
- Score: not re-scored in a failure-origin round. Category 1 now has open `High` findings CR-006 and CR-007; category 4 has open `Medium` finding CR-008. The next implementation review re-scores.
- Failure Origin:
  - F-1 (API-13): implementation defect plus an earlier review gap (CR-006). Its root cause is a design ownership problem shared with CR-001 (CR-008, `Design Impact`).
  - F-2 (API-13b): design impact (CR-007, `Design Impact`).
  - API-21: pre-existing and unrelated (FU-007).
- Recommended Recipient: `/solution_designer`
- Notes: the API/E2E tests are valid and must not be edited; the other 13 built-server cases pass. The CRR-002 implementation-review content above is kept as the last full source review.
