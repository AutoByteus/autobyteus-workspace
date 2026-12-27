# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-016, Approved)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (not read again)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (by ID)
- Design Spec Reviewed As Context: `design-spec.md` (SR-017), with `autobyteus-server-ts/docs/design/runtime_switch.md`
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Relevant Solution Revision IDs: SR-014, SR-015, SR-016, SR-017
- Design Review Report Reviewed As Context: `design-review-report.md` (verdicts and Residual Risks)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (by ID)
- Relevant Architecture Review Revision IDs: ARCH-REV-012 to ARCH-REV-015
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-006)
- Relevant Implementation Revision IDs: IR-006
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-006`
- Current Review Round: 6
- Review Scope: `Full Re-Audit`
- Review Scope Evidence (round >1): the design changed. DS-001 to DS-003 run differently, DS-005 and its table are gone, the REST answer has other fields, and a switch can now end a binding
- Trigger: `/implementation_engineer`, IR-006 on ARCH-REV-015
- Prior Review Round Reviewed: 5 (`CRR-005`, Pass, on the replaced design)
- Latest Authoritative Round: 6
- Coverage, API/E2E and delivery inputs, failing cases: `N/A` this round

Paths are under `autobyteus-server-ts/src/` unless they start with a package name. `orch/` = `application-orchestration/`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none

## Review Scope

- Changed implementation and behavior reviewed: `eac3eda3cb` and `061119df04` on `518979d4ad` (102 files), and the ticket documents of `acc9fb09e4`. Earlier rounds read the rest of the ticket's change against `802029f87b`; the scopes of rounds 1 to 5 are in this file at commit `166b619beb`.
- Files / areas reviewed: every changed source line of server, web and contract; the documents; every changed test.
- Read, unchanged but relied on: the Team's `updateSelections` and its save under the fences, the fence and release of a run (`agent-run-termination.ts`, `releaseExactRun`), the lifecycle service's activation, the run observer and both lifecycle observers, the terminal transition, the page's stream subscription and its source.
- Compared with `802029f87b`: the files the design restores (both stores, recovery, reentry, observer service, `runtime-management`, both lifecycle observers, all of `agent-team-execution`) have no difference left.
- Explicit exclusions: live runtimes; the untracked `dist/` folders.
- Run by me: nothing. IMP-45 to IMP-57 ran on this code and were read, not repeated.

## Use Cases And Behavior Basis

- Approved requirements basis understood: a Save switches every conversation at once; an agent at work is stopped, switched and told to go on; nothing waits, nothing is tried again later, nothing goes back; a new runtime that does not start leaves the conversation on the saved launch, and Configure says so.
- Design spec's use cases and production paths verified against the implementation: yes.
- Design review report and round confirmed: ARCH-REV-015 (Pass on SR-017).
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001, 002, 004, 005, 010, 011 | Confirmed | Host service → `ApplicationLaunchSaveService.save` → `upsertOverride` / `removeOverride` answer the launch before and after → each reached binding's `switchToSaved` in its queue, at most four at once → `ApplicationSavedLaunchSwitches.switchOne` reads what Configure gives then, compares, and switches. A member only if the entry's agent is at that address | — |
| UC-003 | Confirmed | Checks first; `workOf` just before the stop (status, reported tasks, Codex asked for 1 s); `switchBoundRunAsOwner(…, "all")` in one lane turn, or `updateSelections` for the one member; pages told; then the notice through the run's own input, still in the queue. The person's message waits in that queue, so it comes after the notice | — |
| UC-006 | Confirmed | Refused: nothing stopped. Commit failed: the old launch started again, notice. Not started: launch stays, `notStarted` in the answer; an agent's binding, ATTACHED or FAILED, is ended in the same queue operation, observer detached first, so the end is told once; a member's Team stays open, and its refused message carries the reason | — |
| UC-007 | Withdrawn | Table, store, triggers and timer are gone from source and tests | — |
| UC-008, UC-013 | Confirmed | `activateStarted` unchanged since round 4 | — |
| UC-009 | Confirmed | As before with `"idle"`: a pick stops no agent at work in its own chat. `savePick` reaches all conversations, the picked one too, which answers `already` | — |
| UC-012 | Confirmed | Binding stays attached except when the run is left down, as REQ-009 now says | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-009, REQ-010, AC-012 | User | A person with an application whose team runs on a model of his own server (LM Studio, Ollama, or an OpenAI-compatible endpoint) | AutoByteus was started while the server is off, so a member's answer failed; he wants to go on with another model | "Switch and continue" on the failed answer, or the model at the chat's top | Normal | below, CR-001 | Configure shows the pick for that member; the other conversations follow | UC-009 names the failed answer; both kinds of model are offered in Configure | `Supported Normal Scenario` | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check: Who Does This Whole Sequence, And Why; Coincidences It Needs | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | A pick for a team member is saved only if every other member's model and the team's shared default can be used now | S-1 | The person of S-1: the model server is off, so he picks another model. That is the reason for the pick, not a coincidence. Coincidences: none | The chat switches; the save is refused and only logged; Configure and the other conversations stay on the model that is down | Probe, four cases with a control | `Promote` | This ticket | CR-001, resolved in round 2 |
| C-2 | The same three-field type is added twice | Principle 14 | Structural | A Save's switch is compared in one type and handed over in the other | `orch/domain/conversation-switch.ts:5`, `application-platform/execution/application-execution-scope-contracts.ts:100` | `Promote` | This ticket | CR-002, resolved in round 2 |
| C-3 | Two changed tests have no row in the Test Impact Plan | TESTING.md, test catalog | Structural | The next role can't see from the plan that they changed, or why | see CR-003 | `Promote` | This ticket | CR-003, resolved in round 2 |
| C-4 | The SDK's comment on `switchModel` is out of date | REQ-009 | Structural | An author reads about an end that no longer happens; following it does no harm | `autobyteus-application-sdk-contracts/src/index.ts:277-281` | `Promote` | Follow-up | FU-003: the design changes no SDK package |
| C-5 | A pick made by an application's backend (`agentExecution.switchModel`) is saved in Configure too | DEC-008 | The documented use of that call passes on what the person chose in the chat | Same as a pick | `docs/custom-application-development.md`, chat panel section | `Reject` | — | It is the person's choice, and the document says it is saved |
| C-6 | A switch that keeps failing is tried before every message | UC-006 | — | Each try costs a stop and a start; the message is taken | Design, Key Tradeoffs; REQ-006 | `Reject` | — | Asked for by REQ-006 |
| C-7 | The at-rest rule does not ask why the run came to rest (the implementer's point 1) | REQ-003 | — | A stop can't start a stopped run again: `endBinding` detaches the observer before it stops the run | `orch/services/application-orchestration-host-service.ts:429-436` | `Reject` | — | Correct as written |
| C-8 | A background task that ends in a preClose hook can start one attempt at shutdown (point 2) | UC-007 | Someone quits while a native command runs and a switch waits; possible, harmless | Switched and then stopped, or the row stays: both are right after the restart | continuation service `dispose`; platform lifecycle `stop` | `Reject` | — | No code needed |
| C-9 | Configure left open shows the old model after a pick | UC-009 | Needs a second window: the panel is built and loaded again whenever it is opened | — | `ApplicationShell.vue`, `useApplicationLaunchSetup.ts` | `Reject` | — | Not reached in ordinary use |
| C-10 | After a pick in a single agent's chat, the chat has no connection | REQ-007, UC-004, UC-009 | `API-23`, `API-23b` | A later Save, or work from the application, does not show | CR-004 | `Promote` | This ticket | CR-004, resolved in round 4 |
| C-11 | A Codex background command does not count as work | REQ-003, UC-003 | `API-32` | The Save ends the command | CR-005 | `Promote` | This ticket | CR-005, resolved in round 4 |
| C-12 | A model change on AutoByteus's own runtime hands over a conversation nobody has spoken in | REQ-011, UC-008 | `API-08` S3 | The agent is told to take over work that does not exist | CR-006 | `Promote` | This ticket | CR-006, resolved in round 4 |
| C-13 | Spoken, switched to Codex, AutoByteus restarted before the next message: the chat has a lost-session row (O-1) | — | He saves and AutoByteus restarts before he writes: possible, one coincidence | Answered with the hand-over; nothing is lost | `API-35`, `API-35b`; design, "restore as today" | `Reject` | — | No criterion covers it and the design accepts it. The Solution Designer may weigh it with the others |
| C-14 | `endRun` still handles a run that was not prepared (`null`), which no caller passes | Cleanup (Principle 17) | Structural | A reader looks for the case of an ended run that nobody has any more | `orch/services/application-run-binding-continuation-service.ts:317, 323, 327`; callers at 238 and 310 | `Promote` | This ticket | CR-007, resolved in round 5 |
| C-15 | The store's comment names an owner that no longer reads and removes the rows | Cleanup (Principle 17) | Structural | — | `orch/stores/application-conversation-switch-store.ts:63` | `Promote` | This ticket | CR-008, resolved in round 5 |
| C-16 | After an update replaced a member's agent, the first model picked at that member in an ended conversation is refused | UC-009 | He updates, opens an old conversation and picks a model before he writes. One coincidence: the update replaced exactly this member | `switchMember` names the old agent's run, the reopen puts the new agent there, and the switch answers "it is not a configured member of this Team". The second pick works | Read: the same service `switchMember`, `team-member-runtime-switch.ts:33`; the same code is on `802029f87b` | `Promote` | Follow-up | FU-011: it comes with autobyteus-87 and is there without this ticket |
| C-17 | While a switch waits for a Codex command, Codex is asked every 2 s, without an end | REQ-003 | A development server that keeps running; ordinary | One request and one read of the row every 2 s; nothing is stopped or started | `application-waiting-switch-follow-up.ts` | `Reject` | — | Decided then; the repetition is gone since SR-016 |
| C-18 | Four texts still describe the replaced design | Cleanup (Principle 17), design Removal Plan | Structural | A reader of the module document looks for a step that does not exist; the notice's comment promises a way back that the user refused | see CR-009 | `Promote` | This ticket | CR-009 |
| C-19 | Six changed test files have no row in the Test Impact Plan | TESTING.md, test catalog | Structural | The next role can't see from the plan that they changed, or why | see CR-010 | `Promote` | This ticket | CR-010 |
| C-20 | A Codex team member with only a command in the background is not told to go on when its save fails after its stop (the implementer's known gap) | REQ-003, AC-006 | Someone saves while a Codex command outlives its turn, and the write of the team's record fails at that moment. Two things that have nothing to do with each other | The command ends; the refusal is shown in Configure; the next message reaches the member | `orch/services/application-saved-launch-switches.ts:182`, `agent-team-execution/services/team-launch-save.ts` `saveFenced` | `Reject` | — | Needs a coincidence; nothing is lost for good |
| C-21 | `saveMemberLaunch` has no `mayStop` argument, unlike the design's table | Design, Interface Boundary Mapping | Structural | One caller, one value; a pick uses `switchMemberRuntime` | `application-platform/execution/application-execution-scope.ts:133` | `Reject` | — | The simpler form is right |
| C-22 | A program that never ends its interrupted turn leaves that turn open on the page's stream, so the page is not told of the switch at once | REQ-007 | A hung program at the moment of a Save | The turn that goes on ends, and the page reads then; a conversation whose run is down closes its stream | `application-agent-streaming/services/application-agent-stream-subscription.ts` `conversationChanged` | `Reject` | — | It mends itself |
| C-23 | AutoByteus ends in the seconds in which a Save starts a runtime: the start is refused and the binding ends | REQ-009 | He saves and quits at once: possible, one coincidence | The next message opens the conversation again on the saved model | `switch-bound-run-as-owner.ts`, `endWithoutRun` | `Reject` | — | Harmless |
| C-24 | The SDK's comment on `switchModel` says the binding stays attached, without the exception of a runtime that does not start | REQ-009 | Structural | Its advice (reopen, subscribe again) is right in that case too; the guide for application authors names the exception | `autobyteus-application-sdk-contracts/src/index.ts:277-281`, `docs/custom-application-development.md` | `Reject` | — | No reader is misled into something wrong |
| C-25 | The person's Stop of a team member now closes the member's input before the interrupt, so a member whose release fails takes no message until it is stopped again | Preserved behavior | A Codex member whose turn does not end within the limit | Before, that Stop could wait without an end | `configured-agent-execution-handle.ts:227`, design Risks | `Reject` | — | Decided and reviewed (AR-014) |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | `Pass` | The paths above, traced in the code. On a built server: SV-01, SV-07, SV-08 (stopped, switched, told), SV-10, SV-11 (runtime does not start) in IMP-50; AC-016 in IMP-54 | — |
| Approved behavior-defining supplemental artifacts | 1 | `N/A` | None exist | — |
| Data contract followed | 2 | `Pass` | `switched`, `notStarted[]`, `notSwitched[]`; a binding counts once, in the designed order | — |
| Approved persisted-data transition decision followed | 2 | `Pass` | No new record; nothing reads the withdrawn table, which was never released | — |
| Reusable owned structures | 2 | `Pass` | `runWorkOf` and `stoppedWorkLines` serve the account change too; its text and rule are unchanged | — |
| Shared-structure/data-model tightness | 2 | `Pass` | `interrupted` and `notStarted` stand once in the switch's answer | — |
| Data-flow spine preserved | 3 | `Pass` | DS-001 to DS-004, DS-006 run through the designed owners in order | — |
| Off-spine concern clarity | 3 | `Pass` | "Conversation switched" is told, not called into the main line | — |
| Task design health assessment preserved | 4 | `Pass` | One way to switch a live run, for pick and Save | — |
| Ownership boundary preservation and clarity | 4 | `Pass` | The run says whether it works, the lifecycle stops and starts it, the continuation service ends the binding | — |
| Existing capability/subsystem reuse | 4 | `Pass` | The account change's stop, the Team's "stop working and save", the input as notice | — |
| Repeated coordination ownership | 4 | `Pass` | One operation, no timer, no second trigger | — |
| No unjustified duplication | 4 | `Pass` | — | — |
| Empty indirection | 4 | `Pass` | `saveMemberLaunch` maps the Team's results and picks this member's interruption | — |
| Authoritative Boundary Rule | 4 | `Pass` | The host reaches both writes and switches only through the two services | — |
| Dependency graph | 5 | `Pass` | IMP-53: no new reciprocal folder pair. Three findings inside a group that was cyclic before, by type imports; the disposition in the handoff is right | — |
| Visible dependencies | 5 | `Pass` | By constructor; the shutdown step of the removed triggers is gone with them | — |
| Interface boundary clarity | 6 | `Pass` | `mayStop` and `modelCheck` must be given by every caller | — |
| Separation of concerns and file responsibility | 7 | `Pass` | See the size audit | — |
| File placement | 7 | `Pass` | — | — |
| Flat-vs-over-split layout | 7 | `Pass` | — | — |
| Naming quality | 8 | `Pass` | `interruptAndRelease`, `interruptWithLimit`, `switchBoundRunAsOwner` say what they do for both callers | — |
| Patch-on-patch complexity control | 9 | `Pass` | The change removes more than it adds (1849 against 2362 lines) | — |
| Relevant test scenarios and assertions | 11 | `Pass` | Order of pages, notice and end is asserted; the exact text for an agent and a member; the limit for both | — |
| Test fixtures/helpers | 11 | `Pass` | `061119df04` makes the scripted Codex end an interrupted turn, as Codex does; no assertion was weakened | — |
| No stale, duplicated or compatibility-only tests | 11 | `Pass` | The tests of the stored switch, the rest signal and the update are removed with them | — |
| Test Plan And Placement: outside the picked groups | 11 | `Fail` | All in the picked groups; six changed files have no decision | CR-010 |
| Test Plan And Placement: folder and name of added tests | 11 | `Pass` | `switch-bound-run-as-owner.test.ts` in `runtime-switch` | — |
| Test Plan And Placement: catalog | 11 | `Pass` | IMP-48: `3833 test files in 66 groups … OK` | — |
| API/E2E readiness | 11 | `Pass` | — | — |

## Source File Size And Structure Audit (If Applicable)

Files with a signal, against `802029f87b`; every other changed source file is under 410 lines with a small delta.

| Source File | Non-Empty Lines Before (base branch) | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | 500 | 500 | `Pass` | `Pass` (2 lines changed) | — | `Pass` | — | None |
| `orch/services/application-orchestration-host-service.ts` | 488 | 486 | `Pass` | `Pass` | Thin entries only | `Pass` | — | None; the next addition needs a split |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts` | 498 | 480 | `Pass` | `Pass` | — | `Pass` | — | None |
| `orch/services/application-run-binding-continuation-service.ts` | 321 | 401 | `Pass` | `Pass` (156) | The binding between its turns, and its end when a run is left down | `Pass` | — | None |
| `orch/services/application-saved-launch-switches.ts` | new | 205 | `Pass` | `Pass` (205) | One conversation's switch for a Save | `Pass` | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | — |
| No legacy old-behavior retention in changed scope | `Pass` | No waiting, retry or way back is left |
| Dead code removed in the touched files and modules | `Pass` | Every name of the Removal Plan searched in source, tests and docs; unused-name scan clean (IMP-49). Four texts are left: CR-009 |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| The four texts of CR-009 | Document, comments, test text | CR-009 | They describe what no longer exists | Correct them |

## Docs-Impact Verdict

- Docs impact: `Yes`; done but for CR-009, first item
- Why: what a Save does to a working agent, when a binding ends, the refused message's reason
- Files or areas likely affected: `runtime_switch.md`, `GLOSSARY.md`, `docs/custom-application-development.md`, `autobyteus-web/docs/{applications,agent_execution_architecture}.md`, server `application_orchestration.md`, `application_communication_model.md`, `run_events.md`, `codex_raw_event_mapping.md`

## Additional Material Premise Validation (When Required)

`None` new. The withdrawn mechanisms' premises (MP-2, MP-5 to MP-9) no longer carry anything in the code.

## Findings

### CR-009 — Low: four texts still describe the replaced design

- Category: 10 (`Cleanup Completeness`). Classification: `Local Fix`, implementation.
- Protects: the design's Removal Plan ("their tests … and docs"), Principle 17.
- Evidence:
  1. `autobyteus-server-ts/docs/modules/application_orchestration.md:334-335`: a reentry "starts the switches that wait for its conversations (without waiting for them)". `recoverParticipants` does nothing of the kind any more.
  2. `agent-execution/input/runtime-change-notice.ts:18-19`: the notice is true too when the agent goes on with the launch it had, "because the new one did not start". That is the way back the user refused (DEC-011). An agent goes on with its old launch only when the new one was **not saved**; when the new one does not start it gets no notice.
  3. `agent-execution/services/agent-run-manager.ts:31`: the limit is described as an account change's only; a Save, a person's Stop of a member and "stop working and save" use it now.
  4. `autobyteus-web/components/mobile/applications/__tests__/MobileApplicationConfigure.spec.ts:223`: the sample message has the removed sentence "It is tried again with its next message."
- Response: correct the four texts. No behavior is concerned.

### CR-010 — Low: six changed test files have no decision in the Test Impact Plan

- Category: 11 (`Tests And API/E2E Readiness`). Classification: `Local Fix`, implementation (the handoff).
- Protects: the test catalog's rule that each test a change touches has its decision; the same as CR-003.
- Evidence: `architecture/others/application-framework-boundaries.test.ts`, `application-key-problem.test.ts`, `application-team-input-root-dispatch.test.ts`, `application-run-failure-reporting.test.ts` (all `unit/application-orchestration/` but the first), `unit/application-agent-streaming/application-agent-account-move.test.ts`, `unit/application-platform/application-launch-configuration-service.test.ts`. The changes themselves are right: removed ports and phases, and the new answer of the configuration service.
- Response: name them in the rows they belong to.

Resolved: CR-001 to CR-008, see `code-review-revision-record.md`.

## Follow-ups

- Follow-ups this review added: none this round; earlier FU-003 (done in this ticket), FU-011. FU-014 (the implementer's) is rightly a follow-up: the line is on the base.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | — |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 9.5 | CR-009 (`Low`) |
| 11 | `Tests And API/E2E Readiness` | 9.5 | CR-010 (`Low`) |

- Pass bar `9.2` in every category: met.
- Overall: `9.9/10`

## Classification

`N/A` (Pass). CR-009 and CR-010 are `Local Fix`; they change no behavior, hold nothing up, and go in with the next implementation change on this branch, at the latest with the merge below. Size `Medium` and risk `High` stay right.

## Recommended Recipient

- `/api_e2e_engineer`; `/implementation_engineer` is informed

## Residual Risks

- **The target branch has moved with server code.** `origin/personal` now holds autobyteus-979 (an agent switches an account; the handoff's "no server change" is out of date). A trial merge conflicts in `restart-resume/runtime-account-restart.ts`, where this ticket put the question "does it work?" into `runWorkOf`, and in `application-account-switch.e2e.test.ts`, `GLOSSARY.md` and `docs/design-cases.md`. The source conflict is implementation work, and its result needs a look by this role.
- **The secret gate stops a push** at `probes/api-e2e/live-host.mjs:131` (commit `092a0d8f0e`, API/E2E's). I read the line: a made-up key for a scripted model. The ticket's documents name that commit and later ones, so an exact entry in `.gitleaks.toml` (this commit, this path, this value, as the one for autobyteus-792) does less harm than a rewrite. To be settled before the push.
- Not run anywhere yet: a stop at work on a real Codex, Claude or Antigravity program; a program on a built server that never answers the interrupt (unit-tested for agent and member).
- A Codex member with only a background command, whose save fails after its stop, is not told at once (C-20).
- `CONV-03` failed once in a run that a restart of AutoByteus cut off; cause not known. When it comes back, keep the text.
- Stopping a test node once printed `Application platform lifecycle cleanup failed`; cause not known. The shutdown step this ticket had added there is gone. If it comes back, keep the inner errors.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.9/10`; category 10: 9.5 (CR-009); category 11: 9.5 (CR-010)
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: two `Low` findings, texts only.
