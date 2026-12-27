# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-013, Approved)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (not read again)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (by ID)
- Design Spec Reviewed As Context: `design-spec.md` (SR-013)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Relevant Solution Revision IDs: SR-010, SR-011, SR-012, SR-013
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (by ID)
- Relevant Architecture Review Revision IDs: ARCH-REV-009, ARCH-REV-011
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (by ID)
- Relevant Implementation Revision IDs: IR-004
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Current Review Round: 4
- Review Scope: `Full Re-Audit`
- Review Scope Evidence (round >1): the stored row has a new field, the waiting switches have a new owner, autobyteus-87 rewrote parts of the same service, and the SDK's chat changed. So every structural check was made again on the parts this round changed or the merge touched. Parts neither reached (Configure's web source, the contract, the sample application) are carried from CRR-001 and CRR-002
- Trigger: `/implementation_engineer`, IR-004 on CRR-003 (API-REV-001)
- Prior Review Round Reviewed: 3 (`CRR-003`, Fail)
- Latest Authoritative Round: 4
- Coverage, API/E2E and delivery inputs, failing cases: `N/A` this round; the failure context of API-REV-001 is in this file at commit `e7e55ee211`

Paths are under `autobyteus-server-ts/src/` unless they start with a package name. `orch/` = `application-orchestration/`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none

## Review Scope

- Changed implementation and behavior reviewed: `origin/personal` `9f784903c0` against `84639b0a2e` (code head `25249ada28`), 102 files without the ticket folder.
- Files / areas reviewed: every changed server, contract, web and sample source file; the documents; the changed end-to-end tests and the tests of the new services; the two baseline test commits.
- Round 2: `git diff 84639b0a2e a81b33000e` without the ticket folder; every changed line read, and the changed sections of the requirements, design, design review and handoff.
- Round 4: `ccff8ce607`, the merge `fa1f62646c` (with `--remerge-diff`), `0c28ee9964` and `54c90eb137`; every changed source line and every changed unit, integration and end-to-end test read. Also read, unchanged but relied on: how a live and a stopped Team follow their definition, what restores a run at the start, Codex's list of background commands, the Team's `updateSelections`, and autobyteus-87's version of the continuation service.
- Explicit exclusions: live runtimes; the untracked `dist/` folders.
- Run by me: one probe with a control (`evidence/code-review/CRR-001-pick-not-saved*`), `check:module-cycles` on the head, and a comparison of every import of base and branch. In round 2: `check:module-cycles` again on `dc6e051fd3`. In round 4: nothing; IMP-31 to IMP-43 ran on the code as it is now and were read, not repeated.

## Use Cases And Behavior Basis

- Approved requirements basis understood: one runtime and model per agent or team member, changed in Configure or in a chat; all its conversations follow; working agents finish first; one that cannot switch goes on with its old model.
- Design spec's use cases and production paths verified against the implementation: yes.
- Design review report and round confirmed: ARCH-REV-011 (Pass on SR-013).
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none. REQ-010 says what must happen.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001, 002, 004, 005, 010, 011 | Confirmed | Host service → `application-launch-save-service.ts` `write`: one row for each changed leaf of the entry, naming its agent → `applyWaitingSwitches` per binding, at most four → `application-waiting-switches.ts` → `switchQuietRunInPlace` or `saveMemberLaunch`. An agent that an ended Team does not have yet: the row is kept (`joins`), and applied after the restore, before a message or a Continue | — |
| UC-003 | Confirmed | Row stays. Codex is asked before anything is stopped (`backgroundWorkOf`); tried again at `AGENT_AT_REST`, every 2 s where no rest is told, before an input, a reopen and a Continue | — |
| UC-006 | Confirmed | `switch-quiet-run-as-owner.ts`: the old launch is stored and started again; the reason is counted; tried again before the next input, which is taken either way | — |
| UC-007 | Confirmed | At the start after the bindings are observed; after an update after `takeUpOpenConversationsAgain`. In an open Team a row for an agent that left is removed | — |
| UC-008, UC-013 | Confirmed | `activateStarted` asks the activity inspector before the switch and before the restore: `none` is a plain start whose commit clears the pending switch | — |
| UC-009 | Confirmed | As before; the chat of the new SDK reads its page after a pick or a Continue and connects unless the page says ended | — |
| UC-012 | Confirmed | The binding stays attached; pages are told by a `TURN_COMPLETED` without a turn | — |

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
| C-14 | `endRun` still handles a run that was not prepared (`null`), which no caller passes | Cleanup (Principle 17) | Structural | A reader looks for the case of an ended run that nobody has any more | `orch/services/application-run-binding-continuation-service.ts:317, 323, 327`; callers at 238 and 310 | `Promote` | This ticket | CR-007 |
| C-15 | The store's comment names an owner that no longer reads and removes the rows | Cleanup (Principle 17) | Structural | — | `orch/stores/application-conversation-switch-store.ts:63` | `Promote` | This ticket | CR-008 |
| C-16 | After an update replaced a member's agent, the first model picked at that member in an ended conversation is refused | UC-009 | He updates, opens an old conversation and picks a model before he writes. One coincidence: the update replaced exactly this member | `switchMember` names the old agent's run, the reopen puts the new agent there, and the switch answers "it is not a configured member of this Team". The second pick works | Read: the same service `switchMember`, `team-member-runtime-switch.ts:33`; the same code is on `802029f87b` | `Promote` | Follow-up | FU-011: it comes with autobyteus-87 and is there without this ticket |
| C-17 | While a switch waits for a Codex command, Codex is asked every 2 s, without an end | REQ-003 | A development server that keeps running; ordinary | One request and one read of the row every 2 s; nothing is stopped or started | `application-waiting-switch-follow-up.ts` | `Reject` | — | Decided in DEC-016 and reviewed (ARCH-REV-009) |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | `Pass` | The paths above, traced again in the code. `API-23`, `API-23b` and `API-08` pass on this code (IMP-42), a scripted Codex command holds its switch (IMP-32), AC-018 and AC-019 pass on a built server (IMP-41) | — |
| Approved behavior-defining supplemental artifacts | 1 | `N/A` | None exist | — |
| Data contract followed | 2 | `Pass` | One row per conversation, with the agent it is for; written with the override, removed by `saved_at` or with its binding | — |
| Approved persisted-data transition decision followed | 2 | `Pass` | New table, no migration; its new column was never shipped without | — |
| Reusable owned structures | 2 | `Pass` | `isSameConversationLaunch`, `isSameExecutionResource` have one place | — |
| Shared-structure/data-model tightness | 2 | `Pass` | One launch type, the SDK's `ApplicationAgentModelChoice` | — |
| Data-flow spine preserved | 3 | `Pass` | DS-001 to DS-007 run through the designed owners in order; Codex is asked after the comparison and before any stop | — |
| Off-spine concern clarity | 3 | `Pass` | At rest and "conversation switched" are told, not called into the main line | — |
| Task design health assessment preserved | 4 | `Pass` | The live case of `switchAgent` no longer ends the binding | — |
| Ownership boundary preservation and clarity | 4 | `Pass` | One queue, one apply operation. The rows, and when to try again, now have one owner each; the continuation service keeps the queue and the binding | — |
| Existing capability/subsystem reuse | 4 | `Pass` | `updateSelections`, the activity inspector, 97's observed lifecycle | — |
| Repeated coordination ownership | 4 | `Pass` | Every trigger calls one operation; one timer per binding | — |
| No unjustified duplication | 4 | `Pass` | After the merge there is one copy of restore, end and idle end; a member's producer is built in one place | — |
| Empty indirection | 4 | `Pass` | `saveMemberLaunch` maps the Team's results | — |
| Authoritative Boundary Rule | 4 | `Pass` | The host service reaches rows and switches only through the two services | — |
| Dependency graph | 5 | `Pass` | IMP-40, `check:module-cycles` against `802029f87b`: no new reciprocal folder pair. Three findings, all inside groups that were cyclic before; the new edges are imports of types, in the design's directions. The code has not changed since | — |
| Visible dependencies | 5 | `Pass` | By constructor; the two listeners are connected in the composition before use and dropped at disposal | — |
| Interface boundary clarity | 6 | `Pass` | — | — |
| Separation of concerns and file responsibility | 7 | `Pass` | See the size audit | — |
| File placement | 7 | `Pass` | — | — |
| Flat-vs-over-split layout | 7 | `Pass` | — | — |
| Naming quality | 8 | `Pass` | "waiting" (a Save's switch) and "pending" (a stopped run's launch) stay apart | — |
| Patch-on-patch complexity control | 9 | `Pass` | — | — |
| Relevant test scenarios and assertions | 11 | `Pass` | The new cases failed before their fix (IMP-31, IMP-32, IMP-35). SV-08 has one member's command end while the other works. The across-update file installs real packages on a built server | — |
| Test fixtures/helpers | 11 | `Pass` | — | — |
| No stale, duplicated or compatibility-only tests | 11 | `Pass` | — | — |
| Test Plan And Placement: outside the picked groups | 11 | `Pass` | Every test changed in IR-004 has its row; `codex-runtime` was added for the scripted Codex, with the reason | — |
| Test Plan And Placement: folder and name of added tests | 11 | `Pass` | Two added files this round, each in its group's folder | — |
| Test Plan And Placement: catalog | 11 | `Pass` | IMP-40: `3836 test files in 66 groups … OK` | — |
| API/E2E readiness | 11 | `Pass` | — | — |

The two baseline fixes (the implementer's point 4) are right: `689f0209dc` gives two cases that take 3 to 5 s their own time limit; `734a69223f` follows the rule of autobyteus-97 that a failed binding which works again is `ATTACHED`. Neither weakens an assertion.

## Source File Size And Structure Audit (If Applicable)

Files with a signal; every other changed source file is under 420 lines with a small delta.

| Source File | Non-Empty Lines Before (base branch) | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `orch/services/application-run-binding-continuation-service.ts` | 321 | 404 | `Pass` | `Pass` (130 added, 35 removed) | The waiting switches moved out; what is left is the binding between its turns | `Pass` | — | CR-007 |
| `orch/services/application-orchestration-host-service.ts` | 488 | 487 | `Pass` | `Pass` | Thin entries only | `Pass` | — | None; the next addition needs a split |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts` | 498 | 480 | `Pass` | `Pass` | — | `Pass` | — | None |
| `orch/services/application-launch-save-service.ts` | 0 | 194 | `Pass` | `Pass` | — | `Pass` | — | None |
| `orch/services/application-waiting-switches.ts` | 0 | 177 | `Pass` | `Pass` | One owner: a binding's waiting switches, inside the queue of its caller | `Pass` | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | — |
| No legacy old-behavior retention in changed scope | `Pass` | The pick no longer ends a live binding |
| Dead code removed in the touched files and modules | `Fail` | CR-007 |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

| Item | Type | Evidence | Why It Must Go | Required Action |
| --- | --- | --- | --- | --- |
| The `null` case of `endRun` | Dead code | CR-007 | Its only caller was the pick's end of a run, which this ticket removed | Remove |
| The comment of `ApplicationConversationSwitchStore` | Out-of-date comment | CR-008 | The owner changed | Correct |

## Docs-Impact Verdict

- Docs impact: `Yes`, done
- Why: background commands, whose switch it is, when switches start after an update, the chat after a pick
- Files or areas likely affected: `GLOSSARY.md`, `docs/custom-application-development.md`, server `application_orchestration.md`, `run_history.md`, `codex_raw_event_mapping.md`, the SDK's comment on `switchModel`; all say so now

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-2, MP-5, MP-6, MP-7, MP-8, MP-9 | `Confirmed` | MP-8 and MP-9 read in the code: a member's own command decides whether it is asked again; an ended Team follows its definition only at its restore |

`None` new.

## Findings

Two open, both category 10, both an implementation-owned `Local Fix`. Neither changes behavior. CR-001 to CR-006 are resolved; the evidence for CR-004 to CR-006 is in `code-review-revision-record.md`, CRR-004, and their text in this file at commit `e7e55ee211`.

### CR-007 — dead code the merge left in the continuation service (`Medium`)

- Protects: the cleanup rule (Principle 17). Candidate C-14.
- Problem: in `orch/services/application-run-binding-continuation-service.ts`, `endRun` takes `prepared … | null` (line 317) and handles the `null` twice (`prepared?.cancel()`, line 323; `!prepared ||`, line 327). Only two places call it, lines 238 and 310, and both pass a prepared end. In autobyteus-87 the `null` came from a pick that ends a live run; this ticket removed that. The branch says "nothing to finish, already stopped", so the next person who changes how a run ends has to keep a case that can't happen. The handoff lists this branch as removed: it was, and the merge brought it back.
- Required action: take `null` out of the type and the two checks.

### CR-008 — the switch store's comment names the wrong owner (`Low`)

- Protects: the cleanup rule (Principle 17). Candidate C-15.
- Problem: `orch/stores/application-conversation-switch-store.ts:63` says "Only the continuation service reads and removes them". Since `0c28ee9964` that is `ApplicationWaitingSwitches`.
- Required action: name it.

Enough to check both: the server typecheck and `application-run-binding-continuation-service.test.ts`. No end-to-end run needs repeating.

## Follow-ups

- Follow-ups this review added: FU-003 (done in this ticket since SR-010), FU-011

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
| 10 | `Cleanup Completeness` | 8 | CR-007, CR-008 |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

- Pass bar `9.2` in every category: not met (category 10).
- Overall: `9.8/10`

## Classification

`Local Fix`, owned by implementation. Size `Medium` and risk `High` stay right.

## Recommended Recipient

- `/implementation_engineer`

## Residual Risks

- `CONV-03` failed once in a run that a restart of AutoByteus cut off; its error text is lost and its cause is not known (it passed twice after). TESTING.md Rule 9 asks for the cause: when API/E2E sees it again, keep the text.
- After such a pick, a new conversation still starts only when every member's model can be used, as today (AC-012 says so).
- Stopping a test node once printed `Backend shutdown incomplete … Application platform lifecycle cleanup failed` (`evidence/API-20-29-browser-run-1-node-stop.log`). Seen once, cause not known. If it comes back, keep the inner errors, which that log cuts off.
- `API-12` and `API-37` are left for the next API/E2E round.
- A real Codex command that holds a switch, and one that never ends, were not run; the scripted Codex answers as the code expects (IMP-32).
- AC-017 with an application built on the released SDK, and the new chat on an older AutoByteus, were not run together; the second has a component test.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `9.8/10`; category 10 `8` (CR-007, CR-008)
- Failure Origin: `N/A`
- Recommended Recipient: `/implementation_engineer`
- Notes: CR-004 to CR-006 are resolved and no behavior is wrong. What is left is one dead branch and one comment.
