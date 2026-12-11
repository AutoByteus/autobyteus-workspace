# Code Review Report — autobyteus-83 `turn-failure-error-and-continue`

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
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-004, Deviations 18..22, Checks Run IMP-46..IMP-55)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-004)
- Relevant Implementation Revision IDs: `IR-001`..`IR-004`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Current Review Round: `5` (implementation review; CRR-003 and CRR-004 were the failure-origin round and its amendment)
- Review Scope: `Full Re-Audit` of the server change since the code API/E2E tested (`ab42c4f080..2ea5768bcb`)
- Review Scope Evidence (round >1):
  - The change reshapes DS-007's spine:
    - `FailedTurnContinuation` now acts on an `AgentInputTarget`.
    - The three stream handlers changed.
  - It changes a shared interface: `continueTurn({ target, … })`.
  - It touches the Team stream's message path itself (`admitForInput`) and the run-status feed's census for Orgs.
  - It spreads to files beyond the prior findings: `live-agent-org-container.ts`, `run-own-agents-reader.ts`, `run-status-agents.ts`, `collaboration-composition.ts`, `api/websocket/index.ts`.
  - So every structural check was rerun on these server files.
  - The web, autobyteus-ts and the contract packages are unchanged since `ab42c4f080` (`git diff ab42c4f080..2ea5768bcb` touches only `autobyteus-server-ts` and `docs`). Their CRR-001/CRR-002 results carry, and the 13 built-server cases that passed in API-REV-001 exercised them.
- Trigger: implementation handoff `IR-004` from `/implementation_engineer`, answering CRR-003/CRR-004 (CR-006, CR-007, CR-008). HEAD `3c3886402b`; product source `2ea5768bcb`; base `origin/personal` `5fb7eccc55`.
- Prior Review Round Reviewed: CRR-004 (failure-origin, Fail) and CRR-002 (last implementation review, Pass)
- Latest Authoritative Round: `5`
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
| SC-09 | DESIGN.md rule 11, Principle 17 | Contract | — | no dead code in touched files | — | — | — | — | DESIGN.md | Contract | Use (fails: CR-009) |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-16 | `LiveAgentRoots.postNotice` and the `postNotice` member of `LiveAgentRoot` have no production caller after SR-014 | SC-09 | — | Model Routing calls only `switcher.switchAgentRuntime` (`run-events-composition.ts:136-137`). Continue no longer uses `LiveAgentRoots`. The method was added by this ticket for Continue (`5e99aae56d`; base had `RunRuntimeSwitcher`, switch only) | `grep -rn postNotice src`: apart from the `AgentInputTarget` path, the only use is `live-agent-roots.ts:44`, inside the method itself | Promote | This ticket | CR-009 |
| C-17 | The Team view goes live (`showCurrentMode`) before a message's mentions are resolved; a stopped Team whose mention is then refused is restored with its view live (handoff Known Risk 1) | — | user sends `@` to a stopped Team and the mention is refused | Before this change, the run was restored for the mention but the view was not brought live. Now the view follows the run it restored | `agent-team-stream-handler.ts:174-186, 303-312` | Reject | — | Not a defect: the run is live either way, and a view that follows a live run is the coherent state. It is the price of one admission owner (CR-008) |
| C-18 | Continue no longer calls `resolveRootAndEnsureAgent` (the agent is readied by the root's post, and the inherited launch is not reset from metadata); SR-014's table says `resolveRootAndEnsureAgent` (Known Risk 2, Deviation 22) | SC-08 | — | The message path (`postUserMessage`) uses `resolveRoot` + the root's post, and SR-014's own rule is "the message path's". The design's table wording was inaccurate; the implementation follows the rule | `standalone-agent-run-root-manager.ts` `postUserMessage` vs `resolveRootAndEnsureAgent` | Reject | — | Deviation recorded, reason holds |
| C-19 | The Org's Continue restores the unit root before the claim can answer `already_continued` (Known Risk 3) | — | a second click after a continue | The unit is restored as a message to it would be; no extra turn, the claim refuses | code | Reject | — | Same as a message's restore; no harm |
| C-20 | New depth-2 edge `services/agent-streaming → agent-org-execution/container` (type import of `OrgUnitRoot`) | SC-08 / Principle 11 | — | Inside the existing component; no new two-way pair at depth 1 (82/82) or depth 2 (114/114); `services/agent-streaming` imports nothing from `compositions` | `evidence/code-review/CRR-005-module-graph-result.txt` | Reject | — | Deviation 20 recorded, reason holds: moving the type would only move the edge |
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
| No stale / compat-only tests | 11 | Pass, except that `live-agent-root-of.test.ts:17-25` exercises `liveAgentRootOf(...).postNotice`, which goes with CR-009 | CR-009 |
| API/E2E readiness | 11 | Pass after CR-009 | — | — |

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
| `compositions/live-agent-root-of.ts` | 36 | 60 | Pass | Pass | Pass | Pass | — | — |
| `compositions/run-status-agents.ts` | 0 | 31 | Pass | Pass | Pass | Pass | — | — |
| others (5 files) | ≤ 90 | ≤ 90 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | — |
| No legacy old-behavior retention in changed scope | Pass | the IR-003 Continue paths (hand-copied restores, `orgMemberMemoryDir`, `rootResolver` input) are removed |
| Dead code removed in the touched files and modules | Fail | CR-009 |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `LiveAgentRoots.postNotice` (`autobyteus-server-ts/src/agent-collaboration/execution/services/live-agent-roots.ts:38-45`) and the `postNotice` member of the `LiveAgentRoot` type (`:15`) | DeadCode | No production caller. Model Routing uses only `switchAgentRuntime` (`run-events-composition.ts:136-137`), and Continue no longer uses `LiveAgentRoots`. Added by this ticket for Continue (`5e99aae56d`) | DESIGN.md rule 11 / Principle 17: only tests call this member. It also suggests a second delivery path for Continue, the overlap CR-008 removed | Remove both. `liveAgentRootOf` returns only Model Routing's switch. Keep the per-kind actions that `agentInputTargetOf` uses (e.g. as a private per-kind type in `live-agent-root-of.ts`). Move the `live-agent-root-of.test.ts:17-25` post cases onto `agentInputTargetOf` (or the shared actions), so the post translation stays tested |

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
| 10 | Cleanup Completeness | 8 | CR-009 (Medium) |
| 11 | Tests And API/E2E Readiness | 10 | — (the test move is part of CR-009) |

Overall: 9.8 / 10 (108 / 11). The review fails on one `Medium` (the bar allows no open `Medium`).

## Findings

### CR-009 — Continue's old delivery method is left on Model Routing's lookup

- Severity / category: `Medium`, category 10.
- Protects: DESIGN.md rule 11, Principle 17; SR-014 ("`LiveAgentRoots` stays Model Routing's alone"); candidate C-16.
- Problem:
  - `LiveAgentRoots.postNotice` (`live-agent-roots.ts:38-45`) and `LiveAgentRoot.postNotice` (`:15`) were added by this ticket for Continue. After SR-014, nothing in production calls them: Model Routing only switches (`run-events-composition.ts:136-137`).
  - Left in place, they keep a second way to post to an agent through a global lookup of live runs. CR-008 showed that a lookup of live runs fails for a stopped run, and a future caller could start using this path again.
  - Only `live-agent-root-of.test.ts:17-25` exercises the post through `liveAgentRootOf`.
- Required action:
  - Remove the method and the member, and keep the shared per-kind post/switch actions private to `live-agent-root-of.ts` for `agentInputTargetOf`.
  - Retarget those test cases to `agentInputTargetOf`.
  - Proportionate: a few lines and one test move, no behavior change.
- Classification / owner: `Local Fix`, implementation.

### Prior findings

CR-006, CR-007 and CR-008 are resolved; CR-001..CR-005 stay resolved. The per-finding evidence is in the CRR-005 entry of `code-review-revision-record.md`.

## Follow-ups

- Follow-ups this review added: None.
- Seen: FU-008..FU-015 (added by others this round). FU-005 still holds the kept depth-2 cycle (C-13 of CRR-002) and the leaf's membership in it.

## Classification

- `Local Fix`, implementation-owned (CR-009).

## Recommended Recipient

- `/implementation_engineer`.

Routing note: after the fix comes a Targeted Delta Review of CR-009, then the API/E2E rerun. CR-009 changes no product behavior, so API/E2E can test the fixed commit directly.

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

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.8/10`; category 10 = 8 (CR-009); every other category 10.
- Failure Origin: N/A
- Recommended Recipient: `/implementation_engineer`
- Notes:
  - The redesign does what CR-008 asked. Each kind of run has one owner for admitting, restoring and delivering an input, and Continue goes through the root its handler restored.
  - CR-006 and CR-007 are fixed, and API/E2E's five failing cases pass unedited.
  - The one finding is the post method the redesign left unused.
