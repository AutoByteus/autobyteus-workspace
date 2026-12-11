# Code Review Report — autobyteus-83 `turn-failure-error-and-continue`

## CRR-008 — Targeted Delta Review of IR-006 (latest authoritative result)

- Review Entry Point: `Implementation Review`, round 7. Scope: `Targeted Delta Review` of `51558b35a8..84c86ccc0f` (product code).
  - It touches only CR-010's switch and catalog, CR-011's phone hold, and DEC-021's two Org rows: 7 source files, plus tests.
  - No wire or stored shape changed.
  - The API/E2E tests are untouched (`git diff 8001605b71 HEAD -- */tests/e2e` is empty).
- Trigger:
  - `IR-006`, answering CRR-007's CR-010 and CR-011, on `SR-015` with `DEC-021 (B)` and `ARCH-REV-013` Pass.
  - HEAD `392a0f1877`; product code `84c86ccc0f`.
- Classification: Large / High (unchanged). Result: **`Pass`, 10/10**, with no `Low` findings.

### CR-010: resolved. I traced the switch into `plan()` and the commit for each kind of root.

- **Who answers "this run exists and is not archived":** `AgentRunHistoryCatalogService.standingOf` (`agent-run-history-catalog-service.ts:124-133`).
  - A run with its own admitted row → that row.
  - Otherwise, a run whose metadata has `containedIn` → its Org's row from `AgentOrgRunHistoryCatalogService.getCatalogRow` (admitted only; `archivedAt` means archived).
  - Otherwise → `absent`.
- **One answer, used in both places:** `plan()` (`standalone-in-place-runtime-switch.ts:92-95`) and `commitRunRuntimeSwitch` (`cataloged` and `archived` from the same answer).
- **No deadlock in the commit queue:** `standingOf` → `getCatalogRow` → `ensureInitialized` (an index read) + `readiness.awaitReady` (its own package index). Neither enters `enqueueValue`, so computing it inside the commit's queue cannot re-enter. The "no deadlock" test and mutation M35 back this.
- **Wiring:**
  - Production: the one agent catalog that the lifecycle (`process-run-supervisor.ts:287-291`) and so the switch use is built with `orgCatalog: () => agentOrgRunHistoryCatalogService`. The function is called only at use, after line 338 has built the Org catalog.
  - The other `new AgentRunHistoryCatalogService(` defaults (resume config, history, memory explorer, folder discovery, provisioning, run service) never call `standingOf` or the commit, so their "absent" answer for a unit is unreachable.
- **Each kind of root:**
  - Standalone run: its own row, as before.
  - Org agent unit: the Org's row. This was TFC-04h and TFC-04k.
  - Team member: `TeamMemberRuntimeSwitch`, unchanged.
  - A person's Settings save (`StandaloneStoppedRunSelectionUpdater`): keeps its own `getCatalogRow` plan, so it never commits for a unit and its behavior is unchanged.
- **Narrower commit check:** the commit now uses the *admitted* row, where it used the raw `state.rows`. Both callers' plans already required admission, so only a race in package admission could tell the two apart.
- **Test without doubles on the chain:** `tests/unit/standalone-agent-run-root/org-unit-runtime-switch.test.ts` runs the real root → real lifecycle → real switch → real catalog `standingOf` → real metadata store. Only the Org's index store and package readiness are fixtures. It covers a stopped unit, a live unit (stopped quietly first), an archived Org, an Org with no row, a run in no Org, and that the unit stays out of the top-level history. This answers my CRR-007 gap: no double of `root.switchAgentRuntime`.
- **Scope decision by the Solution Designer:** fixing the shared switch also turns on Model Routing's switch for Org agent units, under 646 DEC-003's approved scope (SR-015). The implementer's usage-limit suite has no Org-unit case, so API/E2E covers it next.

### CR-011: resolved

- `useMobileRunTree.ts:54-56` holds every shown top-level entry's run with `useHeldRunStates(() => runListStore.shownEntries.map(treeRefOf))`, the desktop row's rule.
- Holding a run that a shown tree also holds is safe: `RunStatusFeed.hold` counts holders per run (`runStatusFeed.ts:42, 65-94`), so releasing the tree does not drop the entry's state.
- `useMobileRunTreeHolds.spec.ts` checks that a folded Team and an Org are held without reading their tree, and that a run leaving the list is released.

### DEC-021 (B): the Org row reads Error, as designed

- `displayedRootRunStatus` is now the one rule for the Team and Org rows (`workspaceHistoryTeamBranchStatus.ts`): `teamRunStatus` and `agentOrgRunShowsError` both apply `displayedTeamStatus` to the root's held state.
- Desktop: `RunListRow.vue`'s Org dot.
- Phone: `topLevelRow`'s Org status reads Error when it holds, otherwise Running or Stopped by liveness, as before.
- Localized: `workspace.agentOrg.history.error` in en and zh-CN.
- Specs cover stopped with and without a failure, live working vs only-failed vs idle, and no answer yet.

### Structure

| Check | Result | Evidence |
| --- | --- | --- |
| Ownership (cat 4) | Pass | One answer for standing, used in `plan()` and the commit. A contained unit's standing comes from its owner, the Org. One hold rule for every listed run on both surfaces. One display rule for Team and Org rows |
| Dependencies (cat 5) | Pass | `OrgRowLookup` is a structural type local to the catalog, so `run-history` imports nothing new; the supervisor already built both. IMP-72: depth 1 82/82, depth 2 114/114, no new two-way pair |
| Sizes | Pass, under pressure | Non-empty lines: catalog 474 → 495, supervisor 499 → 498, switch 95, `RunListRow.vue` 262, the rest ≤ 164. Both files near 500: the next addition to either must go to a properly owned file |
| Dead code / legacy | Pass | `teamRunStatus`'s body moved into the shared helper; no leftovers |
| Tests (cat 11) | Pass | Real-chain switch test; hold and Org-row specs; mutations M30..M40, 11/11 caught (IMP-69). Built server: TFC suite unedited, 23 passed and 2 gated skips, TFC-04h and 04k included (IMP-73); MSP-83-1..6 unedited, all Pass (IMP-74). I did not rerun them |

Scorecard: every category 10. Overall 10/10.

### Residual risks (for API/E2E)

- Model Routing on an Org agent unit, now on: no built-server case yet.
- MSP-83-3 records the Org row but does not assert it; under DEC-021 it should now assert Error.
- No browser check yet of the desktop Org row with a failed unit (only `RunListRow.org.spec.ts`).
- The Definitions view's third Org row is FU-018.
- `projectRunsStore.spec.ts` sometimes fails and sometimes passes; it is FU-019, not this change.
- `origin/personal` has moved to `39125aaa9d`. Delivery merges it.

### CRR-007 status

CRR-007's findings CR-010 and CR-011 are resolved by CRR-008. Its analysis below is kept as history.

---

## CRR-007 — Failure-Origin Review of API-REV-002 (superseded by CRR-008)

CRR-008 above is the latest result. The implementation-review sections further down are CRR-006's (the last full source review, Pass 10/10). CRR-007 supersedes them where it names a finding.

### Failure Context

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API/E2E `API-REV-002`, Fail. Tested product source `5515538c62`; API/E2E's tests are in `8001605b71` and its documents in `51558b35a8`.
- Classification: Large / High, Reviewed route.
- Inputs read: `api-e2e-execution-coverage-report.md`, `evidence/API-13-org-direct-unit-switch-refused-round2.txt`, the API-10 round-2 log, `evidence/API-30-msp83-final.json`, the requirements (REQ-004, REQ-009, UC-013), and the design (SR-008 walk lines 748/772/783, SR-014 walk line 1141).

| Case | Approved behavior | Observed | Scenario valid? |
| --- | --- | --- | --- |
| API-13f TFC-04h (stopped Org, no restart) and TFC-04k (running Org): an Org's direct agent unit, Switch and continue | `accepted`: a continue turn on the new runtime. REQ-009: "switches the run (standalone, Team member or Org unit; live or stopped)"; UC-013; SR-014 walk: "Stopped Org, agent unit … accepted; switch on that unit root" | `switch_refused`, "the run's record was not found" | Yes: Supported Normal Scenario. The card on an Org unit offers Switch model (REQ-009) |
| API-30b MSP-83-2: the phone's collapsed Team row of a Team whose member failed | Error, live and after stop and restart. REQ-004; design line 783 ("Phone, collapsed Team row … Error: the feed's `RunState.lastTurnFailed` → `teamRunStatus`"); line 748 calls it "the user's own case" | Stopped (`offline`) in every state, even while the Team is live and idle | Yes: Supported Normal Scenario |
| Org's own row reads Running/Stopped while its unit reads Error (MSP-83-3) | Ambiguous. SR-013 says "the Org row reads Error" and "the web does not change" | Phone `topLevelRow` uses `entry.isActive` (`mobileRunListRows.ts:126-127`). **The desktop's Org row does the same** (`RunListRow.vue:39`), so phone and desktop agree | For the Solution Designer (API/E2E already sent it); not a code finding |

### CR-010 — An Org's direct agent unit can never be switched in place (High, category 1; Design Impact)

- **Cause, from the code:**
  1. An Org's agent unit is a `StandaloneAgentRunRoot`, so its switch runs the standalone lifecycle's `StandaloneInPlaceRuntimeSwitch`.
  2. `plan()` requires a row in the agent catalog: `getCatalogRow(agentRunId)`, `standalone-in-place-runtime-switch.ts:92-93`. That row exists only for an admitted top-level run (`agent-run-history-catalog-service.ts:106-110`).
  3. A contained unit never gets one: "A unit of an Org container is listed under its Org, never as a top-level run (contract §8): no history row" (`agent-run-provisioning-service.ts:135-136`).
  4. `commitRunRuntimeSwitch` would refuse it as well (`cataloged: Boolean(row)` → `not_found`, `agent-run-runtime-switch-commit.ts:57`).
  5. So every Org agent unit's in-place switch answers "the run's record was not found", live or stopped. That is TFC-04h and TFC-04k exactly; the node log stays empty because the switch returns a refusal and throws nothing.
- **Controls match the cause:**
  - A plain Continue on the same unit passes (TFC-04, 04d), because posting never reads the catalog.
  - A Team unit's member switches through `TeamMemberRuntimeSwitch`, not the standalone switch, and passes (04e, 04f).
  - A delegated run is not affected: only `containedIn` skips the catalog row (`agent-run-provisioning-service.ts:136`), so it has one. API/E2E did not run that case.
  - Nothing else on the switch path refuses a contained unit: `recordRunTerminated` does nothing for a run without a row, and `recordRunStarted` already works for units (TFC-04 starts the unit).
- **Pre-existing part:**
  - The same catalog check was on the base, in `StandaloneAutomaticRuntimeSwitch.plan()` (`5fb7eccc55`, line 91), which this ticket renamed.
  - So Model Routing's usage-limit switch of an Org agent unit has been refused since autobyteus-646, although the class comment says "Every run the node runs may switch this way".
  - This ticket's requirement (REQ-009, Org unit) depends on that switch, so it is this ticket's problem, not a follow-up (ticket-scope: a pre-existing problem that blocks an in-scope acceptance criterion).
- **Why Design Impact and not a Local Fix:**
  1. The approved design (SR-014 walk line 1141) asserts "switch on that unit root" without the switch's catalog premise. The path it describes does not exist.
  2. The fix must decide who answers "this run exists and is not archived" for a contained unit. A natural choice is the owning Org's catalog row (`containedIn.orgRunId`). That choice sets the switch's checks and the commit primitive's `cataloged` gate, which is a run-history ownership rule.
  3. Fixing the shared switch also turns Model Routing on for Org agent units, which has been refused since 646. That is a behavior change to a feature outside this ticket's Scope Guardrail, and it needs the owner's decision.
- **The recurring cause (the user's standing rule):**
  - Three of the four defects since CRR-002 happened on an Org's agent unit: CR-006 (live lookup), CR-007 (feed census) and CR-010 (catalog).
  - Each time, a service written for top-level standalone runs asks a top-level-only source, which a contained `StandaloneAgentRunRoot` is not in: the live-root lookup, the feed's run list, the agent catalog.
  - The design treats "an Org agent unit is a standalone root" as enough. For identity and history facts it is not: those belong to the Org.
  - Recommendation for the revision: a short table of every standalone service on the Continue, Switch and Status paths that reads a top-level-only source, with the contained-unit answer for each. From my reading of the code, the in-place switch is the only one left on these paths.
- **My review gap:**
  - In CRR-005 I wrote that the root's switch "handles a run with no live agent (`standalone-agent-run-root.ts:193-215`)". I traced it only to the root, not into `plan()` for a contained run.
  - I also accepted the Org handler test, which uses a double for `root.switchAgentRuntime` (`agent-org-stream-handler.test.ts:316`), the very step that fails.
  - This is the same lesson as CR-006: retrace every later step for each kind of root, and do not accept a double of the failing step.
  - It was detectable in source review.

### CR-011 — The phone never holds a collapsed Team's run state, so its row reads Stopped instead of Error (High, category 1; Local Fix, implementation, web)

- **Cause, from the code:**
  1. The phone's collapsed Team row reads `teamRunStatus(entry.team)` (`mobileRunListRows.ts:123`). That function reads `runStatus.runStateOf({kind:'agent_team'})` and falls back to `offline` when nothing is held (`workspaceHistoryTeamBranchStatus.ts:41-46`).
  2. On the phone, the only holds on `/ws/run-status` come from `trees.hold`, and only for a shown tree: a Team or an Org while it is unfolded (`useMobileRunTree.ts:59-67`; `runTreeStore.ts:121, 161`).
  3. A collapsed Team is not held, so its row has no run state and reads Stopped, live or not, failed or not. That is MSP-83-2's `collapsedIdle`, `collapsedLive` and `collapsedStopped` exactly.
  4. The desktop holds each listed run's own state per row (`RunListRow.vue:183`, `useHeldRunStates`), which is why the desktop passes.
- **Pre-existing part:** the hold rule is unchanged since the base (the ticket's diff to `useMobileRunTree.ts` touches only `statusOf` and `sources`). So the phone's collapsed live Team row read Stopped before this ticket too. It blocks REQ-004 on the surface the design names as the user's own case (lines 748, 783), so it is this ticket's problem.
- **Required action:**
  - The phone list holds each shown top-level entry's run, the same rule as the desktop's `RunListRow`: `useHeldRunStates` (or `watchHeldRuns`) over `runListStore.shownEntries`.
  - Add a unit test on the phone composable that fails without the hold. MSP-83-2 stays the end-to-end proof.
- **Why not a design finding:**
  - The design's behavior is right; only the phone's hold misses the premise it relies on (`teamRunStatus` reads a held state).
  - The fix applies the desktop's existing rule, in one file, with no new owner.
  - It is the per-surface status risk I named in my opinion after CRR-006. The proportionate answer is one hold rule for every list of runs, not a patch to this one row.
- **My review gap:** CRR-001 and CRR-002 carried the phone's statuses without tracing the collapsed Team row back to its hold. It was detectable, though the hold rule itself was not in the diff.

### Other API-REV-002 results (not this ticket's code)

- API/E2E judged these itself, and I agree:
  - LT90-E2E-003, MH-01 and RS-10 were stale assertions; API/E2E rewrote them.
  - FU-016, FU-017 and FU-007 are environment or pre-existing problems.
- The durable test changes in `8001605b71` get their test-code review after API/E2E passes. They are not judged here.
- TFC-04h and TFC-04k assert required behavior and must not be edited.

### Classification And Routing

| Finding | Severity / category | Classification | Owner |
| --- | --- | --- | --- |
| CR-010 | High, 1 | `Design Impact` (the walk's unfounded premise, the existence/archive authority for a contained run, Model Routing's Org-unit scope) | Solution Designer |
| CR-011 | High, 1 | `Local Fix` (web), blocks REQ-004 | Implementation |

- Recommended recipient: `/solution_designer`. CR-010 needs the design revision. CR-011 is a bounded implementation Local Fix and can go to implementation in the same package.
- Score impact: CRR-006's 10/10 no longer holds. Category 1 drops to 7, with two High findings. The full rescore comes in the next implementation review.
- Next:
  1. Solution Designer: SR revision (and architecture review per the route).
  2. Implementation: CR-010 and CR-011.
  3. Me: a Targeted Delta Review that traces the switch into `plan()`/`commit()` for each kind of root, with no double of the root's switch, and the phone hold.
  4. API/E2E: a rerun of TFC-04h, TFC-04k and MSP-83-2, plus Model Routing on an Org agent unit if the revision turns it on.

---

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-001..REQ-011, UC-001..UC-015, AC-001..AC-017, DEC-001..DEC-020)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`, SR-001..SR-014. SR-013 (the run-status feed's Org list) and SR-014 (Continue admits, restores and delivers through the message path's own root) are authoritative where they differ from earlier sections.
- Supplemental Task Artifacts Reviewed As Context: Product UI/UX spec (`/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md`); `follow-ups.md` (FU-001..FU-015); the API/E2E reports (`api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md`, API-REV-001)
- Relevant Solution Revision IDs: `SR-013`, `SR-014` (over `SR-001`..`SR-012`)
- Design Review Report Reviewed As Context: `design-review-report.md` (`ARCH-REV-010` Pass on SR-013; `ARCH-REV-011` Fail, then `ARCH-REV-012` Pass 10/10 on SR-014 as amended)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-001`..`ARCH-REV-012`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-004 and IR-005, Deviations 18..22, Checks Run IMP-46..IMP-62)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-004)
- Relevant Implementation Revision IDs: `IR-001`..`IR-005`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-007` is the latest (failure-origin, above). The fields below are CRR-006's: `CRR-006` (Targeted Delta Review of CR-009 over CRR-005's Full Re-Audit; the sections below are CRR-005's, updated where CR-009's fix changes them)
- Current Review Round: `6` (implementation review; CRR-003 and CRR-004 were the failure-origin round and its amendment)
- Review Scope: `Targeted Delta Review` of `2ea5768bcb..5515538c62` (CR-009's fix), over CRR-005's `Full Re-Audit` of `ab42c4f080..2ea5768bcb`
- CRR-006 scope evidence: `git diff --stat 2ea5768bcb 5515538c62` touches only `live-agent-roots.ts`, `live-agent-root-of.ts` and `live-agent-root-of.test.ts`, the files of CR-009. No shared interface or data shape changed: `LiveAgentRoot` loses a member that nothing in production called. The e2e tests are unchanged since `7b60c7b3c4`.
- Review Scope Evidence (round >1):
  - The change reshapes DS-007's spine:
    - `FailedTurnContinuation` now acts on an `AgentInputTarget`.
    - The three stream handlers changed.
  - It changes a shared interface: `continueTurn({ target, … })`.
  - It touches the Team stream's message path itself (`admitForInput`) and the run-status feed's census for Orgs.
  - It spreads to files beyond the prior findings: `live-agent-org-container.ts`, `run-own-agents-reader.ts`, `run-status-agents.ts`, `collaboration-composition.ts`, `api/websocket/index.ts`.
  - So every structural check was rerun on these server files.
  - The web, autobyteus-ts and the contract packages are unchanged since `ab42c4f080` (`git diff ab42c4f080..2ea5768bcb` touches only `autobyteus-server-ts` and `docs`). Their CRR-001/CRR-002 results carry, and the 13 built-server cases that passed in API-REV-001 exercised them.
- Trigger: CRR-005 reviewed implementation handoff `IR-004` (answering CR-006, CR-007, CR-008; product source `2ea5768bcb`). CRR-006 reviews `IR-005` (answering CR-009): HEAD `db5d6c7a56`, product source `5515538c62`, base `origin/personal` `5fb7eccc55`.
- Prior Review Round Reviewed: CRR-005 (Fail, CR-009)
- Latest Authoritative Round: `6`
- Coverage Investigation / Execution Coverage / API/E2E Revision Record: read as context for CR-006/CR-007 (API-REV-001); not a failure-origin round
- Failing Case IDs / Exact Failing Commands / Failure Evidence Paths: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none.

## Review Scope

- Changed implementation and behavior reviewed:
  - **SR-014 (CR-008, CR-006):**
    - `FailedTurnContinuation.continueTurn({ target, turnId, switchTo })` over `AgentInputTarget { agentRunId, memoryDir, postNotice, switchAgentRuntime }`, with no `LiveAgentRoots`.
    - `agentInputTargetOf` in `compositions/live-agent-root-of.ts`, sharing the per-kind post and switch code with `liveAgentRootOf`.
    - The three binders in `failed-turn-continuation-composition.ts`.
    - Admission per stream:
      - agent: `inputRefusal`, then `resolveRoot`
      - Team: one `admitForInput` for a message, its mentions and Continue
      - Org: `restoreForInput`, then `LiveAgentOrgContainer.unitRootOf(agentRunId, { restore: true })`, the one owner of a unit's root for a command, a mention and a Continue
    - `NoticePostOutcome` moved to `agent-runtime-switch-request.ts`.
  - **SR-013 (CR-007):**
    - `RunOwnAgentsReader.orgUnitAgentsOf`: the same tree parts the Org's rows come from.
    - `createRunStatusAgentsOf` (`compositions/run-status-agents.ts`): the feed's offline list for an Org, with each agent's folder from its unit root's listing.
- Files / areas reviewed: every `src` file in `git diff ab42c4f080..2ea5768bcb -- autobyteus-server-ts/src` (15 files), with their tests. Also the standalone message path (`StandaloneAgentRunRootManager.postUserMessage`, `resolveRoot`, `resolveRootAndEnsureAgent`), `StandaloneAgentRunRoot.switchAgentRuntime`, Model Routing's wiring (`run-events-composition.ts`), and the web's use of the feed's `not_found` answer.
- Explicit exclusions: the web, autobyteus-ts and contract packages (unchanged; carried from CRR-002); generated files; FU-009..FU-015 (recorded follow-ups, not this ticket's code).

## Use Cases And Behavior Basis

- Approved requirements basis understood: unchanged.
  - REQ-005 / REQ-009: Continue and Switch and continue on a live or stopped standalone run, Team member or Org unit.
  - REQ-004: Error on every status surface, live or stopped, after a restart.
- Design spec's use cases and production paths verified against the implementation: DS-007 under SR-014, for each kind of run.
  1. **Standalone:**
     - The path is `continue-turn-command.ts` → `inputRefusal` → `standaloneInputTarget` → `resolveRoot` → `agentInputTargetOf({kind:"agent"})` → claim(target.memoryDir) → `root.postAgentUserMessage` (or `root.switchAgentRuntime`).
     - It is the same sequence as the message path, `StandaloneAgentRunRootManager.postUserMessage`: `inputRefusal`, then `resolveRoot`, then `root.postAgentUserMessage`.
     - The root's post readies the agent in its gate. Its switch handles a run with no live agent (`standalone-agent-run-root.ts:193-215`: no live run → switch in place → set the inherited launch → post).
  2. **Team:**
     - `admitForInput` is the one admission for a message, its mentions and Continue: the closed-Task fence, the restore refusals, `restoreForInput`, then `showCurrentMode`.
     - Then `teamInputTarget(root)` → `memberMemoryDirOf` → `executeAgentCommand(post_message)`, which starts a member on its first input, or `root.switchAgentRuntime`.
  3. **Org:**
     - `getActive ?? restoreForInput` → `run.unitRootOf(target, { restore: true })`, the same `rootOfUnit` that `executeAgentCommandWithExecutionKind(post_message)` and `resolveCollaboratorMentions` use.
     - Then `unitInputTarget(unit)` → `agentInputTargetOf` on the unit's own Agent or Team root.
     - This fixes CR-006 by construction: the post and the switch go through the root the restore returned.
  4. **Org rows (SR-013):** the feed's `agentsOf(agent_org)` now lists `orgUnitAgentsOf` (the tree rows' parts) with folders. So a stopped Org's answers are offline answers carrying `lastTurnFailed` (`run-status-service.ts:243-249`) instead of `not_found`. No web code branches on a run's `not_found` answer (grep of `autobyteus-web` outside tests).
- Design review report and round confirmed: `ARCH-REV-010` and `ARCH-REV-012` Pass.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none beyond the residuals the handoff names (Known Risks 1..3), judged in the candidate table below.
- Remaining material ambiguity: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001..UC-003, UC-011, UC-012, UC-014, UC-015 | Confirmed (carried from CRR-002; their code is unchanged) | — | — |
| UC-004, UC-005 (Continue, live or stopped) | Confirmed for all three kinds | Paths 1–3 above. Handler tests through the real binder, claims and continuation, with the roots as doubles at their own public API: a stopped standalone run, a stopped Team's not-started member, a stopped Org's agent unit and Team unit. Built-server TFC-01..04f pass unedited (IMP-52, 18/18) | — |
| UC-007 (Error status) | Confirmed, Org rows included | Path 4; `run-status-agents.test.ts` over real stores and a real `RunStatusService`; TFC-04b passes (IMP-52) | — |
| UC-009, UC-010 (Model Routing) | Confirmed | `run-events-composition.ts:121-139`: Model Routing keeps `LiveAgentRoots` with `liveAgentRootOf`, for `switchAgentRuntime` only; UL built-server 15 passed (IMP-51) | — |
| UC-013 (Switch and continue) | Confirmed for all three kinds | `target.switchAgentRuntime` on the restored root; TFC-04e/04f pass | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Entry Surface | Shape | Forward Production Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-01 | REQ-005, REQ-009, AC-012 (b), AC-013 | User | the user | continue a stopped Team's member (PRB-002) | card, Team view | Normal | path 2 | accepted | REQ-005, REQ-009 | Supported Normal Scenario | Use (passes) |
| SC-06 | REQ-005, REQ-009, AC-012, AC-013 | User | the user | continue, or switch and continue, a stopped Org's agent unit or Team unit, with or without a restart | card, Org view | Normal | path 3 | accepted | REQ-005, REQ-009; API-13 | Supported Normal Scenario | Use (passes) |
| SC-07 | REQ-004, AC-002, AC-003 | User | the user | a stopped Org's failed unit reads Error in the tree | run tree | Normal | path 4 | Error | REQ-004; API-13b | Supported Normal Scenario | Use (passes) |
| SC-08 | SR-014 ("one owner per root kind for admit, restore and deliver"), CR-008 | Contract | — | the Continue goes through the message path's own root | — | — | paths 1–3 | no second lookup, no hand-copied restore | design-spec SR-014 | Contract | Use (passes) |
| SC-09 | DESIGN.md rule 11, Principle 17 | Contract | — | no dead code in touched files | — | — | — | — | DESIGN.md | Contract | Use (passes since CRR-006; CR-009 resolved) |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-16 | `LiveAgentRoots.postNotice` and the `postNotice` member of `LiveAgentRoot` have no production caller after SR-014 | SC-09 | — | Model Routing calls only `switcher.switchAgentRuntime` (`run-events-composition.ts:136-137`). Continue no longer uses `LiveAgentRoots`. The method was added by this ticket for Continue (`5e99aae56d`; base had `RunRuntimeSwitcher`, switch only) | `grep -rn postNotice src`: apart from the `AgentInputTarget` path, the only use is `live-agent-roots.ts:44`, inside the method itself | Promote | This ticket | CR-009 |
| C-17 | The Team view goes live (`showCurrentMode`) before a message's mentions are resolved; a stopped Team whose mention is then refused is restored with its view live (handoff Known Risk 1) | — | user sends `@` to a stopped Team and the mention is refused | Before this change, the run was restored for the mention but the view was not brought live. Now the view follows the run it restored | `agent-team-stream-handler.ts:174-186, 303-312` | Reject | — | Not a defect: the run is live either way, and a view that follows a live run is the coherent state. It is the price of one admission owner (CR-008) |
| C-18 | Continue no longer calls `resolveRootAndEnsureAgent` (the agent is readied by the root's post, and the inherited launch is not reset from metadata); SR-014's table says `resolveRootAndEnsureAgent` (Known Risk 2, Deviation 22) | SC-08 | — | The message path (`postUserMessage`) uses `resolveRoot` + the root's post, and SR-014's own rule is "the message path's". The design's table wording was inaccurate; the implementation follows the rule | `standalone-agent-run-root-manager.ts` `postUserMessage` vs `resolveRootAndEnsureAgent` | Reject | — | Deviation recorded, reason holds |
| C-19 | The Org's Continue restores the unit root before the claim can answer `already_continued` (Known Risk 3) | — | a second click after a continue | The unit is restored as a message to it would be; no extra turn, the claim refuses | code | Reject | — | Same as a message's restore; no harm |
| C-20 | New depth-2 edge `services/agent-streaming → agent-org-execution/container` (type import of `OrgUnitRoot`) | SC-08 / Principle 11 | — | Inside the existing component; no new two-way pair at depth 1 (82/82) or depth 2 (114/114); `services/agent-streaming` imports nothing from `compositions` | `evidence/code-review/CRR-005-module-graph-result.txt` | Reject | — | Deviation 20 recorded, reason holds: moving the type would only move the edge |
| C-22 | IR-005 drops the standalone post's "it is not this run's agent" guard | SC-08 | — | `agentInputTargetOf` binds an agent root only to `id === resolved.root.agentRunId` (`live-agent-root-of.ts:67-68`), and the post closure passes that `id`. So the guard could never fire | the code; the test "binds no other agent" | Reject | — | Removing an unreachable guard is correct (Principle 17) |
| C-21 | A stopped Org's feed answer is now `ok` with offline agents instead of `not_found` | SC-07 | — | Intended by SR-013. No web consumer branches on a run's `not_found` | grep `autobyteus-web` | Reject | — | Intended |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | paths 1–4; IMP-52 18/18 built-server cases unedited, TFC-04, 04b, 04d, 04e, 04f included (API/E2E reruns them as its own result) | — |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass (web unchanged; carried) | — | — |
| Data contract followed | 2 | Pass | no wire or stored shape changed; `AgentInputTarget` is an in-process type | — |
| Persisted-data transition decision followed | 2 | Pass (carried) | — | — |
| Reusable owned structures | 2 | Pass | `OrgUnitAgent` / `OrgUnitRoot` each defined once | — |
| Shared-structure tightness | 2 | Pass | `AgentInputTarget` holds the four things the continuation uses | — |
| Data-flow spine preserved | 3 | Pass | SR-014's spine: handler admission (the message path's) → binder → continuation (claim → switch-then-post or post → mark/release) → the restored root | — |
| Off-spine concern clarity | 3 | Pass | the folder lookup is a binder argument, kept out of the translation (Deviation 19) | — |
| Task design health | 4 | Pass | — | — |
| Ownership boundary preservation | 4 | Pass | CR-008 resolved. Admit/restore has one owner per kind: the agent manager's `resolveRoot`, the Team's `admitForInput` (message, mentions and Continue), the Org container's `unitRootOf` / `rootOfUnit` (command, mention and Continue). Delivery goes through the root that restore returned. `LiveAgentRoots` is Model Routing's alone | — |
| Existing capability reuse | 4 | Pass | `agentInputTargetOf` reuses `liveAgentRootOf`'s per-kind actions | — |
| Repeated coordination ownership | 4 | Pass | the three hand-copied restores are gone | — |
| No unjustified duplication | 4 | Pass | `postToMember` and Continue share `admitForInput` | — |
| Empty indirection | 4 | Pass | `agentInputTargetOf` translates per root kind and binds the agent; not pass-through | — |
| Authoritative Boundary Rule | 4 | Pass | handlers use the binder plus the root they restored; none uses the claims or the recorder | — |
| Dependency graph check | 5 | Pass — deviation recorded, reason holds | depth 1: 82 → 82 pairs, SCC 88/88; depth 2: 114 → 114 pairs; the SCC grows 240 → 241 only by `turn-failures`, the kept cycle of FU-005. One new edge since CRR-002, the type import of `OrgUnitRoot` (Deviation 20). No `services/agent-streaming → compositions` edge. Evidence: `evidence/code-review/CRR-005-module-graph-result.txt` | — |
| Visible dependencies | 5 | Pass | binders passed through `api/websocket/index.ts` constructors | — |
| Interface clarity | 6 | Pass | `continueTurn({ target, turnId, switchTo })`: one subject; `unitRootOf(agentRunId, { restore })` explicit | — |
| Separation of concerns / file responsibility | 7 | Pass | `run-status-agents.ts` holds the feed's census, `live-agent-root-of.ts` the per-kind translation | — |
| File placement | 7 | Pass | — | — |
| Flat-vs-over-split | 7 | Pass | — | — |
| Naming | 8 | Pass | `AgentInputTarget`, `agentInputTargetOf`, `admitForInput`, `unitRootOf`, `orgUnitAgentsOf` | — |
| Patch-on-patch | 9 | Pass | CR-006 was fixed by reshaping ownership, not by a fourth restore copy | — |
| Test scenarios clear and requirement-aligned | 11 | Pass | handler tests through the real binder, claims and continuation for all four stopped cases (the fake `postNotice` that hid CR-001/CR-006 is gone); IMP-55 mutations M16..M26 caught | — |
| Test fixtures reusable / coherent | 11 | Pass | `turn-failure-fakes.ts` | — |
| No stale / compat-only tests | 11 | Pass (CRR-006): the post cases moved onto `agentInputTargetOf` (`live-agent-root-of.test.ts:43-106`). `liveAgentRootOf` is tested only for the switch, and `LiveAgentRoots.switchAgentRuntime` now has its own tests (`:108-125`). IMP-62's mutations M27..M29 are caught | — |
| API/E2E readiness | 11 | Pass | IMP-60: the unedited built-server suite passes 18 of 18 on `5515538c62` | — |

## Source File Size And Structure Audit (If Applicable)

Non-empty lines; changed server source files since `ab42c4f080`. None is near 500.

| Source File | Before | After | `>500` Check | `>220` Delta | SoC | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `compositions/build-studio-server.ts` | 424 | 424 | Pass | Pass | Pass | Pass | — | — |
| `compositions/collaboration-composition.ts` | 408 | 405 | Pass | Pass | Pass | Pass | — | — |
| `services/agent-streaming/agent-team-stream-handler.ts` | 301 | 309 | Pass | Pass | Pass | Pass | — | — |
| `services/agent-streaming/agent-org-stream-handler.ts` | 252 | 256 | Pass | Pass | Pass | Pass | — | — |
| `run-history/store/run-own-agents-reader.ts` | 215 | 230 | Pass | Pass | Pass | Pass | — | — |
| `agent-org-execution/container/live-agent-org-container.ts` | 147 | 162 | Pass | Pass | Pass | Pass | — | — |
| `agent-collaboration/execution/services/failed-turn-continuation.ts` | 90 | 106 | Pass | Pass | Pass | Pass | — | — |
| `compositions/live-agent-root-of.ts` | 36 | 68 (CRR-006) | Pass | Pass | Pass | Pass | — | — |
| `compositions/run-status-agents.ts` | 0 | 31 | Pass | Pass | Pass | Pass | — | — |
| others (5 files) | ≤ 90 | ≤ 90 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | — |
| No legacy old-behavior retention in changed scope | Pass | the IR-003 Continue paths (hand-copied restores, `orgMemberMemoryDir`, `rootResolver` input) are removed |
| Dead code removed in the touched files and modules | Pass (CRR-006) | CR-009 resolved: `grep -rn postNotice src` leaves only `AgentInputTarget` (`failed-turn-continuation.ts:20, 92`) and the private per-kind actions of `live-agent-root-of.ts` |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None. CR-009's item (`LiveAgentRoots.postNotice` and the `LiveAgentRoot.postNotice` member) was removed in `5515538c62` and verified in CRR-006.

## Docs-Impact Verdict

- Docs impact: `Yes`, done. `run_events.md` describes Continue delivering through the restored root (`AgentInputTarget`), and Model Routing keeping `LiveAgentRoots`. `docs/design-cases.md` case 48 records the lesson.
- For CR-009: `run_events.md` mentions `LiveAgentRoots` only for Model Routing's switch (line 73) and `postNotice` only on `AgentInputTarget` (line 150); both stay true after the fix. Nothing in the docs needs to change.

## Additional Material Premise Validation (When Required)

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| ARCH-REV-001..012 premises | Confirmed | — |

None new.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — (CR-006, CR-007 resolved) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — (CR-008 resolved) |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — (CR-009 resolved, CRR-006) |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall: 10 / 10. No open finding.

## Findings

### CR-009 — Continue's old delivery method is left on Model Routing's lookup (Resolved, CRR-006)

- Raised in CRR-005 as `Medium`, category 10, Local Fix.
- Fixed in `5515538c62`:
  - The method and the `LiveAgentRoot` member are removed.
  - The per-kind actions are private to `live-agent-root-of.ts`, and `liveAgentRootOf` returns only the switch.
  - The post tests moved onto `agentInputTargetOf`.
- No behavior change; the dropped guard was unreachable (C-22).

### Prior findings

CR-006, CR-007, CR-008 (CRR-005) and CR-009 (CRR-006) are resolved; CR-001..CR-005 stay resolved. The per-finding evidence is in the CRR-005 entry of `code-review-revision-record.md`.

## Follow-ups

- Follow-ups this review added: None.
- Seen: FU-008..FU-015 (added by others this round). FU-005 still holds the kept depth-2 cycle (C-13 of CRR-002) and the leaf's membership in it.

## Classification

- None: `Pass`.

## Recommended Recipient

- `/api_e2e_engineer`, for the rerun of API-REV-001's cases and the rest of its plan on `db5d6c7a56`. `/implementation_engineer` gets an informational notice.

## Residual Risks

- The handoff's Known Risks 1–3 were judged acceptable (C-17, C-18, C-19).
- Carried:
  - ARCH-REV-009's frame difference (API/E2E TFC-10 could not provably hit its window)
  - the R-18 refusal text after a restart
  - the native `seq`
  - the journal line
  - Team snapshot tail reads (API-48 planned)
- API/E2E's next round covers real Codex and Claude, a real phone, and the phone module cases MSP-83-1..4.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10/10`; every category 10. No `Low` findings.
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes:
  - CR-006..CR-009 are resolved. Each kind of run has one owner for admitting, restoring and delivering an input. Continue goes through the root its handler restored, and `LiveAgentRoots` is now only Model Routing's switch.
  - IMP-56..IMP-62 were run on `5515538c62`; I did not rerun them. The unedited built-server suite passes 18 of 18 there (IMP-60). The usage-limit suite passes 15, with 1 skipped (IMP-59).
