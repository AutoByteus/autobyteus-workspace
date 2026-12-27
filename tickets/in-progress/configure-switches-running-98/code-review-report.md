# Code Review Report

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-009, Approved)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (searched for the pick's save; not read whole)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-009)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Relevant Solution Revision IDs: SR-009
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (by ID)
- Relevant Architecture Review Revision IDs: ARCH-REV-007
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-003
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 3
- Review Scope: `N/A` (failure-origin round; the sections it does not touch are those of CRR-002)
- Trigger: `/api_e2e_engineer`, API/E2E round 1, `Fail`
- Prior Review Round Reviewed: 2 (`CRR-002`, Pass)
- Latest Authoritative Round: 3
- Coverage Investigation Reviewed As Context: `api-e2e-coverage-investigation.md`
- API/E2E Execution Coverage Report Reviewed As Context: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (by ID)
- Relevant API/E2E Revision IDs: API-REV-001
- Delivery inputs: `N/A`
- Failing cases: `API-23`, `API-23b` (F-1), `API-32` (F-2), `API-08` step S3 (F-3); see API/E2E Failure Context

Paths are under `autobyteus-server-ts/src/` unless they start with a package name. `orch/` = `application-orchestration/`.

## API/E2E Failure Context

The commands are in the Cases table of `api-e2e-execution-coverage-report.md`. I read the evidence, the scripted parts and the code; I ran nothing.

| Case | Expected / Observed | Evidence (`evidence/`) | Reality check, answered before the code | Approved behavior | Reached in normal use |
| --- | --- | --- | --- | --- | --- |
| `API-23` | The open chat names the model saved in Configure / it keeps the one picked before | `API-20-29-browser-run-2.log`, `-run-3.log`; `API-23-open-chat-after-save-B.png` | A person picks a model in a chat, later saves another in Configure beside it. That is UC-004 as written. Coincidences: none. Nothing held; the scripted answers end 700 ms late, which plays no part | REQ-007, AC-004 | Yes: the real page, chat and node |
| `API-23b` | Work the application gives the agent shows live / nothing until a reload | `API-20-29-browser-run-2.log`; `API-23b-application-work-after-pick.png` | He picks a model and goes on using the application, which gives the same agent work. Coincidences: none | REQ-007 ("goes on showing the conversation live") | Yes |
| `API-32` | The command ends, then the switch / the Save says 3 switched, 0 waiting, and the 90 s command is gone at 19 s | `API-31-32-live-codex-run-2.log`, `API-30-31-32-live-codex-run-1.log` | He has the agent run a long build or test and changes the model meanwhile. That is UC-003. Coincidences: one at most, the Save during the command. Real Codex, nothing held | REQ-003, UC-003 | Yes |
| `API-08` S3 | No hand-over / the agent is told to take over another agent's work, and the empty chat has a "Model changed" row | `API-08-unspoken-run-2.log` | The application opened the chat; he changes the model before he writes. That is UC-008. Coincidences: none. Nothing held | REQ-011, AC-016 (b) | Yes |

Controls that pass and isolate the cause: `API-23c` (both changes in Configure), `API-42` (a team member's chat keeps its connection), `API-32b` (the same command without a Save), `API-34` (Claude waits), `API-08` S2 and `API-30` (Codex, nobody has spoken).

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
- Round 3: only the code of the three failures: `agent-chat.ts` of the frontend SDK, `agent-background-task-count.ts` with its callers, `run-model-selection-service.ts` and `standalone-in-place-runtime-switch.ts`. The first three are not in this ticket's diff.
- Explicit exclusions (rounds 1 and 2): live runtimes; the untracked `dist/` folders.
- Run by me: one probe with a control (`evidence/code-review/CRR-001-pick-not-saved*`), `check:module-cycles` on the head, and a comparison of every import of base and branch. In round 2: `check:module-cycles` again on `dc6e051fd3`. The implementer's checks IMP-01 to IMP-30 were read and not repeated.

## Use Cases And Behavior Basis

- Approved requirements basis understood: one runtime and model per agent or team member, changed in Configure or in a chat; all its conversations follow; working agents finish first; one that cannot switch goes on with its old model.
- Design spec's use cases and production paths verified against the implementation: yes.
- Design review report and round confirmed: ARCH-REV-007 (Pass on SR-009).
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none. REQ-010 says what must happen.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001, 002, 004, 005, 010, 011 | Confirmed | Host service → `application-launch-save-service.ts` `write` → `upsertOverride` / `removeOverride` with the rows in one transaction → `applyWaitingSwitches` per binding, at most four → `switchQuietRunInPlace` or `saveMemberLaunch` | — |
| UC-003 | Confirmed | Row stays; `AGENT_AT_REST` → `onAgentAtRest` → `applyAtRest`; before an input, a reopen and a Continue | — |
| UC-006 | Confirmed | `switch-quiet-run-as-owner.ts`: the old launch is stored and started again; the reason is counted; tried again before the next input, which is taken either way | — |
| UC-007 | Confirmed | Rows persisted; recovery → `applyAllWaitingSwitches`, not awaited | — |
| UC-008, UC-013 | Confirmed | `restoreStarted` asks the activity inspector: `none` starts plainly, `indeterminate` restores as before | — |
| UC-009 | Confirmed | `switchModel` → `SWITCHED` → `savePick` → `upsertOverride` with `requireUsableModels: false` → the other conversations' rows, each checked for its own member only | — |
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
| C-10 | After a pick in a single agent's chat, the chat has no connection | REQ-007, UC-004, UC-009 | `API-23`, `API-23b` above | A later Save, or work from the application, does not show | CR-004 | `Promote` | This ticket | The ticket promises that the open chat follows |
| C-11 | A Codex background command does not count as work | REQ-003, UC-003 | `API-32` above | The Save ends the command | CR-005 | `Promote` | This ticket | The Save is the new path that ends it |
| C-12 | A model change on AutoByteus's own runtime hands over a conversation nobody has spoken in | REQ-011, UC-008 | `API-08` S3 above | The agent is told to take over work that does not exist | CR-006 | `Promote` | This ticket | AC-016 (b) names this case |
| C-13 | Spoken, switched to Codex, AutoByteus restarted before the next message: the chat has a lost-session row (O-1) | — | He saves and AutoByteus restarts before he writes: possible, one coincidence | Answered with the hand-over; nothing is lost | `API-35`, `API-35b`; design, "restore as today" | `Reject` | — | No criterion covers it and the design accepts it. The Solution Designer may weigh it with the others |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | `Fail` (round 3) | UC-003, UC-004, UC-008 and UC-009: CR-004 to CR-006. Before that: UC-009 traced again after the fix; the others carried from CRR-001 | See Findings |
| Approved behavior-defining supplemental artifacts | 1 | `N/A` | None exist | — |
| Data contract followed | 2 | `Pass` | One row per conversation, written with the override, removed by `saved_at` or with its binding | — |
| Approved persisted-data transition decision followed | 2 | `Pass` | New table, no migration; a missing table reads as no rows | — |
| Reusable owned structures | 2 | `Pass` | `isSameConversationLaunch`, `isSameExecutionResource` have one place | — |
| Shared-structure/data-model tightness | 2 | `Pass` | One launch type, the SDK's `ApplicationAgentModelChoice` | — |
| Data-flow spine preserved | 3 | `Pass` | DS-001 to DS-006 run through the designed owners in order; the page is told last | — |
| Off-spine concern clarity | 3 | `Pass` | At rest and "conversation switched" are told, not called into the main line | — |
| Task design health assessment preserved | 4 | `Pass` | The live case of `switchAgent` no longer ends the binding | — |
| Ownership boundary preservation and clarity | 4 | `Pass` | One queue, one apply operation; validation stays with the configuration service | — |
| Existing capability/subsystem reuse | 4 | `Pass` | `updateSelections`, the activity inspector, 97's observed lifecycle | — |
| Repeated coordination ownership | 4 | `Pass` | Four triggers, one operation | — |
| No unjustified duplication | 4 | `Pass` | The candidate checks were moved, not copied | — |
| Empty indirection | 4 | `Pass` | `saveMemberLaunch` maps the Team's results | — |
| Authoritative Boundary Rule | 4 | `Pass` | The host service reaches rows and switches only through the two services | — |
| Dependency graph | 5 | `Pass` | `check:module-cycles` on `dc6e051fd3`: `new reciprocal folder pairs: 0`. Depth 1 unchanged (87 modules, 711 edges, 61 pairs). 36 new file imports, all in the plan's directions; both forbidden edges are absent. The 3 membership findings: four new files that import types of their owners, and three folder edges the design names. The implementer's disposition holds | — |
| Visible dependencies | 5 | `Pass` | By constructor; the two listeners are connected in the composition before use and dropped at disposal | — |
| Interface boundary clarity | 6 | `Pass` | — | — |
| Separation of concerns and file responsibility | 7 | `Pass` | See the size audit | — |
| File placement | 7 | `Pass` | — | — |
| Flat-vs-over-split layout | 7 | `Pass` | — | — |
| Naming quality | 8 | `Pass` | "waiting" (a Save's switch) and "pending" (a stopped run's launch) stay apart | — |
| Patch-on-patch complexity control | 9 | `Pass` | — | — |
| Relevant test scenarios and assertions | 11 | `Pass` | The switch end-to-end cases SV-01 to SV-05 go through the real REST call and the page's socket. `application-picked-model-save.test.ts` runs the real save and configuration services and stores; SV-06 does it on a built server. Both failed before the fix (IMP-27) | — |
| Test fixtures/helpers | 11 | `Pass` | — | — |
| No stale, duplicated or compatibility-only tests | 11 | `Pass` | — | — |
| Test Plan And Placement: outside the picked groups | 11 | `Pass` | Every changed test has its row; `runtime-management` is picked, with the reason | — |
| Test Plan And Placement: folder and name of added tests | 11 | `Pass` | Six added files, each in its group's folder | — |
| Test Plan And Placement: catalog | 11 | `Pass` | IMP-28: `3826 test files in 66 groups … OK` | — |
| API/E2E readiness | 11 | `Pass` | — | — |

The two baseline fixes (the implementer's point 4) are right: `689f0209dc` gives two cases that take 3 to 5 s their own time limit; `734a69223f` follows the rule of autobyteus-97 that a failed binding which works again is `ATTACHED`. Neither weakens an assertion.

## Source File Size And Structure Audit (If Applicable)

Files with a signal; every other changed source file is under 420 lines with a small delta.

| Source File | Non-Empty Lines Before (base branch) | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `orch/services/application-run-binding-continuation-service.ts` | 247 | 430 | `Pass` | Signal: 232 added, 28 removed | One owner: everything that happens to a binding between its turns. The waiting switches use its queue, its re-attach and the step after a switch, which a pick shares. A split would need all three passed around | `Pass` | — | None: not splitting it is right |
| `orch/services/application-orchestration-host-service.ts` | 493 | 492 | `Pass` | `Pass` (9 added, 10 removed) | Thin entries only | `Pass` | — | None; the next addition needs a split |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts` | 498 | 467 | `Pass` | `Pass` | — | `Pass` | — | None |
| `orch/services/application-launch-save-service.ts` | 0 | 185 | `Pass` | `Pass` | — | `Pass` | — | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | — |
| No legacy old-behavior retention in changed scope | `Pass` | The pick no longer ends a live binding |
| Dead code removed in the touched files and modules | `Pass` | — |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

`None`

## Docs-Impact Verdict

- Docs impact: `Yes`, done
- Why: a pick's save checks no model
- Files or areas likely affected: `autobyteus-server-ts/docs/modules/application_orchestration.md` says so now

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-2, MP-5, MP-6, MP-7 | `Confirmed` | — |

`None` new.

## Findings

Three open, all `High`, category 1, `Design Impact`, owner Solution Designer. CR-001 to CR-003 stay resolved (`code-review-revision-record.md`, CRR-002).

### CR-004 — after a pick in the chat, the open chat no longer follows its conversation (F-1)

- Protects: REQ-007, AC-004; UC-004, UC-009. Candidate C-10.
- Cause: after a successful pick the released chat closes its own connection for a single agent and reads the page once: `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts:94`. It connects again only with the next message, a Continue or a load. The server can tell only open connections. When a pick still ended the run this was right; since this ticket the run stays attached.
- Design: `design-spec.md` lines 29, 57, 183 and 232 rely on a chat that "stays connected". Line 68 leaves the SDK alone, and the released SDK is what breaks it.
- What to decide: the server can't repair this for applications built with the released SDK.
  - A: change the SDK so that the chat stays connected after a pick. It needs an SDK release, and an application gets it when it is rebuilt. Until then REQ-007 needs a stated exception.
  - B: accept the exception for all: after a pick the chat follows again with the next message or a reload. Then REQ-007 and AC-004 must say so, and the user must be told.
  - I would take A with the stated exception: a chat that silently misses the application's work looks broken.
- Checks that must pass or be reworded: `API-23`, `API-23b`.

### CR-005 — saving another model ends a Codex agent's background command (F-2)

- Protects: REQ-003, AC-003; UC-003 ("Nothing of the work is lost"). Candidate C-11.
- Cause: the at-rest check counts background tasks only for runtimes that report them as events: `agent-execution/domain/agent-background-task-count.ts`. Codex must be asked, so it always counts 0. `tryPrepareIfQuiescent` (`agent-execution/domain/agent-run-termination.ts`) then takes the run as quiet, and the switch stops it. By the code, a pick in the chat goes through the same stop (not tested).
- Design: `design-spec.md` line 74 defines at rest as "no background task of it runs", without asking which runtimes can say so.
- What to decide:
  - Before the stop, ask Codex. The question exists: `inspectBackgroundTasks()`, used by `agent-execution/services/busy-runs.ts`. Decide what a missing answer means; that file says it is no evidence of rest.
  - How the switch comes "by itself" once the command has ended: Codex sends no event for it. One small way is to ask again while a switch waits, as `busy-run-recorder.ts` does every 2 s.
  - What holds for a runtime that can't be asked at all (ACP).
  - Whether idle shutdown, which has the same gap today, uses the new check too or becomes a follow-up.
- Check that must pass: `API-32`, with the switch following after the command's end.

### CR-006 — a conversation nobody has spoken in gets a hand-over on AutoByteus's own runtime (F-3)

- Protects: REQ-011, AC-016 (b); UC-008, UC-013. Candidate C-12.
- Cause: `standalone-in-place-runtime-switch.ts:108` counts a run that was started as one that has a session, spoken in or not. On AutoByteus's own runtime, `continuationFor` (`llm-management/services/run-model-selection-service.ts:135`) then chooses a hand-over unless both context sizes are known and the new one is not smaller. The pending switch goes to `activateSwitched` and never reaches the plain start in `restoreStarted` (`standalone-agent-run-lifecycle-service.ts:374`). By the code, every change between LM Studio models takes this way, because their sizes are not known.
- Design: `design-spec.md` line 68 leaves alone only an unspoken conversation switched to another **runtime**. Another model of the same runtime was not considered.
- What to decide: whether an unspoken conversation is ever handed over. REQ-011 says "started again for any reason … no hand-over", and line 68 allows one for another runtime (`API-08` S1 shows it). The two must agree. I would take REQ-011 as written: an unspoken conversation starts plainly on the new launch. The question "has anybody spoken?" already has one owner, the activity inspector that `restoreStarted` asks.
- Check that must pass: `API-08` S3, and S1 as decided.

### Could the source review have found them?

Yes, all three, by reading. They are gaps of CRR-001 and CRR-002, and of the design review:

- CR-004: line 94 of `agent-chat.ts`; and `design-review-report.md:345` names the disconnect as a residual risk. I read that line and did not hold it against REQ-007.
- CR-005: the comment in `agent-background-task-count.ts` says that Codex counts 0, and so does `GLOSSARY.md` ("Codex always counts 0"). In CRR-002 I named a Save during a background task only as a case not tested live.
- CR-006: `plan` and `continuationFor`. The implementer's check IMP-01 had recorded the hand-over of S3 without asserting it, and I reused that result.

## Follow-ups

- Follow-ups this review added: FU-003

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 (CRR-002: 10) | CR-004, CR-005, CR-006 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

- Pass bar `9.2` in every category: not met (category 1). Round 3 changes only category 1; the others are carried from CRR-002, where the overall score was `10/10`. It is not worked out again.

## Classification

`Design Impact` for CR-004, CR-005 and CR-006. The code does what the design says; the design relied on existing code that behaves otherwise. CR-004, and CR-006 for another runtime, also need the requirements to be made to agree with the decision. Size `Medium` and risk `High` stay right.

## Recommended Recipient

- `/solution_designer`. After the revision: architecture review, implementation, source review, API/E2E.

## Residual Risks

- `CONV-03` failed once in a run that a restart of AutoByteus cut off; its error text is lost and its cause is not known (it passed twice after). TESTING.md Rule 9 asks for the cause: when API/E2E sees it again, keep the text.
- After such a pick, a new conversation still starts only when every member's model can be used, as today (AC-012 says so).
- Stopping a test node once printed `Backend shutdown incomplete … Application platform lifecycle cleanup failed` (`evidence/API-20-29-browser-run-1-node-stop.log`). Seen once, cause not known. If it comes back, keep the inner errors, which that log cuts off.
- `API-12` and `API-37` are left for the next API/E2E round.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass` (all failing cases are ordinary use)
- Material-Premise Gate: `Pass`
- Score: not scored again; category 1 falls from 10 to 7 (CR-004, CR-005, CR-006)
- Failure Origin: design impact, and an earlier review gap for all three
- Recommended Recipient: `/solution_designer`
- Notes: three open findings, all `High`. FU-003 stays a follow-up.
