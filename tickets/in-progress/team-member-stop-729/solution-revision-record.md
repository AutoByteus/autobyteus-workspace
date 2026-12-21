# Solution Revision Record — autobyteus-729

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (Evidence + Requirements) | Task autobyteus-729 and the PM's note (2026-12-04); reproduction round | N/A | N/A | Ready for Approval | BEH-001…005; REQ-001…005; DEC-001…004 | Reproduced; no server cascade; two causes found; one founder decision (DEC-004) |
| SR-002 | Mixed (Approval + Architecture Design) | The PM's message (2026-12-04): DEC-004 (b) decided in the founder's name; REQ-002, REQ-004 approved; "write the DESIGN now" | N/A | Ready for Approval | Requirements Approved; design Ready | BEH-005; REQ-005; AC-007; DEC-004; design DS-001…005 | Approved; design-spec written; Medium / Low; build held until beta.10 is published |
| SR-003 | Mixed (Requirements + Approval + Architecture Design + Product Design Request) | The founder's change of the Settings stop (2026-12-04, 2026-12-14); the Task rewritten with Part 2 (2026-12-13); his confirmation proposal (2026-12-14); his note request and Product delegation (2026-12-15) | N/A | Requirements Approved (SR-002); design Ready (SR-002) | Requirements Approved (SR-003); design Draft (UI from the Product Team pending) | UC-001…UC-014; REQ-002 (rev), REQ-006…REQ-014; AC-008…AC-022; DEC-002 (reversed), DEC-005…DEC-010 | Member stop and live Save designed; one Team-change rule; Product Team asked for the UI |
| SR-004 | Mixed (Product Design Integration + Requirements refinement + Architecture Design) | Product round 1 reviewed and approved in the founder's name (2026-12-15); Product "Design Completed" (package team-member-stop-729, design repo personal 9328e7a5/86b4fcaa); requirement-ID correction 1efc4a42 | Product F-1…F-4 | Requirements Approved (SR-003); design Draft | Requirements Approved (SR-003 + Product UI); design Ready for architecture review | REQ-011 (rev), REQ-015, REQ-016 (new); AC-023…AC-025 (new); design DS-005, DS-007, view rows | UI integrated; Large / High confirmed; routed to architecture review |
| SR-005 | Mixed (Architecture Design revision + Requirements refinement + Product wording) | Architecture review ARCH-REV-001: Fail, AR-001 (High) … AR-007; Product wording e068727a | AR-001…AR-007 | Requirements Approved; design Ready for architecture review | Requirements Approved (SR-005); design Ready for architecture re-review | REQ-011 (several Teams), AC-026; DS-003 (fences), DS-005 steps 5–7, DS-007; `TeamMemberControl`; removal of `checkStoppedSelections` | All findings addressed; A-39 corrected; FU-729-08 |
| SR-006 | Architecture Design revision | ARCH-REV-002: Fail, only AR-007 (Medium) open | AR-007 | design Ready for re-review (SR-005) | design Ready for re-review (SR-006) | Team editability contract; `team-run-history-service.ts` row; A-54 | `ownerOfRun` input dropped; the existing live-only wrapper keeps the application lock |
| SR-007 | UI integration (Product round 2) | The founder asked for a real UI review before architecture review; the reviewer paused at his word | UIR-01…UIR-05 → Product DC-10…DC-13 | requirements and design citing design repo e068727a (VIS-001…020, DC-01…09) | both citing a2ce51a1 (VIS-001…023, DC-01…13); design Ready for architecture re-review (SR-007) | requirements supplements, AC-024, REQ-016 trace; design view rows (`settingSummary`, `RunSubjectHeader`, `RunMembersSection`/`RunMemberRow`, `RunSubjectCard`, `delegatedLaunchRows`, `ExistingRunSettings`, `MobileRunSettings`); inventory | View-level only; no server, contract or behaviour change |
| SR-008 | Scope clarification | The founder, 2026-12-21: the workspace separator must stay; this ticket is about team members | — | the Product references' left side read as normative | the left side is out of scope and not normative | requirements Out Of Scope and UI section; design "Deliberately left alone" | No design or code change; no code of this ticket touched the left side |
| SR-009 | Requirements addition (proposed) | The founder, 2026-12-21: "we should design the tools as well" | — | no agent tool for an existing Team's settings | proposal Ready for Approval | `agent-tools-proposal.md` | Approved baseline and design unchanged until he approves; then design and architecture review for the tools |
| SR-010 | Requirements change | The founder, 2026-12-21: "if you want to change the team setting, you stop it first … if you don't stop it, it's grayed out" | — | Team settings editable while the Team runs; confirmation also for working members (DEC-007) | Team settings locked while it runs; confirmation only for lost own settings (DEC-017) | UC-008, UC-009, REQ-009…REQ-011, AC-013, AC-018, AC-019, AC-022, AC-026; `agent-tools-proposal.md`; design status; `product-design-request-r4.md` | Approved by the founder's words; design Needs Revision, architecture review again; Product round 4 |

## Revision Entries

### SR-001 — Reproduction and requirements baseline

- Phase and classification: `Initial Baseline`
- Triggering user feedback: the founder (phone, docker-8001, 2026-12-04 05:12): "I feel currently the stop button stop the whole team not individual, please ask the software engineering team to find out", with a screenshot; the PM's Task and note.
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: N/A
- Current authoritative requirements/design status: requirements `Ready for Approval`; design not started.
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: BEH-001…005, REQ-001…005, AC-001…007, SCN-001…004, DEC-001…004.
- Scenario-basis changes: N/A (baseline).
- Why recorded: first coherent baseline after the reproduction (investigation notes, Runtime findings: R1–R3 on scripted AGY and Codex).
- Canonical sections changed: all (created).
- Supplemental artifacts: `evidence/repro/team-member-stop-repro.mjs`, `evidence-antigravity_cli.json`, `evidence-codex_app_server.json`, logs.
- Product design evidence: None.
- Intended behavior changed: `Yes` (baseline).
- Approval impact: REQ-001…004 are within the Task's direction (decided by the Solution Designer, DEC-001…003); REQ-005 depends on DEC-004, marked `Needs user` (a visible status rule set by 461). Not yet approved: held for the founder's DEC-004 answer.
- Behavior-defining supplement versions: None.
- Affected design/review basis: N/A.
- Post-design task-size/risk classification: N/A.
- Applied handoff-rule outcome: see `handoff-sr-001.md`.
- Downstream impact: none yet.
- Remaining gaps: DEC-004; optional U-001 (which control he pressed), U-002 (his Team's runtime).
- Next action: the founder's answer to DEC-004 (through the PM, his own words); then approval and design in the next round.

### SR-002 — Approval and design

- Phase and classification: `Requirements Approval` + `Architecture Design`
- Triggering user feedback: the PM (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), 2026-12-04: "the founder said 'you decide, you know best' on my open questions, so DEC-004 is decided by me in his name: (b): a running Team never shows grey; when no member is working it shows green (waiting), the same on every runtime, one rule on the node (also a running Team before its first message). Also REQ-002 … and REQ-004 … are approved as you proposed. Approve your requirements and write the DESIGN now (the next round); BUILD only after beta.10 is published (the merge freeze on personal): I tell you. Plain words for the founder in your design summary (English); no rule-file change."
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: requirements `Ready for Approval`; design not started.
- Current authoritative requirements/design status: requirements `Approved` (SR-002 baseline); `design-spec.md` `Ready`.
- Requirement, behavior, acceptance-criteria, scenario or decision IDs affected: DEC-004 (Decided (b)); REQ-005 and AC-007 no longer conditional; UC-004/SCN-004 approved; BEH-005 desired behavior confirmed.
- Scenario-basis changes: SCN-004 approved (also a live Team before its first message).
- Why recorded: approval captured; architecture investigation (A-01…A-17) and design completed.
- Canonical sections changed: requirements Document Status, BEH-005, UC-004, Out Of Scope, REQ-005, AC-007, DEC-004, Traceability, Architecture Phase Input, Readiness; investigation notes "Architecture Investigation"; design-spec (created); follow-ups (created: FU-729-01…04).
- Supplemental artifacts: unchanged (reproduction).
- Product design evidence: None.
- Intended behavior changed: `Yes` (REQ-005 approved as proposed in SR-001; no other change).
- Approval impact: approved by the PM in the founder's name with his words; REQ-001/REQ-003 within the direction (SR-001).
- Behavior-defining supplement versions: None.
- Affected design/review basis: design-spec SR-002 (first).
- Post-design task-size/risk classification: `Medium` / `Low` (design-spec "Task Size And Architectural Risk").
- Applied handoff-rule outcome: see `handoff-sr-002.md`.
- Downstream impact: Implementation Engineer (direct route), build held until the PM says beta.10 is published; no merge into personal during the freeze.
- Remaining gaps: FU-729-01…04 (out of scope); U-001/U-002 optional and not needed.
- Next action: the PM's word that beta.10 is out; then implementation from the red tests in the design's Change Sequence.

### SR-003 — The member stop and Team settings for every member

- Phase and classification: `Requirements` + `Requirements Approval` + `Architecture Design` (node and web logic) + `Product Design Requested` (views).
- Triggering user feedback:
  - the founder: "if you click stop, it should stop the individual member instead of [the whole team]" (2026-12-04, with a screenshot);
  - the founder: "when I'm on the individual agent view the stop should stop the individual agent, when I'm on a team view the stop stops the team" (2026-12-14);
  - the PM's rewritten Task, which adds Part 2 (2026-12-13);
  - the founder's confirmation proposal (2026-12-14);
  - the founder, 2026-12-15: inform the user that a Team change propagates; "even when the team is running the user can make the changes … during the saving there is a confirmation"; "delegate a task to the product team to work on the UI".
- Prior status: requirements Approved and design Ready at SR-002 (REQ-002 was built, then reverted; REQ-005 and SGD-09 were built).
- Current status:
  - requirements `Approved` at SR-003;
  - `design-spec.md` `Draft`: node and web logic complete and walked; the view rows wait for the Product Team's approved UI.
- IDs affected:
  - use cases: UC-001…UC-014 (the new template);
  - requirements: REQ-002 (rev), REQ-006…REQ-014;
  - acceptance criteria: AC-008…AC-022 (AC-003 and AC-004 withdrawn);
  - decisions: DEC-002 reversed; DEC-005…DEC-010.
- Why recorded:
  - the founder reversed DEC-002;
  - the Task added Part 2;
  - the architecture investigation (A-37…A-47) found the node mechanisms (the user stop, a live commit in the root's gate) and the two web rules to merge.
- Canonical sections changed:
  - the requirements doc, rewritten to the new template;
  - the investigation notes, adding A-37…A-47;
  - the design spec, rewritten;
  - follow-ups (FU-729-04 absorbed; FU-729-05 added);
  - `product-design-request.md`, created.
- Supplemental artifacts: `product-design-request.md`.
- Product design evidence: requested from `/product_team` on 2026-12-15 (team run `product_team_89cb880acc89420196cf209856e86e00`, coordinator `product_ui_ux_designer_e63906139e24473ea2889136f2b85ce2`).
- Intended behavior changed: `Yes`.
- Approval impact:
  - Part 1 and REQ-014: the founder's words.
  - Part 2: the Task and his proposal.
  - DEC-007…DEC-010: decided within his direction, founder informed in this conversation.
  - DEC-005 (a): the PM in his name, to be shown to him before delivery.
- Affected design/review basis: the SR-002 design is replaced except REQ-005/SGD-09 (built). The implementation engineer's guard test 094dce1aff (A-47) is accepted.
- Post-design classification: `Large` / `High` (expected; recorded in the design spec, final when the UI is integrated).
- Applied handoff-rule outcome: none yet. The founder named the Product Team for the UI (delegated). Architecture review follows once the UI is integrated.
- Downstream impact:
  - The implementation engineer holds; no new build until the reviewed design.
  - Probe case SSR-002 is rewritten by this ticket (autobyteus-832).
- Remaining gaps: the Product Team's UI; V-1 (the `offline` event after a member stop), the first test in implementation.
- Next action: integrate the approved UI, then classify and route to the architecture reviewer.

### SR-004 — Product UI integrated (2026-12-15)

- Phase and classification: `Product Design` result integrated; `Requirements` refinement within the direction; `Architecture Design` (view rows).
- Trigger: the Product UI/UX designer's round 1 (reviewed: d01–d16, p01–p13) and its `Design Completed` package; my request for a requirement-ID correction in the spec (done at 1efc4a42).
- Approval:
  - Round 1 was approved by the Solution Designer in the founder's name, within his direction.
  - Decisions told to the founder in this conversation: thinking level in a setting; the phone's Save returns; DC-08 and DC-09 accepted; the panel title kept.
- Requirements changes:
  - REQ-011 made precise (rules (a)–(c) of the Product spec);
  - REQ-015 (DC-08, the model menu drills in) and REQ-016 (DC-09, member Reset works), both inside the changed area;
  - AC-023…AC-025;
  - the UI section links the spec and references.
- Design changes:
  - `teamChangeConfirmation` adds `setting` and `kept`;
  - the stores' `teamChange` state with `refusedNames`;
  - `teamScopeEditable` returns `lock`;
  - `settingSummary`;
  - view rows mapped to UIS-001…005 (new `TeamChangeConfirmDialog.vue` and `MobileTeamChangeSheet.vue`);
  - the walk extended.
- Follow-ups: FU-729-06 (F-2) and FU-729-07 (F-3). F-1 → REQ-016; F-4 → REQ-015.
- Post-design classification: `Large` / `High` (confirmed).
- Applied handoff-rule outcome: Architecture Design Complete, Large/High → `/architecture_reviewer`.
- The Product delegation had no task_id of its own (I am a task agent), so there is nothing to close.

### SR-005: revision after architecture review ARCH-REV-001 (2026-12-15)

- Trigger: the architecture review failed the design (Design Impact), score 9.3 out of 10. The report is `design-review-report.md` and the review record is `architecture-review-revision-record.md`.
- Findings, each verified at its lines, and what changed:
  - **AR-001 (High).** My A-39 premise was false: the root's gate counts operations and does not serialize them. The live Save now holds the changed members' activation fences in address order, around the stops, a stopped re-check, the commit and the selection swap (precedent: 5dd930d8be). The fences are taken before the root lock, and nothing under the lock waits on a fence (A-50). A message that arrives meanwhile waits, then starts its member on the new launch. A-39 is corrected; A-48…A-50 are added.
  - **AR-002.** `TeamMemberControl` (in `team-run-backend.ts`) is returned by `directAgentControl`, and the Save calls the user stop on it itself.
  - **AR-003.** `teamScopeEditable` takes `directlyEdited`. Save-off is owned by the stores' `canSave` and applies only to a Save with no Team-level change. A started member that was edited directly goes under "Working now" when the Save includes a Team-level change.
  - **AR-004.** In a Save that covers several Teams, the Teams are confirmed one at a time in row order, driven by `ExistingRunConfigEditor.save`. The title "(k of n)" comes from the Product Team (e068727a). Cancel stops the remaining saves, and a refusal reopens only that Team. REQ-011 is extended and AC-026 is added, within the direction.
  - **AR-005.** `checkStoppedSelections` is removed.
  - **AR-006.** File paths, the docs to update, the one member-stop client in `agentTeamRunStore`, and the third caller `DelegatedStopButton` are named.
  - **AR-007.** `applicationOwned` comes from `applicationRuns.ownerOfRun`.
- The reviewer's residual risks:
  - the member runtime switch's window is recorded as follow-up FU-729-08;
  - "working" includes an idle member with background work, now stated in the node docs;
  - `reloadCanonical` must keep other scopes' edits, now a store unit test.
- Approval: there is no change to the founder's direction. The several-Teams rule is a detail within it, decided by the Solution Designer, and the founder is told in this conversation.
- Classification: `Large` / `High`, unchanged.
- Route: Architecture Design Complete → `/architecture_reviewer` for re-review.

### SR-006: AR-007 corrected after ARCH-REV-002 (2026-12-16)

- Trigger: the second architecture review (ARCH-REV-002) failed on one finding. AR-001…AR-006 are resolved; the score is 9.8.
- AR-007: SR-005 took application ownership from `ownerOfRun`, which would have locked a **stopped** application Team. That is verified at `application-run-owners.ts:23-36`.
  - Fix: the history service's Team editability takes `available` and `archived` only. The existing `StudioRunModelConfigService.getTeamRunResumeConfig` keeps the live-only application lock (`hasLiveRunOwnership`), and it is the only reader of that config.
  - A unit test is added for this.
  - A-54 is corrected.
- Also from the review: the REQ-015 spec file name is corrected to `RunSettingsCard.modelMenu.spec.ts`.
- Residual notes for implementation:
  - 863 also edits web `docs/settings.md`, so expect a text merge at integration;
  - a delivery waits on the fence while a named member's user stop runs, and the probes watch it.
- No change to requirements or approval. Classification is `Large` / `High`.
- Route: `/architecture_reviewer` (re-review).

### SR-007: Product UI round 2 integrated (2026-12-16)

- Trigger: the founder asked whether the Product UI had been reviewed for consistency and logical flow, and asked that the architecture review pause until it passes. The architecture reviewer paused (its draft files stay uncommitted, marked "DRAFT — NOT ISSUED").
- Review: `ui-review-sd-round-2.md`, 33 references read. Five findings:
  - UIR-01: one setting text;
  - UIR-02: Reset of a saved own setting;
  - UIR-03: Idle on the desktop;
  - UIR-04: one source presentation for started Teams and copies;
  - UIR-05: the Save bar text while Save is off.
- The Product designer applied them as DC-10…DC-13 with VIS-021…VIS-023 (184c5aab). I approved round 2; final package at a2ce51a1, spec Approved.
- Requirements: the supplements line, the UI section (DC-01…13, VIS-001…023), AC-024 and the REQ-016 trace now cite the final package. Intended behaviour is unchanged: the new items are view details inside REQ-007, REQ-011, REQ-012 and REQ-016, so no new approval is needed.
- Design: the view rows take DC-10…DC-13. No server, GraphQL, store contract or data flow change.
- Classification stays `Large` / `High`. Route: `/architecture_reviewer` (resume the re-review of SR-006 plus this view-only delta).

### SR-008: The left side of the window stays as it is (2026-12-21)

- Trigger: the founder saw the preview without the separator and asked for it back: "I want the workspace separator still exist … this ticket is about team members."
- Finding: the app still has the separator (personal 37759a4616, `AppLeftPanel.vue`), and this branch changes no left-side file. The preview and VIS-001…VIS-023 show autobyteus-775's design (menu column, separate runs panel, no slider), which was integrated in the design repository at 391bddc0 before this ticket's design started. 775 is not merged in the app.
- Change: the left side is out of scope, and the left side of the references is not normative.
- Open with the founder: whether 775 itself is dropped. It is not this ticket's to change.
- No renewed architecture review: no design element changed. Classification stays `Large` / `High`.

### SR-009: Agent tools for a delegated Team's settings, proposed (2026-12-21)

- Trigger: the founder and the PM's messages about #498: the task manager must be able to check and change each member's runtime, model and effort on an already delegated Team.
- Proposal: `agent-tools-proposal.md`, two opt-in tools, `get_team_run_settings` and `update_team_run_settings`. The change tool stops only the members it changes and saves in one step.
- Approval: waiting for the founder. Architecture design of the tools starts after it.
- Also: Product round 3 restored the left side (design branch `design/team-member-stop-729`, 03362075; not merged). Checked VIS-007, VIS-009 and that the preview answers; the founder looks before it is approved.

### SR-010: A Team is stopped to change its settings (2026-12-21)

- Trigger: the founder read the confirmation picture (VIS-009) and asked why a running Team can be changed when a running member cannot.
- My miss: the UI review of round 2 checked the screens against the approved rules, which said the Team is editable while it runs (DEC-007). It did not question that this rule differs from the member's.
- Change: one rule, "stop it to change it", for a member and for a Team. The Save never stops anyone. The confirmation stays only for members that would lose their own setting. The note "Changes here apply to every member" and the preview stay.
- Effect: less to build. The live Team-level Save and the refusal for working members go away; saving one stopped member of a running Team stays.
- Approval: the founder's own words, 2026-12-21. Design: `Needs Revision`; it is revised together with the agent tools once those are approved, then goes to architecture review once.

### SR-011: Round 4 reviewed, the Team's badge says Idle when nobody works (2026-12-21)

- Trigger: my review of Product round 4 (84940b8b), this time also on its own logic: `ui-review-sd-round-4.md`.
- Result: "stop it to change it" holds on every reviewed screen. UIR-06 (the Team's badge), UIR-07 (a phone label) and UIR-08 (a missing sentence) go back to the designer. DC-15 and DC-16 accepted.
- Requirements: DEC-018; REQ-005 and REQ-006 say it. Follow-ups FU-729-09…13 added.
- Approval: Solution Designer within the founder's direction; he sees it in the preview.
- Design: one more line in the `Needs Revision` list. Classification stays `Large` / `High`. No review handoff yet; it waits for the founder's answer on the tools.

### SR-012: The confirmation's button says Save (2026-12-21)

- Trigger: the founder, looking at the round 4 preview: "make the button … cancel and save … because we're basically saving."
- Change: "Change all members?" keeps its title; its buttons are [Cancel] and [Save], desktop and phone, English and Chinese (DEC-019, REQ-011).
- Approval: the founder's words. Behaviour is unchanged; the design's confirmation row takes the new word. Classification stays `Large` / `High`.

### SR-013: The Product design is final (2026-12-21)

- The founder approved the screens ("The rest of UI are okay"). Final design: `personal` cdced301, spec Approved, DC-14…DC-20, VIS-024…026 and VIS-114 new, VIS-108 withdrawn. The citations here follow it.
- The design project's left side is the app's old one again. 775's branch and records are unchanged; if the founder keeps 775, its left side must be put back there.
- Open with the founder: the two agent tools, and his go for the build.

### SR-014: The technical design follows the founder's rule and has the two agent tools (2026-12-21)

- Trigger: the founder accepted the UI and asked me to finish my own work, then talk to him before any architecture review.
- Design: `design-spec.md` revised as a whole; its "Changed since the reviewed design" lists the differences from SR-007. Main points:
  - at the node a Save changes only what is stopped; each caller states what the Save may stop first (`mayStop`). Settings says nothing may be stopped;
  - the Save's web contract is only renamed; the fields and outcomes for working members are gone;
  - locks and Save-off are one rule per scope, for a member and for the Team;
  - the Team's badge takes the app's one activity mapping;
  - the agent tools end in the same Save; a whole-Team change stops and writes in one step, so no message restarts the Team on the old choice.
- AR-008 closed: the change sequence, the header and the evidence range are current.
- Tools proposal revised by the design: "working" → "running" (the product's word), `stop_running_members`, the Team's own choice in the answer, what was stopped always reported, `usable` dropped (`list_available_agent_runtimes` says it), and the manager also needs `list_available_agent_runtimes`.
- Requirements SR-013: unchanged. UC-015…UC-017 and theirs stay `Ready for Approval` by the founder.
- Classification: `Large` / `High`. Route: `/architecture_reviewer`, **held**: the founder talks to me first.
- Checked by reading the code and walking every use case. Nothing was run.

### SR-015: The founder shapes and approves the two agent tools (2026-12-21)

- Trigger: his talk with me before the review.
- His decisions: both an agent and a team in the same functions; `get_agent_runtime_model` and `update_agent_runtime_model`; a team's members inside `runtime_model`, as in `delegate_task`; no "stop if running" input: a change always stops what runs, and the agent need not look first (DEC-013 reversed, UC-017 withdrawn).
- Requirements: UC-015, UC-016, REQ-017…REQ-021, AC-027…AC-036 approved; AC-035, AC-036 new (individual agent; wrong ID).
- Not answered by him, decided by me and told to him: only runs the agent itself delegated (DEC-015).
- Design: `mayStop` with three values became `stopFirst`, true or false; the quiet stops and `MEMBERS_RUNNING` are gone; DS-013 added (an individual agent: check, stop, save in its lane); `DelegatedTeamSettings` became `DelegatedRuntimeModel`.
- From the uncommitted step 4, the `offline` after a quiet stop is no longer needed and is taken back when the build resumes.
- Classification: `Large` / `High`, unchanged. Route: `/architecture_reviewer`, **still held** for his go.

### SR-016: A status tool, and running work is cut off only when told (2026-12-21)

- Trigger: the founder's further talk: a silent stop is not transparent for the manager, which cannot see today whether its own agents run (A-70).
- His decisions: a tool for the status of an agent or team; `stop_if_running` in the change tool; no separate stop tool. "Yeah, I like it now … now you can continue."
- Requirements: UC-018, REQ-022, AC-037, AC-038 new; UC-017 back; DEC-013 as recorded there, replacing the SR-015 answer.
- Design: `mayStop` (`none`, `idle`, `all`) replaces SR-015's `stopFirst`, now also for an individual agent; `get_agent_status` with `DelegatedAgentStatus` (DS-014); the caller check moved into `DelegatedRunResolver.ownRun`. The quiet stop's `offline` in the uncommitted step 4 stays.
- Classification: `Large` / `High`, unchanged. Route: `/architecture_reviewer`. The founder's go (2026-12-21): "if you finished your own work, then send for review". Handoff: `handoff-architecture-review-sr016.md`.

### SR-017: ARCH-REV-004 findings (2026-12-21)

- Trigger: ARCH-REV-004, Fail (9.8), Design Impact: AR-009 (Medium), AR-010 (Low); AR-008 resolved.
- AR-009: the tools' status re-derived an existing read and a web-only rule. Now `runOwnActivity` beside `runOwnStatus` (which reads it, unchanged answer) gives the live activity; `delegatedRunStatusOf` beside `runningAgentStateOf` states busy > background > error > idle > stopped once on the server, for the run and its members. `DelegatedAgentStatus` decides only the answer's shape. Reuse and overlap rows added (A-71).
- AR-010: DS-014 names the reader of a stopped run's names (`StudioRunModelConfigService`, by type); the dependency row has the edge.
- Residual risks: a two-Team unit and the terminated/restored record case added to step 5a. Suggestion (an agent Save entry with `none` for Settings) declined, with the reason in Key Tradeoffs.
- Requirements unchanged; no new approval. Classification `Large` / `High`. Route: `/architecture_reviewer`.
- Review result: ARCH-REV-005, **Pass** (9.95) at 3afe4e053a; AR-009 and AR-010 resolved; AR-011 (Low) for implementation: `delegatedRunStatusOf` takes a plain `{status, backgroundTasksRunning}` input declared beside it, so `running/` never imports from `execution/task/`.
- The reviewer's handoff to the implementation engineer failed: its run cannot resume ("Cannot change this thread's model provider from `openai` to `autobyteus_key_f86c68cca87d` on resume"). The build is held for the founder's word in any case (PM, 2026-12-21); how implementation continues (restore that run's provider, or a new implementation run) is his decision. Points for whoever implements: re-read the spec; Guidance For Implementation on step 4; AR-011; the two-Team and catalog-record units in step 5a.

### SR-018: Evidence decision DEC-020 for AC-034 (2026-12-21)

- Trigger: API/E2E's evidence decision request: none of the four tools is in the manager's definition at `autobyteus-agents` baa75f0, and no build step wrote it.
- Decision: DEC-020 (a), a safe environment: the REQ-021 change on its own `autobyteus-agents` worktree branch, loaded only by the isolated instance. Not accepting the risk: the manager's behavior is not low risk.
- Design: step 5d added for REQ-021; it was in Change Scope but no step built it. Requirements unchanged.
- Route: Evidence Decision to `/api_e2e_engineer`. The branch is implementation work for approved REQ-021.

### SR-019: Evidence decision DEC-021, the model for AC-034 (2026-12-21)

- Trigger: API/E2E's request after CRR-007: the manager's default model needs a personal CLI login; H2 to H5 failed on `gpt-5.4-mini` at `d1c91f2`; the text is now `ae70cd6`.
- Decision: DEC-021 (b), `gpt-5.5` from the test vault, with the pass rule fixed before the trials.
- If a full model still resumes a stopped Team without the user's yes, more wording is not the answer (CRR-007): that is a `Design Impact` for the Solution Designer.
- Requirements and design unchanged. Route: Evidence Decision to `/api_e2e_engineer`.

### SR-020: AC-034 passes on the full model; the small model's result goes to the founder (2026-12-21)

- Trigger: API/E2E's result under DEC-021 (4e7ec1ac15, 1ab0cf5209): 6 of 6 `gpt-5.5` chats pass; `gpt-5.4-mini` resumed a stopped Team without a yes in H4m and H5m. I read the logs of the four stopped-Team chats on `gpt-5.5` and of both on mini.
- Classification: no `Design Impact`; DEC-021 set that for a full model only. The remaining limit is DEC-022, `Needs user`, asked with the merge of the manager's branch.
- Not established: why mini skipped the check. The tool text "never wakes a stopped one" (FU-729-16) contradicts the manager's instruction, but `gpt-5.5` read the same text and asked.
- Requirements and design unchanged. FU-729-17 added. Route: Evidence Decision to `/api_e2e_engineer`: continue.
