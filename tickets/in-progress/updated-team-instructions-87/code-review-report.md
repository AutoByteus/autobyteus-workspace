# Code Review Report

Result: **Fail**, `Local Fix`, two findings (CR-001, CR-002), both on a team member that is still working when its application's team is edited. Everything else reviewed is sound.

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
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: Implementation Engineer, IR-001 ready for source review
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Lifecycle, install and a stored record change together.

## Review Scope

- Changed implementation and behavior reviewed: DS-001 to DS-005, `git diff 5712e96675 305b61e3f5` without the ticket folder (72 files); the hand-resolved merge of `305b61e3f5` (its re-merge diff for the server source); head `b21b3ff2f2`
- Files / areas reviewed: every changed server source file and the install dialog in its changed parts, with the callers and readers each path depends on; the new and changed tests; the docs diffs
- Explicit exclusions: `origin/personal` after `5712e96675` (`0398aec419`): not merged yet. A trial merge conflicts only in `docs/design-cases.md`
- Checks run by this review: one probe for the two findings (below). The recorded checks IMP-01 to IMP-12 were read, not rerun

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
| UC-005 | Confirmed; code incomplete (CR-001, CR-002) | Planner follows for application runs → `MEMBERS` → run observer → binding. Current members are right for messages and the public binding; a member still finishing its turn is not covered in two places | — |
| UC-008 | Confirmed | Planner keeps the members and warns; integration case for a team that is gone | — |
| UC-010, UC-014 | Confirmed | `takeUpOpenConversationsAgain`: every quiet open run is ended before the first is brought back; the second pass reads the binding again, so a Stop in between stands | — |
| UC-011 | Confirmed | A failed Stop rejects before the preparation: nothing is replaced and nothing quarantined | — |
| UC-013 | Confirmed | Not changed; FU-001 | — |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001 to UC-004, UC-010 to UC-014 | User / System | The user | Replace an application | Install, Update, Reinstall, Reload | Normal, explicit edges | DS-001, DS-002, DS-004 | As the use cases say | Requirements | Supported Normal and Explicit Edge | Use |
| S-2 | UC-005, REQ-004, AC-004 ("running") | User | The user | Give a member's role to another agent, or drop a member, of an application's team | The team editor: it opens application-owned teams, lets a member be removed, another agent added and renamed, and its save is announced to live runs (`agent-team-definition-service.ts` `updateDefinition`). A shared team an application uses is edited the same way | Normal | Save → change signal → planner → tree (`leaving`) → `MEMBERS` → binding. The member at work finishes its turn | It keeps what a leaving member of an own team keeps: its tools and its interrupt | `agent_team_execution.md`, "Leaving": "A leaving member finishes its turn"; "A swap at the same address starts the new member while the old one finishes" | Supported Normal | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The application tool check refuses a leaving member once another agent has its address | S-2 | The user swaps the agent of a member because he wants another agent in that role. He does not wait for the old one: nothing asks him to. No coincidence: a turn lasts minutes, and calling the application's tools is what these agents do | The old member calls its application's tool → refused → "Application tool execution failed." → what it worked on is not saved. On the base its address stayed its own, because application teams did not follow (read, not run) | Probe; `application-run-ownership-service.ts:152-159` | Promote | This ticket | CR-001 |
| C-2 | The page's Stop for a whole team skips a leaving member | S-2 | After the edit he sees the removed member still working in the application's page and presses Stop to end that. One reason, no coincidence | `authorizeTarget` lists current members only → the member at work is not interrupted; the page goes on showing its output. On the base it stayed a listed member (read, not run) | Probe; `application-agent-target-authorization-service.ts:110`, `application-orchestration-host-service.ts:308-314`; `docs/custom-application-development.md:643` | Promote | This ticket | CR-002 |
| C-3 | Enter pressed while the package is being replaced starts the old program | S-1 | — | After the preparation the application is `REENTERING`, and `enterApplication` refuses through `requireApplicationActive` | `application-backend-api-gateway-service.ts:93-118` | Reject | — | Not reachable |
| C-4 | The stream source also imports `ApplicationExecutionProducerProjector` from `agent-execution/domain`, not named in the design's Dependency Rules | Dependency contract | N/A (structure) | The module pair existed before | IMP-12: no new reciprocal pair | Reject | — | No problem caused |
| C-5 | Deviation 4: both hosts add the team-change notice to application runs | REQ-004, AC-004 | — | Reuses `TeamChangeNoticeSource` and the existing notice composition; without it the remaining agents are not told | `application-execution-profile-builder.ts`; the e2e asserts it | Reject | — | Needed and well placed |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | All paths trace to the approved outcome except S-2's two | CR-001, CR-002 |
| Approved behavior-defining supplements | 1 | N/A | None | — |
| Data contract followed | 2 | Pass | `members`, `formerMemberRunIds` written by the observer only; the codec omits an empty list and refuses a duplicate run | — |
| Persisted-data transition decision followed | 2 | Pass | `Directly Usable — No Migration`; a missing field reads as none, no version branch | — |
| Reusable owned structures | 2 | Pass | `bindingRunIds` replaces three collectors and two inline checks; `bindingMember` for the stored entry | — |
| Shared-structure tightness | 2 | Pass | One optional field, not in the public binding | — |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-005 in the design's order; the merge reports members through `ObservedRunLifecycle`, before `attached()` | — |
| Off-spine concern clarity | 3 | Pass | Notice, lookup rows and running feed stay behind their owners | — |
| Task design health assessment | 4 | Pass | Both copies of the team's text removed, as decided | — |
| Ownership boundaries | 4 | Pass | The observer remains the binding's writer; run control the only writer of the stop mark | — |
| Existing capability reuse | 4 | Pass | Stop's own steps (`stopNow`), the own teams' planner and notice | — |
| Repeated coordination ownership | 4 | Pass | The binding queue and run control's per-application order keep their owners | — |
| No unjustified duplication | 4 | Pass | — | — |
| Empty indirection | 4 | Pass | None added | — |
| Authoritative Boundary Rule | 4 | Pass | The transition calls run control, not its parts | — |
| Dependency graph | 5 | Pass | IMP-12, `check:module-cycles` against `5712e96675`: 0 new reciprocal folder pairs; its 3 review lines are two value imports of the address owner's function, both in the design's Dependency Rules (AR-006) | — |
| Visible dependencies | 5 | Pass | New dependencies are passed in; no fallback lookup | — |
| Interface boundary clarity | 6 | Pass | `stopBeforeReplacement`, `takeUpOpenConversationsAgain`, `members`: one subject each | — |
| Separation of concerns | 7 | Pass | — | — |
| File placement | 7 | Pass | — | — |
| Flat-vs-over-split layout | 7 | Pass | — | — |
| Naming quality | 8 | Pass | "former", "leaving", "members" keep their team meanings | — |
| Patch-on-patch complexity | 9 | Pass | The merge moved the report instead of wrapping it | — |
| Test scenarios and assertions | 11 | Pass | Requirement-aligned; the missing swap and whole-team Stop cases come with the fixes | — |
| Fixtures reusable | 11 | Pass | — | — |
| No stale tests | 11 | Pass | Old expectations updated, not kept beside new ones | — |
| Tests outside the picked groups | 11 | Pass | None: every changed test file has a row in the handoff's plan | — |
| Added tests' folder and name | 11 | Pass | Four added files, each in its group's folder | — |
| Catalog entries and check | 11 | Pass | IMP-12: `check:test-catalog` OK | — |
| API/E2E readiness | 11 | Pass | Ready once the two findings are fixed | — |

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

`configured-agent-execution-handle.ts` is at the limit (500). The handoff says it did not grow; it grew by one line.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The optional field is version-agnostic |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules | Pass | `summaryCache`, the construction step, the run-ID collectors, `bindingContainsRunId`, `resolveTeamAgentProducer` are gone |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, already in the change
- Why: application teams follow their definition; a replacement stops the application
- Files or areas likely affected by the fixes: none if the documented behavior is restored

## Additional Material Premise Validation

None new or reclassified. Upstream decisions stand.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-001, CR-002 |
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

Overall: 9.7. The bar is not met in category 1.

## Findings

Shared evidence: `evidence/code-review/CRR-001-leaving-member-probe.log`, with its source beside it. It runs the real team manager, planner, team factory, run observer, tool check, target authorization and `interruptRun`; the members' agent runs and the binding store are stand-ins. The control (team not edited) passes.

### CR-001 — A member that was swapped while it works loses its application's tools

- Severity and category: `High`, category 1
- Protects: REQ-004, AC-004, UC-005 (S-2, C-1); `agent_team_execution.md`, "Leaving"
- Problem: `application-run-ownership-service.ts:152-159` looks up the current member at the caller's address and refuses the call when that member has another run. After a swap the address belongs to the new agent, so the old one, still finishing its turn, is refused: "does not own configured producer". Its agent reads "Application tool execution failed." At that moment the binding lists the run in `formerMemberRunIds`, and the team root accepts it (`authorizeIdentity`). A member removed without a successor is allowed, so the two cases differ. Before this change application teams kept their members, so the same check passed (read in the base code, not run)
- Required action: let a member that is finishing its turn call its application's tools after a swap. The check right after it, `requireLiveTeamMember`, already asks the team root for run, address and liveness, so the address comparison against the binding can probably go; keep the refusal of a run that is not the team's. Add a swap case
- Why proportionate: one condition in one file
- Classification and owner: `Local Fix`, Implementation Engineer

### CR-002 — The page's Stop for a whole team misses a member that is finishing its turn

- Severity and category: `High`, category 1
- Protects: REQ-004, UC-005 (S-2, C-2); `docs/custom-application-development.md:643`: without a `memberAddress`, "every member that is working stops"; "Leaving": its own interrupt still works
- Problem: `interruptRun` (`application-orchestration-host-service.ts:308-314`) interrupts the `producers` of `authorizeTarget`, which are the binding's current members (`application-agent-target-authorization-service.ts:110`). A member removed or swapped while it works is not among them, so Stop leaves the one agent that works running, while the page connected to the whole team still shows its output (DS-005). The root takes that member's interrupt when asked. Before this change it stayed in the list, so Stop reached it (read in the base code, not run)
- Required action: a Stop for the whole team also reaches members that are leaving. The team root knows them; the binding's `formerMemberRunIds` also holds members that stopped long ago, so do not simply interrupt all of them. Add a case for a removed member at work. An address that names a removed member stays refused (AC-004)
- Why proportionate: one method, with the fact asked from its owner
- Classification and owner: `Local Fix`, Implementation Engineer

## Follow-ups

- Follow-ups this review added: None

## Classification

`Local Fix`, implementation-owned. The approved behavior and the design's structure stand; two readers of a binding's members were not adapted to a member that is leaving. The design's reader table names both files without this state, and the architecture review noted that `interruptRun` reads `producers`; neither calls for a design revision.

## Recommended Recipient

- `/implementation_engineer` (implementation-owned Local Fix before executable coverage). The fix returns through source review.

## Residual Risks

- `origin/personal` moved to `0398aec419`. Its merge, the renumbered design case and the full mode of `check:module-cycles` are still due.
- FU-004 (two configuration cases near Vitest's 5 s limit) can disturb API/E2E runs under load.

## Latest Authoritative Result

- Review Decision: **Fail**
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.7/10; category 1: 7 (CR-001, CR-002)
- Failure Origin: N/A
- Recommended Recipient: `/implementation_engineer`
- Notes: Deviation 4 and the merge, the two points the handoff asked about, are sound
