# Code Review Report: autobyteus-959

Paths: `T/` is this folder; `srv/` is `autobyteus-server-ts/src/`; `web/` is `autobyteus-web/`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `T/requirements-doc.md`
- Investigation Notes Reviewed As Context: `T/investigation-notes.md`
- Solution Revision Record Reviewed As Context: `T/solution-revision-record.md` (index only)
- Design Spec Reviewed As Context: `T/design-spec.md` (steps 6 and 7 are new)
- Supplemental Task Artifacts Reviewed As Context: None
- Relevant Solution Revision IDs: SR-001 to SR-006
- Design Review Report Reviewed As Context: `T/design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `T/architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001 to ARCH-REV-004
- Implementation Handoff Reviewed As Context: `T/implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `T/implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `T/code-review-revision-record.md`
- Current Code Review Revision ID: CRR-003
- Current Review Round: 3
- Review Scope: `Full Re-Audit`
- Review Scope Evidence (round >1): IR-002 (`90d905fedb..7ffed03cd9`) adds an owner and a stored file, changes the shared type `WakeTarget`, and touches the Team and Org run services. All checks and scores were redone for the paths it touches (finding, waking, stopping by a person, the supervisor's wiring). The web part and the notice, hand-over and switch-answer paths did not change; their evidence from CRR-001 holds.
- Trigger: IR-002 answers CR-002, CR-001 and AR-007
- Prior Review Round Reviewed: 2 (CRR-002, Fail)
- Latest Authoritative Round: 3
- Coverage Investigation Reviewed: `T/api-e2e-coverage-investigation.md` (round 1)
- Execution Coverage Report Reviewed: `T/api-e2e-execution-coverage-report.md` (round 1)
- API/E2E Revision Record Reviewed: `T/api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: None. The change moves an existing wake into a shared owner and starts agents without a person asking.

## Review Scope

- Changed implementation and behavior reviewed: IR-002, on top of the diff of round 1: where the limit-stopped runs are looked for, the Org opened before its unit, and the note a person's Stop leaves.
- Files / areas reviewed: all source, tests and module documents changed in `90d905fedb..7ffed03cd9`, and every caller of a run's stop on server and web, for the implementer's question.
- Explicit exclusions: behavior with real vendor programs, accounts and usage limits (API/E2E, with test accounts only). The web part has not changed since round 1.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. Approved by the user on 2026-12-26, DEC-001 to DEC-005.
- Design spec's use cases and production paths verified against the implementation: yes, DS-001 to DS-005, with steps 6 and 7.
- Design review report and round confirmed: ARCH-REV-004, Pass.
- Behavior-basis status: `Confirmed`. SR-005 and SR-006 made REQ-005 and AC-006 clearer (a restart; a Stop inside a Team or Org); the intended behavior is the approved one.
- Changed or newly discovered behavior, if any: None. An Org's units have no history row of their own; the design covers this since SR-005.
- Remaining material ambiguity, if any: None

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `useAccount` writes the account in use, then `RuntimeAccountRestart.restartOutdatedRuns`; `stopNotingWork` reads place and state before the stop; the answer comes when the stops ended; `continueRuns` runs in the background, `RunWaker.wakeOne` restores, checks again and posts first-input-only |
| UC-002 | Confirmed | `runtime-account-restart.ts` `stopNotingWork`: event-known tasks count at once; an idle run is asked with a budget of 1 s, then its status is read again; `interruptedTurn` is false when only a task was cut off |
| UC-003 | Confirmed | `RunWaker.wake`: deepest delegated run first, the delegator is told only of accepted ones; `place` picks host or member post; `WakeTarget.org` for a unit of an Org: its history answers, and it is opened first. A failure is caught for each run |
| UC-004 | Confirmed | An idle run gives no target; its next message takes the hand-over |
| UC-005 | Confirmed | `RootHistory.present()` gives every present Agent and Team run and each unit of a present Org, loaded or not; `LimitStoppedRuns.findIn` keeps those not live, of another account, with an open usage-limit failure, and not noted by a Stop; `TurnFailureClaims` gives one continue per failure; `RunWaker` opens the Org, then the unit. Restart, Org, Team with an idle coordinator, stopped member, stopped Team and Org: IMP-37 |
| UC-006 | Confirmed | `AGENT_RUN_INPUT_NOT_FIRST` gives the notice back; the hand-over is counted once, by a `user` row or a notice row with a `preface` |
| UC-007 | Confirmed | Sign-in end, Remove and `RuntimeAccounts.onOutdated` call the same owner; same person: old conversation, no hand-over (e2e "a new sign-in while an agent works") |
| UC-008 | Confirmed | `RootWakeRule`: closed Task and history before the restore, history again after it (of the Org, for its unit; a stopped Org is not opened); a closed Task refuses the post itself |
| UC-009 | Confirmed | `RestartResumer` calls the same waker with its reminders; order, checks and log words compared with the old code: the same. The limit of 3 is now one for the node instead of one per call, as the design says |

## Supported Product Scenario And Reachability Gate (Mandatory)

The scenarios used are UC-001 to UC-009, all `Supported Normal Scenario` in the requirements, with their entry surfaces and
evidence there. No further scenario was needed for a finding.

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Goal Or Event | Entry Surface | Shape | Path / Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-001 to 006 | User | The user | Go on working on another account | Switch, desktop and phone | Normal | `useAccount` -> stops -> answer -> wake | Requirements; e2e | Supported Normal Scenario | Use |
| SC-2 | UC-007 | System | AutoByteus | The sign-in belongs to somebody else, or is new | Sign-in end, a reading, Remove | Normal | same owner | Requirements; e2e | Supported Normal Scenario | Use |
| SC-3 | UC-009 | System | AutoByteus | Restart after an update | Server start | Normal | `RestartResumer` -> `RunWaker` | IMP-06, IMP-24 | Supported Normal Scenario | Use |
| SC-5 | UC-005; REQ-005 | User | The user | Go on after the usage limit | Close or update AutoByteus, open it, Switch | Normal | Restart -> only some roots are loaded -> Switch -> `LimitStoppedRuns.find` over `RootHistory.present()` | REQ-005: an agent that failed at the limit "continues too", also one unloaded meanwhile; the design's validation of UC-005: "also after a restart of AutoByteus" | Supported Normal Scenario | Use |
| SC-6 | UC-005; REQ-005 | User | The user | Does not want one agent, Team or Org at the limit to go on | Stop in Settings or the run list, then use the Team or Org again, or restart; Switch for the others | Normal | Stop -> `TurnFailureStops.record` -> finder leaves that turn | REQ-005 "not one that somebody stopped"; design review MP-005 | Supported Normal Scenario | Use |
| SC-4 | Principle 17; REQ-006 | Contract | A developer or agent | Reads the module's document to call the mutation | `docs/modules/agent_runtimes.md` | Normal | The document names what the API answers | `DESIGN.md` rule 9 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Reality Check | Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-8 | The departure from step 7: `terminateTeamRunAsOwner` notes only a Team run that is not an Org's unit | SC-5, SC-6 | A server shutdown with an Org's Team member at the limit: ordinary | Without the condition the shutdown would note the turn, and the member would not continue (IMP-41) | See "The departure from step 7" below | `Reject` | — | Right as built; no change |
| C-9 | A person's Stop of a unit Team alone would not be noted | SC-6 | Nobody can do it: Settings, run list and phone give an Org's member only the Org's Stop (`ExistingRunConfigEditor.vue` `stopSubject`, `MobileRunSettings.vue`); the Org refuses a member's stop (`live-agent-org-container.ts:167`) | None | the same files | `Reject` | — | Not reachable |
| C-10 | A Stop from another computer | SC-6 | The delegating computer stops its Team here | None: it goes through the same Team service and is noted (`team-run-agent-access.ts`, `executeOwnerCommand`) | the same file | `Reject` | — | Correct |
| C-11 | Every account change reads all history lists and each present Org's file | SC-1 | — | None shown: it runs after the answer, in the background; the design measured 208 roots in 0.3 s | `runtime-account-restart.ts`; design | `Reject` | — | Named under Residual Risks |

C-1 to C-7 were decided in CRR-001 and CRR-002; the promoted ones, C-1 and C-7, are resolved (CR-001, CR-002).

### The departure from step 7 (the implementer's question)

**Accepted.** Walked from both sides:

- Not a person's Stop, and not noted: server shutdown (`stopAllAgentOrgRuns`, `stopAllTeamRuns` and `stopAllAgentRuns` are the managers' own; only an Org's units go through the run services, and the condition leaves a Team unit out), idle shutdown, a closed Task, a model settings change, the stop for an account change.
- A person's Stop, and noted: a Team run, one member of it, a Team run stopped from another computer, an Org run. `AgentOrgRunService.terminate` has one caller, the Org's Stop, and its record covers all agents of the Org, those of its Teams included (`AgentOrgExecutionTreeLocationService.listAgents`).
- A single agent needs no note: its history row says stopped until a new turn starts.
- An application's Team is also noted when its host stops it. This has no effect: application runs are never continued.
- The condition reads the run's own stored link to its Org (`containedIn`), before the stop, while the run is still held. A run no longer held is not stopped by that call and so not noted.

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass | Use case table above; IMP-37 (30 cases), IMP-43 with IMP-46 | None |
| Matches approved supplemental artifacts | 1 | Pass | Notice text and switch texts match the requirements and the design's table, en and zh-CN | None |
| Data contract followed | 2 | Pass | `stopped_turn_failure.json` `{turnId}`: one writer, one reader, in one file; a later turn makes it meaningless | None |
| Persisted-data decision followed | 2 | Pass | One new file, no stored shape changed, no migration; missing or unreadable means not stopped | None |
| Reusable owned structures | 2 | Pass | `isSameAccount` serves `mayReopen` and `isConversationOnAnotherAccount` | None |
| Shared-structure tightness | 2 | Pass | `WakeTarget.org` is one fact with two uses; `historyRoot` is gone from the type | None |
| Data-flow spine preserved | 3 | Pass | DS-003 now starts at the history; the Org is opened after the first check and before the unit | None |
| Off-spine concerns | 3 | Pass | Notices, finder and rule are each called by their owner | None |
| Task design health assessment present and preserved | 4 | Pass | The wake moved out of `RestartResumer`, no second wake | None |
| Ownership boundaries | 4 | Pass | `RootHistory` holds the one rule for "present", used by the finder and `RootWakeRule`; `TurnFailureStops` holds the note | None |
| Existing capability reuse | 4 | Pass | History catalogs, `OrgContainerPort.placementsOf`, `listRootAgentMemoryDirs`, `openTurnFailureOf` | None |
| Repeated coordination | 4 | Pass | All four causes call `restartOutdatedRuns` | None |
| No unjustified duplication | 4 | Pass | The closure in the restart composition became `RootHistory.stateOf`; no second copy | None |
| Empty indirection | 4 | Pass | `WakeNotices` has two real implementations | None |
| Authoritative Boundary Rule | 4 | Pass | Runs are stopped and woken only through their roots or `AgentRunService` | None |
| Dependency graph | 5 | Pass | IMP-44: no new reciprocal folder pair; new edges are inside groups that were cyclic before, and are in the design's Dependency Rules. `turn-failure-stops.ts` imports only its own folder | None |
| Visible dependencies | 5 | Pass | `turnFailureStops` is passed in and required by both services | None |
| Interface clarity | 6 | Pass | `stateOf(root)`, `present()`, `record(root, agentRunId?)`, `isTurnFailureStopped(folder, turnId)` | None |
| Separation of concerns | 7 | Pass | One owner for each new file | None |
| File placement | 7 | Pass | `restart-resume/root-history.ts`, `agent-execution/turn-failures/turn-failure-stops.ts`, as designed; the moved `createApplicationRunAccess` sits with its type | None |
| Layout | 7 | Pass | The new files have 57 and 59 lines | None |
| Naming | 8 | Pass | "Account change" is one name in code, notice, label and glossary | None |
| Patch-on-patch | 9 | Pass | The finder's old sources were replaced, not added to; `openLocalRuns` is gone | None |
| Test scenarios and assertions | 11 | Pass | The restart case uses the built server and the public mutations; it covers six kinds that continue and two that do not, and that the Org is open again. IMP-41 shows that it fails without the condition | None |
| Fixtures and helpers | 11 | Pass | Shared fixtures extended | None |
| No stale tests | 11 | Pass | The `openLocalRuns` case is removed with the method | None |
| Tests changed outside the picked groups | 11 | Pass | Every changed unit file was in the recorded run, IMP-47 | None |
| Added tests' folder and name | 11 | Pass | `root-history` in `unit/restart-resume/`, `turn-failure-stops` in `unit/agent-execution/turn-failures/` | None |
| Catalog entries and check | 11 | Pass | IMP-39 | None |
| API/E2E readiness | 11 | Pass | IMP-37, 43, 46 to 50. The two failures in them are explained and rerun (a package not built; a test fake without a method) | None |

## Source File Size And Structure Audit (If Applicable)

The files IR-002 changed that have over 220 lines, and its new ones. The others have 26 to 114 non-empty lines and small deltas; those only round 1 changed are as recorded there.

| Source File | Before IR-002 | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `srv/compositions/build-studio-server.ts` | 497 | 497 | Pass | Pass (4) | Pass | Pass | None | None |
| `srv/agent-execution/runtime/process-run-supervisor.ts` | 500 | 494 | Pass | Pass (26) | Pass | Pass | None | None (AR-007 answered) |
| `srv/agent-collaboration/delegation/delegation-index.ts` | 499 | 492 | Pass | Pass, as on base | Pass | Pass | None | None |
| `srv/agent-team-execution/services/team-run-service.ts` | 413 | 427 | Pass | Pass (18) | Pass | Pass | None | None |
| `srv/agent-org-execution/services/agent-org-run-service.ts` | 333 | 339 | Pass | Pass (8) | Pass | Pass | None | None |
| `srv/restart-resume/run-waker.ts` | 153 | 160 | Pass | N/A | Pass | Pass | None | None |
| `srv/restart-resume/root-history.ts` | new | 59 | Pass | N/A | Pass | Pass | None | None |
| `srv/agent-execution/turn-failures/turn-failure-stops.ts` | new | 57 | Pass | N/A | Pass | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The GraphQL field is removed without an alias |
| No legacy old-behavior retention in changed scope | Pass | "A message to continue" is gone from the texts |
| Dead code removed in the touched files and modules | Pass | Repository search for `workingAgentsStopped`, `openLocalRuns` and `WakeTarget.historyRoot`: nothing left in code, tests or documents |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done
- Why: where the runs are looked for, what a Stop notes, and the switch's answer changed
- Files or areas likely affected: `autobyteus-server-ts/docs/modules/{restart_resume,agent_runtimes,agent_memory}.md`, `docs/design-cases.md` (Case 80); all updated and compared with the code

## Additional Material Premise Validation (When Required)

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001, MP-002, MP-003 | Confirmed | — |
| MP-004 | Confirmed (not reachable) | — |
| MP-005 | Confirmed | Answered by `TurnFailureStops`; IMP-37 |

New or reclassified premises: None

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | None |
| 2 | `Data Contract And Data-Model Tightness` | 10 | None |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | None |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | None |
| 5 | `Dependency Graph And Direction` | 10 | None |
| 6 | `API / Interface / Query / Command Clarity` | 10 | None |
| 7 | `Separation Of Concerns And File Placement` | 10 | None |
| 8 | `Naming Quality And Local Readability` | 10 | None |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | None |
| 10 | `Cleanup Completeness` | 10 | None |
| 11 | `Tests And API/E2E Readiness` | 10 | None |

Scored anew in this round. Overall: 10.

## Findings

None open.

- CR-002 (`High`) is resolved: the finder asks the history, not what is loaded. The restart case that failed now passes, extended by a Team whose coordinator never ran and by two stopped runs (IMP-37).
- CR-001 (`Low`) is resolved: `agent_runtimes.md` names `agentsNotStopped` only, and links to what continues.

## Follow-ups

- Follow-ups this review added: None.
- FU-003 (after an update restart, an Org's working agents are not continued) stays outside: AC-009 keeps an update restart as it is.

## Classification

- `Pass`. Size `Medium` and risk `High` stay right.

## Recommended Recipient

- `/api_e2e_engineer`; `/implementation_engineer` is informed.

## Residual Risks

- API/E2E round 1 ran before IR-002. The parts to run again are the limit cases: after a restart, in an Org, and with a Stop before the Switch.
- The Stop note in the desktop and phone product (Settings, Stop; then use the Team or Org again; then Switch) has been run on a real server, not through the pages.
- A vendor's handling of a real second account stays with the user's next switch.
- The search over a large history was measured in the design (208 roots, 0.3 s), not on the final code. It does not delay the switch's answer.
- Step 7 of `design-spec.md` still says that every Team run is noted. `restart_resume.md`, the lasting document, says it as built.
- `build-studio-server.ts` (497), `process-run-supervisor.ts` (494) and `delegation-index.ts` (492) are close to the 500-line limit.
- `origin/personal` moved to `402992cdf6`. The trial merge is clean; `GLOSSARY.md`, `autobyteus-web/docs/settings.md` and `autobyteus-web/generated/graphql.ts` changed on both sides, so the generated file should be checked again after the merge.

Checks run in this review: `git fetch` and the trial merge; `scripts/check_secrets.sh origin/personal..HEAD`: pass (25 commits); `git diff --check`: clean;
non-empty line counts; a repository search for the removed names. No test was run again; the recorded runs hold for the code reviewed.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10 overall, 10 in every category; no open finding
- Failure Origin (when applicable): N/A
- Recommended Recipient (when applicable): `/api_e2e_engineer`
- Notes: the departure from step 7 is accepted
