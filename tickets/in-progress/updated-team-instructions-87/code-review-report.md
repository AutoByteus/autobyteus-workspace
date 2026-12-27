# Code Review Report

Result of round 3: **Pass**. CR-001 to CR-004 are fixed, and the full re-audit found nothing new.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; `probes/updated-instructions.mjs` through its recorded result (IMP-01)
- Relevant Solution Revision IDs: SR-005, SR-006, SR-007
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002, ARCH-REV-003, ARCH-REV-004
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002, IR-003
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 3
- Review Scope: `Full Re-Audit`
- Review Scope Evidence (round >1): the public Team binding and the lifecycle event changed shape, the change reached the SDK packages and two applications, and it is the third layer on the member path. All structural checks and scores were done again. Of the ticket's source, 19 files changed since round 1; the other files are the same as traced then
- Trigger: Implementation Engineer, IR-003: CR-003 through SR-007, CR-004, AR-009, and two merges of the base
- Prior Review Round Reviewed: 2 (CRR-002)
- Latest Authoritative Round: 3
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Lifecycle, install and a stored record change together.

## Review Scope

- Round 3: the ticket against its new base, `git diff 9f784903c0 afda6d5c6f`; the change `7c332d61bf`; the hand-resolved part of the merge `0ce528f281` (`docs/design-cases.md` only) and the merge `2c591869f0` (no conflict)
- Changed implementation and behavior reviewed (rounds 1 and 2): DS-001 to DS-005, `git diff 5712e96675 305b61e3f5` without the ticket folder (72 files); the hand-resolved merge of `305b61e3f5` (its re-merge diff for the server source); head `b21b3ff2f2`. Round 2: `git diff aec6628872 ed2023aea6` (code `1b9945bfa5`), and Brief Studio's artifact path from the platform's relay to its projection
- Files / areas reviewed: every changed server source file and the install dialog in its changed parts, with the callers and readers each path depends on; the new and changed tests; the docs diffs
- Explicit exclusions: none. `origin/personal` (`9f784903c0`) is contained in the branch
- Checks run by this review: round 1, one probe for CR-001 and CR-002. Round 2, none: IMP-13 to IMP-17 were read, not rerun, and answer what the changed code needs. Round 3, none: IMP-18 to IMP-22 were read, not rerun

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. Instructions are read at each start; a replacement stops the running application first; an application's team follows its definition "as in a team of the user's own today" (REQ-004)
- Design spec's use cases and production paths verified against the implementation: yes, all five spines
- Design review report and round confirmed: ARCH-REV-004, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: DEC-008 (SR-007) decides what CR-003 asked: the binding also says who left, and an application takes the file of a member that finishes its turn (REQ-005, AC-004). Otherwise none. A member removed or swapped while it works finishes its turn; that is existing documented behavior (`agent_team_execution.md`, Membership Follows The Definition, "Leaving"), now applied to applications by REQ-004
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001, UC-002, UC-006, UC-007, UC-009 | Confirmed | `member-team-context-builder.ts` reads the team at each build; `flat-team-agent-execution-handle.ts` builds the context at each start. The builder's cache is gone. An open run keeps its text | — |
| UC-003, UC-004, UC-012 | Confirmed | `application-catalog-transition-service.ts` `runPackageTransitionExclusive` → `stopBeforeReplacement` for each application of the package, before `prepareParticipants`; the stop mark survives commit and rollback; other applications are not touched | — |
| UC-005 | Confirmed | Planner follows for application runs → `MEMBERS` with current and former members → run observer → stored and public binding. A member still finishing its turn keeps its tools, is reached by the whole-team Stop, and its file or computer is placed by `applicationMemberOfRun`, live and in the catch-up. A removed member's address stays refused | — |
| UC-008 | Confirmed | Planner keeps the members and warns; integration case for a team that is gone | — |
| UC-010, UC-014 | Confirmed | `takeUpOpenConversationsAgain`: every quiet open run is ended before the first is brought back; the second pass reads the binding again, so a Stop in between stands | — |
| UC-011 | Confirmed | A failed Stop rejects before the preparation: nothing is replaced and nothing quarantined | — |
| UC-013 | Confirmed | Not changed; FU-001 | — |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001 to UC-004, UC-010 to UC-014 | User / System | The user | Replace an application | Install, Update, Reinstall, Reload | Normal, explicit edges | DS-001, DS-002, DS-004 | As the use cases say | Requirements | Supported Normal and Explicit Edge | Use |
| S-2 | UC-005, REQ-004, AC-004 ("running") | User | The user | Give a member's role to another agent, or drop a member, of an application's team | Corrected in CRR-004: the team editor, for a shared team that the application works with; its save is announced to live runs (`agent-team-definition-service.ts` `updateDefinition`). Saving an application's own team is refused (`file-agent-team-definition-provider.ts:190`), so C-6's Brief Studio example has no user sequence; its rule holds for an application that works with a shared team | Normal | Save → change signal → planner → tree (`leaving`) → `MEMBERS` → binding. The member at work finishes its turn | It keeps what a leaving member of an own team keeps: its tools, its interrupt and the result of its work | `agent_team_execution.md`, "Leaving": "A leaving member finishes its turn"; "A swap at the same address starts the new member while the old one finishes" | Supported Normal | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The application tool check refuses a leaving member once another agent has its address | S-2 | The user swaps the agent of a member because he wants another agent in that role. He does not wait for the old one: nothing asks him to. No coincidence: a turn lasts minutes, and calling the application's tools is what these agents do | The old member calls its application's tool → refused → "Application tool execution failed." → what it worked on is not saved. On the base its address stayed its own, because application teams did not follow (read, not run) | Probe; `application-run-ownership-service.ts:152-159` | Promote | This ticket | CR-001 (resolved) |
| C-2 | The page's Stop for a whole team skips a leaving member | S-2 | After the edit he sees the removed member still working in the application's page and presses Stop to end that. One reason, no coincidence | `authorizeTarget` lists current members only → the member at work is not interrupted; the page goes on showing its output. On the base it stayed a listed member (read, not run) | Probe; `application-agent-target-authorization-service.ts:110`, `application-orchestration-host-service.ts:308-314`; `docs/custom-application-development.md:643` | Promote | This ticket | CR-002 (resolved) |
| C-6 | Brief Studio refuses the artifact of a leaving member | S-2 | As C-1. Publishing is the last step of the writer's and the researcher's turn, so it happens in every such case. No coincidence | `publish_artifacts` succeeds for the agent → relay → event with the current members and the producer's run and name → Brief Studio looks for the run's member address in `binding.runtime.members` → throws → the relay logs it. The catch-up lists current members only. The user never sees the draft | IMP-17; `brief-artifact-reconciliation-service.ts:47, 117-120, 163-168`; `application-published-artifact-relay-service.ts` `buildArtifactEvent`. The application's file is the same as on the base, where the binding kept the launch members (read, not run) | Promote | This ticket: the change of the public `members` introduced it | CR-003 (resolved) |
| C-7 | `producers` of a Team target has no reader any more | Clean cut (no dead code in touched modules) | N/A (structure) | Its last reader, `interruptRun`, now asks the Team run | `grep` over `src` and `tests`: written in one place, read nowhere | Promote | This ticket | CR-004 (resolved) |
| C-8 | In Brief Studio's catch-up, a former member's file can replace a current member's newer file that arrived live | S-2 | It needs a file whose live delivery was missed while a later one of the same kind arrived, with no start of the application between them. Two coincidences | The older file is shown | ARCH-REV-004, MP-004; `evidence/architecture-review/brief-studio-file-order.log`; stated in the handoff's Known Risks | Reject | — | No supported trigger; the design says it openly |
| C-9 | The new SDK function is in no published SDK package yet (0.7.0 is published without it) | `RELEASE.md`, Application SDK packages | N/A (contract) | SDK releases are separate and need an AutoByteus release that carries the sources | `RELEASE.md:641-673` | Reject | — | The normal order; a note for delivery |
| C-3 | Enter pressed while the package is being replaced starts the old program | S-1 | — | After the preparation the application is `REENTERING`, and `enterApplication` refuses through `requireApplicationActive` | `application-backend-api-gateway-service.ts:93-118` | Reject | — | Not reachable |
| C-4 | The stream source also imports `ApplicationExecutionProducerProjector` from `agent-execution/domain`, not named in the design's Dependency Rules | Dependency contract | N/A (structure) | The module pair existed before | IMP-12: no new reciprocal pair | Reject | — | No problem caused |
| C-5 | Deviation 4: both hosts add the team-change notice to application runs | REQ-004, AC-004 | — | Reuses `TeamChangeNoticeSource` and the existing notice composition; without it the remaining agents are not told | `application-execution-profile-builder.ts`; the e2e asserts it | Reject | — | Needed and well placed |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Every use case's path gives the approved outcome, S-2 included: tools, Stop, late files, computers | — |
| Approved behavior-defining supplements | 1 | N/A | None | — |
| Data contract followed | 2 | Pass | `members` and `formerMembers` are written by the observer only, both through `bindingMember`. The codec omits an empty list, refuses a run in both lists and, as designed, lets a former address repeat. The public binding carries the same entries; no contract version changes, because the field is optional | — |
| Persisted-data transition decision followed | 2 | Pass | `Directly Usable — No Migration`; a missing field reads as none, no version branch. `formerMemberRunIds` was never released and has no reader | — |
| Reusable owned structures | 2 | Pass | `bindingRunIds` replaces three collectors and two inline checks; `bindingMember` for every stored entry; `applicationMemberOfRun` replaces three lookups | — |
| Shared-structure tightness | 2 | Pass | One optional field; `members` keeps one meaning: whom an application can write to | — |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-005 in the design's order; the merge reports members through `ObservedRunLifecycle`, before `attached()` | — |
| Off-spine concern clarity | 3 | Pass | Notice, lookup rows and running feed stay behind their owners | — |
| Task design health assessment | 4 | Pass | Both copies of the team's text removed, as decided | — |
| Ownership boundaries | 4 | Pass | Who may act and who is at work is now the Team run's answer, not a comparison with the binding's copy. Which member a run is has one owner, beside the binding's type. The observer remains the binding's writer; run control the only writer of the stop mark | — |
| Existing capability reuse | 4 | Pass | Stop's own steps (`stopNow`), the own teams' planner and notice | — |
| Repeated coordination ownership | 4 | Pass | The binding queue and run control's per-application order keep their owners | — |
| No unjustified duplication | 4 | Pass | — | — |
| Empty indirection | 4 | Pass | None added | — |
| Authoritative Boundary Rule | 4 | Pass | The transition calls run control, not its parts | — |
| Dependency graph | 5 | Pass | IMP-12, `check:module-cycles` against `5712e96675`: 0 new reciprocal folder pairs; its 3 review lines are two value imports of the address owner's function, both in the design's Dependency Rules (AR-006). IMP-22 on the merged tree, both modes: the same | — |
| Visible dependencies | 5 | Pass | New dependencies are passed in; no fallback lookup | — |
| Interface boundary clarity | 6 | Pass | `stopBeforeReplacement`, `takeUpOpenConversationsAgain`, `members`, `interruptTeam`, `applicationMemberOfRun(binding, agentRunId)`: one subject each, explicit identity | — |
| Separation of concerns | 7 | Pass | — | — |
| File placement | 7 | Pass | — | — |
| Flat-vs-over-split layout | 7 | Pass | — | — |
| Naming quality | 8 | Pass | "former", "leaving", "members" keep their team meanings | — |
| Patch-on-patch complexity | 9 | Pass | The merge moved the report instead of wrapping it | — |
| Test scenarios and assertions | 11 | Pass | Requirement-aligned. `application-team-member-leaving.integration.test.ts` runs the real chain for a removed and a replaced member, fails on the source before the fix, and also covers the end of the turn. The replaced writer in Brief Studio, live and by catch-up, runs the packed application in the real engine and fails with the application unchanged (IMP-18) | — |
| Fixtures reusable | 11 | Pass | The driven team run and the scope harness are shared, not copied | — |
| No stale tests | 11 | Pass | Old expectations updated, not kept beside new ones | — |
| Tests outside the picked groups | 11 | Pass | None: every changed test file has a row in the handoff's plan; `app-sdks` was added to the picked groups | — |
| Added tests' folder and name | 11 | Pass | Six added files, each in its group's folder | — |
| Catalog entries and check | 11 | Pass | IMP-22: `check:test-catalog` OK | — |
| API/E2E readiness | 11 | Pass | Ready | — |

Merge rerun plan, round 3: every check of the round ran on the first merge's tree; the 43 files where the sides meet ran in IMP-19 and IMP-21. The second merge shares no file with the ticket, so only the gates ran again (IMP-22). Round 1: IMP-08 to IMP-12 cover the resolved files, the files both sides changed, the shared lifecycle report and the built server.

## Source File Size And Structure Audit

Non-empty lines at `9f784903c0` (the base now contained) and `afda6d5c6f`.

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `applications/brief-studio/backend-src/services/brief-artifact-reconciliation-service.ts` | 223 | 220 | Pass | Pass (+13/−16) | Pass | Pass | None | None |
| `applications/socratic-math-teacher/backend-src/services/lesson-artifact-reconciliation-service.ts` | 169 | 167 | Pass | Pass (+11/−13) | Pass | Pass | None | None |
| `autobyteus-application-backend-sdk/src/index.ts` | 139 | 140 | Pass | Pass (+1/−0) | Pass | Pass | None | None |
| `autobyteus-application-frontend-sdk/src/index.ts` | 79 | 80 | Pass | Pass (+1/−0) | Pass | Pass | None | None |
| `autobyteus-application-sdk-contracts/src/application-agent-bindings.ts` | 100 | 119 | Pass | Pass (+20/−0) | Pass | Pass | None | None |
| `autobyteus-application-sdk-contracts/src/application-computers.ts` | 78 | 78 | Pass | Pass (+1/−1) | Pass | Pass | None | None |
| `server: agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | 499 | 500 | Pass | Pass (+6/−5) | Pass | Pass | None | None |
| `server: agent-team-execution/local/flat-team-agent-execution-handle.ts` | 253 | 232 | Pass | Pass (+21/−42) | Pass | Pass | None | None |
| `server: agent-team-execution/membership/team-membership-planner.ts` | 138 | 139 | Pass | Pass (+7/−6) | Pass | Pass | None | None |
| `server: agent-team-execution/services/member-team-context-builder.ts` | 125 | 118 | Pass | Pass (+6/−15) | Pass | Pass | None | None |
| `server: agent-team-execution/services/team-run-lifecycle-observer.ts` | 102 | 113 | Pass | Pass (+13/−2) | Pass | Pass | None | None |
| `server: application-agent-streaming/services/application-agent-stream-runtime-source.ts` | 72 | 67 | Pass | Pass (+7/−13) | Pass | Pass | None | None |
| `server: application-computers/application-computer-event-relay.ts` | 58 | 61 | Pass | Pass (+7/−4) | Pass | Pass | None | None |
| `server: application-orchestration/domain/application-run-binding-record-codec.ts` | 100 | 107 | Pass | Pass (+10/−3) | Pass | Pass | None | None |
| `server: application-orchestration/domain/models.ts` | 87 | 110 | Pass | Pass (+31/−5) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-agent-target-authorization-service.ts` | 198 | 195 | Pass | Pass (+0/−3) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-catalog-transition-service.ts` | 237 | 245 | Pass | Pass (+8/−0) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-orchestration-host-service.ts` | 493 | 488 | Pass | Pass (+9/−14) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-orchestration-recovery-service.ts` | 139 | 132 | Pass | Pass (+2/−10) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-reentry-service.ts` | 207 | 212 | Pass | Pass (+6/−1) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-run-binding-continuation-service.ts` | 247 | 321 | Pass | Pass (+93/−11) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-run-binding-launch-service.ts` | 274 | 259 | Pass | Pass (+3/−19) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-run-control-service.ts` | 117 | 137 | Pass | Pass (+59/−37) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-run-observer-service.ts` | 339 | 358 | Pass | Pass (+32/−11) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-run-ownership-service.ts` | 165 | 152 | Pass | Pass (+4/−18) | Pass | Pass | None | None |
| `server: application-orchestration/services/running-applications-feed.ts` | 105 | 108 | Pass | Pass (+5/−1) | Pass | Pass | None | None |
| `server: application-packages/services/application-package-command-service.ts` | 322 | 324 | Pass | Pass (+2/−0) | Pass | Pass | None | None |
| `server: application-platform/execution/application-execution-profile-builder.ts` | 92 | 92 | Pass | Pass (+4/−4) | Pass | Pass | None | None |
| `server: application-platform/execution/application-execution-scope-contracts.ts` | 152 | 156 | Pass | Pass (+5/−1) | Pass | Pass | None | None |
| `server: application-platform/execution/application-execution-scope.ts` | 290 | 302 | Pass | Pass (+14/−1) | Pass | Pass | None | None |
| `server: application-platform/runtime/build-application-platform-runtime.ts` | 414 | 415 | Pass | Pass (+2/−1) | Pass | Pass | None | None |
| `server: application-platform/runtime/create-application-orchestration-services.ts` | 367 | 369 | Pass | Pass (+12/−10) | Pass | Pass | None | None |
| `server: compositions/build-studio-server.ts` | 497 | 497 | Pass | Pass (+1/−1) | Pass | Pass | None | None |
| `server: runtime-management/domain/observed-run-lifecycle-event.ts` | 17 | 28 | Pass | Pass (+17/−4) | Pass | Pass | None | None |
| `server: runtime-management/domain/observed-run-lifecycle.ts` | 59 | 68 | Pass | Pass (+12/−2) | Pass | Pass | None | None |
| `server: standalone-application-host/start-standalone-application-host.ts` | 432 | 432 | Pass | Pass (+1/−1) | Pass | Pass | None | None |
| `web: components/applications/ApplicationInstallDialog.vue` | 177 | 190 | Pass | Pass (+15/−1) | Pass | Pass | None | None |
| `web: localization/messages/en/applicationsPage.ts` | 88 | 89 | Pass | Pass (+1/−0) | Pass | Pass | None | None |
| `web: localization/messages/zh-CN/applicationsPage.ts` | 85 | 86 | Pass | Pass (+1/−0) | Pass | Pass | None | None |

`configured-agent-execution-handle.ts` is at the limit (500), not over it.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The optional field is version-agnostic |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules | Pass | `producers` of a Team target is gone (CR-004). `summaryCache`, the construction step, the run-ID collectors, `bindingContainsRunId`, `resolveTeamAgentProducer` are gone |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, already in the change
- Why: application teams follow their definition; a replacement stops the application
- Files or areas likely affected: none left. The developer guide, both READMEs, the glossary and the module docs describe the two lists and the function

## Additional Material Premise Validation

None new or reclassified. Upstream decisions stand, MP-004 of ARCH-REV-004 included.

## Review Scorecard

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

Overall: 10. Category 1 rises from 7 with CR-003, category 10 from 8 with CR-004, both verified in the current code.

## Findings

None open. CR-001 to CR-004 are resolved; the verification is in `code-review-revision-record.md`.

## Follow-ups

- Follow-ups this review added: None

## Classification

N/A: `Pass`. Medium / High is unchanged.

## Recommended Recipient

- `/api_e2e_engineer`, then a short notice to `/implementation_engineer`.

## Residual Risks

- For API/E2E, on a built server: Brief Studio's writer is replaced while it drafts, and its draft appears in the brief (AC-004); a whole-team Stop reaches a member that is finishing its turn. Both are proved in process only (IMP-13, IMP-18).
- An application that still searches `binding.runtime.members` for a run misses a member that left, until it uses `applicationMemberOfRun`. The developer guide says so.
- FU-004 (two configuration cases near Vitest's 5 s limit) can disturb API/E2E runs under load.
- For delivery: the SDK packages with the new function are published separately, after an AutoByteus release that carries them (`RELEASE.md`).

## Latest Authoritative Result

- Review Decision: **Pass**
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below 10
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: no `Low` finding is passed along
