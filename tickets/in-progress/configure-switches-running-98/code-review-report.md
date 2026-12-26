# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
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
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): the ten changed files are those of CR-001 and CR-002, one document and their tests. No stored shape, spine or contract of a package changed. The base has not moved. Checks not touched by them are carried from CRR-001
- Trigger: `/implementation_engineer`, IR-003 on CRR-001, SR-009 and ARCH-REV-007
- Prior Review Round Reviewed: 1 (`CRR-001`, Fail)
- Latest Authoritative Round: 2
- Coverage, API/E2E and delivery inputs, failing cases: `N/A`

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
- Explicit exclusions: live runtimes; the untracked `dist/` folders.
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

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | `Pass` | UC-009 traced again after the fix; the others carried from CRR-001 | — |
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

`None` open. CR-001, CR-002 and CR-003 are resolved; the evidence is in `code-review-revision-record.md`, CRR-002, and the findings' text in this file at commit `eb28b719e8`.

A correction to CR-001: a running AutoByteus keeps the models it has read from a server, so the pick was refused only when AutoByteus had been started without that server (IMP-27, SV-06). My probe replaced that part and did not show it. It is still ordinary use, for example after the computer was started and the model server was not.

## Follow-ups

- Follow-ups this review added: FU-003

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
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

- Pass bar `9.2` in every category: met. Categories 1, 2, 5 and 11 were scored again in round 2; the others are carried from CRR-001.
- Overall: `10/10`

## Classification

`N/A` (Pass)

## Recommended Recipient

- `/api_e2e_engineer`; `/implementation_engineer` is informed

## Residual Risks

- `CONV-03` failed once in a run that a restart of AutoByteus cut off; its error text is lost and its cause is not known (it passed twice after). TESTING.md Rule 9 asks for the cause: when API/E2E sees it again, keep the text.
- Live Codex, Claude and AGY runtimes were not run. The plain start of a conversation nobody has spoken in was only read for them.
- After such a pick, a new conversation still starts only when every member's model can be used, as today (AC-012 says so).

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10/10`; no category below `10`
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: no open finding. FU-003 stays a follow-up.
