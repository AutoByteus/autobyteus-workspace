# Code Review Report — autobyteus-729

## Review Round Meta

- Review Entry Point: `Implementation Review` (round 7). The software sections are of rounds 1 and 2
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) (SR-016), [agent-tools-proposal.md](agent-tools-proposal.md)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md)
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md) (SR-017; step 5d added by SR-018)
- Supplemental Task Artifacts Reviewed As Context: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/ui-ux-spec.md` (DC-01…DC-20), [follow-ups.md](follow-ups.md)
- Relevant Solution Revision IDs: SR-010, SR-016, SR-017, SR-018 (DEC-020)
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-005 (Pass, AR-011 Low)
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-001, IR-002, IR-003, IR-004, IR-005
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-007`
- Current Review Round: 7
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): round 7 is `d1c91f2..ae70cd6` of `autobyteus-agents`, `agent.md` (+8/−4) and one skill file (+7/−4), and answers CR-016 to CR-018 only. The configuration and the software source are unchanged. Round 5 was `ba35b54..d1c91f2` of `autobyteus-agents`, four changed places of one skill file, and answers CR-014 and CR-015 only. Round 4 was `baa75f0..ba35b54` of `autobyteus-agents`, two files of one agent, and answers CR-013 only; no software source changed after `33757900d1`. Round 2: `1e40559254..33757900d1` without tickets is 44 files, +333/−107, and every change answers a finding of CRR-001. The server fix passes one optional callback along the existing stop path (manager → root → frozen scope → handle); it changes no spine, no owner and no stored or GraphQL shape. All of the delta was read; checks outside it are carried from CRR-001
- Trigger: IR-005, the fix for CRR-006 (API-REV-002 Fail, cases H2 to H5)
- Prior Review Round Reviewed: 6 (CRR-006, Fail)
- Latest Authoritative Round: 7
- Coverage Investigation Reviewed: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Execution Coverage Report Reviewed: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md)
- API/E2E Revision Record Reviewed: [api-e2e-revision-record.md](api-e2e-revision-record.md); relevant IDs: API-REV-001, API-REV-002
- Failing Case IDs of round 6: H2, H3, H4, H5 (AC-034, REQ-021); not yet rerun on the new text
- Failing steps: a live manager chat with the definition at `d1c91f2`, native runtime, `gpt-5.4-mini`; the method is in [H2-method.md](evidence/api/H2-method.md)
- Expected / observed: see the table under API/E2E Failure-Origin Review
- Failure Evidence Paths: [H2.log](evidence/api/H2.log), [H3.log](evidence/api/H3.log), [H3-skill.log](evidence/api/H3-skill.log), [H4.log](evidence/api/H4.log), [H5.log](evidence/api/H5.log), [H5-skill.log](evidence/api/H5-skill.log), [H5-worker.log](evidence/api/H5-worker.log)
- Delivery fields: N/A

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`. Selected route: `Implementation Review`.
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed; the change crosses the node's lifecycle lanes, GraphQL, desktop, phone and the agent tools.

## Review Of The Corrected Instructions (round 7)

Read: the whole delta, the resulting `agent.md`, and steps 2 and 3 and the scenario table of the skill, at `ae70cd6`. The worktree is clean, main is still baa75f0, and nothing is pushed.

| Finding | Check in the current text | Result |
| --- | --- | --- |
| CR-016 | `agent.md` opens with reading the skill before the first action. It and the skill's description name showing and changing what a delegated agent or team runs on. `agent.md` says that such a request is a settings change, not a message to the worker or a new delegation, and that a stopped team waits for the preview and the yes | Resolved |
| CR-017 | Step 3 opens with "Message a worker for the user": status first, wait for the answer, then step 2's rule. It says that a message to the coordinator starts a stopped team "even if the tool description says otherwise". The scenario table has the row. Step 2 says "send nothing yet", and that the request to continue and a tool permission are not the yes. The rule for an unreadable status is unchanged | Resolved |
| CR-018 | "After every update, saved or not, check `interrupted`" comes first; each worker named there is told to go on, after the resume rule when its team is stopped; "The change is not finished until you send those messages" | Resolved |

The three phrases of H2 to H5 were walked through the text and each reaches its approved outcome. This says that the instructions are right, not that a live model follows them.

| Candidate ID | Observation | Scenario / Contract | Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-28 | `agent.md` names the tool `read_file`, but the native name on the default runtime is `view_file` | AC-034 | None | `agy-native-tool-policy.ts:4`; `docs/modules/antigravity_cli_runtime.md:221` | Reject | — | Antigravity shows the model `read_file` for it, and the native runtime has that name |
| C-29 | The line in `agent.md` on messaging a team does not repeat what to do when the status cannot be read | SC-08, SC-09 | None | Its "(step 2)" leads to that rule | Reject | — | The detail stays in one place |
| C-30 | "Do not … delegate again" in `agent.md` could be read against moving a Task to another worker | Skill step 3, "Move a Task to another worker" | None | The sentence is about a request to change runtime, model or effort; the transfer rule and its row are unchanged | Reject | — | Two different requests |

## API/E2E Failure-Origin Review (round 6)

This section is the record of round 6. Its three findings are resolved above.

The four chats test approved behavior: H2 and H4 use AC-034's own sentence, and the yes before a resume is DEC-014. The tool approvals in the test are not a user's yes. The software did what it was told in all four; its tools, saves and the wake by message are as designed.

| Case | Expected | Observed | Cause | Established by |
| --- | --- | --- | --- | --- |
| H2, H4 | The change is saved, after asking wait or stop | H2 passed the request on to the worker; H4 tried to delegate again. Nothing saved | The manager never opened its skill. No `read_file` call is in either chat, and the native runtime gives the model only a skill's name, description and path. REQ-021's rules stand only in the skill body, and neither `agent.md` nor the skill's description mentions changing what a copy runs on | Read: tool trails, `append-configured-skills-catalog.ts`, `agent.md`, the skill's front matter |
| H5 | Status, each member's settings, a yes, then the message | Two `send_message_to` calls at once; the stopped team started | The skill was read, but its resume rule was not followed. The rule stands in step 2, "Read only what you need"; no line at the place where the manager messages a worker for the user repeats it | Read: H5-skill.log and the skill. That the placement is the reason is likely, not proven |
| H3 | After the interruption, the worker is told to go on | Asked first and saved the right choice, but did not message the worker it cut off | The rule opens with "Even if the save failed", so after a good save it reads as not meant | Read: same. Likely, not proven |

- **Origin:** the manager's instructions, owned by the implementation. Not the software, the test or its environment.
- **What one model can show:** each phrase ran once, on a small model that is not the definition's default (`gemini-4-argon-medium` on Antigravity). The failures are real, but they do not say how a stronger model behaves. The text faults above stand on their own.
- **Review gap: yes, in part.** I read the skill's body closely, but did not ask what the model sees before it opens the skill, and I passed the "Even if the save failed" opening. Whether a live model follows the text could not be seen in a source review; I recorded that as a risk.
- **A contributing fact outside this ticket:** the description of `send_message_to` says that it "never wakes a stopped one". For a copy that the sender delegated this is wrong, as H5 shows. It is older than this ticket: FU-729-16.
- **If the corrected text fails again** on a model that the manager really runs on, more wording is not the answer. The result then goes to the Solution Designer as a `Design Impact`: whether the yes before a resume can rest on instructions alone.

| Candidate ID | Observation | Scenario / Contract | Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-23 | What the model always sees does not name the new work or make it open the skill | AC-034, UC-016 (Supported Normal Scenario) | The founder's own sentence changes nothing | H2, H4 | Promote | This ticket | CR-016, resolved |
| C-24 | The yes before a resume is missing where a message is sent | REQ-021, DEC-014 (Supported Normal Scenario) | A stopped team starts on settings nobody confirmed | H5 | Promote | This ticket | CR-017, resolved |
| C-25 | The go-on message reads as a rule for failed saves | REQ-021 (Supported Normal Scenario) | The interrupted worker stays idle | H3 | Promote | This ticket | CR-018, resolved |
| C-26 | A message starts a stopped copy of the sender | autobyteus-461 DEC-001 | None | `cross-run-message-delivery.ts:103` | Reject | — | Designed behavior; do not block it |
| C-27 | The tool description of `send_message_to` denies that | Tool contract | Misleads any agent that messages its stopped copy | `agent-team-collaboration-llm-contract.ts:13`, same at the base | Promote | Follow-up | FU-729-16 |

## Manager Definition Review (rounds 4 and 5)

- Reviewed: `git diff baa75f0..d1c91f2` in `/Users/normy/autobyteus_org/autobyteus-agents-worktrees/manager-tools-729`, the whole skill `project-task-management`, and the server code that its instructions rely on. The worktree is clean, main is still baa75f0, and nothing is pushed.
- `agent-config.json`: exactly the four names are added, spelled as the server registers them.
- REQ-021's four instructions are all in step 2 of the skill. The yes before a resume is kept apart from the approval to dispatch, to change or to stop.
- The instructions match the tools: status and choices list each member's name and run ID; `running`, `interrupted` and `updated` are the answers' fields; named choices go in `runtime_model.members`; a refused change is asked about, not forced; a message to an interrupted member's run ID does start it again.
- Round 5: the rule now has two cases. When the status says `stopped`, the manager shows each member's settings and waits for the yes. When the status cannot be read, ordinary messages go out as before, and only a new Task or a continued closed one is asked about first. SC-08 and SC-09 were walked through the new text and both messages go out.

| Candidate ID | Observation | Scenario / Contract | Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-19 | The manager's definition had no tool and no instruction of REQ-021 | UC-015…UC-018, REQ-021 | The founder's request could not be carried out | Definition at baa75f0 | Promote | This ticket | CR-013, resolved |
| C-20 | The status check before every message has no answer for a copy whose status cannot be read | SC-08, SC-09 | Messages and follow-ups to such a copy are held back | Skill at `ba35b54`, lines 32 and 83; `delegated-run-resolver.ts` `ownRun`; `cross-run-message-delivery.ts` `deliverUnrelated` | Promote | This ticket | CR-014, resolved |
| C-21 | "Move a Task to another worker" hands a Task to an earlier copy without naming the rule | REQ-021 (engineering: one consistent instruction) | The one resume path a reader could take as exempt | Skill at `ba35b54`, line 99 and its table row | Promote | This ticket | CR-015, resolved |
| C-22 | An individual stopped agent is resumed without a yes | REQ-021 | None | REQ-021 names a stopped team only | Reject | — | As approved |

| Scenario ID | Actor | Goal | Entry | Shape | Forward path | Expected outcome | Independent evidence | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-08 | Founder | Pass something on to a team that works on another computer | The manager's chat | Normal | status tool refuses ("on another node") → step 2 | The message goes out, as today | Skill step 6: "follow-ups go by run ID as for any copy"; design Change Scope leaves runs on another node alone | Supported Normal Scenario |
| SC-09 | Founder | In a new manager chat, pass something on to a team that is still running and is on the board | The manager's chat | Normal | status tool refuses ("only the agent that last delegated this run") → step 2 | The message goes out, as today | Skill step 1: the board is the memory between conversations; the design's risk list names the new chat | Supported Normal Scenario |

**Failure origin of H1 (round 3, CRR-003):** approved work that was never built, with a review gap of mine. Details are in the [revision record](code-review-revision-record.md). AC-034's live chat has since run and failed (round 6); it has not run on the new text.

## Review Scope (software repository, rounds 1 and 2)

- Changed implementation and behavior reviewed: this round, the delta `1e40559254..33757900d1`; round 1, the cumulative diff `37759a4616..1e40559254` (162 files). Tickets excluded. No source changed after `33757900d1`.
- Files / areas reviewed over both rounds: every changed source file on the server and the web, all changed unit and integration tests, the renamed e2e tests, the module docs and the localization catalogs.
- Explicit exclusions: the architecture-owned edits to the review documents, the untracked SDK `dist` directories, the old r3 logs, generated GraphQL bindings (checked by name only). The later rewrite of e2e cases and browser probes belongs to API/E2E.
- Line numbers below are of commit `33757900d1`.

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes. A Save changes only what is stopped; the stop belongs to the subject on the screen; an agent's tool stops busy work only with explicit permission.
- Design spec's use cases and production paths verified against the implementation: yes.
- Design review report and round confirmed: ARCH-REV-005.
- Behavior-basis status: `Confirmed`. The code follows it; the deviations of round 1 are fixed.
- Changed or newly discovered behavior, if any: none.
- Remaining material ambiguity, if any: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001, UC-013 | Confirmed | Composer interrupt and run-list stop are unchanged | — |
| UC-002, UC-003 | Confirmed | `useRunStopAction` / `delegatedLaunchDraftStore.stop` → `stopTeamRunMember` → `RootTeamRun` → handle's user stop, then `offline` | Resolved: CR-003 |
| UC-004, UC-005, UC-010 | Confirmed | `teamScopeAccess` → store `canSave` → `TeamLaunchSave` under the members' fences; one write, then the swap | Resolved: CR-002, CR-006 |
| UC-006, UC-008, UC-014 | Confirmed | Live root keeps the Team locked; the live fold gives Idle | Resolved: CR-005 |
| UC-007, UC-009 | Confirmed | Team draft, `teamChangeConfirmation`, one Save per Team in row order | Resolved: CR-004, CR-007 |
| UC-011 | Confirmed | A waiting message starts the member after the commit and the swap | — |
| UC-012 | Confirmed | Phone switch, Team view, sheet | Resolved: CR-006, CR-007, CR-008 |
| UC-015, UC-016, UC-018 | Confirmed | Shared contract for native and MCP; ownership by `DelegatedRunResolver`; validation before any stop | — |
| UC-017 | Confirmed | `mayStop: all` in the Team transition, the member fences or the standalone lane | Resolved: CR-001 |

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
| C-01 | A failed stop drops who was cut off | SC-01 | The agent tells the user that nobody was interrupted | Reproduced, whole Team; code for the other two paths | Promote | This ticket | CR-001, resolved |
| C-02 | A member's `edited` mark is not "has an unsaved edit" | SC-02 | Missing note after a Reset; false note after an undo | Reproduced | Promote | This ticket | CR-002, resolved |
| C-03 | A second stop does nothing | SC-03 | An enabled button is ignored without a word | Reproduced | Promote | This ticket | CR-003, resolved |
| C-04 | Dialog keys work only while a button has focus | SC-04 | Escape dead, Tab leaves the modal | Reproduced | Promote | This ticket | CR-004, resolved |
| C-05 | A working remote Team copy says "Idle" | SC-05 | Wrong status; the base was right | Reproduced | Promote | This ticket | CR-005, resolved |
| C-06 | A stopped member that failed says "Stopped" | SC-06 | "Error" lost on desktop and phone | Reproduced | Promote | This ticket | CR-006, resolved |
| C-07 | The phone's notice names the wrong subject | SC-07 | Agent named for a Team change, or an empty name | Reproduced | Promote | This ticket | CR-007, resolved |
| C-08 | Three animations ignore reduced motion | UI spec :315 | Motion for users who turned it off | Code | Promote | This ticket | CR-008, resolved |
| C-09 | View and composable import the Team draft module | `design-spec.md:683,709` | A second reader of the draft rules beside the store | Import comparison, base and branch | Promote | This ticket | CR-009, resolved |
| C-10 | An architecture test is red | TESTING.md, "A behavior removed or replaced" | Red `others` group | Run | Promote | This ticket | CR-010, resolved |
| C-11 | Dead imports in touched files | Principle 17 | Misleading code | `tsc`, `vue-tsc` with unused checks | Promote | This ticket | CR-011, resolved |
| C-12 | Two comments cite the wrong requirement | Naming and comments | Misleads the next reader | Code | Promote | This ticket | CR-012, resolved |
| C-13 | `node-access-boundaries.test.ts` is red | TESTING.md | NAS-83…NAS-89 have no named test | Rows exist and no test names them at the base and at origin/personal 673baca1f7 | Promote | Follow-up (urgent: red on the base) | FU-729-15 (sent) |
| C-14 | Server imports of `running/running-agent-entry.ts` from `change-run-selection.ts` and `team-launch-save.ts` are not in the design's table | Dependency Rules | None | Both directions already existed between these packages; the design gives the status word one owner there | Reject | — | Using the owner is right; IMP-50 finds no new reciprocal pair |
| C-15 | A stopped Team's name can differ from the live run's name in the tools | UC-018 | — | `design-spec.md:704` asks for the saved name of a stopped run | Reject | — | As designed |
| C-16 | A live application-owned run answers as busy | UC-016 | — | An agent can delegate only its own runs, not an application's | Reject | — | No supported path |
| C-17 | Round 2: when only the Team's end record fails, the save is still answered as saved, and the agent's tool does not repeat the added sentence about the record | UC-017 | None for the contract: `updated` and `interrupted` are right | `agent-team-run-manager.ts:305-311`; the error is logged | Reject | — | UC-017 asks for the outcome and who was cut off. Before the fix this path threw and hid both |
| C-18 | Round 2: the shutdown now waits for every member's fence, also when one throws | UC-017 | None | `frozen-root-termination-scope.ts:19-39`; a rejected or refused attempt still clears `fencing`, so a retry works | Reject | — | Without a throw it already waited for all; the wait is what makes the report complete |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | CR-001…CR-008 traced again in the current code; new tests fail on the old source (IMP-51, IMP-53) and pass now | — |
| Matches approved supplemental artifacts | 1 | Pass | UI spec rule (e), DC-13, DC-17, :315 | — |
| Data contract followed | 2 | Pass | One Team choice plus member launches; `stopped` and `runningMemberAddresses` have one shape | — |
| Persisted-data decision | 2 | Pass | No stored shape changes; no migration | — |
| Reusable owned structures | 2 | Pass | `runtime-model-input`, `memberSelectionOf`, `teamDraftFromLaunches` | — |
| Data-model tightness | 2 | Pass | Requests carry `mayStop` and `launchSource` explicitly | — |
| Spine preserved | 3 | Pass | Command → service → manager or root → fences → one write → swap | — |
| Off-spine concerns | 3 | Pass | Catalog end record stays with the service, inside the transition | — |
| Design health preserved | 4 | Pass | Shared draft, plan and resolver replace the copies | — |
| Ownership boundaries | 4 | Pass | Tools never call a stop; `TeamLaunchSave` stays inside `RootTeamRun` | — |
| Existing capability reuse | 4 | Pass | The dialog now uses the shared `useModalDialog` | — |
| Repeated coordination | 4 | Pass | One sequence for desktop saves | — |
| No duplication | 4 | Pass | `teamScopeEditable` is the only lock rule | — |
| Empty indirection | 4 | Pass | The files outside the design's map (`change-run-selection.ts`, `teamChange.ts`, `useExistingSettingsSave.ts`, `teamSettingsActivity.ts`, `existingTeamConfigActions.ts`, `TeamChangeDetails.vue`) each own something | — |
| Authoritative Boundary Rule | 4 | Pass | No caller uses an owner and its internals; views read the confirmation and the patches from the stores | — |
| Dependency graph | 5 | Pass | IMP-66: 0 new reciprocal pairs, 12 findings with a disposition. No view or composable imports the Team draft module any more | — |
| Visible dependencies | 5 | Pass | The tools' services are set and released in `build-studio-server.ts`; a missing one fails loudly | — |
| Interface clarity | 6 | Pass | Compound member identity; an agent run and a Team run have separate inputs | — |
| Separation of concerns | 7 | Pass | — | — |
| File placement | 7 | Pass | — | — |
| Flat vs over-split | 7 | Pass | — | — |
| Naming | 8 | Pass | Both comments cite the right requirement; `hasOwnEdit` says what it answers | — |
| Patch-on-patch | 9 | Pass | — | — |
| Tests clear and requirement-aligned | 11 | Pass | The list is complete; the two wrong UC-017 assertions are replaced, and refused fence, failed finish, throw and failed record are covered | — |
| Fixtures reusable | 11 | Pass | — | — |
| No stale tests | 11 | Pass | Old e2e assertions are recorded as API/E2E work | — |
| Test plan: changes outside the picked groups | 11 | Pass | None | — |
| Test plan: folder and name of new tests | 11 | Pass | `team-launch-save.test.ts`, `delegated-agent-tools.test.ts`, `teamScopeEditable.spec.ts`, `TeamChangeConfirmDialog.spec.ts` | — |
| Test plan: catalog | 11 | Pass | IMP-67: exit 0 | — |
| API/E2E readiness | 11 | Pass | The one red architecture test is red on the base too (FU-729-15) | — |

## Source File Size And Structure Audit

No changed source file is over 500 non-empty lines and no file changes by more than 220 lines. The files nearest the limit, and the largest delta:

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `agent-team-execution/domain/root-team-run.ts` | 500 | 498 | Pass | Pass (+21/−24) | Pass | Pass | — | — |
| `stores/agentTeamRunStore.ts` | 488 | 499 | Pass | Pass (+14/−3) | Pass | Pass | — | — |
| `standalone-agent-run-lifecycle-service.ts` | 499 | 498 | Pass | Pass (+10/−11) | Pass | Pass | — | — |
| `workspace/config/ExistingRunConfigEditor.vue` | 469 | 493 | Pass | Pass (+67/−43) | Pass | Pass | — | — |
| `configured-agent-execution-handle.ts` | 484 | 494 | Pass | Pass (+19/−9) | Pass | Pass | — | — |
| `stores/delegatedLaunchDraftStore.ts` | 224 | 331 | Pass | Pass (+152/−43) | Pass | Pass | — | — |
| `components/mobile/views/MobileRunSettings.vue` | 169 | 256 | Pass | Pass (+110/−23) | Pass | Pass | — | — |

Five files stay within seven lines of the limit.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The old mutation name is gone from source, web and tests |
| No legacy old-behavior retention in changed scope | Pass | CR-461-089's "Team default only" rule is removed |
| Dead code removed in the touched files and modules | Pass | CR-011 resolved; the unused-code check finds nothing in the changed files |

## Dead / Obsolete / Legacy Items Requiring Removal

None. The six items of round 1 are removed.

## Docs-Impact Verdict

- Docs impact: `Yes`, already done (AC-021). `agent_team_execution.md`, `agent_tools.md`, `agent_tools_mcp_server.md`, `agent_communication.md`, `run_history.md` and the web's `settings.md` describe the approved behavior.
- Why: the docs already state what the fixes made true ("Check `updated` and `interrupted` even on failure"), so they need no change.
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
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 (was 7) | — |
| 2 | `Data Contract And Data-Model Tightness` | 10, carried from CRR-001 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10, carried from CRR-001 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10, carried from CRR-001 | — |
| 5 | `Dependency Graph And Direction` | 10 (was 8) | — |
| 6 | `API / Interface / Query / Command Clarity` | 10, carried from CRR-001 | — |
| 7 | `Separation Of Concerns And File Placement` | 10, carried from CRR-001 | — |
| 8 | `Naming Quality And Local Readability` | 10 (was 9.5) | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10, carried from CRR-001 | — |
| 10 | `Cleanup Completeness` | 10 (was 8) | — |
| 11 | `Tests And API/E2E Readiness` | 10 (was 8) | — |

Overall: 10/10. Round 7 raises category 1 because CR-016, CR-017 and CR-018 are resolved in the text at `ae70cd6`. Categories 8 and 11 were looked at again for the delta; the rest is carried.

## Findings

None open. CR-001…CR-018 are resolved. The wording of CR-016 to CR-018 and the proof of each fix are in the [revision record](code-review-revision-record.md), CRR-006 and CRR-007.

## Follow-ups

- FU-729-15 (from round 1, red on the base): already sent by the Solution Designer. Rounds 2 to 5 and 7 add none.
- FU-729-16 (round 6, not urgent): the description of `send_message_to` says that it never wakes a stopped agent.

## Classification

N/A, the review passes. Large / High stays.

## Recommended Recipient

- `/api_e2e_engineer`, with an informational note to `/implementation_engineer`.

For the next live run (API/E2E), on `ae70cd6`:

- Use the definition's default runtime and model, or a model of its class, besides `gpt-5.4-mini`. If that cannot run on the isolated instance, ask the Solution Designer which model counts for AC-034.
- Record for each chat whether the skill was opened, and run each phrase more than once, with the number fixed beforehand.
- Give the worker fixture an answer to `session/load`, so that the resume after a yes can be seen to its end.
- If a chat fails again on a model that the manager really runs on, more wording is not the answer: whether the yes before a resume can rest on instructions alone is a `Design Impact` for the Solution Designer.

## Checks Run By This Review

Round 7, in the manager's worktree at `ae70cd6`: `check-links.py` 0 broken, `check-private-info.py` clean, `git diff --check` clean, the configuration differs from main by the four names only. No software source changed since `33757900d1`, so no test was run again. IMP-75 (what the native runtime shows the model: five checks false before, true now) and IMP-76 (order and preserved text) are reused.

Round 6 read the H logs, the test script, the manager's files and the server code named above; no chat was repeated.

Rounds 4 and 5, in the manager's worktree, last at `d1c91f2`: `check-links.py` 0 broken, `check-private-info.py` clean, `git diff --check` clean, 22 tool names without a duplicate. IMP-68…IMP-73 are reused. No live chat was run; how a model follows the text is API/E2E's to prove. The table is of rounds 1 and 2.

Node 22.23.1, no provider keys.

| Check | Source | Result |
| --- | --- | --- |
| Server `vitest run`, one process: `tests/architecture`, the changed tests, and the unit folders for Team execution, agent collaboration and the delegated-agent tools | `33757900d1` | 1,136 passed, 1 failed: FU-729-15 only |
| Web `vitest run`: run settings, phone views, workspace config, composables, both Settings stores, `runConfigEditing` | `33757900d1` | 792 passed in 90 files |
| Unused-code check on every changed file (server `tsc`, web `vue-tsc`) | `33757900d1` | None in changed files |
| Size of the changed source files | `33757900d1` | Largest 499 non-empty lines |
| Round 1: temporary cases for C-01…C-07 | `1e40559254` | Each showed its defect; the new regression tests now cover the same steps |
| Round 1: wider server units (3,353 passed, 2 skipped) and web suites (1,747 passed) | `1e40559254` | Carried for unchanged paths |

Reused from the handoff without a rerun: IMP-51…IMP-53 (red, then green), IMP-58 and IMP-59 (focus return and reduced motion in Chrome, offline), IMP-60 and IMP-63 (typechecks), IMP-66 (graph), IMP-67 (guards).

## Residual Risks

- AC-034 failed live at `d1c91f2` and has not run at `ae70cd6`. A better text makes the right behavior likelier; only the next live run shows by how much.
- The manager's branch is not merged; that needs the founder's yes.
- No live provider, connected browser or two-node run was made in this review. The order of stop record, commit and waiting restore, and who is reported after a failed stop, are proven with doubled runtimes only.
- The remote copy's badge is proven in a mounted component, not with a second computer.
- origin/personal is ahead of the base; the strict graph gate must run again at integration.
- Old e2e assertions and probes (SSR-002, MSP-67/70 and the copy probes) still describe the old rule until API/E2E rewrites them.

## Latest Authoritative Result

- Review Decision: **Pass**
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10/10, no category below 10
- Failure Origin: N/A in this round
- Recommended Recipient: `/api_e2e_engineer`
- Notes: AC-034 is not proven by this review; H2 to H5 must run again on `ae70cd6`. The e2e test changes since d7f22c4af6 have not been reviewed; that review follows a passed API/E2E round.
