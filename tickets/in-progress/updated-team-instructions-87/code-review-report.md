# Code Review Report

Result of round 2: **Fail**, `Design Impact`. CR-001 and CR-002 are fixed. CR-003 is open: Brief Studio refuses the artifact of a member that finishes its turn after its team was edited, and closing that needs a decision on the platform's contract. CR-004 is a small cleanup the fix of CR-002 left behind.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; `probes/updated-instructions.mjs` through its recorded result (IMP-01)
- Relevant Solution Revision IDs: SR-005, SR-006
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002, ARCH-REV-003
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): `1b9945bfa5` changes four source files on the paths of CR-001 and CR-002 only; it adds one method to an existing interface, with one caller. Categories 1, 3 to 6, 10 and 11 were judged again; the others are carried from CRR-001
- Trigger: Implementation Engineer, IR-002: both findings fixed, and one finding of the same kind to classify
- Prior Review Round Reviewed: 1 (CRR-001)
- Latest Authoritative Round: 2
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Lifecycle, install and a stored record change together.

## Review Scope

- Changed implementation and behavior reviewed: DS-001 to DS-005, `git diff 5712e96675 305b61e3f5` without the ticket folder (72 files); the hand-resolved merge of `305b61e3f5` (its re-merge diff for the server source); head `b21b3ff2f2`. Round 2: `git diff aec6628872 ed2023aea6` (code `1b9945bfa5`), and Brief Studio's artifact path from the platform's relay to its projection
- Files / areas reviewed: every changed server source file and the install dialog in its changed parts, with the callers and readers each path depends on; the new and changed tests; the docs diffs
- Explicit exclusions: `origin/personal` after `5712e96675` (`0398aec419`): not merged yet. A trial merge conflicts only in `docs/design-cases.md`
- Checks run by this review: round 1, one probe for CR-001 and CR-002. Round 2, none: IMP-13 to IMP-17 were read, not rerun, and answer what the changed code needs

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. Instructions are read at each start; a replacement stops the running application first; an application's team follows its definition "as in a team of the user's own today" (REQ-004)
- Design spec's use cases and production paths verified against the implementation: yes, all five spines
- Design review report and round confirmed: ARCH-REV-003, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none. A member removed or swapped while it works finishes its turn; that is existing documented behavior (`agent_team_execution.md`, Membership Follows The Definition, "Leaving"), now applied to applications by REQ-004
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001, UC-002, UC-006, UC-007, UC-009 | Confirmed | `member-team-context-builder.ts` reads the team at each build; `flat-team-agent-execution-handle.ts` builds the context at each start. The builder's cache is gone. An open run keeps its text | — |
| UC-003, UC-004, UC-012 | Confirmed | `application-catalog-transition-service.ts` `runPackageTransitionExclusive` → `stopBeforeReplacement` for each application of the package, before `prepareParticipants`; the stop mark survives commit and rollback; other applications are not touched | — |
| UC-005 | Confirmed; incomplete (CR-003) | Planner follows for application runs → `MEMBERS` → run observer → binding. A member still finishing its turn keeps its application's tools and is reached by the whole-team Stop; its artifact is delivered to the application, which cannot place it | — |
| UC-008 | Confirmed | Planner keeps the members and warns; integration case for a team that is gone | — |
| UC-010, UC-014 | Confirmed | `takeUpOpenConversationsAgain`: every quiet open run is ended before the first is brought back; the second pass reads the binding again, so a Stop in between stands | — |
| UC-011 | Confirmed | A failed Stop rejects before the preparation: nothing is replaced and nothing quarantined | — |
| UC-013 | Confirmed | Not changed; FU-001 | — |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001 to UC-004, UC-010 to UC-014 | User / System | The user | Replace an application | Install, Update, Reinstall, Reload | Normal, explicit edges | DS-001, DS-002, DS-004 | As the use cases say | Requirements | Supported Normal and Explicit Edge | Use |
| S-2 | UC-005, REQ-004, AC-004 ("running") | User | The user | Give a member's role to another agent, or drop a member, of an application's team | The team editor: it opens application-owned teams, lets a member be removed, another agent added and renamed, and its save is announced to live runs (`agent-team-definition-service.ts` `updateDefinition`). A shared team an application uses is edited the same way | Normal | Save → change signal → planner → tree (`leaving`) → `MEMBERS` → binding. The member at work finishes its turn | It keeps what a leaving member of an own team keeps: its tools, its interrupt and the result of its work | `agent_team_execution.md`, "Leaving": "A leaving member finishes its turn"; "A swap at the same address starts the new member while the old one finishes" | Supported Normal | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The application tool check refuses a leaving member once another agent has its address | S-2 | The user swaps the agent of a member because he wants another agent in that role. He does not wait for the old one: nothing asks him to. No coincidence: a turn lasts minutes, and calling the application's tools is what these agents do | The old member calls its application's tool → refused → "Application tool execution failed." → what it worked on is not saved. On the base its address stayed its own, because application teams did not follow (read, not run) | Probe; `application-run-ownership-service.ts:152-159` | Promote | This ticket | CR-001 (resolved) |
| C-2 | The page's Stop for a whole team skips a leaving member | S-2 | After the edit he sees the removed member still working in the application's page and presses Stop to end that. One reason, no coincidence | `authorizeTarget` lists current members only → the member at work is not interrupted; the page goes on showing its output. On the base it stayed a listed member (read, not run) | Probe; `application-agent-target-authorization-service.ts:110`, `application-orchestration-host-service.ts:308-314`; `docs/custom-application-development.md:643` | Promote | This ticket | CR-002 (resolved) |
| C-6 | Brief Studio refuses the artifact of a leaving member | S-2 | As C-1. Publishing is the last step of the writer's and the researcher's turn, so it happens in every such case. No coincidence | `publish_artifacts` succeeds for the agent → relay → event with the current members and the producer's run and name → Brief Studio looks for the run's member address in `binding.runtime.members` → throws → the relay logs it. The catch-up lists current members only. The user never sees the draft | IMP-17; `brief-artifact-reconciliation-service.ts:47, 117-120, 163-168`; `application-published-artifact-relay-service.ts` `buildArtifactEvent`. The application's file is the same as on the base, where the binding kept the launch members (read, not run) | Promote | This ticket: the change of the public `members` introduced it | CR-003 |
| C-7 | `producers` of a Team target has no reader any more | Clean cut (no dead code in touched modules) | N/A (structure) | Its last reader, `interruptRun`, now asks the Team run | `grep` over `src` and `tests`: written in one place, read nowhere | Promote | This ticket | CR-004 |
| C-3 | Enter pressed while the package is being replaced starts the old program | S-1 | — | After the preparation the application is `REENTERING`, and `enterApplication` refuses through `requireApplicationActive` | `application-backend-api-gateway-service.ts:93-118` | Reject | — | Not reachable |
| C-4 | The stream source also imports `ApplicationExecutionProducerProjector` from `agent-execution/domain`, not named in the design's Dependency Rules | Dependency contract | N/A (structure) | The module pair existed before | IMP-12: no new reciprocal pair | Reject | — | No problem caused |
| C-5 | Deviation 4: both hosts add the team-change notice to application runs | REQ-004, AC-004 | — | Reuses `TeamChangeNoticeSource` and the existing notice composition; without it the remaining agents are not told | `application-execution-profile-builder.ts`; the e2e asserts it | Reject | — | Needed and well placed |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | CR-001 and CR-002 are fixed. One consumer of the changed `members` still fails in S-2 | CR-003 |
| Approved behavior-defining supplements | 1 | N/A | None | — |
| Data contract followed | 2 | Pass | `members`, `formerMemberRunIds` written by the observer only; the codec omits an empty list and refuses a duplicate run | — |
| Persisted-data transition decision followed | 2 | Pass | `Directly Usable — No Migration`; a missing field reads as none, no version branch | — |
| Reusable owned structures | 2 | Pass | `bindingRunIds` replaces three collectors and two inline checks; `bindingMember` for the stored entry | — |
| Shared-structure tightness | 2 | Pass | One optional field, not in the public binding | — |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-005 in the design's order; the merge reports members through `ObservedRunLifecycle`, before `attached()` | — |
| Off-spine concern clarity | 3 | Pass | Notice, lookup rows and running feed stay behind their owners | — |
| Task design health assessment | 4 | Pass | Both copies of the team's text removed, as decided | — |
| Ownership boundaries | 4 | Pass | Who may act and who is at work is now the Team run's answer, not a comparison with the binding's copy. The observer remains the binding's writer; run control the only writer of the stop mark | — |
| Existing capability reuse | 4 | Pass | Stop's own steps (`stopNow`), the own teams' planner and notice | — |
| Repeated coordination ownership | 4 | Pass | The binding queue and run control's per-application order keep their owners | — |
| No unjustified duplication | 4 | Pass | — | — |
| Empty indirection | 4 | Pass | None added | — |
| Authoritative Boundary Rule | 4 | Pass | The transition calls run control, not its parts | — |
| Dependency graph | 5 | Pass | IMP-12, `check:module-cycles` against `5712e96675`: 0 new reciprocal folder pairs; its 3 review lines are two value imports of the address owner's function, both in the design's Dependency Rules (AR-006). IMP-16 after the fix: the same | — |
| Visible dependencies | 5 | Pass | New dependencies are passed in; no fallback lookup | — |
| Interface boundary clarity | 6 | Pass | `stopBeforeReplacement`, `takeUpOpenConversationsAgain`, `members`, `interruptTeam`: one subject each | — |
| Separation of concerns | 7 | Pass | — | — |
| File placement | 7 | Pass | — | — |
| Flat-vs-over-split layout | 7 | Pass | — | — |
| Naming quality | 8 | Pass | "former", "leaving", "members" keep their team meanings | — |
| Patch-on-patch complexity | 9 | Pass | The merge moved the report instead of wrapping it | — |
| Test scenarios and assertions | 11 | Pass | Requirement-aligned. `application-team-member-leaving.integration.test.ts` runs the real chain for a removed and a replaced member, fails on the source before the fix, and also covers the end of the turn | — |
| Fixtures reusable | 11 | Pass | The driven team run and the scope harness are shared, not copied | — |
| No stale tests | 11 | Pass | Old expectations updated, not kept beside new ones | — |
| Tests outside the picked groups | 11 | Pass | None: every changed test file has a row in the handoff's plan | — |
| Added tests' folder and name | 11 | Pass | Five added files, each in its group's folder | — |
| Catalog entries and check | 11 | Pass | IMP-16: `check:test-catalog` OK | — |
| API/E2E readiness | 11 | Pass | Ready once CR-003 is decided and CR-004 removed | — |

Merge rerun plan: IMP-08 to IMP-12 cover the resolved files, the files both sides changed, the shared lifecycle report and the built server.

## Source File Size And Structure Audit

Non-empty lines at `5712e96675` and `305b61e3f5`.

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `server: agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | 499 | 500 | Pass | Pass (+6/−5) | Pass | Pass | None | None |
| `server: agent-team-execution/local/flat-team-agent-execution-handle.ts` | 253 | 232 | Pass | Pass (+21/−42) | Pass | Pass | None | None |
| `server: agent-team-execution/membership/team-membership-planner.ts` | 138 | 139 | Pass | Pass (+7/−6) | Pass | Pass | None | None |
| `server: agent-team-execution/services/member-team-context-builder.ts` | 125 | 118 | Pass | Pass (+6/−15) | Pass | Pass | None | None |
| `server: agent-team-execution/services/team-run-lifecycle-observer.ts` | 102 | 112 | Pass | Pass (+12/−2) | Pass | Pass | None | None |
| `server: application-agent-streaming/services/application-agent-stream-runtime-source.ts` | 72 | 67 | Pass | Pass (+7/−13) | Pass | Pass | None | None |
| `server: application-orchestration/domain/application-run-binding-record-codec.ts` | 100 | 104 | Pass | Pass (+7/−3) | Pass | Pass | None | None |
| `server: application-orchestration/domain/models.ts` | 87 | 106 | Pass | Pass (+21/−0) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-catalog-transition-service.ts` | 237 | 245 | Pass | Pass (+8/−0) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-orchestration-host-service.ts` | 493 | 487 | Pass | Pass (+5/−11) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-orchestration-recovery-service.ts` | 139 | 132 | Pass | Pass (+2/−10) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-reentry-service.ts` | 207 | 212 | Pass | Pass (+6/−1) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-run-binding-continuation-service.ts` | 247 | 321 | Pass | Pass (+93/−11) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-run-binding-launch-service.ts` | 274 | 259 | Pass | Pass (+3/−19) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-run-control-service.ts` | 117 | 137 | Pass | Pass (+59/−37) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-run-observer-service.ts` | 339 | 357 | Pass | Pass (+31/−11) | Pass | Pass | None | None |
| `server: application-orchestration/services/application-run-ownership-service.ts` | 165 | 158 | Pass | Pass (+2/−10) | Pass | Pass | None | None |
| `server: application-orchestration/services/running-applications-feed.ts` | 105 | 108 | Pass | Pass (+5/−1) | Pass | Pass | None | None |
| `server: application-packages/services/application-package-command-service.ts` | 322 | 324 | Pass | Pass (+2/−0) | Pass | Pass | None | None |
| `server: application-platform/execution/application-execution-profile-builder.ts` | 92 | 92 | Pass | Pass (+4/−4) | Pass | Pass | None | None |
| `server: application-platform/runtime/build-application-platform-runtime.ts` | 414 | 415 | Pass | Pass (+2/−1) | Pass | Pass | None | None |
| `server: application-platform/runtime/create-application-orchestration-services.ts` | 367 | 369 | Pass | Pass (+12/−10) | Pass | Pass | None | None |
| `server: compositions/build-studio-server.ts` | 497 | 497 | Pass | Pass (+1/−1) | Pass | Pass | None | None |
| `server: runtime-management/domain/observed-run-lifecycle-event.ts` | 17 | 27 | Pass | Pass (+15/−4) | Pass | Pass | None | None |
| `server: runtime-management/domain/observed-run-lifecycle.ts` | 59 | 66 | Pass | Pass (+10/−2) | Pass | Pass | None | None |
| `server: standalone-application-host/start-standalone-application-host.ts` | 432 | 432 | Pass | Pass (+1/−1) | Pass | Pass | None | None |
| `web: components/applications/ApplicationInstallDialog.vue` | 177 | 190 | Pass | Pass (+15/−1) | Pass | Pass | None | None |
| `web: localization/messages/en/applicationsPage.ts` | 88 | 89 | Pass | Pass (+1/−0) | Pass | Pass | None | None |
| `web: localization/messages/zh-CN/applicationsPage.ts` | 85 | 86 | Pass | Pass (+1/−0) | Pass | Pass | None | None |

After round 2 (`1b9945bfa5`): `application-orchestration-host-service.ts` 488, `application-run-ownership-service.ts` 152, `application-execution-scope.ts` 290 → 302, `application-execution-scope-contracts.ts` 152 → 157. All pass.

`configured-agent-execution-handle.ts` is at the limit (500); the handoff now says so.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The optional field is version-agnostic |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules | Fail | CR-004. `summaryCache`, the construction step, the run-ID collectors, `bindingContainsRunId`, `resolveTeamAgentProducer` are gone |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `producers` of the `TEAM_RUN` target: `application-execution-scope-contracts.ts:64`, `application-agent-target-authorization-service.ts:110-116` | `DeadCode` | Written, never read | A list of members that nobody uses invites the next reader into CR-002's fault | CR-004 |

## Docs-Impact Verdict

- Docs impact: `Yes`, already in the change
- Why: application teams follow their definition; a replacement stops the application
- Files or areas likely affected by CR-003: `docs/custom-application-development.md` (`:608` members, `:888` computers) and the comment in `application-computers.ts:14`, which tell a developer to find a run in `binding.runtime.members`; that no longer finds a member that is leaving

## Additional Material Premise Validation

None new or reclassified. Upstream decisions stand.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-003 |
| 2 | `Data Contract And Data-Model Tightness` | 10, carried from CRR-001 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10, carried from CRR-001 | — |
| 8 | `Naming Quality And Local Readability` | 10, carried from CRR-001 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10, carried from CRR-001 | — |
| 10 | `Cleanup Completeness` | 8 | CR-004 |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 9.5. The bar is not met in categories 1 and 10.

## Findings

CR-001 and CR-002 are resolved; the verification is in `code-review-revision-record.md`, CRR-002.

### CR-003 — An application cannot place the artifact of a member that finishes its turn after a team edit

- Severity and category: `High`, category 1
- Protects: REQ-004, UC-005 (S-2, C-6); `agent_team_execution.md`, "Leaving": such a member finishes its turn
- Problem: Brief Studio finds a producer's member address in `binding.runtime.members` (`brief-artifact-reconciliation-service.ts:163-168`). Since this ticket that list holds only current members, and the artifact event names its producer by run and display name, without an address. So the draft of a member removed or replaced while working is refused: "Brief Studio binding does not contain producer AgentRun …". The agent was told that publishing worked, the platform only logs the refusal, and the catch-up reads the same list (`:117-120`), so the draft never appears in the brief. It remains among the run's published artifacts
- Cause: the design keeps former members out of the public binding (rejected alternative "Keeping removed members in `members`") and lists the server's readers of the members, not the applications that read the public list. Any application that maps a run to its member this way has the same gap; the developer guide tells them to for computers (`:888`)
- Required action: the design's owner decides how an application learns the member address of a run that is leaving, and the change follows it. The implementation handoff lists three choices. Facts for the decision:
  - (a) The event's producer also carries the member address. The platform knows it, and it serves every application. The catch-up would still not list a former member's artifacts if the live delivery is missed.
  - (b) Brief Studio remembers run and address. It closes the gap in one application and adds a second copy of a platform fact there.
  - (c) An application does not take a leaving member's late output. That narrows REQ-004, so it needs the requirements' approval, and the member's work is lost to the user.
- Why proportionate: it is the ordinary end of the same turn whose tools and Stop were just repaired. No mechanism is prescribed here
- Classification and owner: `Design Impact`, Solution Designer

### CR-004 — `producers` of a Team target is written and never read

- Severity and category: `Medium`, category 10
- Protects: no dead code in the touched modules (C-7)
- Problem: `interruptRun` was the last reader. The field is still declared (`application-execution-scope-contracts.ts:64`) and built (`application-agent-target-authorization-service.ts:110-116`), and test fixtures still fill it
- Required action: remove the field for `TEAM_RUN`, its construction and the fixtures' values. The `AGENT_RUN` target's `producer` is read and stays
- Classification and owner: `Local Fix`, Implementation Engineer; it goes with the change for CR-003

## Follow-ups

- Follow-ups this review added: None

## Classification

`Design Impact` (CR-003) decides the route; CR-004 is an implementation-owned `Local Fix` that travels with it. CR-003 is this ticket's: the ticket changed what the public `members` mean. It is not a `Local Fix`, because each way to close it changes the platform's contract, an application's stored state or the approved behavior. Medium / High is unchanged.

## Recommended Recipient

- `/solution_designer` (Design Impact that needs a design revision). The result returns through implementation and source review.

## Residual Risks

- No built-server test drives a whole-team Stop of an application's team; the real chain runs in process (IMP-13). A case for API/E2E.
- `origin/personal` moved to `0398aec419`. Its merge, the renumbered design case and the full mode of `check:module-cycles` are still due.
- FU-004 (two configuration cases near Vitest's 5 s limit) can disturb API/E2E runs under load.

## Latest Authoritative Result

- Review Decision: **Fail**
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.5/10; category 1: 7 (CR-003); category 10: 8 (CR-004)
- Failure Origin: N/A
- Recommended Recipient: `/solution_designer`
- Notes: CR-003 was missed in round 1, which searched the server's readers of the members and not the applications' own
