# Code Review Report: autobyteus-959

Paths: `T/` is this folder; `srv/` is `autobyteus-server-ts/src/`; `web/` is `autobyteus-web/`.

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review` (round 2). The full `Implementation Review` below is round 1 (CRR-001); only what the failure affects was changed.
- Requirements Doc Reviewed As Context: `T/requirements-doc.md`
- Investigation Notes Reviewed As Context: `T/investigation-notes.md`
- Solution Revision Record Reviewed As Context: `T/solution-revision-record.md` (index only)
- Design Spec Reviewed As Context: `T/design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: None
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Design Review Report Reviewed As Context: `T/design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `T/architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `T/implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `T/implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `T/code-review-revision-record.md`
- Current Code Review Revision ID: CRR-002
- Current Review Round: 2
- Review Scope: `N/A` (failure-origin round); round 1 was a `Full Review` of `c5a91fe6e5`
- Trigger: API/E2E round 1 failed (API-REV-001); HEAD `90d905fedb`, product source unchanged since round 1
- Prior Review Round Reviewed: 1 (CRR-001, Pass)
- Latest Authoritative Round: 2
- Coverage Investigation Reviewed: `T/api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `T/api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `T/api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001
- Failing Case IDs: E2E-02 (REQ-005, AC-006; UC-005)
- Exact Failing Command: in `autobyteus-server-ts`, `env -i … pnpm exec vitest run tests/e2e/runtime/runtime-management/runtime-account-switch-restart-built-server.e2e.test.ts -t "usage limit" --maxWorkers=2 --no-watch`, on the built `dist/app.js`
- Failure Evidence Paths: `T/evidence/API-E2E-02-limit-then-restart-then-switch.log`, `T/evidence/API-E2E-02-restart-file-and-guard.log`, `T/evidence/API-E2E-01-02-org-limit-with-and-without-restart.log`
- Reality check, my own answer: a user whose agents, some of them in an Org, used up the 5-hour or weekly limit. He closes or updates AutoByteus while he waits, opens it again and switches the account to go on. Each step has its own ordinary reason, and hours lie between them; no coincidence is needed. The test scripts only the limit; the server really stops and starts, and the Switch is the public mutation. **Passed.**

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: None. The change moves an existing wake into a shared owner and starts agents without a person asking.

## Review Scope

- Changed implementation and behavior reviewed: the diff `e1f0d68ee4..c5a91fe6e5`: stopping, finding, continuing and telling runs after an account change; the hand-over's "delivered" rule; the removed `workingAgentsStopped`; the texts at the switch.
- Files / areas reviewed: all changed product source on server and web, the changed docs and `GLOSSARY.md`; the changed server unit and e2e tests; the unchanged owners the change relies on (`TurnFailureClaims`, turn failure records, `RunningAgents`, the root directory and resolver, `OrgContainerDirectory`, `RuntimeAccounts`, the account actions, `build-studio-server.ts`).
- Explicit exclusions: behavior with real vendor programs, accounts and usage limits (API/E2E, with test accounts only). The two probe files and the web specs were read as a diff, not run.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. Approved by the user on 2026-12-26, DEC-001 to DEC-005.
- Design spec's use cases and production paths verified against the implementation: yes, DS-001 to DS-005.
- Design review report and round confirmed: ARCH-REV-002, Pass.
- Behavior-basis status: `Contradicted` for UC-005 by the implementation and by the design's DS-003 (round 2, CR-002); `Confirmed` for the rest. The requirement itself is clear.
- Changed or newly discovered behavior, if any: None. An Org's units have no history row of their own; the design did not cover this, the approved behavior (UC-003, Org members) did.
- Remaining material ambiguity, if any: None

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `useAccount` writes the account in use, then `RuntimeAccountRestart.restartOutdatedRuns`; `stopNotingWork` reads place and state before the stop; the answer comes when the stops ended; `continueRuns` runs in the background, `RunWaker.wakeOne` restores, checks again and posts first-input-only |
| UC-002 | Confirmed | `runtime-account-restart.ts` `stopNotingWork`: event-known tasks count at once; an idle run is asked with a budget of 1 s, then its status is read again; `interruptedTurn` is false when only a task was cut off |
| UC-003 | Confirmed | `RunWaker.wake`: deepest delegated run first, the delegator is told only of accepted ones; `place` picks host or member post; `historyRoot` for a unit of an Org. A failure is caught for each run |
| UC-004 | Confirmed | An idle run gives no target; its next message takes the hand-over |
| UC-005 | Contradicted (round 2) | `LimitStoppedRuns.find` after the stops looks only into loaded roots and `openLocalRuns()`. For a run of a root that is not loaded and was not delegated, the approved outcome does not happen (CR-002). For the others confirmed: not live, conversation of another account, open failure is the usage limit; `TurnFailureClaims` gives one continue per failure |
| UC-006 | Confirmed | `AGENT_RUN_INPUT_NOT_FIRST` gives the notice back; the hand-over is counted once, by a `user` row or a notice row with a `preface` |
| UC-007 | Confirmed | Sign-in end, Remove and `RuntimeAccounts.onOutdated` call the same owner; same person: old conversation, no hand-over (e2e "a new sign-in while an agent works") |
| UC-008 | Confirmed | `RootWakeRule`: closed Task and history before the restore, history again after it; a closed Task refuses the post itself |
| UC-009 | Confirmed | `RestartResumer` calls the same waker with its reminders; order, checks and log words compared with the old code: the same. The limit of 3 is now one for the node instead of one per call, as the design says |

## Supported Product Scenario And Reachability Gate (Mandatory)

The scenarios used are UC-001 to UC-009, all `Supported Normal Scenario` in the requirements, with their entry surfaces and
evidence there. No further scenario was needed for a finding.

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Goal Or Event | Entry Surface | Shape | Path / Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-001 to 006 | User | The user | Go on working on another account | Switch, desktop and phone | Normal | `useAccount` -> stops -> answer -> wake | Requirements; e2e | Supported Normal Scenario | Use |
| SC-2 | UC-007 | System | AutoByteus | The sign-in belongs to somebody else, or is new | Sign-in end, a reading, Remove | Normal | same owner | Requirements; e2e | Supported Normal Scenario | Use |
| SC-3 | UC-009 | System | AutoByteus | Restart after an update | Server start | Normal | `RestartResumer` -> `RunWaker` | IMP-06, IMP-24 | Supported Normal Scenario | Use |
| SC-5 | UC-005; REQ-005 | User | The user | Go on after the usage limit | Close or update AutoByteus, open it, Switch | Normal | Restart -> only some roots are loaded -> Switch -> `LimitStoppedRuns.find` | REQ-005: an agent that failed at the limit "continues too", also one unloaded meanwhile; the design's validation of UC-005: "also after a restart of AutoByteus" | Supported Normal Scenario | Use |
| SC-4 | Principle 17; REQ-006 | Contract | A developer or agent | Reads the module's document to call the mutation | `docs/modules/agent_runtimes.md` | Normal | The document names what the API answers | `DESIGN.md` rule 9 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Reality Check | Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | A module document still says the switch answers `workingAgentsStopped` | SC-4 | Anyone who reads that section; no coincidence | A query with that field is refused | `autobyteus-server-ts/docs/modules/agent_runtimes.md:258` | `Promote` | This ticket | CR-001 |
| C-2 | `WakeTarget.historyRoot`: an addition the design did not cover (the implementer's question 1) | UC-003 | A working Org agent at a Switch: ordinary | Without it no Org agent continues (IMP-15) | `run-waker.ts`, `root-wake-rule.ts`, `runtime-account-restart.ts` `withHistoryRoot` | `Reject` | — | Right as it is: a fact about where the history is, not a reason to wake; the unit's own Task is still asked; the Org is asked before and after the restore. Recorded in the handoff. That updates do not do it yet is FU-003 |
| C-3 | "Delivered" now counts any notice row with a `preface` (question 2) | UC-001, UC-006 | — | None: the hand-over is the only shown preface text on a notice row (its row keeps it because it has no row of its own) | `runtime-handover-reader.ts`; writers of `preface` searched; reader tests for both cases | `Reject` | — | Correct |
| C-4 | Applications left out by the stored owner (question 3) | UC-005 | — | None: a stopped run no longer shows its live profile, and the working runs are read before their stop | `limit-stopped-runs.ts`, `run-failure-facts.ts` | `Reject` | — | Correct, and what the design's Dependency Rules ask for |
| C-5 | `limit-stopped-runs.ts` imports types from `model-routing` and `runtime-management`, which the rules table does not name | Principle 11 | — | None: they are the types of the functions the table does name (`failureFactsOf`, `accountInUse`); no new reciprocal folder pair | IMP-19 | `Reject` | — | No edge against the plan |
| C-6 | A summary line "2 failed" in the recorded e2e run | UC-003 | A server that is closing: the end of the test file | None | Full log of IMP-18: "activation admission is closed for process shutdown" | `Reject` | — | The test node was shutting down |
| C-7 | After a restart, a Switch does not look at an Org's agents that stopped at the limit | SC-5 | See the reality check in Review Round Meta; no coincidence | They stay stopped; the user must press Continue or write to each | E2E-02, four runs; code path under CR-002 | `Promote` | This ticket | CR-002 |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Fail (round 2) | UC-005 after a restart: E2E-02. The other paths: table above; IMP-18, 24; API/E2E round 1 | CR-002 |
| Matches approved supplemental artifacts | 1 | Pass | Notice text and switch texts match the requirements and the design's table, en and zh-CN | None |
| Data contract followed | 2 | Pass | One new sender id; the answer has only `agentsNotStopped`, and server, generated type, web and tests agree | None |
| Persisted-data decision followed | 2 | Pass | No stored shape changes, no migration; the reader rule reads rows as they are | None |
| Reusable owned structures | 2 | Pass | `isSameAccount` serves `mayReopen` and `isConversationOnAnotherAccount` | None |
| Shared-structure tightness | 2 | Pass | `AccountChangeTarget` extends `WakeTarget` with its own two fields; `historyRoot` is optional with one meaning | None |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-005 in the design's order; answer after the stops, before the wake | None |
| Off-spine concerns | 3 | Pass | Notices, finder and rule are each called by their owner | None |
| Task design health assessment present and preserved | 4 | Pass | The wake moved out of `RestartResumer`, no second wake | None |
| Ownership boundaries | 4 | Pass | One waker, one claim owner, one stop owner | None |
| Existing capability reuse | 4 | Pass | `busy-runs`, `TurnFailureClaims`, `createRunFailureFacts`, `AgentMemoryLocationService`, `DelegationIndex` | None |
| Repeated coordination | 4 | Pass | All four causes call `restartOutdatedRuns` | None |
| No unjustified duplication | 4 | Pass | The old stopper and the wake code in `RestartResumer` are gone | None |
| Empty indirection | 4 | Pass | `WakeNotices` has two real implementations | None |
| Authoritative Boundary Rule | 4 | Pass | Runs are stopped and woken only through their roots or `AgentRunService` | None |
| Dependency graph | 5 | Pass | IMP-19: no new reciprocal folder pair; the three listed groups were cyclic before and got plan edges (C-5). `agent-execution` and `runtime-management` do not import `restart-resume` | None |
| Visible dependencies | 5 | Pass | All passed in; the late `bindStop` is removed | None |
| Interface clarity | 6 | Pass | `restartOutdatedRuns(kind)`, `wake(targets, notices, label)`, `find(kind, besides)` | None |
| Separation of concerns | 7 | Pass | One owner for each new file | None |
| File placement | 7 | Pass | `restart-resume/`, as designed | None |
| Layout | 7 | Pass | Five files of 27 to 153 lines | None |
| Naming | 8 | Pass | "Account change" is one name in code, notice, label and glossary | None |
| Patch-on-patch | 9 | Pass | The Org fix is part of the wake's input, not a branch around it | None |
| Test scenarios and assertions | 11 | Pass | E2E goes through the real mutation, sign-in, socket and `delegate_task`; notices are counted at the program | None |
| Fixtures and helpers | 11 | Pass | Shared fixtures extended | None |
| No stale tests | 11 | Pass | The stopper's test is replaced; no test names a removed item | None |
| Tests changed outside the picked groups | 11 | Pass | None | None |
| Added tests' folder and name | 11 | Pass | `run-waker`, `limit-stopped-runs`, `runtime-account-restart`, `account-change-notice` in `unit/restart-resume/` | None |
| Catalog entries and check | 11 | Pass | IMP-21 `OK` | None |
| API/E2E readiness | 11 | Pass | Recorded runs cover the picked unit, integration and web groups | None |

## Source File Size And Structure Audit (If Applicable)

Files over 220 lines, or with more than 100 changed lines. The other changed files have 14 to 210 non-empty lines and small deltas.

| Source File | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `srv/agent-collaboration/delegation/delegation-index.ts` | 492 | 499 | Pass | Pass (+8) | Pass | Pass | None | None; the next addition needs a split |
| `srv/compositions/build-studio-server.ts` | 495 | 497 | Pass | Pass (14) | Pass | Pass | None | None |
| `srv/runtime-management/agent-runtimes/agent-runtime-status-service.ts` | 434 | 434 | Pass | Pass (4) | Pass | Pass | None | None |
| `srv/agent-memory/services/runtime-memory-event-accumulator.ts` | 332 | 335 | Pass | Pass (3) | Pass | Pass | None | None |
| `srv/api/graphql/types/agent-runtimes.ts` | 294 | 293 | Pass | Pass (5) | Pass | Pass | None | None |
| `web/components/settings/agent-runtimes/AgentRuntimeAccounts.vue` | 234 | 233 | Pass | Pass (11) | Pass | Pass | None | None |
| `srv/restart-resume/run-waker.ts` | new | 153 | Pass | Pass (163) | Pass | Pass | None | None |
| `srv/restart-resume/restart-resumer.ts` | 204 | 99 | Pass | Pass (163) | Pass | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The GraphQL field is removed without an alias |
| No legacy old-behavior retention in changed scope | Pass | "A message to continue" is gone from the texts |
| Dead code removed in the touched files and modules | Pass | Repository search for the removed names finds only CR-001 |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type | Evidence | Why | Action |
| --- | --- | --- | --- | --- |
| `workingAgentsStopped` in `autobyteus-server-ts/docs/modules/agent_runtimes.md:258` | Stale document text (not code) | CR-001 | The field no longer exists | Correct the sentence |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the switch's behavior and answer changed. All affected documents are updated except one sentence (CR-001).
- Files or areas likely affected: `autobyteus-server-ts/docs/modules/agent_runtimes.md`, the `useAgentRuntimeAccount` bullet

## Additional Material Premise Validation (When Required)

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001, MP-002, MP-003 | Confirmed | — |
| MP-004 | Confirmed (not reachable) | — |

New or reclassified premises: None

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-002 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | None |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | None |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | None |
| 5 | `Dependency Graph And Direction` | 10 | None |
| 6 | `API / Interface / Query / Command Clarity` | 10 | None |
| 7 | `Separation Of Concerns And File Placement` | 10 | None |
| 8 | `Naming Quality And Local Readability` | 10 | None |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | None |
| 10 | `Cleanup Completeness` | 9.5 | CR-001 |
| 11 | `Tests And API/E2E Readiness` | 10 | None |

Categories 2 to 11 are carried from CRR-001. Overall: 9.7.

## Findings

### CR-001 — A module document still names the removed answer field

- Severity: `Low`; category 10, `Cleanup Completeness`
- Protects: REQ-006 and the clean removal of `workingAgentsStopped` (candidate C-1)
- Problem: `autobyteus-server-ts/docs/modules/agent_runtimes.md:258` says `useAgentRuntimeAccount` "answers `workingAgentsStopped` and `agentsNotStopped`". The first field no longer exists, so a caller who follows the document gets a refused query. The section above it was updated.
- Required action: say that it answers `agentsNotStopped`, which does not undo the switch, and that working runs then continue. One sentence.
- Classification and owner: a one-sentence document correction. It does not hold up API/E2E; the implementer or the delivery engineer's documentation sync corrects it before the merge.

### CR-002 — After a restart, a Switch does not continue an Org's agents that had stopped at the usage limit

- Severity: `High`; category 1, `Runtime Correctness And Behavioral Fidelity`
- Protects: UC-005, REQ-005, AC-006 (candidate C-7, scenario SC-5)
- Problem: `srv/restart-resume/limit-stopped-runs.ts`, `roots()`, looks into `running.liveRoots()` and `delegations.openLocalRuns()` only. A restart loads just the Agent and Team runs a person started whose entry agent was running (`srv/restart-resume/running-run-record.ts`, `RECORDED_KINDS`; `running-run-recorder.ts`, `liveEntryRoots`). It never loads an Org's units, on purpose (autobyteus-638 DEC-004: a message restores them), and they are not delegated runs. So neither source names them: no target, no log line, and the summary says "0 skipped".
- The same cause reaches further (read in the code, not run): a person-started Team whose member stopped at the limit while its coordinator was not running is not recorded either, so it is not loaded after a restart. The failing test starts the coordinator first for that reason.
- Origin: the design, followed as written. DS-003 reads "each loaded root and each open delegated run", while its spine table says "loaded and unloaded runs alike" and its validation of UC-005 says "also after a restart of AutoByteus". Its risk list takes "not loaded" to mean that the user stopped or archived the run; after a restart that is not so. Only the peer-started run was recorded as known and left; the Org's units were not.
- Required action: the design names where the finder learns of runs whose root is not loaded and that nobody stopped, archived or deleted, for each kind of root; then the implementation follows. The checks after that need no change: E2E-01 shows that the same two Org agents are found and woken when their roots are loaded, and `RootWakeRule` with `historyRoot` refuses a stopped or archived Org. The design may instead accept a narrower rule only with the user's approval, because REQ-005 promises this.
- Classification and owner: `Design Impact`, Solution Designer
- Review gap: yes, mine. The evidence was in the source at round 1: `roots()` has two sources, and `RECORDED_KINDS` says what a restart loads. I accepted "delegated runs are the unloaded ones" and named the Org's agent at the limit only as untested; I did not ask which roots a restart loads.

## Follow-ups

- Round 2 added none. FU-003 (an update restart does not continue a working Org agent) is another gap: there the run is found and refused; here it is never looked at.
- Follow-ups round 1 added: None. FU-002 to FU-005 in `follow-ups.md` were read; I agree that they are outside this ticket.

## Classification

- `Design Impact` (CR-002). Not a test fault, not runtime-only behavior, and not a requirement gap: REQ-005 is clear. Size `Medium` and risk `High` stay right.
- CR-001 stays an open `Low`; correct it in the same implementation round.

## Recommended Recipient

- `/solution_designer`. Afterwards the changed design goes the usual way: architecture review, implementation, source review, API/E2E.

## Residual Risks

- API/E2E round 1 proved the real vendor programs with invented accounts and a scripted model. A vendor's handling of a real second account stays with the user's next switch.
- Accepted in the architecture review: a peer-started run that stopped at the limit and was not loaded since a restart is not found; a failed sign-in also stops the runs.
- `delegation-index.ts` (499) and `build-studio-server.ts` (497) are at the 500-line limit; a merge that adds lines there needs a look.

Checks run in this review: `git fetch` and a trial merge with `origin/personal` (`a7fef927d4`): clean, no file changed on both sides;
`scripts/check_secrets.sh origin/personal..HEAD`: pass; `git diff --check`: clean; a repository search for the removed names.
No test was run again; the recorded runs hold.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass` (E2E-02 is an ordinary use)
- Material-Premise Gate: `Pass`
- Score: category 1 is 7 (CR-002), category 10 is 9.5 (CR-001); overall 9.7. The rest is carried from CRR-001
- Failure Origin (when applicable): `Design Impact`: DS-003's sources of roots miss runs whose root a restart does not load. An earlier review gap too
- Recommended Recipient (when applicable): `/solution_designer`
- Notes: the new restart case is right and stays; it is red until the fix
