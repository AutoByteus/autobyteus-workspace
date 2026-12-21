# Code Review Report — autobyteus-729

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) (SR-016), [agent-tools-proposal.md](agent-tools-proposal.md)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) (SR-017)
- Supplemental Task Artifacts Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md` (DC-01…DC-20), [follow-ups.md](follow-ups.md)
- Relevant Solution Revision IDs: SR-010, SR-016, SR-017
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-005 (Pass, AR-011 Low)
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: Implementation Ready (IR-001)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- API/E2E, delivery and failure-origin fields: N/A

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`. Selected route: `Implementation Review`.
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed; the change crosses the node's lifecycle lanes, GraphQL, desktop, phone and the agent tools.

## Review Scope

- Changed implementation and behavior reviewed: the cumulative diff `37759a4616..1e40559254`, tickets excluded (162 files, +3592/−939).
- Files / areas reviewed: every changed source file on the server and the web, all changed unit and integration tests, the renamed e2e tests, the module docs and the localization catalogs.
- Explicit exclusions: the architecture-owned edits to the review documents, the untracked SDK `dist` directories, the old r3 logs, generated GraphQL bindings (checked by name only). The later rewrite of e2e cases and browser probes belongs to API/E2E.
- Line numbers below are of commit `1e40559254`.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. A Save changes only what is stopped; the stop belongs to the subject on the screen; an agent's tool stops busy work only with explicit permission.
- Design spec's use cases and production paths verified against the implementation: yes.
- Design review report and round confirmed: ARCH-REV-005.
- Behavior-basis status: `Confirmed`. The basis is clear; the code deviates from it where the findings say.
- Changed or newly discovered behavior, if any: none.
- Remaining material ambiguity, if any: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001, UC-013 | Confirmed | Composer interrupt and run-list stop are unchanged | — |
| UC-002, UC-003 | Confirmed | `useRunStopAction` / `delegatedLaunchDraftStore.stop` → `stopTeamRunMember` → `RootTeamRun` → handle's user stop, then `offline` | Code defect: CR-003 |
| UC-004, UC-005, UC-010 | Confirmed | `teamScopeAccess` → store `canSave` → `TeamLaunchSave` under the members' fences; one write, then the swap | Code defects: CR-002, CR-006 |
| UC-006, UC-008, UC-014 | Confirmed | Live root keeps the Team locked; the live fold gives Idle | Code defect: CR-005 |
| UC-007, UC-009 | Confirmed | Team draft, `teamChangeConfirmation`, one Save per Team in row order | Code defects: CR-004, CR-007 |
| UC-011 | Confirmed | A waiting message starts the member after the commit and the swap | — |
| UC-012 | Confirmed | Phone switch, Team view, sheet | Code defects: CR-006, CR-007, CR-008 |
| UC-015, UC-016, UC-018 | Confirmed | Shared contract for native and MCP; ownership by `DelegatedRunResolver`; validation before any stop | — |
| UC-017 | Confirmed | `mayStop: all` in the Team transition, the member fences or the standalone lane | Code defect: CR-001 |

## Supported Product Scenario And Reachability Gate

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Goal Or Governing Event | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-01 | UC-017 | User | The delegating agent | Change a busy run; the runtime does not confirm its stop | `update_agent_runtime_model` with `stop_if_running: true` | Explicit Edge | turn interrupted → runtime release refused → `STOP_FAILED` | Nothing saved; the answer names who was cut off | `agent-tools-proposal.md:15`; `design-spec.md:303,308` | Supported Explicit Edge Scenario | Use |
| SC-02 | UC-004, UC-010, UC-011, DC-13 | User | Founder | Edit or Reset a stopped member; a message starts it before Save | Settings, "This agent" | Explicit Edge | draft kept → member live → lock | Amber note, "Unsaved changes", Save off | UI spec :157, UXJ-002 | Supported Explicit Edge Scenario | Use |
| SC-03 | UC-002 | User | Founder | Stop two members of one Team, one after the other | Settings, stop beside the name | Normal | stop A; select B; stop B | Both stop | UC-002, UXJ-001 | Supported Normal Scenario | Use |
| SC-04 | UC-009, rule (e) | User | Founder | Read the confirmation, then cancel by keyboard | Desktop dialog | Normal | click or select its text → Escape or Tab | Escape cancels; Tab stays inside | UI spec keyboard rules | Supported Normal Scenario | Use |
| SC-05 | UC-008, DC-17 | User | Founder | See a Team copy that runs on another computer | "Team settings" of a remote copy | Normal | members working on the peer | Badge says the Team works | DC-17; the base showed "Active" | Supported Normal Scenario | Use |
| SC-06 | UC-004, autobyteus-83 | User | Founder | See why a stopped member needs attention | Settings of a member whose last turn failed | Normal | turn failed → member stopped | Badge "Error", as on the base and in the run list | `utils/runStatusDisplay.ts:4-9` | Supported Normal Scenario | Use |
| SC-07 | UC-007, UC-012 | User | Founder | Edit the Team on the phone while its saved choice changes elsewhere (desktop, or an agent's tool) | Phone "Team settings" | Explicit Edge | followed launch marks `/` | The notice names the Team | Existing switched-under-edit notice; REQ-013 | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario / Contract | Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | A failed stop drops who was cut off | SC-01 | The agent tells the user that nobody was interrupted | Reproduced, whole Team; code for the other two paths | Promote | This ticket | CR-001 |
| C-02 | A member's `edited` mark is not "has an unsaved edit" | SC-02 | Missing note after a Reset; false note after an undo | Reproduced | Promote | This ticket | CR-002 |
| C-03 | A second stop does nothing | SC-03 | An enabled button is ignored without a word | Reproduced | Promote | This ticket | CR-003 |
| C-04 | Dialog keys work only while a button has focus | SC-04 | Escape dead, Tab leaves the modal | Reproduced | Promote | This ticket | CR-004 |
| C-05 | A working remote Team copy says "Idle" | SC-05 | Wrong status; the base was right | Reproduced | Promote | This ticket | CR-005 |
| C-06 | A stopped member that failed says "Stopped" | SC-06 | "Error" lost on desktop and phone | Reproduced | Promote | This ticket | CR-006 |
| C-07 | The phone's notice names the wrong subject | SC-07 | Agent named for a Team change, or an empty name | Reproduced | Promote | This ticket | CR-007 |
| C-08 | Three animations ignore reduced motion | UI spec :315 | Motion for users who turned it off | Code | Promote | This ticket | CR-008 |
| C-09 | View and composable import the Team draft module | `design-spec.md:683,709` | A second reader of the draft rules beside the store | Import comparison, base and branch | Promote | This ticket | CR-009 |
| C-10 | An architecture test is red | TESTING.md, "A behavior removed or replaced" | Red `others` group | Run | Promote | This ticket | CR-010 |
| C-11 | Dead imports in touched files | Principle 17 | Misleading code | `tsc`, `vue-tsc` with unused checks | Promote | This ticket | CR-011 |
| C-12 | Two comments cite the wrong requirement | Naming and comments | Misleads the next reader | Code | Promote | This ticket | CR-012 |
| C-13 | `node-access-boundaries.test.ts` is red | TESTING.md | NAS-83…NAS-89 have no named test | Rows exist and no test names them at the base and at origin/personal 673baca1f7 | Promote | Follow-up (urgent: red on the base) | FU-729-15 |
| C-14 | Server imports of `running/running-agent-entry.ts` from `change-run-selection.ts` and `team-launch-save.ts` are not in the design's table | Dependency Rules | None | Both directions already existed between these packages; the design gives the status word one owner there | Reject | — | Using the owner is right; IMP-50 finds no new reciprocal pair |
| C-15 | A stopped Team's name can differ from the live run's name in the tools | UC-018 | — | `design-spec.md:704` asks for the saved name of a stopped run | Reject | — | As designed |
| C-16 | A live application-owned run answers as busy | UC-016 | — | An agent can delegate only its own runs, not an application's | Reject | — | No supported path |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | Seven reproduced or traced defects; the lanes, the fences, the write order and the fail-stop are right | CR-001…CR-007 |
| Matches approved supplemental artifacts | 1 | Fail | UI spec rule (e), DC-13, DC-17, :315 | CR-002, CR-004, CR-005, CR-008 |
| Data contract followed | 2 | Pass | One Team choice plus member launches; `stopped` and `runningMemberAddresses` have one shape | — |
| Persisted-data decision | 2 | Pass | No stored shape changes; no migration | — |
| Reusable owned structures | 2 | Pass | `runtime-model-input`, `memberSelectionOf`, `teamDraftFromLaunches` | — |
| Data-model tightness | 2 | Pass | Requests carry `mayStop` and `launchSource` explicitly | — |
| Spine preserved | 3 | Pass | Command → service → manager or root → fences → one write → swap | — |
| Off-spine concerns | 3 | Pass | Catalog end record stays with the service, inside the transition | — |
| Design health preserved | 4 | Pass | Shared draft, plan and resolver replace the copies | — |
| Ownership boundaries | 4 | Pass | Tools never call a stop; `TeamLaunchSave` stays inside `RootTeamRun` | — |
| Existing capability reuse | 4 | Pass | The one break (dialog keys) is a behavior defect and scored once | See CR-004 |
| Repeated coordination | 4 | Pass | One sequence for desktop saves | — |
| No duplication | 4 | Pass | `teamScopeEditable` is the only lock rule | — |
| Empty indirection | 4 | Pass | The files outside the design's map (`change-run-selection.ts`, `teamChange.ts`, `useExistingSettingsSave.ts`, `teamSettingsActivity.ts`, `existingTeamConfigActions.ts`, `TeamChangeDetails.vue`) each own something | — |
| Authoritative Boundary Rule | 4 | Pass | No caller uses an owner and its internals; the draft-module import is a graph break, scored in category 5 | — |
| Dependency graph | 5 | Fail | IMP-50: 0 new reciprocal pairs, 12 findings with a disposition. Own import comparison: two new edges the design forbids | CR-009 |
| Visible dependencies | 5 | Pass | The tools' services are set and released in `build-studio-server.ts`; a missing one fails loudly | — |
| Interface clarity | 6 | Pass | Compound member identity; an agent run and a Team run have separate inputs | — |
| Separation of concerns | 7 | Pass | — | — |
| File placement | 7 | Pass | — | — |
| Flat vs over-split | 7 | Pass | — | — |
| Naming | 8 | Fail | Two wrong requirement IDs | CR-012 |
| Patch-on-patch | 9 | Pass | — | — |
| Tests clear and requirement-aligned | 11 | Fail | A stale exact list; two assertions fix the wrong UC-017 answer (part of CR-001) | CR-010, CR-001 |
| Fixtures reusable | 11 | Pass | — | — |
| No stale tests | 11 | Fail | As above. Old e2e assertions are recorded as API/E2E work | CR-010 |
| Test plan: changes outside the picked groups | 11 | Pass | None | — |
| Test plan: folder and name of new tests | 11 | Pass | `team-launch-save.test.ts`, `delegated-agent-tools.test.ts`, `teamScopeEditable.spec.ts`, `TeamChangeConfirmDialog.spec.ts` | — |
| Test plan: catalog | 11 | Pass | IMP-41: exit 0 | — |
| API/E2E readiness | 11 | Fail | A red architecture test | CR-010 |

## Source File Size And Structure Audit

No changed source file is over 500 non-empty lines and no file changes by more than 220 lines. The files nearest the limit, and the largest delta:

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `agent-team-execution/domain/root-team-run.ts` | 500 | 499 | Pass | Pass (+16/−18) | Pass | Pass | — | — |
| `stores/agentTeamRunStore.ts` | 488 | 499 | Pass | Pass (+14/−3) | Pass | Pass | — | — |
| `standalone-agent-run-lifecycle-service.ts` | 499 | 498 | Pass | Pass (+8/−9) | Pass | Pass | — | — |
| `workspace/config/ExistingRunConfigEditor.vue` | 469 | 495 | Pass | Pass (+66/−40) | Pass | Pass | — | — |
| `configured-agent-execution-handle.ts` | 484 | 493 | Pass | Pass (+14/−5) | Pass | Pass | — | — |
| `stores/delegatedLaunchDraftStore.ts` | 224 | 330 | Pass | Pass (+150/−42) | Pass | Pass | — | — |
| `components/mobile/views/MobileRunSettings.vue` | 169 | 256 | Pass | Pass (+108/−21) | Pass | Pass | — | — |

Five files are within seven lines of the limit; the fixes must not grow them past it.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The old mutation name is gone from source, web and tests |
| No legacy old-behavior retention in changed scope | Pass | CR-461-089's "Team default only" rule is removed |
| Dead code removed in the touched files and modules | Fail | CR-011 |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `TeamRun` import, `agent-team-execution/backends/team-run-backend.ts:7` | DeadCode | TS6133 | Touched file, never read | Remove |
| `TeamRunEventSourceType`, `agent-team-execution/domain/root-team-run.ts:22` | DeadCode | TS6133 | Same | Remove |
| `peerRunLinksOf`, `agent-team-execution/domain/root-team-run.ts:43` | DeadCode | TS6133 | Same; also a needless package edge | Remove |
| `TeamRun` import, `agent-team-execution/local/flat-team-execution-manager.ts:12` | DeadCode | TS6133 | Same | Remove |
| `appConfigProvider`, `agent-team-execution/services/team-run-service.ts:13` | DeadCode | TS6133 | Same | Remove |
| `state` parameter, `autobyteus-web/stores/delegatedLaunchDraftStore.ts:89` | DeadCode | TS6133; the change stopped using it | Same | Remove |

## Docs-Impact Verdict

- Docs impact: `Yes`, already done (AC-021). `agent_team_execution.md`, `agent_tools.md`, `agent_tools_mcp_server.md`, `agent_communication.md`, `run_history.md` and the web's `settings.md` describe the approved behavior.
- Why: the docs state what the fixes below make true ("Check `updated` and `interrupted` even on failure"), so they need no change.
- Files or areas likely affected: none more.

## Additional Material Premise Validation

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 (a message restarts a changed member during the live Save) | Confirmed | `TeamLaunchSave` checks again under the fences and before the write |
| MP-002 (a stopped application Team in Settings) | Confirmed | Locked by the Studio wrapper |
| MP-003 (a message arrives while the tool stops and writes the Team) | Confirmed | The restore waits for the transition, and the stop record comes first |

New or reclassified premises: None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-001, CR-002, CR-003, CR-004, CR-005, CR-006, CR-007, CR-008 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 8 | CR-009 |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 9.5 | CR-012 |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 8 | CR-011 |
| 11 | `Tests And API/E2E Readiness` | 8 | CR-010 |

Overall: **9.1/10**. The bar is 9.2 in every category, so the review fails.

## Findings

All are `Local Fix`, owned by `/implementation_engineer`.

### CR-001 — A failed stop does not say whose work was cut off (`High`, category 1; UC-017; C-01)

The turn is interrupted before the runtime's release can fail, but the answer reports nobody, or leaves out the one whose stop failed. The lead agent then tells the user that nothing was interrupted.

- Whole Team: `agent-team-run-manager.ts:318` computes `interruptedAddresses`, and the `STOP_FAILED` return at `:325` drops them (the result's default is `NO_TEAM_STOPS`). Reproduced with a working coordinator and a refused finish: the shutdown fence ran, and the answer had `interruptedAddresses: []`.
- Named members: `team-launch-save.ts:95` throws before `:96` records the member. `releaseRuntimeForUserStop` interrupts first and releases after (`configured-agent-execution-handle.ts:240-246`), and a release can be refused or throw (`agent-run-manager.ts:353-368`).
- An individual agent: `change-run-selection.ts:35-36` sets `interrupted` only for `terminated`. `terminateAgentRun` interrupts first (`agent-run-manager.ts:280`), then its finish can be refused or throw. The end record can also throw after a completed stop (`:39`).

Required: report every agent whose work the stop attempt cut off, on all three paths, also when the stop fails or throws. Do not name one whose fence was refused before any interruption. Two tests fix the wrong answer in place and must change: `team-launch-save.test.ts:125` (expects only `/a`, although `/b` was working) and `standalone-agent-run-lifecycle-service.test.ts:1203` (`interrupted: false`). Add the whole-Team case.

### CR-002 — The "started again" note follows a sticky mark, not an unsaved edit (`High`, category 1; UC-004, UC-010, DC-13; C-02)

`teamScopeEditable.ts:27` and `delegatedLaunchDraftStore.ts:117-121` read a member's `directlyEdited` mark. The mark is not the same as an unsaved edit:

- Reset of a saved own setting clears it (`existingTeamModelConfigDraft.ts:62`) while the draft differs from the saved value. When the member then starts, the lock is `member_running`. Save is off, there is no amber note, and the bar still says that the member will use the change. Reproduced.
- An edit changed back by hand keeps it (`existingHierarchicalModelConfigDraft.ts:55`). When the member starts, "started again … Stop it to save your changes" shows with nothing to save. Reproduced.

Required: a member counts as edited exactly when it has its own unsaved change, and never for a value it inherits from a Team edit (AR-003 stays). Apply it to a started Team and to a copy, desktop and phone. The mark can keep its other job, which is keeping a member out of a Team change. Add both cases to the tests.

### CR-003 — A second member's stop is ignored (`High`, category 1; UC-002; C-03)

`useRunStopAction.ts:26` shows pending only for the current subject, but `:63` returns while any stop runs. While A stops, the user selects B, sees an enabled "Stop B" and presses it. No request is sent and no message appears. Reproduced: one call, for A only. On the base the button was disabled for that time.

Required: keep a stop in flight per subject, as the copies' store does (`delegatedLaunchDraftStore.ts:302-309`), so B's stop is sent. Test two members.

### CR-004 — The confirmation loses its keyboard behavior when focus leaves a button (`High`, category 1; UC-009, UI spec rule (e); C-04)

`TeamChangeConfirmDialog.vue:3` handles Escape and Tab on the overlay, so they work only while focus is inside it. A click on the dialog's text moves focus to the page. Then Escape does nothing and Tab moves into the page behind. Reproduced with focus on `body`. The existing test presses keys only while a button has focus.

Required: use the shared `composables/useModalDialog.ts`, which listens on the document and brings focus back in, with Cancel as the first focus, no closing while saving, and the approved focus on return (Save, or "Stop <Team>" after a restart). Test it with focus on `body`.

### CR-005 — A working Team copy on another computer says "Idle" (`High`, category 1; UC-008, DC-17; C-05)

`ExistingRunSettings.vue:282-283` treats a row without `teamScope` as offline. Remote rows never have one (`delegatedLaunchRows.ts:137`), so the live fold gives Idle while its members work. Reproduced: the member's view says "Active", the Team's view "Idle". On the base the Team's view said "Active".

This is not FU-729-01, which is about the node's status when every member is offline.

Required: take the members' real activity for remote rows too, or keep the plain running badge there. Test a remote copy's Team view.

### CR-006 — A stopped member whose last turn failed says "Stopped" instead of "Error" (`High`, category 1; preserved behavior of autobyteus-83; C-06)

`memberActivity` (`teamSettingsActivity.ts:11-14`) reads the raw status, and its badge now wins over the header's `status: 'error'` (`RunSubjectHeader.vue:17,22`). The phone reads the same (`MobileRunSettings.vue:267-268`). The rule in `utils/runStatusDisplay.ts` says that a stopped run whose latest turn failed reads Error. Reproduced on the desktop (gray "Stopped" with `data-status="error"`) and on the phone ("Stopped · in Marketing Team").

Required: apply the display rule to the badge, and keep liveness and the locks on the raw status. Test the desktop and the phone.

### CR-007 — The phone's "now uses …" notice names the wrong subject for the Team (`High`, category 1; UC-007, UC-012; C-07)

`MobileRunSettings.vue:187` was written for a member's edit only. The phone can now edit the Team too. When the Team's saved choice changes under that edit:

- in the Team view, the notice names the open agent ("marketing_content_creator now uses …");
- in "This agent", the name is empty ("now uses …").

Both reproduced. Required: use the Team's name for `/`, and the open member's name only for its own address. Test both views.

### CR-008 — Three new animations ignore reduced motion (`High`, category 1; UI spec :315; C-08)

The spec says that the pulse and the spin stop. `MobileRunSettings.vue:37` (`animate-pulse`), `MobileTeamChangeSheet.vue:8` and `TeamChangeConfirmDialog.vue:12` (`animate-spin`) have no `motion-reduce:animate-none`. The desktop stop icon has it. The severity follows the rule for approved behavior; the fix is one class in each place.

### CR-009 — A view and a composable read the Team draft module, not the store (`Medium`, category 5; `design-spec.md:683,709`; C-09)

The design forbids `components/**` → `existingTeamModelConfigDraft.ts`: "The stores call it; the views read the stores." The change adds `MobileRunSettings.vue:108` (used at `:247`) and `useExistingSettingsSave.ts:5` (used at `:26`). Neither import exists at the base. The confirmation rule is then evaluated in the view, the composable and the store, so a change to when it asks has three places to stay equal.

Required: expose the confirmation from `existingRunConfigStore`, as `delegatedLaunchDraftStore.confirmation` already does, and read it there. `ExistingRunConfigEditor.vue:88` imported the module before this change. The store's `patches` already gives what it needs, so remove that import in the same step if it is simple.

### CR-010 — An architecture test fails because of the new tools (`Medium`, category 11; TESTING.md; C-10)

`tests/architecture/others/application-framework-boundaries.test.ts:1701` lists every required tool registration exactly. The change adds `delegated_agents` to `startup/agent-tool-loader.ts` and leaves the list as it was, so the test fails. The Test Impact Plan always picks the group `others`, but no recorded check ran `tests/architecture` as a whole (IMP-45 ran one of its files).

Required: add the entry, run `tests/architecture` and record it. One other test there is red on the base too (FU-729-15).

### CR-011 — Unused imports and a parameter remain in touched files (`Medium`, category 10; Principle 17; C-11)

The six items are in the table above. Five were already unused on the base; the team's rule puts dead code in touched files in this ticket. Required: remove them.

### CR-012 — Two comments cite the wrong requirement (`Low`, category 8; C-12)

`run-history/domain/run-model-config.ts:57` cites REQ-001 for live Team editability; that is REQ-006. `agent-team-execution/services/team-run-selection-mutator.ts:105` cites REQ-010 for a Team choice that reaches every member; that is REQ-009.

## Follow-ups

- Follow-ups this review added: FU-729-15 (urgent, red on the base).

## Classification

`Local Fix`, implementation-owned. The design and the requirements need no change.

## Recommended Recipient

- `/implementation_engineer`. FU-729-15 goes to `/solution_designer` as an urgent follow-up.

## Checks Run By This Review

All at source `1e40559254`, Node 22.23.1, no provider keys.

| Check | Result |
| --- | --- |
| Temporary cases for C-01…C-07 (deleted afterwards) | Each shows the defect described above |
| `vitest run tests/architecture tests/unit/…/team-launch-save.test.ts` (server) | 92 passed, 2 failed: CR-010 and FU-729-15 |
| Web `vitest run`: Settings, workspace config, phone views, stores, run-settings utils and composables, `runConfigEditing`, demo, localization | 1,747 passed in 193 files |
| Demo operation coverage (`mobileBuildChecks.spec.ts`) | 8 passed |
| Server unit suites, one process: agent-tools, startup, mcp-gateway, compositions, run-history, collaboration, Team and Org execution, API, standalone root, remote collaboration, agent runs, work journal | 3,353 passed, 2 skipped in 437 files |
| Unused-code check on changed files (server `tsc`, web `vue-tsc`) | CR-011 |

Reused from the handoff without a rerun: IMP-17, IMP-41, IMP-43, IMP-44, IMP-47, IMP-50.

## Residual Risks

- No live provider, browser or two-node run was made in this review. The order of stop record, commit and waiting restore is proven with doubled runtimes only.
- origin/personal is ahead of the base; the strict graph gate must run again at integration.
- Old e2e assertions and probes (SSR-002, MSP-67/70 and the copy probes) still describe the old rule until API/E2E rewrites them.

## Latest Authoritative Result

- Review Decision: **Fail**
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.1/10; category 1 = 7 (CR-001…CR-008), category 5 = 8 (CR-009), category 8 = 9.5 (CR-012), category 10 = 8 (CR-011), category 11 = 8 (CR-010)
- Failure Origin: N/A
- Recommended Recipient: `/implementation_engineer`
- Notes: the node's core is sound: the fences, the second check, the single write, the fail-stop and the ownership rule all hold. The defects are at the edges, in what is reported and shown.
